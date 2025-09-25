# app/routers/reportes.py
from __future__ import annotations

import io
import os
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse, JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import role_required  # RBAC: admin / supervisor

# ---------------- Router ----------------
router = APIRouter(prefix="/api/reportes", tags=["reportes"])

# ---------------- Fechas ----------------
ISO = "%Y-%m-%d"
DMY = "%d/%m/%Y"

def _to_iso(s: str | None) -> Optional[str]:
    if not s:
        return None
    s = s.strip()
    # corta timestamps tipo 2025-09-24T11:22:33 -> 2025-09-24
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
    next_first = d.replace(year=d.year + 1, month=1, day=1) if d.month == 12 else d.replace(month=d.month + 1, day=1)
    last = next_first - timedelta(days=1)
    return first, last

def _resolve_period(period: str, from_: Optional[str], to_: Optional[str]) -> Tuple[str, str]:
    today = date.today()
    if period == "today":
        return today.isoformat(), today.isoformat()
    if period == "week":
        f, t = _first_last_of_week(today)
        return f.isoformat(), t.isoformat()
    if period == "month":
        f, t = _first_last_of_month(today)
        return f.isoformat(), t.isoformat()
    if period == "custom":
        f = _to_iso(from_)
        t = _to_iso(to_)
        if not f or not t:
            raise HTTPException(status_code=400, detail="Para 'custom' envía from y to válidos (YYYY-MM-DD).")
        return f, t
    return today.isoformat(), today.isoformat()

# ---------------- PDF helpers ----------------
from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle, PageBreak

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

def _mk_table(rows: List[Dict[str, Any]], columns: List[str]) -> Table:
    data = [columns]
    for r in rows:
        data.append([r.get(c, "") if r.get(c) is not None else "" for c in columns])
    tbl = Table(data, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0e2a38")),
        ("TEXTCOLOR",  (0, 0), (-1, 0), colors.white),
        ("FONTNAME",   (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE",   (0, 0), (-1, 0), 9),
        ("ALIGN",      (0, 0), (-1, 0), "CENTER"),
        ("GRID",       (0, 0), (-1, -1), 0.25, colors.grey),
        ("FONTSIZE",   (0, 1), (-1, -1), 8),
        ("VALIGN",     (0, 1), (-1, -1), "MIDDLE"),
    ]))
    return tbl

def _build_pdf_simple(title: str, f: str, t: str, rows: List[Dict[str, Any]], columns: List[str]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=LETTER, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=18, alignment=1, spaceAfter=6)
    body = styles["BodyText"]

    elems: List[Any] = []
    elems += [
        _logo_flowable(),
        Spacer(1, 10),
        Paragraph(title, h1),
        Paragraph(f"Periodo: {f} a {t}", body),
        Spacer(1, 8),
        Table([[""]], colWidths=[450], style=TableStyle([("LINEBELOW", (0, 0), (-1, -1), 1, colors.HexColor("#0e2a38"))])),
    ]
    if rows:
        elems += [Spacer(1, 10), _mk_table(rows, columns)]
    else:
        elems += [Spacer(1, 10), Paragraph("No hay datos para los criterios seleccionados.", body)]
    doc.build(elems)
    return buf.getvalue()

def _build_pdf_empresas_viajes(f: str, t: str, grupos: List[Dict[str, Any]]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=LETTER, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=18, alignment=1, spaceAfter=6)
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=14, spaceAfter=6)
    body = styles["BodyText"]

    elems: List[Any] = []
    elems += [
        _logo_flowable(),
        Spacer(1, 10),
        Paragraph("Viajes por empresa (con operadores)", h1),
        Paragraph(f"Periodo: {f} a {t}", body),
        Spacer(1, 8),
    ]
    if not grupos:
        elems.append(Paragraph("No hay datos para los criterios seleccionados.", body))
    else:
        first = True
        for g in grupos:
            if not first:
                elems.append(PageBreak())
            first = False
            elems.append(Paragraph(f"Empresa: {g['empresa']} (ID {g['empresa_id']})", h2))
            elems.append(Paragraph(f"Total viajes: {g['viajes']}  |  Total m³: {round(g['m3_total'] or 0, 2)}", body))
            elems.append(Spacer(1, 6))
            cols = ["Operador ID", "Operador", "Viajes", "m³ total", "m³ promedio"]
            rows = [{
                "Operador ID": op.get("id_operador", ""),
                "Operador":    op.get("operador", ""),
                "Viajes":      op.get("viajes", 0),
                "m³ total":    round(op.get("m3_total") or 0, 2),
                "m³ promedio": round(op.get("prom_m3") or 0, 2),
            } for op in g.get("ops", [])]
            elems.append(_mk_table(rows, cols))
    doc.build(elems)
    return buf.getvalue()

