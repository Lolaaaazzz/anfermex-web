# app/routers/pagos.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/pagos", tags=["pagos"])

# ====== Modelos ======
class PagoOut(BaseModel):
    id: int
    empresa: str
    fecha_pago: str
    monto: float
    estado: str
    metodo_pago: str
    referencia: Optional[str] = None
    comentarios: Optional[str] = None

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
    Listar TODOS los pagos (sin paginación para el dashboard PHP)
    """
    try:
        from sqlalchemy import text
        
        # Consulta para obtener todos los pagos
        query = text("""
            SELECT 
                id_pago as id,
                empresa,
                fecha_pago,
                monto,
                estado,
                metodo_pago,
                referencia,
                comentarios
            FROM pagos 
            ORDER BY fecha_pago DESC
        """)
        
        pagos = db.execute(query).fetchall()
        
        items = []
        for pago in pagos:
            items.append({
                "id": pago.id,
                "empresa": pago.empresa,
                "fecha_pago": str(pago.fecha_pago),
                "monto": float(pago.monto),
                "estado": pago.estado,
                "   ": pago.metodo_pago,
                "referencia": pago.referencia,
                "comentarios": pago.comentarios
            })
        
        return {
            "items": items,
            "total": len(items)
        }
        
    except Exception as e:
        # Si falla, intentar con nombres alternativos de tabla/columnas
        try:
            query = text("SELECT * FROM pagos ORDER BY fecha_pago DESC")
            pagos = db.execute(query).fetchall()
            
            items = []
            for pago in pagos:
                pago_dict = dict(pago._mapping)
                items.append({
                    "id": pago_dict.get('id_pago') or pago_dict.get('id'),
                    "empresa": pago_dict.get('empresa') or pago_dict.get('nombre_empresa') or 'Sin empresa',
                    "fecha_pago": str(pago_dict.get('fecha_pago') or pago_dict.get('fecha') or ''),
                    "monto": float(pago_dict.get('monto') or 0),
                    "estado": pago_dict.get('estado') or 'pendiente',
                    "metodo_pago": pago_dict.get('metodo_pago') or pago_dict.get('forma_pago') or 'Transferencia',
                    "referencia": pago_dict.get('referencia') or pago_dict.get('num_referencia'),
                    "comentarios": pago_dict.get('comentarios') or pago_dict.get('observaciones') or ''
                })
            
            return {"items": items, "total": len(items)}
            
        except Exception as e2:
            # Si no existe la tabla, devolver vacío
            if "pagos" in str(e2).lower():
                return {"items": [], "total": 0}
            raise HTTPException(status_code=500, detail=f"Error en base de datos: {str(e2)}")

# Endpoint para verificar salud
@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    """Verificar que la conexión a pagos funciona"""
    try:
        db.execute(text("SELECT 1 FROM pagos LIMIT 1"))
        return {"status": "ok", "message": "Conexión a pagos exitosa"}
    except Exception as e:
        return {"status": "error", "message": f"Tabla pagos no disponible: {str(e)}"}
