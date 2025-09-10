# app/routers/reportes.py
from __future__ import annotations
from fastapi import APIRouter, Query, Response, HTTPException
from fastapi.responses import StreamingResponse, JSONResponse
from datetime import datetime, date, timedelta
from typing import List, Dict, Any, Tuple, Optional, Iterable
import io
import os
import urllib.parse
import json
import urllib.request

# ============ Router ============
router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# ============ Utilidades de fechas ============

def _today() -> date:
    return datetime.utcnow().date()

def _week_bounds(d: date) -> Tuple[date, date]:
    # Lunes-domingo
    start = d - timedelta(days=d.weekday())
    end = start + timedelta(days=6)
    return start, end

def _month_bounds(d: date) -> Tuple[date, date]:
    start = d.replace(day=1)
    if start.month == 12:
        nxt = start.replace(year=start.year + 1, month=1, day=1)
    else:
        nxt = start.replace(month=start.month + 1, day=1)
    end = nxt - timedelta(days=1)
    return start, end

def _parse_date(s: str) -> date:
    for fmt in ("%Y-%m-%d", "%d/%m/%Y"):
        try:
            return datetime.strptime(s, fmt).date()
        except Exception:
            pass
    raise ValueError(f"Formato de fecha inválido: {s}")

def _period_from_query(
    period: str = "today",
    from_: Optional[str] = None,
    to: Optional[str] = None,
) -> Dict[str, date]:
    period = (period or "today").lower().strip()
    if period == "today":
        d = _today()
        return {"from": d, "to": d}
    if period == "week":
        a, b = _week_bounds(_today())
        return {"from": a, "to": b}
    if period == "month":
        a, b = _month_bounds(_today())
        return {"from": a, "to": b}
    if period == "custom":
        if not from_ or not to:
            raise HTTPException(400, "Cuando period=custom debes enviar &from=YYYY-MM-DD&to=YYYY-MM-DD")
        return {"from": _parse_date(from_), "to": _parse_date(to)}
    raise HTTPException(400, f"period inválido: {period}")

# ============ HTTP GET JSON ============

def http_get_json(url: str, timeout: float = 25.0) -> Tuple[int, Any]:
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            code = resp.getcode()
            raw = resp.read()
            try:
                data = json.loads(raw.decode("utf-8"))
            except Exception:
                data = raw.decode("utf-8", errors="ignore")
            return code, data
    except Exception as e:
        return 599, {"error": str(e), "url": url}

def _build_url(base: str, **params) -> str:
    qs = urllib.parse.urlencode({k: v for k, v in params.items() if v is not None})
    return f"{base}?{qs}" if qs else base

# ============ Parseo de filas y filtrado local por fecha ============

_DATE_KEYS_DEFAULT = (
    "fecha", "fecha_carga", "fecha_registro", "date", "created_at", "createdAt",
    "f_carga", "f_fecha"
)

def _parse_date_any(s: str) -> Optional[date]:
    if not s or not isinstance(s, str):
        return None
    s = s.strip()
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%Y/%m/%d", "%d-%m-%Y"):
        try:
            return datetime.strptime(s, fmt).date()
        except Exception:
            pass
    return None

def _row_date(row: Dict[str, Any], extra_keys: Iterable[str] = ()) -> Optional[date]:
    for key in list(extra_keys) + list(_DATE_KEYS_DEFAULT):
        v = row.get(key)
        if isinstance(v, str):
            d = _parse_date_any(v)
            if d:
                return d
    for _, v in row.items():
        if isinstance(v, dict):
            d = _row_date(v, extra_keys=extra_keys)
            if d:
                return d
    return None

def _local_filter_by_period(rows: List[Dict[str, Any]],
                            dfrom: date,
                            dto: date,
                            extra_date_keys: Iterable[str] = ()) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for r in rows:
        dr = _row_date(r, extra_keys=extra_date_keys)
        if dr and dfrom <= dr <= dto:
            out.append(r)
    return out

def _extract_rows_from_payload(status: int, data: Any) -> List[Dict[str, Any]]:
    rows: List[Dict[str, Any]] = []
    if status == 200:
        if isinstance(data, list):
            rows = [x for x in data if isinstance(x, dict)]
        elif isinstance(data, dict):
            for key in ("data", "rows", "items", "cargas", "descargas", "records", "result", "lista"):
                v = data.get(key)
                if isinstance(v, list):
                    rows = [x for x in v if isinstance(x, dict)]
                    if rows:
                        break
            if not rows:
                for v in data.values():
                    if isinstance(v, list):
                        rows = [x for x in v if isinstance(x, dict)]
                        if rows:
                            break
    return rows

