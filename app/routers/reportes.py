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
import re

# ReportLab
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer, Image
)
from reportlab.pdfgen import canvas

router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# =========================
# CONFIG / PATHS / LOGO
# =========================
BASE_DIR = Path(__file__).resolve().parents[1]                 # /app/app
ASSETS_DIR = BASE_DIR / "static" / "assets"
LOGO_PATH = ASSETS_DIR / "anfermex_mineria.jpg"                # <- sin espacios
SINGLE_DATE_PARAM = os.getenv("REPORTS_SINGLE_DATE_PARAM")     # opcional (p.ej. "fecha")

HEADER_COLOR = colors.HexColor("#1b365d")
GRID_COLOR   = colors.HexColor("#d0d7e2")
ROW_ALT      = [colors.white, colors.HexColor("#f7f9fc")]

PAGE_SIZE = A4
MARGINS = dict(leftMargin=24, rightMargin=24, topMargin=24, bottomMargin=30)

# =========================
# STYLES
# =========================
_styles = getSampleStyleSheet()
ST_TITLE = ParagraphStyle("RptTitle", parent=_styles["Title"], alignment=TA_CENTER, spaceAfter=6)
ST_SUB   = ParagraphStyle("RptSub",   parent=_styles["Normal"], alignment=TA_CENTER, textColor=colors.grey, spaceAfter=8)
ST_TXT   = _styles["Normal"]
ST_SMALL = ParagraphStyle("Small", parent=_styles["Normal"], fontSize=8, leading=10, textColor=colors.grey)
ST_RIGHT = ParagraphStyle("Right", parent=_styles["Normal"], alignment=TA_RIGHT)
ST_HL    = ParagraphStyle("HL", parent=_styles["Normal"], textColor=HEADER_COLOR, spaceAfter=6)

# =========================
# UTILS
# =========================
def server_base(request: Request) -> str:
    return f"{request.url.scheme}://{request.headers.get('host','')}"

def q(params: Dict[str, str]) -> str:
    return urllib.parse.urlencode(params)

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

def get_logo_path() -> Optional[Path]:
    env = os.getenv("REPORTS_LOGO_PATH")
    if env and Path(env).exists():
        return Path(env)
    if LOGO_PATH.exists():
        return LOGO_PATH
    return None

# =========================
# PERIODOS / FECHAS
# =========================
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
        s = start_of_week(today); e = end_of_week(today)
        return _fmt(s), _fmt(e)
    if period == "month":
        s = start_of_month(today); e = end_of_month(today)
        return _fmt(s), _fmt(e)
    # custom
    if from_ and to:     return from_, to
    if from_ and not to: return from_, from_
    d = _fmt(today);     return d, d

# =========================
# MAPEOS / COLUMNAS (SEGÚN TU ESQUEMA)
# =========================
LABELS = {
    # CARGAS (tabla cargasdescargas)
    "folio":"Folio",
    "fecha_carga":"Fecha",
    "hora_carga":"Hora",
    "nombre_operador":"Operador",
    "numero_telefono":"Teléfono",
    "placas_tractocamion":"Tracto",
    "placas_gondola1":"G1",
    "placas_gondola2":"G2",
    "destino":"Destino",
    "total_m3_cargados":"M³",
    # DESCARGAS (tabla descargas + join con cargasdescargas)
    "fecha_descarga":"Fecha",
    "nombre_operador_descarga":"Operador",
    "placas_gondola1_descarga":"G1",
    "placas_gondola2_descarga":"G2",
    "m3_cargados":"M³ mina",
    "m3_descargados_g1":"M³ G1",
    "m3_descargados_g2":"M³ G2",
    "m3_descargados":"TOTAL",
    "codigo_barras_ticket_descarga":"Ticket G1",
    "codigo_barras_ticket_descarga_1":"Ticket G2",
    # OPERADORES
    "numero_operador":"ID",
    "nombre_operador_op":"Nombre",   # alias interno (ver más abajo)
    "numero_telefono":"Teléfono",
    "nombre_empresa":"Empresa",
    # EMPRESAS
    "id_empresa":"ID",
    "nombre_empresa":"Nombre",
    "plazo_credito_dias":"Plazo (días)",
    "numero_cuenta_bancaria":"Cuenta",
    "banco":"Banco",
}

