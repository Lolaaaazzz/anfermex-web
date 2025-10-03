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
    m3_descargados: float

class PagosList(BaseModel):
    items: List[PagoOut]
    total: int

# ====== Endpoints ======
@router.get("/", response_model=PagosList)
def listar_pagos(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        print("🔍 DEBUG: Iniciando listar_pagos")
        
        # CONSULTA con JOIN correcto para el folio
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
                COALESCE(d.m3_descargados, 0) as m3_descargados
            FROM pagos_historial ph
            LEFT JOIN viajes v ON ph.viaje_id = v.viajes_id
            Left Join cargasdescargas c on v.carga_id = c.id_carga
            left join empresas e on v.proveedor_id = e.id_empresa
            left join operadores o on v.operador_id = o.numero_operador
            LEFT JOIN descargas d ON v.descarga_id = d.id_descarga
            ORDER BY ph.fecha_creacion DESC
        """)
        
        pagos = db.execute(query).fetchall()
        print(f"🔍 DEBUG - Pagos encontrados: {len(pagos)}")
        
        items = []
        for pago in pagos:
            items.append({
                "id": pago.id,
                "folio": pago.folio,
                "operador": pago.operador, 
                "empresa": pago.empresa,
                "fecha_creacion": str(pago.fecha_creacion) if pago.fecha_creacion else "",
                "fecha_pago": str(pago.fecha_pago) if pago.fecha_pago else "Pendiente",
                "monto": float(pago.monto) if pago.monto else 0.0,
                "estado": pago.estado or "pendiente"
                "m3_descargados": float(pago.m3_descargados) if pago.m3_descargados else 0.0
            })
        
        print(f"🔍 DEBUG - Enviando {len(items)} items al frontend")
        return {"items": items, "total": len(items)}
        
    except Exception as e:
        print(f"❌ ERROR en pagos: {e}")
        import traceback
        print(f"❌ TRACEBACK: {traceback.format_exc()}")
        return {"items": [], "total": 0}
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
