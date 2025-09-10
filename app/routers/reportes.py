# app/routers/reportes.py
from __future__ import annotations

from fastapi import APIRouter, Query, Depends, HTTPException
from fastapi.responses import StreamingResponse, JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import date, datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple, Any
from ..db import get_db

import io
import os

# Montado bajo /api/reportes
router = APIRouter(prefix="/api/reportes", tags=["reportes"])

ISO = "%Y-%m-%d"

# ---------------- Periodos ----------------
def _to_iso(s: str) -> Optional[str]:
    if not s:
        return None
    s = s.strip()
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%Y/%m/%d", "%d-%m-%Y", "%Y-%m-%d %H:%M:%S", "%d/%m/%Y %H:%M:%S"):
        try:
            return datetime.strptime(s, fmt).date().isoformat()
        except Exception:
            pass
    if s.isdigit() and len(s) == 8:
        try:
            return datetime.strptime(s, "%Y%m%d").date().isoformat()
        except Exception:
            pass
    return None

def _first_last_of_week(d: date) -> Tuple[date, date]:
    dow = (d.weekday() + 0) % 7  # 0=Lu
    first = d - timedelta(days=dow)
    last = first + timedelta(days=6)
    return first, last

def _first_last_of_month(d: date) -> Tuple[date, date]:
    first = d.replace(day=1)
    if d.month == 12:
        next_first = d.replace(year=d.year + 1, month=1, day=1)
    else:
        next_first = d.replace(month=d.month + 1, day=1)
    last = next_first - timedelta(days=1)
    return first, last

def _resolve_period(period: str, from_: Optional[str], to_: Optional[str]) -> Tuple[str, str, Dict[str, Any]]:
    today = date.today()
    meta: Dict[str, Any] = {"period": period}
    if period == "today":
        f = t = today.isoformat()
    elif period == "week":
        f, t = _first_last_of_week(today)
        f, t = f.isoformat(), t.isoformat()
    elif period == "month":
        f, t = _first_last_of_month(today)
        f, t = f.isoformat(), t.isoformat()
    elif period == "custom":
        fi = _to_iso(from_ or "")
        ti = _to_iso(to_ or "")
        if not fi or not ti:
            raise HTTPException(status_code=400, detail="Fechas inválidas. Usa YYYY-MM-DD o dd/mm/aaaa.")
        f, t = fi, ti
    else:
        raise HTTPException(status_code=400, detail="Periodo inválido")
    meta["from"], meta["to"] = f, t
    return f, t, meta

# ------------- Utilidades de columnas dinámicas -------------
def _columns_of(db: Session, table: str) -> set[str]:
    # SHOW COLUMNS es portable en MySQL y rápido
    rows = db.execute(text(f"SHOW COLUMNS FROM {table}")).mappings().all()
    return {r["Field"] for r in rows}

def _pick(existing: set[str], candidates: List[str], default_expr: str = "0") -> str:
    for c in candidates:
        if c in existing:
            return c
    return default_expr  # expresión literal segura (ej. "0")

# ------------- Consultas directas a BD (sin HTTP interno) -------------
def fetch_cargas(db: Session, f: str, t: str) -> List[Dict[str, Any]]:
    cols_c = _columns_of(db, "cargasdescargas")
    cols_o = _columns_of(db, "operadores")

    c_fecha   = _pick(cols_c, ["fecha_carga", "fecha"])
    c_destino = _pick(cols_c, ["destino"], "''")
    c_folio   = _pick(cols_c, ["folio"], "''")
    # fuente de m3 en cargas
    c_m3_src  = _pick(cols_c, ["m3_cargados_mina", "m3_mina", "m3_cargados"], "0")
    c_idop    = _pick(cols_c, ["id_operador"], "NULL")

    o_nombre  = _pick(cols_o, ["nombre_operador"], "''")
    o_tel     = _pick(cols_o, ["numero_telefono"], "''")
    o_tracto  = _pick(cols_o, ["placas_tractocamion"], "''")
    o_g1      = _pick(cols_o, ["placas_gondola1"], "''")
    o_g2      = _pick(cols_o, ["placas_gondola2"], "''")

    sql = text(f"""
        SELECT
            c.id_carga                           AS id,
            {c_folio}                            AS folio,
            {c_fecha}                            AS fecha,
            ''                                   AS hora,
            {o_nombre}                           AS operador,
            {o_tel}                              AS telefono,
            {o_tracto}                           AS placas_tracto,
            {o_g1}                               AS gondola1,
            {o_g2}                               AS gondola2,
            {c_destino}                          AS destino,
            COALESCE({c_m3_src}, 0)              AS m3_cargados
        FROM cargasdescargas c
        LEFT JOIN operadores o ON o.numero_operador = {c_idop}
        WHERE ({c_fecha} BETWEEN :f AND :t)
        ORDER BY {c_fecha}, {c_folio}
    """)
    rows = db.execute(sql, {"f": f, "t": t}).mappings().all()
    return [dict(r) for r in rows]