# Orden de columnas por tipo
ORDER_HINT = {
    "cargas": [
        "folio","fecha_carga","hora_carga","nombre_operador","numero_telefono",
        "placas_tractocamion","placas_gondola1","placas_gondola2",
        "total_m3_cargados","destino"
    ],
    "descargas": [
        "folio","fecha_descarga","nombre_operador_descarga",
        "m3_cargados","m3_descargados_g1","m3_descargados_g2","m3_descargados",
        "codigo_barras_ticket_descarga","codigo_barras_ticket_descarga_1","destino"
    ],
    "operadores": [
        "numero_operador","nombre_operador_op","numero_telefono",
        "nombre_empresa","placas_tractocamion","placas_gondola1","placas_gondola2"
    ],
    "empresas": [
        "id_empresa","nombre_empresa","plazo_credito_dias","numero_cuenta_bancaria","banco"
    ],
}

# Campos numéricos a alinear a la derecha
NUMERIC_FIELDS = {
    "total_m3_cargados","m3_cargados","m3_descargados_g1","m3_descargados_g2","m3_descargados"
}

# Normalizador de filas -> headers + data (string)
def normalize_rows(kind: str, rows: List[Dict[str, Any]]) -> Tuple[List[str], List[List[str]]]:
    if not rows:
        return ["Sin datos"], [["—"]]

    # Si vienen campos alternos, crea alias de conveniencia:
    # (ej. algunas APIs devuelven 'nombre_operador' en /operadores; lo mapeamos a 'nombre_operador_op' para etiquetas)
    normalized: List[Dict[str, Any]] = []
    for r in rows:
        rr = dict(r)
        if kind == "operadores":
            # nombre_operador_op: para usar etiqueta "Nombre" sin confundir con cargas/descargas
            if "nombre_operador" in rr and "nombre_operador_op" not in rr:
                rr["nombre_operador_op"] = rr.get("nombre_operador")
        # Descargas: si no viene m3_descargados, lo calculamos
        if kind == "descargas":
            if "m3_descargados" not in rr:
                try:
                    g1 = float(rr.get("m3_descargados_g1") or 0)
                    g2 = float(rr.get("m3_descargados_g2") or 0)
                    rr["m3_descargados"] = g1 + g2
                except Exception:
                    pass
        normalized.append(rr)

    # columnas presentes
    cols = set()
    for r in normalized:
        cols.update(list(r.keys()))

    preferred = ORDER_HINT.get(kind, [])
    final_cols = [c for c in preferred if c in cols] + [c for c in cols if c not in preferred]
    headers = [LABELS.get(c, c) for c in final_cols]

    def fmt_hora(val: Any) -> str:
        s = str(val)
        # acepta "07:38:00", "073800", "0738"
        if ":" in s:
            # quitar segundos si vienen
            parts = s.split(":")
            if len(parts) >= 2:
                return f"{parts[0]:0>2}:{parts[1]:0>2}"
            return s
        if s.isdigit() and len(s) in (4,5,6):
            hh = s[0:2]; mm = s[2:4]
            return f"{hh}:{mm}"
        return s

    data: List[List[str]] = []
    for r in normalized:
        row: List[str] = []
        for c in final_cols:
            v = r.get(c, "")
            if c in ("hora","hora_carga"):
                row.append(fmt_hora(v))
                continue
            if c in NUMERIC_FIELDS:
                try:
                    row.append(f"{float(v):,.2f}")
                except Exception:
                    row.append(str(v))
                continue
            row.append("" if v is None else str(v))
        data.append(row)

    return headers, data

# =========================
# ENDPOINTS DE DATOS EXISTENTES (tu API)
# =========================
CARGAS_PATH     = "/api/cargas"
DESCARGAS_PATH  = "/api/descargas"
OPERADORES_PATH = "/api/operadores"
EMPRESAS_PATH   = "/api/empresas"

# =========================
# HELPERS DE FECHA (fetch)
# =========================
def _to_ddmmyyyy(s: str) -> str:
    try:
        d = datetime.strptime(s, "%Y-%m-%d").date()
        return d.strftime("%d/%m/%Y")
    except Exception:
        return s

DATE_RE = re.compile(r"(\d{4}-\d{2}-\d{2})|(\d{2}/\d{2}/\d{4})")

def _parse_any_date(s: str) -> Optional[date]:
    if not s:
        return None
    m = DATE_RE.search(str(s))
    if not m:
        return None
    token = m.group(0)
    for fmt in ("%Y-%m-%d", "%d/%m/%Y"):
        try:
            return datetime.strptime(token, fmt).date()
        except Exception:
            pass
    return None

