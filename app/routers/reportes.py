# app/routers/reportes.py
from io import BytesIO, StringIO
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any, Tuple

from fastapi import APIRouter, Depends, Query, Response, HTTPException
from reportlab.lib.pagesizes import LETTER, landscape
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet

from app.db import get_db  # tu dependencia de DB (conn)

# No inicializamos TestClient aquí para evitar import circular.
# Lo construimos LAZILY cuando lo necesitemos.
_CLIENT = None

router = APIRouter(prefix="/api/reportes", tags=["reportes"])


# ---------- RANGO ----------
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
        start = today - timedelta(days=today.weekday())
        end = start + timedelta(days=6)
        return start, end
    if p in ("month", "mes", "monthly"):
        start = today.replace(day=1)
        if start.month == 12:
            end = start.replace(year=start.year + 1, month=1, day=1) - timedelta(days=1)
        else:
            end = start.replace(month=start.month + 1, day=1) - timedelta(days=1)
        return start, end
    return dfrom, dto


# ---------- UTIL ----------
def _fmt_hora(val) -> str:
    if val in (None, ""):
        return ""
    s = str(val).strip()
    # num -> HH:MM (segundos o HHMMSS)
    try:
        n = int(s)
        if 0 <= n <= 86400:
            hh = n // 3600
            mm = (n % 3600) // 60
            return f"{hh:02d}:{mm:02d}"
        s = s.rjust(6, "0")
        return f"{s[:2]}:{s[2:4]}"
    except Exception:
        pass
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


# ---------- DATA LOADERS ----------
def _rows_from_cursor(cur) -> List[Dict[str, Any]]:
    """Convierte cualquier cursor (dict o tuplas) en lista de dicts."""
    rows = cur.fetchall()
    if not rows:
        return []
    if isinstance(rows[0], dict):
        return rows
    cols = [c[0] if isinstance(c, (list, tuple)) else str(c) for c in getattr(cur, "description", [])]
    return [dict(zip(cols, r)) for r in rows]

def _query_sql(kind: str, conn, dfrom: Optional[date], dto: Optional[date]) -> Optional[List[Dict[str, Any]]]:
    """Fallback SQL (intenta tablas típicas). Úsalo si no jalan funciones ni HTTP interno."""
    try:
        # Cursor dict si existe; si no, cursor normal.
        try:
            cur = conn.connection.cursor()  # SQLAlchemy Session -> raw connection
        except Exception:
            cur = conn.cursor()

        # Cargas en tu esquema vienen de 'cargasdescargas'
        if kind == "cargas":
            sql = """
            SELECT
              c.id_carga  AS id,
              c.folio     AS folio,
              c.fecha_carga AS fecha,
              c.hora_carga  AS hora,
              COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
              c.placas_tractocamion AS placas_tracto,
              c.placas_gondola1 AS gondola1,
              c.placas_gondola2 AS gondola2,
              c.destino,
              c.total_m3_cargados AS m3_cargados
            FROM cargasdescargas c
            LEFT JOIN operadores o ON o.numero_operador = c.id_operador
            WHERE 1=1
              {DF} {DT}
            ORDER BY c.fecha_carga, c.hora_carga, c.folio
            """
            params = {}
            DF = DT = ""
            if dfrom:
                DF = "AND c.fecha_carga >= :df"
                params["df"] = dfrom
            if dto:
                DT = "AND c.fecha_carga <= :dt"
                params["dt"] = dto
            sql = sql.replace("{DF}", DF).replace("{DT}", DT)
        elif kind == "descargas":
            sql = """
            SELECT
              d.id_descarga AS id,
              c.folio       AS folio,
              d.fecha_descarga AS fecha,
              COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
              COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
              d.m3_descargados_g1 AS m3_desc_g1,
              d.m3_descargados_g2 AS m3_desc_g2,
              d.codigo_barras_ticket_descarga   AS ticket_g1,
              d.codigo_barras_ticket_descarga_1 AS ticket_g2
            FROM descargas d
            JOIN cargasdescargas c ON c.id_carga = d.id_carga
            WHERE 1=1
              {DF} {DT}
            ORDER BY d.fecha_descarga, c.folio
            """
            params = {}
            DF = DT = ""
            if dfrom:
                DF = "AND d.fecha_descarga >= :df"
                params["df"] = dfrom
            if dto:
                DT = "AND d.fecha_descarga <= :dt"
                params["dt"] = dto
            sql = sql.replace("{DF}", DF).replace("{DT}", DT)
        elif kind == "operadores":
            sql = """
            SELECT
              numero_operador AS id,
              nombre_operador,
              numero_telefono,
              id_empresa,
              placas_tractocamion,
              placas_gondola1,
              placas_gondola2
            FROM operadores
            ORDER BY nombre_operador
            """
            params = {}
        elif kind == "empresas":
            # Si faltan columnas en tu DB, al menos devolvemos id/nombre.
            sql = """
            SELECT
              id_empresa AS id,
              nombre_empresa AS nombre
            FROM empresas
            ORDER BY nombre_empresa
            """
            params = {}
        else:
            return None

        # Ejecuta con SQLAlchemy session (compatible con MySQL)
        from sqlalchemy import text as _text
        res = conn.execute(_text(sql), params).mappings().all()
        return [dict(r) for r in res]
    except Exception:
        return None