def fetch_descargas(db: Session, f: str, t: str) -> List[Dict[str, Any]]:
    cols_d = _columns_of(db, "descargas")
    cols_c = _columns_of(db, "cargasdescargas")
    cols_o = _columns_of(db, "operadores")

    d_fecha   = _pick(cols_d, ["fecha_descarga", "fecha"])
    d_idc     = _pick(cols_d, ["id_carga"], "NULL")
    d_m3_g1   = _pick(cols_d, ["m3_g1", "m3_gondola1"], "0")
    d_m3_g2   = _pick(cols_d, ["m3_g2", "m3_gondola2"], "0")
    d_t1      = _pick(cols_d, ["ticket_g1", "ticket1", "ticket_gondola1"], "''")
    d_t2      = _pick(cols_d, ["ticket_g2", "ticket2", "ticket_gondola2"], "''")

    c_folio   = _pick(cols_c, ["folio"], "''")
    c_m3_src  = _pick(cols_c, ["m3_cargados_mina", "m3_mina", "m3_cargados"], "0")
    c_idop    = _pick(cols_c, ["id_operador"], "NULL")

    o_nombre  = _pick(cols_o, ["nombre_operador"], "''")

    sql = text(f"""
        SELECT
            d.id_descarga                        AS id,
            {c_folio}                            AS folio,
            {d_fecha}                            AS fecha,
            {o_nombre}                           AS operador,
            COALESCE({c_m3_src}, 0)              AS m3_mina,
            COALESCE({d_m3_g1}, 0)               AS m3_g1,
            COALESCE({d_m3_g2}, 0)               AS m3_g2,
            (COALESCE({d_m3_g1}, 0) + COALESCE({d_m3_g2}, 0)) AS total,
            (COALESCE({d_m3_g1}, 0) + COALESCE({d_m3_g2}, 0)) - COALESCE({c_m3_src}, 0) AS dif,
            {d_t1}                               AS ticket_g1,
            {d_t2}                               AS ticket_g2
        FROM descargas d
        LEFT JOIN cargasdescargas c ON c.id_carga = {d_idc}
        LEFT JOIN operadores o ON o.numero_operador = {c_idop}
        WHERE ({d_fecha} BETWEEN :f AND :t)
        ORDER BY {d_fecha}, {c_folio}, d.id_descarga
    """)
    rows = db.execute(sql, {"f": f, "t": t}).mappings().all()
    return [dict(r) for r in rows]

def fetch_operadores(db: Session) -> List[Dict[str, Any]]:
    cols_o = _columns_of(db, "operadores")
    cols_e = _columns_of(db, "empresas")

    o_id     = _pick(cols_o, ["numero_operador"], "NULL")
    o_nom    = _pick(cols_o, ["nombre_operador"], "''")
    o_tel    = _pick(cols_o, ["numero_telefono"], "''")
    o_emp_id = _pick(cols_o, ["id_empresa"], "NULL")
    o_trac   = _pick(cols_o, ["placas_tractocamion"], "''")
    o_g1     = _pick(cols_o, ["placas_gondola1"], "''")
    o_g2     = _pick(cols_o, ["placas_gondola2"], "''")
    e_nom    = _pick(cols_e, ["nombre_empresa"], "''")

    sql = text(f"""
        SELECT
            {o_id}        AS id,
            {o_nom}       AS nombre,
            {o_tel}       AS telefono,
            {e_nom}       AS empresa,
            {o_trac}      AS tracto,
            {o_g1}        AS g1,
            {o_g2}        AS g2
        FROM operadores o
        LEFT JOIN empresas e ON e.id_empresa = {o_emp_id}
        ORDER BY {o_nom}
    """)
    rows = db.execute(sql).mappings().all()
    return [dict(r) for r in rows]