# ======== NUEVO: PDF Hoja de Pago Volteos (7 y 14 m³) ========
def _build_pdf_volteos_pagos(f: str, t: str, empresas: List[Dict[str, Any]]) -> bytes:
    """
    empresas: [
      {
        'empresa_id': int, 'empresa': str,
        'ops': [
          {'id_operador': int, 'operador': str, 'v7': int, 'v14': int, 'vt': int, 'importe': float}
        ],
        'totales': {'v7': int, 'v14': int, 'vt': int, 'importe': float}
      }, ...
    ]
    """
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=LETTER, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=18, alignment=1, spaceAfter=6)
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=14, spaceAfter=6)
    body = styles["BodyText"]

    elems: List[Any] = []
    elems += [
        _logo_flowable(),
        Spacer(1, 10),
        Paragraph("Hoja de Pago – Volteos (7 m³ = $600 | 14 m³ = $1200)", h1),
        Paragraph(f"Periodo: {f} a {t}", body),
        Spacer(1, 8),
    ]

    if not empresas:
        elems.append(Paragraph("No hay datos para los criterios seleccionados.", body))
    else:
        total_global = {"v7": 0, "v14": 0, "vt": 0, "importe": 0.0}
        first = True
        for g in empresas:
            if not first:
                elems.append(PageBreak())
            first = False

            elems.append(Paragraph(f"Empresa: {g['empresa']} (ID {g['empresa_id']})", h2))
            elems.append(Spacer(1, 6))

            cols = ["Operador ID", "Operador", "Viajes 7 m³", "Viajes 14 m³", "Total viajes", "Importe ($)"]
            rows = []
            for op in g.get("ops", []):
                rows.append({
                    "Operador ID": op["id_operador"],
                    "Operador": op["operador"],
                    "Viajes 7 m³": op["v7"],
                    "Viajes 14 m³": op["v14"],
                    "Total viajes": op["vt"],
                    "Importe ($)": round(op["importe"], 2),
                })
            elems.append(_mk_table(rows, cols))
            elems.append(Spacer(1, 6))

            tot = g.get("totales", {"v7": 0, "v14": 0, "vt": 0, "importe": 0.0})
            elems.append(Paragraph(
                f"<b>Totales empresa</b> – 7 m³: {tot['v7']} | 14 m³: {tot['v14']} | Viajes: {tot['vt']} | "
                f"Importe: ${round(tot['importe'],2)}", body))

            total_global["v7"] += tot["v7"]
            total_global["v14"] += tot["v14"]
            total_global["vt"] += tot["vt"]
            total_global["importe"] += float(tot["importe"] or 0)

        elems.append(Spacer(1, 10))
        elems.append(Paragraph(
            f"<b>TOTAL GENERAL</b> – 7 m³: {total_global['v7']} | 14 m³: {total_global['v14']} | "
            f"Viajes: {total_global['vt']} | Importe: ${round(total_global['importe'],2)}", body))

    doc.build(elems)
    return buf.getvalue()