def fetch_rows(kind: str, period: Dict[str, date]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Intenta pedir con filtros; si la API no filtra, pide TODO y filtra localmente por fecha.
    kind: 'cargas' | 'descargas'
    """
    base = "/api/cargas" if kind == "cargas" else "/api/descargas"
    dfrom, dto = period["from"], period["to"]

    attempts: List[Dict[str, Any]] = []
    collected: List[Dict[str, Any]] = []

    param_variants = [
        {"from": dfrom.isoformat(), "to": dto.isoformat(), "limit": 100000},
        {"fecha_desde": dfrom.isoformat(), "fecha_hasta": dto.isoformat(), "limit": 100000},
        {"desde": dfrom.isoformat(), "hasta": dto.isoformat(), "limit": 100000},
        {"fechaini": dfrom.isoformat(), "fechafin": dto.isoformat(), "limit": 100000},
        {"start_date": dfrom.isoformat(), "end_date": dto.isoformat(), "limit": 100000},
        {"date_from": dfrom.isoformat(), "date_to": dto.isoformat(), "limit": 100000},
        {"inicio": dfrom.isoformat(), "fin": dto.isoformat(), "limit": 100000},
        {"start": dfrom.isoformat(), "end": dto.isoformat(), "limit": 100000},
        # dd/mm/yyyy
        {"from": dfrom.strftime("%d/%m/%Y"), "to": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"fecha_desde": dfrom.strftime("%d/%m/%Y"), "fecha_hasta": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"desde": dfrom.strftime("%d/%m/%Y"), "hasta": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"fechaini": dfrom.strftime("%d/%m/%Y"), "fechafin": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"start_date": dfrom.strftime("%d/%m/%Y"), "end_date": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"date_from": dfrom.strftime("%d/%m/%Y"), "date_to": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"inicio": dfrom.strftime("%d/%m/%Y"), "fin": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"start": dfrom.strftime("%d/%m/%Y"), "end": dto.strftime("%d/%m/%Y"), "limit": 100000},
        # día exacto
        {"fecha": dfrom.isoformat(), "limit": 100000},
        {"date": dfrom.isoformat(), "limit": 100000},
        {"day": dfrom.isoformat(), "limit": 100000},
    ]

    for params in param_variants:
        url = _build_url(base, **params)
        st, payload = http_get_json(url)
        rows = _extract_rows_from_payload(st, payload)
        attempts.append({"url": url, "status": st, "count": len(rows)})
        if rows:
            collected = rows
            break

    if not collected:
        bulk_urls = [
            _build_url(base, limit=100000),
            _build_url(base + "/list", limit=100000),
            _build_url(base + "/range", limit=100000),
            _build_url(base + "/filtrar", limit=100000),
            _build_url(base + "/dia", limit=100000),
        ]
        extra = os.getenv("REPORTS_EXTRA_CARGAS_URLS" if kind == "cargas" else "REPORTS_EXTRA_DESCARGAS_URLS", "")
        for frag in [x.strip() for x in extra.split(",") if x.strip()]:
            bulk_urls.append(_build_url(frag if frag.startswith("/") else ("/" + frag), limit=100000))

        raw_all: List[Dict[str, Any]] = []
        for url in bulk_urls:
            st, payload = http_get_json(url)
            rows = _extract_rows_from_payload(st, payload)
            attempts.append({"url": url, "status": st, "count": len(rows)})
            if rows:
                raw_all = rows
                break

        if raw_all:
            collected = _local_filter_by_period(raw_all, dfrom, dto)

    meta = {
        "ok": True,
        "source": "http_internal",
        "attempts": attempts,
        "picked": None,
        "rows": len(collected),
        "error": None,
        "local_filter": {"applied": bool(not collected and attempts)}
    }
    return collected, meta

# ============ DIAGNÓSTICO ============

@router.get("/diag")
def diag(kind: str = Query("cargas", regex="^(cargas|descargas)$"),
         period: str = "today",
         from_: Optional[str] = Query(None, alias="from"),
         to: Optional[str] = None):
    per = _period_from_query(period, from_, to)
    rows, meta = fetch_rows(kind, per)
    # Vista previa compacta (primeras 3 filas)
    preview = rows[:3]
    return JSONResponse({
        "kind": kind,
        "period": {"from": per["from"].isoformat(), "to": per["to"].isoformat()},
        "count": len(rows),
        "meta": meta,
        "preview": preview,
    })

# ============ HEALTH & VERSION ============

@router.get("/health")
def health():
    return {"ok": True, "testclient": False}

@router.get("/version")
def version():
    return {"reportes_version": "v6-router-fallback-2025-09-09", "now": datetime.utcnow().isoformat()}

# ============ PDF (ReportLab) ============

from reportlab.lib.pagesizes import LETTER
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image

def _find_logo_path() -> Optional[str]:
    candidates = [
        "app/static/assets/anfermex_mineria.jpg",
        "app/static/assets/anfermex_mineria.png",
        "app/static/assets/ANFERMEX MINERIA.jpg",
        "app/static/assets/logo.png",
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    return None

def _build_header(title: str, per: Dict[str, date]) -> List[Any]:
    elems: List[Any] = []
    logo = _find_logo_path()
    if logo:
        img = Image(logo, width=260, height=80)  # ajusta si quieres
        elems.append(img)
        elems.append(Spacer(1, 6))

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "H1",
        parent=styles["Heading1"],
        alignment=1,  # centrado
        textColor=colors.HexColor("#0b2740"),
        spaceBefore=6,
        spaceAfter=6,
    )
    sub_style = ParagraphStyle(
        "sub",
        parent=styles["Normal"],
        alignment=1,
        textColor=colors.HexColor("#4d4d4d"),
    )
    elems.append(Paragraph(title, title_style))
    elems.append(Paragraph(
        f"Periodo: {per['from'].isoformat()} a {per['to'].isoformat()}",
        sub_style
    ))
    # línea
    tbl = Table([[" "]], colWidths=[500])
    tbl.setStyle(TableStyle([
        ("LINEABOVE", (0,0), (-1,0), 1, colors.HexColor("#0b2740")),
    ]))
    elems.append(Spacer(1, 6))
    elems.append(tbl)
    elems.append(Spacer(1, 10))
    return elems

def _rows_to_table(kind: str, rows: List[Dict[str, Any]]) -> Table:
    # Selecciona columnas visibles (ajusta si quieres algo más fiel a app_anfermex)
    if kind == "cargas":
        headers = ["ID", "Folio", "Fecha", "Hora", "Operador", "Tracto", "G1", "G2", "M³", "Destino"]
        def pick(r):
            return [
                r.get("id",""),
                r.get("folio",""),
                r.get("fecha","") or r.get("date",""),
                r.get("hora",""),
                r.get("operador",""),
                r.get("placas_tracto","") or r.get("tracto",""),
                r.get("gondola1",""),
                r.get("gondola2",""),
                r.get("m3_cargados","") or r.get("m3",""),
                r.get("destino",""),
            ]
    else:
        headers = ["ID", "Folio", "Fecha", "Operador", "M³ mina", "M³ G1", "M³ G2", "TOTAL", "DIF", "Ticket G1", "Ticket G2"]
        def pick(r):
            return [
                r.get("id",""),
                r.get("folio",""),
                r.get("fecha","") or r.get("date",""),
                r.get("operador",""),
                r.get("m3_mina",""),
                r.get("m3_g1",""),
                r.get("m3_g2",""),
                r.get("total",""),
                r.get("dif",""),
                r.get("ticket_g1",""),
                r.get("ticket_g2",""),
            ]

    data = [headers] + [pick(r) for r in rows]
    tbl = Table(data, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#0b2740")),
        ("TEXTCOLOR", (0,0), (-1,0), colors.white),
        ("FONTNAME", (0,0), (-1,0), "Helvetica-Bold"),
        ("ALIGN", (0,0), (-1,0), "CENTER"),

        ("GRID", (0,0), (-1,-1), 0.25, colors.grey),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.lightgrey]),
        ("FONTSIZE", (0,0), (-1,-1), 8),
        ("ALIGN", (0,1), (-1,-1), "CENTER"),
    ]))
    return tbl

def _make_pdf(kind: str, per: Dict[str, date], rows: List[Dict[str, Any]]) -> bytes:
    buff = io.BytesIO()
    doc = SimpleDocTemplate(buff, pagesize=LETTER, topMargin=18, bottomMargin=18, leftMargin=24, rightMargin=24)

    elems: List[Any] = []
    title = "Reporte de Cargas" if kind == "cargas" else "Reporte de Descargas"
    elems += _build_header(title, per)

    if not rows:
        styles = getSampleStyleSheet()
        elems.append(Paragraph("No hay datos para los criterios seleccionados.", styles["Normal"]))
    else:
        elems.append(_rows_to_table(kind, rows))

    doc.build(elems)
    return buff.getvalue()

# ============ Endpoints de PDF ============

def _pdf_response(pdf_bytes: bytes, filename: str) -> Response:
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{filename}"'}
    )

@router.get("/cargas/pdf")
def pdf_cargas(period: str = "today",
               from_: Optional[str] = Query(None, alias="from"),
               to: Optional[str] = None):
    per = _period_from_query(period, from_, to)
    rows, _meta = fetch_rows("cargas", per)
    pdf = _make_pdf("cargas", per, rows)
    fname = f"Reporte_Cargas_{per['from'].isoformat()}_{per['to'].isoformat()}.pdf"
    return _pdf_response(pdf, fname)

@router.get("/descargas/pdf")
def pdf_descargas(period: str = "today",
                  from_: Optional[str] = Query(None, alias="from"),
                  to: Optional[str] = None):
    per = _period_from_query(period, from_, to)
    rows, _meta = fetch_rows("descargas", per)
    pdf = _make_pdf("descargas", per, rows)
    fname = f"Reporte_Descargas_{per['from'].isoformat()}_{per['to'].isoformat()}.pdf"
    return _pdf_response(pdf, fname)
