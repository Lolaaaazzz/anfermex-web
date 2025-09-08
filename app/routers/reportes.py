# app/routers/reportes.py
from io import BytesIO, StringIO
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any, Tuple
import traceback

from fastapi import APIRouter, Depends, Query, Response
from fastapi.responses import JSONResponse, PlainTextResponse
from reportlab.lib.pagesizes import LETTER, landscape
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet

from app.db import get_db

# ======= bandera de versión =======
REPORTES_VERSION = "v6-sanitized-debug2-2025-09-08"

router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# ------------------------ Util fechas ------------------------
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

def _fmt_hora(val) -> str:
    if val in (None, ""):
        return ""
    s = str(val).strip()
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

# ------------------------ Sanitizado ReportLab ------------------------
_REPL = {
    "³": "3", "²": "2", "º": "o", "ª": "a",
    "—": "-", "–": "-", "•": "*",
    "á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u",
    "Á": "A", "É": "E", "Í": "I", "Ó": "O", "Ú": "U",
    "ñ": "n", "Ñ": "N",
}

def _sanitize_text(s: str) -> str:
    if s is None:
        return ""
    s = str(s)
    for k, v in _REPL.items():
        s = s.replace(k, v)
    try:
        s = s.encode("latin-1", "replace").decode("latin-1")
    except Exception:
        pass
    return s

# ------------------------ UI PDF helpers ------------------------
def _header(title: str, subtitle: str):
    styles = getSampleStyleSheet()
    title = _sanitize_text(title)
    subtitle = _sanitize_text(subtitle)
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
        leftMargin=20,
        rightMargin=20,
        topMargin=16,
        bottomMargin=16,
    )
    doc.build(elements)
    out = buff.getvalue()
    buff.close()
    return out

def _table(elements, data, align_right_cols=None):
    data = [[_sanitize_text(cell) for cell in row] for row in data]
    tbl = Table(data, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#0e2a47")),
        ("TEXTCOLOR",  (0,0), (-1,0), colors.white),
        ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
        ("FONTSIZE",   (0,0), (-1,0), 10),
        ("GRID",       (0,0), (-1,-1), 0.25, colors.HexColor("#1f3b57")),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
    ]))
    if align_right_cols:
        for col in align_right_cols:
            tbl.setStyle(TableStyle([("ALIGN", (col,1), (col,-1), "RIGHT")]))
    elements.append(tbl)

# ------------------------ Data loaders ------------------------
def _sql(db, sql: str, params: dict) -> List[Dict[str, Any]]:
    from sqlalchemy import text as _text
    res = db.execute(_text(sql), params).mappings().all()
    return [dict(r) for r in res]

