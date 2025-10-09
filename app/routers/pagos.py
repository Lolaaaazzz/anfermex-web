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
    fecha_creacion: str
    fecha_pago: Optional[str] = None
    monto: float
    estado: str
    esta_pagado: bool 
    m3_descargados: float
    destino: str 
    numero_fila: int  
    
class PagosList(BaseModel):
    items: List[PagoOut]
    total: int

class PagoUpdate(BaseModel):
    fecha_pago: str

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
        print("🔍 DEBUG: Iniciando listar_pagos")
        
        # CONSULTA con destino añadido
        query = text("""
            SELECT 
                ph.id,
                COALESCE(c.folio, 'SIN-FOLIO') as folio,
                COALESCE(o.nombre_operador, 'N/A') as operador, 
                COALESCE(e.nombre_empresa, 'N/A') as empresa,
                ph.fecha_creacion,
                ph.fecha_pago,
                ph.monto,
                ph.estado,
                COALESCE(ph.esta_pagado, FALSE) as esta_pagado,
                COALESCE(d.m3_descargados, 0) as m3_descargados,
                COALESCE(d.destino, 'N/A') as destino  -- ✅ NUEVO: Columna destino
            FROM pagos_historial ph
            LEFT JOIN viajes v ON ph.viaje_id = v.viajes_id
            LEFT JOIN cargasdescargas c ON v.carga_id = c.id_carga
            LEFT JOIN operadores o ON v.operador_id = o.numero_operador
            LEFT JOIN empresas e ON v.proveedor_id = e.id_empresa
            LEFT JOIN descargas d ON v.descarga_id = d.id_descarga
            ORDER BY ph.fecha_creacion DESC
        """)
        
        pagos = db.execute(query).fetchall()
        print(f"🔍 DEBUG - Pagos encontrados: {len(pagos)}")
        
        items = []
        total_general = 0
        total_pagado = 0
        total_pendiente = 0
        
        # ✅ Añadir número de fila auto-incremental
        for index, pago in enumerate(pagos, 1):
            monto = float(pago.monto) if pago.monto else 0.0
            esta_pagado = bool(pago.esta_pagado)
            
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
                "fecha_creacion": str(pago.fecha_creacion) if pago.fecha_creacion else "",
                "fecha_pago": str(pago.fecha_pago) if pago.fecha_pago else "Pendiente",
                "monto": monto,
                "estado": pago.estado or "pendiente",
                "esta_pagado": esta_pagado,
                "m3_descargados": float(pago.m3_descargados) if pago.m3_descargados else 0.0,
                "destino": pago.destino or "N/A",  # ✅ NUEVO: destino
                "numero_fila": index  # ✅ NUEVO: número auto-incremental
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

@router.get("/empresas")
def listar_empresas(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de todas las empresas"""
    try:
        query = text("SELECT id_empresa, nombre_empresa FROM empresas ORDER BY nombre_empresa")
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
