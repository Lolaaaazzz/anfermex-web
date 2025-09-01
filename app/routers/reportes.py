from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.platypus import Table, TableStyle

router = APIRouter(prefix="/api/reportes", tags=["reportes"])

def _fetch_cargas(db: Session, date_from: str|None, date_to: str|None):
    df = "AND fecha_carga >= :df" if date_from else ""
    dt = "AND fecha_carga <= :dt" if date_to else ""
    sql = f"""
      SELECT c.folio, c.fecha_carga AS fecha, COALESCE(o.nombre_operador, c.nombre_operador) AS operador,
             c.placas_tractocamion AS tracto, c.placas_gondola1 AS g1, c.placas_gondola2 AS g2,
             c.destino, c.total_m3_cargados AS m3
      FROM cargasdescargas c
      LEFT JOIN operadores o ON o.numero_operador=c.id_operador
      WHERE 1=1 {df} {dt}
      ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return [dict(r) for r in rows]

def _fetch_descargas(db: Session, date_from: str|None, date_to: str|None):
    df = "AND d.fecha_descarga >= :df" if date_from else ""
    dt = "AND d.fecha_descarga <= :dt" if date_to else ""
    sql = f"""
      SELECT d.id_descarga, c.folio, d.fecha_descarga AS fecha,
             COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
             COALESCE(d.placas_gondola1_descarga, c.placas_gondola1) AS g1,
             COALESCE(d.placas_gondola2_descarga, c.placas_gondola2) AS g2,
             COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
             d.m3_descargados_g1 AS m3_g1, d.m3_descargados_g2 AS m3_g2,
             d.m3_descargados AS m3_total,
             d.codigo_barras_ticket_descarga AS t1, d.codigo_barras_ticket_descarga_1 AS t2
      FROM descargas d
      JOIN cargasdescargas c ON c.id_carga=d.id_carga
      WHERE 1=1 {df} {dt}
      ORDER BY d.fecha_descarga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return [dict (r) for r in rows]

def _table(pdf: canvas.Canvas, data, col_widths, title: str):
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(40, 760, title)
    t = Table(data, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("FONT", (0,0), (-1,0), "Helvetica-Bold", 8),
        ("FONT", (0,1), (-1,-1), "Helvetica", 8),
        ("LINEABOVE", (0,0), (-1,0), 1, colors.black),
        ("GRID", (0,0), (-1,-1), 0.25, colors.black),
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#e5e7eb")),
        ("BACKGROUND", (0,-1), (-1,-1), colors.yellow)
    ]))
    w, h = t.wrapOn(pdf, 540, 700)
    t.drawOn(pdf, 40, 740-h)

@router.get("/cargas.pdf")
def pdf_cargas(from_: str|None = Query(None, alias="from"), to: str|None = Query(None), db: Session = Depends(get_db)):
    rows = _fetch_cargas(db, from_, to)
    data = [["FOLIO","FECHA","OPERADOR","TRACTO","G1","G2","DESTINO","M3"]]
    total = 0.0
    for r in rows:
        total += float(r.m3 or 0)
        data.append([r.folio, str(r.fecha), r.operador, r.tracto, r.g1, r.g2, r.destino, f"{float(r.m3 or 0):.2f}"])
    data.append(["","","","","","","TOTALES:", f"{total:.2f}"])
    buf = Response(media_type="application/pdf")
    pdf = canvas.Canvas(buf.body, pagesize=letter)
    _table(pdf, data, [50,60,140,70,50,50,90,40], f"REPORTE DE CARGAS ({from_ or ''}{' - '+to if to else ''})")
    pdf.showPage(); pdf.save()
    return Response(buf.body.getvalue(), media_type="application/pdf")

@router.get("/descargas.pdf")
def pdf_descargas(from_: str|None = Query(None, alias="from"), to: str|None = Query(None), db: Session = Depends(get_db)):
    rows = _fetch_descargas(db, from_, to)
    data = [["ID","FOLIO","FECHA","OPERADOR","G1","G2","M3 MINA","M3 G1","M3 G2","TOTAL","T1","T2"]]
    total = 0.0; total_g1=0.0; total_g2=0.0
    for r in rows:
        m1=float(r.m3_g1 or 0); m2=float(r.m3_g2 or 0); mt=float(r.m3_total or 0)
        total += mt; total_g1 += m1; total_g2 += m2
        data.append([r.id_descarga, r.folio, str(r.fecha), r.operador, r.g1, r.g2, f"{float(r.m3_mina or 0):.2f}", f"{m1:.2f}", f"{m2:.2f}", f"{mt:.2f}", r.t1 or "", r.t2 or ""])
    data.append(["","","","","","TOTALES:", "", f"{total_g1:.2f}", f"{total_g2:.2f}", f"{total:.2f}", "",""])
    buf = Response(media_type="application/pdf")
    pdf = canvas.Canvas(buf.body, pagesize=letter)
    _table(pdf, data, [30,45,55,110,40,40,55,45,45,45,60,60], f"REPORTE DE DESCARGAS ({from_ or ''}{' - '+to if to else ''})")
    pdf.showPage(); pdf.save()
    return Response(buf.body.getvalue(), media_type="application/pdf")