# ======== NUEVO: PDF Hoja de Pago – Volteos (DETALLE por viaje) ========
def _build_pdf_volteos_detalle(f: str, t: str, viajes: List[Dict[str, Any]]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=LETTER, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=18, alignment=1, spaceAfter=6)
    body = styles["BodyText"]
    hdr  = ParagraphStyle("hdr", alignment=1, fontSize=9, leading=11, textColor=colors.whitesmoke)

    def _fmt_money(n: float) -> str: return f"${n:,.2f}"
    def _fmt_m3(x: float | None) -> str: return f"{(x or 0):,.2f}"

    elems: List[Any] = []
    elems += [
        _logo_flowable(),
        Spacer(1, 10),
        Paragraph("Hoja de Pago – Volteos (7 m³ = $600 | 14 m³ = $1200)", h1),
        Paragraph(f"Periodo: {f} a {t}", body),
        Spacer(1, 8),
    ]

    if not viajes:
        elems += [Paragraph("No hay datos para los criterios seleccionados.", body)]
        doc.build(elems)
        return buf.getvalue()

    # Agrupar por operador
    from collections import defaultdict
    por_op: Dict[Tuple[int, str], List[Dict[str, Any]]] = defaultdict(list)
    for v in viajes:
        key = (int(v.get("id_operador") or 0), str(v.get("operador") or ""))
        por_op[key].append(v)

    total_general_importe = 0.0

    for (op_id, op_nom), rows in sorted(por_op.items(), key=lambda kv: (kv[0][1].lower(), kv[0][0])):
        elems.append(Spacer(1, 6))
        elems.append(Paragraph(f"Operador: {op_nom} (ID {op_id})", body))

        data = [[
            "No.", "Folio", "Placa", "M3 mina", "Ticket m3", "Precio", "Status"
        ]]

        no = 1
        total_op = 0.0
        for v in rows:
            m3_mina = float(v.get("m3_mina") or 0)
            ticket  = float(v.get("ticket_m3") or 0)

            # Precio por viaje (según M3 mina) — tolerancias
            if 6.5 <= m3_mina <= 8.5:
                precio = 600.0
            elif 13.0 <= m3_mina <= 15.5:
                precio = 1200.0
            else:
                precio = 0.0

            status = "OK" if precio in (600.0, 1200.0) else "Revisar"
            total_op += precio

            data.append([
                str(no),
                str(v.get("folio") or ""),
                str(v.get("placa") or ""),
                _fmt_m3(m3_mina),
                _fmt_m3(ticket),
                _fmt_money(precio),
                status,
            ])
            no += 1

        # Totales operador (banda amarilla)
        data.append(["TOTALES", "", "", "", "", _fmt_money(total_op), ""])

        t = Table(data, colWidths=[28, 58, 82, 62, 62, 66, 66], hAlign="LEFT", repeatRows=1)
        t.setStyle(TableStyle([
            ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#0e2a38")),
            ("TEXTCOLOR",  (0,0), (-1,0), colors.white),
            ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
            ("FONTSIZE",   (0,0), (-1,0), 9),
            ("ALIGN",      (0,1), (0,-1), "CENTER"),
            ("ALIGN",      (1,1), (2,-1), "CENTER"),
            ("ALIGN",      (3,1), (4,-1), "RIGHT"),
            ("ALIGN",      (5,1), (5,-1), "RIGHT"),
            ("ALIGN",      (6,1), (6,-1), "CENTER"),
            ("GRID",       (0,0), (-1,-2), 0.25, colors.grey),
            ("BACKGROUND", (0,-1), (-1,-1), colors.HexColor("#ffd54f")),
            ("FONTNAME",   (0,-1), (-1,-1), "Helvetica-Bold"),
            ("LINEABOVE",  (0,-1), (-1,-1), 0.5, colors.HexColor("#c6a700")),
            ("GRID",       (0,-1), (-1,-1), 0.5, colors.HexColor("#c6a700")),
        ]))
        elems.append(t)

        total_general_importe += total_op

    # Total general (banda amarilla)
    elems.append(Spacer(1, 10))
    tg = Table([["TOTAL GENERAL", "", _fmt_money(total_general_importe)]],
               colWidths=[280, 160, 120], hAlign="LEFT")
    tg.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#ffd54f")),
        ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
        ("GRID",       (0,0), (-1,0), 0.5, colors.HexColor("#c6a700")),
        ("ALIGN",      (-1,0), (-1,0), "RIGHT"),
    ]))
    elems.append(tg)

    doc.build(elems)
    return buf.getvalue()

# ---------------- Helpers filtros ----------------
def _split_csv(raw: Optional[str]) -> List[str]:
    """Convierte 'A, B ,C' -> ['A','B','C'] (sin vacíos)"""
    if not raw:
        return []
    return [p.strip() for p in raw.split(",") if p and p.strip()]

