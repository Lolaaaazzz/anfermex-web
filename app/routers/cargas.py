from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(tags=["cargas"])

SELECT_C = """SELECT c.id_carga AS id, c.folio, c.fecha_carga AS fecha, c.hora_carga AS hora,
       c.id_operador, c.nombre_operador AS operador,
       c.placas_tractocamion AS placas_tracto,
       c.placas_gondola1 AS gondola1, c.placas_gondola2 AS gondola2,
       c.total_m3_cargados AS m3_cargados, c.destino
FROM cargasdescargas c
"""

@router.get("/cargas")
def list_cargas(date_from: str | None = Query(None), date_to: str | None = Query(None), db: Session = Depends(get_db)):
    df = "AND c.fecha_carga >= :df" if date_from else ""
    dt = "AND c.fecha_carga <= :dt" if date_to else ""
    sql = text(SELECT_C + f" WHERE 1=1 {df} {dt} ORDER BY c.fecha_carga, c.hora_carga, c.folio")
    rows = db.execute(sql, {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": rows}

@router.get("/cargas/{id}")
def get_carga(id: int, db: Session = Depends(get_db)):
    row = db.execute(text(SELECT_C + " WHERE c.id_carga=:id"), {"id": id}).mappings().first()
    if not row: raise HTTPException(status_code=404, detail="Carga no encontrada")
    return row

@router.post("/cargas")
def create_carga(payload: dict, db: Session = Depends(get_db)):
    op = None
    if payload.get("id_operador"):
        op = db.execute(text("SELECT * FROM operadores WHERE numero_operador=:id"), {"id": payload["id_operador"]}).mappings().first()
    sql = text("""        INSERT INTO cargasdescargas (folio, fecha_carga, hora_carga, id_operador, nombre_operador,
          placas_tractocamion, placas_gondola1, placas_gondola2, id_empresa, destino, total_m3_cargados)
        VALUES (:folio, :fecha, :hora, :id_op, :nom_op, :tracto, :g1, :g2, COALESCE(:id_emp, 1), :destino, :m3)
    """)
    params = {
        "folio": payload.get("folio"), "fecha": payload.get("fecha"), "hora": payload.get("hora"),
        "id_op": payload.get("id_operador"),
        "nom_op": payload.get("operador") or (op["nombre_operador"] if op else None),
        "tracto": payload.get("placas_tracto") or (op["placas_tractocamion"] if op else None),
        "g1": payload.get("gondola1") or (op["placas_gondola1"] if op else None),
        "g2": payload.get("gondola2") or (op["placas_gondola2"] if op else None),
        "id_emp": (op["id_empresa"] if op else None),
        "destino": payload.get("destino"),
        "m3": payload.get("m3_cargados")
    }
    db.execute(sql, params); db.commit()
    new_id = db.execute(text("SELECT LAST_INSERT_ID() AS id")).mappings().first()["id"]
    return {"id": new_id}

@router.put("/cargas/{id}")
def update_carga(id: int, payload: dict, db: Session = Depends(get_db)):
    sql = text("""      UPDATE cargasdescargas SET folio=:folio, fecha_carga=:fecha, hora_carga=:hora, id_operador=:id_op,
        nombre_operador=COALESCE(:nom_op, nombre_operador), placas_tractocamion=COALESCE(:tracto, placas_tractocamion),
        placas_gondola1=COALESCE(:g1, placas_gondola1), placas_gondola2=COALESCE(:g2, placas_gondola2),
        destino=:destino, total_m3_cargados=:m3
      WHERE id_carga=:id
    """)
    db.execute(sql, {
        "id": id, "folio": payload.get("folio"), "fecha": payload.get("fecha"), "hora": payload.get("hora"),
        "id_op": payload.get("id_operador"), "nom_op": payload.get("operador"), "tracto": payload.get("placas_tracto"),
        "g1": payload.get("gondola1"), "g2": payload.get("gondola2"), "destino": payload.get("destino"),
        "m3": payload.get("m3_cargados")
    }); db.commit()
    return {"ok": True}

@router.delete("/cargas/{id}")
def delete_carga(id: int, db: Session = Depends(get_db)):
    db.execute(text("DELETE FROM cargasdescargas WHERE id_carga=:id"), {"id": id}); db.commit()
    return {"ok": True}
