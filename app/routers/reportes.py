# app/routers/reportes.py
from io import BytesIO, StringIO
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any, Callable, Tuple
import csv

from fastapi import APIRouter, Depends, Query, Response, HTTPException
from reportlab.lib.pagesizes import LETTER, landscape
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet

from app.db import get_db  # tu dependencia de DB

# Fallback HTTP (si no hay funciones internas ni tablas directas)
try:
    import httpx  # type: ignore
except Exception:
    httpx = None  # lo detectamos en runtime

router = APIRouter(prefix="/api/reportes", tags=["reportes"])


# ---------- Utilidades de rango ----------
def _parse_date(s: Optional[str]) -> Optional[date]:
    if not s:
        return None
    try:
        return datetime.strptime(s, "%Y-%m-%d").date()
    except Exception:
        return None

def _resolve_period(period: Optional[str], dfrom: Optional[date], dto: Optional[date]) -> Tuple[Optional[date], Optional[date]]:
    today = date.today()
    p = (period or "").lower().strip()
    if p in ("today", "dia", "daily"):
        return today, today
    if p in ("week", "semana", "weekly"):
        start = today - timedelta(days=today.weekday())  # lunes
        end = start + timedelta(days=6)
        return start, end
    if p in ("month", "mes", "monthly"):
        start = today.replace(day=1)
        # último del mes
        if start.month == 12:
            end = start.replace(year=start.year + 1, month=1, day=1) - timedelta(days=1)
        else:
            end = start.replace(month=start.month + 1, day=1) - timedelta(days=1)
        return start, end
    # custom
    return dfrom, dto


# ---------- Helpers genéricos ----------
def _fmt_hora(val) -> str:
    if val in (None, ""):
        return ""
    try:
        n = int(str(val))
        # segundos
        if 0 <= n <= 86400:
            hh = n // 3600
            mm = (n % 3600) // 60
            return f"{hh:02d}:{mm:02d}"
        # HHMM / HHMMSS
        s = str(n)
        if len(s) <= 6:
            s = s.rjust(6, "0")
            return f"{s[:2]}:{s[2:4]}"
    except Exception:
        pass
    s = str(val)
    if len(s) >= 5 and s[2] == ":":
        return s[:5]
    return s

def _header(title: str, subtitle: str):
    styles = getSampleStyleSheet()
    return [
        Paragraph(f"<b>{title}</b>", styles["Title"]),
        Paragraph(subtitle, styles["Normal"]),
        Spacer(1, 12),
    ]

def _build_pdf(elements) -> bytes:
    buff = BytesIO()
    doc = SimpleDocTemplate(
        buff,
        pagesize=landscape(LETTER),
        leftMargin=20, rightMargin=20, topMargin=16, bottomMargin=16,
        title="Reporte",
    )
    doc.build(elements)
    pdf = buff.getvalue()
    buff.close()
    return pdf

def _try_import(mod: str, fn: str) -> Optional[Callable]:
    try:
        m = __import__(mod, fromlist=[fn])
        return getattr(m, fn)
    except Exception:
        return None

def _query_via_functions(kind: str, db, dfrom: Optional[date], dto: Optional[date]) -> Optional[List[Dict[str, Any]]]:
    """
    Intenta llamar funciones internas de tus routers si existen.
    Se esperan nombres típicos: list_cargas, list_descargas, list_operadores, list_empresas.
    Deben aceptar (db=..., date_from=..., date_to=...) o ignorar fechas si no aplican.
    """
    candidates = [
        (f"app.routers.{kind}", f"list_{kind}"),
        (f"app.routers.{kind}", "get_list"),
        (f"app.routers.{kind}", "listar"),
    ]
    for mod, fn in candidates:
        f = _try_import(mod, fn)
        if f:
            try:
                return f(db=db, date_from=dfrom, date_to=dto)
            except TypeError:
                # firma distinta
                return f(db=db)
            except Exception:
                return None
    return None

def _query_via_sql(kind: str, db, dfrom: Optional[date], dto: Optional[date]) -> Optional[List[Dict[str, Any]]]:
    """
    Fallback SQL: usa tablas estándar si las tienes con esos nombres.
    """
    table = kind  # cargas/descargas/operadores/empresas
    try:
        cur = db.cursor(dictionary=True)
        sql = f"SELECT * FROM {table} WHERE 1=1"
        params: List[Any] = []
        if kind in ("cargas", "descargas"):
            if dfrom:
                sql += " AND fecha >= %s"; params.append(dfrom)
            if dto:
                sql += " AND fecha <= %s"; params.append(dto)
            sql += " ORDER BY fecha, id"
        else:
            sql += " ORDER BY id"
        cur.execute(sql, params)
        rows = cur.fetchall()
        cur.close()
        return rows
    except Exception:
        return None