def fetch_empresas(db: Session) -> List[Dict[str, Any]]:
    cols_e = _columns_of(db, "empresas")
    e_id   = _pick(cols_e, ["id_empresa"], "NULL")
    e_nom  = _pick(cols_e, ["nombre_empresa"], "''")
    e_plz  = _pick(cols_e, ["plazo_credito_dias"], "0")
    e_cta  = _pick(cols_e, ["numero_cuenta_bancaria"], "''")
    e_bco  = _pick(cols_e, ["banco"], "''")

    sql = text(f"""
        SELECT
            {e_id}   AS id,
            {e_nom}  AS nombre,
            {e_plz}  AS plazo,
            {e_cta}  AS cuenta,
            {e_bco}  AS banco
        FROM empresas
        ORDER BY {e_nom}
    """)
    rows = db.execute(sql).mappings().all()
    return [dict(r) for r in rows]

# ---------------- ReportLab ----------------
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image

_LOGO_CANDIDATES = [
    "app/static/assets/anfermex_mineria.png",
    "app/static/assets/anfermex_mineria.jpg",
    "app/static/assets/anfermex_mineria.jpeg",
]

def _pick_logo_path() -> Optional[str]:
    for p in _LOGO_CANDIDATES:
        if os.path.exists(p):
            return p
    return None

def _logo_flowable(max_w=380, max_h=90):
    path = _pick_logo_path()
    if not path:
        return Spacer(1, 10)
    try:
        img = Image(path)
        w, h = img.imageWidth, img.imageHeight
        scale = min(max_w / float(w), max_h / float(h))
        img.drawWidth, img.drawHeight = w * scale, h * scale
        return img
    except Exception:
        return Spacer(1, 10)

COLUMNS = {
    "cargas":     ["id", "folio", "fecha", "hora", "operador", "telefono", "placas_tracto", "gondola1", "gondola2", "destino", "m3_cargados"],
    "descargas":  ["id", "folio", "fecha", "operador", "m3_mina", "m3_g1", "m3_g2", "total", "dif", "ticket_g1", "ticket_g2"],
    "operadores": ["id", "nombre", "telefono", "empresa", "tracto", "g1", "g2"],
    "empresas":   ["id", "nombre", "plazo", "cuenta", "banco"],
}

def _trim_columns(rows: List[Dict[str, Any]], columns: List[str]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for r in rows:
        out.append({c: r.get(c, "") if r.get(c) is not None else "" for c in columns})
    return out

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
        ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#1f2937")),
        ("FONTSIZE", (0, 1), (-1, -1), 8),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.HexColor("#f8fafc")]),
        ("LEFTPADDING", (0,0), (-1,-1), 4),
        ("RIGHTPADDING", (0,0), (-1,-1), 4),
        ("TOPPADDING", (0,0), (-1,-1), 2),
        ("BOTTOMPADDING", (0,0), (-1,-1), 2),
    ]))
    return tbl

