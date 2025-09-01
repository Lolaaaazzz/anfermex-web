# app/routers/descargas.py
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api", tags=["descargas"])

@router.get("/descargas")
def list_descargas(
    date_from: str | None = Query(None),
    date_to: str | None = Query(None),
    db: Session = Depends(get_db),
):
    df = "AND d.fecha_descarga >= :df" if date_from else ""
    dt = "AND d.fecha_descarga <= :dt" if date_to else ""

    sql = f"""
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
        WHERE 1=1 {df} {dt}
        ORDER BY d.fecha_descarga, c.folio
    """

    params = {"df": date_from, "dt": date_to}
    rows = db.execute(text(sql), params).mappings().all()
    return {"items": [dict(r) for r in rows]}

@router.delete("/descargas/{id_descarga}")
def delete_descarga(id_descarga: int, db: Session = Depends(get_db)):
    res = db.execute(text("DELETE FROM descargas WHERE id_descarga = :id"), {"id": id_descarga})
    db.commit()
    if res.rowcount == 0:
        raise HTTPException(status_code=404, detail="Descarga no encontrada")
    return {"ok": True}