async def _query_via_http(kind: str, dfrom: Optional[date], dto: Optional[date]) -> Optional[List[Dict[str, Any]]]:
    """
    Fallback HTTP: llama tus endpoints REST /api/<kind>.
    Necesita httpx en requirements y que el servicio sepa resolverse a sí mismo (127.0.0.1).
    """
    if httpx is None:
        return None
    qs = {}
    if kind in ("cargas", "descargas"):
        if dfrom: qs["date_from"] = dfrom.isoformat()
        if dto:   qs["date_to"] = dto.isoformat()
    url = f"http://127.0.0.1:8000/api/{kind}"
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.get(url, params=qs)
            r.raise_for_status()
            data = r.json()
            return data.get("items", data)
    except Exception:
        return None

async def _get_items(kind: str, db, dfrom: Optional[date], dto: Optional[date]) -> List[Dict[str, Any]]:
    """
    Orquestador: intenta funciones internas -> SQL -> HTTP.
    """
    # funciones internas
    got = _query_via_functions(kind, db, dfrom, dto)
    if isinstance(got, list):
        return got

    # sql directo
    got = _query_via_sql(kind, db, dfrom, dto)
    if isinstance(got, list):
        return got

    # http fallback
    got = await _query_via_http(kind, dfrom, dto)
    if isinstance(got, list):
        return got

    raise HTTPException(status_code=500, detail=f"No pude obtener datos de '{kind}'. Revisa funciones, tablas o endpoints.")


# ---------- HEALTH ----------
@router.get("/health")
def health():
    return {"ok": True, "reportlab": True, "httpx": httpx is not None}


# ---------- PDF: CARGAS ----------
@router.get("/cargas/pdf")
async def pdf_cargas(
    response: Response,
    db = Depends(get_db),
    period: Optional[str] = Query(None),
    from_: Optional[str] = Query(None, alias="from"),
    to_:   Optional[str] = Query(None, alias="to"),
):
    dfrom, dto = _resolve_period(period, _parse_date(from_), _parse_date(to_))
    rows = await _get_items("cargas", db, dfrom, dto)

    elements = []
    elements += _header("Reporte de Cargas", f"Rango: {dfrom or '—'} a {dto or '—'}")

    data = [["ID","Folio","Fecha","Hora","Operador","Tracto","G1","G2","M³","Destino"]]
    for r in rows:
        data.append([
            r.get("id") or r.get("id_carga"),
            r.get("folio") or r.get("id_folio"),
            r.get("fecha") or r.get("date"),
            _fmt_hora(r.get("hora") or r.get("time")),
            r.get("operador") or r.get("nombre_operador") or "",
            r.get("placas_tracto") or r.get("placas_tractocamion") or "",
            r.get("gondola1") or r.get("placas_gondola1") or "",
            r.get("gondola2") or r.get("placas_gondola2") or "",
            r.get("m3_cargados") or r.get("m3_mina") or r.get("m3") or "",
            r.get("destino") or r.get("ubicacion") or "",
        ])

    tbl = Table(data, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#0e2a47")),
        ("TEXTCOLOR",  (0,0), (-1,0), colors.white),
        ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
        ("FONTSIZE",   (0,0), (-1,0), 10),
        ("GRID",       (0,0), (-1,-1), 0.25, colors.HexColor("#1f3b57")),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
        ("ALIGN", (-2,1), (-2,-1), "RIGHT"),
    ]))
    elements.append(tbl)

    pdf = _build_pdf(elements)
    response.headers["Content-Disposition"] = 'inline; filename="cargas.pdf"'
    response.media_type = "application/pdf"
    return pdf


# ---------- PDF: DESCARGAS ----------
@router.get("/descargas/pdf")
async def pdf_descargas(
    response: Response,
    db = Depends(get_db),
    period: Optional[str] = Query(None),
    from_: Optional[str] = Query(None, alias="from"),
    to_:   Optional[str] = Query(None, alias="to"),
):
    dfrom, dto = _resolve_period(period, _parse_date(from_), _parse_date(to_))
    rows = await _get_items("descargas", db, dfrom, dto)

    elements = []
    elements += _header("Reporte de Descargas", f"Rango: {dfrom or '—'} a {dto or '—'}")

    data = [["ID","Folio","Fecha","Operador","M³ mina","M³ G1","M³ G2","TOTAL","DIF","Ticket G1","Ticket G2"]]
    for r in rows:
        m1 = float(r.get("m3_desc_g1") or r.get("m3_g1") or 0)
        m2 = float(r.get("m3_desc_g2") or r.get("m3_g2") or 0)
        total = round(m1 + m2, 2)
        mmina = float(r.get("m3_mina") or r.get("m3_cargados") or r.get("m3") or 0)
        dif = round(total - mmina, 2)
        data.append([
            r.get("id") or r.get("id_descarga"),
            r.get("folio") or r.get("id_folio"),
            r.get("fecha") or r.get("date"),
            (r.get("operador") or r.get("nombre_operador") or "").split("|")[0].strip(),
            mmina, m1, m2, total, dif,
            r.get("ticket_g1") or r.get("g1_ticket") or "",
            r.get("ticket_g2") or r.get("g2_ticket") or "",
        ])

    tbl = Table(data, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#0e2a47")),
        ("TEXTCOLOR",  (0,0), (-1,0), colors.white),
        ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
        ("FONTSIZE",   (0,0), (-1,0), 10),
        ("GRID",       (0,0), (-1,-1), 0.25, colors.HexColor("#1f3b57")),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
        ("ALIGN", (4,1), (8,-1), "RIGHT"),
    ]))
    elements.append(tbl)

    pdf = _build_pdf(elements)
    response.headers["Content-Disposition"] = 'inline; filename="descargas.pdf"'
    response.media_type = "application/pdf"
    return pdf


