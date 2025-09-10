# app/routers/reportes.py
from __future__ import annotations

from fastapi import APIRouter, Query, Request
from fastapi.responses import StreamingResponse, JSONResponse
from typing import Any, Dict, List, Tuple, Optional
from datetime import datetime, timedelta, date
from pathlib import Path
from io import BytesIO
import urllib.request, urllib.parse
import os, json, re

# ReportLab
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer, Image
from reportlab.pdfgen import canvas

router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# ---------- Paths / assets ----------
BASE_DIR = Path(__file__).resolve().parents[1]                     # /app/app
ASSETS_DIR = BASE_DIR / "static" / "assets"
LOGO_PATH = ASSETS_DIR / "anfermex_mineria.jpg"
SINGLE_DATE_PARAM = os.getenv("REPORTS_SINGLE_DATE_PARAM")  # opcional; ej. "fecha"

# ---------- Estilos ----------
HEADER_COLOR = colors.HexColor("#1b365d")
GRID_COLOR   = colors.HexColor("#d0d7e2")
ROW_ALT      = [colors.white, colors.HexColor("#f7f9fc")]

PAGE_SIZE = A4
MARGINS = dict(leftMargin=24, rightMargin=24, topMargin=24, bottomMargin=30)

_styles = getSampleStyleSheet()
ST_TITLE = ParagraphStyle("RptTitle", parent=_styles["Title"], alignment=TA_CENTER, spaceAfter=6)
ST_SUB   = ParagraphStyle("RptSub",   parent=_styles["Normal"], alignment=TA_CENTER, textColor=colors.grey, spaceAfter=8)
ST_TXT   = _styles["Normal"]
ST_SMALL = ParagraphStyle("Small", parent=_styles["Normal"], fontSize=8, leading=10, textColor=colors.grey)
ST_RIGHT = ParagraphStyle("Right", parent=_styles["Normal"], alignment=TA_RIGHT)
ST_HL    = ParagraphStyle("HL", parent=_styles["Normal"], textColor=HEADER_COLOR, spaceAfter=6)

# ---------- Helpers ----------
def server_base(req: Request) -> str:
    """
    Devuelve el origen + prefijo correcto (soporta apps montadas bajo subpath como /app).
    Ejemplos:
      https://dominio.com/app/api/reportes/... -> https://dominio.com/app
      https://dominio.com/api/reportes/...     -> https://dominio.com
    También respeta APP_ROOT_PATH si lo defines en el entorno.
    """
    scheme = req.url.scheme
    host   = req.headers.get("host", "")
    env_root = os.getenv("APP_ROOT_PATH", "").rstrip("/")

    # Detecta prefijo mirando el path actual: tomamos lo que está ANTES de "/api/"
    path = str(req.url.path)  # p.ej. /app/api/reportes/cargas/pdf
    m = re.search(r"^(.*)/api/", path)
    detected_root = (m.group(1) if m and m.group(1) else "").rstrip("/")

    root = env_root or detected_root
    if root:
        return f"{scheme}://{host}{root}"
    return f"{scheme}://{host}"

def q(params: Dict[str, Any]) -> str:
    p = {k: v for k, v in params.items() if v not in (None, "", [])}
    return urllib.parse.urlencode(p, doseq=True)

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

def get_logo_path() -> Optional[Path]:
    env = os.getenv("REPORTS_LOGO_PATH")
    if env and Path(env).exists(): return Path(env)
    if LOGO_PATH.exists(): return LOGO_PATH
    return None

# ---------- Fechas ----------
def _fmt(d: date | datetime) -> str:
    if isinstance(d, datetime): d = d.date()
    return d.strftime("%Y-%m-%d")

def start_of_week(d: date) -> date: return d - timedelta(days=d.weekday())
def end_of_week(d: date) -> date:   return start_of_week(d) + timedelta(days=6)
def start_of_month(d: date) -> date: return d.replace(day=1)
def end_of_month(d: date) -> date:
    nm = (d.replace(day=28) + timedelta(days=4)).replace(day=1)
    return nm - timedelta(days=1)

