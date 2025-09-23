# app/routers/reportes.py
from __future__ import annotations

import io
import json
import os
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import JSONResponse, StreamingResponse

# RBAC (ADMIN para reportes)
from ..deps import role_required

# Para el reporte Empresas->Operadores (consulta directa a DB)
from sqlalchemy import text
from sqlalchemy.orm import Session
from ..db import get_db

# ---------------------------------------
# Router
# ---------------------------------------
router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# ---------------------------------------
# Config / HTTP base
# ---------------------------------------
REPORTES_BASE = os.getenv("REPORTES_BASE", "http://127.0.0.1:8000").rstrip("/")

def _abs(url: str) -> str:
    # Convierte "/api/xxx" -> "http://host/api/xxx"
    if url.startswith("http://") or url.startswith("https://"):
        return url
    if not url.startswith("/"):
        url = "/" + url
    return REPORTES_BASE + url

# ---------------------------------------
# Fechas
# ---------------------------------------
ISO = "%Y-%m-%d"
DMY = "%d/%m/%Y"

def _to_iso(s: str) -> Optional[str]:
    """Convierte str a ISO (YYYY-MM-DD) aceptando YYYY-MM-DD o DD/MM/YYYY y varias variantes."""
    if not s:
        return None
    s = s.strip()
    # corta timestamps ISO con hora: 2025-08-18T00:00:00Z -> 2025-08-18
    if "T" in s and len(s) >= 10:
        try:
            return s[:10]
        except Exception:
            pass
    for fmt in (ISO, DMY, "%Y/%m/%d", "%d-%m-%Y", "%Y-%m-%d %H:%M:%S", "%d/%m/%Y %H:%M:%S"):
        try:
            return datetime.strptime(s, fmt).date().isoformat()
        except Exception:
            pass
    # 20250818 -> YYYYMMDD
    if s.isdigit() and len(s) == 8:
        try:
            return datetime.strptime(s, "%Y%m%d").date().isoformat()
        except Exception:
            pass
    return None

def _first_last_of_week(d: date) -> Tuple[date, date]:
    start = d - timedelta(days=d.weekday())
    end = start + timedelta(days=6)
    return start, end

def _first_last_of_month(d: date) -> Tuple[date, date]:
    first = d.replace(day=1)
    if d.month == 12:
        next_first = d.replace(year=d.year + 1, month=1, day=1)
    else:
        next_first = d.replace(month=d.month + 1, day=1)
    last = next_first - timedelta(days=1)
    return first, last

def _resolve_period(period: str, from_: Optional[str], to_: Optional[str]) -> Tuple[str, str, Dict[str, Any]]:
    today = date.today()
    meta = {"period": period}
    if period == "today":
        f = t = today.isoformat()
    elif period == "week":
        f, t = _first_last_of_week(today)
        f, t = f.isoformat(), t.isoformat()
    elif period == "month":
        f, t = _first_last_of_month(today)
        f, t = f.isoformat(), t.isoformat()
    elif period == "custom":
        f = _to_iso(from_) if from_ else None
        t = _to_iso(to_) if to_ else None
        if not f or not t:
            raise ValueError("Para 'custom' debes enviar from y to con fechas válidas.")
    else:
        f = t = today.isoformat()
    meta["from"], meta["to"] = f, t
    return f, t, meta

# ---------------------------------------
# HTTP helpers
# ---------------------------------------
def _http_get_json(url: str, timeout: float = 30.0) -> Tuple[int, Any]:
    try:
        with urllib.request.urlopen(_abs(url), timeout=timeout) as r:
            status = r.getcode()
            data = r.read()
            if not data:
                return status, None
            try:
                return status, json.loads(data.decode("utf-8"))
            except Exception:
                return status, None
    except Exception:
        return 599, None

def _build_url(path: str, params: Dict[str, Any]) -> str:
    q = {k: v for k, v in params.items() if v is not None and v != ""}
    query = urllib.parse.urlencode(q, doseq=True)
    if not path.startswith("/"):
        path = "/" + path
    return f"{path}?{query}" if query else path

# ---------------------------------------
# Filtro local por fecha (ultra flexible)
# ---------------------------------------
_DATE_KEYS = {"fecha","Fecha","FECHA","date","Date","DATE","dia","Dia","día","Día","created_at","updated_at","createdAt","updatedAt"}

