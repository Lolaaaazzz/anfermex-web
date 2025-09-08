# app/routers/reportes.py
from __future__ import annotations

from fastapi import APIRouter, Query, Request
from fastapi.responses import StreamingResponse, JSONResponse
from typing import Any, Dict, List, Tuple, Optional, Iterable
from datetime import datetime, timedelta, date
from pathlib import Path
from io import BytesIO
import urllib.request
import urllib.parse
import os
import json
import math

# =============== ReportLab ===============
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_LEFT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer, Image, PageBreak
)
from reportlab.pdfgen import canvas

router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# =========================================================
#        CONFIG / PATHS / LOGO
# =========================================================
BASE_DIR = Path(__file__).resolve().parents[1]                   # /app/app
ASSETS_DIR = BASE_DIR / "static" / "assets"
LOGO_PATH = ASSETS_DIR / "anfermex_mineria.jpg"                  # nombre estándar (sin espacios)

HEADER_COLOR = colors.HexColor("#1b365d")  # azul corporativo
GRID_COLOR   = colors.HexColor("#d0d7e2")
ROW_ALT      = [colors.white, colors.HexColor("#f7f9fc")]

PAGE_SIZE = A4
MARGINS = dict(leftMargin=24, rightMargin=24, topMargin=24, bottomMargin=28)

# =========================================================
#        STYLES
# =========================================================
_styles = getSampleStyleSheet()
ST_TITLE = _styles["Title"]
ST_NORMAL = _styles["Normal"]
ST_SMALL = ParagraphStyle(
    "Small",
    parent=ST_NORMAL,
    fontSize=8,
    leading=10
)
ST_RIGHT = ParagraphStyle(
    "Right",
    parent=ST_NORMAL,
    alignment=TA_RIGHT
)
ST_CENTER = ParagraphStyle(
    "Center",
    parent=ST_NORMAL,
    alignment=TA_CENTER
)
ST_HIGHLIGHT = ParagraphStyle(
    "Highlight",
    parent=ST_NORMAL,
    textColor=HEADER_COLOR,
    spaceAfter=6
)

# =========================================================
#        UTILS: LOGO Y BASE URL
# =========================================================
def get_logo_path() -> Optional[Path]:
    """
    Devuelve una ruta absoluta válida al logo.
    1) ENV REPORTS_LOGO_PATH
    2) app/static/assets/anfermex_mineria.jpg
    """
    env = os.getenv("REPORTS_LOGO_PATH")
    if env:
        p = Path(env)
        if p.exists():
            return p
    if LOGO_PATH.exists():
        return LOGO_PATH
    return None

def server_base(request: Request) -> str:
    scheme = request.url.scheme
    host = request.headers.get("host", "")
    return f"{scheme}://{host}"

def http_get_json(url: str, timeout: float = 20.0) -> Tuple[int, Any]:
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

def q(params: Dict[str, str]) -> str:
    return urllib.parse.urlencode(params)

# =========================================================
#        PERIODOS / FECHAS
# =========================================================
def _fmt(d: date | datetime) -> str:
    if isinstance(d, datetime):
        d = d.date()
    return d.strftime("%Y-%m-%d")

def start_of_week(d: date) -> date:
    return d - timedelta(days=d.weekday())

def end_of_week(d: date) -> date:
    return start_of_week(d) + timedelta(days=6)

def start_of_month(d: date) -> date:
    return d.replace(day=1)

def end_of_month(d: date) -> date:
    nm = (d.replace(day=28) + timedelta(days=4)).replace(day=1)
    return nm - timedelta(days=1)

def resolve_period(period: str, from_: Optional[str], to: Optional[str]) -> Tuple[str, str]:
    today = datetime.utcnow().date()
    if not period or period == "today":
        d = _fmt(today)
        return d, d
    if period == "week":
        s = start_of_week(today)
        e = end_of_week(today)
        return _fmt(s), _fmt(e)
    if period == "month":
        s = start_of_month(today)
        e = end_of_month(today)
        return _fmt(s), _fmt(e)
    # custom
    if from_ and to:
        return from_, to
    if from_:
        return from_, from_
    d = _fmt(today)
    return d, d