def resolve_period(period: str, from_: Optional[str], to: Optional[str]) -> Tuple[str, str]:
    today = datetime.utcnow().date()
    if not period or period == "today":
        d = _fmt(today); return d, d
    if period == "week":
        s, e = start_of_week(today), end_of_week(today)
        return _fmt(s), _fmt(e)
    if period == "month":
        s, e = start_of_month(today), end_of_month(today)
        return _fmt(s), _fmt(e)
    # custom
    if from_ and to: return from_, to
    if from_ and not to: return from_, from_
    d = _fmt(today); return d, d

def _to_ddmmyyyy(s: str) -> str:
    try:
        d = datetime.strptime(s, "%Y-%m-%d").date()
        return d.strftime("%d/%m/%Y")
    except Exception:
        return s

DATE_RE = re.compile(r"(\d{4}-\d{2}-\d{2})|(\d{2}/\d{2}/\d{4})")

def _parse_any_date(s: str) -> Optional[date]:
    if not s: return None
    m = DATE_RE.search(str(s))
    if not m: return None
    token = m.group(0)
    for fmt in ("%Y-%m-%d", "%d/%m/%Y"):
        try: return datetime.strptime(token, fmt).date()
        except Exception: pass
    return None

# ---------- Etiquetas / orden ----------
LABELS = {
    # Cargas
    "folio":"Folio","fecha_carga":"Fecha","hora_carga":"Hora","nombre_operador":"Operador",
    "numero_telefono":"Teléfono","placas_tractocamion":"Tracto","placas_gondola1":"G1","placas_gondola2":"G2",
    "destino":"Destino","total_m3_cargados":"M³",
    # Descargas
    "fecha_descarga":"Fecha","nombre_operador_descarga":"Operador","m3_cargados":"M³ mina",
    "m3_descargados_g1":"M³ G1","m3_descargados_g2":"M³ G2","m3_descargados":"TOTAL",
    "codigo_barras_ticket_descarga":"Ticket G1","codigo_barras_ticket_descarga_1":"Ticket G2",
    # Operadores
    "numero_operador":"ID","nombre_operador_op":"Nombre","nombre_empresa":"Empresa",
    "numero_telefono_op":"Teléfono","placas_tractocamion":"Tracto","placas_gondola1":"G1","placas_gondola2":"G2",
    # Empresas
    "id_empresa":"ID","nombre_empresa":"Nombre","plazo_credito_dias":"Plazo (días)",
    "numero_cuenta_bancaria":"Cuenta","banco":"Banco",
}

ORDER_HINT = {
    "cargas": ["folio","fecha_carga","hora_carga","nombre_operador","numero_telefono","placas_tractocamion",
               "placas_gondola1","placas_gondola2","total_m3_cargados","destino"],
    "descargas": ["folio","fecha_descarga","nombre_operador_descarga","m3_cargados","m3_descargados_g1",
                  "m3_descargados_g2","m3_descargados","codigo_barras_ticket_descarga","codigo_barras_ticket_descarga_1","destino"],
    "operadores": ["numero_operador","nombre_operador_op","numero_telefono_op","nombre_empresa",
                   "placas_tractocamion","placas_gondola1","placas_gondola2"],
    "empresas": ["id_empresa","nombre_empresa","plazo_credito_dias","numero_cuenta_bancaria","banco"],
}

NUMERIC_FIELDS = {"total_m3_cargados","m3_cargados","m3_descargados_g1","m3_descargados_g2","m3_descargados"}

