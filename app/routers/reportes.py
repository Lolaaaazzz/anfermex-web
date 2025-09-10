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

# ---------------------------------------
# Router
# ---------------------------------------
router = APIRouter(prefix="/reportes", tags=["reportes"])

ISO = "%Y-%m-%d"
DMY = "%d/%m/%Y"

# ---------------------------------------
# Utilidades de periodo
# ---------------------------------------
def _to_iso(s: str) -> Optional[str]:
    if not s:
        return None
    s = s.strip()
    # 2025-09-10 o 10/09/2025
    for fmt in ("%Y-%m-%d", "%d/%m/%Y"):
        try:
            return datetime.strptime(s, fmt).date().isoformat()
        except Exception:
            pass
    # otros intentos tolerantes
    for fmt in ("%Y/%m/%d", "%d-%m-%Y", "%Y-%m-%d %H:%M:%S", "%d/%m/%Y %H:%M:%S"):
        try:
            return datetime.strptime(s, fmt).date().isoformat()
        except Exception:
            pass
    # 20250910
    if s.isdigit() and len(s) == 8:
        try:
            return datetime.strptime(s, "%Y%m%d").date().isoformat()
        except Exception:
            pass
    return None

def _first_last_of_week(d: date) -> Tuple[date, date]:
    # Semana estilo Lunes-Domingo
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

# ---------------------------------------
# Consultas directas a BD (sin HTTP interno)
# Nota: usamos nombres de tabla comunes en tu proyecto:
#   cargasdescargas (c), descargas (d), operadores (o), empresas (e)
#   Si tus columnas difieren, ajusta los SELECT (aliases se mantienen).
# ---------------------------------------
def fetch_cargas(db: Session, f: str, t: str) -> List[Dict[str, Any]]:
    sql = text("""
        SELECT
            c.id_carga                           AS id,
            c.folio                              AS folio,
            c.fecha_carga                        AS fecha,
            ''                                   AS hora,
            o.nombre_operador                    AS operador,
            o.numero_telefono                    AS telefono,
            o.placas_tractocamion                AS placas_tracto,
            o.placas_gondola1                    AS gondola1,
            o.placas_gondola2                    AS gondola2,
            c.destino                            AS destino,
            COALESCE(c.m3_cargados_mina, c.m3_mina, c.m3_cargados, 0) AS m3_cargados
        FROM cargasdescargas c
        LEFT JOIN operadores o ON o.numero_operador = c.id_operador
        WHERE (c.fecha_carga BETWEEN :f AND :t)
        ORDER BY c.fecha_carga, c.folio
    """)
    rows = db.execute(sql, {"f": f, "t": t}).mappings().all()
    return [dict(r) for r in rows]

def fetch_descargas(db: Session, f: str, t: str) -> List[Dict[str, Any]]:
    sql = text("""
        SELECT
            d.id_descarga                        AS id,
            c.folio                              AS folio,
            d.fecha_descarga                     AS fecha,
            o.nombre_operador                    AS operador,
            COALESCE(c.m3_cargados_mina, c.m3_mina, c.m3_cargados, 0) AS m3_mina,
            COALESCE(d.m3_g1, 0)                 AS m3_g1,
            COALESCE(d.m3_g2, 0)                 AS m3_g2,
            (COALESCE(d.m3_g1, 0) + COALESCE(d.m3_g2, 0)) AS total,
            (COALESCE(d.m3_g1, 0) + COALESCE(d.m3_g2, 0)) - COALESCE(c.m3_cargados_mina, c.m3_mina, c.m3_cargados, 0) AS dif,
            d.ticket_g1                          AS ticket_g1,
            d.ticket_g2                          AS ticket_g2
        FROM descargas d
        LEFT JOIN cargasdescargas c ON c.id_carga = d.id_carga
        LEFT JOIN operadores o ON o.numero_operador = c.id_operador
        WHERE (d.fecha_descarga BETWEEN :f AND :t)
        ORDER BY d.fecha_descarga, c.folio, d.id_descarga
    """)
    rows = db.execute(sql, {"f": f, "t": t}).mappings().all()
    return [dict(r) for r in rows]

def fetch_operadores(db: Session) -> List[Dict[str, Any]]:
    sql = text("""
        SELECT
            o.numero_operador        AS id,
            o.nombre_operador        AS nombre,
            o.numero_telefono        AS telefono,
            e.nombre_empresa         AS empresa,
            o.placas_tractocamion    AS tracto,
            o.placas_gondola1        AS g1,
            o.placas_gondola2        AS g2
        FROM operadores o
        LEFT JOIN empresas e ON e.id_empresa = o.id_empresa
        ORDER BY o.nombre_operador
    """)
    rows = db.execute(sql).mappings().all()
    return [dict(r) for r in rows]

def fetch_empresas(db: Session) -> List[Dict[str, Any]]:
    sql = text("""
        SELECT
            e.id_empresa             AS id,
            e.nombre_empresa         AS nombre,
            e.plazo_credito_dias     AS plazo,
            e.numero_cuenta_bancaria AS cuenta,
            e.banco                  AS banco
        FROM empresas e
        ORDER BY e.nombre_empresa
    """)
    rows = db.execute(sql).mappings().all()
    return [dict(r) for r in rows]

# ---------------------------------------
# PDF (ReportLab)
# ---------------------------------------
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

# Columnas estándar esperadas por formato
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
    title_style = ParagraphStyle(
        "TitleMini",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=12,
        spaceAfter=8,
        textColor=colors.HexColor("#0b1422"),
    )
    meta_style = ParagraphStyle(
        "Meta",
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=8,
        textColor=colors.HexColor("#374151"),
    )

    f, t = periodo
    story: List[Any] = []
    story.append(_logo_flowable())
    story.append(Spacer(1, 6))
    story.append(Paragraph(titulo, title_style))
    story.append(Paragraph(f"Periodo: {f} a {t}", meta_style))
    story.append(Spacer(1, 6))
    story.append(_table(rows, columns))
    story.append(Spacer(1, 8))

    # Banda amarilla de TOTALES (sólo si aplica)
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

# ---------------------------------------
# Endpoint común
# ---------------------------------------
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
        # En vez de PDF en blanco: devolvemos JSON para facilitar diagnóstico
        return JSONResponse({"ok": False, "reason": "Sin datos para el rango/tabla", "kind": kind, "from": f, "to": t}, status_code=204)

    pdf_bytes = _build_pdf_report(titulo, (f, t), rows, columns)
    fname = f"{kind}-{f}_a_{t}.pdf" if kind in ("cargas","descargas") else f"{kind}.pdf"
    return StreamingResponse(io.BytesIO(pdf_bytes), media_type="application/pdf", headers={
        "Content-Disposition": f'inline; filename="{fname}"'
    })

# ---------------------------------------
# Endpoints
# ---------------------------------------
@router.get("/version")
def version():
    return {"reportes_version": "v9-db-session-2025-09-10", "now": datetime.now(timezone.utc).isoformat()}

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
def pdf_operadores(
    db: Session = Depends(get_db),
):
    # catálogos: no necesitan rango de fechas
    return _pdf_common("operadores", "custom", date.today().isoformat(), date.today().isoformat(), db)

@router.get("/empresas/pdf")
def pdf_empresas(
    db: Session = Depends(get_db),
):
    return _pdf_common("empresas", "custom", date.today().isoformat(), date.today().isoformat(), db)
