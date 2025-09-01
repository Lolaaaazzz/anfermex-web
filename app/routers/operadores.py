from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(tags=["operadores"])

@router.get("/operadores")
def list_operadores(db: Session = Depends(get_db)):
    sql = text("""      SELECT o.numero_operador AS id, o.nombre_operador AS nombre, o.numero_telefono AS telefono,
             e.nombre_empresa AS empresa, o.id_empresa, o.placas_tractocamion, o.placas_gondola1, o.placas_gondola2
      FROM operadores o LEFT JOIN empresas e ON e.id_empresa = o.id_empresa
      ORDER BY o.nombre_operador
    """)
    rows = db.execute(sql).mappings().all()
    return {"items": rows}

@router.get("/operadores/{id}")
def get_operador(id: int, db: Session = Depends(get_db)):
    row = db.execute(text("SELECT * FROM operadores WHERE numero_operador=:id"), {"id": id}).mappings().first()
    if not row: raise HTTPException(status_code=404, detail="Operador no encontrado")
    return row

@router.post("/operadores")
def create_operador(payload: dict, db: Session = Depends(get_db)):
    sql = text("""      INSERT INTO operadores (numero_operador, nombre_operador, numero_telefono, id_empresa,
        placas_tractocamion, placas_gondola1, placas_gondola2)
      VALUES (:id, :nombre, :tel, :id_empresa, :tracto, :g1, :g2)
    """)
    db.execute(sql, {
        "id": payload.get("id"), "nombre": payload.get("nombre"), "tel": payload.get("telefono"),
        "id_empresa": payload.get("id_empresa"), "tracto": payload.get("placas_tractocamion"),
        "g1": payload.get("placas_gondola1"), "g2": payload.get("placas_gondola2")
    }); db.commit()
    return {"ok": True}

@router.put("/operadores/{id}")
def update_operador(id: int, payload: dict, db: Session = Depends(get_db)):
    sql = text("""      UPDATE operadores SET nombre_operador=:nombre, numero_telefono=:tel, id_empresa=:id_empresa,
        placas_tractocamion=:tracto, placas_gondola1=:g1, placas_gondola2=:g2
      WHERE numero_operador=:id
    """\)
    db.execute(sql, {
        "id": id, "nombre": payload.get("nombre"), "tel": payload.get("telefono"),
        "id_empresa": payload.get("id_empresa"), "tracto": payload.get("placas_tractocamion"),
        "g1": payload.get("placas_gondola1"), "g2": payload.get("placas_gondola2")
    }); db.commit()
    return {"ok": True}

@router.delete("/operadores/{id}")
def delete_operador(id: int, db: Session = Depends(get_db)):
    db.execute(text("DELETE FROM operadores WHERE numero_operador=:id"), {"id": id}); db.commit()
    return {"ok": True}