# ---------- Normalización ----------
def normalize_rows(kind: str, rows: List[Dict[str, Any]]) -> Tuple[List[str], List[List[str]]]:
    if not rows: return ["Sin datos"], [["—"]]

    norm: List[Dict[str, Any]] = []
    for r in rows:
        rr = dict(r)
        if kind == "operadores":
            if "nombre_operador" in rr and "nombre_operador_op" not in rr:
                rr["nombre_operador_op"] = rr["nombre_operador"]
            if "numero_telefono" in rr and "numero_telefono_op" not in rr:
                rr["numero_telefono_op"] = rr["numero_telefono"]
        if kind == "descargas" and "m3_descargados" not in rr:
            try:
                g1 = float(rr.get("m3_descargados_g1") or 0)
                g2 = float(rr.get("m3_descargados_g2") or 0)
                rr["m3_descargados"] = g1 + g2
            except Exception:
                pass
        norm.append(rr)

    cols = set()
    for r in norm: cols.update(r.keys())
    pref = ORDER_HINT.get(kind, [])
    final_cols = [c for c in pref if c in cols] + [c for c in cols if c not in pref]
    headers = [LABELS.get(c, c) for c in final_cols]

    def fmt_hora(v: Any) -> str:
        s = str(v)
        if ":" in s:
            p = s.split(":")
            if len(p) >= 2: return f"{p[0]:0>2}:{p[1]:0>2}"
            return s
        if s.isdigit() and len(s) in (4,5,6): return f"{s[0:2]}:{s[2:4]}"
        return s

    data: List[List[str]] = []
    for r in norm:
        row: List[str] = []
        for c in final_cols:
            v = r.get(c, "")
            if c in ("hora","hora_carga"): row.append(fmt_hora(v)); continue
            if c in NUMERIC_FIELDS:
                try: row.append(f"{float(v):,.2f}")
                except Exception: row.append(str(v))
                continue
            row.append("" if v is None else str(v))
        data.append(row)
    return headers, data

# ---------- Rutas base conocidas ----------
CARGAS_BASES     = ["/api/cargas", "/api/cargas/list", "/api/cargas/range", "/api/cargas/filtrar", "/api/cargas/dia"]
DESCARGAS_BASES  = ["/api/descargas", "/api/descargas/list", "/api/descargas/range", "/api/descargas/filtrar", "/api/descargas/dia"]
OPERADORES_BASES = ["/api/operadores"]
EMPRESAS_BASES   = ["/api/empresas"]

# Combos de parámetros alternativos
RANGE_PARAM_SETS = [
    ("from","to"), ("fecha_desde","fecha_hasta"), ("desde","hasta"),
    ("fechaini","fechafin"), ("start_date","end_date"), ("date_from","date_to"),
    ("inicio","fin"), ("start","end")
]
SINGLE_DATE_KEYS = ["fecha","date","day"]

# ---------- Extraer fecha de filas (para filtro local) ----------
def _extract_row_date(row: Dict[str, Any]) -> Optional[date]:
    for k in ("fecha_carga","fecha_descarga"):
        if k in row:
            d = _parse_any_date(str(row.get(k))); 
            if d: return d
    for k, v in row.items():
        lk = k.lower()
        if any(t in lk for t in ("fecha","date","day","created","updated","registro","carga","descarga")):
            d = _parse_any_date(str(v))
            if d: return d
    for v in row.values():
        d = _parse_any_date(str(v))
        if d: return d
    return None

