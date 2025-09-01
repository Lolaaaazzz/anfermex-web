from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter()

@router.get("/cargas")
def list_cargas(date_from: str = Query(None), date_to: str = Query(None), db: Session = Depends(get_db)):
    df = "AND c.fecha_carga >= :df" if date_from else ""
    dt = "AND c.fecha_carga <= :dt" if date_to else ""
    sql = f"""
    SELECT
        c.id_carga AS id,
        c.folio,
        c.fecha_carga AS fecha,
        c.hora_carga AS hora,
        COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
        c.placas_tractocamion AS placas_tracto,
        c.placas_gondola1 AS gondola1,
        c.placas_gondola2 AS gondola2,
        c.total_m3_cargados AS m3_cargados
    FROM cargasdescargas c
    LEFT JOIN operadores o ON o.numero_operador = c.id_operador
    WHERE 1=1 {df} {dt}
    ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": [dict(r) for r in rows]}
