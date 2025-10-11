# app/routers/cargas.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional, Dict
from pydantic import BaseModel
from sqlalchemy import text
from datetime import datetime

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/lascargas", tags=["lascargas"])

# ====== Modelos ======
class CargaOut(BaseModel):
    id_carga: int
    folio: str
    fecha_carga: str
    hora_carga: Optional[str] = None
    id_operador: int
    nombre_operador: str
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

class CargaCreate(BaseModel):
    folio: str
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

class CargaUpdate(BaseModel):
    folio: Optional[str] = None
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

@router.get("/", response_model=CargasList)
def listar_cargas(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener todas las cargas"""
    try:
        query = text("""
            SELECT 
                c.id_carga,
                c.folio,
                c.fecha_carga,
                c.hora_carga,
                c.id_operador,
                o.nombre_operador,
                c.placas_tractocamion,
                c.placas_gondola1,
                c.placas_gondola2,
                c.id_empresa,
                e.nombre_empresa,
                c.destino,
                c.total_m3_cargados,
                c.estado_pago,
                c.fecha_limite_pago,
                c.origen_id,
                c.destino_id,
                lo.lugares_nombre as origen_nombre,
                ld.lugares_nombre as destino_nombre
            FROM cargasdescargas c
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            LEFT JOIN empresas e ON c.id_empresa = e.id_empresa
            LEFT JOIN lugares lo ON c.origen_id = lo.lugares_id
            LEFT JOIN lugares ld ON c.destino_id = ld.lugares_id
            ORDER BY c.fecha_carga DESC, c.id_carga DESC
        """)
        
        cargas = db.execute(query).fetchall()
        
        items = []
        for carga in cargas:
            items.append({
                "id_carga": carga.id_carga,
                "folio": carga.folio,
                "fecha_carga": str(carga.fecha_carga),
                "hora_carga": str(carga.hora_carga) if carga.hora_carga else None,
                "id_operador": carga.id_operador,
                "nombre_operador": carga.nombre_operador or "N/A",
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
                "destino_nombre": carga.destino_nombre or "N/A"
            })
        
        return {"items": items, "total": len(items)}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

# En app/routers/cargas.py, modifica el endpoint de operadores:
@router.get("/operadores")
def listar_operadores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de operadores con información de empresa"""
    try:
        query = text("""
            SELECT 
                o.numero_operador,
                o.nombre_operador,
                o.placas_tractocamion,
                o.placas_gondola1,
                o.placas_gondola2,
                o.id_empresa,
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
                    "placas_tractocamion": op.placas_tractocamion,
                    "placas_gondola1": op.placas_gondola1,
                    "placas_gondola2": op.placas_gondola2,
                    "id_empresa": op.id_empresa,
                    "nombre_empresa": op.nombre_empresa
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
            ORDER BY lugares_tipoLugar, lugares_nombre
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
        
        # Obtener nombre del operador
        query_operador = text("SELECT nombre_operador FROM operadores WHERE numero_operador = :id_operador")
        operador = db.execute(query_operador, {"id_operador": carga.id_operador}).fetchone()
        
        # Insertar nueva carga
        query_insert = text("""
            INSERT INTO cargasdescargas (
                folio, fecha_carga, hora_carga, id_operador, nombre_operador,
                placas_tractocamion, placas_gondola1, placas_gondola2, 
                id_empresa, destino, total_m3_cargados, origen_id, destino_id, estado_pago
            ) VALUES (
                :folio, :fecha_carga, :hora_carga, :id_operador, :nombre_operador,
                :placas_tractocamion, :placas_gondola1, :placas_gondola2, 
                :id_empresa, :destino, :total_m3_cargados, :origen_id, :destino_id, 'Pendiente'
            )
        """)
        
        db.execute(query_insert, {
            "folio": carga.folio,
            "fecha_carga": carga.fecha_carga,
            "hora_carga": carga.hora_carga,
            "id_operador": carga.id_operador,
            "nombre_operador": operador[0] if operador else "N/A",
            "placas_tractocamion": carga.placas_tractocamion,
            "placas_gondola1": carga.placas_gondola1,
            "placas_gondola2": carga.placas_gondola2,
            "id_empresa": carga.id_empresa,
            "destino": carga.destino,
            "total_m3_cargados": carga.total_m3_cargados,
            "origen_id": carga.origen_id,
            "destino_id": carga.destino_id
        })
        
        db.commit()
        
        return {"ok": True, "message": "Carga creada exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.put("/{carga_id}")
def actualizar_carga(
    carga_id: int,
    carga: CargaUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar una carga y sincronizar tablas relacionadas"""
    try:
        # Verificar si la carga existe
        query_check = text("SELECT id_carga FROM cargasdescargas WHERE id_carga = :carga_id")
        existing = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        # Obtener datos actuales para comparar
        query_actual = text("""
            SELECT id_operador, origen_id, destino_id, estado_pago 
            FROM cargasdescargas 
            WHERE id_carga = :carga_id
        """)
        datos_actuales = db.execute(query_actual, {"carga_id": carga_id}).fetchone()
        
        # Construir dinámicamente el UPDATE
        update_fields = []
        params = {"carga_id": carga_id}
        cambios_relevantes = False
        
        # ... (el resto de campos igual que antes)
        
        if carga.id_operador is not None:
            if datos_actuales and carga.id_operador != datos_actuales[0]:
                cambios_relevantes = True  # ✅ Marcar que hay cambios que afectan otras tablas
            update_fields.append("id_operador = :id_operador")
            params["id_operador"] = carga.id_operador
            
            # Actualizar también el nombre del operador
            query_operador = text("SELECT nombre_operador FROM operadores WHERE numero_operador = :id_operador")
            operador = db.execute(query_operador, {"id_operador": carga.id_operador}).fetchone()
            if operador:
                update_fields.append("nombre_operador = :nombre_operador")
                params["nombre_operador"] = operador[0]
        
        if carga.origen_id is not None:
            if datos_actuales and carga.origen_id != datos_actuales[1]:
                cambios_relevantes = True
            update_fields.append("origen_id = :origen_id")
            params["origen_id"] = carga.origen_id
        
        if carga.destino_id is not None:
            if datos_actuales and carga.destino_id != datos_actuales[2]:
                cambios_relevantes = True
            update_fields.append("destino_id = :destino_id")
            params["destino_id"] = carga.destino_id
        
        if not update_fields:
            raise HTTPException(status_code=400, detail="No se proporcionaron campos para actualizar")
        
        # ✅ EJECUTAR EN TRANSACCIÓN CON SINCRONIZACIÓN
        with db.begin():
            # 1. Actualizar la carga principal (disparará triggers)
            query_update = text(f"""
                UPDATE cargasdescargas 
                SET {', '.join(update_fields)}
                WHERE id_carga = :carga_id
            """)
            
            result = db.execute(query_update, params)
            
            if result.rowcount == 0:
                raise HTTPException(status_code=404, detail="Carga no encontrada")
            
            # 2. SINCRONIZACIÓN MANUAL ADICIONAL (si es necesaria)
            if cambios_relevantes:
                # Actualizar viajes si cambió el operador
                if carga.id_operador is not None and datos_actuales and carga.id_operador != datos_actuales[0]:
                    query_update_viajes = text("""
                        UPDATE viajes 
                        SET operador_id = :nuevo_operador
                        WHERE carga_id = :carga_id
                    """)
                    db.execute(query_update_viajes, {
                        "nuevo_operador": carga.id_operador,
                        "carga_id": carga_id
                    })
                
                # Los cambios de origen/destino ya los manejan los triggers
                # para recalcular pagos_historial
            
            # 3. Forzar recálculo de estados de pago si cambió algo relevante
            if cambios_relevantes:
                query_recalcular_pagos = text("""
                    UPDATE pagos_historial ph
                    JOIN viajes v ON ph.viaje_id = v.viajes_id
                    SET ph.estado = :estado_pago
                    WHERE v.carga_id = :carga_id
                    AND ph.esta_pagado = 0
                """)
                db.execute(query_recalcular_pagos, {
                    "estado_pago": "Pendiente",  # O el estado que corresponda
                    "carga_id": carga_id
                })
        
        return {"ok": True, "message": "Carga actualizada y sincronizada exitosamente"}
        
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
    """Eliminar una carga con verificación completa de integridad"""
    try:
        # Verificar si existe
        query_check = text("SELECT id_carga FROM cargasdescargas WHERE id_carga = :carga_id")
        existing = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        # ✅ VERIFICACIÓN COMPLETA DE RELACIONES
        relaciones = []
        
        # 1. Verificar descargas
        query_descargas = text("SELECT COUNT(*) FROM descargas WHERE id_carga = :carga_id")
        count_descargas = db.execute(query_descargas, {"carga_id": carga_id}).scalar()
        if count_descargas > 0:
            relaciones.append(f"{count_descargas} descarga(s)")
        
        # 2. Verificar viajes
        query_viajes = text("SELECT COUNT(*) FROM viajes WHERE carga_id = :carga_id")
        count_viajes = db.execute(query_viajes, {"carga_id": carga_id}).scalar()
        if count_viajes > 0:
            relaciones.append(f"{count_viajes} viaje(s)")
        
        # 3. Verificar pagos_historial (a través de viajes)
        query_pagos = text("""
            SELECT COUNT(*) FROM pagos_historial ph
            JOIN viajes v ON ph.viaje_id = v.viajes_id
            WHERE v.carga_id = :carga_id
        """)
        count_pagos = db.execute(query_pagos, {"carga_id": carga_id}).scalar()
        if count_pagos > 0:
            relaciones.append(f"{count_pagos} pago(s) historial")
        
        # Si hay relaciones, no permitir eliminación
        if relaciones:
            raise HTTPException(
                status_code=400, 
                detail=f"No se puede eliminar la carga porque tiene: {', '.join(relaciones)}"
            )
        
        # ✅ ELIMINACIÓN EN CASCADA SEGURA
        # Iniciar transacción para eliminar en orden correcto
        with db.begin():
            # 1. Primero eliminar registros en otras tablas que referencien esta carga
            # (Si tuvieras alguna tabla adicional)
            
            # 2. Finalmente eliminar la carga
            query_delete = text("DELETE FROM cargasdescargas WHERE id_carga = :carga_id")
            result = db.execute(query_delete, {"carga_id": carga_id})
            
            if result.rowcount == 0:
                raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        return {"ok": True, "message": "Carga eliminada exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
