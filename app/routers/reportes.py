# app/routers/reportes.py
from io import BytesIO, StringIO
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any, Tuple
import traceback

from fastapi import APIRouter, Depends, Query, Response
from fastapi.responses import JSONResponse, PlainTextResponse
from reportlab.lib.pagesizes import LETTER, landscape
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.platypus import (
    SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image, PageBreak
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

from app.db import get_db

REPORTES_VERSION = "v7-anfermex-1to1-2025-09-08"

router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# ------------------------ Util fechas ------------------------
def _parse_date(s: Optional[str]) -> Optional[date]:
    if not s:
        return None
    try:
        return datetime.strptime(s, "%Y-%m-%d").date()
    except Exception:
        return None

def _resolve_period(period: Optional[str], dfrom: Optional[date], dto: Optional[date]) -> Tuple[Optional[date], Optional[date], str]:
    today = date.today()
    p = (period or "").lower().strip()
    label = "Personalizado"
    if p in ("today", "dia", "daily"):
        label = "Diario"
        return today, today, label
    if p in ("week", "semana", "weekly"):
        start = today - timedelta(days=today.weekday())
        end = start + timedelta(days=6)
        label = "Semanal"
        return start, end, label
    if p in ("month", "mes", "monthly"):
        start = today.replace(day=1)
        if start.month == 12:
            end = start.replace(year=start.year + 1, month=1, day=1) - timedelta(days=1)
        else:
            end = start.replace(month=start.month + 1, day=1) - timedelta(days=1)
        label = "Mensual"
        return start, end, label
    return dfrom, dto, label

def _fmt_hora(val) -> str:
    if val in (None, ""):
        return ""
    s = str(val).strip()
    try:
        n = int(s)
        # segundos
        if 0 <= n <= 86400:
            hh = n // 3600
            mm = (n % 3600) // 60
            return f"{hh:02d}:{mm:02d}"
        # HHMM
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

# ------------------------ Helpers PDF ------------------------
def _styles():
    ss = getSampleStyleSheet()
    title = ParagraphStyle(
        "af_title",
        parent=ss["Title"],
        alignment=1,  # centered
        fontName="Helvetica-Bold",
        fontSize=14,
        leading=16,
        spaceAfter=2,
    )
    sub = ParagraphStyle(
        "af_sub",
        parent=ss["Normal"],
        alignment=1,
        fontName="Helvetica",
        fontSize=9,
        leading=11,
        textColor=colors.HexColor("#3b3b3b"),
        spaceAfter=6,
    )
    micro = ParagraphStyle(
        "af_micro",
        parent=ss["Normal"],
        alignment=1,
        fontName="Helvetica",
        fontSize=7,
        leading=9,
        textColor=colors.HexColor("#666"),
    )
    header_cell = ParagraphStyle(
        "af_header_cell",
        parent=ss["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8.5,
        alignment=1,
        textColor=colors.white,
    )
    cell = ParagraphStyle(
        "af_cell",
        parent=ss["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=10,
    )
    cell_right = ParagraphStyle(
        "af_cell_right",
        parent=cell,
        alignment=2,
    )
    return dict(title=title, sub=sub, micro=micro, header_cell=header_cell, cell=cell, cell_right=cell_right)

def _af_header(elements, report_title: str, periodo: str, dfrom: Optional[date], dto: Optional[date]):
    st = _styles()
    # Logo opcional: si existe "app/static/assets/logo.png" lo pinta; si no, solo texto
    logo_path = "app/static/assets/logo.png"
    try:
        img = Image(logo_path, width=2.2*cm, height=2.2*cm)
    except Exception:
        img = None

    title_line = Paragraph(_sanitize_text("ANFERMEX • MINA SANTA FE"), st["title"])
    sub_line   = Paragraph(_sanitize_text(report_title), st["sub"])
    date_line  = Paragraph(
        _sanitize_text(f"{periodo}: {dfrom or '-'} a {dto or '-'}  |  Emitido: {datetime.now().strftime('%Y-%m-%d %H:%M')}"),
        st["micro"]
    )

    # Encabezado compacto (logo + textos)
    frame = []
    if img:
        frame.append(img)
        frame.append(Spacer(0, 2))
    frame += [title_line, sub_line, date_line, Spacer(0, 6)]
    elements.extend(frame)

def _build_pdf(elements) -> bytes:
    buff = BytesIO()
    doc = SimpleDocTemplate(
        buff,
        pagesize=landscape(LETTER),
        leftMargin=18,
        rightMargin=18,
        topMargin=16,
        bottomMargin=16,
    )
    doc.build(elements)
    out = buff.getvalue()
    buff.close()
    return out

def _pdf_response(pdf_bytes: bytes, filename: str) -> Response:
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{filename}"'}
    )

def _row_strs(row_list, cols_expected):
    out = [_sanitize_text("" if v is None else str(v)) for v in row_list]
    if len(out) < cols_expected:
        out += [""] * (cols_expected - len(out))
    elif len(out) > cols_expected:
        out = out[:cols_expected]
    return out

# ------------------------ Data loading genérico ------------------------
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
        info.update(ok=True, rows=rows, count=len(rows))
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
        info.update(ok=True, rows=rows, count=len(rows))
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
        info.update(ok=True, rows=rows, count=len(rows))
        return info
    except Exception as e:
        info["error"] = f"{type(e).__name__}: {e}"
        return info

async def _load(kind: str, db, dfrom: Optional[date], dto: Optional[date]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    # SQL -> Router -> HTTP interno
    s1 = _try_sql(kind, db, dfrom, dto)
    if s1["ok"]:
        return s1["rows"], s1
    s2 = _try_router(kind, db)
    if s2["ok"]:
        return s2["rows"], s2
    s3 = _try_http(kind, dfrom, dto)
    if s3["ok"]:
        return s3["rows"], s3
    return [], {"ok": False, "errors": [s1, s2, s3]}

# ------------------------ Health/Version/Echo ------------------------
@router.get("/health")
def health():
    return {"ok": True}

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

# ------------------------ Diag ------------------------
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
        dfrom, dto, label = _resolve_period(period, _parse_date(from_), _parse_date(to_))
        rows, meta = await _load(kind, db, dfrom, dto)
        return JSONResponse({
            "kind": kind,
            "period_label": label,
            "period": {"from": str(dfrom), "to": str(dto)},
            "preview": rows[:10],
            "meta": meta
        })
    except Exception:
        return PlainTextResponse(traceback.format_exc(), status_code=500)

# =========================================================
#                    PDF: CARGAS
# =========================================================
@router.get("/cargas/pdf")
async def pdf_cargas(response: Response,
                     db = Depends(get_db),
                     period: Optional[str] = None,
                     from_: Optional[str] = Query(None, alias="from"),
                     to_:   Optional[str] = Query(None, alias="to"),
                     debug: Optional[int] = 0):
    try:
        dfrom, dto, label = _resolve_period(period, _parse_date(from_), _parse_date(to_))
        rows, meta = await _load("cargas", db, dfrom, dto)

        if debug:
            headers = ["No.","ID","Folio","Fecha","Hora","Operador","Tracto","G1","G2","M3","Destino"]
            preview = []
            total_m3 = 0.0
            for i, r in enumerate(rows[:30], start=1):
                m3 = float(r.get("m3_cargados") or r.get("total_m3_cargados") or r.get("m3_mina") or r.get("m3") or 0)
                total_m3 += m3
                preview.append([
                    i,
                    r.get("id") or r.get("id_carga"),
                    r.get("folio") or "",
                    r.get("fecha") or r.get("fecha_carga") or "",
                    _fmt_hora(r.get("hora") or r.get("hora_carga") or ""),
                    r.get("operador") or r.get("nombre_operador") or "",
                    r.get("placas_tractocamion") or "",
                    r.get("gondola1") or r.get("placas_gondola1") or "",
                    r.get("gondola2") or r.get("placas_gondola2") or "",
                    m3,
                    r.get("destino") or "",
                ])
            return JSONResponse({
                "ok": True,
                "headers": headers,
                "table_preview": preview,
                "totales": {"m3": total_m3, "registros": len(rows)},
                "period": {"label": label, "from": str(dfrom), "to": str(dto)},
                "meta": meta
            })

        st = _styles()
        elements = []
        _af_header(elements, "REPORTE DE CARGAS", label, dfrom, dto)

        # Data
        data = []
        headers = ["No.","ID","Folio","Fecha","Hora","Operador","Tracto","G1","G2","M3","Destino"]
        data.append([Paragraph(h, st["header_cell"]) for h in headers])

        total_m3 = 0.0
        for i, r in enumerate(rows, start=1):
            m3 = float(r.get("m3_cargados") or r.get("total_m3_cargados") or r.get("m3_mina") or r.get("m3") or 0)
            total_m3 += m3
            data.append([
                Paragraph(str(i), st["cell_right"]),
                Paragraph(_sanitize_text(r.get("id") or r.get("id_carga") or ""), st["cell_right"]),
                Paragraph(_sanitize_text(r.get("folio") or ""), st["cell"]),
                Paragraph(_sanitize_text(r.get("fecha") or r.get("fecha_carga") or ""), st["cell"]),
                Paragraph(_fmt_hora(r.get("hora") or r.get("hora_carga") or ""), st["cell_right"]),
                Paragraph(_sanitize_text(r.get("operador") or r.get("nombre_operador") or ""), st["cell"]),
                Paragraph(_sanitize_text(r.get("placas_tractocamion") or ""), st["cell"]),
                Paragraph(_sanitize_text(r.get("gondola1") or r.get("placas_gondola1") or ""), st["cell"]),
                Paragraph(_sanitize_text(r.get("gondola2") or r.get("placas_gondola2") or ""), st["cell"]),
                Paragraph(f"{m3:.2f}", st["cell_right"]),
                Paragraph(_sanitize_text(r.get("destino") or ""), st["cell"]),
            ])

        # Totales
        total_row = ["", "", "", "", "", "", "", "", Paragraph("<b>TOTAL</b>", st["cell_right"]),
                     Paragraph(f"<b>{total_m3:.2f}</b>", st["cell_right"]), ""]
        data.append(total_row)

        col_widths = [1.0*cm, 1.4*cm, 1.6*cm, 2.2*cm, 1.6*cm, 5.4*cm, 2.6*cm, 2.4*cm, 2.4*cm, 2.2*cm, 3.6*cm]
        table = Table(data, colWidths=col_widths, repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#1f3a62")),
            ("ALIGN", (0,0), (-1,0), "CENTER"),
            ("VALIGN", (0,0), (-1,-1), "MIDDLE"),
            ("GRID", (0,0), (-1,-1), 0.25, colors.HexColor("#2b4b78")),
            ("ROWBACKGROUNDS", (0,1), (-1,-2), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
            ("BACKGROUND", (-3,-1), (-2,-1), colors.HexColor("#ffeb99")),  # celda 'TOTAL' y valor
            ("BACKGROUND", (-3,-1), (-3,-1), colors.HexColor("#ffeb99")),
            ("FONTNAME", (-3,-1), (-2,-1), "Helvetica-Bold"),
        ]))
        elements.append(table)

        pdf = _build_pdf(elements)
        return _pdf_response(pdf, "cargas.pdf")
    except Exception:
        return PlainTextResponse(traceback.format_exc(), status_code=500)

# =========================================================
#                    PDF: DESCARGAS
# =========================================================
@router.get("/descargas/pdf")
async def pdf_descargas(response: Response,
                        db = Depends(get_db),
                        period: Optional[str] = None,
                        from_: Optional[str] = Query(None, alias="from"),
                        to_:   Optional[str] = Query(None, alias="to"),
                        debug: Optional[int] = 0):
    try:
        dfrom, dto, label = _resolve_period(period, _parse_date(from_), _parse_date(to_))
        rows, meta = await _load("descargas", db, dfrom, dto)

        if debug:
            headers = ["No.","ID","Folio","Fecha","Operador","M3 mina","M3 G1","M3 G2","TOTAL","DIF","Ticket G1","Ticket G2"]
            preview = []
            tot_mina = tot_g1 = tot_g2 = 0.0
            for i, r in enumerate(rows[:30], start=1):
                m1 = float(r.get("m3_mina") or r.get("m3_cargados") or r.get("m3") or 0)
                g1 = float(r.get("m3_desc_g1") or r.get("m3_descargados_g1") or r.get("m3_g1") or 0)
                g2 = float(r.get("m3_desc_g2") or r.get("m3_descargados_g2") or r.get("m3_g2") or 0)
                tot = g1 + g2
                dif = tot - m1
                tot_mina += m1; tot_g1 += g1; tot_g2 += g2
                preview.append([i, r.get("id"), r.get("folio"), r.get("fecha"),
                                (r.get("operador") or "").split("|")[0].strip(),
                                m1, g1, g2, tot, dif,
                                r.get("ticket_g1") or "", r.get("ticket_g2") or ""])
            return JSONResponse({
                "ok": True, "headers": headers, "table_preview": preview,
                "totales": {"m3_mina": tot_mina, "m3_g1": tot_g1, "m3_g2": tot_g2},
                "period": {"label": label, "from": str(dfrom), "to": str(dto)},
                "meta": meta
            })

        st = _styles()
        elements = []
        _af_header(elements, "REPORTE DE DESCARGAS", label, dfrom, dto)

        data = []
        headers = ["No.","ID","Folio","Fecha","Operador","M3 mina","M3 G1","M3 G2","TOTAL","DIF","Ticket G1","Ticket G2"]
        data.append([Paragraph(h, st["header_cell"]) for h in headers])

        tot_mina = tot_g1 = tot_g2 = 0.0
        for i, r in enumerate(rows, start=1):
            m1 = float(r.get("m3_mina") or r.get("m3_cargados") or r.get("m3") or 0)
            g1 = float(r.get("m3_desc_g1") or r.get("m3_descargados_g1") or r.get("m3_g1") or 0)
            g2 = float(r.get("m3_desc_g2") or r.get("m3_descargados_g2") or r.get("m3_g2") or 0)
            tot = g1 + g2
            dif = tot - m1
            tot_mina += m1; tot_g1 += g1; tot_g2 += g2
            data.append([
                Paragraph(str(i), st["cell_right"]),
                Paragraph(_sanitize_text(r.get("id") or r.get("id_descarga") or ""), st["cell_right"]),
                Paragraph(_sanitize_text(r.get("folio") or ""), st["cell"]),
                Paragraph(_sanitize_text(r.get("fecha") or r.get("fecha_descarga") or ""), st["cell"]),
                Paragraph(_sanitize_text((r.get("operador") or "").split("|")[0].strip()), st["cell"]),
                Paragraph(f"{m1:.2f}", st["cell_right"]),
                Paragraph(f"{g1:.2f}", st["cell_right"]),
                Paragraph(f"{g2:.2f}", st["cell_right"]),
                Paragraph(f"{tot:.2f}", st["cell_right"]),
                Paragraph(f"{dif:.2f}", st["cell_right"]),
                Paragraph(_sanitize_text(r.get("ticket_g1") or r.get("codigo_barras_ticket_descarga") or ""), st["cell"]),
                Paragraph(_sanitize_text(r.get("ticket_g2") or r.get("codigo_barras_ticket_descarga_1") or ""), st["cell"]),
            ])

        total_row = ["","","","","", Paragraph("<b>TOTAL</b>", st["cell_right"]),
                     Paragraph(f"<b>{tot_mina:.2f}</b>", st["cell_right"]),
                     Paragraph(f"<b>{tot_g1:.2f}</b>", st["cell_right"]),
                     Paragraph(f"<b>{tot_g2:.2f}</b>", st["cell_right"]),
                     "", "", ""]
        # Ajuste: mover totales a columnas M3 mina, M3 G1, M3 G2
        total_row = ["", "", "", "", Paragraph("<b>TOTAL</b>", st["cell_right"]),
                     Paragraph(f"<b>{tot_mina:.2f}</b>", st["cell_right"]),
                     Paragraph(f"<b>{tot_g1:.2f}</b>", st["cell_right"]),
                     Paragraph(f"<b>{tot_g2:.2f}</b>", st["cell_right"]),
                     "", "", "", ""]
        data.append(total_row)

        col_widths = [1.0*cm, 1.4*cm, 1.6*cm, 2.2*cm, 5.0*cm, 2.2*cm, 2.2*cm, 2.2*cm, 2.2*cm, 2.2*cm, 4.0*cm, 4.0*cm]
        table = Table(data, colWidths=col_widths, repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#1f3a62")),
            ("ALIGN", (0,0), (-1,0), "CENTER"),
            ("VALIGN", (0,0), (-1,-1), "MIDDLE"),
            ("GRID", (0,0), (-1,-1), 0.25, colors.HexColor("#2b4b78")),
            ("ROWBACKGROUNDS", (0,1), (-1,-2), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
            ("BACKGROUND", (4,-1), (7,-1), colors.HexColor("#ffeb99")),
            ("FONTNAME", (4,-1), (7,-1), "Helvetica-Bold"),
            ("ALIGN", (5,1), (9,-2), "RIGHT"),
        ]))
        elements.append(table)
        pdf = _build_pdf(elements)
        return _pdf_response(pdf, "descargas.pdf")
    except Exception:
        return PlainTextResponse(traceback.format_exc(), status_code=500)

# =========================================================
#                    PDF: OPERADORES
# =========================================================
@router.get("/operadores/pdf")
async def pdf_operadores(response: Response,
                         db = Depends(get_db),
                         debug: Optional[int] = 0):
    try:
        rows, meta = await _load("operadores", db, None, None)

        if debug:
            headers = ["No.","ID","Nombre","Telefono","Empresa","Tracto","G1","G2"]
            preview = []
            for i, o in enumerate(rows[:30], start=1):
                preview.append([i, o.get("id"), o.get("nombre"), o.get("telefono"),
                                o.get("id_empresa"), o.get("placas_tractocamion"),
                                o.get("placas_gondola1"), o.get("placas_gondola2")])
            return JSONResponse({"ok": True, "headers": headers, "table_preview": preview, "count": len(rows)})

        st = _styles()
        elements = []
        _af_header(elements, "CATALOGO DE OPERADORES", "Completo", None, None)

        data = []
        headers = ["No.","ID","Nombre","Telefono","Empresa","Tracto","G1","G2"]
        data.append([Paragraph(h, st["header_cell"]) for h in headers])

        for i, o in enumerate(rows, start=1):
            data.append([
                Paragraph(str(i), st["cell_right"]),
                Paragraph(_sanitize_text(o.get("id") or o.get("numero_operador") or ""), st["cell_right"]),
                Paragraph(_sanitize_text(o.get("nombre") or o.get("nombre_operador") or ""), st["cell"]),
                Paragraph(_sanitize_text(o.get("telefono") or o.get("numero_telefono") or ""), st["cell"]),
                Paragraph(_sanitize_text(o.get("id_empresa") or ""), st["cell"]),
                Paragraph(_sanitize_text(o.get("placas_tractocamion") or ""), st["cell"]),
                Paragraph(_sanitize_text(o.get("placas_gondola1") or ""), st["cell"]),
                Paragraph(_sanitize_text(o.get("placas_gondola2") or ""), st["cell"]),
            ])

        col_widths = [1.0*cm, 1.4*cm, 6.8*cm, 3.2*cm, 2.2*cm, 3.0*cm, 2.6*cm, 2.6*cm]
        table = Table(data, colWidths=col_widths, repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#1f3a62")),
            ("ALIGN", (0,0), (-1,0), "CENTER"),
            ("GRID", (0,0), (-1,-1), 0.25, colors.HexColor("#2b4b78")),
            ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
        ]))
        elements.append(table)
        pdf = _build_pdf(elements)
        return _pdf_response(pdf, "operadores.pdf")
    except Exception:
        return PlainTextResponse(traceback.format_exc(), status_code=500)