def _try_sql(kind: str, db, dfrom: Optional[date], dto: Optional[date]) -> Dict[str, Any]:
    info = {"ok": False, "source": "sql", "rows": [], "count": 0, "error": None}
    try:
        if kind == "cargas":
            sql = """
            SELECT
              c.id_carga AS id,
              c.folio,
              COALESCE(c.fecha_carga, c.fecha) AS fecha,
              COALESCE(c.hora_carga, c.hora) AS hora,
              COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
              c.placas_tractocamion, c.placas_gondola1 AS gondola1, c.placas_gondola2 AS gondola2,
              COALESCE(c.total_m3_cargados, c.m3_cargados, c.m3_mina, c.m3) AS m3_cargados,
              c.destino
            FROM cargasdescargas c
            LEFT JOIN operadores o ON o.numero_operador = c.id_operador
            WHERE 1=1 {DF} {DT}
            ORDER BY fecha, hora, folio
            """
        elif kind == "descargas":
            sql = """
            SELECT
              d.id_descarga AS id,
              c.folio,
              COALESCE(d.fecha_descarga, d.fecha) AS fecha,
              COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
              COALESCE(d.m3_cargados, c.total_m3_cargados, c.m3_cargados, c.m3_mina, c.m3) AS m3_mina,
              COALESCE(d.m3_descargados_g1, d.m3_desc_g1, 0) AS m3_desc_g1,
              COALESCE(d.m3_descargados_g2, d.m3_desc_g2, 0) AS m3_desc_g2,
              COALESCE(d.codigo_barras_ticket_descarga,  d.g1_ticket, '') AS ticket_g1,
              COALESCE(d.codigo_barras_ticket_descarga_1, d.g2_ticket, '') AS ticket_g2
            FROM descargas d
            JOIN cargasdescargas c ON c.id_carga = d.id_carga
            WHERE 1=1 {DF} {DT}
            ORDER BY fecha, folio
            """
        elif kind == "operadores":
            sql = """
            SELECT numero_operador AS id, nombre_operador AS nombre, numero_telefono AS telefono,
                   id_empresa, placas_tractocamion, placas_gondola1, placas_gondola2
            FROM operadores
            ORDER BY nombre_operador
            """
        elif kind == "empresas":
            # COALESCE contra variantes comunes para que no salgan vacios
            sql = """
            SELECT 
                id_empresa AS id, 
                nombre_empresa AS nombre,
                COALESCE(plazo, plazo_dias, dias_plazo) AS plazo,
                COALESCE(cuenta, no_cuenta, numero_cuenta, cuenta_bancaria) AS cuenta,
                COALESCE(banco, nombre_banco, bank, institucion) AS banco
            FROM empresas
            ORDER BY nombre_empresa
            """
        else:
            info["error"] = "kind desconocido"
            return info

        params = {}; DF = DT = ""
        if kind in ("cargas", "descargas"):
            if dfrom:
                if kind == "cargas":
                    DF = "AND COALESCE(c.fecha_carga, c.fecha) >= :df"
                else:
                    DF = "AND COALESCE(d.fecha_descarga, d.fecha) >= :df"
                params["df"] = dfrom
            if dto:
                if kind == "cargas":
                    DT = "AND COALESCE(c.fecha_carga, c.fecha) <= :dt"
                else:
                    DT = "AND COALESCE(d.fecha_descarga, d.fecha) <= :dt"
                params["dt"] = dto
            sql = sql.replace("{DF}", DF).replace("{DT}", DT)

        rows = _sql(db, sql, params)
        info.update(ok=True, rows=rows[:3], count=len(rows))
        return info
    except Exception as e:
        info["error"] = f"{type(e).__name__}: {e}"
        return info

def _try_router(kind: str, db) -> Dict[str, Any]:
    info = {"ok": False, "source": "router_fn", "fn": None, "rows": [], "count": 0, "error": None}
    names = {
        "cargas":     ["list_cargas", "get_list", "listar", "get_cargas", "read_cargas"],
        "descargas":  ["list_descargas", "get_list", "listar", "get_descargas", "read_descargas"],
        "operadores": ["list_operadores", "get_list", "listar", "get_operadores", "read_operadores"],
        "empresas":   ["list_empresas", "get_list", "listar", "get_empresas", "read_empresas"],
    }.get(kind, [])
    try:
        mod = __import__(f"app.routers.{kind}", fromlist=names or ["*"])
    except Exception as e:
        info["error"] = f"ImportError: {e}"
        return info

    fn = None
    for n in names:
        if callable(getattr(mod, n, None)):
            fn = getattr(mod, n)
            break
    if fn is None and callable(getattr(mod, "list_items", None)):
        fn = getattr(mod, "list_items")
    if fn is None:
        info["error"] = f"No hay función list_* en app.routers.{kind}"
        return info

    info["fn"] = getattr(fn, "__name__", None)
    try:
        try:
            res = fn(db=db)
        except TypeError:
            res = fn()
        if hasattr(res, "__await__"):
            res = __import__("asyncio").get_event_loop().run_until_complete(res)
        rows = res.get("items") if isinstance(res, dict) else res
        if not isinstance(rows, list):
            rows = []
        info.update(ok=True, rows=rows[:3], count=len(rows))
        return info
    except Exception as e:
        info["error"] = f"{type(e).__name__}: {e}"
        return info

