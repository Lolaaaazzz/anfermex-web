from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from io import BytesIO

router = APIRouter(tags=["reportes"])

def _pdf(title, headers, rows):
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=letter, leftMargin=22, rightMargin=22, topMargin=24, bottomMargin=24)
    styles = getSampleStyleSheet()
    flow = [Paragraph(title, styles["Title"]), Spacer(1, 10)]
    table = Table([headers] + rows, repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,0), colors.HexColor("#12365c")),
        ("TEXTCOLOR",(0,0),(-1,0), colors.whitesmoke),
        ("ALIGN",(0,0),(-1,-1), "CENTER"),
        ("GRID",(0,0),(-1,-1), 0.25, colors.HexColor("#355a8e")),
        ("BACKGROUND",(0,1),(-1,-1), colors.HexColor("#0b1422")),
        ("TEXTCOLOR",(0,1),(-1,-1), colors.whitesmoke),
    ]))
    flow.append(table)
    doc.build(flow)
    return buf.getvalue()

@router.get("/reportes/cargas/pdf")
def rep_cargas(from_: str | None = Query(None, alias="from"), to: str | None = None, tipo: str | None = None, db: Session = Depends(get_db)):
    df = "AND c.fecha_carga >= :df" if from_ else ""
    dt = "AND c.fecha_carga <= :dt" if to else ""
    sql = text(f"""      SELECT c.fecha_carga, c.hora_carga, c.folio, c.nombre_operador, c.placas_gondola1, c.placas_gondola2, c.total_m3_cargados, c.destino
      FROM cargasdescargas c WHERE 1=1 {df} {dt}
      ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """)
    rows = db.execute(sql, {"df": from_, "dt": to}).all()
    data = [[str(r[0]), str(r[1] or ""), str(r[2] or ""), r[3], r[4], r[5], float(r[6] or 0), r[7]] for r in rows]
    pdf = _pdf("Cargas", ["Fecha","Hora","Folio","Operador","G1","G2","M3","Destino"], data)
    return Response(content=pdf, media_type="application/pdf")

@router.get("/reportes/descargas/pdf")
def rep_descargas(from_: str | None = Query(None, alias="from"), to: str | None = None, tipo: str | None = None, db: Session = Depends(get_db)):
    df = "AND d.fecha_descarga >= :df" if from_ else ""
    dt = "AND d.fecha_descarga <= :dt" if to else ""
    sql = text(f"""      SELECT d.fecha_descarga, c.folio, COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
             COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
             d.m3_descargados_g1, d.m3_descargados_g2, d.m3_descargados,
             d.codigo_barras_ticket_descarga, d.codigo_barras_ticket_descarga_1
      FROM descargas d JOIN cargasdescargas c ON c.id_carga=d.id_carga
      WHERE 1=1 {df} {dt}
      ORDER BY d.fecha_descarga, c.folio
    """)
    rows = db.execute(sql, {"df": from_, "dt": to}).all()
    data = [[str(r[0]), str(r[1] or ""), r[2], float(r[3] or 0), float(r[4] or 0), float(r[5] or 0), float(r[6] or 0), str(r[7] or ""), str(r[8] or "")] for r in rows]
    pdf = _pdf("Descargas", ["Fecha","Folio","Operador","M3 mina","M3 G1","M3 G2","Total","Ticket G1","Ticket G2"], data)
    return Response(content=pdf, media_type="application/pdf")

@router.get("/reportes/{tipo}/plantilla")
def plantilla(tipo: str, rows: int = Query(50, ge=1, le=500)):
    headers_c = ["Fecha","Hora","Folio","Operador","G1","G2","M3","Destino"]
    headers_d = ["Fecha","Folio","Operador","M3 mina","M3 G1","M3 G2","Total","Ticket G1","Ticket G2"]
    headers = headers_c if tipo=="cargas" else headers_d
    data = [["" for _ in headers] for _ in range(rows)]
    pdf = _pdf(f"Plantilla {tipo}", headers, data)
    return Response(content=pdf, media_type="application/pdf")
