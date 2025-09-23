# app/routers/reportes.py
from __future__ import annotations

import io
import os
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import JSONResponse, StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import text

from ..db import get_db
from ..deps import role_required

# ---------------------------------------
# Router
# ---------------------------------------
router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# ---------------------------------------
# Fechas
# ---------------------------------------
ISO = "%Y-%m-%d"
DMY = "%d/%m/%Y"

def _to_iso(s: str) -> Optional[str]:
    if not s:
        return None
    s = s.strip()
    if "T" in s and len(s) >= 10:
        return s[:10]
    for fmt in (ISO, DMY, "%Y/%m/%d", "%d-%m-%Y", "%Y-%m-%d %H:%M:%S", "%d/%m/%Y %H:%M:%S"):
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
    start = d - timedelta(days=d.weekday())
    end = start + timedelta(days=6)
    return start, end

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
    meta = {"period": period}
    if period == "today":
        f = t = today.isoformat()
    elif period == "week":
        f, t = _first_last_of_week(today)
        f, t = f.isoformat(), t.isoformat()
    elif period == "month":
        f, t = _first_last_of_month(today)
        f, t = f.isoformat(), t.isoformat()
    elif period == "custom":
        f = _to_iso(from_) if from_ else None
        t = _to_iso(to_) if to_ else None
        if not f or not t:
            raise ValueError("Para 'custom' debes enviar from y to con fechas válidas.")
    else:
        f = t = today.isoformat()
    meta["from"], meta["to"] = f, t
    return f, t, meta

# ---------------------------------------
# Query helpers (directo a BD)
# ---------------------------------------
def _q_cargas(db: Session, f_iso: str, t_iso: str) -> List[Dict[str, Any]]:
    sql = text("""
        SELECT
          c.id_carga AS id,
          c.folio,
          c.fecha_carga AS fecha,
          c.hora_carga  AS hora,
          COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
          o.numero_telefono AS tel_operador,
          c.placas_tractocamion AS placas_tracto,
          c.placas_gondola1 AS gondola1,
          c.placas_gondola2 AS gondola2,
          c.destino,
          c.total_m3_cargados AS m3_cargados
        FROM cargasdescargas c
        LEFT JOIN operadores o ON o.numero_operador = c.id_operador
        WHERE c.fecha_carga BETWEEN :f AND :t
        ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """)
    return [dict(r) for r in db.execute(sql, {"f": f_iso, "t": t_iso}).mappings().all()]

def _q_descargas(db: Session, f_iso: str, t_iso: str) -> List[Dict[str, Any]]:
    sql = text("""
        SELECT
          d.id_descarga AS id,
          c.folio       AS folio,
          d.fecha_descarga AS fecha,
          COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
          c.id_operador AS operador_id,
          COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
          d.m3_descargados_g1 AS m3_desc_g1,
          d.m3_descargados_g2 AS m3_desc_g2,
          d.codigo_barras_ticket_descarga   AS ticket_g1,
          d.codigo_barras_ticket_descarga_1 AS ticket_g2,
          d.destino AS destino
        FROM descargas d
        JOIN cargasdescargas c ON c.id_carga = d.id_carga
        WHERE d.fecha_descarga BETWEEN :f AND :t
        ORDER BY d.fecha_descarga, c.folio
    """)
    return [dict(r) for r in db.execute(sql, {"f": f_iso, "t": t_iso}).mappings().all()]

def _q_operadores(db: Session, empresa_id: Optional[int]) -> List[Dict[str, Any]]:
    params = {}
    where = ""
    if empresa_id:
        where = "WHERE o.id_empresa = :e"
        params["e"] = int(empresa_id)
    sql = text(f"""
        SELECT
          o.numero_operador AS id,
          o.nombre_operador,
          o.numero_telefono,
          o.id_empresa,
          o.placas_tractocamion,
          o.placas_gondola1,
          o.placas_gondola2,
          o.capacidad_carga_m3
        FROM operadores o
        {where}
        ORDER BY o.nombre_operador
    """)
    return [dict(r) for r in db.execute(sql, params).mappings().all()]

def _q_empresas_con_unidades(db: Session) -> List[Dict[str, Any]]:
    sql = text("""
        SELECT
          e.id_empresa AS id,
          e.nombre_empresa AS nombre,
          e.plazo,
          e.cuenta,
          e.banco,
          COALESCE(cnt.c_unidades, 0) AS unidades
        FROM empresas e
        LEFT JOIN (
          SELECT id_empresa, COUNT(*) AS c_unidades
          FROM operadores
          GROUP BY id_empresa
        ) cnt ON cnt.id_empresa = e.id_empresa
        ORDER BY e.nombre_empresa
    """)
    return [dict(r) for r in db.execute(sql).mappings().all()]

# ---------------------------------------
# PDF helpers
# ---------------------------------------
from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

_LOGO_CANDIDATES = [
    "app/static/assets/anfermex_mineria.png",
    "app/static/assets/anfermex_mineria.jpg",
    "app/static/assets/ANFERMEX MINERIA.jpg",
    "app/static/assets/logo.png",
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
        img._restrictSize(max_w, max_h)
        return img
    except Exception:
        return Spacer(1, 10)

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
        ("GRID", (0, 0), (-1, -1), 0.25, colors.grey),
        ("FONTSIZE", (0, 1), (-1, -1), 8),
        ("VALIGN", (0, 1), (-1, -1), "MIDDLE"),
    ]))
    return tbl