# ---------- PDF: OPERADORES ----------
@router.get("/operadores/pdf")
async def pdf_operadores(
    response: Response,
    db = Depends(get_db),
):
    rows = await _get_items("operadores", db, None, None)

    elements = []
    elements += _header("Catálogo de Operadores", f"Generado: {datetime.now().strftime('%Y-%m-%d %H:%M')}")

    data = [["ID","Nombre","Teléfono","Empresa","Tracto","G1","G2"]]
    for o in rows:
        data.append([
            o.get("id") or o.get("id_operador") or o.get("numero_operador"),
            o.get("nombre") or o.get("nombre_operador") or "",
            o.get("telefono") or o.get("numero_telefono") or "",
            o.get("empresa") or o.get("nombre_empresa") or "",
            o.get("placas_tractocamion") or o.get("placas_tracto") or "",
            o.get("placas_gondola1") or o.get("gondola1") or "",
            o.get("placas_gondola2") or o.get("gondola2") or "",
        ])

    tbl = Table(data, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#0e2a47")),
        ("TEXTCOLOR",  (0,0), (-1,0), colors.white),
        ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
        ("FONTSIZE",   (0,0), (-1,0), 10),
        ("GRID",       (0,0), (-1,-1), 0.25, colors.HexColor("#1f3b57")),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
    ]))
    elements.append(tbl)

    pdf = _build_pdf(elements)
    response.headers["Content-Disposition"] = 'inline; filename="operadores.pdf"'
    response.media_type = "application/pdf"
    return pdf


# ---------- PDF: EMPRESAS ----------
@router.get("/empresas/pdf")
async def pdf_empresas(
    response: Response,
    db = Depends(get_db),
):
    rows = await _get_items("empresas", db, None, None)

    elements = []
    elements += _header("Catálogo de Empresas", f"Generado: {datetime.now().strftime('%Y-%m-%d %H:%M')}")

    data = [["ID","Nombre","Plazo","Cuenta","Banco"]]
    for e in rows:
        data.append([
            e.get("id") or e.get("id_empresa") or e.get("empresa_id"),
            e.get("nombre") or e.get("empresa") or e.get("razon_social") or "",
            e.get("plazo") or e.get("plazo_dias") or e.get("dias_plazo") or "",
            e.get("cuenta") or e.get("no_cuenta") or e.get("numero_cuenta") or e.get("cuenta_bancaria") or "",
            e.get("banco")  or e.get("nombre_banco") or e.get("bank") or e.get("institucion") or "",
        ])

    tbl = Table(data, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#0e2a47")),
        ("TEXTCOLOR",  (0,0), (-1,0), colors.white),
        ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
        ("FONTSIZE",   (0,0), (-1,0), 10),
        ("GRID",       (0,0), (-1,-1), 0.25, colors.HexColor("#1f3b57")),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
    ]))
    elements.append(tbl)

    pdf = _build_pdf(elements)
    response.headers["Content-Disposition"] = 'inline; filename="empresas.pdf"'
    response.media_type = "application/pdf"
    return pdf


# ---------- PLANTILLAS CSV (4 tipos) ----------
def _csv_response(filename: str, headers: List[str], rows: List[List[Any]]) -> Response:
    sio = StringIO()
    w = csv.writer(sio)
    w.writerow(headers)
    w.writerows(rows)
    out = sio.getvalue().encode("utf-8-sig")  # con BOM para Excel
    resp = Response(content=out, media_type="text/csv; charset=utf-8")
    resp.headers["Content-Disposition"] = f'attachment; filename="{filename}"'
    return resp

@router.get("/cargas/plantilla")
def plantilla_cargas():
    headers = ["folio","fecha(YYYY-MM-DD)","hora(HHMM/SSS)","id_operador","placas_tracto","gondola1","gondola2","m3_cargados","destino"]
    return _csv_response("plantilla_cargas.csv", headers, [])

@router.get("/descargas/plantilla")
def plantilla_descargas():
    headers = ["id_carga","fecha(YYYY-MM-DD)","m3_mina","m3_desc_g1","m3_desc_g2","ticket_g1","ticket_g2","destino"]
    return _csv_response("plantilla_descargas.csv", headers, [])

@router.get("/operadores/plantilla")
def plantilla_operadores():
    headers = ["id","nombre","telefono","id_empresa","placas_tractocamion","placas_gondola1","placas_gondola2"]
    return _csv_response("plantilla_operadores.csv", headers, [])

@router.get("/empresas/plantilla")
def plantilla_empresas():
    headers = ["nombre","plazo","cuenta","banco"]
    return _csv_response("plantilla_empresas.csv", headers, [])
