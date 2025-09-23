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

# RBAC
from ..deps import role_required

# --- DB fallback (para operadores por empresa y catálogos) ---
from sqlalchemy.orm import Session
from sqlalchemy import text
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
    if url.startswith(("http://", "https://")):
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
    if not s:
        return None
    s = s.strip()
    if "T" in s and len(s) >= 10:
        return s[:10]
    for fmt in (ISO, DMY, "%Y/%m/%d", "%d-%m-%Y",
                "%Y-%m-%d %H:%M:%S", "%d/%m/%Y %H:%M:%S"):
        try:
            return datetime.strptime(s, fmt).date().isoformat()
        except Exception:
            pass
    if s.isdigit() and len(s) == 8:  # 20250818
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
# Filtro local por fecha
# ---------------------------------------
_DATE_KEYS = {"fecha","Fecha","FECHA","date","Date","DATE","dia","Dia","día","Día","created_at","updated_at","createdAt","updatedAt"}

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
    for k in rows[0].keys():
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
# Fetch HTTP con fallback + unwrap
# ---------------------------------------
def _unwrap_items(data: Any) -> List[Dict[str, Any]]:
    if isinstance(data, dict) and isinstance(data.get("items"), list):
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
            {"date_from": from_iso, "date_to": to_iso, "limit": limit},  # lo que usan tus endpoints
            {"date_from": from_iso, "date_to": to_iso},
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
        url = _build_url(base, {"limit": limit})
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
# DB fallback para catálogos / filtros
# ---------------------------------------
def _db_fetch(kind: str, db: Session, empresa_id: Optional[int] = None) -> List[Dict[str, Any]]:
    if kind == "operadores":
        base = """
            SELECT
              numero_operador AS id,
              nombre_operador,
              numero_telefono,
              id_empresa,
              placas_tractocamion,
              placas_gondola1,
              placas_gondola2,
              capacidad_carga_m3
            FROM operadores
        """
        params: Dict[str, Any] = {}
        if empresa_id:
            base += " WHERE id_empresa = :eid ORDER BY nombre_operador"
            params["eid"] = int(empresa_id)
        else:
            base += " ORDER BY nombre_operador"
        return [dict(r) for r in db.execute(text(base), params).mappings().all()]

    if kind == "empresas":
        sql = """
          SELECT
            id_empresa AS id,
            nombre_empresa AS nombre,
            COALESCE(plazo, NULL)  AS plazo,
            COALESCE(cuenta, NULL) AS cuenta,
            COALESCE(banco, NULL)  AS banco
          FROM empresas
          ORDER BY nombre_empresa
        """
        return [dict(r) for r in db.execute(text(sql)).mappings().all()]

    return []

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
    "cargas":      ["id", "folio", "fecha", "hora", "operador", "tel_operador",
                    "placas_tracto", "gondola1", "gondola2", "destino", "m3_cargados"],
    "descargas":   ["id", "folio", "fecha", "operador", "m3_mina", "m3_desc_g1",
                    "m3_desc_g2", "total", "dif", "ticket_g1", "ticket_g2"],
    "operadores":  ["id", "nombre_operador", "numero_telefono", "id_empresa",
                    "placas_tractocamion", "placas_gondola1", "placas_gondola2", "capacidad_carga_m3"],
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

def _pdf_common(kind: str, period: str, from_: Optional[str], to_: Optional[str],
                db: Session | None = None, empresa_id: Optional[int] = None) -> StreamingResponse:
    f, t, _ = _resolve_period(period, from_, to_)
    res = _try_many(kind, f, t, limit=100000)
    rows = res["data"] if isinstance(res["data"], list) else []

    # Fallback a DB para catálogos y para filtrar operadores por empresa
    if (not rows) or (kind == "operadores" and empresa_id is not None):
        if db is None:
            raise HTTPException(status_code=500, detail="DB no disponible para fallback")
        rows = _db_fetch(kind, db, empresa_id=empresa_id)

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
# Endpoints
# ---------------------------------------
@router.get("/version")
def version():
    return {"reportes_version": "v10-empresaid-operadores-fallbackdb-2025-09-23",
            "now": datetime.utcnow().isoformat(),
            "base": REPORTES_BASE}

@router.get("/health")
def health():
    return {"ok": True, "testclient": False, "base": REPORTES_BASE}

@router.get("/diag", dependencies=[Depends(role_required("admin"))])
def diag(
    kind: str = Query(..., pattern="^(cargas|descargas|operadores|empresas)$"),
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    empresa_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    f, t, _ = _resolve_period(period, from_, to_)
    res = _try_many(kind, f, t, limit=100000)
    data = res["data"] if isinstance(res["data"], list) else []
    if (not data) or (kind == "operadores" and empresa_id is not None):
        data = _db_fetch(kind, db, empresa_id=empresa_id)
    out = {
        "kind": kind,
        "period": {"from": f, "to": t},
        "count": len(data),
        "meta": {
            "ok": res["ok"],
            "source": "http_internal",
            "attempts": res["attempts"],
            "picked": res["picked"],
            "error": res["error"],
            "local_filter": res["local_filter"],
            "first_row_keys": list(data[0].keys()) if data else [],
        },
        "preview": data[:3],
    }
    return JSONResponse(out)

# ---- PDFs (solo ADMIN) ----
@router.get("/cargas/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_cargas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    return _pdf_common("cargas", period, from_, to_, db=db)

@router.get("/descargas/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_descargas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    return _pdf_common("descargas", period, from_, to_, db=db)

@router.get("/operadores/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_operadores(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    empresa_id: Optional[int] = Query(None, description="Filtrar por empresa"),
    db: Session = Depends(get_db),
):
    return _pdf_common("operadores", period, from_, to_, db=db, empresa_id=empresa_id)

@router.get("/empresas/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_empresas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    return _pdf_common("empresas", period, from_, to_, db=db)
