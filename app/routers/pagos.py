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
    fecha_creacion: str
    fecha_pago: Optional[str] = None
    monto: float
    estado: str

class PagosList(BaseModel):
    items: List[PagoOut]
    total: int

# ====== Endpoints ======
def listar_pagos(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        print("🔍 DEBUG: Iniciando listar_pagos")
        
        # 1. PRIMERO: Consulta SIMPLE sin JOINs
        simple_query = text("""
            SELECT id, viaje_id, monto, estado, fecha_creacion 
            FROM pagos_historial 
            ORDER BY fecha_creacion DESC
        """)
        pagos_simple = db.execute(simple_query).fetchall()
        print(f"🔍 DEBUG - Pagos en BD (sin JOINs): {len(pagos_simple)}")
        
        # 2. LUEGO: Tu consulta con JOINs
        query = text("""
            SELECT 
                ph.id,
                v.folio,
                o.nombre_operador as operador,
                e.nombre_empresa as empresa,
                ph.fecha_creacion,
                ph.fecha_pago,
                ph.monto,
                ph.estado
            FROM pagos_historial ph
            LEFT JOIN viajes v ON ph.viaje_id = v.viajes_id
            LEFT JOIN operadores o ON v.operador_id = o.numero_operador
            LEFT JOIN empresas e ON v.proveedor_id = e.id_empresa
            ORDER BY ph.fecha_creacion DESC
        """)
        
        pagos = db.execute(query).fetchall()
        print(f"🔍 DEBUG - Pagos después de JOINs: {len(pagos)}")
        
        # 3. DEBUG de relaciones
        if pagos_simple and not pagos:
            print("❌ PROBLEMA: Los JOINs están eliminando todos los registros")
            # Ver un pago específico
            debug_pago = text("""
                SELECT 
                    ph.id as pago_id,
                    ph.viaje_id,
                    v.viajes_id as viaje_existe,
                    v.operador_id,
                    o.numero_operador as operador_existe,
                    v.proveedor_id,
                    e.id_empresa as empresa_existe
                FROM pagos_historial ph
                LEFT JOIN viajes v ON ph.viaje_id = v.viajes_id
                LEFT JOIN operadores o ON v.operador_id = o.numero_operador
                LEFT JOIN empresas e ON v.proveedor_id = e.id_empresa
                WHERE ph.id = :pago_id
            """)
            if pagos_simple:
                pago_ejemplo = db.execute(debug_pago, {"pago_id": pagos_simple[0].id}).fetchone()
                print(f"🔍 DEBUG - Ejemplo de relaciones: {pago_ejemplo}")
        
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
                "estado": pago.estado or "pendiente"
            })
        
        print(f"🔍 DEBUG - Enviando {len(items)} items al frontend")
        return {"items": items, "total": len(items)}
        
    except Exception as e:
        print(f"❌ ERROR en pagos: {e}")
        import traceback
        print(f"❌ TRACEBACK: {traceback.format_exc()}")
        return {"items": [], "total": 0}
# ====== CREAR NUEVO PAGO ======
class PagoCreate(BaseModel):
    viaje_id: int
    tarifa_id: int
    monto: float

@router.post("/", status_code=201)
def crear_pago(
    payload: PagoCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Crear un nuevo pago cuando se completa un viaje
    """
    try:
        query = text("""
            INSERT INTO pagos_historial 
            (viaje_id, tarifa_id, monto, fecha_creacion, estado)
            VALUES 
            (:viaje_id, :tarifa_id, :monto, NOW(), 'Pendiente')
        """)
        
        db.execute(query, {
            "viaje_id": payload.viaje_id,
            "tarifa_id": payload.tarifa_id, 
            "monto": payload.monto
        })
        
        nuevo_id = db.execute(text("SELECT LAST_INSERT_ID()")).scalar()
        db.commit()
        
        return {"ok": True, "id": nuevo_id, "message": "Pago registrado correctamente"}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al crear pago: {str(e)}")

# ====== MARCAR COMO PAGADO ======
class PagoUpdate(BaseModel):
    fecha_pago: str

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
                fecha_pago = :fecha_pago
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

# Endpoint para verificar salud
@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1 FROM pagos_historial LIMIT 1"))
        return {"status": "ok", "message": "Conexión a pagos_historial exitosa"}
    except Exception as e:
        return {"status": "error", "message": f"Tabla pagos_historial no disponible: {str(e)}"}
