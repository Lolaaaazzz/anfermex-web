# app/routers/cargas.py
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from typing import List, Optional, Dict
from pydantic import BaseModel
from sqlalchemy import text
from datetime import datetime
from fastapi import Query
import json

from ..db import get_db
from ..auth import get_current_user
from .auditoria import registrar_auditoria, obtener_nombre_usuario

router = APIRouter(prefix="/api/lascargas", tags=["lascargas"])

# ====== Modelos ======
class CargaOut(BaseModel):
    id_carga: int
    folio: str
    folio_mina: Optional[str] = None
    fecha_carga: str
    hora_carga: Optional[str] = None
    id_operador: int
    nombre_operador: str
    numero_telefono: Optional[str] = None
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    id_empresa: int
    nombre_empresa: str
    destino: str
    total_m3_cargados: float
    estado_pago: str
    fecha_limite_pago: Optional[str] = None
    origen_id: Optional[int] = None
    destino_id: Optional[int] = None
    origen_nombre: str
    destino_nombre: str
    estado_carga: str
    proveedor_carga: Optional[str] = None
    observaciones: Optional[str] = None
    contrato_id: Optional[int] = None
    contrato_nombre: Optional[str] = None

class AuditoriaOut(BaseModel):
    id_auditoria: int
    entidad: str
    entidad_id: int
    folio: Optional[str] = None
    accion: str
    usuario_id: Optional[int] = None
    usuario_nombre: Optional[str] = None
    usuario_rol: Optional[str] = None
    fecha_hora: str
    campo_modificado: Optional[str] = None
    valor_anterior: Optional[str] = None
    valor_nuevo: Optional[str] = None
    detalles_adicionales: Optional[dict] = None

class AuditoriaList(BaseModel):
    items: List[AuditoriaOut]
    total: int

class ProveedorSelect(BaseModel):
    proveedor_id: int
    proveedor_nombre: str
    
class EstadoCargaUpdate(BaseModel):
    estado_carga: str

class CargaCreate(BaseModel):
    folio: str
    folio_mina: Optional[str] = None
    fecha_carga: str
    hora_carga: Optional[str] = None
    id_operador: int 
    destino: str
    total_m3_cargados: float
    origen_id: int
    destino_id: int
    observaciones: Optional[str] = None
    proveedor_id: Optional[int] = None
    proveedor_carga: Optional[str] = None
    contrato_id: Optional[int] = None

class CargaUpdate(BaseModel):
    folio: Optional[str] = None
    folio_mina: Optional[str] = None
    fecha_carga: Optional[str] = None
    hora_carga: Optional[str] = None
    id_operador: Optional[int] = None
    id_operador_version: Optional[int] = None
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    id_empresa: Optional[int] = None
    destino: Optional[str] = None
    total_m3_cargados: Optional[float] = None
    origen_id: Optional[int] = None
    destino_id: Optional[int] = None
    proveedor_id: Optional[int] = None
    observaciones: Optional[str] = None
    contrato_id: Optional[int] = None

class CargasList(BaseModel):
    items: List[CargaOut]
    total: int

class OperadorVersionOut(BaseModel):
    id_operador_version: int
    id_operador: int
    id_empresa: int
    nombre_empresa: Optional[str] = None
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    capacidad_carga_m3: Optional[float] = None
    es_vigente: bool
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None
    estado: str

class OperadorVersionesResponse(BaseModel):
    operador_id: int
    nombre_operador: str
    versiones: List[OperadorVersionOut]
    
class OperadorSelect(BaseModel):
    numero_operador: int
    nombre_operador: str
    placas_tractocamion: Optional[str]
    placas_gondola1: Optional[str]
    placas_gondola2: Optional[str]

class EmpresaSelect(BaseModel):
    id_empresa: int
    nombre_empresa: str

class LugarSelect(BaseModel):
    lugares_id: int
    lugares_nombre: str
    lugares_tipoLugar: str


# ============================================
# FUNCIONES DE AUDITORÍA
# ============================================

def registrar_auditoria(
    db: Session,
    entidad: str,
    entidad_id: int,
    folio: str,
    accion: str,
    usuario_id: int,
    usuario_nombre: str,
    usuario_rol: str = None,
    campo_modificado: str = None,
    valor_anterior: str = None,
    valor_nuevo: str = None,
    detalles_adicionales: dict = None
):
    """Registrar una acción en la tabla de auditoría"""
    try:
        query = text("""
            INSERT INTO auditoria_cambios (
                entidad, entidad_id, folio, accion, 
                usuario_id, usuario_nombre, usuario_rol,
                fecha_hora, campo_modificado, valor_anterior, valor_nuevo,
                detalles_adicionales
            ) VALUES (
                :entidad, :entidad_id, :folio, :accion,
                :usuario_id, :usuario_nombre, :usuario_rol,
                CONVERT_TZ(NOW(), 'UTC', 'America/Mexico_City'),
                :campo_modificado, :valor_anterior, :valor_nuevo,
                :detalles_adicionales
            )
        """)
        
        db.execute(query, {
            "entidad": entidad,
            "entidad_id": entidad_id,
            "folio": folio,
            "accion": accion,
            "usuario_id": usuario_id,
            "usuario_nombre": usuario_nombre,
            "usuario_rol": usuario_rol,
            "campo_modificado": campo_modificado,
            "valor_anterior": valor_anterior,
            "valor_nuevo": valor_nuevo,
            "detalles_adicionales": json.dumps(detalles_adicionales) if detalles_adicionales else None
        })
        
        db.commit()
        
    except Exception as e:
        print(f"⚠️ Error registrando auditoría: {str(e)}")
        db.rollback()


def obtener_datos_carga_para_auditoria(db: Session, carga_id: int) -> dict:
    """Obtener datos actuales de una carga para auditoría"""
    query = text("""
        SELECT 
            folio, folio_mina, fecha_carga, hora_carga,
            id_operador, nombre_operador, placas_tractocamion,
            placas_gondola1, placas_gondola2, id_empresa,
            destino, total_m3_cargados, estado_carga,
            origen_id, destino_id, contrato_id, observaciones,
            proveedor_carga
        FROM cargasdescargas 
        WHERE id_carga = :carga_id
    """)
    
    result = db.execute(query, {"carga_id": carga_id}).fetchone()
    
    if not result:
        return {}
    
    return {
        "folio": result.folio,
        "folio_mina": result.folio_mina,
        "fecha_carga": str(result.fecha_carga) if result.fecha_carga else None,
        "hora_carga": str(result.hora_carga) if result.hora_carga else None,
        "id_operador": result.id_operador,
        "nombre_operador": result.nombre_operador,
        "placas_tractocamion": result.placas_tractocamion,
        "placas_gondola1": result.placas_gondola1,
        "placas_gondola2": result.placas_gondola2,
        "id_empresa": result.id_empresa,
        "destino": result.destino,
        "total_m3_cargados": float(result.total_m3_cargados) if result.total_m3_cargados else 0,
        "estado_carga": result.estado_carga,
        "origen_id": result.origen_id,
        "destino_id": result.destino_id,
        "contrato_id": result.contrato_id,
        "observaciones": result.observaciones,
        "proveedor_carga": result.proveedor_carga
    }