# ---------------- Consultas (BD directa) ----------------
def _fetch_cargas(
    db: Session,
    f: str,
    t: str,
    id_empresa: Optional[int] = None,
    dest: Optional[str] = None,
    dest_in: Optional[List[str]] = None,
) -> List[Dict[str, Any]]:
    conds = ["c.fecha_carga BETWEEN :f AND :t"]
    params: Dict[str, Any] = {"f": f, "t": t}

    if id_empresa is not None:
        conds.append("c.id_empresa = :emp")
        params["emp"] = id_empresa

    # LIKE destino
    if dest:
        conds.append("LOWER(c.destino) LIKE LOWER(:dest)")
        params["dest"] = f"%{dest.strip()}%"

    # IN destino
    din = dest_in or []
    if not din and dest and "," in dest:
        din = _split_csv(dest)
    if din:
        ph = []
        for i, val in enumerate(din):
            key = f"d{i}"
            ph.append(f":{key}")
            params[key] = val
        conds.append(f"c.destino IN ({', '.join(ph)})")

    where_sql = " AND ".join(conds)

    sql = text(f"""
        SELECT
          c.id_carga AS id,
          c.folio,
          c.fecha_carga AS fecha,
          c.hora_carga AS hora,
          COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
          o.numero_telefono AS tel_operador,
          c.placas_tractocamion AS placas_tracto,
          c.placas_gondola1 AS gondola1,
          c.placas_gondola2 AS gondola2,
          c.destino,
          c.total_m3_cargados AS m3_cargados
        FROM cargasdescargas c
        LEFT JOIN operadores o ON o.numero_operador = c.id_operador
        WHERE {where_sql}
        ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """)
    return [dict(r) for r in db.execute(sql, params).mappings().all()]

def _fetch_descargas(
    db: Session,
    f: str,
    t: str,
    id_empresa: Optional[int] = None,
    dest: Optional[str] = None,
    dest_in: Optional[List[str]] = None,
) -> List[Dict[str, Any]]:
    conds = ["d.fecha_descarga BETWEEN :f AND :t"]
    params: Dict[str, Any] = {"f": f, "t": t}

    if id_empresa is not None:
        conds.append("c.id_empresa = :emp")
        params["emp"] = id_empresa

    if dest:
        conds.append("LOWER(c.destino) LIKE LOWER(:dest)")
        params["dest"] = f"%{dest.strip()}%"

    din = dest_in or []
    if not din and dest and "," in dest:
        din = _split_csv(dest)
    if din:
        ph = []
        for i, val in enumerate(din):
            key = f"d{i}"
            ph.append(f":{key}")
            params[key] = val
        conds.append(f"c.destino IN ({', '.join(ph)})")

    where_sql = " AND ".join(conds)

    sql = text(f"""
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
        WHERE {where_sql}
        ORDER BY d.fecha_descarga, c.folio
    """)
    rows = [dict(r) for r in db.execute(sql, params).mappings().all()]
    for r in rows:
        g1 = float(r.get("m3_desc_g1") or 0)
        g2 = float(r.get("m3_desc_g2") or 0)
        tot = round(g1 + g2, 2)
        mina = float(r.get("m3_mina") or 0)
        r["total"] = tot
        r["dif"] = round(tot - mina, 2)
    return rows

def _fetch_operadores(db: Session, id_empresa: Optional[int] = None) -> List[Dict[str, Any]]:
    if id_empresa:
        sql = text("""
            SELECT
              numero_operador AS id,
              nombre_operador,
              numero_telefono,
              id_empresa,
              placas_tractocamion,
              placas_gondola1,
              placas_gondola2,
              capacidad_carga_m3
            FROM operadores
            WHERE id_empresa = :e
            ORDER BY nombre_operador
        """)
        return [dict(r) for r in db.execute(sql, {"e": id_empresa}).mappings().all()]
    else:
        sql = text("""
            SELECT
              numero_operador AS id,
              nombre_operador,
              numero_telefono,
              id_empresa,
              placas_tractocamion,
              placas_gondola1,
              placas_gondola2,
              capacidad_carga_m3
            FROM operadores
            ORDER BY nombre_operador
        """)
        return [dict(r) for r in db.execute(sql).mappings().all()]

def _cols_empresas(db: Session) -> List[str]:
    q = text("""
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME = 'empresas'
        ORDER BY ORDINAL_POSITION
    """)
    return [r[0] for r in db.execute(q).all()]

def _fetch_empresas(db: Session) -> List[Dict[str, Any]]:
    cols = _cols_empresas(db)
    sel = ["id_empresa AS id", "nombre_empresa AS nombre"]
    if "plazo" in cols:  sel.append("plazo")
    if "cuenta" in cols: sel.append("cuenta")
    if "banco" in cols:  sel.append("banco")
    sql = text(f"SELECT {', '.join(sel)} FROM empresas ORDER BY nombre_empresa")
    return [dict(r) for r in db.execute(sql).mappings().all()]

