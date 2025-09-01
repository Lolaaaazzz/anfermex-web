from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(tags=["empresas"])

@router.get("/empresas")
def list_empresas(db: Session = Depends(get_db)):
    sql = text("SELECT id_empresa AS id, nombre_empresa AS nombre, plazo_credito_dias AS plazo, numero_cuenta_bancaria AS cuenta, banco FROM empresas ORDER BY nombre_empresa")
    rows = db.execute(sql).mappings().all()
    return {"items": rows}

@router.get("/empresas/{id}")
def get_empresa(id: int, db: Session = Depends(get_db)):
    row = db.execute(text("SELECT id_empresa AS id, nombre_empresa AS nombre, plazo_credito_dias AS plazo, numero_cuenta_bancaria AS cuenta, banco FROM empresas WHERE id_empresa=:id"), {"id": id}).mappings().first()
    if not row: raise HTTPException(status_code=404, detail="Empresa no encontrada")
    return row

@router.post("/empresas")
def create_empresa(payload: dict, db: Session = Depends(get_db)):
    sql = text("""      INSERT INTO empresas (nombre_empresa, plazo_credito_dias, numero_cuenta_bancaria, banco)
      VALUES (:nombre, :plazo, :cuenta, :banco)
    """\)
    db.execute(sql, {"nombre": payload.get("nombre"), "plazo": payload.get("plazo"), "cuenta": payload.get("cuenta"), "banco": payload.get("banco")}); db.commit()
    return {"ok": True}

@router.put("/empresas/{id}")
def update_empresa(id: int, payload: dict, db: Session = Depends(get_db)):
    sql = text("""      UPDATE empresas SET nombre_empresa=:nombre, plazo_credito_dias=:plazo, numero_cuenta_bancaria=:cuenta, banco=:banco
      WHERE id_empresa=:id
    """\)
    db.execute(sql, {"id": id, "nombre": payload.get("nombre"), "plazo": payload.get("plazo"), "cuenta": payload.get("cuenta"), "banco": payload.get("banco")}); db.commit()
    return {"ok": True}

@router.delete("/empresas/{id}")
def delete_empresa(id: int, db: Session = Depends(get_db)):
    db.execute(text("DELETE FROM empresas WHERE id_empresa=:id"), {"id": id}); db.commit()
    return {"ok": True}
