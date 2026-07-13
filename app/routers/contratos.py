# app/routers/pagos.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/contratos", tags=["contratos"])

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
