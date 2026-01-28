# app/routers/pagos.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/pagos", tags=["pagos"])

# ====== Modelos ======
class PagoOut(BaseModel):
    id: int
    folio: str
    operador: str
    empresa: str
    proveedor: str
    fecha_creacion: str
    fecha_carga: str 
    fecha_pago: Optional[str] = None
    monto: float
    estado: str
    esta_pagado: bool 
    m3_descargados: float
    m3_descargados_g1: float
    m3_descargados_g2: float
    destino: str 
    origen: str
    numero_fila: int  
    observaciones: Optional[str] = None
    
class PagosList(BaseModel):
    items: List[PagoOut]
    total: int

class PagoUpdate(BaseModel):
    fecha_pago: str
    observaciones: Optional[str] = None
    
class ActualizarM3Request(BaseModel):
    m3_descargados: float
    m3_descargados_g1: Optional[float] = None
    m3_descargados_g2: Optional[float] = None
    observaciones: Optional[str] = None

class PagosMultiplesCreate(BaseModel):
    pago_ids: List[int]
    fecha_pago: str
    referencia: Optional[str] = None
    
class PagosList(BaseModel):
    items: List[PagoOut]
    total: int
    total_general: float
    total_pagado: float
    total_pendiente: float
# ====== Endpoints ======
@router.get("/", response_model=PagosList)
def listar_pagos(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        db.execute(text("SELECT NOW()")).fetchone()
        print("BASE ACTUAL:", db.execute(text("SELECT DATABASE()")).fetchone())
        print("🔍 DEBUG: Iniciando listar_pagos")
        
        # ✅ QUERY ACTUALIZADO - Incluir fecha_carga
        query = text("""
        SELECT 
            ph.id,
            COALESCE(c.folio, 'SIN-FOLIO') as folio,
            COALESCE(op.nombre_operador, 'N/A') as operador,
            COALESCE(emp.nombre_empresa, 'N/A') as empresa,
            COALESCE(prov.proveedor_nombre, 'N/A') as proveedor,
            ph.fecha_creacion,
            c.fecha_carga,
            ph.fecha_pago,
            ph.monto,
            ph.estado,
            COALESCE(ph.esta_pagado, FALSE) as esta_pagado,
            COALESCE(d.m3_descargados, 0) as m3_descargados,
            COALESCE(d.m3_descargados_g1, 0) as m3_descargados_g1,
            COALESCE(d.m3_descargados_g2, 0) as m3_descargados_g2,
            COALESCE(ld.lugares_nombre, d.destino, 'N/A') as destino,
            COALESCE(lo.lugares_nombre, 'N/A') as origen,
            c.observaciones
        FROM pagos_historial ph
        LEFT JOIN viajes v 
            ON ph.viaje_id = v.viajes_id
        LEFT JOIN cargasdescargas c 
            ON v.carga_id = c.id_carga
        LEFT JOIN operadores_nuevo op 
            ON c.id_operador = op.id_operador
        LEFT JOIN operador_versiones ov 
            ON c.id_operador_version = ov.id_operador_version
        LEFT JOIN empresas emp 
            ON emp.id_empresa = COALESCE(c.id_empresa, ov.id_empresa)
        LEFT JOIN proveedores prov 
            ON c.proveedor_id = prov.proveedor_id
        LEFT JOIN descargas d 
            ON v.descarga_id = d.id_descarga
        LEFT JOIN lugares lo 
            ON d.origen_id = lo.lugares_id
        LEFT JOIN lugares ld 
            ON d.destino_id = ld.lugares_id
        ORDER BY ph.fecha_creacion DESC;
        """)
        
        pagos = db.execute(query).fetchall()
        print(f"🔍 DEBUG - Pagos encontrados: {len(pagos)}")
        
        items = []
        total_general = 0
        total_pagado = 0
        total_pendiente = 0
        
        for index, pago in enumerate(pagos, 1):
            monto = float(pago.monto) if pago.monto else 0.0
            esta_pagado = bool(pago.esta_pagado)
            observaciones = pago.observaciones if pago.observaciones else ""
            
            total_general += monto
            if esta_pagado:
                total_pagado += monto
            else:
                total_pendiente += monto
            
            items.append({
                "id": pago.id,
                "folio": pago.folio,
                "operador": pago.operador,
                "empresa": pago.empresa,
                "proveedor": pago.proveedor,
                "fecha_creacion": str(pago.fecha_creacion) if pago.fecha_creacion else "",
                "fecha_carga": str(pago.fecha_carga) if pago.fecha_carga else "",  # ✅ NUEVO
                "fecha_pago": str(pago.fecha_pago) if pago.fecha_pago else "Pendiente",
                "monto": monto,
                "estado": pago.estado or "pendiente",
                "esta_pagado": esta_pagado,
                "m3_descargados": float(pago.m3_descargados) if pago.m3_descargados else 0.0,
                "m3_descargados_g1": float(pago.m3_descargados_g1) if pago.m3_descargados_g1 else 0.0,
                "m3_descargados_g2": float(pago.m3_descargados_g2) if pago.m3_descargados_g2 else 0.0,
                "destino": pago.destino or "N/A",
                "origen": pago.origen or "N/A",
                "observaciones": observaciones,
                "numero_fila": index
            })
        
        print(f"🔍 DEBUG - Enviando {len(items)} items al frontend")
        return {
            "items": items, 
            "total": len(items),
            "total_general": total_general,
            "total_pagado": total_pagado,
            "total_pendiente": total_pendiente
        }
        
    except Exception as e:
        print(f"❌ ERROR en pagos: {e}")
        import traceback
        print(f"❌ TRACEBACK: {traceback.format_exc()}")
        return {
            "items": [], 
            "total": 0,
            "total_general": 0,
            "total_pagado": 0,
            "total_pendiente": 0
        }

@router.put("/{pago_id}/pagar")
def marcar_como_pagado(
    pago_id: int,
    payload: PagoUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Marcar un pago como pagado
    """
    try:
        query = text("""
            UPDATE pagos_historial 
            SET estado = 'Pagado', 
                fecha_pago = :fecha_pago,
                esta_pagado = TRUE
            WHERE id = :pago_id
        """)
        
        result = db.execute(query, {
            "pago_id": pago_id,
            "fecha_pago": payload.fecha_pago
        })
        
        db.commit()
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Pago no encontrado")
            
        return {"ok": True, "message": "Pago marcado como pagado"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/proveedores")
def listar_proveedores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de todos los proveedores"""
    try:
        query = text("SELECT proveedor_id, proveedor_nombre FROM proveedores ORDER BY proveedor_nombre")
        proveedores = db.execute(query).fetchall()
        
        return [
            {"proveedor_id": prov.proveedor_id, "proveedor_nombre": prov.proveedor_nombre}
            for prov in proveedores
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/empresas")
def listar_empresas_pagos(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de empresas con pagos pendientes"""
    try:
        query = text("""
            SELECT DISTINCT 
                emp.id_empresa,
                emp.nombre_empresa
            FROM pagos_historial ph
            LEFT JOIN viajes v ON ph.viaje_id = v.viajes_id
            LEFT JOIN cargasdescargas c ON v.carga_id = c.id_carga
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            LEFT JOIN empresas emp ON o.id_empresa = emp.id_empresa
            WHERE ph.estado = 'Pendiente'
            ORDER BY emp.nombre_empresa
        """)
        
        empresas = db.execute(query).fetchall()
        
        return {
            "empresas": [
                {"id": emp.id_empresa, "nombre": emp.nombre_empresa}
                for emp in empresas
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/operadores")
def listar_operadores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de todos los operadores"""
    try:
        query = text("SELECT numero_operador, nombre_operador FROM operadores ORDER BY nombre_operador")
        operadores = db.execute(query).fetchall()
        
        return {
            "operadores": [
                {"id": op.numero_operador, "nombre": op.nombre_operador}
                for op in operadores
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/folios")
def listar_folios(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener rango de folios disponibles"""
    try:
        query = text("""
            SELECT MIN(CAST(folio AS UNSIGNED)) as min_folio, 
                   MAX(CAST(folio AS UNSIGNED)) as max_folio 
            FROM cargasdescargas 
            WHERE folio REGEXP '^[0-9]+$'
        """)
        result = db.execute(query).fetchone()
        
        return {
            "min_folio": result.min_folio or 0,
            "max_folio": result.max_folio or 0
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    
@router.put("/{pago_id}/revertir")
def revertir_pago(
    pago_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Revertir un pago a estado Pendiente
    """
    try:
        query = text("""
            UPDATE pagos_historial 
            SET estado = 'Pendiente', 
                fecha_pago = NULL,
                esta_pagado = FALSE
            WHERE id = :pago_id
        """)
        
        result = db.execute(query, {"pago_id": pago_id})
        db.commit()
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Pago no encontrado")
            
        return {"ok": True, "message": "Pago revertido a pendiente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.put("/{pago_id}/actualizar-m3")
def actualizar_m3_descargados(
    pago_id: int,
    payload: ActualizarM3Request,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Actualizar los m³ descargados diferenciando por góndola, recalcular el monto del pago
    y actualizar observaciones
    """
    try:
        # 1. Obtener información del pago, viaje y tarifa
        query_info = text("""
            SELECT 
                ph.viaje_id,
                ph.tarifa_id,
                d.id_descarga,
                d.m3_descargados as m3_actual,
                d.m3_descargados_g1 as m3_g1_actual,
                d.m3_descargados_g2 as m3_g2_actual,
                v.descarga_id,
                v.carga_id,
                t.distancia_km,
                t.multiplicador,
                c.origen_id,
                d.destino_id,
                c.observaciones as observaciones_actuales  -- ← NUEVO
            FROM pagos_historial ph
            LEFT JOIN viajes v ON ph.viaje_id = v.viajes_id
            LEFT JOIN descargas d ON v.descarga_id = d.id_descarga
            LEFT JOIN tarifas t ON ph.tarifa_id = t.tarifas_id
            LEFT JOIN cargasdescargas c ON v.carga_id = c.id_carga
            WHERE ph.id = :pago_id
        """)
        
        info_pago = db.execute(query_info, {"pago_id": pago_id}).fetchone()
        
        if not info_pago:
            raise HTTPException(status_code=404, detail="Pago no encontrado")
        
        # 2. Calcular m³ totales como suma de góndola 1 y góndola 2
        m3_g1 = float(payload.m3_descargados_g1 or 0)
        m3_g2 = float(payload.m3_descargados_g2 or 0)
        m3_totales = m3_g1 + m3_g2
        
        # 3. Actualizar los m³ en la tabla descargas
        query_update_descargas = text("""
            UPDATE descargas 
            SET m3_descargados = :m3_descargados,
                m3_descargados_g1 = :m3_descargados_g1,
                m3_descargados_g2 = :m3_descargados_g2
            WHERE id_descarga = :id_descarga
        """)
        
        db.execute(query_update_descargas, {
            "m3_descargados": m3_totales,
            "m3_descargados_g1": m3_g1,
            "m3_descargados_g2": m3_g2,
            "id_descarga": info_pago.id_descarga
        })
        
        # 4. Actualizar observaciones si se proporcionan
        actualizo_observaciones = False
        if payload.observaciones is not None:
            query_update_observaciones = text("""
                UPDATE cargasdescargas 
                SET observaciones = :observaciones
                WHERE id_carga = :carga_id
            """)
            
            observaciones_val = payload.observaciones if payload.observaciones.strip() != "" else None
            
            result_obs = db.execute(query_update_observaciones, {
                "observaciones": observaciones_val,
                "carga_id": info_pago.carga_id
            })
            
            actualizo_observaciones = result_obs.rowcount > 0
        
        # 5. Recalcular el monto basado en la tarifa y nuevos m³ TOTALES
        nuevo_monto = 0.0
        
        if info_pago.tarifa_id and info_pago.distancia_km is not None and info_pago.multiplicador is not None:
            distancia_km = float(info_pago.distancia_km)
            multiplicador = float(info_pago.multiplicador)
            nuevo_monto = distancia_km * multiplicador * m3_totales
        else:
            # Si no hay tarifa, buscar la tarifa vigente actual
            query_tarifa = text("""
                SELECT 
                    t.distancia_km,
                    t.multiplicador
                FROM tarifas t
                WHERE t.origen_id = :origen_id
                  AND t.destino_id = :destino_id
                  AND CURDATE() >= t.fecha_inicio
                  AND (t.fecha_fin IS NULL OR CURDATE() <= t.fecha_fin)
                ORDER BY t.fecha_inicio DESC
                LIMIT 1
            """)
            
            tarifa_actual = db.execute(query_tarifa, {
                "origen_id": info_pago.origen_id,
                "destino_id": info_pago.destino_id
            }).fetchone()
            
            if tarifa_actual and tarifa_actual.distancia_km is not None and tarifa_actual.multiplicador is not None:
                distancia_km = float(tarifa_actual.distancia_km)
                multiplicador = float(tarifa_actual.multiplicador)
                nuevo_monto = distancia_km * multiplicador * m3_totales
        
        # 6. Actualizar el monto en pagos_historial
        query_update_pago = text("""
            UPDATE pagos_historial 
            SET monto = :nuevo_monto
            WHERE id = :pago_id
        """)
        
        db.execute(query_update_pago, {
            "nuevo_monto": float(nuevo_monto),
            "pago_id": pago_id
        })
        
        db.commit()
        
        mensaje = "m³ y monto actualizados correctamente"
        if actualizo_observaciones:
            mensaje += " y observaciones actualizadas"
        
        return {
            "ok": True, 
            "message": mensaje,
            "nuevo_monto": nuevo_monto,
            "m3_anteriores": {
                "total": float(info_pago.m3_actual),
                "g1": float(info_pago.m3_g1_actual or 0),
                "g2": float(info_pago.m3_g2_actual or 0)
            },
            "m3_nuevos": {
                "total": m3_totales,
                "g1": m3_g1,
                "g2": m3_g2
            },
            "observaciones_anteriores": info_pago.observaciones_actuales,
            "observaciones_nuevas": payload.observaciones if payload.observaciones is not None else info_pago.observaciones_actuales,
            "actualizo_observaciones": actualizo_observaciones
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        print(f"❌ ERROR en actualizar_m3_descargados: {str(e)}")
        import traceback
        print(f"❌ TRACEBACK: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Error al actualizar m³: {str(e)}")
    
@router.put("/pagos-multiples")
def pagar_multiple(
    payload: PagosMultiplesCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Marcar múltiples pagos como pagados
    """
    try:
        if not payload.pago_ids:
            raise HTTPException(status_code=400, detail="No se seleccionaron pagos")
        
        # Convertir lista a tupla para SQL IN clause
        pago_ids_tuple = tuple(payload.pago_ids)
        
        query = text("""
            UPDATE pagos_historial 
            SET estado = 'Pagado', 
                fecha_pago = :fecha_pago,
                esta_pagado = TRUE
            WHERE id IN :pago_ids
        """)
        
        result = db.execute(query, {
            "pago_ids": pago_ids_tuple,
            "fecha_pago": payload.fecha_pago
        })
        
        db.commit()
        
        pagos_actualizados = result.rowcount
        return {
            "ok": True, 
            "message": f"{pagos_actualizados} pagos marcados como pagados",
            "pagos_actualizados": pagos_actualizados
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

# Endpoint para verificar salud
@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1 FROM pagos_historial LIMIT 1"))
        return {"status": "ok", "message": "Conexión a pagos_historial exitosa"}
    except Exception as e:
        return {"status": "error", "message": f"Tabla pagos_historial no disponible: {str(e)}"}
