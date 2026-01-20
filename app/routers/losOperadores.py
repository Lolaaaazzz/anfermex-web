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
    estado: Optional[str] = None
    
class OperadorOut(OperadorBase):
    numero_operador: int
    nombre_empresa: Optional[str] = None
    estado: Optional[str] = None
    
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
                e.nombre_empresa,
                o.estado_operador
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
                    "nombre_empresa": op.nombre_empresa,
                    "estado": op.estado_operador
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
    """Crear nuevo operador (Estructura Histórica)"""
    try:
        # PASO 1: Insertar en la tabla MAESTRA (Datos fijos)
        # Usamos operadores_nuevo en lugar de la vista
        query_maestro = text("""
            INSERT INTO operadores_nuevo (
                nombre_operador, numero_telefono
            ) VALUES (
                :nombre_operador, :numero_telefono
            )
        """)
        
        result = db.execute(query_maestro, {
            "nombre_operador": operador.nombre_operador,
            "numero_telefono": operador.numero_telefono
        })
        
        # Recuperamos el ID que se acaba de generar (numero_operador)
        nuevo_id_operador = result.lastrowid

        # PASO 2: Insertar en la tabla VERSIONES (Datos cambiantes + Estado inicial)
        # Definimos fecha_inicio HOY y fecha_fin NULL (versión vigente)
        query_version = text("""
            INSERT INTO operador_versiones (
                id_operador, id_empresa, 
                placas_tractocamion, placas_gondola1, placas_gondola2, 
                capacidad_carga_m3, fecha_inicio, estado
            ) VALUES (
                :id_operador, :id_empresa, 
                :placas_tractocamion, :placas_gondola1, :placas_gondola2, 
                :capacidad_carga_m3, CURDATE(), 'ACTIVO'
            )
        """)
        
        db.execute(query_version, {
            "id_operador": nuevo_id_operador, # El enlace con la tabla maestra
            "id_empresa": operador.id_empresa,
            "placas_tractocamion": operador.placas_tractocamion,
            "placas_gondola1": operador.placas_gondola1,
            "placas_gondola2": operador.placas_gondola2,
            "capacidad_carga_m3": operador.capacidad_carga_m3
        })
        
        # Confirmamos ambas inserciones
        db.commit()
        
        return {
            "ok": True, 
            "message": "Operador creado exitosamente",
            "id_generado": nuevo_id_operador
        }
        
    except Exception as e:
        db.rollback() # Si falla algo, se deshacen ambos pasos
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
        
        # Construir query de actualización dinámicamente (sin validación de nombre)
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

        if operador.estado is not None:
            update_fields.append("estado_operador = :estado_operador")
            params["estado_operador"] = operador.estado
        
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

@router.put("/{operador_id}/nueva-version")
def nueva_version_operador(
    operador_id: int,
    data: OperadorUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        # 1. Cerrar versión activa
        db.execute(text("""
            UPDATE operadores_versiones
            SET fecha_fin = CURDATE(), activo = FALSE
            WHERE numero_operador = :id AND activo = TRUE
        """), {"id": operador_id})

        # 2. Crear nueva versión
        db.execute(text("""
            INSERT INTO operadores_versiones (
                numero_operador,
                id_empresa,
                placas_tractocamion,
                placas_gondola1,
                placas_gondola2,
                capacidad_carga_m3,
                fecha_inicio,
                activo
            ) VALUES (
                :id,
                :empresa,
                :tracto,
                :g1,
                :g2,
                :capacidad,
                CURDATE(),
                TRUE
            )
        """), {
            "id": operador_id,
            "empresa": data.id_empresa,
            "tracto": data.placas_tractocamion,
            "g1": data.placas_gondola1,
            "g2": data.placas_gondola2,
            "capacidad": data.capacidad_carga_m3
        })

        db.commit()
        return {"ok": True, "message": "Nueva versión de operador creada"}

    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))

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
                e.nombre_empresa,
                o.estado_operador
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
