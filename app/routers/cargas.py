# app/routers/cargas.py
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api", tags=["cargas"])

@router.get("/cargas")
def list_cargas(
    date_from: str | None = Query(None),
    date_to: str | None = Query(None),
    db: Session = Depends(get_db),
):
    df = "AND c.fecha_carga >= :df" if date_from else ""
    dt = "AND c.fecha_carga <= :dt" if date_to else ""
    sql = f"""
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
       WHERE 1=1 {df} {dt}
       ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": [dict(r) for r in rows]}

@router.get("/cargas/{id_carga}")
def get_carga(id_carga: int, db: Session = Depends(get_db)):
    row = db.execute(
        text(
            """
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
            WHERE c.id_carga = :id
            """
        ),
        {"id": id_carga},
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return dict(row)

@router.delete("/cargas/{id_carga}")
def delete_carga(id_carga: int, db: Session = Depends(get_db)):
    res = db.execute(text("DELETE FROM cargasdescargas WHERE id_carga = :id"), {"id": id_carga})
    db.commit()
    if res.rowcount == 0:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return {"ok": True}
