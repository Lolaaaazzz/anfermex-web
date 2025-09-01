from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api/cargas", tags=["cargas"])

@router.get("")
def list_cargas(date_from: str = Query(None), date_to: str = Query(None), db: Session = Depends(get_db)):
    df = "AND c.fecha_carga >= :df" if date_from else ""
    dt = "AND c.fecha_carga <= :dt" if date_to else ""
    sql = f"""
      SELECT
        c.id_carga AS id,
        c.folio,
        c.fecha_carga AS fecha,
        DATE_FORMAT(c.hora_carga, '%H:%i') AS hora,
        COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
        c.total_m3_cargados AS m3_cargados,
        c.id_operador,
        o.numero_telefono AS tel_operador,
        c.placas_tractocamion AS placas_tracto,
        c.placas_gondola1 AS gondola1,
        c.placas_gondola2 AS gondola2,
        c.destino
      FROM cargasdescargas c
      LEFT JOIN operadores o ON o.numero_operador=c.id_operador
      WHERE 1=1 {df} {dt}
      ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": rows}

@router.get("/{id}")
def get_carga(id: int, db: Session = Depends(get_db)):
    sql = """
      SELECT
        c.id_carga AS id,
        c.folio,
        c.fecha_carga AS fecha,
        DATE_FORMAT(c.hora_carga, '%H:%i') AS hora,
        COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
        c.total_m3_cargados AS m3_cargados,
        c.id_operador,
        o.numero_telefono AS tel_operador,
        c.placas_tractocamion AS placas_tracto,
        c.placas_gondola1 AS gondola1,
        c.placas_gondola2 AS gondola2,
        c.destino
      FROM cargasdescargas c
      LEFT JOIN operadores o ON o.numero_operador=c.id_operador
      WHERE c.id_carga=:id
      LIMIT 1
    """
    row = db.execute(text(sql), {"id": id}).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return {"item": row}
