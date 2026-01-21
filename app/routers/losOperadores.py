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
def actualizar_operador( # Mantenemos el nombre original
    operador_id: int,
    operador: OperadorUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        query_actual = text("""
            SELECT id_empresa, placas_tractocamion, placas_gondola1, 
                   placas_gondola2, capacidad_carga_m3, estado
            FROM operador_versiones 
            WHERE id_operador = :id AND fecha_fin IS NULL 
            LIMIT 1
        """)
        actual = db.execute(query_actual, {"id": operador_id}).fetchone()

        if not actual:
            raise HTTPException(status_code=404, detail="Operador no encontrado o sin versión activa")

        if operador.nombre_operador or operador.numero_telefono:
            upd_m = []
            par_m = {"id": operador_id}
            if operador.nombre_operador:
                upd_m.append("nombre_operador = :nom")
                par_m["nom"] = operador.nombre_operador
            if operador.numero_telefono:
                upd_m.append("numero_telefono = :tel")
                par_m["tel"] = operador.numero_telefono
            
            db.execute(text(f"UPDATE operadores_nuevo SET {', '.join(upd_m)} WHERE id_operador = :id"), par_m)

        hubo_cambio_sensible = (
            (operador.id_empresa is not None and operador.id_empresa != actual.id_empresa) or
            (operador.placas_tractocamion is not None and operador.placas_tractocamion != actual.placas_tractocamion) or
            (operador.placas_gondola1 is not None and operador.placas_gondola1 != actual.placas_gondola1) or
            (operador.placas_gondola2 is not None and operador.placas_gondola2 != actual.placas_gondola2) or
            (operador.capacidad_carga_m3 is not None and operador.capacidad_carga_m3 != actual.capacidad_carga_m3)
        )

        if hubo_cambio_sensible:
            db.execute(text("UPDATE operador_versiones SET fecha_fin = CURDATE() WHERE id_operador = :id AND fecha_fin IS NULL"), {"id": operador_id})
            
            db.execute(text("""
                INSERT INTO operador_versiones (
                    id_operador, id_empresa, placas_tractocamion, placas_gondola1, 
                    placas_gondola2, capacidad_carga_m3, fecha_inicio, estado
                ) VALUES (:id, :id_e, :pl_t, :pl_g1, :pl_g2, :cap, CURDATE(), :est)
            """), {
                "id": operador_id,
                "id_e": operador.id_empresa if operador.id_empresa is not None else actual.id_empresa,
                "pl_t": operador.placas_tractocamion if operador.placas_tractocamion is not None else actual.placas_tractocamion,
                "pl_g1": operador.placas_gondola1 if operador.placas_gondola1 is not None else actual.placas_gondola1,
                "pl_g2": operador.placas_gondola2 if operador.placas_gondola2 is not None else actual.placas_gondola2,
                "cap": operador.capacidad_carga_m3 if operador.capacidad_carga_m3 is not None else actual.capacidad_carga_m3,
                "est": operador.estado if operador.estado is not None else actual.estado
            })
        elif operador.estado is not None and operador.estado != actual.estado:
            # Solo cambiar estado en la versión actual
            db.execute(text("UPDATE operador_versiones SET estado = :est WHERE id_operador = :id AND fecha_fin IS NULL"), 
                       {"est": operador.estado, "id": operador_id})

        db.commit()
        return {"ok": True, "message": "Operador actualizado con éxito"}

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    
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
    try:

        query_check_cargas = text("SELECT id_carga FROM cargasdescargas WHERE id_operador = :id LIMIT 1")
        tiene_cargas = db.execute(query_check_cargas, {"id": operador_id}).fetchone()
        
        if tiene_cargas:
            raise HTTPException(status_code=400, detail="No se puede eliminar: el historial de cargas depende de este operador.")

        db.execute(text("DELETE FROM operador_versiones WHERE id_operador = :id"), {"id": operador_id})

        db.execute(text("DELETE FROM operadores_nuevo WHERE id_operador = :id"), {"id": operador_id})

        db.commit()
        return {"ok": True, "message": "Operador y versiones eliminados correctamente"}

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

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