def _build_pdf_report(titulo: str, periodo: Tuple[str, str], rows: List[Dict[str, Any]], columns: List[str]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=LETTER, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=18, alignment=1, spaceAfter=6)
    body = styles["BodyText"]

    elems: List[Any] = []
    elems.append(_logo_flowable())
    elems.append(Spacer(1, 10))
    elems.append(Paragraph(titulo, h1))
    elems.append(Paragraph(f"Periodo: {periodo[0]} a {periodo[1]}", body))
    elems.append(Spacer(1, 8))
    elems.append(Table([[""]], colWidths=[450],
                       style=TableStyle([("LINEBELOW", (0, 0), (-1, -1), 1, colors.HexColor("#0e2a38"))])))

    if not rows:
        elems.append(Spacer(1, 10))
        elems.append(Paragraph("No hay datos para los criterios seleccionados.", body))
    else:
        elems.append(Spacer(1, 10))
        elems.append(_table(rows, columns))

    doc.build(elems)
    return buf.getvalue()

# ---------------------------------------
# Columnas visibles
# ---------------------------------------
COLUMNS = {
    "cargas":     ["id", "folio", "fecha", "hora", "operador", "tel_operador", "placas_tracto", "gondola1", "gondola2", "destino", "m3_cargados"],
    "descargas":  ["id", "folio", "fecha", "operador", "m3_mina", "m3_desc_g1", "m3_desc_g2", "total", "dif", "ticket_g1", "ticket_g2"],
    "operadores": ["id", "nombre_operador", "numero_telefono", "id_empresa", "placas_tractocamion", "placas_gondola1", "placas_gondola2", "capacidad_carga_m3"],
    # Agregamos 'unidades' como pediste
    "empresas":   ["id", "nombre", "plazo", "cuenta", "banco", "unidades"],
}

def _derive(kind: str, rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if kind != "descargas":
        return rows
    out: List[Dict[str, Any]] = []
    for r in rows:
        g1 = float(r.get("m3_desc_g1") or 0)
        g2 = float(r.get("m3_desc_g2") or 0)
        tot = round(g1 + g2, 2)
        mina = float(r.get("m3_mina") or 0)
        dif = round(tot - mina, 2)
        rr = dict(r)
        rr["total"] = tot
        rr["dif"] = dif
        out.append(rr)
    return out

def _trim(rows: List[Dict[str, Any]], columns: List[str]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for r in rows:
        out.append({c: r.get(c, "") if r.get(c) is not None else "" for c in columns})
    return out

def _pdf_common(kind: str, period: str, from_: Optional[str], to_: Optional[str], db: Session, empresa_id: Optional[int] = None) -> StreamingResponse:
    if kind in ("cargas", "descargas"):
        f, t, _ = _resolve_period(period, from_, to_)
    else:
        # catálogos: mostramos periodo “hoy a hoy” solo como leyenda
        f = t = date.today().isoformat()

    if kind == "cargas":
        rows = _q_cargas(db, f, t)
    elif kind == "descargas":
        rows = _q_descargas(db, f, t)
    elif kind == "operadores":
        rows = _q_operadores(db, empresa_id)
    else:
        rows = _q_empresas_con_unidades(db)

    rows = _derive(kind, rows)
    columns = COLUMNS[kind]
    rows = _trim(rows, columns)

    titulo = {
        "cargas": "Reporte de Cargas",
        "descargas": "Reporte de Descargas",
        "operadores": "Catálogo de Operadores",
        "empresas": "Catálogo de Empresas (con unidades)",
    }[kind]

    pdf = _build_pdf_report(titulo, (f, t), rows, columns)
    fn = f"reporte_{kind}_{f}_{t}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})

# ---------------------------------------
# Endpoints
# ---------------------------------------
@router.get("/version")
def version():
    return {"reportes_version": "v10-db-direct-emp-unidades-2025-09-22", "now": datetime.utcnow().isoformat()}

@router.get("/health")
def health():
    return {"ok": True}

@router.get("/diag", dependencies=[Depends(role_required("admin"))])
def diag(
    kind: str = Query(..., pattern="^(cargas|descargas|operadores|empresas)$"),
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    empresa_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    try:
        if kind in ("cargas", "descargas"):
            f, t, _ = _resolve_period(period, from_, to_)
        else:
            f = t = date.today().isoformat()

        if kind == "cargas":
            rows = _q_cargas(db, f, t)
        elif kind == "descargas":
            rows = _q_descargas(db, f, t)
        elif kind == "operadores":
            rows = _q_operadores(db, empresa_id)
        else:
            rows = _q_empresas_con_unidades(db)

        sample = rows[:3]
        return JSONResponse({
            "kind": kind, "period": {"from": f, "to": t},
            "count": len(rows), "preview": sample,
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Diag error: {e}")

# ---- PDFs (solo ADMIN) ----
@router.get("/cargas/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_cargas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    return _pdf_common("cargas", period, from_, to_, db)

@router.get("/descargas/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_descargas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    return _pdf_common("descargas", period, from_, to_, db)

@router.get("/operadores/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_operadores(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    empresa_id: Optional[int] = Query(None, description="Filtra catálogo por empresa"),
    db: Session = Depends(get_db),
):
    return _pdf_common("operadores", period, from_, to_, db, empresa_id=empresa_id)

@router.get("/empresas/pdf", dependencies=[Depends(role_required("admin"))])
def pdf_empresas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    return _pdf_common("empresas", period, from_, to_, db)