def _fetch_empresas_viajes(db: Session, f: str, t: str, id_empresa: Optional[int] = None) -> List[Dict[str, Any]]:
    base = text("""
        SELECT
          c.id_empresa,
          e.nombre_empresa,
          c.id_operador,
          COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
          COUNT(*) AS viajes,
          COALESCE(SUM(c.total_m3_cargados), 0) AS m3_total
        FROM cargasdescargas c
        LEFT JOIN operadores o ON o.numero_operador = c.id_operador
        LEFT JOIN empresas   e ON e.id_empresa = c.id_empresa
        WHERE c.fecha_carga BETWEEN :f AND :t
          AND (:emp IS NULL OR c.id_empresa = :emp)
        GROUP BY c.id_empresa, e.nombre_empresa, c.id_operador, operador
        ORDER BY e.nombre_empresa, operador
    """)
    rows = [dict(r) for r in db.execute(base, {"f": f, "t": t, "emp": id_empresa}).mappings().all()]
    grupos: Dict[int, Dict[str, Any]] = {}
    for r in rows:
        eid = int(r.get("id_empresa") or 0)
        if eid not in grupos:
            grupos[eid] = {
                "empresa_id": eid,
                "empresa": r.get("nombre_empresa") or f"Empresa {eid}",
                "viajes": 0,
                "m3_total": 0.0,
                "ops": []
            }
        prom = (float(r["m3_total"]) / float(r["viajes"])) if r["viajes"] else 0.0
        grupos[eid]["ops"].append({
            "id_operador": r.get("id_operador"),
            "operador":    r.get("operador"),
            "viajes":      int(r.get("viajes") or 0),
            "m3_total":    float(r.get("m3_total") or 0.0),
            "prom_m3":     round(prom, 2),
        })
        grupos[eid]["viajes"]  += int(r.get("viajes") or 0)
        grupos[eid]["m3_total"]+= float(r.get("m3_total") or 0.0)
    return sorted(grupos.values(), key=lambda g: (g["empresa"] or "").lower())

# ======== NUEVO: fetch para Hoja de Pago Volteos ========
def _fetch_volteos_pagos(
    db: Session,
    f: str,
    t: str,
    id_empresa: Optional[int] = None,
    dest: Optional[str] = None,
    dest_in: Optional[List[str]] = None,
) -> List[Dict[str, Any]]:
    """
    Detecta viajes de volteos según capacidad del operador: 7 m³ o 14 m³.
    Tarifa: 7 m³ = $600; 14 m³ = $1200 (flat por viaje).
    Agrupa por empresa y operador.
    """
    conds = ["c.fecha_carga BETWEEN :f AND :t", "o.capacidad_carga_m3 IN (7,14)"]
    params: Dict[str, Any] = {"f": f, "t": t}

    if id_empresa is not None:
        conds.append("c.id_empresa = :emp")
        params["emp"] = id_empresa

    if dest:
        conds.append("LOWER(c.destino) LIKE LOWER(:dest)")
        params["dest"] = f"%{dest.strip()}%"

    din = dest_in or []
    if not din and dest and "," in dest:
        din = _split_csv(dest)
    if din:
        ph = []
        for i, val in enumerate(din):
            key = f"d{i}"
            ph.append(f":{key}")
            params[key] = val
        conds.append(f"c.destino IN ({', '.join(ph)})")

    where_sql = " AND ".join(conds)

    sql = text(f"""
        SELECT
          c.id_empresa,
          e.nombre_empresa,
          c.id_operador,
          COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
          o.capacidad_carga_m3 AS cap
        FROM cargasdescargas c
        LEFT JOIN operadores o ON o.numero_operador = c.id_operador
        LEFT JOIN empresas   e ON e.id_empresa = c.id_empresa
        WHERE {where_sql}
    """)
    rows = [dict(r) for r in db.execute(sql, params).mappings().all()]

    # Agrupar por empresa y operador y contar por capacidad
    empresas: Dict[int, Dict[str, Any]] = {}
    for r in rows:
        eid = int(r.get("id_empresa") or 0)
        ename = (r.get("nombre_empresa") or f"Empresa {eid}").strip()
        op_id = int(r.get("id_operador") or 0)
        op_nm = (r.get("operador") or "").strip()
        cap = int(r.get("cap") or 0)

        if eid not in empresas:
            empresas[eid] = {
                "empresa_id": eid,
                "empresa": ename,
                "ops": {},
            }
        ops = empresas[eid]["ops"]
        if op_id not in ops:
            ops[op_id] = {"id_operador": op_id, "operador": op_nm, "v7": 0, "v14": 0, "vt": 0, "importe": 0.0}

        if cap == 7:
            ops[op_id]["v7"] += 1
            ops[op_id]["vt"] += 1
            ops[op_id]["importe"] += 600.0
        elif cap == 14:
            ops[op_id]["v14"] += 1
            ops[op_id]["vt"] += 1
            ops[op_id]["importe"] += 1200.0
        # si viene otra capacidad, no suma (restringimos por IN (7,14) arriba)

    # Transformar a listas ordenadas + totales por empresa
    out: List[Dict[str, Any]] = []
    for eid, g in empresas.items():
        ops_list = list(g["ops"].values())
        ops_list.sort(key=lambda x: (x["operador"].lower(), x["id_operador"]))
        tot = {
            "v7": sum(o["v7"] for o in ops_list),
            "v14": sum(o["v14"] for o in ops_list),
            "vt": sum(o["vt"] for o in ops_list),
            "importe": round(sum(o["importe"] for o in ops_list), 2),
        }
        out.append({"empresa_id": g["empresa_id"], "empresa": g["empresa"], "ops": ops_list, "totales": tot})

    out.sort(key=lambda g: (g["empresa"] or "").lower())
    return out

