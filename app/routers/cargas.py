from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session
from ..db import get_db

router = APIRouter(prefix="/api", tags=["cargas"])

# LISTAR CARGAS (hora formateada HH:MM)
@router.get("/cargas")
def list_cargas(
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: Session = Depends(get_db),
):
    df = "AND c.fecha_carga >= :df" if date_from else ""
    dt = "AND c.fecha_carga <= :dt" if date_to else ""
    sql = f"""
        SELECT
            c.id_carga               AS id,
            c.folio                  AS folio,
            c.fecha_carga            AS fecha,
            DATE_FORMAT(c.hora_carga, '%H:%i') AS hora,
            c.id_operador            AS id_operador,
            c.nombre_operador        AS operador,
            c.id_empresa             AS id_empresa,
            c.placas_tractocamion    AS placas_tracto,
            c.placas_gondola1        AS gondola1,
            c.placas_gondola2        AS gondola2,
            c.destino                AS destino,
            c.total_m3_cargados      AS m3_cargados
        FROM cargasdescargas c
        WHERE 1=1 {df} {dt}
        ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """
    rows = db.execute(
        text(sql), {"df": date_from, "dt": date_to}
    ).mappings().all()
    return {"items": rows}

# OBTENER UNA CARGA POR ID (para auto-relleno de Descargas)
@router.get("/cargas/{id_carga}")
def get_carga(id_carga: int, db: Session = Depends(get_db)):
    sql = """
        SELECT
            c.id_carga, c.folio, c.fecha_carga,
            DATE_FORMAT(c.hora_carga, '%H:%i') AS hora_carga,
            c.id_operador, c.nombre_operador,
            c.id_empresa,
            c.placas_tractocamion, c.placas_gondola1, c.placas_gondola2,
            c.destino, c.total_m3_cargados
        FROM cargasdescargas c
        WHERE c.id_carga = :id
        LIMIT 1
    """
    row = db.execute(text(sql), {"id": id_carga}).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return row

