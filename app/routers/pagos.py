# app/routers/pagos.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text
from datetime import datetime

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/pagos", tags=["pagos"])

# ====== Modelos ======
class PagoOut(BaseModel):
    id: int
    folio: str
    operador: str
    empresa: str
    fecha_creacion: str  # ← Cuando se registró el pago
    fecha_pago: Optional[str] = None  # ← Cuando se pagó realmente
    monto: float
    estado: str
    referencia: Optional[str] = None

class PagosList(BaseModel):
    items: List[PagoOut]
    total: int

# ====== Endpoints ======
@router.get("/", response_model=PagosList)
def listar_pagos(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Listar pagos ordenados por fecha_creacion (cuando se completó el viaje)
    """
    try:
        query = text("""
            SELECT 
                ph.id,
                v.folio,
                o.nombre_operador as operador,
                e.nombre_empresa as empresa,
                ph.fecha_creacion,  -- ← Fecha cuando se registró el pago
                ph.fecha_pago,      -- ← Fecha cuando se efectuó el pago
                ph.monto,
                ph.estado,
                ph.referencia
            FROM pagos_historial ph
            LEFT JOIN viajes v ON ph.viajes_id = v.id
            LEFT JOIN operadores o ON v.operador_id = o.id_operador
            LEFT JOIN empresas e ON o.id_empresa = e.id_empresa
            ORDER BY ph.fecha_creacion DESC  -- ← Ordenar por cuándo se completó
        """)
        
        pagos = db.execute(query).fetchall()
        
        items = []
        for pago in pagos:
            items.append({
                "id": pago.id,
                "folio": pago.folio or "N/A",
                "operador": pago.operador or "N/A", 
                "empresa": pago.empresa or "N/A",
                "fecha_creacion": str(pago.fecha_creacion) if pago.fecha_creacion else "",
                "fecha_pago": str(pago.fecha_pago) if pago.fecha_pago else "Pendiente",
                "monto": float(pago.monto) if pago.monto else 0.0,
                "estado": pago.estado or "pendiente",
                "referencia": pago.referencia
            })
        
        return {
            "items": items,
            "total": len(items)
        }
        
    except Exception as e:
        print(f"Error en pagos: {e}")
        return {"items": [], "total": 0}

# ====== CREAR NUEVO PAGO (al completar viaje) ======
class PagoCreate(BaseModel):
    viajes_id: int
    tarifa_id: int
    monto: float
    referencia: Optional[str] = None

@router.post("/", status_code=201)
def crear_pago(
    payload: PagoCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Crear un nuevo pago cuando se completa un viaje
    Se establece fecha_creacion automáticamente
    """
    try:
        # Insertar con fecha_creacion automática
        query = text("""
            INSERT INTO pagos_historial 
            (viajes_id, tarifa_id, monto, referencia, fecha_creacion, estado)
            VALUES 
            (:viajes_id, :tarifa_id, :monto, :referencia, NOW(), 'pendiente')
        """)
        
        db.execute(query, {
            "viajes_id": payload.viajes_id,
            "tarifa_id": payload.tarifa_id, 
            "monto": payload.monto,
            "referencia": payload.referencia
        })
        
        nuevo_id = db.execute(text("SELECT LAST_INSERT_ID()")).scalar()
        db.commit()
        
        return {"ok": True, "id": nuevo_id, "message": "Pago registrado correctamente"}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al crear pago: {str(e)}")

# ====== MARCAR COMO PAGADO ======
class PagoUpdate(BaseModel):
    fecha_pago: str  # Fecha cuando se efectuó el pago
    referencia: Optional[str] = None

@router.put("/{pago_id}/pagar")
def marcar_como_pagado(
    pago_id: int,
    payload: PagoUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Marcar un pago como pagado (establecer fecha_pago real)
    """
    try:
        query = text("""
            UPDATE pagos_historial 
            SET estado = 'pagado', 
                fecha_pago = :fecha_pago,
                referencia = COALESCE(:referencia, referencia)
            WHERE id = :pago_id
        """)
        
        result = db.execute(query, {
            "pago_id": pago_id,
            "fecha_pago": payload.fecha_pago,
            "referencia": payload.referencia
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

# Endpoint para verificar salud
@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1 FROM pagos_historial LIMIT 1"))
        return {"status": "ok", "message": "Conexión a pagos_historial exitosa"}
    except Exception as e:
        return {"status": "error", "message": f"Tabla pagos_historial no disponible: {str(e)}"}