# =========================================================
#        MAPEOS / FORMATEOS DE COLUMNAS
# =========================================================
# Etiquetas amigables (clave->etiqueta)
LABELS = {
    "id": "ID",
    "folio": "Folio",
    "fecha": "Fecha",
    "hora": "Hora",
    "operador": "Operador",
    "tel_operador": "Teléfono",
    "placas_tracto": "Tracto",
    "gondola1": "G1",
    "gondola2": "G2",
    "destino": "Destino",
    "m3": "M³",
    "m3_mina": "M³ mina",
    "m3_g1": "M³ G1",
    "m3_g2": "M³ G2",
    "total": "TOTAL",
    "dif": "DIF",
    "ticket_g1": "Ticket G1",
    "ticket_g2": "Ticket G2",
    # operadores / empresas
    "nombre": "Nombre",
    "empresa": "Empresa",
    "plazo": "Plazo",
    "cuenta": "Cuenta",
    "banco": "Banco",
}

# Orden recomendado por tipo
ORDER_HINT = {
    "cargas": ["id","folio","fecha","hora","operador","placas_tracto","gondola1","gondola2","m3","destino","ticket_g1","ticket_g2"],
    "descargas": ["id","folio","fecha","operador","m3_mina","m3_g1","m3_g2","total","dif","ticket_g1","ticket_g2"],
    "operadores": ["id","nombre","tel_operador","empresa","placas_tracto","gondola1","gondola2"],
    "empresas": ["id","nombre","plazo","cuenta","banco"],
}

# Campos numéricos y su alineación a la derecha
NUMERIC_FIELDS = {"m3","m3_mina","m3_g1","m3_g2","total","dif"}

def normalize_rows(kind: str, rows: List[Dict[str, Any]]) -> Tuple[List[str], List[List[str]]]:
    """
    - Selecciona columnas relevantes en orden.
    - Aplica etiquetas Friendly (LABELS).
    - Formatea números y fechas/horas a cadenas.
    Retorna (headers_labels, data_rows).
    """
    if not rows:
        return ["Sin datos"], [["—"]]

    # columnas disponibles
    cols = set()
    for r in rows:
        cols.update(list(r.keys()))

    # orden pretendido
    preferred = ORDER_HINT.get(kind, list(cols))
    final_cols = [c for c in preferred if c in cols]
    # si faltan, añadimos al final
    for c in cols:
        if c not in final_cols:
            final_cols.append(c)

    # etiquetas
    headers = [LABELS.get(c, c) for c in final_cols]

    # formateo por fila
    data: List[List[str]] = []
    for r in rows:
        row: List[str] = []
        for c in final_cols:
            v = r.get(c, "")
            # fecha/hora en texto limpio (si vienen como enteros o sin separador)
            if c == "fecha" and isinstance(v, str) and len(v) >= 8:
                row.append(v)
                continue
            if c == "hora":
                # si viene "27480" => "07:38" tipo hh:mm
                try:
                    s = str(v)
                    if s.isdigit():
                        # casos tipo 5 dígitos (minutos) o 6 (hhmmss)
                        if len(s) == 5: # mm??? -> no fiable, lo dejamos
                            row.append(s)
                        elif len(s) in (4,6):
                            hh = s[0:2]
                            mm = s[2:4]
                            row.append(f"{hh}:{mm}")
                        else:
                            row.append(s)
                    else:
                        row.append(s)
                except Exception:
                    row.append(str(v))
                continue

            # numéricos a 2 decimales si aplica
            if c in NUMERIC_FIELDS:
                try:
                    row.append(f"{float(v):,.2f}")
                except Exception:
                    row.append(str(v))
                continue

            row.append(str(v) if v is not None else "")
        data.append(row)

    return headers, data