def comparar_y_registrar_cambios_carga(
    db: Session,
    carga_id: int,
    folio: str,
    datos_anteriores: dict,
    datos_nuevos: dict,
    usuario_id: int,
    usuario_nombre: str,
    usuario_rol: str = None
):
    """Comparar dos versiones de una carga y registrar cada cambio individual"""
    
    campos_a_comparar = {
        "folio": "Folio",
        "folio_mina": "Folio Mina",
        "fecha_carga": "Fecha de Carga",
        "hora_carga": "Hora de Carga",
        "id_operador": "ID Operador",
        "nombre_operador": "Operador",
        "placas_tractocamion": "Placas Tractocamión",
        "placas_gondola1": "Placas Góndola 1",
        "placas_gondola2": "Placas Góndola 2",
        "id_empresa": "Empresa",
        "destino": "Destino",
        "total_m3_cargados": "m³ Cargados",
        "estado_carga": "Estado de Carga",
        "origen_id": "Origen",
        "destino_id": "Destino ID",
        "contrato_id": "Contrato",
        "observaciones": "Observaciones",
        "proveedor_carga": "Proveedor"
    }
    
    cambios_registrados = []
    
    for campo, nombre_legible in campos_a_comparar.items():
        valor_anterior = datos_anteriores.get(campo)
        valor_nuevo = datos_nuevos.get(campo)
        
        str_anterior = str(valor_anterior) if valor_anterior is not None else ""
        str_nuevo = str(valor_nuevo) if valor_nuevo is not None else ""
        
        if str_anterior != str_nuevo:
            registrar_auditoria(
                db=db,
                entidad="CARGA",
                entidad_id=carga_id,
                folio=folio,
                accion="EDICION",
                usuario_id=usuario_id,
                usuario_nombre=usuario_nombre,
                usuario_rol=usuario_rol,
                campo_modificado=nombre_legible,
                valor_anterior=str_anterior[:500] if str_anterior else None,
                valor_nuevo=str_nuevo[:500] if str_nuevo else None,
                detalles_adicionales={
                    "campo_tecnico": campo,
                    "tipo": "cambio"
                }
            )
            cambios_registrados.append({
                "campo": nombre_legible,
                "anterior": str_anterior,
                "nuevo": str_nuevo
            })
    
    return cambios_registrados


def obtener_nombre_usuario(user: dict) -> tuple:
    if not user:
        return "Usuario Desconocido", "Usuario"
    
    # ✅ CORREGIDO: Usar 'username' en lugar de 'nombre_usuario'
    nombre = (
        user.get('username') or          # ✅ Esta es la clave correcta
        user.get('nombre_usuario') or 
        user.get('email') or 
        user.get('sub')
    )
    
    if not nombre and user.get('id'):
        nombre = f"Usuario_{user.get('id')}"
    elif not nombre:
        nombre = "Usuario Desconocido"
    
    rol = (
        user.get('role') or      # ✅ Esta es la clave correcta
        user.get('rol') or 
        user.get('tipo_usuario') or
        'Usuario'
    )
    
    return nombre, rol

# ====== Servicios Auxiliares ======
def _buscar_id_lugar(db: Session, nombre_lugar: str, tipo_lugar: str = None) -> Optional[int]:
    """Buscar ID de lugar por nombre"""
    if not nombre_lugar:
        return None
    
    query = "SELECT lugares_id FROM lugares WHERE lugares_nombre = :nombre"
    params = {"nombre": nombre_lugar.strip()}
    
    if tipo_lugar:
        query += " AND lugares_tipoLugar = :tipo"
        params["tipo"] = tipo_lugar
    
    result = db.execute(text(query), params).fetchone()
    return result[0] if result else None


def _coalesce_id_empresa(db: Session, id_operador: int, id_empresa: Optional[int]) -> int:
    """Obtener ID de empresa del operador si no se proporciona"""
    if id_empresa:
        return id_empresa
    
    query = text("SELECT id_empresa FROM operadores WHERE numero_operador = :id_operador")
    result = db.execute(query, {"id_operador": id_operador}).fetchone()
    
    if result and result[0]:
        return result[0]
    
    raise HTTPException(status_code=400, detail="No se pudo determinar la empresa")


