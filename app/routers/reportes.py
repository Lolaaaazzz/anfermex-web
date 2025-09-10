# app/routers/reportes.py
from __future__ import annotations

from fastapi import APIRouter, Query, Response
from fastapi.responses import StreamingResponse, JSONResponse
from datetime import date, datetime, timedelta
from typing import Dict, List, Optional, Tuple, Any
import io
import os
import re
import json
import urllib.parse
import urllib.request

# -----------------------------
# Router
# -----------------------------
router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# -----------------------------
# Utilidades de fechas
# -----------------------------
ISO = "%Y-%m-%d"
DMY = "%d/%m/%Y"

def _to_iso(s: str) -> Optional[str]:
    """Normaliza fechas 'YYYY-MM-DD' o 'dd/mm/aaaa' a ISO (YYYY-MM-DD)."""
    if not s:
        return None
    s = s.strip()
    # ISO directo
    try:
        return datetime.strptime(s, ISO).date().isoformat()
    except Exception:
        pass
    # dd/mm/aaaa
    try:
        return datetime.strptime(s, DMY).date().isoformat()
    except Exception:
        pass
    return None

def _first_last_of_week(d: date) -> Tuple[date, date]:
    start = d - timedelta(days=d.weekday())  # lunes
    end = start + timedelta(days=6)          # domingo
    return start, end

def _first_last_of_month(d: date) -> Tuple[date, date]:
    first = d.replace(day=1)
    if d.month == 12:
        next_first = d.replace(year=d.year + 1, month=1, day=1)
    else:
        next_first = d.replace(month=d.month + 1, day=1)
    last = next_first - timedelta(days=1)
    return first, last

def _resolve_period(
    period: str,
    from_: Optional[str],
    to_: Optional[str],
) -> Tuple[str, str, Dict[str, Any]]:
    """Devuelve (from_iso, to_iso, meta)."""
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
        # default a today
        f = t = today.isoformat()

    meta["from"] = f
    meta["to"] = t
    return f, t, meta

# -----------------------------
# HTTP helper
# -----------------------------
def _http_get_json(url: str, timeout: float = 30.0) -> Tuple[int, Any]:
    """GET simple que devuelve (status, json|None)."""
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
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

def _app_base() -> str:
    """Arma la base canonical del propio servicio para auto-consultarse."""
    # Railway publica tu app en /app/..., pero los endpoints están en raíz.
    # Usamos una ruta relativa (sin host). Esto hace que funcione local y en prod.
    return ""   # relativo a la misma app

def _build_url(path: str, params: Dict[str, Any]) -> str:
    q = {k: v for k, v in params.items() if v is not None and v != ""}
    query = urllib.parse.urlencode(q, doseq=True)
    if query:
        return f"{path}?{query}"
    return path

# -----------------------------
# Filtro local
# -----------------------------
def _parse_row_date(v: Any) -> Optional[str]:
    """Extrae una fecha ISO desde un valor de fila."""
    if v is None:
        return None
    if isinstance(v, str):
        return _to_iso(v)
    return None

def _local_filter_by_date(rows: List[Dict[str, Any]], from_iso: str, to_iso: str) -> List[Dict[str, Any]]:
    """Filtra filas por campo 'fecha' (o variante) en memoria."""
    if not rows:
        return rows

    keys = list(rows[0].keys())
    # candidatos de nombre de columna
    cand = [k for k in keys if k.lower() in ("fecha", "date", "dia", "día")]
    if not cand:
        # nada que filtrar
        return rows
    key = cand[0]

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
    return out

# -----------------------------
# Fetch con fallback
# -----------------------------
def _try_many(kind: str, from_iso: str, to_iso: str, limit: int = 100000) -> Dict[str, Any]:
    """
    Intenta varias formas de llamar a /api/cargas o /api/descargas
    y si no hay datos, cae a /api/{kind}?limit=100000 y filtra localmente.
    """
    assert kind in ("cargas", "descargas", "operadores", "empresas")

    attempts: List[Dict[str, Any]] = []
    picked: Optional[Dict[str, Any]] = None
    rows: List[Dict[str, Any]] = []
    local_filter: Optional[Dict[str, Any]] = None
    ok = True
    error = None

    # 1) listas de rutas a probar con FROM/TO
    if kind in ("cargas", "descargas"):
        base = f"/api/{kind}"
        # variaciones de parámetros que tu backend podría aceptar
        param_variants = [
            {"from": from_iso, "to": to_iso, "limit": limit},
            {"from": fr_dd := datetime.strptime(from_iso, ISO).strftime(DMY),
             "to": to_dd := datetime.strptime(to_iso, ISO).strftime(DMY), "limit": limit},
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

            # día exacto
            {"fecha": from_iso, "limit": limit},
            {"fecha": fr_dd, "limit": limit},
            {"date": from_iso, "limit": limit},
            {"date": fr_dd, "limit": limit},
            {"day": from_iso, "limit": limit},
            {"day": fr_dd, "limit": limit},
        ]

        # probar
        for params in param_variants:
            url = _build_url(base, params)
            status, data = _http_get_json(url)
            attempts.append({"url": url, "status": status, "count": (len(data) if isinstance(data, list) else 0)})
            if status == 200 and isinstance(data, list) and len(data) > 0:
                picked = {"url": url, "status": status}
                rows = data
                break

        # 2) fallback: trae todo y filtra localmente
        if not rows:
            url_all = _build_url(base, {"limit": limit})
            status, data = _http_get_json(url_all)
            attempts.append({"url": url_all, "status": status, "count": (len(data) if isinstance(data, list) else 0)})
            if status == 200 and isinstance(data, list) and len(data) > 0:
                rows = _local_filter_by_date(data, from_iso, to_iso)
                picked = {"url": url_all, "status": status}
                local_filter = {"applied": True, "kept": len(rows), "total": len(data)}
            else:
                local_filter = {"applied": False}

    else:
        # operadores / empresas (no dependen de fecha)
        base = f"/api/{kind}"
        url = _build_url(base, {"limit": 100000})
        status, data = _http_get_json(url)
        attempts.append({"url": url, "status": status, "count": (len(data) if isinstance(data, list) else 0)})
        if status == 200 and isinstance(data, list):
            picked = {"url": url, "status": status}
            rows = data
        else:
            ok = False
            error = "No pude obtener datos."

    out = {
        "ok": ok,
        "source": "http_internal",
        "attempts": attempts,
        "picked": picked,
        "rows": len(rows),
        "error": error,
        "local_filter": local_filter,
        "data": rows,
    }
    return out

