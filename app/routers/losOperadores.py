from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/losOperadores", tags=["losOperadores"])

# ====== Modelos ======
class OperadorBase(BaseModel):
    nombre_operador: str
    numero_telefono: Optional[str] = None
    id_empresa: Optional[int] = None
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    capacidad_carga_m3: Optional[float] = None

class OperadorCreate(OperadorBase):
    pass

class OperadorUpdate(OperadorBase):
    nombre_operador: Optional[str] = None

class OperadorOut(OperadorBase):
    numero_operador: int
    nombre_empresa: Optional[str] = None

class OperadoresList(BaseModel):
    operadores: List[OperadorOut]
    total: int

# ====== Endpoints ======

@router.get("/", response_model=OperadoresList)
def listar_operadores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener todos los operadores con información de empresa"""
    try:
        query = text("""
            SELECT 
                o.numero_operador,
                o.nombre_operador,
                o.numero_telefono,
                o.id_empresa,
                o.placas_tractocamion,
                o.placas_gondola1,
                o.placas_gondola2,
                o.capacidad_carga_m3,
                e.nombre_empresa
            FROM operadores o
            LEFT JOIN empresas e ON o.id_empresa = e.id_empresa
            ORDER BY o.nombre_operador
        """)
        
        operadores = db.execute(query).fetchall()
        
        return {
            "operadores": [
                {
                    "numero_operador": op.numero_operador,
                    "nombre_operador": op.nombre_operador,
                    "numero_telefono": op.numero_telefono,
                    "id_empresa": op.id_empresa,
                    "placas_tractocamion": op.placas_tractocamion,
                    "placas_gondola1": op.placas_gondola1,
                    "placas_gondola2": op.placas_gondola2,
                    "capacidad_carga_m3": float(op.capacidad_carga_m3) if op.capacidad_carga_m3 else None,
                    "nombre_empresa": op.nombre_empresa
                }
                for op in operadores
            ],
            "total": len(operadores)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/empresas")
def listar_empresas(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de empresas para selects"""
    try:
        query = text("""
            SELECT id_empresa, nombre_empresa 
            FROM empresas 
            ORDER BY nombre_empresa
        """)
        
        empresas = db.execute(query).fetchall()
        
        return {
            "empresas": [
                {
                    "id_empresa": emp.id_empresa,
                    "nombre_empresa": emp.nombre_empresa
                }
                for emp in empresas
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.post("/")
def crear_operador(
    operador: OperadorCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Crear nuevo operador"""
    try:
        # Verificar si ya existe un operador con el mismo nombre
        query_check = text("SELECT numero_operador FROM operadores WHERE nombre_operador = :nombre_operador")
        existing = db.execute(query_check, {"nombre_operador": operador.nombre_operador}).fetchone()
        
        if existing:
            raise HTTPException(status_code=400, detail="Ya existe un operador con este nombre")
        
        # Insertar nuevo operador
        query_insert = text("""
            INSERT INTO operadores (
                nombre_operador, numero_telefono, id_empresa,
                placas_tractocamion, placas_gondola1, placas_gondola2,
                capacidad_carga_m3
            ) VALUES (
                :nombre_operador, :numero_telefono, :id_empresa,
                :placas_tractocamion, :placas_gondola1, :placas_gondola2,
                :capacidad_carga_m3
            )
        """)
        
        db.execute(query_insert, {
            "nombre_operador": operador.nombre_operador,
            "numero_telefono": operador.numero_telefono,
            "id_empresa": operador.id_empresa,
            "placas_tractocamion": operador.placas_tractocamion,
            "placas_gondola1": operador.placas_gondola1,
            "placas_gondola2": operador.placas_gondola2,
            "capacidad_carga_m3": operador.capacidad_carga_m3
        })
        
        db.commit()
        
        return {"ok": True, "message": "Operador creado exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.put("/{operador_id}")
def actualizar_operador(
    operador_id: int,
    operador: OperadorUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar un operador"""
    try:
        # Verificar si el operador existe
        query_check = text("SELECT numero_operador FROM operadores WHERE numero_operador = :operador_id")
        existing = db.execute(query_check, {"operador_id": operador_id}).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Operador no encontrado")
        
        # Verificar si el nuevo nombre ya existe (excluyendo el actual)
        if operador.nombre_operador:
            query_check_nombre = text("""
                SELECT numero_operador FROM operadores 
                WHERE nombre_operador = :nombre_operador AND numero_operador != :operador_id
            """)
            nombre_existente = db.execute(query_check_nombre, {
                "nombre_operador": operador.nombre_operador,
                "operador_id": operador_id
            }).fetchone()
            
            if nombre_existente:
                raise HTTPException(status_code=400, detail="Ya existe otro operador con este nombre")
        
        # Construir query de actualización dinámicamente
        update_fields = []
        params = {"operador_id": operador_id}
        
        if operador.nombre_operador is not None:
            update_fields.append("nombre_operador = :nombre_operador")
            params["nombre_operador"] = operador.nombre_operador
            
        if operador.numero_telefono is not None:
            update_fields.append("numero_telefono = :numero_telefono")
            params["numero_telefono"] = operador.numero_telefono
            
        if operador.id_empresa is not None:
            update_fields.append("id_empresa = :id_empresa")
            params["id_empresa"] = operador.id_empresa
            
        if operador.placas_tractocamion is not None:
            update_fields.append("placas_tractocamion = :placas_tractocamion")
            params["placas_tractocamion"] = operador.placas_tractocamion
            
        if operador.placas_gondola1 is not None:
            update_fields.append("placas_gondola1 = :placas_gondola1")
            params["placas_gondola1"] = operador.placas_gondola1
            
        if operador.placas_gondola2 is not None:
            update_fields.append("placas_gondola2 = :placas_gondola2")
            params["placas_gondola2"] = operador.placas_gondola2
            
        if operador.capacidad_carga_m3 is not None:
            update_fields.append("capacidad_carga_m3 = :capacidad_carga_m3")
            params["capacidad_carga_m3"] = operador.capacidad_carga_m3

        if not update_fields:
            raise HTTPException(status_code=400, detail="No se proporcionaron datos para actualizar")

        query_update = text(f"""
            UPDATE operadores 
            SET {', '.join(update_fields)}
            WHERE numero_operador = :operador_id
        """)
        
        result = db.execute(query_update, params)
        db.commit()
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Operador no encontrado")
        
        return {"ok": True, "message": "Operador actualizado exitosamente"}
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.delete("/{operador_id}")
def eliminar_operador(
    operador_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Eliminar un operador"""
    try:
        # Verificar si el operador existe
        query_check = text("SELECT numero_operador FROM operadores WHERE numero_operador = :operador_id")
        existing = db.execute(query_check, {"operador_id": operador_id}).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Operador no encontrado")
        
        # Verificar si el operador tiene cargas o descargas relacionadas
        query_check_cargas = text("SELECT id_carga FROM cargasdescargas WHERE id_operador = :operador_id LIMIT 1")
        tiene_cargas = db.execute(query_check_cargas, {"operador_id": operador_id}).fetchone()
        
        if tiene_cargas:
            raise HTTPException(status_code=400, detail="No se puede eliminar el operador porque tiene cargas relacionadas")
        
        # Eliminar operador
        query_delete = text("DELETE FROM operadores WHERE numero_operador = :operador_id")
        result = db.execute(query_delete, {"operador_id": operador_id})
        db.commit()
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Operador no encontrado")
        
        return {"ok": True, "message": "Operador eliminado exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/{operador_id}")
def obtener_operador(
    operador_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener un operador específico"""
    try:
        query = text("""
            SELECT 
                o.numero_operador,
                o.nombre_operador,
                o.numero_telefono,
                o.id_empresa,
                o.placas_tractocamion,
                o.placas_gondola1,
                o.placas_gondola2,
                o.capacidad_carga_m3,
                e.nombre_empresa
            FROM operadores o
            LEFT JOIN empresas e ON o.id_empresa = e.id_empresa
            WHERE o.numero_operador = :operador_id
        """)
        
        operador = db.execute(query, {"operador_id": operador_id}).fetchone()
        
        if not operador:
            raise HTTPException(status_code=404, detail="Operador no encontrado")
        
        return {
            "numero_operador": operador.numero_operador,
            "nombre_operador": operador.nombre_operador,
            "numero_telefono": operador.numero_telefono,
            "id_empresa": operador.id_empresa,
            "placas_tractocamion": operador.placas_tractocamion,
            "placas_gondola1": operador.placas_gondola1,
            "placas_gondola2": operador.placas_gondola2,
            "capacidad_carga_m3": float(operador.capacidad_carga_m3) if operador.capacidad_carga_m3 else None,
            "nombre_empresa": operador.nombre_empresa
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