# ======== NUEVO: fetch DETALLE Volteos (por viaje)
def _fetch_volteos_detalle(
    db: Session,
    f: str,
    t: str,
    id_empresa: Optional[int] = None,
    dest: Optional[str] = None,
    dest_in: Optional[List[str]] = None,
) -> List[Dict[str, Any]]:
    """
    Trae viajes con columnas para el PDF de detalle:
      Folio, Placa (tracto), M3 mina (c.total_m3_cargados), Ticket m3 (d.m3_descargados_g1).
    No cambia el esquema. Usa tablas existentes: descargas + cargasdescargas (+operadores para nombre).
    """
    conds = ["d.fecha_descarga BETWEEN :f AND :t"]
    params: Dict[str, Any] = {"f": f, "t": t}

    if id_empresa is not None:
        conds.append("c.id_empresa = :emp")
        params["emp"] = id_empresa

    if dest:
        conds.append("LOWER(c.destino) LIKE LOWER(:dest)")
        params["dest"] = f"%{dest.strip()}%"

    din = dest_in or []
    if not din and dest and "," in dest:
        din = _split_csv(dest)
    if din:
        ph = []
        for i, val in enumerate(din):
            key = f"d{i}"
            ph.append(f":{key}")
            params[key] = val
        conds.append(f"c.destino IN ({', '.join(ph)})")

    where_sql = " AND ".join(conds)

    sql = text(f"""
        SELECT
          c.id_carga                    AS id_carga,
          c.folio                       AS folio,
          c.placas_tractocamion         AS placa,
          c.total_m3_cargados           AS m3_mina,
          d.m3_descargados_g1           AS ticket_m3,
          COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
          c.id_operador                 AS id_operador,
          c.destino                     AS destino,
          d.fecha_descarga              AS fecha_ticket
        FROM descargas d
        JOIN cargasdescargas c ON c.id_carga = d.id_carga
        LEFT JOIN operadores o ON o.numero_operador = c.id_operador
        WHERE {where_sql}
        ORDER BY operador, d.fecha_descarga, c.folio
    """)
    return [dict(r) for r in db.execute(sql, params).mappings().all()]

# ---------------- Columnas para PDFs simples ----------------
COLS = {
    "cargas":     ["id", "folio", "fecha", "hora", "operador", "tel_operador", "placas_tracto", "gondola1", "gondola2", "destino", "m3_cargados"],
    "descargas":  ["id", "folio", "fecha", "operador", "m3_mina", "m3_desc_g1", "m3_desc_g2", "total", "dif", "ticket_g1", "ticket_g2"],
    "operadores": ["id", "nombre_operador", "numero_telefono", "id_empresa", "placas_tractocamion", "placas_gondola1", "placas_gondola2"],
    "empresas":   ["id", "nombre", "plazo", "cuenta", "banco"],
}

