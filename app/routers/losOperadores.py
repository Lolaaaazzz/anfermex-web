# app/routers/losOperadores.py

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text
import json
from datetime import datetime 

from ..db import get_db
from ..auth import get_current_user
from .auditoria import registrar_auditoria, obtener_nombre_usuario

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
    es_vigente: bool
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None
    
class OperadoresList(BaseModel):
    operadores: List[OperadorOut]
    total: int

# ============================================
# FUNCIONES DE AUDITORÍA PARA OPERADORES
# ============================================

def obtener_datos_operador_para_auditoria(db: Session, operador_id: int) -> dict:
    """Obtener datos actuales de un operador para auditoría"""
    query = text("""
        SELECT 
            m.id_operador,
            m.nombre_operador,
            m.numero_telefono,
            v.id_operador_version,
            v.id_empresa,
            v.placas_tractocamion,
            v.placas_gondola1,
            v.placas_gondola2,
            v.capacidad_carga_m3,
            v.estado,
            v.es_vigente,
            v.fecha_inicio,
            v.fecha_fin,
            e.nombre_empresa
        FROM operadores_nuevo m
        JOIN operador_versiones v ON m.id_operador = v.id_operador
        LEFT JOIN empresas e ON v.id_empresa = e.id_empresa
        WHERE m.id_operador = :operador_id AND v.es_vigente = TRUE
    """)
    
    result = db.execute(query, {"operador_id": operador_id}).fetchone()
    
    if not result:
        return {}
    
    return {
        "id_operador": result.id_operador,
        "nombre_operador": result.nombre_operador,
        "numero_telefono": result.numero_telefono,
        "id_operador_version": result.id_operador_version,
        "id_empresa": result.id_empresa,
        "nombre_empresa": result.nombre_empresa,
        "placas_tractocamion": result.placas_tractocamion,
        "placas_gondola1": result.placas_gondola1,
        "placas_gondola2": result.placas_gondola2,
        "capacidad_carga_m3": float(result.capacidad_carga_m3) if result.capacidad_carga_m3 else None,
        "estado": result.estado,
        "es_vigente": bool(result.es_vigente),
        "fecha_inicio": str(result.fecha_inicio) if result.fecha_inicio else None,
        "fecha_fin": str(result.fecha_fin) if result.fecha_fin else None
    }


def comparar_y_registrar_cambios_operador(
    db: Session,
    operador_id: int,
    datos_anteriores: dict,
    datos_nuevos: dict,
    usuario_id: int,
    usuario_nombre: str,
    usuario_rol: str = None
):
    """Comparar dos versiones de un operador y registrar cada cambio individual"""
    
    # OBTENER EL NOMBRE DEL OPERADOR PARA USAR COMO FOLIO
    nombre_operador = datos_nuevos.get('nombre_operador') or datos_anteriores.get('nombre_operador') or f"ID: {operador_id}"
    
    campos_a_comparar = {
        "nombre_operador": "Nombre del Operador",
        "numero_telefono": "Teléfono",
        "id_empresa": "Empresa",
        "placas_tractocamion": "Placas Tractocamión",
        "placas_gondola1": "Placas Góndola 1",
        "placas_gondola2": "Placas Góndola 2",
        "capacidad_carga_m3": "Capacidad de Carga (m³)",
        "estado": "Estado"
    }
    
    cambios_registrados = []
    
    for campo, nombre_legible in campos_a_comparar.items():
        valor_anterior = datos_anteriores.get(campo)
        valor_nuevo = datos_nuevos.get(campo)
        
        # Para id_empresa, obtener el nombre de la empresa
        if campo == "id_empresa":
            if valor_anterior:
                query_empresa = text("SELECT nombre_empresa FROM empresas WHERE id_empresa = :id")
                emp_anterior = db.execute(query_empresa, {"id": valor_anterior}).fetchone()
                str_anterior = emp_anterior.nombre_empresa if emp_anterior else str(valor_anterior)
            else:
                str_anterior = ""
            
            if valor_nuevo:
                query_empresa = text("SELECT nombre_empresa FROM empresas WHERE id_empresa = :id")
                emp_nuevo = db.execute(query_empresa, {"id": valor_nuevo}).fetchone()
                str_nuevo = emp_nuevo.nombre_empresa if emp_nuevo else str(valor_nuevo)
            else:
                str_nuevo = ""
        else:
            str_anterior = str(valor_anterior) if valor_anterior is not None else ""
            str_nuevo = str(valor_nuevo) if valor_nuevo is not None else ""
        
        if str_anterior != str_nuevo:
            registrar_auditoria(
                db=db,
                entidad="OPERADOR",
                entidad_id=operador_id,
                folio=nombre_operador,
                accion="EDICION",
                usuario_id=usuario_id,
                usuario_nombre=usuario_nombre,
                usuario_rol=usuario_rol,
                campo_modificado=nombre_legible,
                valor_anterior=str_anterior[:500] if str_anterior else None,
                valor_nuevo=str_nuevo[:500] if str_nuevo else None,
                detalles_adicionales={
                    "campo_tecnico": campo,
                    "tipo": "cambio_operador",
                    "id_operador": operador_id
                }
            )
            cambios_registrados.append({
                "campo": nombre_legible,
                "anterior": str_anterior,
                "nuevo": str_nuevo
            })
    
    return cambios_registrados