# -----------------------------
# PDF helpers (ReportLab)
# -----------------------------
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
)

LOGO_PATH = "app/static/assets/anfermex_mineria.png"

def _logo_flowable(max_w=380, max_h=90):
    try:
        img = Image(LOGO_PATH)
        img._restrictSize(max_w, max_h)
        return img
    except Exception:
        # si falla el logo, no truena el PDF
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

def _build_pdf_report(
    titulo: str,
    periodo: Tuple[str, str],
    rows: List[Dict[str, Any]],
    columns: List[str]
) -> bytes:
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
    elems.append(Table([[""]], colWidths=[450], style=TableStyle([("LINEBELOW", (0, 0), (-1, -1), 1, colors.HexColor("#0e2a38"))])))

    if not rows:
        elems.append(Spacer(1, 10))
        elems.append(Paragraph("No hay datos para los criterios seleccionados.", body))
    else:
        elems.append(Spacer(1, 10))
        elems.append(_table(rows, columns))

    doc.build(elems)
    return buf.getvalue()

# -----------------------------
# Endpoints
# -----------------------------
@router.get("/version")
def version():
    return {"reportes_version": "v7-localfilter-2025-09-10", "now": datetime.utcnow().isoformat()}

@router.get("/health")
def health():
    return {"ok": True, "testclient": False}

@router.get("/diag")
def diag(
    kind: str = Query(..., regex="^(cargas|descargas|operadores|empresas)$"),
    period: str = Query("today", regex="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
):
    f, t, meta_p = _resolve_period(period, from_, to_)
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
        },
        "preview": res["data"][:3] if isinstance(res["data"], list) else [],
    }
    return JSONResponse(out)

# --------- columnas por tipo ----------
COLUMNS = {
    "cargas":  ["id", "folio", "fecha", "hora", "operador", "tel_operador", "placas_tracto", "gondola1", "gondola2", "destino", "m3_cargados"],
    "descargas": ["id", "folio", "fecha", "operador", "m3_mina", "m3_g1", "m3_g2", "total", "dif", "ticket_g1", "ticket_g2"],
    "operadores": ["id", "nombre", "telefono", "empresa", "tracto", "g1", "g2"],
    "empresas": ["id", "nombre", "plazo", "cuenta", "banco"],
}

def _trim_columns(rows: List[Dict[str, Any]], columns: List[str]) -> List[Dict[str, Any]]:
    """Recorta al set de columnas esperado (si no existen, deja vacío)."""
    out: List[Dict[str, Any]] = []
    for r in rows:
        out.append({c: r.get(c, "") if r.get(c) is not None else "" for c in columns})
    return out

def _pdf_common(kind: str, period: str, from_: Optional[str], to_: Optional[str]) -> StreamingResponse:
    f, t, _ = _resolve_period(period, from_, to_)
    res = _try_many(kind, f, t, limit=100000)
    rows = res["data"] if isinstance(res["data"], list) else []
    columns = COLUMNS[kind]
    rows = _trim_columns(rows, columns)

    titulo = {
        "cargas": "Reporte de Cargas",
        "descargas": "Reporte de Descargas",
        "operadores": "Catálogo de Operadores",
        "empresas": "Catálogo de Empresas",
    }[kind]

    pdf = _build_pdf_report(titulo, (f, t), rows, columns)
    fn = f"reporte_{kind}_{f}_{t}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf", headers={"Content-Disposition": f'inline; filename="{fn}"'})

@router.get("/cargas/pdf")
def pdf_cargas(
    period: str = Query("today", regex="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
):
    return _pdf_common("cargas", period, from_, to_)

@router.get("/descargas/pdf")
def pdf_descargas(
    period: str = Query("today", regex="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
):
    return _pdf_common("descargas", period, from_, to_)

@router.get("/operadores/pdf")
def pdf_operadores(
    period: str = Query("today", regex="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
):
    # Para catálogos, el periodo sólo se imprime (no filtra)
    return _pdf_common("operadores", period, from_, to_)

@router.get("/empresas/pdf")
def pdf_empresas(
    period: str = Query("today", regex="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
):
    # Para catálogos, el periodo sólo se imprime (no filtra)
    return _pdf_common("empresas", period, from_, to_)