def _parse_row_date(v: Any) -> Optional[str]:
    """Intenta sacar una fecha 'YYYY-MM-DD' de lo que venga."""
    if v is None:
        return None
    if isinstance(v, str):
        s = v.strip()
        if "T" in s and len(s) >= 10:
            return s[:10]
        iso = _to_iso(s)
        if iso:
            return iso
    return None

def _local_filter_by_date(rows: List[Dict[str, Any]], from_iso: str, to_iso: str) -> Tuple[List[Dict[str, Any]], Optional[str]]:
    if not rows:
        return rows, None
    keys = list(rows[0].keys())
    key: Optional[str] = None
    for k in keys:
        if k in _DATE_KEYS or k.lower() in ("fecha","date","dia","día"):
            key = k
            break
    if not key:
        return rows, None
    f = datetime.strptime(from_iso, ISO).date()
    t = datetime.strptime(to_iso, ISO).date()
    out: List[Dict[str, Any]] = []
    for r in rows:
        iso = _parse_row_date(r.get(key))
        if not iso:
            continue
        d = datetime.strptime(iso, ISO).date()
        if f <= d <= t:
            out.append(r)
    return out, key

# ---------------------------------------
# Fetch con fallback y filtro local
# ---------------------------------------
def _unwrap_items(data: Any) -> List[Dict[str, Any]]:
    """Compatibiliza respuestas tipo {'items':[...]} y listas planas."""
    if isinstance(data, dict) and "items" in data and isinstance(data["items"], list):
        return data["items"]
    if isinstance(data, list):
        return data
    return []

def _try_many(kind: str, from_iso: str, to_iso: str, limit: int = 100000) -> Dict[str, Any]:
    assert kind in ("cargas", "descargas", "operadores", "empresas")

    attempts: List[Dict[str, Any]] = []
    picked: Optional[Dict[str, Any]] = None
    rows: List[Dict[str, Any]] = []
    local_filter: Optional[Dict[str, Any]] = None
    ok = True
    error = None

    if kind in ("cargas", "descargas"):
        base = f"/api/{kind}"
        fr_dd = datetime.strptime(from_iso, ISO).strftime(DMY)
        to_dd = datetime.strptime(to_iso, ISO).strftime(DMY)

        param_variants = [
            {"from": from_iso, "to": to_iso, "limit": limit},
            {"from": fr_dd, "to": to_dd, "limit": limit},
            {"fecha_desde": from_iso, "fecha_hasta": to_iso, "limit": limit},
            {"fecha_desde": fr_dd, "fecha_hasta": to_dd, "limit": limit},
            {"desde": from_iso, "hasta": to_iso, "limit": limit},
            {"desde": fr_dd, "hasta": to_dd, "limit": limit},
            {"fechaini": from_iso, "fechafin": to_iso, "limit": limit},
            {"fechaini": fr_dd, "fechafin": to_dd, "limit": limit},
            {"start_date": from_iso, "end_date": to_iso, "limit": limit},
            {"start_date": fr_dd, "end_date": to_dd, "limit": limit},
            {"date_from": from_iso, "date_to": to_iso, "limit": limit},
            {"date_from": fr_dd, "date_to": to_dd, "limit": limit},
            {"inicio": from_iso, "fin": to_iso, "limit": limit},
            {"inicio": fr_dd, "fin": to_dd, "limit": limit},
            {"start": from_iso, "end": to_iso, "limit": limit},
            {"start": fr_dd, "end": to_dd, "limit": limit},
            {"fecha": from_iso, "limit": limit},
            {"fecha": fr_dd, "limit": limit},
            {"date": from_iso, "limit": limit},
            {"date": fr_dd, "limit": limit},
            {"day": from_iso, "limit": limit},
            {"day": fr_dd, "limit": limit},
            {"date_from": from_iso, "date_to": to_iso},  # lo que usan tus endpoints
        ]

        for params in param_variants:
            url = _build_url(base, params)
            status, data = _http_get_json(url)
            attempts.append({"url": url, "status": status})
            items = _unwrap_items(data)
            if status == 200 and items:
                picked = {"url": url, "status": status}
                rows = items
                break

        if not rows:
            url_all = _build_url(base, {"limit": limit})
            status, data = _http_get_json(url_all)
            attempts.append({"url": url_all, "status": status})
            items = _unwrap_items(data)
            if status == 200 and items:
                filtered, key_used = _local_filter_by_date(items, from_iso, to_iso)
                rows = filtered
                picked = {"url": url_all, "status": status}
                local_filter = {"applied": True, "kept": len(rows), "total": len(items), "key_used": key_used}
            else:
                local_filter = {"applied": False}
    else:
        base = f"/api/{kind}"
        url = _build_url(base, {"limit": 100000})
        status, data = _http_get_json(url)
        attempts.append({"url": url, "status": status})
        items = _unwrap_items(data)
        if status == 200 and isinstance(items, list):
            picked = {"url": url, "status": status}
            rows = items
        else:
            ok = False
            error = "No pude obtener datos."

    first_row_keys = list(rows[0].keys()) if rows else []
    return {
        "ok": ok,
        "source": "http_internal",
        "attempts": attempts,
        "picked": picked,
        "rows": len(rows),
        "error": error,
        "local_filter": local_filter,
        "data": rows,
        "first_row_keys": first_row_keys,
    }