def _query_functions(kind: str, conn, dfrom: Optional[date], dto: Optional[date]) -> Optional[List[Dict[str, Any]]]:
    """Intenta llamar funciones internas en tus routers: list_cargas/list_descargas/... y extrae items."""
    def _try(mod: str, fn: str):
        try:
            m = __import__(mod, fromlist=[fn])
            return getattr(m, fn)
        except Exception:
            return None
    cands = [
        (f"app.routers.{kind}", f"list_{kind}"),
        (f"app.routers.{kind}", "get_list"),
        (f"app.routers.{kind}", "listar"),
    ]
    for mod, fn in cands:
        f = _try(mod, fn)
        if f:
            try:
                res = f(db=conn, date_from=dfrom, date_to=dto)
                return res.get("items", res) if isinstance(res, dict) else res
            except TypeError:
                res = f(db=conn)
                return res.get("items", res) if isinstance(res, dict) else res
            except Exception:
                return None
    return None

def _query_internal_http(kind: str, dfrom: Optional[date], dto: Optional[date]) -> Optional[List[Dict[str, Any]]]:
    """Usa TestClient contra /api/<kind>, sin red externa, evitando import circular."""
    global _CLIENT
    try:
        if _CLIENT is None:
            from fastapi.testclient import TestClient  # type: ignore
            # Importa aquí para evitar ciclo: main -> reportes -> main
            from app.main import app as fastapi_app  # type: ignore
            _CLIENT = TestClient(fastapi_app)
    except Exception:
        return None
    qs = {}
    if kind in ("cargas", "descargas"):
        if dfrom: qs["date_from"] = dfrom.isoformat()
        if dto:   qs["date_to"] = dto.isoformat()
    r = _CLIENT.get(f"/api/{kind}", params=qs)
    if r.status_code != 200:
        return None
    data = r.json()
    return data.get("items", data)

async def _get_items(kind: str, conn, dfrom: Optional[date], dto: Optional[date]) -> List[Dict[str, Any]]:
    # 1) funciones internas
    got = _query_functions(kind, conn, dfrom, dto)
    if isinstance(got, list):
        return got
    # 2) SQL directo (según tus tablas reales)
    got = _query_sql(kind, conn, dfrom, dto)
    if isinstance(got, list):
        return got
    # 3) HTTP interno (TestClient)
    got = _query_internal_http(kind, dfrom, dto)
    if isinstance(got, list):
        return got
    raise HTTPException(status_code=500, detail=f"No pude obtener datos de '{kind}'. Revisa funciones, tablas o endpoints.")


# ---------- HEALTH ----------
@router.get("/health")
def health():
    return {"ok": True, "testclient": _CLIENT is not None}


# ---------- PDF CARGAS ----------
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
            r.get("gondola1") or r.get("placas_gondola1") or r.get("g1") or "",
            r.get("gondola2") or r.get("placas_gondola2") or r.get("g2") or "",
            r.get("m3_cargados") or r.get("m3_mina") or r.get("m3") or "",
            r.get("destino") or "",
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


# ---------- PDF DESCARGAS ----------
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
        m1 = float(r.get("m3_mina") or r.get("m3_cargados") or r.get("m3") or 0)
        g1 = float(r.get("m3_desc_g1") or r.get("m3_g1") or 0)
        g2 = float(r.get("m3_desc_g2") or r.get("m3_g2") or 0)
        total = round(g1 + g2, 2)
        dif = round(total - m1, 2)
        data.append([
            r.get("id") or r.get("id_descarga"),
            r.get("folio") or r.get("id_folio"),
            r.get("fecha") or r.get("date"),
            (r.get("operador") or r.get("nombre_operador") or "").split("|")[0].strip(),
            m1, g1, g2, total, dif,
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


# ---------- PDF OPERADORES ----------
@router.get("/operadores/pdf")
async def pdf_operadores(response: Response, db = Depends(get_db)):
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


# ---------- PDF EMPRESAS ----------
@router.get("/empresas/pdf")
async def pdf_empresas(response: Response, db = Depends(get_db)):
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


# ---------- PLANTILLAS ----------
def _csv_response(filename: str, headers: List[str], rows: List[List[Any]]) -> Response:
    sio = StringIO()
    import csv
    w = csv.writer(sio)
    w.writerow(headers)
    w.writerows(rows)
    out = sio.getvalue().encode("utf-8-sig")
    resp = Response(content=out, media_type="text/csv; charset=utf-8")
    resp.headers["Content-Disposition"] = f'attachment; filename="{filename}"'
    return resp

@router.get("/cargas/plantilla")
def plantilla_cargas():
    headers = ["folio","fecha(YYYY-MM-DD)","hora(HHMM/segundos)","id_operador","placas_tracto","gondola1","gondola2","m3_cargados","destino"]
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