def _build_pdf_report(titulo: str, periodo: Tuple[str, str], rows: List[Dict[str, Any]], columns: List[str]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=LETTER,
        leftMargin=28, rightMargin=28, topMargin=32, bottomMargin=32
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("TitleMini", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=12, spaceAfter=8, textColor=colors.HexColor("#0b1422"))
    meta_style  = ParagraphStyle("Meta", parent=styles["BodyText"], fontName="Helvetica", fontSize=8, textColor=colors.HexColor("#374151"))

    f, t = periodo
    story: List[Any] = []
    story.append(_logo_flowable())
    story.append(Spacer(1, 6))
    story.append(Paragraph(titulo, title_style))
    story.append(Paragraph(f"Periodo: {f} a {t}", meta_style))
    story.append(Spacer(1, 6))
    story.append(_table(rows, columns))
    story.append(Spacer(1, 8))

    # TOTALES con banda amarilla (si aplica)
    if "m3_mina" in columns or "m3_cargados" in columns:
        suma_cols = [c for c in ("m3_mina","m3_g1","m3_g2","total","m3_cargados","dif") if c in columns]
        if suma_cols:
            total_row = {c: 0 for c in suma_cols}
            for r in rows:
                for c in suma_cols:
                    try:
                        total_row[c] += float(r.get(c) or 0)
                    except Exception:
                        pass
            tot_data = [["TOTALES"] + [total_row.get(c, "") for c in columns[1:]]]
            tot_tbl = Table(tot_data, colWidths=None)
            tot_tbl.setStyle(TableStyle([
                ("BACKGROUND", (0,0), (-1,-1), colors.HexColor("#fde68a")),
                ("FONTNAME", (0,0), (-1,-1), "Helvetica-Bold"),
                ("GRID", (0,0), (-1,-1), 0.25, colors.HexColor("#fbbf24")),
            ]))
            story.append(tot_tbl)

    doc.build(story)
    buf.seek(0)
    return buf.read()

# ---------------- Core ----------------
def _pdf_common(kind: str, period: str, from_: Optional[str], to_: Optional[str], db: Session) -> StreamingResponse:
    f, t, _ = _resolve_period(period, from_, to_)

    if kind == "cargas":
        rows = fetch_cargas(db, f, t)
        titulo = "ANFERMEX — Reporte de CARGAS"
    elif kind == "descargas":
        rows = fetch_descargas(db, f, t)
        titulo = "ANFERMEX — Reporte de DESCARGAS"
    elif kind == "operadores":
        rows = fetch_operadores(db)
        titulo = "ANFERMEX — Catálogo de OPERADORES"
    elif kind == "empresas":
        rows = fetch_empresas(db)
        titulo = "ANFERMEX — Catálogo de EMPRESAS"
    else:
        raise HTTPException(status_code=400, detail="Tipo inválido")

    columns = COLUMNS[kind]
    rows = _trim_columns(rows, columns)

    if not rows:
        return JSONResponse({"ok": False, "reason": "Sin datos para el rango/tabla", "kind": kind, "from": f, "to": t}, status_code=204)

    pdf_bytes = _build_pdf_report(titulo, (f, t), rows, columns)
    fname = f"{kind}-{f}_a_{t}.pdf" if kind in ("cargas","descargas") else f"{kind}.pdf"
    return StreamingResponse(io.BytesIO(pdf_bytes), media_type="application/pdf", headers={
        "Content-Disposition": f'inline; filename="{fname}"'
    })

# ---------------- Endpoints ----------------
@router.get("/version")
def version():
    return {"reportes_version": "v10-smart-columns-2025-09-10", "now": datetime.now(timezone.utc).isoformat()}

@router.get("/health")
def health():
    return {"ok": True}

@router.get("/diag")
def diag(
    kind: str = Query(..., pattern="^(cargas|descargas|operadores|empresas)$"),
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    f, t, meta = _resolve_period(period, from_, to_)
    if kind == "cargas":
        data = fetch_cargas(db, f, t)
    elif kind == "descargas":
        data = fetch_descargas(db, f, t)
    elif kind == "operadores":
        data = fetch_operadores(db)
    else:
        data = fetch_empresas(db)
    return {"ok": True, "kind": kind, "meta": meta, "count": len(data), "sample": data[:5]}

@router.get("/cargas/pdf")
def pdf_cargas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    return _pdf_common("cargas", period, from_, to_, db)

@router.get("/descargas/pdf")
def pdf_descargas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    return _pdf_common("descargas", period, from_, to_, db)

@router.get("/operadores/pdf")
def pdf_operadores(db: Session = Depends(get_db)):
    return _pdf_common("operadores", "custom", date.today().isoformat(), date.today().isoformat(), db)

@router.get("/empresas/pdf")
def pdf_empresas(db: Session = Depends(get_db)):
    return _pdf_common("empresas", "custom", date.today().isoformat(), date.today().isoformat(), db)