# ---------------- Endpoints ----------------
@router.get("/version")
def version():
    return {"reportes_version": "v14-volteos-pagos-2025-09-24", "now": datetime.utcnow().isoformat()}

@router.get("/health")
def health():
    return {"ok": True}

# ---------- Diag (admin o supervisor) ----------
@router.get("/diag", dependencies=[Depends(role_required("admin","supervisor"))])
def diag(
    kind: str = Query(..., pattern="^(cargas|descargas|operadores|empresas|empresas_viajes|volteos_pagos)$"),
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    id_empresa: Optional[int] = Query(None),
    # compat: destino/destinos además de dest/dest_in
    dest: Optional[str] = Query(None, description="Filtro destino LIKE"),
    dest_in: Optional[List[str]] = Query(None, description="dest_in=A&dest_in=B (match exacto)"),
    destino: Optional[str] = Query(None, alias="destino"),
    destinos: Optional[str] = Query(None, alias="destinos"),
    db: Session = Depends(get_db),
):
    f, t = _resolve_period(period, from_, to_)
    use_dest = dest or destino
    use_dest_in = dest_in or _split_csv(destinos or "")
    if kind == "cargas":
        data = _fetch_cargas(db, f, t, id_empresa=id_empresa, dest=use_dest, dest_in=use_dest_in)
    elif kind == "descargas":
        data = _fetch_descargas(db, f, t, id_empresa=id_empresa, dest=use_dest, dest_in=use_dest_in)
    elif kind == "operadores":
        data = _fetch_operadores(db, id_empresa)
    elif kind == "empresas":
        data = _fetch_empresas(db)
    elif kind == "empresas_viajes":
        data = _fetch_empresas_viajes(db, f, t, id_empresa)
    else:  # volteos_pagos
        data = _fetch_volteos_pagos(db, f, t, id_empresa=id_empresa, dest=use_dest, dest_in=use_dest_in)
    return JSONResponse({
        "kind": kind, "from": f, "to": t,
        "count": (len(data) if isinstance(data, list) else 0),
        "preview": (data[:3] if isinstance(data, list) else data)
    })

# ---------- PDFs (admin o supervisor) ----------
@router.get("/cargas/pdf", dependencies=[Depends(role_required("admin","supervisor"))])
def pdf_cargas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    id_empresa: Optional[int] = Query(None),
    # compat: admite dest/destino y dest_in/destinos
    dest: Optional[str] = Query(None, description="Filtro por destino (LIKE)"),
    dest_in: Optional[List[str]] = Query(None, description="Lista de destinos exactos (repite dest_in=)"),
    destino: Optional[str] = Query(None, alias="destino"),
    destinos: Optional[str] = Query(None, alias="destinos"),
    db: Session = Depends(get_db),
):
    f, t = _resolve_period(period, from_, to_)
    use_dest = dest or destino
    use_dest_in = dest_in or _split_csv(destinos or "")
    rows = _fetch_cargas(db, f, t, id_empresa=id_empresa, dest=use_dest, dest_in=use_dest_in)
    pdf = _build_pdf_simple("Reporte de Cargas", f, t, rows, COLS["cargas"])
    fn  = f"reporte_cargas_{f}_{t}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})

@router.get("/descargas/pdf", dependencies=[Depends(role_required("admin","supervisor"))])
def pdf_descargas(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    id_empresa: Optional[int] = Query(None),
    dest: Optional[str] = Query(None),
    dest_in: Optional[List[str]] = Query(None),
    destino: Optional[str] = Query(None, alias="destino"),
    destinos: Optional[str] = Query(None, alias="destinos"),
    db: Session = Depends(get_db),
):
    f, t = _resolve_period(period, from_, to_)
    use_dest = dest or destino
    use_dest_in = dest_in or _split_csv(destinos or "")
    rows = _fetch_descargas(db, f, t, id_empresa=id_empresa, dest=use_dest, dest_in=use_dest_in)
    pdf = _build_pdf_simple("Reporte de Descargas", f, t, rows, COLS["descargas"])
    fn  = f"reporte_descargas_{f}_{t}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})