# =========================================================
#        FETCH A TUS ENDPOINTS EXISTENTES
# =========================================================
CARGAS_PATH = "/api/cargas"
DESCARGAS_PATH = "/api/descargas"
OPERADORES_PATH = "/api/operadores"
EMPRESAS_PATH = "/api/empresas"

def fetch_rows(request: Request, kind: str, desde: str, hasta: str) -> Tuple[List[Dict], Dict]:
    base = server_base(request)
    meta = {"ok": True, "source": "http_internal", "status": None, "rows": 0, "error": None, "url": ""}

    try:
        if kind == "cargas":
            url = f"{base}{CARGAS_PATH}?{q({'from':desde,'to':hasta})}"
        elif kind == "descargas":
            url = f"{base}{DESCARGAS_PATH}?{q({'from':desde,'to':hasta})}"
        elif kind == "operadores":
            url = f"{base}{OPERADORES_PATH}"
        elif kind == "empresas":
            url = f"{base}{EMPRESAS_PATH}"
        else:
            return [], {"ok": False, "error": f"kind '{kind}' no soportado"}

        meta["url"] = url
        status, data = http_get_json(url)
        meta["status"] = status

        if status == 200 and isinstance(data, list):
            rows = data
        elif status == 200 and isinstance(data, dict) and "data" in data and isinstance(data["data"], list):
            rows = data["data"]
        else:
            rows = []

        meta["rows"] = len(rows)
        return rows, meta

    except Exception as e:
        meta["ok"] = False
        meta["error"] = str(e)
        return [], meta

# =========================================================
#        TOTALES / RESÚMENES
# =========================================================
def totals_for_kind(kind: str, rows: List[Dict[str, Any]]) -> Optional[str]:
    if not rows:
        return None

    if kind == "cargas":
        # claves candidatas para m3 cargados
        cands = ("m3","m3_cargados","M3","m3Cargados")
        total = None
        for k in cands:
            try:
                total = sum(float(r.get(k, 0) or 0) for r in rows)
                break
            except Exception:
                continue
        return f"<b>Total M³ cargados:</b> {total:,.2f}" if total is not None else None

    if kind == "descargas":
        def try_sum(keys: Iterable[str]) -> Optional[float]:
            for k in keys:
                try:
                    return sum(float(r.get(k, 0) or 0) for r in rows)
                except Exception:
                    continue
            return None

        mina = try_sum(("m3_mina","mina","m3Mina"))
        g1   = try_sum(("m3_g1","g1","m3G1"))
        g2   = try_sum(("m3_g2","g2","m3G2"))
        tot  = try_sum(("total","m3_total","TOTAL"))

        parts = []
        if mina is not None: parts.append(f"MinA: {mina:,.2f}")
        if g1   is not None: parts.append(f"G1: {g1:,.2f}")
        if g2   is not None: parts.append(f"G2: {g2:,.2f}")
        if tot  is not None: parts.append(f"Total: {tot:,.2f}")
        return "<b>Totales – Descargas:</b> " + "  •  ".join(parts) if parts else None

    return None

# =========================================================
#        HEADER / FOOTER / DOC BUILDER
# =========================================================
def _header_flowables(title: str, subtitle: Optional[str]) -> List:
    elems: List = []
    logo = get_logo_path()
    if logo:
        try:
            elems.append(Image(str(logo), width=220))
        except Exception:
            pass
    elems.append(Spacer(1, 6))
    elems.append(Paragraph(title, ST_TITLE))
    if subtitle:
        elems.append(Paragraph(subtitle, ST_NORMAL))
    elems.append(Spacer(1, 10))
    return elems

def _footer(canvas_: canvas.Canvas, doc):
    """
    Footer con numeración de página + fecha/hora.
    """
    canvas_.saveState()
    w, h = PAGE_SIZE
    timestamp = datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")
    text = f"Generado: {timestamp}  |  Página {doc.page}"
    canvas_.setFont("Helvetica", 8)
    canvas_.setFillColor(colors.grey)
    canvas_.drawRightString(w - 24, 18, text)
    canvas_.restoreState()