# ---------------------------------------
# PDF helpers
# ---------------------------------------
from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

_LOGO_CANDIDATES = [
    "app/static/assets/anfermex_mineria.png",
    "app/static/assets/anfermex_mineria.jpg",
    "app/static/assets/ANFERMEX MINERIA.jpg",
    "app/static/assets/logo.png",
]

def _pick_logo_path() -> Optional[str]:
    for p in _LOGO_CANDIDATES:
        if os.path.exists(p):
            return p
    return None

def _logo_flowable(max_w=380, max_h=90):
    path = _pick_logo_path()
    if not path:
        return Spacer(1, 10)
    try:
        img = Image(path)
        img._restrictSize(max_w, max_h)
        return img
    except Exception:
        return Spacer(1, 10)

def _table(rows: List[Dict[str, Any]], columns: List[str]) -> Table:
    data = [columns]
    for r in rows:
        data.append([r.get(c, "") if r.get(c) is not None else "" for c in columns])
    tbl = Table(data, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0e2a38")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("ALIGN", (0, 0), (-1, 0), "CENTER"),
        ("GRID", (0, 0), (-1, -1), 0.25, colors.grey),
        ("FONTSIZE", (0, 1), (-1, -1), 8),
        ("VALIGN", (0, 1), (-1, -1), "MIDDLE"),
    ]))
    return tbl

def _build_pdf_report(titulo: str, periodo: Tuple[str, str], rows: List[Dict[str, Any]], columns: List[str]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=LETTER, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=18, alignment=1, spaceAfter=6)
    body = styles["BodyText"]

    elems: List[Any] = []
    elems.append(_logo_flowable())
    elems.append(Spacer(1, 10))
    elems.append(Paragraph(titulo, h1))
    elems.append(Paragraph(f"Periodo: {periodo[0]} a {periodo[1]}", body))
    elems.append(Spacer(1, 8))
    elems.append(Table([[""]], colWidths=[450],
                       style=TableStyle([("LINEBELOW", (0, 0), (-1, -1), 1, colors.HexColor("#0e2a38"))])))

    if not rows:
        elems.append(Spacer(1, 10))
        elems.append(Paragraph("No hay datos para los criterios seleccionados.", body))
    else:
        elems.append(Spacer(1, 10))
        elems.append(_table(rows, columns))

    doc.build(elems)
    return buf.getvalue()

# ---------------------------------------
# Columnas visibles en PDF
# ---------------------------------------
COLUMNS = {
    # Coinciden con /api/cargas (list_cargas)
    "cargas":      ["id", "folio", "fecha", "hora", "operador", "tel_operador", "placas_tracto", "gondola1", "gondola2", "destino", "m3_cargados"],
    # Ajustado a /api/descargas (list_descargas) + columnas derivadas total/dif
    "descargas":   ["id", "folio", "fecha", "operador", "m3_mina", "m3_desc_g1", "m3_desc_g2", "total", "dif", "ticket_g1", "ticket_g2"],
    # Catálogos
    "operadores":  ["id", "nombre_operador", "numero_telefono", "id_empresa", "placas_tractocamion", "placas_gondola1", "placas_gondola2"],
    "empresas":    ["id", "nombre", "plazo", "cuenta", "banco"],
}

