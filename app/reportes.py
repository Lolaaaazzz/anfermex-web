
from fastapi import APIRouter, Depends, Response, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter()

@router.get("/reportes/cargas.pdf")
def reporte_cargas(from_: str | None = Query(default=None, alias="from_"),
                   to_: str | None = Query(default=None, alias="to_"),
                   db: Session = Depends(get_db)):
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.pdfgen import canvas
    except Exception:
        return Response(content=b"Report engine not installed", status_code=501)

    sql = f"""
        SELECT id, folio, fecha, operador, destino, m3_cargados
        FROM cargas
        WHERE 1=1 { "AND fecha >= :df" if from_ else "" } { "AND fecha <= :dt" if to_ else "" }
        ORDER BY fecha, folio
    """
    params = {"df": from_, "dt": to_}
    rows = []
    try:
        rows = db.execute(text(sql), params).mappings().all()
    except Exception:
        rows = db.execute(text("SELECT c.id_carga AS id, c.folio AS folio, c.fecha_carga AS fecha, COALESCE(c.nombre_operador,'') AS operador, c.destino, c.total_m3_cargados AS m3_cargados FROM cargasdescargas c ORDER BY c.fecha_carga, c.folio")).mappings().all()

    import io
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=letter)
    w, h = letter
    y = h - 50
    c.setFont("Helvetica-Bold", 12)
    c.drawString(40, y, "REPORTE DE CARGAS")
    y -= 20
    c.setFont("Helvetica", 9)
    for r in rows[:60]:
        line = f"{r['fecha']}  FOL:{r['folio']}  OP:{r.get('operador','')}  DEST:{r['destino']}  M3:{r['m3_cargados']}"
        c.drawString(40, y, line[:120])
        y -= 12
        if y < 60:
            c.showPage()
            y = h - 50
            c.setFont("Helvetica", 9)
    c.showPage()
    c.save()
    pdf = buf.getvalue()
    buf.close()
    return Response(content=pdf, media_type="application/pdf")

@router.get("/reportes/descargas.pdf")
def reporte_descargas(from_: str | None = Query(default=None, alias="from_"),
                      to_: str | None = Query(default=None, alias="to_"),
                      db: Session = Depends(get_db)):
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.pdfgen import canvas
    except Exception:
        return Response(content=b"Report engine not installed", status_code=501)

    sql = f"""
        SELECT id, folio, fecha, operador, destino, m3_mina, m3_desc_g1, m3_desc_g2
        FROM descargas
        WHERE 1=1 { "AND fecha >= :df" if from_ else "" } { "AND fecha <= :dt" if to_ else "" }
        ORDER BY fecha, folio
    """
    params = {"df": from_, "dt": to_}
    rows = []
    try:
        rows = db.execute(text(sql), params).mappings().all()
    except Exception:
        rows = db.execute(text("""
            SELECT d.id_descarga AS id, c.folio, d.fecha_descarga AS fecha,
                   COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
                   d.destino, COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
                   d.m3_descargados_g1 AS m3_desc_g1, d.m3_descargados_g2 AS m3_desc_g2
            FROM descargas d
            JOIN cargasdescargas c ON c.id_carga = d.id_carga
            ORDER BY d.fecha_descarga, c.folio
        """)).mappings().all()

    import io
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=letter)
    w, h = letter
    y = h - 50
    c.setFont("Helvetica-Bold", 12)
    c.drawString(40, y, "REPORTE DE DESCARGAS")
    y -= 20
    c.setFont("Helvetica", 9)
    for r in rows[:60]:
        total = (r.get('m3_desc_g1') or 0) + (r.get('m3_desc_g2') or 0)
        dif = total - (r.get('m3_mina') or 0)
        line = f"{r['fecha']} FOL:{r['folio']} OP:{r.get('operador','')} M3M:{r.get('m3_mina',0)}  G1:{r.get('m3_desc_g1',0)}  G2:{r.get('m3_desc_g2',0)}  TOT:{total}  DIF:{dif}"
        c.drawString(40, y, line[:130])
        y -= 12
        if y < 60:
            c.showPage()
            y = h - 50
            c.setFont("Helvetica", 9)
    c.showPage()
    c.save()
    pdf = buf.getvalue()
    buf.close()
    return Response(content=pdf, media_type="application/pdf")