# =========================================================
#                    PDF: EMPRESAS
# =========================================================
@router.get("/empresas/pdf")
async def pdf_empresas(response: Response,
                       db = Depends(get_db),
                       debug: Optional[int] = 0):
    try:
        rows, meta = await _load("empresas", db, None, None)

        if debug:
            headers = ["No.","ID","Nombre","Plazo","Cuenta","Banco"]
            preview = []
            for i, e in enumerate(rows[:30], start=1):
                preview.append([i, e.get("id"), e.get("nombre"),
                                e.get("plazo"), e.get("cuenta"), e.get("banco")])
            return JSONResponse({"ok": True, "headers": headers, "table_preview": preview, "count": len(rows)})

        st = _styles()
        elements = []
        _af_header(elements, "CATALOGO DE EMPRESAS", "Completo", None, None)

        data = []
        headers = ["No.","ID","Nombre","Plazo","Cuenta","Banco"]
        data.append([Paragraph(h, st["header_cell"]) for h in headers])

        for i, e in enumerate(rows, start=1):
            data.append([
                Paragraph(str(i), st["cell_right"]),
                Paragraph(_sanitize_text(e.get("id") or e.get("id_empresa") or ""), st["cell_right"]),
                Paragraph(_sanitize_text(e.get("nombre") or e.get("empresa") or e.get("razon_social") or ""), st["cell"]),
                Paragraph(_sanitize_text(e.get("plazo") or e.get("plazo_dias") or e.get("dias_plazo") or ""), st["cell_right"]),
                Paragraph(_sanitize_text(e.get("cuenta") or e.get("no_cuenta") or e.get("numero_cuenta") or e.get("cuenta_bancaria") or ""), st["cell"]),
                Paragraph(_sanitize_text(e.get("banco")  or e.get("nombre_banco") or e.get("bank") or e.get("institucion") or ""), st["cell"]),
            ])

        col_widths = [1.0*cm, 1.4*cm, 9.0*cm, 2.0*cm, 5.0*cm, 4.0*cm]
        table = Table(data, colWidths=col_widths, repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#1f3a62")),
            ("ALIGN", (0,0), (-1,0), "CENTER"),
            ("GRID", (0,0), (-1,-1), 0.25, colors.HexColor("#2b4b78")),
            ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
        ]))
        elements.append(table)
        pdf = _build_pdf(elements)
        return _pdf_response(pdf, "empresas.pdf")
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