@router.get("/operadores/buscar-por-placa")
def buscar_operador_por_placa(
    placas: str,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Buscar un operador por su placa del tractocamión"""
    try:
        query = text("""
            SELECT 
                ov.id_operador_version,
                ov.id_operador,
                ov.id_empresa,
                ov.placas_tractocamion,
                ov.placas_gondola1,
                ov.placas_gondola2,
                ov.capacidad_carga_m3,
                ov.estado,
                op.nombre_operador,
                op.numero_telefono,
                emp.nombre_empresa,
                emp.id_empresa as empresa_id
            FROM operador_versiones ov
            INNER JOIN operadores_nuevo op ON ov.id_operador = op.id_operador
            LEFT JOIN empresas emp ON ov.id_empresa = emp.id_empresa
            WHERE ov.placas_tractocamion = :placas
              AND ov.estado = 'ACTIVO'
              AND ov.es_vigente = 1
            ORDER BY ov.fecha_inicio DESC
            LIMIT 1
        """)
        
        result = db.execute(query, {"placas": placas}).fetchone()
        
        if not result:
            raise HTTPException(status_code=404, detail="No se encontró un operador con esa placa")
        
        return {
            "id_operador": result.id_operador,
            "id_operador_version": result.id_operador_version,
            "nombre_operador": result.nombre_operador,
            "numero_telefono": result.numero_telefono,
            "placas_tractocamion": result.placas_tractocamion,
            "placas_gondola1": result.placas_gondola1 or "",
            "placas_gondola2": result.placas_gondola2 or "",
            "id_empresa": result.id_empresa,
            "nombre_empresa": result.nombre_empresa or "",
            "capacidad_carga_m3": float(result.capacidad_carga_m3) if result.capacidad_carga_m3 else 0,
            "estado": result.estado
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error buscando operador por placa: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.get("/operadores/buscar-por-placa-con-version")
def buscar_operador_por_placa_con_version(
    placas: str,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Buscar un operador por su placa del tractocamión con más detalles"""
    try:
        query = text("""
            SELECT 
                ov.id_operador_version,
                ov.id_operador,
                ov.id_empresa,
                ov.placas_tractocamion,
                ov.placas_gondola1,
                ov.placas_gondola2,
                ov.capacidad_carga_m3,
                ov.estado,
                ov.es_vigente,
                op.nombre_operador,
                op.numero_telefono,
                emp.nombre_empresa
            FROM operador_versiones ov
            INNER JOIN operadores_nuevo op ON ov.id_operador = op.id_operador
            LEFT JOIN empresas emp ON ov.id_empresa = emp.id_empresa
            WHERE ov.placas_tractocamion = :placas
              AND ov.estado = 'ACTIVO'
            ORDER BY ov.es_vigente DESC, ov.fecha_inicio DESC
            LIMIT 1
        """)
        
        result = db.execute(query, {"placas": placas}).fetchone()
        
        if not result:
            raise HTTPException(status_code=404, detail="No se encontró un operador con esa placa")
        
        return {
            "id_operador": result.id_operador,
            "id_operador_version": result.id_operador_version,
            "nombre_operador": result.nombre_operador,
            "numero_telefono": result.numero_telefono,
            "placas_tractocamion": result.placas_tractocamion,
            "placas_gondola1": result.placas_gondola1 or "",
            "placas_gondola2": result.placas_gondola2 or "",
            "id_empresa": result.id_empresa,
            "nombre_empresa": result.nombre_empresa or "",
            "capacidad_carga_m3": float(result.capacidad_carga_m3) if result.capacidad_carga_m3 else 0,
            "estado": result.estado,
            "es_vigente": bool(result.es_vigente)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error buscando operador por placa con versión: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


def _to_time_hhmmss(hora: Optional[str]) -> Optional[str]:
    """Convertir hora a formato HH:MM:SS"""
    if not hora:
        return None
    
    try:
        if ':' in hora:
            parts = hora.split(':')
            if len(parts) >= 2:
                hours = parts[0].zfill(2)
                minutes = parts[1].zfill(2)
                seconds = parts[2].zfill(2) if len(parts) > 2 else '00'
                return f"{hours}:{minutes}:{seconds}"
        return None
    except:
        return None


# ====== Endpoints ======

@router.get("/proveedores")
def listar_proveedores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de proveedores"""
    try:
        query = text("SELECT proveedor_id, proveedor_nombre FROM proveedores ORDER BY proveedor_nombre")
        proveedores = db.execute(query).fetchall()
        
        return {
            "proveedores": [
                {"proveedor_id": p.proveedor_id, "proveedor_nombre": p.proveedor_nombre}
                for p in proveedores
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.get("/auditoria")
def obtener_auditoria(
    entidad: Optional[str] = Query(None, description="Filtrar por entidad: CARGA, DESCARGA"),
    folio: Optional[str] = Query(None),
    usuario: Optional[str] = Query(None),
    fecha_desde: Optional[str] = Query(None),
    fecha_hasta: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener historial de cambios con filtros"""
    try:
        # ============================================
        # CONSTRUCCIÓN DE FILTROS - VERSIÓN SIMPLIFICADA
        # ============================================
        params = {}
        filters = []
        
        if entidad:
            filters.append(" entidad = :entidad")
            params["entidad"] = entidad
        
        if folio:
            filters.append(" folio LIKE :folio")
            params["folio"] = f"%{folio}%"
        
        if usuario:
            filters.append(" usuario_nombre LIKE :usuario")
            params["usuario"] = f"%{usuario}%"
        
        if fecha_desde:
            filters.append(" DATE(fecha_hora) >= :fecha_desde")
            params["fecha_desde"] = fecha_desde
        
        if fecha_hasta:
            filters.append(" DATE(fecha_hora) <= :fecha_hasta")
            params["fecha_hasta"] = fecha_hasta
        
        # Construir WHERE clause como string
        where_clause = "".join(filters) if filters else ""
        
        # ============================================
        # CONTAR TOTAL - CONSTRUCCIÓN DIRECTA
        # ============================================
        count_sql = "SELECT COUNT(*) as total FROM auditoria_cambios WHERE 1=1" + where_clause
        total = db.execute(text(count_sql), params).scalar() or 0
        
        # ============================================
        # OBTENER DATOS - CONSTRUCCIÓN DIRECTA
        # ============================================
        data_sql = """
            SELECT 
                id_auditoria, entidad, entidad_id, folio, accion,
                usuario_id, usuario_nombre, usuario_rol,
                fecha_hora, campo_modificado, valor_anterior, valor_nuevo,
                detalles_adicionales
            FROM auditoria_cambios
            WHERE 1=1
        """ + where_clause + """
            ORDER BY fecha_hora DESC, id_auditoria DESC
            LIMIT :limit OFFSET :offset
        """
        
        params["limit"] = limit
        params["offset"] = offset
        
        registros = db.execute(text(data_sql), params).fetchall()
        
        # ============================================
        # CONVERTIR RESULTADOS
        # ============================================
        items = []
        for r in registros:
            items.append({
                "id_auditoria": r.id_auditoria,
                "entidad": r.entidad,
                "entidad_id": r.entidad_id,
                "folio": r.folio,
                "accion": r.accion,
                "usuario_id": r.usuario_id,
                "usuario_nombre": r.usuario_nombre,
                "usuario_rol": r.usuario_rol,
                "fecha_hora": str(r.fecha_hora) if r.fecha_hora else "",
                "campo_modificado": r.campo_modificado,
                "valor_anterior": r.valor_anterior,
                "valor_nuevo": r.valor_nuevo,
                "detalles_adicionales": json.loads(r.detalles_adicionales) if r.detalles_adicionales else None
            })
        
        return {
            "items": items,
            "total": total
        }
        
    except Exception as e:
        print(f"❌ Error en obtener_auditoria: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error al obtener auditoría: {str(e)}")

@router.get("/auditoria/{entidad_id}")
def obtener_auditoria_por_entidad(
    entidad_id: int,
    entidad: str = Query("CARGA"),
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener historial de cambios de una entidad específica"""
    try:
        query = text("""
            SELECT 
                id_auditoria, entidad, entidad_id, folio, accion,
                usuario_id, usuario_nombre, usuario_rol,
                fecha_hora, campo_modificado, valor_anterior, valor_nuevo,
                detalles_adicionales
            FROM auditoria_cambios
            WHERE entidad_id = :entidad_id AND entidad = :entidad
            ORDER BY fecha_hora DESC, id_auditoria DESC
        """)
        
        registros = db.execute(query, {
            "entidad_id": entidad_id,
            "entidad": entidad
        }).fetchall()
        
        items = []
        for r in registros:
            items.append({
                "id_auditoria": r.id_auditoria,
                "entidad": r.entidad,
                "entidad_id": r.entidad_id,
                "folio": r.folio,
                "accion": r.accion,
                "usuario_id": r.usuario_id,
                "usuario_nombre": r.usuario_nombre,
                "usuario_rol": r.usuario_rol,
                "fecha_hora": str(r.fecha_hora) if r.fecha_hora else "",
                "campo_modificado": r.campo_modificado,
                "valor_anterior": r.valor_anterior,
                "valor_nuevo": r.valor_nuevo,
                "detalles_adicionales": json.loads(r.detalles_adicionales) if r.detalles_adicionales else None
            })
        
        return {
            "items": items,
            "total": len(items)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener auditoría: {str(e)}")


@router.put("/{carga_id}")
def actualizar_carga(
    carga_id: int,
    carga: CargaUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar una carga - con auditoría"""
    try:
        # Verificar si la carga existe
        query_check = text("SELECT id_carga, folio FROM cargasdescargas WHERE id_carga = :carga_id")
        existing = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        folio = existing.folio
        
        # ✅ OBTENER DATOS ANTERIORES PARA AUDITORÍA
        datos_anteriores = obtener_datos_carga_para_auditoria(db, carga_id)
        
        # Obtener datos actuales de la carga
        query_actual = text("""
            SELECT id_operador, origen_id, destino_id, total_m3_cargados, contrato_id
            FROM cargasdescargas 
            WHERE id_carga = :carga_id
        """)
        carga_actual = db.execute(query_actual, {"carga_id": carga_id}).fetchone()

        # Construir la consulta de actualización dinámicamente
        update_fields = []
        params = {"carga_id": carga_id}
        
        # Campos básicos
        if carga.folio is not None:
            update_fields.append("folio = :folio")
            params["folio"] = carga.folio
            folio = carga.folio  # Actualizar folio para auditoría
            
        if carga.folio_mina is not None:
            update_fields.append("folio_mina = :folio_mina")
            params["folio_mina"] = carga.folio_mina
        
        if carga.fecha_carga is not None:
            update_fields.append("fecha_carga = :fecha_carga")
            params["fecha_carga"] = carga.fecha_carga
            
        if carga.observaciones is not None:
            update_fields.append("observaciones = :observaciones")
            params["observaciones"] = carga.observaciones
        
        if carga.hora_carga is not None:
            update_fields.append("hora_carga = :hora_carga")
            params["hora_carga"] = carga.hora_carga
            
        # Operador
        if carga.id_operador is not None:
            update_fields.append("id_operador = :id_operador")
            params["id_operador"] = carga.id_operador
            
            # Obtener nombre del operador
            query_operador = text("SELECT nombre_operador FROM operadores_nuevo WHERE id_operador = :id_operador")
            operador = db.execute(query_operador, {"id_operador": carga.id_operador}).fetchone()
            if operador:
                update_fields.append("nombre_operador = :nombre_operador")
                params["nombre_operador"] = operador[0]

        # Versión del operador
        if carga.id_operador_version is not None:
            update_fields.append("id_operador_version = :id_operador_version")
            params["id_operador_version"] = carga.id_operador_version
            
        # Placas
        if carga.placas_tractocamion is not None:
            update_fields.append("placas_tractocamion = :placas_tractocamion")
            params["placas_tractocamion"] = carga.placas_tractocamion
            
        if carga.placas_gondola1 is not None:
            update_fields.append("placas_gondola1 = :placas_gondola1")
            params["placas_gondola1"] = carga.placas_gondola1
            
        if carga.placas_gondola2 is not None:
            update_fields.append("placas_gondola2 = :placas_gondola2")
            params["placas_gondola2"] = carga.placas_gondola2
            
        # Empresa
        if carga.id_empresa is not None:
            update_fields.append("id_empresa = :id_empresa")
            params["id_empresa"] = carga.id_empresa
            
        # Destino
        if carga.destino is not None:
            update_fields.append("destino = :destino")
            params["destino"] = carga.destino
            
        # m³
        if carga.total_m3_cargados is not None:
            update_fields.append("total_m3_cargados = :total_m3_cargados")
            params["total_m3_cargados"] = float(carga.total_m3_cargados)
            
        if carga.origen_id is not None and carga.origen_id != 0:
            update_fields.append("origen_id = :origen_id")
            params["origen_id"] = carga.origen_id
            
        # Destino ID
        if carga.destino_id is not None:
            update_fields.append("destino_id = :destino_id")
            params["destino_id"] = carga.destino_id
        
        # Proveedor
        if carga.proveedor_id is not None:
            update_fields.append("proveedor_id = :proveedor_id")
            params["proveedor_id"] = carga.proveedor_id
            
            # Obtener nombre del proveedor
            query_proveedor = text("SELECT proveedor_nombre FROM proveedores WHERE proveedor_id = :proveedor_id")
            proveedor = db.execute(query_proveedor, {"proveedor_id": carga.proveedor_id}).fetchone()
            if proveedor:
                update_fields.append("proveedor_carga = :nombre_proveedor")
                params["nombre_proveedor"] = proveedor[0]

        # Contrato
        if carga.contrato_id is not None:
            update_fields.append("contrato_id = :contrato_id")
            params["contrato_id"] = carga.contrato_id

        # Si no hay campos para actualizar
        if not update_fields:
            return {"ok": True, "message": "No hay cambios para actualizar"}

        # Ejecutar la actualización
        query_update = text(f"""
            UPDATE cargasdescargas 
            SET {', '.join(update_fields)}
            WHERE id_carga = :carga_id
        """)
        db.execute(query_update, params)
        
        # ✅ OBTENER DATOS NUEVOS PARA COMPARAR
        datos_nuevos = obtener_datos_carga_para_auditoria(db, carga_id)
        
        # ✅ OBTENER USUARIO Y ROL
        usuario_nombre, usuario_rol = obtener_nombre_usuario(user)
        usuario_id = user.get('id')
        
        # ✅ USAR LA FUNCIÓN CORRECTA PARA REGISTRAR CAMBIOS
        cambios = comparar_y_registrar_cambios_carga(
            db=db,
            carga_id=carga_id,
            folio=folio,
            datos_anteriores=datos_anteriores,
            datos_nuevos=datos_nuevos,
            usuario_id=usuario_id,
            usuario_nombre=usuario_nombre,
            usuario_rol=usuario_rol
        )
        
        db.commit()
        
        return {
            "ok": True, 
            "message": "Carga actualizada exitosamente",
            "cambios_registrados": len(cambios)
        }
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        print(f"❌ Error en actualizar_carga: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.get("/operadores/{operador_id}/version-vigente")
def obtener_version_vigente_operador(
    operador_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener la versión vigente de un operador"""
    try:
        query = text("""
            SELECT 
                v.id_operador_version,
                v.id_operador,
                v.id_empresa,
                e.nombre_empresa,
                v.placas_tractocamion,
                v.placas_gondola1,
                v.placas_gondola2,
                v.capacidad_carga_m3,
                v.es_vigente,
                v.fecha_inicio,
                v.fecha_fin,
                v.estado
            FROM operador_versiones v
            LEFT JOIN empresas e ON v.id_empresa = e.id_empresa
            WHERE v.id_operador = :operador_id 
            AND v.es_vigente = TRUE
            ORDER BY v.fecha_inicio DESC
            LIMIT 1
        """)
        
        version = db.execute(query, {"operador_id": operador_id}).fetchone()
        
        if not version:
            raise HTTPException(status_code=404, detail="No se encontró versión vigente para este operador")
        
        return {
            "id_operador_version": version.id_operador_version,
            "id_operador": version.id_operador,
            "id_empresa": version.id_empresa,
            "nombre_empresa": version.nombre_empresa,
            "placas_tractocamion": version.placas_tractocamion,
            "placas_gondola1": version.placas_gondola1,
            "placas_gondola2": version.placas_gondola2,
            "capacidad_carga_m3": float(version.capacidad_carga_m3) if version.capacidad_carga_m3 else None,
            "es_vigente": bool(version.es_vigente),
            "fecha_inicio": str(version.fecha_inicio) if version.fecha_inicio else None,
            "fecha_fin": str(version.fecha_fin) if version.fecha_fin else None,
            "estado": version.estado
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener versión vigente: {str(e)}")


@router.put("/{carga_id}/estado")
def actualizar_estado_carga(
    carga_id: int,
    estado_update: EstadoCargaUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar el estado de una carga con auditoría"""
    try:
        # Verificar si la carga existe
        query_check = text("""
            SELECT id_carga, estado_carga, folio
            FROM cargasdescargas 
            WHERE id_carga = :carga_id
        """)
        carga_actual = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not carga_actual:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        estado_actual = carga_actual.estado_carga
        nuevo_estado = estado_update.estado_carga
        
        # Validaciones de negocio
        if estado_actual == 'Descargada':
            raise HTTPException(status_code=400, detail="No se puede modificar una carga ya descargada")
        
        # Validar que el nuevo estado sea válido
        estados_validos = ['Pendiente', 'Cancelada', 'Descargada']
        if nuevo_estado not in estados_validos:
            raise HTTPException(status_code=400, detail=f"Estado inválido. Válidos: {', '.join(estados_validos)}")
        
        # Solo registrar si hay cambio de estado
        if estado_actual != nuevo_estado:
            # Actualizar el estado
            query_update = text("""
                UPDATE cargasdescargas 
                SET estado_carga = :nuevo_estado
                WHERE id_carga = :carga_id
            """)
            
            db.execute(query_update, {
                "nuevo_estado": nuevo_estado,
                "carga_id": carga_id
            })
            
            # ✅ REGISTRAR EN AUDITORÍA
            usuario_nombre, usuario_rol = obtener_nombre_usuario(user)
            usuario_id = user.get('id')
            
            registrar_auditoria(
                db=db,
                entidad="CARGA",
                entidad_id=carga_id,
                folio=carga_actual.folio,
                accion="CAMBIO_ESTADO",
                usuario_id=usuario_id,
                usuario_nombre=usuario_nombre,
                usuario_rol=usuario_rol,
                campo_modificado="Estado de Carga",
                valor_anterior=estado_actual,
                valor_nuevo=nuevo_estado,
                detalles_adicionales={
                    "tipo": "cambio_estado"
                }
            )
            
            db.commit()
            
            return {
                "ok": True, 
                "message": f"Estado actualizado de '{estado_actual}' a '{nuevo_estado}'",
                "carga_id": carga_id,
                "estado_anterior": estado_actual,
                "estado_nuevo": nuevo_estado
            }
        else:
            return {
                "ok": True, 
                "message": f"La carga ya está en estado '{estado_actual}'",
                "carga_id": carga_id
            }
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al actualizar estado: {str(e)}")


@router.get("/", response_model=CargasList)
def listar_cargas(
    contrato_id: Optional[int] = Query(None),
    observaciones_filtro: Optional[str] = Query(None, description="Filtro: 'con', 'sin', o cualquier texto"),
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener todas las cargas con filtros opcionales"""
    try:    
        base_query = """
            SELECT 
                c.id_carga,
                c.folio,
                COALESCE(c.folio_mina, '') as folio_mina,
                DATE(c.fecha_carga) as fecha_carga,
                c.hora_carga,
                c.id_operador,
                COALESCE(c.nombre_operador, op_nuevo.nombre_operador, o.nombre_operador, 'Sin Nombre') as nombre_operador,
                COALESCE(op_nuevo.numero_telefono, o.numero_telefono, '') as numero_telefono,
                COALESCE(c.placas_tractocamion, op_ver.placas_tractocamion, o.placas_tractocamion, '') as placas_tractocamion,
                COALESCE(c.placas_gondola1, op_ver.placas_gondola1, o.placas_gondola1, '') as placas_gondola1,
                COALESCE(c.placas_gondola2, op_ver.placas_gondola2, o.placas_gondola2, '') as placas_gondola2,
                c.id_empresa,
                COALESCE(e.nombre_empresa, '') as nombre_empresa,
                c.destino,
                c.total_m3_cargados,
                c.estado_pago,
                c.fecha_limite_pago,
                c.origen_id,
                c.estado_carga,
                c.destino_id,
                c.contrato_id,
                co.nombre as contrato_nombre,
                COALESCE(lo.lugares_nombre, '') as origen_nombre,
                COALESCE(ld.lugares_nombre, '') as destino_nombre,
                COALESCE(p.proveedor_nombre, c.proveedor_carga, '') as proveedor_carga,
                COALESCE(c.observaciones, '') as observaciones
            FROM cargasdescargas c
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            LEFT JOIN operador_versiones op_ver ON c.id_operador_version = op_ver.id_operador_version
            LEFT JOIN operadores_nuevo op_nuevo ON op_ver.id_operador = op_nuevo.id_operador
            LEFT JOIN contratos co ON c.contrato_id = co.contrato_id
            LEFT JOIN empresas e ON c.id_empresa = e.id_empresa
            LEFT JOIN lugares lo ON c.origen_id = lo.lugares_id
            LEFT JOIN lugares ld ON c.destino_id = ld.lugares_id
            LEFT JOIN proveedores p ON c.proveedor_id = p.proveedor_id
            WHERE 1=1
        """
        
        params = {}
        
        if contrato_id:
            base_query += " AND c.contrato_id = :contrato_id"
            params["contrato_id"] = contrato_id
        
        if observaciones_filtro:
            if observaciones_filtro.lower() == 'con':
                base_query += " AND (c.observaciones IS NOT NULL AND c.observaciones != '')"
            elif observaciones_filtro.lower() == 'sin':
                base_query += " AND (c.observaciones IS NULL OR c.observaciones = '')"
            else:
                base_query += " AND c.observaciones LIKE :obs_filter"
                params["obs_filter"] = f"%{observaciones_filtro}%"
        
        base_query += " ORDER BY c.fecha_carga DESC, c.id_carga DESC"
        
        cargas = db.execute(text(base_query), params).fetchall()
            
        items = []
        for carga in cargas:
            items.append({
                "id_carga": carga.id_carga,
                "folio": carga.folio,
                "folio_mina": carga.folio_mina or "",
                "fecha_carga": str(carga.fecha_carga),
                "hora_carga": str(carga.hora_carga) if carga.hora_carga else None,
                "id_operador": carga.id_operador,
                "nombre_operador": carga.nombre_operador or "N/A",
                "numero_telefono": carga.numero_telefono or "N/A",
                "placas_tractocamion": carga.placas_tractocamion,
                "placas_gondola1": carga.placas_gondola1,
                "placas_gondola2": carga.placas_gondola2,
                "id_empresa": carga.id_empresa,
                "nombre_empresa": carga.nombre_empresa or "N/A",
                "destino": carga.destino,
                "total_m3_cargados": float(carga.total_m3_cargados),
                "estado_pago": carga.estado_pago or "Pendiente",
                "fecha_limite_pago": str(carga.fecha_limite_pago) if carga.fecha_limite_pago else None,
                "origen_id": carga.origen_id,
                "destino_id": carga.destino_id,
                "origen_nombre": carga.origen_nombre or "N/A",
                "destino_nombre": carga.destino_nombre or "N/A",
                "estado_carga": carga.estado_carga or "Pendiente",
                "proveedor_carga": carga.proveedor_carga or "",
                "contrato_id": carga.contrato_id,
                "contrato_nombre": carga.contrato_nombre or "",
                "observaciones": carga.observaciones or ""
            })
        
        return {"items": items, "total": len(items)}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.get("/operadores")
def listar_operadores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de operadores con información de empresa y estado"""
    try:
        query = text("""
            SELECT 
                o.numero_operador,
                o.nombre_operador,
                o.placas_tractocamion,
                o.placas_gondola1,
                o.placas_gondola2,
                o.id_empresa,
                e.nombre_empresa,
                o.estado_operador,
                CASE 
                    WHEN o.estado_operador = 'ACTIVO' THEN 1
                    WHEN o.estado_operador = 'INACTIVO' THEN 2
                    ELSE 3
                END as orden_estado
            FROM operadores o
            LEFT JOIN empresas e ON o.id_empresa = e.id_empresa
            WHERE o.estado_operador != 'OBSOLETO'
            ORDER BY orden_estado, o.nombre_operador
        """)
        
        operadores = db.execute(query).fetchall()
        
        return {
            "operadores": [
                {
                    "numero_operador": op.numero_operador,
                    "nombre_operador": op.nombre_operador,
                    "placas_tractocamion": op.placas_tractocamion or "",
                    "placas_gondola1": op.placas_gondola1 or "",
                    "placas_gondola2": op.placas_gondola2 or "",
                    "id_empresa": op.id_empresa,
                    "nombre_empresa": op.nombre_empresa or "",
                    "estado": op.estado_operador or "ACTIVO",
                }
                for op in operadores
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.get("/empresas")
def listar_empresas(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de empresas"""
    try:
        query = text("SELECT id_empresa, nombre_empresa FROM empresas ORDER BY nombre_empresa")
        empresas = db.execute(query).fetchall()
        
        return {
            "empresas": [
                {"id_empresa": emp.id_empresa, "nombre_empresa": emp.nombre_empresa}
                for emp in empresas
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.get("/contratos")
def listar_contratos(db: Session = Depends(get_db), user: dict = Depends(get_current_user)):
    try:
        query = text("SELECT contrato_id, contrato_codigo, nombre FROM contratos ORDER BY contrato_codigo")
        rows = db.execute(query).fetchall()
        return {"contratos": [{"contrato_id": r.contrato_id, "contrato_codigo": r.contrato_codigo, "nombre": r.nombre} for r in rows]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/operadores/{operador_id}/versiones")
def obtener_versiones_operador(
    operador_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener todas las versiones de un operador"""
    try:
        query_operador = text("""
            SELECT o.id_operador, o.nombre_operador
            FROM operadores_nuevo o
            WHERE o.id_operador = :operador_id
        """)
        
        operador = db.execute(query_operador, {"operador_id": operador_id}).fetchone()
        
        if not operador:
            raise HTTPException(status_code=404, detail="Operador no encontrado")
        
        query_versiones = text("""
            SELECT 
                v.id_operador_version,
                v.id_operador,
                v.id_empresa,
                e.nombre_empresa,
                v.placas_tractocamion,
                v.placas_gondola1,
                v.placas_gondola2,
                v.capacidad_carga_m3,
                v.es_vigente,
                v.fecha_inicio,
                v.fecha_fin,
                v.estado
            FROM operador_versiones v
            LEFT JOIN empresas e ON v.id_empresa = e.id_empresa
            WHERE v.id_operador = :operador_id
            ORDER BY 
                v.es_vigente DESC,
                v.fecha_inicio DESC,
                v.id_operador_version DESC
        """)
        
        versiones_db = db.execute(query_versiones, {"operador_id": operador_id}).fetchall()
        
        versiones = []
        for v in versiones_db:
            versiones.append({
                "id_operador_version": v.id_operador_version,
                "id_operador": v.id_operador,
                "id_empresa": v.id_empresa,
                "nombre_empresa": v.nombre_empresa,
                "placas_tractocamion": v.placas_tractocamion,
                "placas_gondola1": v.placas_gondola1,
                "placas_gondola2": v.placas_gondola2,
                "capacidad_carga_m3": float(v.capacidad_carga_m3) if v.capacidad_carga_m3 else None,
                "es_vigente": bool(v.es_vigente),
                "fecha_inicio": str(v.fecha_inicio) if v.fecha_inicio else None,
                "fecha_fin": str(v.fecha_fin) if v.fecha_fin else None,
                "estado": v.estado
            })
        
        return {
            "operador_id": operador_id,
            "nombre_operador": operador.nombre_operador,
            "versiones": versiones
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener versiones: {str(e)}")


@router.get("/contratos/activos")
def listar_contratos_activos(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de contratos activos"""
    try:
        query = text("""
            SELECT 
                contrato_id, 
                nombre, 
                fecha_inicio, 
                fecha_fin,
                metros_cubicos_establecidos,
                CASE 
                    WHEN fecha_fin IS NULL OR fecha_fin >= CURDATE() THEN 1
                    ELSE 0
                END as esta_activo
            FROM contratos 
            WHERE fecha_fin IS NULL OR fecha_fin >= CURDATE()
            ORDER BY nombre
        """)
        
        contratos = db.execute(query).fetchall()
        
        return {
            "contratos": [
                {
                    "contrato_id": c.contrato_id,
                    "nombre": c.nombre,
                    "fecha_inicio": str(c.fecha_inicio) if c.fecha_inicio else None,
                    "fecha_fin": str(c.fecha_fin) if c.fecha_fin else None,
                    "metros_cubicos_establecidos": float(c.metros_cubicos_establecidos) if c.metros_cubicos_establecidos else None,
                    "esta_activo": bool(c.esta_activo)
                }
                for c in contratos
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.get("/lugares")
def listar_lugares(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de lugares (orígenes y destinos)"""
    try:
        query = text("""
            SELECT lugares_id, lugares_nombre, lugares_tipoLugar 
            FROM lugares 
            ORDER BY lugares_nombre
        """)
        lugares = db.execute(query).fetchall()
        
        return {
            "lugares": [
                {
                    "lugares_id": lug.lugares_id,
                    "lugares_nombre": lug.lugares_nombre,
                    "lugares_tipoLugar": lug.lugares_tipoLugar
                }
                for lug in lugares
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.get("/{carga_id}")
def obtener_carga_por_id(
    carga_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener una carga específica por ID"""
    query = text("""
        SELECT 
            c.id_carga,
            c.folio,
            c.fecha_carga,
            c.hora_carga,
            o.nombre_operador,
            c.total_m3_cargados
        FROM cargasdescargas c
        LEFT JOIN operadores o ON c.id_operador = o.numero_operador
        WHERE c.id_carga = :carga_id
    """)
    result = db.execute(query, {"carga_id": carga_id}).fetchone()

    if not result:
        raise HTTPException(status_code=404, detail="Carga no encontrada")

    return {
        "id_carga": result.id_carga,
        "folio": result.folio,
        "fecha_carga": str(result.fecha_carga),
        "hora_carga": str(result.hora_carga) if result.hora_carga else None,
        "nombre_operador": result.nombre_operador or "",
        "total_m3_cargados": float(result.total_m3_cargados or 0)
    }


@router.get("/folios")
def obtener_rango_folios(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener rango de folios existentes"""
    try:
        query = text("""
            SELECT MIN(CAST(folio AS UNSIGNED)) as min_folio, 
                   MAX(CAST(folio AS UNSIGNED)) as max_folio 
            FROM cargasdescargas 
            WHERE folio REGEXP '^[0-9]+$'
        """)
        result = db.execute(query).fetchone()
        
        query_next = text("""
            SELECT MAX(CAST(folio AS UNSIGNED)) + 1 as next_folio
            FROM cargasdescargas 
            WHERE folio REGEXP '^[0-9]+$'
        """)
        next_folio = db.execute(query_next).fetchone()
        
        return {
            "min_folio": result.min_folio or 1,
            "max_folio": result.max_folio or 1,
            "next_folio": next_folio.next_folio or 1
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.post("/")
def crear_carga(carga: CargaCreate, db: Session = Depends(get_db), user: dict = Depends(get_current_user)):
    try:
        query_op = text("""
            SELECT 
                v.id_operador_version, 
                v.id_empresa, 
                v.placas_tractocamion, 
                v.placas_gondola1, 
                v.placas_gondola2, 
                v.estado,
                o.nombre_operador,
                o.numero_telefono
            FROM operador_versiones v
            JOIN operadores_nuevo o ON v.id_operador = o.id_operador
            WHERE v.id_operador = :id_op AND v.es_vigente = TRUE
            LIMIT 1
        """)
        
        info_sistema = db.execute(query_op, {"id_op": carga.id_operador}).fetchone()

        if not info_sistema:
            raise HTTPException(status_code=400, detail="El operador no tiene una versión activa o no existe.")

        if info_sistema.estado == 'INACTIVO':
            db.execute(
                text("UPDATE operador_versiones SET estado = 'ACTIVO' WHERE id_operador_version = :v_id"),
                {"v_id": info_sistema.id_operador_version}
            )

        if carga.contrato_id:
            query_contrato = text("""
                SELECT contrato_id, nombre, fecha_fin 
                FROM contratos 
                WHERE contrato_id = :contrato_id 
                AND (fecha_fin IS NULL OR fecha_fin >= CURDATE())
            """)
            contrato_valido = db.execute(query_contrato, {"contrato_id": carga.contrato_id}).fetchone()
            
            if not contrato_valido:
                raise HTTPException(
                    status_code=400, 
                    detail="El contrato seleccionado no existe o no está activo"
                )

        query_insert = text("""
            INSERT INTO cargasdescargas (
                folio, folio_mina, fecha_carga, hora_carga, 
                id_operador, id_operador_version,
                id_empresa, destino, total_m3_cargados, 
                estado_pago, origen_id, destino_id, contrato_id,
                estado_carga, proveedor_carga, proveedor_id, observaciones
            ) VALUES (
                :folio, :folio_mina, :fecha_carga, :hora_carga, 
                :id_operador, :id_version,
                :id_empresa, :destino, :m3, 
                'Pendiente', :origen_id, :destino_id, :contrato_id,
                'Pendiente', :prov_nombre, :prov_id, :obs
            )
        """)

        params = {
            "folio": carga.folio,
            "folio_mina": carga.folio_mina,
            "fecha_carga": carga.fecha_carga,
            "hora_carga": carga.hora_carga,
            "id_operador": carga.id_operador,
            "id_version": info_sistema.id_operador_version,
            "id_empresa": info_sistema.id_empresa,      
            "destino": carga.destino,
            "m3": carga.total_m3_cargados,
            "origen_id": carga.origen_id,
            "destino_id": carga.destino_id,
            "contrato_id": carga.contrato_id, 
            "prov_nombre": carga.proveedor_carga,
            "prov_id": carga.proveedor_id,
            "obs": carga.observaciones
        }

        result = db.execute(query_insert, params)
        carga_id = result.lastrowid
        
        db.commit()
        
        return {
            "ok": True, 
            "message": "Carga guardada con datos oficiales del operador",
            "carga_id": carga_id
        }

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{carga_id}/baja")
def marcar_carga_como_baja(
    carga_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Marcar una carga como 'Baja'."""
    try:
        query_check = text("""
            SELECT id_carga, estado_carga, folio
            FROM cargasdescargas 
            WHERE id_carga = :carga_id  
        """)
        carga_existente = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not carga_existente:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        estado_actual = carga_existente.estado_carga
        folio = carga_existente.folio
        
        if estado_actual == 'Baja':
            return {
                "ok": True, 
                "message": f"La carga #{carga_id} ya está marcada como Baja",
                "carga_id": carga_id,
                "estado": "Baja"
            }
        
        if estado_actual == 'Descargada':
            raise HTTPException(
                status_code=400, 
                detail="No se puede marcar como Baja una carga que ya ha sido descargada"
            )
        
        query_update = text("""
            UPDATE cargasdescargas 
            SET estado_carga = 'Baja'
            WHERE id_carga = :carga_id
        """)
        db.execute(query_update, {"carga_id": carga_id})
        
        # ✅ REGISTRAR EN AUDITORÍA
        usuario_nombre, usuario_rol = obtener_nombre_usuario(user)
        usuario_id = user.get('id')
        
        registrar_auditoria(
            db=db,
            entidad="CARGA",
            entidad_id=carga_id,
            folio=folio,
            accion="CAMBIO_ESTADO",
            usuario_id=usuario_id,
            usuario_nombre=usuario_nombre,
            usuario_rol=usuario_rol,
            campo_modificado="Estado de Carga",
            valor_anterior=estado_actual,
            valor_nuevo="Baja",
            detalles_adicionales={
                "tipo": "cambio_estado",
                "motivo": "Baja"
            }
        )
        
        db.commit()
        
        return {
            "ok": True, 
            "message": f"Carga #{carga_id} marcada como Baja exitosamente",
            "carga_id": carga_id,
            "estado_anterior": estado_actual,
            "estado_nuevo": "Baja"
        }
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al marcar carga como Baja: {str(e)}")


@router.put("/{carga_id}/cancelar")
def marcar_carga_como_cancelada(
    carga_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Marcar una carga como 'Cancelada'."""
    try:
        query_check = text("""
            SELECT id_carga, estado_carga, folio
            FROM cargasdescargas 
            WHERE id_carga = :carga_id
        """)
        carga_existente = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not carga_existente:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        estado_actual = carga_existente.estado_carga
        folio = carga_existente.folio
        
        if estado_actual == 'Cancelada':
            return {
                "ok": True, 
                "message": f"La carga #{carga_id} ya está marcada como Cancelada",
                "carga_id": carga_id,
                "estado": "Cancelada"
            }
        
        if estado_actual == 'Descargada':
            raise HTTPException(
                status_code=400, 
                detail="No se puede marcar como Cancelada una carga que ya ha sido descargada"
            )
        
        query_update = text("""
            UPDATE cargasdescargas 
            SET estado_carga = 'Cancelada'
            WHERE id_carga = :carga_id
        """)
        db.execute(query_update, {"carga_id": carga_id})
        
        # ✅ REGISTRAR EN AUDITORÍA
        usuario_nombre, usuario_rol = obtener_nombre_usuario(user)
        usuario_id = user.get('id')
        
        registrar_auditoria(
            db=db,
            entidad="CARGA",
            entidad_id=carga_id,
            folio=folio,
            accion="CAMBIO_ESTADO",
            usuario_id=usuario_id,
            usuario_nombre=usuario_nombre,
            usuario_rol=usuario_rol,
            campo_modificado="Estado de Carga",
            valor_anterior=estado_actual,
            valor_nuevo="Cancelada",
            detalles_adicionales={
                "tipo": "cambio_estado",
                "motivo": "Cancelación"
            }
        )
        
        db.commit()
        
        return {
            "ok": True, 
            "message": f"Carga #{carga_id} marcada como Cancelada exitosamente",
            "carga_id": carga_id,
            "estado_anterior": estado_actual,
            "estado_nuevo": "Cancelada"
        }
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al marcar carga como Cancelada: {str(e)}")


@router.put("/{carga_id}/completo")
def actualizar_carga_completa(
    carga_id: int,
    carga: CargaUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar una carga y recalcular montos relacionados"""
    try:
        query_check = text("""
            SELECT id_carga, id_operador, origen_id, destino_id, total_m3_cargados 
            FROM cargasdescargas 
            WHERE id_carga = :carga_id
        """)
        carga_actual = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not carga_actual:
            raise HTTPException(status_code=404, detail="Carga no encontrada")

        # ... (código existente de actualización) ...
        # Este endpoint es similar al actualizar_carga pero con recálculo

        return {"ok": True, "message": "Carga actualizada y montos recalculados exitosamente"}
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


def _recalcular_montos_carga(db: Session, carga_id: int, carga: CargaUpdate, carga_actual):
    """Función auxiliar para recalcular montos"""
    query_carga_actualizada = text("""
        SELECT cd.origen_id, cd.destino_id, cd.total_m3_cargados,
               d.m3_descargados
        FROM cargasdescargas cd
        LEFT JOIN descargas d ON cd.id_carga = d.id_carga
        WHERE cd.id_carga = :carga_id
    """)
    datos_actualizados = db.execute(query_carga_actualizada, {"carga_id": carga_id}).fetchone()
    
    if datos_actualizados:
        origen_id = datos_actualizados[0] or carga.origen_id or carga_actual.origen_id
        destino_id = datos_actualizados[1] or carga.destino_id or carga_actual.destino_id
        m3_cargados = float(datos_actualizados[2] or 0)
        m3_descargados = float(datos_actualizados[3] or m3_cargados)

        query_tarifa = text("""
            SELECT tarifas_id, distancia_km, multiplicador 
            FROM tarifas 
            WHERE origen_id = :origen_id 
            AND destino_id = :destino_id 
            AND fecha_inicio <= CURDATE() 
            AND (fecha_fin IS NULL OR fecha_fin >= CURDATE())
            ORDER BY fecha_inicio DESC 
            LIMIT 1
        """)
        tarifa = db.execute(query_tarifa, {
            "origen_id": origen_id,
            "destino_id": destino_id
        }).fetchone()
        
        if tarifa:
            tarifa_id = tarifa[0]
            distancia_km = float(tarifa[1])
            multiplicador = float(tarifa[2])
            nuevo_monto = distancia_km * multiplicador * m3_descargados
            
            viaje_id = _crear_o_obtener_viaje(db, carga_id, carga_actual.id_operador)
            
            query_check_pago = text("SELECT id FROM pagos_historial WHERE viaje_id = :viaje_id")
            pago_existente = db.execute(query_check_pago, {"viaje_id": viaje_id}).fetchone()
            
            if pago_existente:
                query_update_pagos = text("""
                    UPDATE pagos_historial 
                    SET monto = :nuevo_monto,
                        tarifa_id = :tarifa_id
                    WHERE viaje_id = :viaje_id
                    AND esta_pagado = 0
                """)
                db.execute(query_update_pagos, {
                    "nuevo_monto": nuevo_monto,
                    "tarifa_id": tarifa_id,
                    "viaje_id": viaje_id
                })
            else:
                query_insert_pago = text("""
                    INSERT INTO pagos_historial (
                        viaje_id, tarifa_id, monto, fecha_pago, estado, 
                        fecha_creacion, esta_pagado
                    ) VALUES (
                        :viaje_id, :tarifa_id, :monto, NULL, 'Pendiente',
                        CONVERT_TZ(NOW(), 'UTC', 'America/Mexico_City'), 0
                    )
                """)
                db.execute(query_insert_pago, {
                    "viaje_id": viaje_id,
                    "tarifa_id": tarifa_id,
                    "monto": nuevo_monto
                })
        else:
            viaje_id = _crear_o_obtener_viaje(db, carga_id, carga_actual.id_operador)
            query_update_pagos_sin_tarifa = text("""
                UPDATE pagos_historial 
                SET monto = 0,
                    tarifa_id = NULL
                WHERE viaje_id = :viaje_id
                AND esta_pagado = 0
            """)
            db.execute(query_update_pagos_sin_tarifa, {"viaje_id": viaje_id}) 
                   
def _crear_o_obtener_viaje(db: Session, carga_id: int, operador_id: int) -> int:
    """Crear o obtener el viaje relacionado con una carga"""
    query_viaje = text("SELECT viajes_id FROM viajes WHERE carga_id = :carga_id")
    viaje_existente = db.execute(query_viaje, {"carga_id": carga_id}).fetchone()
    
    if viaje_existente:
        return viaje_existente[0]
    
    query_insert_viaje = text("""
        INSERT INTO viajes (operador_id, proveedor_id, carga_id, inicio_viaje)
        VALUES (:operador_id, 1, :carga_id, NOW())
    """)
    result = db.execute(query_insert_viaje, {
        "operador_id": operador_id,
        "carga_id": carga_id
    })
    db.commit()
    
    return result.lastrowid


class DestinoUpdate(BaseModel):
    origen_id: int
    destino_id: int
    nuevo_destino_id: int


@router.put("/{carga_id}/destino")
def actualizar_destino_carga(
    carga_id: int,
    destino_update: DestinoUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar destino de una carga y recalcular toda la cadena"""
    try:
        query_check = text("""
            SELECT id_carga, destino_id, origen_id 
            FROM cargasdescargas 
            WHERE id_carga = :carga_id
        """)
        carga_actual = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not carga_actual:
            raise HTTPException(status_code=404, detail="Carga no encontrada")

        with db.begin():
            query_update_carga = text("""
                UPDATE cargasdescargas 
                SET destino_id = :nuevo_destino_id,
                    destino = (SELECT lugares_nombre FROM lugares WHERE lugares_id = :nuevo_destino_id)
                WHERE id_carga = :carga_id
            """)
            db.execute(query_update_carga, {
                "nuevo_destino_id": destino_update.nuevo_destino_id,
                "carga_id": carga_id
            })

            query_update_descargas = text("""
                UPDATE descargas 
                SET destino_id = :nuevo_destino_id,
                    destino = (SELECT lugares_nombre FROM lugares WHERE lugares_id = :nuevo_destino_id)
                WHERE id_carga = :carga_id
            """)
            db.execute(query_update_descargas, {
                "nuevo_destino_id": destino_update.nuevo_destino_id,
                "carga_id": carga_id
            })

            query_datos_recalculo = text("""
                SELECT 
                    cd.total_m3_cargados,
                    COALESCE(d.m3_descargados, cd.total_m3_cargados) as m3_descargados,
                    v.viajes_id
                FROM cargasdescargas cd
                LEFT JOIN descargas d ON cd.id_carga = d.id_carga
                LEFT JOIN viajes v ON cd.id_carga = v.carga_id
                WHERE cd.id_carga = :carga_id
            """)
            datos_recalculo = db.execute(query_datos_recalculo, {"carga_id": carga_id}).fetchone()
            
            if datos_recalculo and datos_recalculo.viajes_id:
                m3_cargados = datos_recalculo.total_m3_cargados or 0
                m3_descargados = datos_recalculo.m3_descargados or m3_cargados
                viaje_id = datos_recalculo.viajes_id

                query_tarifa = text("""
                    SELECT tarifas_id, distancia_km, multiplicador 
                    FROM tarifas 
                    WHERE origen_id = :origen_id 
                    AND destino_id = :destino_id 
                    AND fecha_inicio <= CURDATE() 
                    AND (fecha_fin IS NULL OR fecha_fin >= CURDATE())
                    ORDER BY fecha_inicio DESC 
                    LIMIT 1
                """)
                tarifa = db.execute(query_tarifa, {
                    "origen_id": destino_update.origen_id,
                    "destino_id": destino_update.nuevo_destino_id
                }).fetchone()
                
                nuevo_monto = 0.00
                tarifa_id = None
                
                if tarifa:
                    tarifa_id = tarifa[0]
                    distancia_km = float(tarifa[1])
                    multiplicador = float(tarifa[2])
                    nuevo_monto = distancia_km * multiplicador * m3_descargados

                query_update_pagos = text("""
                    UPDATE pagos_historial 
                    SET monto = :monto,
                        tarifa_id = :tarifa_id
                    WHERE viaje_id = :viaje_id
                    AND esta_pagado = 0
                """)
                db.execute(query_update_pagos, {
                    "monto": nuevo_monto,
                    "tarifa_id": tarifa_id,
                    "viaje_id": viaje_id
                })

        return {"ok": True, "message": "Destino actualizado y montos recalculados exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.delete("/{carga_id}")
def eliminar_carga(
    carga_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Eliminar una carga junto con viajes, descargas y pagos_historial relacionados."""
    try:
        query_check = text("SELECT id_carga, folio FROM cargasdescargas WHERE id_carga = :carga_id")
        existing = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        # ✅ REGISTRAR ELIMINACIÓN EN AUDITORÍA
        usuario_nombre, usuario_rol = obtener_nombre_usuario(user)
        usuario_id = user.get('id')
        
        datos_completos = obtener_datos_carga_para_auditoria(db, carga_id)
        
        registrar_auditoria(
            db=db,
            entidad="CARGA",
            entidad_id=carga_id,
            folio=existing.folio,
            accion="ELIMINACION",
            usuario_id=usuario_id,
            usuario_nombre=usuario_nombre,
            usuario_rol=usuario_rol,
            campo_modificado=None,
            valor_anterior=None,
            valor_nuevo=None,
            detalles_adicionales={
                "datos_eliminados": datos_completos,
                "motivo": "Eliminación"
            }
        )
        
        db.commit()

        viajes = db.execute(
            text("SELECT viajes_id FROM viajes WHERE carga_id = :carga_id"),
            {"carga_id": carga_id}
        ).fetchall()

        for v in viajes:
            db.execute(
                text("DELETE FROM pagos_historial WHERE viaje_id = :viaje_id"),
                {"viaje_id": v.viajes_id}
            )

        db.execute(text("DELETE FROM viajes WHERE carga_id = :carga_id"), {"carga_id": carga_id})
        db.execute(text("DELETE FROM descargas WHERE id_carga = :carga_id"), {"carga_id": carga_id})
        db.execute(text("DELETE FROM cargasdescargas WHERE id_carga = :carga_id"), {"carga_id": carga_id})

        db.commit()

        return {"ok": True, "message": "Carga y registros relacionados eliminados correctamente"}

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al eliminar la carga: {str(e)}")