# ---------- Fetch robusto ----------
def fetch_rows(request: Request, kind: str, desde: str, hasta: str) -> Tuple[List[Dict], Dict]:
    base = server_base(request)
    def _call(u: str) -> Tuple[List[Dict], Dict]:
        st, data = http_get_json(u)
        rows: List[Dict] = []
        if st == 200 and isinstance(data, list): rows = data
        elif st == 200 and isinstance(data, dict) and isinstance(data.get("data"), list): rows = data["data"]
        return rows, {"url": u, "status": st, "count": len(rows)}

    meta = {"ok": True, "attempts": [], "picked": None, "rows": 0, "error": None, "local_filter": None}
    picked: List[Dict] = []

    def _try(urls: List[str]) -> bool:
        nonlocal picked
        for u in urls:
            rows, m = _call(u); meta["attempts"].append(m)
            if rows:
                picked = rows; meta["picked"] = m; return True
        return False

    def _urls_for(kind: str) -> List[str]:
        dd = _to_ddmmyyyy(desde); hh = _to_ddmmyyyy(hasta)
        urls: List[str] = []
        bases = CARGAS_BASES if kind=="cargas" else DESCARGAS_BASES if kind=="descargas" else OPERADORES_BASES if kind=="operadores" else EMPRESAS_BASES
        if kind in ("cargas","descargas"):
            # rangos
            for b in bases:
                for a,bz in RANGE_PARAM_SETS:
                    urls.append(f"{base}{b}?{q({a:desde, bz:hasta, 'limit':100000})}")
                    urls.append(f"{base}{b}?{q({a:dd,    bz:hh,    'limit':100000})}")
            # exclusivo to = from+1
            if desde == hasta:
                try:
                    plus = (datetime.strptime(hasta,"%Y-%m-%d").date()+timedelta(days=1)).strftime("%Y-%m-%d")
                    dd2  = _to_ddmmyyyy(plus)
                    for b in bases:
                        for a,bz in RANGE_PARAM_SETS:
                            urls.append(f"{base}{b}?{q({a:desde, bz:plus, 'limit':100000})}")
                            urls.append(f"{base}{b}?{q({a:dd,    bz:dd2,  'limit':100000})}")
                except Exception: pass
            # single-day keys
            target = desde
            for b in bases:
                if SINGLE_DATE_PARAM:
                    urls.append(f"{base}{b}?{q({SINGLE_DATE_PARAM:target,'limit':100000})}")
                    urls.append(f"{base}{b}?{q({SINGLE_DATE_PARAM:_to_ddmmyyyy(target),'limit':100000})}")
                for k in SINGLE_DATE_KEYS:
                    urls.append(f"{base}{b}?{q({k:target,'limit':100000})}")
                    urls.append(f"{base}{b}?{q({k:_to_ddmmyyyy(target),'limit':100000})}")
        else:
            for b in bases:
                urls.append(f"{base}{b}?{q({'limit':100000})}")
        return urls

    try:
        urls = _urls_for(kind)
        got = _try(urls)

        # fetch sin filtros + filtro local por cualquier campo fecha
        if not got and kind in ("cargas","descargas"):
            all_urls = []
            for b in (CARGAS_BASES if kind=="cargas" else DESCARGAS_BASES):
                all_urls.append(f"{base}{b}?{q({'limit':100000})}")
            for u in all_urls:
                rows, m = _call(u); meta["attempts"].append(m)
                if m["status"] == 200 and rows:
                    try:
                        a = datetime.strptime(desde,"%Y-%m-%d").date()
                        z = datetime.strptime(hasta,"%Y-%m-%d").date()
                        filtered = [r for r in rows if (d:=_extract_row_date(r)) and a <= d <= z]
                        picked = filtered; meta["picked"] = {"url": m["url"], "status": m["status"], "count": len(filtered), "note": "local_filter"}
                        meta["local_filter"] = {"applied": True, "before_count": len(rows), "after_count": len(filtered)}
                        break
                    except Exception as e:
                        meta["local_filter"] = {"applied": False, "error": str(e)}

        meta["rows"] = len(picked)
        return picked, meta
    except Exception as e:
        meta["ok"]=False; meta["error"]=str(e); return [], meta