# campos de fecha REALES en tus tablas (para filtro local)
CANDIDATE_DATE_KEYS = (
    # cargas
    "fecha_carga",
    # descargas
    "fecha_descarga",
    # plus genéricos por si algún endpoint expone alias
    "fecha","date","day","created_at","updated_at","fregistro","fechacarga","fechaRegistro"
)

def _extract_row_date(row: Dict[str, Any]) -> Optional[date]:
    # Prioriza exactamente las claves de tu esquema
    for k in ("fecha_carga","fecha_descarga"):
        if k in row:
            d = _parse_any_date(str(row.get(k)))
            if d:
                return d
    # Después intenta keys genéricas
    for k in row.keys():
        lk = k.lower()
        if any(tag in lk for tag in ("fecha","date","day","created","updated","registro","carga")):
            d = _parse_any_date(str(row.get(k)))
            if d:
                return d
    # Último intento: cualquier valor que tenga una fecha parseable
    for v in row.values():
        d = _parse_any_date(str(v))
        if d:
            return d
    return None

# =========================
# FETCH con fallbacks + to+1 + filtro local inteligente
# =========================
def fetch_rows(request: Request, kind: str, desde: str, hasta: str) -> Tuple[List[Dict], Dict]:
    base = server_base(request)

    def _call(url: str) -> Tuple[List[Dict], Dict]:
        status, data = http_get_json(url)
        rows: List[Dict] = []
        if status == 200 and isinstance(data, list):
            rows = data
        elif status == 200 and isinstance(data, dict) and isinstance(data.get("data"), list):
            rows = data["data"]
        return rows, {"url": url, "status": status, "count": len(rows)}

    meta = {
        "ok": True, "source": "http_internal", "attempts": [],
        "picked": None, "rows": 0, "error": None, "local_filter": None
    }
    picked_rows: List[Dict] = []

    def _try_urls(urls: List[str]) -> bool:
        nonlocal picked_rows
        for u in urls:
            rows, m = _call(u)
            meta["attempts"].append(m)
            if rows:
                picked_rows = rows
                meta["picked"] = m
                return True
        return False

    def _between(d: date, a: date, b: date) -> bool:
        return a <= d <= b

    try:
        if kind in ("cargas", "descargas"):
            path = CARGAS_PATH if kind == "cargas" else DESCARGAS_PATH
            urls: List[str] = []

            # Rango estándar (YYYY-MM-DD)
            urls.append(f"{base}{path}?{q({'from': desde, 'to': hasta})}")
            # Rango DD/MM/YYYY
            urls.append(f"{base}{path}?{q({'from': _to_ddmmyyyy(desde), 'to': _to_ddmmyyyy(hasta)})}")

            # Si from==to, probar to+1 día por si el backend usa [from, to)
            if desde == hasta:
                try:
                    d0 = datetime.strptime(hasta, "%Y-%m-%d").date()
                    plus1 = (d0 + timedelta(days=1)).strftime("%Y-%m-%d")
                    urls.append(f"{base}{path}?{q({'from': desde, 'to': plus1})}")
                    urls.append(f"{base}{path}?{q({'from': _to_ddmmyyyy(desde), 'to': _to_ddmmyyyy(plus1)})}")
                except Exception:
                    pass

                # Single-day por distintos nombres
                if SINGLE_DATE_PARAM:
                    urls.append(f"{base}{path}?{q({SINGLE_DATE_PARAM: desde})}")
                    urls.append(f"{base}{path}?{q({SINGLE_DATE_PARAM: _to_ddmmyyyy(desde)})}")
                for p in ("fecha", "date", "day"):
                    urls.append(f"{base}{path}?{q({p: desde})}")
                    urls.append(f"{base}{path}?{q({p: _to_ddmmyyyy(desde)})}")

            # Intentos con parámetros
            got = _try_urls(urls)

            # Si no hubo filas -> fetch sin filtros + filtro local inteligente por fecha
            if not got:
                all_rows, m_all = _call(f"{base}{path}")
                meta["attempts"].append(m_all)
                if m_all["status"] == 200 and all_rows:
                    try:
                        a = datetime.strptime(desde, "%Y-%m-%d").date()
                        b = datetime.strptime(hasta, "%Y-%m-%d").date()
                        filtered: List[Dict] = []
                        for r in all_rows:
                            dval = _extract_row_date(r)
                            if dval and _between(dval, a, b):
                                filtered.append(r)
                        picked_rows = filtered
                        meta["picked"] = {"url": m_all["url"], "status": m_all["status"], "count": len(filtered), "note": "local_filter"}
                        meta["local_filter"] = {
                            "applied": True,
                            "before_count": len(all_rows),
                            "after_count": len(filtered),
                            "strategy": "smart-date-any-field (prioriza fecha_carga/fecha_descarga)"
                        }
                    except Exception as e:
                        meta["local_filter"] = {"applied": False, "error": str(e)}
                else:
                    meta["local_filter"] = {"applied": False, "reason": "no data on unfiltred fetch or non-200 status"}

        elif kind == "operadores":
            _try_urls([f"{base}{OPERADORES_PATH}"])

        elif kind == "empresas":
            _try_urls([f"{base}{EMPRESAS_PATH}"])

        else:
            meta["ok"] = False
            meta["error"] = f"kind '{kind}' no soportado"
            return [], meta

        meta["rows"] = len(picked_rows)
        return picked_rows, meta

    except Exception as e:
        meta["ok"] = False
        meta["error"] = str(e)
        return [], meta