def _try_http(kind: str, dfrom: Optional[date], dto: Optional[date]) -> Dict[str, Any]:
    info = {"ok": False, "source": "http_internal", "status": None, "rows": [], "count": 0, "error": None}
    try:
        from fastapi.testclient import TestClient
        from app.main import app as fastapi_app
        client = TestClient(fastapi_app)
        qs = {}
        if kind in ("cargas", "descargas"):
            if dfrom: qs["date_from"] = dfrom.isoformat()
            if dto:   qs["date_to"]   = dto.isoformat()
        r = client.get(f"/api/{kind}", params=qs)
        info["status"] = r.status_code
        if r.status_code != 200:
            info["error"] = r.text[:1000]
            return info
        data = r.json()
        rows = data.get("items", data) if isinstance(data, dict) else data
        if not isinstance(rows, list): rows = []
        info.update(ok=True, rows=rows[:3], count=len(rows))
        return info
    except Exception as e:
        info["error"] = f"{type(e).__name__}: {e}"
        return info

async def _load(kind: str, db, dfrom: Optional[date], dto: Optional[date]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    # Orden: SQL -> Router -> HTTP interno
    s1 = _try_sql(kind, db, dfrom, dto)
    if s1["ok"]:
        return s1["rows"] if s1["rows"] else [], s1
    s2 = _try_router(kind, db)
    if s2["ok"]:
        return s2["rows"] if s2["rows"] else [], s2
    s3 = _try_http(kind, dfrom, dto)
    if s3["ok"]:
        return s3["rows"] if s3["rows"] else [], s3
    return [], {"ok": False, "errors": [s1, s2, s3]}

# ------------------------ Health, Version y sondas ------------------------
@router.get("/health")
def health():
    return {"ok": True, "testclient": False}

@router.get("/version")
def version():
    return {"reportes_version": REPORTES_VERSION, "now": datetime.utcnow().isoformat()}

@router.get("/echo")
def echo(
    period: Optional[str] = None,
    from_: Optional[str] = Query(None, alias="from"),
    to_:   Optional[str] = Query(None, alias="to"),
    debug: Optional[str] = None,
):
    return {"received": {"period": period, "from": from_, "to": to_, "debug": debug}}

@router.get("/force_error")
def force_error():
    try:
        raise RuntimeError("Error forzado para ver traceback en prod")
    except Exception:
        return PlainTextResponse(traceback.format_exc(), status_code=500)

# ------------------------ Diag (seguro) ------------------------
@router.get("/diag")
async def diag(
    kind: str = Query(..., pattern="^(cargas|descargas|operadores|empresas)$"),
    period: Optional[str] = None,
    from_: Optional[str] = Query(None, alias="from"),
    to_:   Optional[str] = Query(None, alias="to"),
    debug: Optional[int] = 0,
    db = Depends(get_db),
):
    try:
        dfrom, dto = _resolve_period(period, _parse_date(from_), _parse_date(to_))
        rows, meta = await _load(kind, db, dfrom, dto)
        payload = {"kind": kind, "period": {"from": str(dfrom), "to": str(dto)}, "preview": rows[:3], "meta": meta}
        return JSONResponse(payload)
    except Exception:
        return PlainTextResponse(traceback.format_exc(), status_code=500)

# -------- row normalizer --------
def _row_strs(row_list, cols_expected):
    out = [_sanitize_text("" if v is None else str(v)) for v in row_list]
    if len(out) < cols_expected:
        out += [""] * (cols_expected - len(out))
    elif len(out) > cols_expected:
        out = out[:cols_expected]
    return out

# ------------------------ PDFs ------------------------
@router.get("/cargas/pdf")
async def pdf_cargas(response: Response,
                     db = Depends(get_db),
                     period: Optional[str] = None,
                     from_: Optional[str] = Query(None, alias="from"),
                     to_:   Optional[str] = Query(None, alias="to"),
                     debug: Optional[int] = 0):
    try:
        dfrom, dto = _resolve_period(period, _parse_date(from_), _parse_date(to_))
        rows, meta = await _load("cargas", db, dfrom, dto)

        # DEBUG 1 → JSON meta; DEBUG 2 → preview de tabla completa
        if debug:
            headers = ["ID","Folio","Fecha","Hora","Operador","Tracto","G1","G2","M3","Destino"]
            table_preview = []
            for r in rows[:20]:
                table_preview.append(_row_strs([
                    r.get("id") or r.get("id_carga"),
                    r.get("folio") or r.get("id_folio"),
                    r.get("fecha") or r.get("fecha_carga") or r.get("date"),
                    _fmt_hora(r.get("hora") or r.get("hora_carga") or r.get("time")),
                    r.get("operador") or r.get("nombre_operador") or "",
                    r.get("placas_tractocamion") or r.get("placas_tracto") or "",
                    r.get("gondola1") or r.get("placas_gondola1") or r.get("g1") or "",
                    r.get("gondola2") or r.get("placas_gondola2") or r.get("g2") or "",
                    r.get("m3_cargados") or r.get("total_m3_cargados") or r.get("m3_mina") or r.get("m3") or "",
                    r.get("destino") or "",
                ], len(headers)))
            return JSONResponse({
                "ok": meta.get("ok", True),
                "source": meta.get("source"),
                "count": len(rows),
                "headers": headers,
                "table_preview": table_preview,
                "period": {"from": str(dfrom), "to": str(dto)},
                "meta": meta
            })

        elements = []
        elements += _header("Reporte de Cargas", f"Rango: {dfrom or '-'} a {dto or '-'}")

        headers = ["ID","Folio","Fecha","Hora","Operador","Tracto","G1","G2","M3","Destino"]
        data = [headers]
        if not rows:
            data.append(["-"]*len(headers))
        else:
            for r in rows:
                data.append(_row_strs([
                    r.get("id") or r.get("id_carga"),
                    r.get("folio") or r.get("id_folio"),
                    r.get("fecha") or r.get("fecha_carga") or r.get("date"),
                    _fmt_hora(r.get("hora") or r.get("hora_carga") or r.get("time")),
                    r.get("operador") or r.get("nombre_operador") or "",
                    r.get("placas_tractocamion") or r.get("placas_tracto") or "",
                    r.get("gondola1") or r.get("placas_gondola1") or r.get("g1") or "",
                    r.get("gondola2") or r.get("placas_gondola2") or r.get("g2") or "",
                    r.get("m3_cargados") or r.get("total_m3_cargados") or r.get("m3_mina") or r.get("m3") or "",
                    r.get("destino") or "",
                ], len(headers)))

        _table(elements, data, align_right_cols=[8])
        pdf = _build_pdf(elements)
        response.headers["Content-Disposition"] = 'inline; filename="cargas.pdf"'
        response.media_type = "application/pdf"
        return pdf
    except Exception:
        return PlainTextResponse(traceback.format_exc(), status_code=500)

@router.get("/descargas/pdf")
async def pdf_descargas(response: Response,
                        db = Depends(get_db),
                        period: Optional[str] = None,
                        from_: Optional[str] = Query(None, alias="from"),
                        to_:   Optional[str] = Query(None, alias="to"),
                        debug: Optional[int] = 0):
    try:
        dfrom, dto = _resolve_period(period, _parse_date(from_), _parse_date(to_))
        rows, meta = await _load("descargas", db, dfrom, dto)

        if debug:
            headers = ["ID","Folio","Fecha","Operador","M3 mina","M3 G1","M3 G2","TOTAL","DIF","Ticket G1","Ticket G2"]
            table_preview = []
            for r in rows[:20]:
                m1 = float(r.get("m3_mina") or r.get("m3_cargados") or r.get("total_m3_cargados") or r.get("m3") or 0)
                g1 = float(r.get("m3_desc_g1") or r.get("m3_descargados_g1") or r.get("m3_g1") or 0)
                g2 = float(r.get("m3_desc_g2") or r.get("m3_descargados_g2") or r.get("m3_g2") or 0)
                total = round(g1 + g2, 2); dif = round(total - m1, 2)
                table_preview.append(_row_strs([
                    r.get("id") or r.get("id_descarga"),
                    r.get("folio") or r.get("id_folio"),
                    r.get("fecha") or r.get("fecha_descarga") or r.get("date"),
                    (r.get("operador") or r.get("nombre_operador") or "").split("|")[0].strip(),
                    m1, g1, g2, total, dif,
                    r.get("ticket_g1") or r.get("codigo_barras_ticket_descarga") or r.get("g1_ticket") or "",
                    r.get("ticket_g2") or r.get("codigo_barras_ticket_descarga_1") or r.get("g2_ticket") or "",
                ], len(headers)))
            return JSONResponse({
                "ok": meta.get("ok", True),
                "source": meta.get("source"),
                "count": len(rows),
                "headers": headers,
                "table_preview": table_preview,
                "period": {"from": str(dfrom), "to": str(dto)},
                "meta": meta
            })

        elements = []
        elements += _header("Reporte de Descargas", f"Rango: {dfrom or '-'} a {dto or '-'}")

        headers = ["ID","Folio","Fecha","Operador","M3 mina","M3 G1","M3 G2","TOTAL","DIF","Ticket G1","Ticket G2"]
        data = [headers]
        if not rows:
            data.append(["-"]*len(headers))
        else:
            for r in rows:
                m1 = float(r.get("m3_mina") or r.get("m3_cargados") or r.get("total_m3_cargados") or r.get("m3") or 0)
                g1 = float(r.get("m3_desc_g1") or r.get("m3_descargados_g1") or r.get("m3_g1") or 0)
                g2 = float(r.get("m3_desc_g2") or r.get("m3_descargados_g2") or r.get("m3_g2") or 0)
                total = round(g1 + g2, 2); dif = round(total - m1, 2)
                data.append(_row_strs([
                    r.get("id") or r.get("id_descarga"),
                    r.get("folio") or r.get("id_folio"),
                    r.get("fecha") or r.get("fecha_descarga") or r.get("date"),
                    (r.get("operador") or r.get("nombre_operador") or "").split("|")[0].strip(),
                    m1, g1, g2, total, dif,
                    r.get("ticket_g1") or r.get("codigo_barras_ticket_descarga") or r.get("g1_ticket") or "",
                    r.get("ticket_g2") or r.get("codigo_barras_ticket_descarga_1") or r.get("g2_ticket") or "",
                ], len(headers)))

        _table(elements, data, align_right_cols=[4,5,6,7,8])
        pdf = _build_pdf(elements)
        response.headers["Content-Disposition"] = 'inline; filename="descargas.pdf"'
        response.media_type = "application/pdf"
        return pdf
    except Exception:
        return PlainTextResponse(traceback.format_exc(), status_code=500)

@router.get("/operadores/pdf")
async def pdf_operadores(response: Response, db = Depends(get_db), debug: Optional[int] = 0):
    try:
        rows, meta = await _load("operadores", db, None, None)

        if debug:
            headers = ["ID","Nombre","Telefono","Empresa","Tracto","G1","G2"]
            preview = []
            for o in rows[:20]:
                preview.append(_row_strs([
                    o.get("id") or o.get("id_operador") or o.get("numero_operador"),
                    o.get("nombre") or o.get("nombre_operador") or "",
                    o.get("telefono") or o.get("numero_telefono") or "",
                    o.get("empresa") or o.get("nombre_empresa") or "",
                    o.get("placas_tractocamion") or o.get("placas_tracto") or "",
                    o.get("placas_gondola1") or o.get("gondola1") or "",
                    o.get("placas_gondola2") or o.get("gondola2") or "",
                ], len(headers)))
            return JSONResponse({"ok": meta.get("ok", True), "headers": headers, "table_preview": preview,
                                 "count": len(rows), "meta": meta})

        elements = []
        elements += _header("Catalogo de Operadores", f"Generado: {datetime.now().strftime('%Y-%m-%d %H:%M')}")
        headers = ["ID","Nombre","Telefono","Empresa","Tracto","G1","G2"]
        data = [headers]
        if not rows:
            data.append(["-"]*len(headers))
        else:
            for o in rows:
                data.append(_row_strs([
                    o.get("id") or o.get("id_operador") or o.get("numero_operador"),
                    o.get("nombre") or o.get("nombre_operador") or "",
                    o.get("telefono") or o.get("numero_telefono") or "",
                    o.get("empresa") or o.get("nombre_empresa") or "",
                    o.get("placas_tractocamion") or o.get("placas_tracto") or "",
                    o.get("placas_gondola1") or o.get("gondola1") or "",
                    o.get("placas_gondola2") or o.get("gondola2") or "",
                ], len(headers)))
        _table(elements, data)
        pdf = _build_pdf(elements)
        response.headers["Content-Disposition"] = 'inline; filename="operadores.pdf"'
        response.media_type = "application/pdf"
        return pdf
    except Exception:
        return PlainTextResponse(traceback.format_exc(), status_code=500)

@router.get("/empresas/pdf")
async def pdf_empresas(response: Response, db = Depends(get_db), debug: Optional[int] = 0):
    try:
        rows, meta = await _load("empresas", db, None, None)

        if debug:
            headers = ["ID","Nombre","Plazo","Cuenta","Banco"]
            preview = []
            for e in rows[:20]:
                preview.append(_row_strs([
                    e.get("id") or e.get("id_empresa") or e.get("empresa_id"),
                    e.get("nombre") or e.get("empresa") or e.get("razon_social") or "",
                    e.get("plazo") or e.get("plazo_dias") or e.get("dias_plazo") or "",
                    e.get("cuenta") or e.get("no_cuenta") or e.get("numero_cuenta") or e.get("cuenta_bancaria") or "",
                    e.get("banco")  or e.get("nombre_banco") or e.get("bank") or e.get("institucion") or "",
                ], len(headers)))
            return JSONResponse({"ok": meta.get("ok", True), "headers": headers, "table_preview": preview,
                                 "count": len(rows), "meta": meta})

        elements = []
        elements += _header("Catalogo de Empresas", f"Generado: {datetime.now().strftime('%Y-%m-%d %H:%M')}")
        headers = ["ID","Nombre","Plazo","Cuenta","Banco"]
        data = [headers]
        if not rows:
            data.append(["-"]*len(headers))
        else:
            for e in rows:
                data.append(_row_strs([
                    e.get("id") or e.get("id_empresa") or e.get("empresa_id"),
                    e.get("nombre") or e.get("empresa") or e.get("razon_social") or "",
                    e.get("plazo") or e.get("plazo_dias") or e.get("dias_plazo") or "",
                    e.get("cuenta") or e.get("no_cuenta") or e.get("numero_cuenta") or e.get("cuenta_bancaria") or "",
                    e.get("banco")  or e.get("nombre_banco") or e.get("bank") or e.get("institucion") or "",
                ], len(headers)))
        _table(elements, data)
        pdf = _build_pdf(elements)
        response.headers["Content-Disposition"] = 'inline; filename="empresas.pdf"'
        response.media_type = "application/pdf"
        return pdf
    except Exception:
        return PlainTextResponse(traceback.format_exc(), status_code=500)

# ------------------------ Plantillas CSV ------------------------
def _csv(filename: str, headers: List[str]) -> Response:
    import csv
    s = StringIO(); w = csv.writer(s); w.writerow(headers)
    out = s.getvalue().encode("utf-8-sig")
    resp = Response(content=out, media_type="text/csv; charset=utf-8")
    resp.headers["Content-Disposition"] = f'attachment; filename="{filename}"'
    return resp

@router.get("/cargas/plantilla")
def plantilla_cargas():
    return _csv("plantilla_cargas.csv",
        ["folio","fecha(YYYY-MM-DD)","hora(HHMM/segundos)","id_operador","placas_tracto","gondola1","gondola2","m3_cargados","destino"])

@router.get("/descargas/plantilla")
def plantilla_descargas():
    return _csv("plantilla_descargas.csv",
        ["id_carga","fecha(YYYY-MM-DD)","m3_mina","m3_desc_g1","m3_desc_g2","ticket_g1","ticket_g2","destino"])

@router.get("/operadores/plantilla")
def plantilla_operadores():
    return _csv("plantilla_operadores.csv",
        ["id","nombre","telefono","id_empresa","placas_tractocamion","placas_gondola1","placas_gondola2"])

@router.get("/empresas/plantilla")
def plantilla_empresas():
    return _csv("plantilla_empresas.csv",
        ["nombre","plazo","cuenta","banco"])
