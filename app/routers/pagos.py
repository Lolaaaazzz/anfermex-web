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

# routes/pagos.py
@router.get("/", response_model=List[PagoOut])
def listar_pagos(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    # ... otros parámetros
):
    """
    Endpoint que automáticamente actualiza estados antes de devolver pagos
    """
    # Actualiza estados y obtiene pagos
    pagos = pago_service.obtener_pagos_actualizados(db)
    
    return pagos[skip:skip + limit]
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
# services/pago_service.py
def actualizar_estados_pagos_automaticamente(db: Session):
    """
    Actualiza estados de pagos basado en la antigüedad
    Se ejecuta automáticamente al cargar la lista de pagos
    """
    try:
        # Query para actualizar estados basado en días transcurridos
        update_query = text("""
            UPDATE pagos_historial 
            SET estado = CASE 
                WHEN DATEDIFF(CURDATE(), DATE(fecha_creacion)) >= 30 AND esta_pagado = 0 THEN 'Expirado'
                WHEN DATEDIFF(CURDATE(), DATE(fecha_creacion)) >= 10 AND esta_pagado = 0 THEN 'Próximo a pagar'
                ELSE estado
            END,
            esta_pagado = CASE 
                WHEN DATEDIFF(CURDATE(), DATE(fecha_creacion)) >= 30 AND esta_pagado = 0 THEN 0
                ELSE esta_pagado
            END
            WHERE esta_pagado = 0 
            AND estado IN ('Pendiente', 'Próximo a pagar')
            AND (
                DATEDIFF(CURDATE(), DATE(fecha_creacion)) >= 10 
                OR DATEDIFF(CURDATE(), DATE(fecha_creacion)) >= 30
            )
        """)
        
        result = db.execute(update_query)
        db.commit()
        
        if result.rowcount > 0:
            print(f"✅ Actualizados {result.rowcount} pagos automáticamente")
            
        return result.rowcount
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error actualizando estados de pagos: {str(e)}")
        return 0

# Modifica tu función existente de cargar pagos
def obtener_pagos_actualizados(db: Session, filtros: Dict = None):
    """
    Obtiene pagos y actualiza estados automáticamente
    """
    # 1. Primero actualizar estados basado en antigüedad
    actualizar_estados_pagos_automaticamente(db)
    
    # 2. Luego obtener los pagos (ya con estados actualizados)
    pagos = obtener_pagos_con_filtros(db, filtros)
    
    return pagos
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
