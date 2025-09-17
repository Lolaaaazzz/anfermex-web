# app/routers/empresas.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional
from ..db import get_db

router = APIRouter(prefix="/api", tags=["empresas"])

# --------- Modelos Pydantic ---------
class EmpresaIn(BaseModel):
    nombre: str
    plazo: Optional[int] = None
    cuenta: Optional[str] = None
    banco: Optional[str] = None

class EmpresaUpdate(BaseModel):
    nombre: Optional[str] = None
    plazo: Optional[int] = None
    cuenta: Optional[str] = None
    banco: Optional[str] = None

# --------- Listar ---------
@router.get("/empresas")
def list_empresas(db: Session = Depends(get_db)):
    sql = """
      SELECT
        id_empresa AS id,
        nombre_empresa AS nombre,
        plazo,
        cuenta,
        banco
      FROM empresas
      ORDER BY nombre_empresa
    """
    rows = db.execute(text(sql)).mappings().all()
    return {"items": [dict(r) for r in rows]}

# --------- Obtener por ID ---------
@router.get("/empresas/{emp_id}")
def get_empresa(emp_id: int, db: Session = Depends(get_db)):
    row = db.execute(
        text("""
            SELECT
              id_empresa AS id,
              nombre_empresa AS nombre,
              plazo,
              cuenta,
              banco
            FROM empresas
            WHERE id_empresa = :id
        """),
        {"id": emp_id},
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")
    return dict(row)

# --------- Crear ---------
@router.post("/empresas")
def crear_empresa(payload: EmpresaIn, db: Session = Depends(get_db)):
    sql = text("""
        INSERT INTO empresas (nombre_empresa, plazo, cuenta, banco)
        VALUES (:nombre, :plazo, :cuenta, :banco)
    """)
    params = {
        "nombre": payload.nombre.strip(),
        "plazo": payload.plazo,
        "cuenta": (payload.cuenta or "").strip() or None,
        "banco": (payload.banco or "").strip() or None,
    }
    try:
        db.execute(sql, params)
        new_id = db.execute(text("SELECT LAST_INSERT_ID()")).scalar()
        db.commit()
        return {"ok": True, "id": int(new_id)}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

# --------- Actualizar ---------
@router.put("/empresas/{emp_id}")
def update_empresa(emp_id: int, payload: EmpresaUpdate, db: Session = Depends(get_db)):
    data = payload.model_dump(exclude_unset=True)
    if not data:
        return {"ok": True, "id": emp_id}

    sets = []
    params = {"id": emp_id}
    mapping = {
        "nombre": "nombre_empresa",
        "plazo": "plazo",
        "cuenta": "cuenta",
        "banco": "banco",
    }
    for k, v in data.items():
        col = mapping.get(k)
        if col:
            sets.append(f"{col} = :{k}")
            params[k] = v.strip() if isinstance(v, str) else v

    sql = text(f"UPDATE empresas SET {', '.join(sets)} WHERE id_empresa = :id")
    try:
        res = db.execute(sql, params)
        db.commit()
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Empresa no encontrada")
        return {"ok": True, "id": emp_id}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

# --------- Eliminar ---------
@router.delete("/empresas/{emp_id}")
def delete_empresa(emp_id: int, db: Session = Depends(get_db)):
    try:
        res = db.execute(text("DELETE FROM empresas WHERE id_empresa = :id"), {"id": emp_id})
        db.commit()
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Empresa no encontrada")
        return {"ok": True}
    except Exception as e:
        db.rollback()
        msg = str(e).lower()
        if "foreign key" in msg:
            raise HTTPException(status_code=409, detail="No se puede eliminar: la empresa está en uso")
        raise HTTPException(status_code=500, detail=f"DB error: {e}")