def _derive_and_trim(kind: str, rows: List[Dict[str, Any]], columns: List[str]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    if kind == "descargas":
        for r in rows:
            g1 = float(r.get("m3_desc_g1") or 0)
            g2 = float(r.get("m3_desc_g2") or 0)
            tot = round(g1 + g2, 2)
            mina = float(r.get("m3_mina") or 0)
            dif = round(tot - mina, 2)
            rr = dict(r)
            rr["total"] = tot
            rr["dif"] = dif
            out.append({c: rr.get(c, "") if rr.get(c) is not None else "" for c in columns})
        return out

    for r in rows:
        out.append({c: r.get(c, "") if r.get(c) is not None else "" for c in columns})
    return out

def _pdf_common(kind: str, period: str, from_: Optional[str], to_: Optional[str]) -> StreamingResponse:
    f, t, _ = _resolve_period(period, from_, to_)
    res = _try_many(kind, f, t, limit=100000)
    rows = res["data"] if isinstance(res["data"], list) else []
    columns = COLUMNS[kind]
    rows = _derive_and_trim(kind, rows, columns)

    titulo = {
        "cargas": "Reporte de Cargas",
        "descargas": "Reporte de Descargas",
        "operadores": "Catálogo de Operadores",
        "empresas": "Catálogo de Empresas",
    }[kind]

    pdf = _build_pdf_report(titulo, (f, t), rows, columns)
    fn = f"reporte_{kind}_{f}_{t}.pdf"
    return StreamingResponse(
        io.BytesIO(pdf),
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{fn}"'},
    )

# ---------------------------------------
# NUEVO: Empresas -> Operadores (viajes) con filtro opcional empresa_id
# ---------------------------------------
def _db_empresas_operadores(f: str, t: str, db: Session, empresa_id: Optional[int] = None) -> List[Dict[str, Any]]:
    """
    Regresa filas agrupadas por empresa y operador:
      empresa_id, empresa, operador_id, operador, viajes, m3_total
    Si empresa_id viene, filtra solo esa empresa.
    """
    where_extra = ""
    params: Dict[str, Any] = {"f": f, "t": t}
    if empresa_id is not None:
        where_extra = " AND e.id_empresa = :emp "
        params["emp"] = int(empresa_id)

    sql = text(f"""
        SELECT
          e.id_empresa                         AS empresa_id,
          e.nombre_empresa                     AS empresa,
          o.numero_operador                    AS operador_id,
          COALESCE(o.nombre_operador, c.nombre_operador) AS operador,
          COUNT(c.id_carga)                    AS viajes,
          COALESCE(SUM(c.total_m3_cargados),0) AS m3_total
        FROM cargasdescargas c
        JOIN operadores o ON o.numero_operador = c.id_operador
        JOIN empresas   e ON e.id_empresa      = o.id_empresa
        WHERE c.fecha_carga BETWEEN :f AND :t
          {where_extra}
        GROUP BY e.id_empresa, e.nombre_empresa, o.numero_operador, operador
        ORDER BY e.nombre_empresa ASC, operador ASC
    """)
    return [dict(r) for r in db.execute(sql, params).mappings().all()]

def _build_pdf_empresas_operadores(periodo: Tuple[str, str],
                                   rows: List[Dict[str, Any]],
                                   titulo_extra: str = "") -> bytes:
    """
    Genera un PDF seccionado por empresa:
      - Encabezado con logo + título
      - Por cada empresa: título de sección y una tabla de operadores (viajes, m3)
    """
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=LETTER, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    HTitle  = ParagraphStyle("HTitle", parent=styles["Heading1"], fontSize=18, alignment=1, spaceAfter=6)
    H2      = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=13, spaceBefore=8, spaceAfter=4)
    Body    = styles["BodyText"]

    # Agrupar por empresa
    grupos: Dict[Tuple[int, str], List[Dict[str, Any]]] = {}
    for r in rows:
        key = (int(r["empresa_id"]), str(r["empresa"]))
        grupos.setdefault(key, []).append(r)

    elems: List[Any] = []
    # Cabecera global
    elems.append(_logo_flowable())
    elems.append(Spacer(1, 10))
    title = "Empresas — Operadores (viajes)" + (f" {titulo_extra}" if titulo_extra else "")
    elems.append(Paragraph(title, HTitle))
    elems.append(Paragraph(f"Periodo: {periodo[0]} a {periodo[1]}", Body))
    elems.append(Spacer(1, 8))
    elems.append(Table([[""]], colWidths=[450],
                       style=TableStyle([("LINEBELOW", (0, 0), (-1, -1), 1, colors.HexColor("#0e2a38"))])))
    elems.append(Spacer(1, 6))

    if not rows:
        elems.append(Paragraph("No hay datos para los criterios seleccionados.", Body))
        doc.build(elems)
        return buf.getvalue()

    # Por empresa
    for (emp_id, emp_name), lista in grupos.items():
        viajes_total = sum(int(x.get("viajes") or 0) for x in lista)
        m3_total     = round(sum(float(x.get("m3_total") or 0) for x in lista), 2)

        elems.append(Spacer(1, 8))
        elems.append(Paragraph(f"{emp_name} (ID {emp_id})", H2))
        elems.append(Paragraph(f"Viajes: {viajes_total} — m³ totales: {m3_total:.2f}", Body))
        elems.append(Spacer(1, 4))

        # Tabla de operadores
        data = [ ["ID Operador","Operador","Viajes","m³"] ] + [
            [ r.get("operador_id",""), r.get("operador",""), int(r.get("viajes") or 0), f'{float(r.get("m3_total") or 0):.2f}' ]
            for r in lista
        ]
        tbl = Table(data, repeatRows=1)
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0e2a38")),
            ("TEXTCOLOR",  (0, 0), (-1, 0), colors.white),
            ("FONTNAME",   (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE",   (0, 0), (-1, 0), 9),
            ("ALIGN",      (2, 1), (3, -1), "RIGHT"),
            ("GRID",       (0, 0), (-1, -1), 0.25, colors.grey),
            ("FONTSIZE",   (0, 1), (-1, -1), 8),
            ("VALIGN",     (0, 1), (-1, -1), "MIDDLE"),
        ]))
        elems.append(tbl)

    doc.build(elems)
    return buf.getvalue()