@router.get("/operadores/pdf", dependencies=[Depends(role_required("admin","supervisor"))])
def pdf_operadores(
    id_empresa: Optional[int] = Query(None, description="Filtra por empresa"),
    db: Session = Depends(get_db),
):
    rows = _fetch_operadores(db, id_empresa)
    f = t = date.today().isoformat()
    pdf = _build_pdf_simple("Catálogo de Operadores", f, t, rows, COLS["operadores"])
    fn  = f"catalogo_operadores_{f}.pdf" if not id_empresa else f"catalogo_operadores_emp{int(id_empresa)}_{f}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})

@router.get("/empresas/pdf", dependencies=[Depends(role_required("admin","supervisor"))])
def pdf_empresas(db: Session = Depends(get_db)):
    rows = _fetch_empresas(db)
    f = t = date.today().isoformat()
    pdf = _build_pdf_simple("Catálogo de Empresas", f, t, rows, COLS["empresas"])
    fn  = f"catalogo_empresas_{f}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})

@router.get("/empresas/viajes/pdf", dependencies=[Depends(role_required("admin","supervisor"))])
def pdf_empresas_viajes(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    id_empresa: Optional[int] = Query(None, description="Opcional: filtra a una sola empresa"),
    db: Session = Depends(get_db),
):
    f, t = _resolve_period(period, from_, to_)
    grupos = _fetch_empresas_viajes(db, f, t, id_empresa)
    pdf = _build_pdf_empresas_viajes(f, t, grupos)
    fn  = f"viajes_por_empresa_{f}_{t}.pdf" if not id_empresa else f"viajes_empresa_{id_empresa}_{f}_{t}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})

# ======== NUEVO: Endpoint PDF Hoja de Pago – Volteos ========
@router.get("/volteos/pagos/pdf", dependencies=[Depends(role_required("admin","supervisor"))])
def pdf_volteos_pagos(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    id_empresa: Optional[int] = Query(None, description="Opcional: filtra a una empresa"),
    # mismos filtros de destino para compatibilidad con UI
    dest: Optional[str] = Query(None, description="Filtro por destino (LIKE)"),
    dest_in: Optional[List[str]] = Query(None, description="Lista exacta de destinos (repite dest_in=)"),
    destino: Optional[str] = Query(None, alias="destino"),
    destinos: Optional[str] = Query(None, alias="destinos"),
    db: Session = Depends(get_db),
):
    f, t = _resolve_period(period, from_, to_)
    use_dest = dest or destino
    use_dest_in = dest_in or _split_csv(destinos or "")
    empresas = _fetch_volteos_pagos(db, f, t, id_empresa=id_empresa, dest=use_dest, dest_in=use_dest_in)
    pdf = _build_pdf_volteos_pagos(f, t, empresas)
    fn = f"hoja_pago_volteos_{f}_{t}.pdf" if not id_empresa else f"hoja_pago_volteos_emp{int(id_empresa)}_{f}_{t}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})

# ======== NUEVO: Endpoint PDF Hoja de Pago – Volteos (DETALLE) ========
@router.get("/volteos/detalle/pdf", dependencies=[Depends(role_required("admin","supervisor"))])
def pdf_volteos_detalle(
    period: str = Query("today", pattern="^(today|week|month|custom)$"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str]   = Query(None, alias="to"),
    id_empresa: Optional[int] = Query(None, description="Opcional: filtra a una empresa"),
    # mismos filtros de destino para compatibilidad con UI
    dest: Optional[str] = Query(None, description="Filtro por destino (LIKE)"),
    dest_in: Optional[List[str]] = Query(None, description="Lista exacta de destinos (repite dest_in=)"),
    destino: Optional[str] = Query(None, alias="destino"),
    destinos: Optional[str] = Query(None, alias="destinos"),
    db: Session = Depends(get_db),
):
    f, t = _resolve_period(period, from_, to_)
    use_dest = dest or destino
    use_dest_in = dest_in or _split_csv(destinos or "")
    rows = _fetch_volteos_detalle(db, f, t, id_empresa=id_empresa, dest=use_dest, dest_in=use_dest_in)
    pdf = _build_pdf_volteos_detalle(f, t, rows)
    fn  = f"hoja_pago_volteos_detalle_{f}_{t}.pdf" if not id_empresa else f"hoja_pago_volteos_detalle_emp{int(id_empresa)}_{f}_{t}.pdf"
    return StreamingResponse(io.BytesIO(pdf), media_type="application/pdf",
                             headers={"Content-Disposition": f'inline; filename="{fn}"'})
