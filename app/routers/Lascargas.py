# app/routers/cargas.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional, Dict
from pydantic import BaseModel
from sqlalchemy import text
from datetime import datetime
from fastapi import Query

from ..db import get_db
from ..auth import get_current_user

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
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    id_empresa: int
    destino: str
    total_m3_cargados: float
    origen_id: int
    destino_id: int
    contrato_id: Optional[int] = None
    proveedor_id: Optional[int] = None
    observaciones: Optional[str] = None

class CargaUpdate(BaseModel):
    folio: Optional[str] = None
    folio_mina: Optional[str] = None
    fecha_carga: Optional[str] = None
    hora_carga: Optional[str] = None
    id_operador: Optional[int] = None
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

class CargasList(BaseModel):
    items: List[CargaOut]
    total: int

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
    
    # Buscar empresa del operador
    query = text("SELECT id_empresa FROM operadores WHERE numero_operador = :id_operador")
    result = db.execute(query, {"id_operador": id_operador}).fetchone()
    
    if result and result[0]:
        return result[0]
    
    raise HTTPException(status_code=400, detail="No se pudo determinar la empresa")

def _to_time_hhmmss(hora: Optional[str]) -> Optional[str]:
    """Convertir hora a formato HH:MM:SS"""
    if not hora:
        return None
    
    try:
        # Intentar parsear diferentes formatos de hora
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

