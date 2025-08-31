
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter()

@router.get("/reportes/descargas")
def reporte_descargas(date_from: str = Query(None), date_to: str = Query(None), db: Session = Depends(get_db)):
    df = "AND d.fecha_descarga >= :df" if date_from else ""
    dt = "AND d.fecha_descarga <= :dt" if date_to else ""
    sql = f"""
        SELECT c.folio, d.fecha_descarga AS fecha, d.destino,
               COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
               COALESCE(d.placas_gondola1_descarga, c.placas_gondola1) AS placa_g1,
               COALESCE(d.placas_gondola2_descarga, c.placas_gondola2) AS placa_g2,
               COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
               d.m3_descargados_g1 AS m3_g1, d.m3_descargados_g2 AS m3_g2, d.m3_descargados AS total_m3,
               (d.m3_descargados - COALESCE(d.m3_cargados, c.total_m3_cargados)) AS dif,
               d.codigo_barras_ticket_descarga AS ticket_g1, d.codigo_barras_ticket_descarga_1 AS ticket_g2
        FROM descargas d
        JOIN cargasdescargas c ON c.id_carga = d.id_carga
        WHERE 1=1 {df} {dt}
        ORDER BY d.fecha_descarga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": rows}