# =========================
# TOTALES (usando tus campos)
# =========================
def totals_for_kind(kind: str, rows: List[Dict[str, Any]]) -> Optional[str]:
    if not rows:
        return None
    if kind == "cargas":
        try:
            total = sum(float(r.get("total_m3_cargados") or 0) for r in rows)
            return f"<b>Total M³ cargados:</b> {total:,.2f}"
        except Exception:
            return None
    if kind == "descargas":
        def f(key: str) -> Optional[float]:
            try:
                return sum(float(r.get(key) or 0) for r in rows)
            except Exception:
                return None
        mina = f("m3_cargados")
        g1   = f("m3_descargados_g1")
        g2   = f("m3_descargados_g2")
        tot  = f("m3_descargados") or ((g1 or 0) + (g2 or 0) if (g1 is not None and g2 is not None) else None)
        parts = []
        if mina is not None: parts.append(f"MinA: {mina:,.2f}")
        if g1   is not None: parts.append(f"G1: {g1:,.2f}")
        if g2   is not None: parts.append(f"G2: {g2:,.2f}")
        if tot  is not None: parts.append(f"Total: {tot:,.2f}")
        if parts:
            return "<b>Totales – Descargas:</b> " + "  •  ".join(parts)
    return None

# =========================
# PDF HEADER/FOOTER/BUILDER
# =========================
def _draw_footer(canv: canvas.Canvas, doc):
    w, h = PAGE_SIZE
    canv.saveState()
    canv.setFont("Helvetica", 8)
    canv.setFillColor(colors.grey)
    canv.drawRightString(w-24, 18, f"Generado: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}  |  Página {doc.page}")
    canv.restoreState()

def _header_block(title: str, subtitle: Optional[str]) -> List:
    elems: List = []
    logo = get_logo_path()
    if logo:
        try:
            img = Image(str(logo), hAlign="LEFT"); img._restrictSize(9999, 80)
            elems.append(img)
        except Exception:
            pass
    elems.append(Spacer(1, 6))
    elems.append(Paragraph(title, ST_TITLE))
    if subtitle:
        elems.append(Paragraph(subtitle, ST_SUB))
    line = Table([[""]], colWidths=[520])
    line.setStyle(TableStyle([("LINEABOVE",(0,0),(-1,-1), 1, HEADER_COLOR)]))
    elems.append(line)
    elems.append(Spacer(1, 8))
    return elems

def build_pdf(elements: List, filename: str) -> StreamingResponse:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=PAGE_SIZE, **MARGINS)
    doc.build(elements, onFirstPage=_draw_footer, onLaterPages=_draw_footer)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{filename}"'})

# =========================
# AUX / TEST / DIAG
# =========================
@router.get("/version")
def version():
    return {"reportes_version": "v12-schema-aligned", "now": datetime.utcnow().isoformat()}

@router.get("/health")
def health():
    return {"ok": True}

@router.get("/echo")
def echo(period: str = "today", from_: Optional[str] = Query(None, alias="from"), to: Optional[str] = None, debug: int = 0):
    d, h = resolve_period(period, from_, to)
    return {"received": {"period": period, "from": d, "to": h, "debug": debug}}

