# app/routers/reportes.py
from __future__ import annotations

import io
import json
import os
import re
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import JSONResponse, StreamingResponse

# RBAC (admin-only para reportes)
from ..deps import role_required

# === DB para catálogos (operadores/empresas) ===
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

# ---------------------------------------
# Router
# ---------------------------------------
router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# ---------------------------------------
# Config / HTTP base (para cargas/descargas)
# ---------------------------------------
REPORTES_BASE = os.getenv("REPORTES_BASE", "http://127.0.0.1:8000").rstrip("/")

def _abs(url: str) -> str:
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

def _to_iso(s: str | None) -> Optional[str]:
    """Convierte a 'YYYY-MM-DD' aceptando varios formatos."""
    if not s:
        return None
    s = s.strip()
    if "T" in s and len(s) >= 10:
        return s[:10]
    for fmt in (ISO, DMY, "%Y/%m/%d", "%d-%m-%Y", "%Y-%m-%d %H:%M:%S", "%d/%m/%Y %H:%M:%S"):
        try:
            return datetime.strptime(s, fmt).date().isoformat()
        except Exception:
            pass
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
# HTTP helpers (para cargas/descargas)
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
# Filtro local por fecha
# ---------------------------------------
_DATE_KEYS = {"fecha","Fecha","FECHA","date","Date","DATE","dia","Dia","día","Día",
              "created_at","updated_at","createdAt","updatedAt"}

def _parse_row_date(v: Any) -> Optional[str]:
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
    key: Optional[str] = None
    for k in list(rows[0].keys()):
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
# Fetch con fallback y filtro local (cargas/descargas)
# ---------------------------------------
def _unwrap_items(data: Any) -> List[Dict[str, Any]]:
    if isinstance(data, dict) and "items" in data and isinstance(data["items"], list):
        return data["items"]
    if isinstance(data, list):
        return data
    return []

def _try_many(kind: str, from_iso: str, to_iso: str, limit: int = 100000) -> Dict[str, Any]:
    assert kind in ("cargas", "descargas")

    attempts: List[Dict[str, Any]] = []
    picked: Optional[Dict[str, Any]] = None
    rows: List[Dict[str, Any]] = []
    local_filter: Optional[Dict[str, Any]] = None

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
        {"date_from": from_iso, "date_to": to_iso, "limit": limit},  # tus endpoints
        {"fecha": from_iso, "limit": limit},
        {"fecha": fr_dd, "limit": limit},
        {"date": from_iso, "limit": limit},
        {"date": fr_dd, "limit": limit},
        {"day": from_iso, "limit": limit},
        {"day": fr_dd, "limit": limit},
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

    first_row_keys = list(rows[0].keys()) if rows else []
    return {
        "ok": True,
        "source": "http_internal",
        "attempts": attempts,
        "picked": picked,
        "rows": len(rows),
        "error": None if rows else "No hay datos",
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

def _table_from_dicts(rows: List[Dict[str, Any]], columns: List[str]) -> Table:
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

def _table_from_rows(header: List[str], body: List[List[Any]]) -> Table:
    tbl = Table([header] + body, repeatRows=1)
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

def _pdf_doc(title: str, subtitle: str, table: Table) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=LETTER, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=18, alignment=1, spaceAfter=6)
    body = styles["BodyText"]
    elems: List[Any] = []
    elems.append(_logo_flowable())
    elems.append(Spacer(1, 10))
    elems.append(Paragraph(title, h1))
    elems.append(Paragraph(subtitle, body))
    elems.append(Spacer(1, 8))
    elems.append(Table([[""]], colWidths=[450], style=TableStyle([("LINEBELOW", (0, 0), (-1, -1), 1, colors.HexColor("#0e2a38"))])))
    elems.append(Spacer(1, 8))
    elems.append(table)
    doc.build(elems)
    return buf.getvalue()

# ---------------------------------------
# Columnas visibles en PDF (para cargas/descargas; catálogos usan tablas dedicadas)
# ---------------------------------------
COLUMNS = {
    "cargas":    ["id", "folio", "fecha", "hora", "operador", "tel_operador", "placas_tracto", "gondola1", "gondola2", "destino", "m3_cargados"],
    "descargas": ["id", "folio", "fecha", "operador", "m3_mina", "m3_desc_g1", "m3_desc_g2", "total", "dif", "ticket_g1", "ticket_g2"],
}

