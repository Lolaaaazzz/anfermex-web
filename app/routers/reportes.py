# app/routers/reportes.py
from io import BytesIO, StringIO
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any, Tuple, Callable, Union

from fastapi import APIRouter, Depends, Query, Response, HTTPException
from reportlab.lib.pagesizes import LETTER, landscape
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet

from app.db import get_db  # <- tu Session / conexión

router = APIRouter(prefix="/api/reportes", tags=["reportes"])


# ------------------ helpers de rango ------------------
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


# ------------------ util formato/estilo ------------------
def _fmt_hora(val) -> str:
    if val in (None, ""):
        return ""
    s = str(val).strip()
    # num -> HH:MM (segundos ó HHMMSS)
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
    out = buff.getvalue()
    buff.close()
    return out


# ------------------ data loaders (directo a routers) ------------------
def _import_callable(modname: str, fnames: List[str]) -> Optional[Callable[..., Any]]:
    """
    Importa app.routers.<modname> y retorna la primera función existente
    entre los nombres de `fnames`. Soporta síncrono o async.
    """
    try:
        mod = __import__(f"app.routers.{modname}", fromlist=fnames)
    except Exception:
        return None
    for fname in fnames:
        fn = getattr(mod, fname, None)
        if callable(fn):
            return fn
    return None

async def _maybe_await(callable_or_coro: Union[Callable, Any], **kwargs):
    res = callable_or_coro(**kwargs)
    if hasattr(res, "__await__"):  # coroutine
        return await res
    return res

async def _call_list(kind: str, db) -> List[Dict[str, Any]]:
    """
    Llama la función de lista del router correspondiente SIN pasar por HTTP,
    evitando auth, tokens y TestClient.
    """
    # posibles nombres típicos en tus routers
    candidates = {
        "cargas":     ["list_cargas", "get_list", "listar", "get_cargas", "read_cargas"],
        "descargas":  ["list_descargas", "get_list", "listar", "get_descargas", "read_descargas"],
        "operadores": ["list_operadores", "get_list", "listar", "get_operadores", "read_operadores"],
        "empresas":   ["list_empresas", "get_list", "listar", "get_empresas", "read_empresas"],
    }
    fn = _import_callable(kind, candidates.get(kind, []))
    if not fn:
        # último intento: algunos routers comparten fn genérica list_items
        fn = _import_callable(kind, ["list_items"])
    if not fn:
        raise RuntimeError(f"No encontré función de listado para '{kind}' en app.routers.{kind}")

    # Intentamos soportar firmas distintas:
    # - list_x(db=..., date_from=..., date_to=...)
    # - list_x(db=...)
    # - list_x(...)
    try:
        try:
            res = await _maybe_await(fn, db=db)  # firma simple
        except TypeError:
            res = await _maybe_await(fn)         # sin kwargs
    except Exception as e:
        raise RuntimeError(f"Fallo al invocar la función de '{kind}': {e}")

    # Estructuras soportadas: dict con items o lista directa
    if isinstance(res, dict):
        return res.get("items") or res.get("data") or []
    if isinstance(res, list):
        return res
    return []

async def _get_items(kind: str, db, dfrom: Optional[date], dto: Optional[date]) -> List[Dict[str, Any]]:
    """
    1) Intenta función del router (list_*). Si acepta rango, se le pasa después.
       Como varias firmas no lo soportan, filtramos por fecha aquí cuando aplique.
    """
    rows = await _call_list(kind, db=db)

    # Normalizamos nombres usados por el front para poder filtrar por fecha
    def get_fecha(r: Dict[str, Any]) -> Optional[date]:
        for k in ("fecha", "fecha_carga", "fecha_descarga", "date"):
            v = r.get(k)
            if not v:
                continue
            try:
                return datetime.strptime(str(v)[:10], "%Y-%m-%d").date()
            except Exception:
                pass
        return None

    if kind in ("cargas", "descargas") and (dfrom or dto):
        out = []
        for r in rows:
            f = get_fecha(r)
            if dfrom and f and f < dfrom:
                continue
            if dto and f and f > dto:
                continue
            out.append(r)
        rows = out

    return rows


# ------------------ HEALTH ------------------
@router.get("/health")
def health():
    return {"ok": True, "testclient": False}


# ------------------ PDFs ------------------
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
            r.get("fecha") or r.get("fecha_carga") or r.get("date"),
            _fmt_hora(r.get("hora") or r.get("hora_carga") or r.get("time")),
            r.get("operador") or r.get("nombre_operador") or "",
            r.get("placas_tracto") or r.get("placas_tractocamion") or "",
            r.get("gondola1") or r.get("placas_gondola1") or r.get("g1") or "",
            r.get("gondola2") or r.get("placas_gondola2") or r.get("g2") or "",
            r.get("m3_cargados") or r.get("total_m3_cargados") or r.get("m3_mina") or r.get("m3") or "",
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
    response.headers["Content-Disposition"] = 'inline; filename=\"cargas.pdf\"'
    response.media_type = "application/pdf"
    return pdf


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
        m1 = float(r.get("m3_mina") or r.get("m3_cargados") or r.get("total_m3_cargados") or r.get("m3") or 0)
        g1 = float(r.get("m3_desc_g1") or r.get("m3_descargados_g1") or r.get("m3_g1") or 0)
        g2 = float(r.get("m3_desc_g2") or r.get("m3_descargados_g2") or r.get("m3_g2") or 0)
        total = round(g1 + g2, 2)
        dif = round(total - m1, 2)
        data.append([
            r.get("id") or r.get("id_descarga"),
            r.get("folio") or r.get("id_folio"),
            r.get("fecha") or r.get("fecha_descarga") or r.get("date"),
            (r.get("operador") or r.get("nombre_operador") or "").split("|")[0].strip(),
            m1, g1, g2, total, dif,
            r.get("ticket_g1") or r.get("codigo_barras_ticket_descarga") or r.get("g1_ticket") or "",
            r.get("ticket_g2") or r.get("codigo_barras_ticket_descarga_1") or r.get("g2_ticket") or "",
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
    response.headers["Content-Disposition"] = 'inline; filename=\"descargas.pdf\"'
    response.media_type = "application/pdf"
    return pdf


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
    response.headers["Content-Disposition"] = 'inline; filename=\"operadores.pdf\"'
    response.media_type = "application/pdf"
    return pdf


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
    response.headers["Content-Disposition"] = 'inline; filename=\"empresas.pdf\"'
    response.media_type = "application/pdf"
    return pdf


# ------------------ PLANTILLAS CSV ------------------
def _csv_response(filename: str, headers: List[str], rows: List[List[Any]]) -> Response:
    import csv
    s = StringIO()
    w = csv.writer(s)
    w.writerow(headers)
    w.writerows(rows)
    out = s.getvalue().encode("utf-8-sig")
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