# ---------------------------------------
# Endpoints
# ---------------------------------------
@router.get("/version")
def version():
    return {"reportes_version": "v10-empresas-operadores-empresa_id-2025-09-23", "now": datetime.utcnow().isoformat()}

@router.get("/health")
def health():
    return {"ok": True, "testclient": False, "base": REPORTES_BASE}

@router.get("/diag", dependencies=[Depends(role_required("admin"))])
def diag(
    kind: str = Query(..., pattern="^(cargas|descargas|operadores|empresas)$"),
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
):
    f, t, _ = _resolve_period(period, from_, to_)
    res = _try_many(kind, f, t, limit=100000)
    out = {
        "kind": kind,
        "period": {"from": f, "to": t},
        "count": res["rows"],
        "meta": {
            "ok": res["ok"],
            "source": "http_internal",
            "attempts": res["attempts"],
            "picked": res["picked"],
            "error": res["error"],
            "local_filter": res["local_filter"],
            "first_row_keys": res.get("first_row_keys", []),
        },
        "preview": res["data"][:3] if isinstance(res["data"], list) else [],
    }
    return JSONResponse(out)

# ---- PDFs clásicos (solo ADMIN) ----
@router.get("/cargas/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_cargas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
):
    return _pdf_common("cargas", period, from_, to_)

@router.get("/descargas/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_descargas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
):
    return _pdf_common("descargas", period, from_, to_)

@router.get("/operadores/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_operadores(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
):
    return _pdf_common("operadores", period, from_, to_)

@router.get("/empresas/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_empresas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
):
    # Para catálogos no se usan fechas, pero mantenemos la firma homogénea
    return _pdf_common("empresas", period, from_, to_)

# ---- NUEVO: Empresas -> Operadores (viajes) ----
@router.get("/empresas/operadores/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_empresas_operadores(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    empresa_id: Optional[int] = Query(None, description="Filtra una empresa específica"),
    db: Session = Depends(get_db),
):
    f, t, _ = _resolve_period(period, from_, to_)
    rows = _db_empresas_operadores(f, t, db, empresa_id=empresa_id)
    titulo_extra = f"(Empresa ID {empresa_id})" if empresa_id is not None else ""
    pdf = _build_pdf_empresas_operadores((f, t), rows, titulo_extra)
    fn = f"reporte_empresas_operadores_{'emp'+str(empresa_id)+'_' if empresa_id is not None else ''}{f}_{t}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})