# ============================================
# ENDPOINT: BUSCAR OPERADOR POR PLACA
# ============================================

@router.get("/buscar-por-placa")
def buscar_operador_por_placa(
    placas: str = Query(..., description="Placas del tractocamión a buscar"),
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Buscar un operador por las placas del tractocamión.
    Retorna la versión vigente del operador.
    """
    try:
        if not placas or placas.strip() == '':
            raise HTTPException(status_code=422, detail="Debes ingresar las placas del tractocamión")

        placas_limpias = placas.strip().upper()
        print(f"🔍 Buscando operador con placas: {placas_limpias}")

        # Buscar operador con esas placas (versión vigente)
        query = text("""
            SELECT 
                m.id_operador AS numero_operador,
                m.nombre_operador,
                m.numero_telefono,
                v.id_operador_version,
                v.id_empresa,
                v.placas_tractocamion,
                v.placas_gondola1,
                v.placas_gondola2,
                v.capacidad_carga_m3,
                v.estado AS estado_operador,
                v.es_vigente,
                v.fecha_inicio,
                v.fecha_fin,
                e.nombre_empresa
            FROM operadores_nuevo m
            JOIN operador_versiones v ON m.id_operador = v.id_operador
            LEFT JOIN empresas e ON v.id_empresa = e.id_empresa
            WHERE v.placas_tractocamion = :placas
              AND v.es_vigente = TRUE
              AND v.estado = 'ACTIVO'
            ORDER BY v.fecha_inicio DESC
            LIMIT 1
        """)
        
        operador = db.execute(query, {"placas": placas_limpias}).fetchone()

        if not operador:
            # Intentar buscar en versiones no vigentes (por si el operador está inactivo)
            query_inactivo = text("""
                SELECT 
                    m.id_operador AS numero_operador,
                    m.nombre_operador,
                    m.numero_telefono,
                    v.id_operador_version,
                    v.id_empresa,
                    v.placas_tractocamion,
                    v.placas_gondola1,
                    v.placas_gondola2,
                    v.capacidad_carga_m3,
                    v.estado AS estado_operador,
                    v.es_vigente,
                    v.fecha_inicio,
                    v.fecha_fin,
                    e.nombre_empresa
                FROM operadores_nuevo m
                JOIN operador_versiones v ON m.id_operador = v.id_operador
                LEFT JOIN empresas e ON v.id_empresa = e.id_empresa
                WHERE v.placas_tractocamion = :placas
                ORDER BY v.es_vigente DESC, v.fecha_inicio DESC
                LIMIT 1
            """)
            
            operador = db.execute(query_inactivo, {"placas": placas_limpias}).fetchone()
            
            if not operador:
                raise HTTPException(status_code=404, detail=f"No se encontró ningún operador con las placas '{placas_limpias}'")

        # Construir respuesta
        return {
            "numero_operador": operador.numero_operador,
            "id_operador_version": operador.id_operador_version,
            "nombre_operador": operador.nombre_operador,
            "numero_telefono": operador.numero_telefono,
            "id_empresa": operador.id_empresa,
            "nombre_empresa": operador.nombre_empresa,
            "placas_tractocamion": operador.placas_tractocamion,
            "placas_gondola1": operador.placas_gondola1,
            "placas_gondola2": operador.placas_gondola2,
            "capacidad_carga_m3": float(operador.capacidad_carga_m3) if operador.capacidad_carga_m3 else None,
            "estado": operador.estado_operador,
            "es_vigente": bool(operador.es_vigente),
            "fecha_inicio": str(operador.fecha_inicio) if operador.fecha_inicio else None,
            "fecha_fin": str(operador.fecha_fin) if operador.fecha_fin else None
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error buscando operador por placa: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error al buscar operador: {str(e)}")


# ============================================
# ENDPOINTS DE LISTADO
# ============================================

@router.get("/", response_model=OperadoresList)
def listar_operadores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Devuelve TODOS los operadores (vigentes y antiguos)."""
    try:
        query = text("""
            SELECT 
                m.id_operador AS numero_operador,
                m.nombre_operador,
                m.numero_telefono,
                v.id_empresa,
                v.placas_tractocamion,
                v.placas_gondola1,
                v.placas_gondola2,
                v.capacidad_carga_m3,
                v.estado AS estado_operador,
                v.es_vigente, 
                v.fecha_inicio,
                v.fecha_fin,
                e.nombre_empresa
            FROM operadores_nuevo m
            JOIN operador_versiones v ON m.id_operador = v.id_operador
            LEFT JOIN empresas e ON v.id_empresa = e.id_empresa
            ORDER BY v.es_vigente DESC, m.nombre_operador ASC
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
                    "estado": op.estado_operador,
                    "es_vigente": bool(op.es_vigente),
                    "fecha_inicio": str(op.fecha_inicio) if op.fecha_inicio else None,
                    "fecha_fin": str(op.fecha_fin) if op.fecha_fin else None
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
    

# ============================================
# ENDPOINT: CREAR OPERADOR (CON AUDITORÍA)
# ============================================

@router.post("/")
def crear_operador(
    operador: OperadorCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        # 1. Insertar Maestro
        query_maestro = text("""
            INSERT INTO operadores_nuevo (nombre_operador, numero_telefono) 
            VALUES (:nombre, :tel)
        """)
        result = db.execute(query_maestro, {
            "nombre": operador.nombre_operador, 
            "tel": operador.numero_telefono
        })
        nuevo_id = result.lastrowid

        # 2. Insertar Versión (VIGENTE = TRUE, FECHA_INICIO = HOY)
        query_version = text("""
            INSERT INTO operador_versiones (
                id_operador, id_empresa, placas_tractocamion, 
                placas_gondola1, placas_gondola2, capacidad_carga_m3, 
                fecha_inicio, estado, es_vigente
            ) VALUES (
                :id, :emp, :pt, :pg1, :pg2, :cap, CURDATE(), 'ACTIVO', TRUE
            )
        """)
        
        db.execute(query_version, {
            "id": nuevo_id,
            "emp": operador.id_empresa,
            "pt": operador.placas_tractocamion,
            "pg1": operador.placas_gondola1,
            "pg2": operador.placas_gondola2,
            "cap": operador.capacidad_carga_m3
        })
        
        db.commit()
        
        # ✅ REGISTRAR CREACIÓN EN AUDITORÍA
        usuario_nombre, usuario_rol = obtener_nombre_usuario(user)
        usuario_id = user.get('id')
        
        # Obtener datos completos del operador creado
        datos_operador = obtener_datos_operador_para_auditoria(db, nuevo_id)
        
        registrar_auditoria(
            db=db,
            entidad="OPERADOR",
            entidad_id=nuevo_id,
            folio=operador.nombre_operador,  # ✅ USAR EL NOMBRE DEL OPERADOR
            accion="CREACION",
            usuario_id=usuario_id,
            usuario_nombre=usuario_nombre,
            usuario_rol=usuario_rol,
            campo_modificado=None,
            valor_anterior=None,
            valor_nuevo=None,
            detalles_adicionales={
                "datos_creados": datos_operador,
                "tipo": "creacion_operador",
                "id_operador": nuevo_id
            }
        )
        
        db.commit()
        
        return {"ok": True, "message": "Operador creado exitosamente", "id_operador": nuevo_id}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


# ============================================
# ENDPOINT: ACTUALIZAR OPERADOR (CON AUDITORÍA)
# ============================================

@router.put("/{operador_id}")
def actualizar_operador(
    operador_id: int,
    operador: OperadorUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        # Buscamos la fila que es VIGENTE actualmente en la tabla de versiones
        query_actual = text("""
            SELECT id_empresa, placas_tractocamion, placas_gondola1, 
                   placas_gondola2, capacidad_carga_m3, estado
            FROM operador_versiones 
            WHERE id_operador = :id AND es_vigente = TRUE 
            LIMIT 1
        """)
        actual = db.execute(query_actual, {"id": operador_id}).fetchone()

        if not actual:
            raise HTTPException(status_code=404, detail="No hay una versión vigente para este operador")

        # ✅ OBTENER DATOS ANTERIORES PARA AUDITORÍA
        datos_anteriores = obtener_datos_operador_para_auditoria(db, operador_id)

        # 1. Actualizar Nombre o Teléfono en la tabla MAESTRA (operadores_nuevo)
        if operador.nombre_operador is not None or operador.numero_telefono is not None:
            campos_maestra = []
            params_maestra = {"id": operador_id}
            
            if operador.nombre_operador is not None:
                campos_maestra.append("nombre_operador = :nombre")
                params_maestra["nombre"] = operador.nombre_operador
            
            if operador.numero_telefono is not None:
                campos_maestra.append("numero_telefono = :tel")
                params_maestra["tel"] = operador.numero_telefono
            
            if campos_maestra:
                sql_maestra = f"UPDATE operadores_nuevo SET {', '.join(campos_maestra)} WHERE id_operador = :id"
                db.execute(text(sql_maestra), params_maestra)

        # 2. Detectar cambios en datos sensibles para generar HISTORIAL en operador_versiones
        hubo_cambio_datos = (
            (operador.id_empresa is not None and operador.id_empresa != actual.id_empresa) or
            (operador.placas_tractocamion is not None and operador.placas_tractocamion != actual.placas_tractocamion) or
            (operador.placas_gondola1 is not None and operador.placas_gondola1 != actual.placas_gondola1) or
            (operador.placas_gondola2 is not None and operador.placas_gondola2 != actual.placas_gondola2) or
            (operador.capacidad_carga_m3 is not None and operador.capacidad_carga_m3 != actual.capacidad_carga_m3)
        )

        if hubo_cambio_datos:
            # Finalizar versión anterior
            db.execute(text("""
                UPDATE operador_versiones 
                SET es_vigente = FALSE, fecha_fin = CURDATE() 
                WHERE id_operador = :id AND es_vigente = TRUE
            """), {"id": operador_id})

            nuevo_estado = operador.estado if operador.estado is not None else actual.estado

            # Insertar nueva versión vigente
            db.execute(text("""
                INSERT INTO operador_versiones (
                    id_operador, id_empresa, placas_tractocamion, 
                    placas_gondola1, placas_gondola2, capacidad_carga_m3, 
                    fecha_inicio, estado, es_vigente
                ) VALUES (
                    :id, :id_e, :pl_t, :pl_g1, :pl_g2, :cap, CURDATE(), :est, TRUE
                )
            """), {
                "id": operador_id,
                "id_e": operador.id_empresa if operador.id_empresa is not None else actual.id_empresa,
                "pl_t": operador.placas_tractocamion if operador.placas_tractocamion is not None else actual.placas_tractocamion,
                "pl_g1": operador.placas_gondola1 if operador.placas_gondola1 is not None else actual.placas_gondola1,
                "pl_g2": operador.placas_gondola2 if operador.placas_gondola2 is not None else actual.placas_gondola2,
                "cap": operador.capacidad_carga_m3 if operador.capacidad_carga_m3 is not None else actual.capacidad_carga_m3,
                "est": nuevo_estado
            })

        # 3. Cambio solo de ESTADO (sin generar nueva versión)
        elif operador.estado is not None and operador.estado != actual.estado:
            db.execute(text("""
                UPDATE operador_versiones 
                SET estado = :est 
                WHERE id_operador = :id AND es_vigente = TRUE
            """), {"est": operador.estado, "id": operador_id})

        db.commit()

        # ✅ OBTENER DATOS NUEVOS PARA AUDITORÍA
        datos_nuevos = obtener_datos_operador_para_auditoria(db, operador_id)

        # ✅ OBTENER USUARIO Y ROL
        usuario_nombre, usuario_rol = obtener_nombre_usuario(user)
        usuario_id = user.get('id')

        # ✅ REGISTRAR CAMBIOS EN AUDITORÍA
        cambios = comparar_y_registrar_cambios_operador(
            db=db,
            operador_id=operador_id,
            datos_anteriores=datos_anteriores,
            datos_nuevos=datos_nuevos,
            usuario_id=usuario_id,
            usuario_nombre=usuario_nombre,
            usuario_rol=usuario_rol
        )

        db.commit()

        return {
            "ok": True, 
            "message": "Operador actualizado correctamente",
            "cambios_registrados": len(cambios)
        }

    except Exception as e:
        db.rollback()
        print(f"❌ Error en actualizar_operador: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ============================================
# ENDPOINT: ELIMINAR OPERADOR (CON AUDITORÍA)
# ============================================

@router.delete("/{operador_id}")
def eliminar_operador(
    operador_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        # Verificar si tiene cargas asociadas
        query_check_cargas = text("SELECT id_carga FROM cargasdescargas WHERE id_operador = :id LIMIT 1")
        tiene_cargas = db.execute(query_check_cargas, {"id": operador_id}).fetchone()
        
        if tiene_cargas:
            raise HTTPException(status_code=400, detail="No se puede eliminar: el historial de cargas depende de este operador.")

        # ✅ OBTENER DATOS DEL OPERADOR ANTES DE ELIMINAR
        datos_operador = obtener_datos_operador_para_auditoria(db, operador_id)
        
        # ✅ OBTENER USUARIO Y ROL
        usuario_nombre, usuario_rol = obtener_nombre_usuario(user)
        usuario_id = user.get('id')
        
        # ✅ OBTENER NOMBRE DEL OPERADOR PARA EL FOLIO
        nombre_operador = datos_operador.get('nombre_operador', f"ID: {operador_id}")
        
        # ✅ REGISTRAR ELIMINACIÓN EN AUDITORÍA
        registrar_auditoria(
            db=db,
            entidad="OPERADOR",
            entidad_id=operador_id,
            folio=nombre_operador,  # ✅ USAR EL NOMBRE DEL OPERADOR
            accion="ELIMINACION",
            usuario_id=usuario_id,
            usuario_nombre=usuario_nombre,
            usuario_rol=usuario_rol,
            campo_modificado=None,
            valor_anterior=None,
            valor_nuevo=None,
            detalles_adicionales={
                "datos_eliminados": datos_operador,
                "motivo": "Eliminación de operador",
                "id_operador": operador_id
            }
        )

        db.execute(text("DELETE FROM operador_versiones WHERE id_operador = :id"), {"id": operador_id})
        db.execute(text("DELETE FROM operadores_nuevo WHERE id_operador = :id"), {"id": operador_id})
        db.commit()
        
        return {"ok": True, "message": "Operador y versiones eliminados correctamente"}

    except Exception as e:
        db.rollback()
        print(f"❌ Error eliminando operador: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ============================================
# ENDPOINT: OBTENER OPERADOR POR ID
# ============================================

@router.get("/{operador_id}")
def obtener_operador(
    operador_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener un operador específico con su versión vigente"""
    try:
        query = text("""
            SELECT 
                m.id_operador AS numero_operador,
                m.nombre_operador,
                m.numero_telefono,
                v.id_empresa,
                v.placas_tractocamion,
                v.placas_gondola1,
                v.placas_gondola2,
                v.capacidad_carga_m3,
                v.estado AS estado_operador,
                e.nombre_empresa,
                v.es_vigente,
                v.fecha_inicio,
                v.fecha_fin
            FROM operadores_nuevo m
            JOIN operador_versiones v ON m.id_operador = v.id_operador
            LEFT JOIN empresas e ON v.id_empresa = e.id_empresa
            WHERE m.id_operador = :operador_id AND v.es_vigente = TRUE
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
            "nombre_empresa": operador.nombre_empresa,
            "estado": operador.estado_operador,
            "es_vigente": bool(operador.es_vigente),
            "fecha_inicio": str(operador.fecha_inicio) if operador.fecha_inicio else None,
            "fecha_fin": str(operador.fecha_fin) if operador.fecha_fin else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
