from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional, Dict
from sqlalchemy import text
from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/lasEmpresas", tags=["lasEmpresas"])


# ======== MODELOS ========
class EmpresaBase(BaseModel):
    nombre_empresa: str
    plazo_credito_dias: Optional[int] = 0
    numero_cuenta_bancaria: Optional[str] = None
    banco: Optional[str] = None
    titular_empresa: Optional[str] = None
    numero_telefono: Optional[str] = None

class Empresa(EmpresaBase):
    id_empresa: int


# ======== ENDPOINTS ========

@router.get("/", response_model=List[Dict])
def listar_empresas(db=Depends(get_db), user: dict = Depends(get_current_user)):
    """Listar todas las empresas ordenadas alfabéticamente"""
    try:
        query = text("""
            SELECT id_empresa, nombre_empresa, plazo_credito_dias,
                   numero_cuenta_bancaria, banco, titular_empresa, numero_telefono
            FROM empresas
            ORDER BY nombre_empresa ASC
        """)
        rows = db.execute(query).fetchall()
        result = []
        for r in rows:
            result.append({
                "id_empresa": r.id_empresa,
                "nombre_empresa": r.nombre_empresa,
                "plazo_credito_dias": r.plazo_credito_dias,
                "numero_cuenta_bancaria": r.numero_cuenta_bancaria,
                "titular_empresa": r.titular_empresa,
                "numero_telefono": r.numero_telefono,
                "banco": r.banco
            })
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{id_empresa}", response_model=Dict)
def obtener_empresa(id_empresa: int, db=Depends(get_db), user: dict = Depends(get_current_user)):
    query = text("""
        SELECT id_empresa, nombre_empresa, plazo_credito_dias,
               numero_cuenta_bancaria, banco, titular_empresa, numero_telefono
        FROM empresas
        WHERE id_empresa = :id_empresa
    """)
    row = db.execute(query, {"id_empresa": id_empresa}).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")
    return dict(row)


@router.post("/")
def crear_empresa(payload: EmpresaBase, db=Depends(get_db), user: dict = Depends(get_current_user)):
    try:
        query = text("""
            INSERT INTO empresas (nombre_empresa, plazo_credito_dias, numero_cuenta_bancaria, banco, titular_empresa, numero_telefono)
            VALUES (:nombre_empresa, :plazo_credito_dias, :numero_cuenta_bancaria, :banco, :titular_empresa, :numero_telefono)
        """)
        db.execute(query, payload.model_dump())
        db.commit()
        return {"ok": True, "message": "Empresa creada correctamente"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{id_empresa}")
def actualizar_empresa(id_empresa: int, payload: EmpresaBase, db=Depends(get_db), user: dict = Depends(get_current_user)):
    try:
        query = text("""
            UPDATE empresas
            SET nombre_empresa = :nombre_empresa,
                plazo_credito_dias = :plazo_credito_dias,
                numero_cuenta_bancaria = :numero_cuenta_bancaria,
                banco = :banco,
                titular_empresa = :titular_empresa,
                numero_telefono = :numero_telefono
            WHERE id_empresa = :id_empresa
        """)
        params = payload.model_dump()
        params["id_empresa"] = id_empresa
        db.execute(query, params)
        db.commit()
        return {"ok": True, "message": "Empresa actualizada"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{id_empresa}")
def eliminar_empresa(id_empresa: int, db=Depends(get_db), user: dict = Depends(get_current_user)):
    try:
        ref = db.execute(text("SELECT 1 FROM operadores WHERE id_empresa = :id LIMIT 1"), {"id": id_empresa}).fetchone()
        if ref:
            raise HTTPException(status_code=400, detail="No se puede eliminar: hay operadores vinculados a esta empresa")

        db.execute(text("DELETE FROM empresas WHERE id_empresa = :id"), {"id": id_empresa})
        db.commit()
        return {"ok": True, "message": "Empresa eliminada"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