def _derive_descargas(rows: List[Dict[str, Any]], columns: List[str]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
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

def _pdf_common(kind: str, period: str, from_: Optional[str], to_: Optional[str]) -> StreamingResponse:
    f, t, _ = _resolve_period(period, from_, to_)
    res = _try_many(kind, f, t, limit=100000)
    rows = res["data"] if isinstance(res["data"], list) else []
    columns = COLUMNS[kind]
    if kind == "descargas":
        rows = _derive_descargas(rows, columns)
    else:
        rows = [{c: r.get(c, "") if r.get(c) is not None else "" for c in columns} for r in rows]

    title = "Reporte de Cargas" if kind == "cargas" else "Reporte de Descargas"
    table = _table_from_dicts(rows, columns)
    pdf = _pdf_doc(title, f"Periodo: {f} a {t}", table)
    fn = f"reporte_{kind}_{f}_{t}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})

# ---------------------------------------
# Utils de formato (teléfono/capacidad)
# ---------------------------------------
def phone_pretty(s: Optional[str]) -> str:
    if not s:
        return ""
    digits = re.sub(r"\D+", "", s)
    if len(digits) == 10:
        return f"{digits[0:3]} - {digits[3:6]} - {digits[6:10]}"
    return s

def fmt2(n: Any) -> str:
    try:
        return f"{float(n):.2f}"
    except Exception:
        return "0.00"

# ---------------------------------------
# Endpoints
# ---------------------------------------
@router.get("/version")
def version():
    return {"reportes_version": "v10-admin-only-op-por-empresa-emp-unidades-phonefmt-2025-09-22", "now": datetime.utcnow().isoformat()}

@router.get("/health")
def health():
    return {"ok": True, "testclient": False, "base": REPORTES_BASE}

@router.get("/diag", dependencies=[Depends(role_required("admin"))])
def diag(
    kind: str = Query(..., pattern="^(cargas|descargas)$"),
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

# ---- PDFs (solo ADMIN) ----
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

# ========= Catálogo de OPERADORES (DB), con filtro por empresa y teléfono bonito =========
@router.get("/operadores/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_operadores(
    empresa_id: Optional[int] = Query(None, description="Filtra catálogo por empresa"),
    db: Session = Depends(get_db),
):
    where = "WHERE 1=1"
    params: Dict[str, Any] = {}
    if empresa_id is not None:
        where += " AND o.id_empresa = :emp"
        params["emp"] = int(empresa_id)

    sql = text(f"""
        SELECT
          o.numero_operador      AS id,
          o.nombre_operador      AS nombre,
          o.numero_telefono      AS telefono,
          o.id_empresa           AS id_empresa,
          o.placas_tractocamion  AS tracto,
          o.placas_gondola1      AS g1,
          o.placas_gondola2      AS g2,
          o.capacidad_carga_m3   AS capacidad_m3
        FROM operadores o
        {where}
        ORDER BY o.nombre_operador
    """)
    ops = [dict(r) for r in db.execute(sql, params).mappings().all()]

    # Map de empresas
    emp_map = {int(r[0]): r[1] for r in db.execute(text("SELECT id_empresa, nombre_empresa FROM empresas")).all()}

    header = ["No.","NÚMERO OP.","NOMBRE OPERADOR","TELÉFONO","EMPRESA","TRACTO","GÓNDOLA 1","GÓNDOLA 2","CAPACIDAD (M³)"]
    body: List[List[Any]] = []
    for i, r in enumerate(ops, start=1):
        body.append([
            i,
            r.get("id",""),
            r.get("nombre",""),
            phone_pretty(r.get("telefono")),
            emp_map.get(int(r.get("id_empresa") or 0), "—"),
            r.get("tracto",""),
            r.get("g1",""),
            r.get("g2",""),
            fmt2(r.get("capacidad_m3") or 0),
        ])

    title = "CATÁLOGO DE OPERADORES"
    if empresa_id is not None:
        title += f" – {emp_map.get(int(empresa_id), 'Empresa')}"
    table = _table_from_rows(header, body)
    pdf = _pdf_doc(title, "Listado actualizado", table)
    fn = "catalogo_operadores.pdf" if empresa_id is None else f"catalogo_operadores_emp_{empresa_id}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})

# ========= Catálogo de EMPRESAS (DB), con # Unidades =========
@router.get("/empresas/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_empresas(
    db: Session = Depends(get_db),
):
    sql = text("""
        SELECT
          e.id_empresa         AS id,
          e.nombre_empresa     AS nombre,
          COALESCE(e.plazo,NULL)  AS plazo,
          COALESCE(e.cuenta,NULL) AS cuenta,
          COALESCE(e.banco,NULL)  AS banco,
          (SELECT COUNT(*) FROM operadores o WHERE o.id_empresa = e.id_empresa) AS unidades
        FROM empresas e
        ORDER BY e.nombre_empresa
    """)
    rows = [dict(r) for r in db.execute(sql).mappings().all()]

    header = ["ID","NOMBRE","PLAZO","CUENTA","BANCO","UNIDADES"]
    body: List[List[Any]] = []
    for r in rows:
        body.append([
            r.get("id",""),
            r.get("nombre",""),
            r.get("plazo","") if r.get("plazo") is not None else "",
            r.get("cuenta","") or "",
            r.get("banco","") or "",
            r.get("unidades",0),
        ])

    table = _table_from_rows(header, body)
    pdf = _pdf_doc("CATÁLOGO DE EMPRESAS", "Incluye total de unidades (operadores) por empresa", table)
    fn = "catalogo_empresas.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})