@router.put("/{carga_id}")
def actualizar_carga(
    carga_id: int,
    carga: CargaUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar una carga - endpoint simple para el frontend"""
    try:
        # Verificar si la carga existe
        query_check = text("SELECT id_carga FROM cargasdescargas WHERE id_carga = :carga_id")
        existing = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        # Obtener datos actuales de la carga
        query_actual = text("""
            SELECT id_operador, origen_id, destino_id, total_m3_cargados
            FROM cargasdescargas 
            WHERE id_carga = :carga_id
        """)
        carga_actual = db.execute(query_actual, {"carga_id": carga_id}).fetchone()

        # Construir la consulta de actualización dinámicamente
        update_fields = []
        params = {"carga_id": carga_id}
        
        if carga.folio is not None:
            update_fields.append("folio = :folio")
            params["folio"] = carga.folio
            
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
            
        if carga.id_operador is not None:
            update_fields.append("id_operador = :id_operador")
            params["id_operador"] = carga.id_operador
            
            # Obtener nombre del operador
            query_operador = text("SELECT nombre_operador FROM operadores WHERE numero_operador = :id_operador")
            operador = db.execute(query_operador, {"id_operador": carga.id_operador}).fetchone()
            if operador:
                update_fields.append("nombre_operador = :nombre_operador")
                params["nombre_operador"] = operador[0]
            
        if carga.placas_tractocamion is not None:
            update_fields.append("placas_tractocamion = :placas_tractocamion")
            params["placas_tractocamion"] = carga.placas_tractocamion
            
        if carga.placas_gondola1 is not None:
            update_fields.append("placas_gondola1 = :placas_gondola1")
            params["placas_gondola1"] = carga.placas_gondola1
            
        if carga.placas_gondola2 is not None:
            update_fields.append("placas_gondola2 = :placas_gondola2")
            params["placas_gondola2"] = carga.placas_gondola2
            
        if carga.id_empresa is not None:
            update_fields.append("id_empresa = :id_empresa")
            params["id_empresa"] = carga.id_empresa
            
        if carga.destino is not None:
            update_fields.append("destino = :destino")
            params["destino"] = carga.destino
            
        if carga.total_m3_cargados is not None:
            update_fields.append("total_m3_cargados = :total_m3_cargados")
            params["total_m3_cargados"] = float(carga.total_m3_cargados)
            
        if carga.origen_id is not None:
            update_fields.append("origen_id = :origen_id")
            params["origen_id"] = carga.origen_id
            
        if carga.destino_id is not None:
            update_fields.append("destino_id = :destino_id")
            params["destino_id"] = carga.destino_id
        
        if carga.proveedor_id is not None:
            update_fields.append("proveedor_id = :proveedor_id")
            params["proveedor_id"] = carga.proveedor_id
            
            # Obtener nombre del proveedor y actualizar columna temporal
            query_proveedor = text("SELECT proveedor_nombre FROM proveedores WHERE proveedor_id = :proveedor_id")
            proveedor = db.execute(query_proveedor, {"proveedor_id": carga.proveedor_id}).fetchone()
            if proveedor:
                update_fields.append("proveedor_carga = :nombre_proveedor")
                params["nombre_proveedor"] = proveedor[0]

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
        db.commit()
        
        # Actualizar descargas relacionadas si es necesario
        try:
            if carga.destino_id is not None or carga.origen_id is not None:
                # Verificar si existe descarga relacionada
                query_check_descarga = text("""
                    SELECT id_descarga FROM descargas WHERE id_carga = :carga_id
                """)
                descarga_existente = db.execute(query_check_descarga, {"carga_id": carga_id}).fetchone()
                
                if descarga_existente:
                    update_descarga_fields = []
                    descarga_params = {"carga_id": carga_id}
                    
                    # Actualizar destino en descargas
                    if carga.destino_id is not None:
                        update_descarga_fields.append("destino_id = :destino_id")
                        descarga_params["destino_id"] = carga.destino_id
                    
                    # Actualizar origen en descargas  
                    if carga.origen_id is not None:
                        update_descarga_fields.append("origen_id = :origen_id")
                        descarga_params["origen_id"] = carga.origen_id
                    
                    if update_descarga_fields:
                        query_update_descarga = text(f"""
                            UPDATE descargas 
                            SET {', '.join(update_descarga_fields)}
                            WHERE id_carga = :carga_id
                        """)
                        db.execute(query_update_descarga, descarga_params)
                        db.commit()
            
            return {"ok": True, "message": "Carga actualizada exitosamente"}
            
        except Exception as e:
            db.rollback()
            raise HTTPException(status_code=500, detail=f"Error sincronizando descargas: {str(e)}")
        
    except HTTPException:
        db.rollback()
        raise

@router.put("/{carga_id}/estado")
def actualizar_estado_carga(
    carga_id: int,
    estado_update: EstadoCargaUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar el estado de una carga (Pendiente, Cancelada, Descargada)"""
    try:
        # Verificar si la carga existe
        query_check = text("""
            SELECT id_carga, estado_carga 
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
        
        db.commit()
        
        return {
            "ok": True, 
            "message": f"Estado actualizado de '{estado_actual}' a '{nuevo_estado}'",
            "carga_id": carga_id,
            "estado_anterior": estado_actual,
            "estado_nuevo": nuevo_estado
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
        # Consulta base
        base_query = """
            SELECT 
                c.id_carga,
                c.folio,
                c.folio_mina,
                DATE(c.fecha_carga) as fecha_carga,
                c.hora_carga,
                c.id_operador,
                o.nombre_operador,
                o.numero_telefono,
                o.placas_tractocamion,
                o.placas_gondola1,
                o.placas_gondola2,
                o.id_empresa,
                e.nombre_empresa,
                c.destino,
                c.total_m3_cargados,
                c.estado_pago,
                c.fecha_limite_pago,
                c.origen_id,
                c.estado_carga,
                c.destino_id,
                lo.lugares_nombre as origen_nombre,
                ld.lugares_nombre as destino_nombre,
                p.proveedor_nombre as proveedor_carga,
                c.observaciones
            FROM cargasdescargas c
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            LEFT JOIN empresas e ON c.id_empresa = e.id_empresa
            LEFT JOIN lugares lo ON c.origen_id = lo.lugares_id
            LEFT JOIN lugares ld ON c.destino_id = ld.lugares_id
            LEFT JOIN proveedores p ON c.proveedor_id = p.proveedor_id
            WHERE 1=1
        """
        
        params = {}
        
        # Agregar filtro por contrato
        if contrato_id:
            base_query += " AND c.contrato_id = :contrato_id"
            params["contrato_id"] = contrato_id
        
        # Agregar filtro por observaciones
        if observaciones_filtro:
            if observaciones_filtro.lower() == 'con':
                base_query += " AND (c.observaciones IS NOT NULL AND c.observaciones != '')"
            elif observaciones_filtro.lower() == 'sin':
                base_query += " AND (c.observaciones IS NULL OR c.observaciones = '')"
            else:
                base_query += " AND c.observaciones LIKE :obs_filter"
                params["obs_filter"] = f"%{observaciones_filtro}%"
        
        # Ordenar resultados
        base_query += " ORDER BY c.fecha_carga DESC, c.id_carga DESC"
        
        # Ejecutar consulta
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
            ORDER BY orden_estado, o.nombre_operador
        """)
        
        operadores = db.execute(query).fetchall()
        
        return {
            "operadores": [
                {
                    "numero_operador": op.numero_operador,
                    "nombre_operador": op.nombre_operador,
                    "placas_tractocamion": op.placas_tractocamion,
                    "placas_gondola1": op.placas_gondola1,
                    "placas_gondola2": op.placas_gondola2,
                    "id_empresa": op.id_empresa,
                    "nombre_empresa": op.nombre_empresa,
                    "estado": op.estado_operador or "ACTIVO" 
                }
                for op in operadores
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    
@router.get("/empresas")  # ✅ SIN carga_id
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

@router.get("/lugares")  # ✅ SIN carga_id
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
        
        # Obtener el siguiente folio disponible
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
def crear_carga(
    carga: CargaCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Crear nueva carga"""
    try:
        # Verificar si el folio ya existe
        query_check = text("SELECT id_carga FROM cargasdescargas WHERE folio = :folio")
        existing = db.execute(query_check, {"folio": carga.folio}).fetchone()
        
        if existing:
            raise HTTPException(status_code=400, detail="El folio ya existe")
        
        # Obtener información del operador y verificar estado
        query_operador = text("""
            SELECT nombre_operador, estado_operador 
            FROM operadores 
            WHERE numero_operador = :id_operador
        """)
        operador = db.execute(query_operador, {"id_operador": carga.id_operador}).fetchone()
        
        if not operador:
            raise HTTPException(status_code=404, detail="Operador no encontrado")
        
        nombre_operador = operador[0]
        estado_operador = operador[1]
        
        # ✅ Si el operador está INACTIVO, marcarlo como ACTIVO
        if estado_operador == 'INACTIVO':
            query_activar_operador = text("""
                UPDATE operador_versiones 
                SET estado = 'ACTIVO' 
                WHERE id_operador = :id_operador AND fecha_fin IS NULL
            """)
            db.execute(query_activar_operador, {"id_operador": carga.id_operador})
        
        # ✅ Obtener nombres de origen y destino desde la tabla lugares
        query_origen = text("SELECT lugares_nombre FROM lugares WHERE lugares_id = :origen_id")
        origen_nombre = db.execute(query_origen, {"origen_id": carga.origen_id}).fetchone()
        
        query_destino = text("SELECT lugares_nombre FROM lugares WHERE lugares_id = :destino_id")
        destino_nombre = db.execute(query_destino, {"destino_id": carga.destino_id}).fetchone()
        
        nombre_proveedor = ""
        if carga.proveedor_id:
            query_proveedor = text("SELECT proveedor_nombre FROM proveedores WHERE proveedor_id = :proveedor_id")
            proveedor_result = db.execute(query_proveedor, {"proveedor_id": carga.proveedor_id}).fetchone()
        if proveedor_result:
            nombre_proveedor = proveedor_result[0]

        query_insert = text("""
            INSERT INTO cargasdescargas (
            folio, folio_mina,fecha_carga, hora_carga, id_operador, nombre_operador,
            placas_tractocamion, placas_gondola1, placas_gondola2, 
            id_empresa, destino, total_m3_cargados, origen_id, destino_id, estado_pago, contrato_id, proveedor_id, proveedor_carga, observaciones
            ) VALUES (
            :folio, :folio_mina, :fecha_carga, :hora_carga, :id_operador, :nombre_operador,
            :placas_tractocamion, :placas_gondola1, :placas_gondola2,
            :id_empresa, :destino, :total_m3_cargados, :origen_id, :destino_id, 'Pendiente', :contrato_id, :proveedor_id, :proveedor_carga, :observaciones
            )
        """)
        
        db.execute(query_insert, {
            "folio": carga.folio,
            "fecha_carga": carga.fecha_carga,
            "folio_mina": carga.folio_mina,
            "hora_carga": carga.hora_carga,
            "id_operador": carga.id_operador,
            "nombre_operador": nombre_operador,
            "placas_tractocamion": carga.placas_tractocamion,
            "placas_gondola1": carga.placas_gondola1,
            "placas_gondola2": carga.placas_gondola2,
            "id_empresa": carga.id_empresa,
            "destino": destino_nombre[0] if destino_nombre else "N/A",
            "total_m3_cargados": carga.total_m3_cargados,
            "origen_id": carga.origen_id, 
            "destino_id": carga.destino_id, 
            "contrato_id": carga.contrato_id,
            "proveedor_id": carga.proveedor_id,
            "proveedor_carga": nombre_proveedor,
            "observaciones": carga.observaciones
        })
        
        db.commit()
        
        return {
            "ok": True, 
            "message": "Carga creada exitosamente",
            "operador_reactivado": estado_operador == 'INACTIVO'
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    
@router.put("/{carga_id}/completo")
def actualizar_carga_completa(
    carga_id: int,
    carga: CargaUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar una carga y recalcular montos relacionados"""
    try:
        # Verificar si la carga existe
        query_check = text("""
            SELECT id_carga, id_operador, origen_id, destino_id, total_m3_cargados 
            FROM cargasdescargas 
            WHERE id_carga = :carga_id
        """)
        carga_actual = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not carga_actual:
            raise HTTPException(status_code=404, detail="Carga no encontrada")

        # 1. Actualizar la carga principal
        update_fields = []
        params = {"carga_id": carga_id}
        
        if carga.folio is not None:
            update_fields.append("folio = :folio")
            params["folio"] = carga.folio
            
        if carga.fecha_carga is not None:
            update_fields.append("fecha_carga = :fecha_carga")
            params["fecha_carga"] = carga.fecha_carga
            
        if carga.hora_carga is not None:
            update_fields.append("hora_carga = :hora_carga")
            params["hora_carga"] = carga.hora_carga
            
        if carga.observaciones is not None:
            update_fields.append("observaciones = :observaciones")
            params["observaciones"] = carga.observaciones
    
        if carga.id_operador is not None:
            update_fields.append("id_operador = :id_operador")
            params["id_operador"] = carga.id_operador
            
            # Obtener datos del operador
            query_operador_info = text("""
                SELECT nombre_operador, placas_tractocamion, placas_gondola1, placas_gondola2, id_empresa 
                FROM operadores WHERE numero_operador = :id_operador
            """)
            operador_info = db.execute(query_operador_info, {"id_operador": carga.id_operador}).fetchone()
            
            if operador_info:
                update_fields.append("nombre_operador = :nombre_operador")
                params["nombre_operador"] = operador_info[0]
                
                if carga.placas_tractocamion is None:
                    update_fields.append("placas_tractocamion = :placas_tractocamion")
                    params["placas_tractocamion"] = operador_info[1]
                    
                if carga.placas_gondola1 is None:
                    update_fields.append("placas_gondola1 = :placas_gondola1")
                    params["placas_gondola1"] = operador_info[2]
                    
                if carga.placas_gondola2 is None:
                    update_fields.append("placas_gondola2 = :placas_gondola2")
                    params["placas_gondola2"] = operador_info[3]
                
                if carga.id_empresa is None:
                    update_fields.append("id_empresa = :id_empresa")
                    params["id_empresa"] = operador_info[4]
            
        if carga.placas_tractocamion is not None:
            update_fields.append("placas_tractocamion = :placas_tractocamion")
            params["placas_tractocamion"] = carga.placas_tractocamion
            
        if carga.placas_gondola1 is not None:
            update_fields.append("placas_gondola1 = :placas_gondola1")
            params["placas_gondola1"] = carga.placas_gondola1
            
        if carga.placas_gondola2 is not None:
            update_fields.append("placas_gondola2 = :placas_gondola2")
            params["placas_gondola2"] = carga.placas_gondola2
            
        if carga.id_empresa is not None:
            update_fields.append("id_empresa = :id_empresa")
            params["id_empresa"] = carga.id_empresa
            
        if carga.destino is not None:
            update_fields.append("destino = :destino")
            params["destino"] = carga.destino
            
        if carga.total_m3_cargados is not None:
            update_fields.append("total_m3_cargados = :total_m3_cargados")
            params["total_m3_cargados"] = float(carga.total_m3_cargados)
            
        # Manejar origen_id
        origen_actualizado = False
        if carga.origen_id is not None:
            update_fields.append("origen_id = :origen_id")
            params["origen_id"] = carga.origen_id
            origen_actualizado = True
            
        # Manejar destino_id
        destino_actualizado = False
        if carga.destino_id is not None:
            update_fields.append("destino_id = :destino_id")
            params["destino_id"] = carga.destino_id
            destino_actualizado = True
            
            # Obtener nombre del destino
            query_destino_nombre = text("SELECT lugares_nombre FROM lugares WHERE lugares_id = :destino_id")
            destino_nombre = db.execute(query_destino_nombre, {"destino_id": carga.destino_id}).fetchone()
            if destino_nombre and carga.destino is None:
                update_fields.append("destino = :destino_nombre")
                params["destino_nombre"] = destino_nombre[0]

        # Ejecutar todas las actualizaciones en una sola transacción
        if update_fields:
            query_update = text(f"""
                UPDATE cargasdescargas 
                SET {', '.join(update_fields)}
                WHERE id_carga = :carga_id
            """)
            db.execute(query_update, params)

        # 2. Actualizar descarga si existe
        if destino_actualizado or origen_actualizado:
            query_check_descarga = text("""
                SELECT id_descarga FROM descargas WHERE id_carga = :carga_id
            """)
            descarga_existente = db.execute(query_check_descarga, {"carga_id": carga_id}).fetchone()
            
            if descarga_existente:
                update_descarga_fields = []
                descarga_params = {"carga_id": carga_id}
                
                # Actualizar destino en descargas
                if destino_actualizado:
                    update_descarga_fields.append("destino_id = :destino_id")
                    descarga_params["destino_id"] = carga.destino_id
                    
                    if destino_nombre:
                        update_descarga_fields.append("destino = :destino_nombre")
                        descarga_params["destino_nombre"] = destino_nombre[0]
                
                # Actualizar origen en descargas si existe la columna
                if origen_actualizado:
                    # Verificar si existe la columna origen_id en descargas
                    try:
                        query_check_columna = text("""
                            SELECT COUNT(*) FROM information_schema.columns 
                            WHERE table_schema = DATABASE() 
                            AND table_name = 'descargas' 
                            AND column_name = 'origen_id'
                        """)
                        columna_existe = db.execute(query_check_columna).scalar()
                        
                        if columna_existe:
                            update_descarga_fields.append("origen_id = :origen_id")
                            descarga_params["origen_id"] = carga.origen_id
                    except:
                        pass
                
                if update_descarga_fields:
                    query_update_descarga = text(f"""
                        UPDATE descargas 
                        SET {', '.join(update_descarga_fields)}
                        WHERE id_carga = :carga_id
                    """)
                    db.execute(query_update_descarga, descarga_params)

        # 3. Actualizar viajes si cambió el operador
        if carga.id_operador is not None:
            query_update_viajes = text("""
                UPDATE viajes 
                SET operador_id = :nuevo_operador_id
                WHERE carga_id = :carga_id
            """)
            db.execute(query_update_viajes, {
                "nuevo_operador_id": carga.id_operador,
                "carga_id": carga_id
            })

        # 4. Recalcular montos si es necesario
        cambios_recalculo = (
            carga.origen_id is not None or 
            carga.destino_id is not None or 
            carga.total_m3_cargados is not None
        )
        
        if cambios_recalculo:
            _recalcular_montos_carga(db, carga_id, carga, carga_actual)

        # Hacer commit de todas las operaciones
        db.commit()

        return {"ok": True, "message": "Carga actualizada y montos recalculados exitosamente"}
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    
def _recalcular_montos_carga(db: Session, carga_id: int, carga: CargaUpdate, carga_actual):
    """Función auxiliar para recalcular montos"""
    # Obtener datos actualizados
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

        # Buscar tarifa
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
            
            # Actualizar o crear pago_historial
            query_check_pago = text("""
                SELECT id FROM pagos_historial 
                WHERE viaje_id = :viaje_id
            """)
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
                        NOW(), 0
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
    # Verificar si ya existe un viaje
    query_viaje = text("SELECT viajes_id FROM viajes WHERE carga_id = :carga_id")
    viaje_existente = db.execute(query_viaje, {"carga_id": carga_id}).fetchone()
    
    if viaje_existente:
        return viaje_existente[0]
    
    # Si no existe, crear uno nuevo
    query_insert_viaje = text("""
        INSERT INTO viajes (operador_id, proveedor_id, carga_id, inicio_viaje)
        VALUES (:operador_id, 1, :carga_id, NOW())
    """)
    result = db.execute(query_insert_viaje, {
        "operador_id": operador_id,
        "carga_id": carga_id
    })
    db.commit()
    
    # Obtener el ID del viaje creado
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
        # Verificar si la carga existe
        query_check = text("""
            SELECT id_carga, destino_id, origen_id 
            FROM cargasdescargas 
            WHERE id_carga = :carga_id
        """)
        carga_actual = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not carga_actual:
            raise HTTPException(status_code=404, detail="Carga no encontrada")

        with db.begin():
            # 1. Actualizar destino en cargasdescargas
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

            # 2. Actualizar destino en descargas si existe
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

            # 3. Obtener datos para recalcular montos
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

                # 4. Buscar nueva tarifa con el nuevo destino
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

                # 5. Actualizar pagos_historial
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
        # 1️⃣ Verificar si la carga existe
        query_check = text("SELECT id_carga FROM cargasdescargas WHERE id_carga = :carga_id")
        existing = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Carga no encontrada")

        # 2️⃣ Obtener los viajes relacionados
        viajes = db.execute(
            text("SELECT viajes_id FROM viajes WHERE carga_id = :carga_id"),
            {"carga_id": carga_id}
        ).fetchall()

        # 3️⃣ Eliminar pagos_historial asociados a esos viajes
        for v in viajes:
            db.execute(
                text("DELETE FROM pagos_historial WHERE viaje_id = :viaje_id"),
                {"viaje_id": v.viajes_id}
            )

        # 4️⃣ Eliminar viajes relacionados
        db.execute(text("DELETE FROM viajes WHERE carga_id = :carga_id"), {"carga_id": carga_id})

        # 5️⃣ Eliminar descargas relacionadas
        db.execute(text("DELETE FROM descargas WHERE id_carga = :carga_id"), {"carga_id": carga_id})

        # 6️⃣ Finalmente eliminar la carga
        db.execute(text("DELETE FROM cargasdescargas WHERE id_carga = :carga_id"), {"carga_id": carga_id})

        # 7️⃣ Confirmar todos los cambios
        db.commit()

        return {"ok": True, "message": "Carga y registros relacionados eliminados correctamente"}

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al eliminar la carga: {str(e)}")
