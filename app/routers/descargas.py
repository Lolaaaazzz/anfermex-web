from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(tags=["descargas"])

SELECT_D = """SELECT d.id_descarga AS id, d.id_carga, c.folio, d.fecha_descarga AS fecha, d.hora_descarga AS hora,
       COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
       COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
       d.m3_descargados_g1 AS m3_desc_g1, d.m3_descargados_g2 AS m3_desc_g2, d.m3_descargados AS m3_total_desc,
       d.codigo_barras_ticket_descarga AS ticket_g1, d.codigo_barras_ticket_descarga_1 AS ticket_g2,
       d.destino
FROM descargas d
JOIN cargasdescargas c ON c.id_carga = d.id_carga
"""

@router.get("/descargas")
def list_descargas(date_from: str | None = Query(None), date_to: str | None = Query(None), db: Session = Depends(get_db)):
    df = "AND d.fecha_descarga >= :df" if date_from else ""
    dt = "AND d.fecha_descarga <= :dt" if date_to else ""
    sql = text(SELECT_D + f" WHERE 1=1 {df} {dt} ORDER BY d.fecha_descarga, c.folio")
    rows = db.execute(sql, {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": rows}

@router.get("/descargas/{id}")
def get_descarga(id: int, db: Session = Depends(get_db)):
    row = db.execute(text(SELECT_D + " WHERE d.id_descarga=:id"), {"id": id}).mappings().first()
    if not row: raise HTTPException(status_code=404, detail="Descarga no encontrada")
    return row

@router.post("/descargas")
def create_descarga(payload: dict, db: Session = Depends(get_db)):
    sql = text("""      INSERT INTO descargas (id_carga, fecha_descarga, hora_descarga, destino, m3_cargados, m3_descargados,
        m3_descargados_g1, m3_descargados_g2, codigo_barras_ticket_descarga, codigo_barras_ticket_descarga_1)
      VALUES (:idc, :fecha, :hora, :destino, :m3_mina, (:g1 + :g2), :g1, :g2, :t1, :t2)
    """\)
    db.execute(sql, {
        "idc": payload.get("id_carga"), "fecha": payload.get("fecha"), "hora": payload.get("hora"),
        "destino": payload.get("destino"), "m3_mina": payload.get("m3_mina"),
        "g1": payload.get("m3_desc_g1") or 0, "g2": payload.get("m3_desc_g2") or 0,
        "t1": payload.get("ticket_g1"), "t2": payload.get("ticket_g2")
    }); db.commit()
    new_id = db.execute(text("SELECT LAST_INSERT_ID() AS id")).mappings().first()["id"]
    return {"id": new_id}

@router.put("/descargas/{id}")
def update_descarga(id: int, payload: dict, db: Session = Depends(get_db)):
    sql = text("""      UPDATE descargas SET id_carga=:idc, fecha_descarga=:fecha, hora_descarga=:hora, destino=:destino,
        m3_cargados=:m3_mina, m3_descargados=(COALESCE(:g1,0)+COALESCE(:g2,0)),
        m3_descargados_g1=:g1, m3_descargados_g2=:g2,
        codigo_barras_ticket_descarga=:t1, codigo_barras_ticket_descarga_1=:t2
      WHERE id_descarga=:id
    """\)
    db.execute(sql, {
        "id": id, "idc": payload.get("id_carga"), "fecha": payload.get("fecha"), "hora": payload.get("hora"),
        "destino": payload.get("destino"), "m3_mina": payload.get("m3_mina"),
        "g1": payload.get("m3_desc_g1"), "g2": payload.get("m3_desc_g2"),
        "t1": payload.get("ticket_g1"), "t2": payload.get("ticket_g2")
    }); db.commit()
    return {"ok": True}

@router.delete("/descargas/{id}")
def delete_descarga(id: int, db: Session = Depends(get_db)):
    db.execute(text("DELETE FROM descargas WHERE id_descarga=:id"), {"id": id}); db.commit()
    return {"ok": True}