# ---------- Totales ----------
def totals_for_kind(kind: str, rows: List[Dict[str, Any]]) -> Optional[str]:
    if not rows: return None
    if kind == "cargas":
        try:
            total = sum(float(r.get("total_m3_cargados") or 0) for r in rows)
            return f"<b>Total M³ cargados:</b> {total:,.2f}"
        except Exception: return None
    if kind == "descargas":
        def s(k): 
            try: return sum(float(r.get(k) or 0) for r in rows)
            except Exception: return None
        mina, g1, g2, tot = s("m3_cargados"), s("m3_descargados_g1"), s("m3_descargados_g2"), s("m3_descargados")
        if tot is None and g1 is not None and g2 is not None: tot = g1 + g2
        parts = []
        if mina is not None: parts.append(f"MinA: {mina:,.2f}")
        if g1   is not None: parts.append(f"G1: {g1:,.2f}")
        if g2   is not None: parts.append(f"G2: {g2:,.2f}")
        if tot  is not None: parts.append(f"Total: {tot:,.2f}")
        return "<b>Totales – Descargas:</b> " + "  •  ".join(parts) if parts else None
    return None

# ---------- PDF ----------
def _draw_footer(c: canvas.Canvas, doc):
    w, h = PAGE_SIZE
    c.saveState(); c.setFont("Helvetica",8); c.setFillColor(colors.grey)
    c.drawRightString(w-24, 18, f"Generado: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}  |  Página {doc.page}")
    c.restoreState()

def _header_block(title: str, subtitle: Optional[str]) -> List:
    out: List = []
    logo = get_logo_path()
    if logo:
        try:
            img = Image(str(logo), hAlign="LEFT"); img._restrictSize(9999, 80); out.append(img)
        except Exception: pass
    out += [Spacer(1,6), Paragraph(title, ST_TITLE)]
    if subtitle: out.append(Paragraph(subtitle, ST_SUB))
    line = Table([[""]], colWidths=[520])
    line.setStyle(TableStyle([("LINEABOVE",(0,0),(-1,-1),1,HEADER_COLOR)]))
    out += [line, Spacer(1,8)]
    return out

def build_pdf(elements: List, filename: str) -> StreamingResponse:
    buf = BytesIO()
    SimpleDocTemplate(buf, pagesize=A4, **MARGINS).build(elements, onFirstPage=_draw_footer, onLaterPages=_draw_footer)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{filename}"'})

# ---------- Diag / util ----------
@router.get("/version")
def version(): return {"reportes_version":"v13-sniffer", "now": datetime.utcnow().isoformat()}

@router.get("/health")
def health(): return {"ok": True}

@router.get("/diag")
def diag(request: Request,
         kind: str = Query(..., pattern="^(cargas|descargas|operadores|empresas)$"),
         period: str = "today",
         from_: Optional[str] = Query(None, alias="from"),
         to: Optional[str] = None,
         debug: int = 0):
    d,h = resolve_period(period, from_, to)
    rows, meta = fetch_rows(request, kind, d, h)
    out = {"kind":kind, "period":{"from":d,"to":h}, "count":len(rows), "meta":meta}
    if debug:
        headers, data = normalize_rows(kind, rows[:5]) if rows else ([],[])
        out["preview"] = rows[:5]
        out["table_preview"] = [headers]+data if data else None
    return JSONResponse(out)

@router.get("/testpdf")
def testpdf():
    elems = _header_block("Prueba de PDF", "Encabezado estilizado")
    t = Table([["A","B"],["1","2"]], repeatRows=1)
    t.setStyle(TableStyle([("GRID",(0,0),(-1,-1),.5,GRID_COLOR)]))
    elems.append(t)
    return build_pdf(elems, "test.pdf")