def build_pdf(elements: List, filename: str) -> StreamingResponse:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=PAGE_SIZE, **MARGINS)
    doc.build(elements, onFirstPage=_footer, onLaterPages=_footer)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{filename}"'})

# =========================================================
#        ENDPOINTS AUXILIARES
# =========================================================
@router.get("/version")
def version():
    return {"reportes_version": "v8-enterprise", "now": datetime.utcnow().isoformat()}

@router.get("/health")
def health():
    return {"ok": True, "testclient": False}

@router.get("/echo")
def echo(period: str = "today",
         from_: Optional[str] = Query(None, alias="from"),
         to: Optional[str] = None,
         debug: int = 0):
    d, h = resolve_period(period, from_, to)
    return {"received": {"period": period, "from": d, "to": h, "debug": debug}}

@router.get("/ui-config")
def ui_config():
    return {
        "kinds": ["cargas","descargas","operadores","empresas"],
        "periods": ["today","week","month","custom"]
    }

@router.get("/testpdf")
def testpdf():
    elems: List = []
    elems += _header_flowables("Prueba de PDF", "Encabezado con logo + título + subtítulo")
    elems += [Paragraph("Hola ANFERMEX.", ST_NORMAL), Spacer(1, 8)]
    t = Table([["Col A","Col B"],["1","2"]])
    t.setStyle(TableStyle([("GRID",(0,0),(-1,-1),.5,colors.black)]))
    elems.append(t)
    return build_pdf(elems, "test.pdf")

# =========================================================
#        DIAGNÓSTICO
# =========================================================
@router.get("/diag")
def diag(request: Request,
         kind: str = Query(..., pattern="^(cargas|descargas|operadores|empresas)$"),
         period: str = "today",
         from_: Optional[str] = Query(None, alias="from"),
         to: Optional[str] = None,
         debug: int = 0):
    d, h = resolve_period(period, from_, to)
    rows, meta = fetch_rows(request, kind, d, h)

    # preview de tabla
    preview = rows[:5] if isinstance(rows, list) else []
    table_preview = None
    if preview:
        headers, data = normalize_rows(kind, preview)
        table_preview = [headers] + data

    out = {
        "kind": kind,
        "period": {"from": d, "to": h},
        "count": len(rows),
        "meta": meta,
        "preview": preview
    }
    if debug and table_preview:
        out["table_preview"] = table_preview
    return JSONResponse(out)