@router.get("/diag")
def diag(request: Request,
         kind: str = Query(..., pattern="^(cargas|descargas|operadores|empresas)$"),
         period: str = "today",
         from_: Optional[str] = Query(None, alias="from"),
         to: Optional[str] = None,
         debug: int = 0):
    d, h = resolve_period(period, from_, to)
    rows, meta = fetch_rows(request, kind, d, h)
    out = {
        "kind": kind,
        "period": {"from": d, "to": h},
        "count": len(rows),
        "meta": meta,
    }
    if debug:
        prev = rows[:5] if isinstance(rows, list) else []
        headers, data = normalize_rows(kind, prev) if prev else ([], [])
        out["preview"] = prev
        out["table_preview"] = [headers] + data if data else None
    return JSONResponse(out)

@router.get("/testpdf")
def testpdf():
    elems = _header_block("Prueba de PDF", "Encabezado estilizado + línea divisoria")
    t = Table([["Columna A", "Columna B"], ["1","2"]], repeatRows=1)
    t.setStyle(TableStyle([("GRID",(0,0),(-1,-1), .5, GRID_COLOR)]))
    elems.append(t)
    return build_pdf(elems, "test.pdf")

# =========================
# PDFs
# =========================
def pdf_for_kind(request: Request,
                 kind: str,
                 period: str,
                 from_: Optional[str],
                 to: Optional[str],
                 debug: int = 0,
                 user: Optional[str] = None):
    d, h = resolve_period(period, from_, to)
    rows, meta = fetch_rows(request, kind, d, h)

    title_map = {
        "cargas":"Reporte de Cargas",
        "descargas":"Reporte de Descargas",
        "operadores":"Catálogo de Operadores",
        "empresas":"Catálogo de Empresas",
    }
    subtitle = f"Periodo: {d} a {h}" if kind in ("cargas","descargas") else ""
    if user:
        subtitle = (subtitle + f"  •  Usuario: {user}") if subtitle else f"Usuario: {user}"

    elems: List = []
    elems += _header_block(title_map.get(kind,"Reporte"), subtitle)

    if debug and rows:
        headers_p, data_p = normalize_rows(kind, rows[:8])
        tprev = Table([headers_p] + data_p, repeatRows=1)
        tprev.setStyle(TableStyle([
            ("BACKGROUND",(0,0),(-1,0), HEADER_COLOR),
            ("TEXTCOLOR",(0,0),(-1,0), colors.white),
            ("FONTNAME",(0,0),(-1,0), "Helvetica-Bold"),
            ("GRID",(0,0),(-1,-1), .5, GRID_COLOR),
        ]))
        elems.append(Paragraph("Vista previa (debug)", ST_HL))
        elems.append(tprev)
        elems.append(Spacer(1,6))

    if not rows:
        elems.append(Paragraph("No hay datos para los criterios seleccionados.", ST_TXT))
        filename = f"Reporte_{kind}_{d}_{h}.pdf" if kind in ("cargas","descargas") else f"Catalogo_{kind}.pdf"
        return build_pdf(elems, filename)

    headers, data = normalize_rows(kind, rows)
    table = Table([headers] + data, repeatRows=1)
    style = TableStyle([
        ("BACKGROUND",(0,0),(-1,0), HEADER_COLOR),
        ("TEXTCOLOR",(0,0),(-1,0), colors.white),
        ("FONTNAME",(0,0),(-1,0), "Helvetica-Bold"),
        ("ROWBACKGROUNDS",(0,1),(-1,-1), ROW_ALT),
        ("GRID",(0,0),(-1,-1), .5, GRID_COLOR),
        ("TOPPADDING",(0,0),(-1,0),8),
        ("BOTTOMPADDING",(0,0),(-1,0),8),
        ("ALIGN",(0,1),(-1,-1),"CENTER"),
    ])
    # alinear numéricos
    for idx, hdr in enumerate(headers):
        # Busca la clave original a partir de la etiqueta
        key = None
        for k,v in LABELS.items():
            if v == hdr:
                key = k
                break
        if key in NUMERIC_FIELDS:
            style.add("ALIGN",(idx,1),(idx,-1),"RIGHT")
    table.setStyle(style)
    elems.append(table)
    elems.append(Spacer(1,6))

    tot_txt = totals_for_kind(kind, rows)
    if tot_txt:
        elems.append(Paragraph(tot_txt, ST_TXT))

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