# ---------- Generadores ----------
def pdf_for_kind(request: Request, kind: str, period: str, from_: Optional[str], to: Optional[str], debug: int = 0, user: Optional[str] = None):
    d,h = resolve_period(period, from_, to)
    rows, meta = fetch_rows(request, kind, d, h)

    title = {"cargas":"Reporte de Cargas","descargas":"Reporte de Descargas","operadores":"Catálogo de Operadores","empresas":"Catálogo de Empresas"}[kind]
    subtitle = f"Periodo: {d} a {h}" if kind in ("cargas","descargas") else ""
    if user: subtitle = (subtitle + f"  •  Usuario: {user}") if subtitle else f"Usuario: {user}"

    elems: List = []; elems += _header_block(title, subtitle)

    if debug and rows:
        headers_p, data_p = normalize_rows(kind, rows[:8])
        tprev = Table([headers_p]+data_p, repeatRows=1)
        tprev.setStyle(TableStyle([
            ("BACKGROUND",(0,0),(-1,0),HEADER_COLOR),("TEXTCOLOR",(0,0),(-1,0),colors.white),
            ("FONTNAME",(0,0),(-1,0),"Helvetica-Bold"),("GRID",(0,0),(-1,-1),.5,GRID_COLOR),
        ])); elems += [Paragraph("Vista previa (debug)", ST_HL), tprev, Spacer(1,6)]

    if not rows:
        elems.append(Paragraph("No hay datos para los criterios seleccionados.", ST_TXT))
        fname = f"Reporte_{kind}_{d}_{h}.pdf" if kind in ("cargas","descargas") else f"Catalogo_{kind}.pdf"
        return build_pdf(elems, fname)

    headers, data = normalize_rows(kind, rows)
    tbl = Table([headers]+data, repeatRows=1)
    sty = TableStyle([
        ("BACKGROUND",(0,0),(-1,0),HEADER_COLOR),("TEXTCOLOR",(0,0),(-1,0),colors.white),
        ("FONTNAME",(0,0),(-1,0),"Helvetica-Bold"),("ROWBACKGROUNDS",(0,1),(-1,-1),ROW_ALT),
        ("GRID",(0,0),(-1,-1),.5,GRID_COLOR),("TOPPADDING",(0,0),(-1,0),8),("BOTTOMPADDING",(0,0),(-1,0),8),
        ("ALIGN",(0,1),(-1,-1),"CENTER"),
    ])
    for idx, hdr in enumerate(headers):
        key = next((k for k,v in LABELS.items() if v==hdr), None)
        if key in NUMERIC_FIELDS: sty.add("ALIGN",(idx,1),(idx,-1),"RIGHT")
    tbl.setStyle(sty)
    elems += [tbl, Spacer(1,6)]

    tot = totals_for_kind(kind, rows)
    if tot: elems.append(Paragraph(tot, ST_TXT))

    fname = f"Reporte_{kind}_{d}_{h}.pdf" if kind in ("cargas","descargas") else f"Catalogo_{kind}.pdf"
    return build_pdf(elems, fname)

@router.get("/cargas/pdf")
def pdf_cargas(request: Request, period: str = "today", from_: Optional[str] = Query(None, alias="from"), to: Optional[str] = None, debug: int = 0, user: Optional[str] = None):
    try: return pdf_for_kind(request, "cargas", period, from_, to, debug, user)
    except Exception as e: return JSONResponse({"detail": f"Error en PDF cargas: {str(e)}"}, status_code=500)

@router.get("/descargas/pdf")
def pdf_descargas(request: Request, period: str = "today", from_: Optional[str] = Query(None, alias="from"), to: Optional[str] = None, debug: int = 0, user: Optional[str] = None):
    try: return pdf_for_kind(request, "descargas", period, from_, to, debug, user)
    except Exception as e: return JSONResponse({"detail": f"Error en PDF descargas: {str(e)}"}, status_code=500)

@router.get("/operadores/pdf")
def pdf_operadores(request: Request, debug: int = 0, user: Optional[str] = None):
    try: return pdf_for_kind(request, "operadores", "today", None, None, debug, user)
    except Exception as e: return JSONResponse({"detail": f"Error en PDF operadores: {str(e)}"}, status_code=500)

@router.get("/empresas/pdf")
def pdf_empresas(request: Request, debug: int = 0, user: Optional[str] = None):
    try: return pdf_for_kind(request, "empresas", "today", None, None, debug, user)
    except Exception as e: return JSONResponse({"detail": f"Error en PDF empresas: {str(e)}"}, status_code=500)