# =========================================================
#        PDFs POR TIPO
# =========================================================
def pdf_for_kind(request: Request,
                 kind: str,
                 period: str,
                 from_: Optional[str],
                 to: Optional[str],
                 debug: int = 0,
                 user: Optional[str] = None) -> JSONResponse | StreamingResponse:

    d, h = resolve_period(period, from_, to)
    rows, meta = fetch_rows(request, kind, d, h)

    title_map = {
        "cargas": "Reporte de Cargas",
        "descargas": "Reporte de Descargas",
        "operadores": "Catálogo de Operadores",
        "empresas": "Catálogo de Empresas",
    }
    subtitle = f"Periodo: {d} a {h}" if kind in ("cargas","descargas") else None
    if user:
        subtitle = (subtitle + f" • Usuario: {user}") if subtitle else f"Usuario: {user}"

    elems: List = []
    elems += _header_flowables(title_map.get(kind, "Reporte"), subtitle)

    # Debug: preview
    if debug and rows:
        headers_preview, data_preview = normalize_rows(kind, rows[:8])
        tprev = Table([headers_preview] + data_preview, repeatRows=1)
        tprev.setStyle(TableStyle([
            ("BACKGROUND",(0,0),(-1,0), HEADER_COLOR),
            ("TEXTCOLOR",(0,0),(-1,0), colors.white),
            ("FONTNAME",(0,0),(-1,0), "Helvetica-Bold"),
            ("GRID",(0,0),(-1,-1), 0.5, GRID_COLOR),
        ]))
        elems.append(Paragraph("Vista previa (debug)", ST_HIGHLIGHT))
        elems.append(tprev)
        elems.append(Spacer(1, 8))

    # Principal
    if not rows:
        elems.append(Paragraph("No hay datos para los criterios seleccionados.", ST_NORMAL))
        filename = f"Reporte_{kind}_{d}_{h}.pdf" if kind in ("cargas","descargas") else f"Catalogo_{kind}.pdf"
        return build_pdf(elems, filename)

    headers, data = normalize_rows(kind, rows)

    # Alineación numérica a la derecha
    table = Table([headers] + data, repeatRows=1)
    style = TableStyle([
        ("BACKGROUND", (0,0), (-1,0), HEADER_COLOR),
        ("TEXTCOLOR", (0,0), (-1,0), colors.white),
        ("FONTNAME", (0,0), (-1,0), "Helvetica-Bold"),
        ("GRID", (0,0), (-1,-1), 0.5, GRID_COLOR),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), ROW_ALT),
        ("TOPPADDING",(0,0),(-1,0),8),
        ("BOTTOMPADDING",(0,0),(-1,0),8),
        ("ALIGN",(0,1),(-1,-1), "CENTER"),
    ])

    # alinear campos numéricos a la derecha
    for col_idx, header in enumerate(headers):
        # revertimos etiqueta a clave probable
        # si coincide con LABELS inverso, la alineamos
        key_guess = None
        for k,v in LABELS.items():
            if v == header:
                key_guess = k
                break
        if key_guess in NUMERIC_FIELDS:
            style.add("ALIGN", (col_idx,1), (col_idx,-1), "RIGHT")

    table.setStyle(style)
    elems.append(table)
    elems.append(Spacer(1,8))

    total_txt = totals_for_kind(kind, rows)
    if total_txt:
        elems.append(Paragraph(total_txt, ST_NORMAL))

    filename = f"Reporte_{kind}_{d}_{h}.pdf" if kind in ("cargas","descargas") else f"Catalogo_{kind}.pdf"
    return build_pdf(elems, filename)

@router.get("/cargas/pdf")
def pdf_cargas(request: Request,
               period: str = "today",
               from_: Optional[str] = Query(None, alias="from"),
               to: Optional[str] = None,
               debug: int = 0,
               user: Optional[str] = None):
    try:
        return pdf_for_kind(request, "cargas", period, from_, to, debug, user)
    except Exception as e:
        return JSONResponse({"detail": f"Error en PDF cargas: {str(e)}"}, status_code=500)

@router.get("/descargas/pdf")
def pdf_descargas(request: Request,
                  period: str = "today",
                  from_: Optional[str] = Query(None, alias="from"),
                  to: Optional[str] = None,
                  debug: int = 0,
                  user: Optional[str] = None):
    try:
        return pdf_for_kind(request, "descargas", period, from_, to, debug, user)
    except Exception as e:
        return JSONResponse({"detail": f"Error en PDF descargas: {str(e)}"}, status_code=500)

@router.get("/operadores/pdf")
def pdf_operadores(request: Request,
                   debug: int = 0,
                   user: Optional[str] = None):
    try:
        # catálogos no usan fechas
        return pdf_for_kind(request, "operadores", "today", None, None, debug, user)
    except Exception as e:
        return JSONResponse({"detail": f"Error en PDF operadores: {str(e)}"}, status_code=500)

@router.get("/empresas/pdf")
def pdf_empresas(request: Request,
                 debug: int = 0,
                 user: Optional[str] = None):
    try:
        return pdf_for_kind(request, "empresas", "today", None, None, debug, user)
    except Exception as e:
        return JSONResponse({"detail": f"Error en PDF empresas: {str(e)}"}, status_code=500)
