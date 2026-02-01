from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional, Dict
from pydantic import BaseModel
from sqlalchemy import text
from datetime import datetime

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/lasdescargas", tags=["lasdescargas"])

# ====== Modelos ======
class DescargaOut(BaseModel):
    id_descarga: int
    id_carga: int
    folio: str
    fecha_descarga: str
    fecha_carga: str  # NUEVO CAMPO
    hora_descarga: Optional[str] = None
    nombre_operador: str
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    m3_cargados: float
    m3_descargados_g1: float
    m3_descargados_g2: float
    total_m3_descargados: float
    diferencia: float
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    destino: str
    conciliado: Optional[bool] = False
    concilio_numero: Optional[int] = None
    proveedor: Optional[str] = None
    observaciones: Optional[str] = None
    
class DescargaCreate(BaseModel):
    id_carga: int
    fecha_descarga: str
    hora_descarga: Optional[str] = None
    m3_descargados_g1: float
    m3_descargados_g2: Optional[float] = 0
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    observaciones: Optional[str] = None

class DescargaUpdate(BaseModel):
    fecha_descarga: Optional[str] = None
    hora_descarga: Optional[str] = None
    m3_descargados_g1: Optional[float] = None
    m3_descargados_g2: Optional[float] = None
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    obtener_detalles_descarga: Optional[bool] = False
    observaciones: Optional[str] = None

class DescargasList(BaseModel):
    items: List[DescargaOut]
    total: int
    total_m3_cargados: float
    total_m3_descargados: float
    total_diferencia: float

class CargaDisponible(BaseModel):
    id_carga: int
    folio: str
    nombre_operador: str
    total_m3_cargados: float
    fecha_carga: str
    destino: str

class ConciliarLoteIn(BaseModel):
    ids_descargas: list[int]
    concilio_numero: Optional[int] = None

class OperadorSelect(BaseModel):
    nombre_operador: str
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    capacidad_carga_m3: Optional[float] = None

# ====== Servicios Auxiliares ======
def _calcular_totales_y_diferencia(m3_cargados: float, m3_descargados_g1: float, m3_descargados_g2: float) -> tuple:
    """Calcular totales y diferencia (descargados - cargados)"""
    total_m3_descargados = m3_descargados_g1 + (m3_descargados_g2 or 0)
    diferencia = total_m3_descargados - m3_cargados  # INVERTIDO: descargados - cargados
    return total_m3_descargados, diferencia

def _actualizar_pagos_historial(db: Session, id_carga: int, m3_descargados: float):
    """Actualizar pagos_historial cuando cambian los m³ descargados"""
    try:
        # Obtener datos de la carga para recalcular montos
        query_carga = text("""
            SELECT c.origen_id, c.destino_id, c.estado_pago, c.fecha_limite_pago,
                   v.viajes_id
            FROM cargasdescargas c
            LEFT JOIN viajes v ON c.id_carga = v.carga_id
            WHERE c.id_carga = :id_carga
        """)
        carga_data = db.execute(query_carga, {"id_carga": id_carga}).fetchone()
        
        if not carga_data or not carga_data.viajes_id:
            return
        
        viaje_id = carga_data.viajes_id
        origen_id = carga_data.origen_id
        destino_id = carga_data.destino_id
        
        # Buscar tarifa vigente
        query_tarifa = text("""
            SELECT tarifas_id, multiplicador 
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
        
        # Calcular nuevo monto
        nuevo_monto = 0.00
        tarifa_id = None
        
        if tarifa:
            tarifa_id = tarifa[0]
            multiplicador = float(tarifa[1])
            nuevo_monto = m3_descargados * multiplicador
        
        # Determinar estado del pago
        estado_pago = 'Pendiente'
        esta_pagado = 0
        
        if carga_data.estado_pago == 'Pagado':
            estado_pago = 'Pagado'
            esta_pagado = 1
        elif carga_data.fecha_limite_pago:
            if carga_data.fecha_limite_pago < datetime.now().date():
                estado_pago = 'Expirado'
            elif (carga_data.fecha_limite_pago - datetime.now().date()).days <= 3:
                estado_pago = 'Próximo a pagar'
        
        # Actualizar o crear pago_historial
        query_check_pago = text("SELECT id FROM pagos_historial WHERE viaje_id = :viaje_id")
        pago_existente = db.execute(query_check_pago, {"viaje_id": viaje_id}).fetchone()
        
        if pago_existente:
            # Actualizar pago existente
            query_update_pago = text("""
                UPDATE pagos_historial 
                SET monto = :monto,
                    tarifa_id = :tarifa_id,
                    estado = :estado,
                    esta_pagado = :esta_pagado
                WHERE viaje_id = :viaje_id
            """)
            db.execute(query_update_pago, {
                "monto": nuevo_monto,
                "tarifa_id": tarifa_id,
                "estado": estado_pago,
                "esta_pagado": esta_pagado,
                "viaje_id": viaje_id
            })
        else:
            # Crear nuevo pago
            query_insert_pago = text("""
                INSERT INTO pagos_historial (
                    viaje_id, tarifa_id, monto, fecha_pago, estado, 
                    fecha_creacion, esta_pagado
                ) VALUES (
                    :viaje_id, :tarifa_id, :monto, NULL, :estado,
                    NOW(), :esta_pagado
                )
            """)
            db.execute(query_insert_pago, {
                "viaje_id": viaje_id,
                "tarifa_id": tarifa_id,
                "monto": nuevo_monto,
                "estado": estado_pago,
                "esta_pagado": esta_pagado
            })
        
        db.commit()
        
    except Exception as e:
        db.rollback()
        print(f"Error actualizando pagos_historial: {str(e)}")

# ====== Endpoints ======
@router.get("/", response_model=DescargasList)
def listar_descargas(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener todas las descargas con información de cargas relacionadas"""
    try:
        query = text("""
        SELECT 
            d.id_descarga,
            d.id_carga,
            c.folio,
            d.fecha_descarga,
            d.hora_descarga,
            c.fecha_carga,
            
            COALESCE(on_nuevo.nombre_operador) as nombre_operador,
            
            COALESCE(ov.placas_tractocamion, o_viejo.placas_tractocamion, '') as placas_tractocamion,
            
            COALESCE(ov.placas_gondola1, o_viejo.placas_gondola1, '') as placas_gondola1,
            
            COALESCE(ov.placas_gondola2, o_viejo.placas_gondola2, '') as placas_gondola2,
            
            c.total_m3_cargados AS m3_cargados,
            d.m3_descargados_g1,
            COALESCE(d.m3_descargados_g2, 0) as m3_descargados_g2,
            d.m3_descargados AS total_m3_descargados,
            (d.m3_descargados - c.total_m3_cargados) AS diferencia,
            d.codigo_barras_ticket_descarga as ticket_g1,
            d.codigo_barras_ticket_descarga_1 as ticket_g2,
            COALESCE(d.destino, c.destino) as destino,
            d.conciliado,
            d.concilio_numero,
            p.proveedor_nombre as proveedor,
            c.observaciones
        FROM descargas d
        INNER JOIN cargasdescargas c ON d.id_carga = c.id_carga

        -- RUTA NUEVA: A través de id_operador_version
        LEFT JOIN operador_versiones ov ON c.id_operador_version = ov.id_operador_version
        LEFT JOIN operadores_nuevo on_nuevo ON ov.id_operador = on_nuevo.id_operador

        -- RUTA VIEJA: A través del id_operador directo (suponiendo que numero_operador es el ID viejo)
        LEFT JOIN operadores o_viejo ON c.id_operador = o_viejo.numero_operador

        LEFT JOIN proveedores p ON c.proveedor_id = p.proveedor_id
        ORDER BY d.fecha_descarga DESC, d.id_descarga DESC;
        """)
        
        descargas = db.execute(query).fetchall()
        
        items = []
        total_m3_cargados = 0.0
        total_m3_descargados = 0.0
        total_diferencia = 0.0
        
        for descarga in descargas:
            m3_cargados = float(descarga.m3_cargados)
            m3_descargados_g1 = float(descarga.m3_descargados_g1)
            m3_descargados_g2 = float(descarga.m3_descargados_g2)
            total_m3 = float(descarga.total_m3_descargados)
            diferencia = float(descarga.diferencia)
            
            # LIMPIAR EL NOMBRE DEL OPERADOR - QUITAR EL TELÉFONO
            nombre_operador_limpio = descarga.nombre_operador or "N/A"
            if '|' in nombre_operador_limpio:
                nombre_operador_limpio = nombre_operador_limpio.split('|')[0].strip()
            
            # Manejar el campo conciliado (puede ser None en registros antiguos)
            conciliado_val = bool(descarga.conciliado) if descarga.conciliado is not None else False
            concilio_numero_val = descarga.concilio_numero if descarga.concilio_numero is not None else None

            items.append({
                "id_descarga": descarga.id_descarga,
                "id_carga": descarga.id_carga,
                "folio": descarga.folio,
                "fecha_descarga": str(descarga.fecha_descarga),
                "fecha_carga": str(descarga.fecha_carga),
                "hora_descarga": str(descarga.hora_descarga) if descarga.hora_descarga else None,
                "nombre_operador": nombre_operador_limpio,
                "placas_tractocamion": descarga.placas_tractocamion,
                "placas_gondola1": descarga.placas_gondola1,
                "placas_gondola2": descarga.placas_gondola2,
                "m3_cargados": m3_cargados,
                "m3_descargados_g1": m3_descargados_g1,
                "m3_descargados_g2": m3_descargados_g2,
                "total_m3_descargados": total_m3,
                "diferencia": diferencia,
                "ticket_g1": descarga.ticket_g1,
                "ticket_g2": descarga.ticket_g2,
                "destino": descarga.destino or "N/A",
                "conciliado": conciliado_val,
                "concilio_numero": concilio_numero_val,
                "proveedor": descarga.proveedor or "",
                "observaciones": descarga.observaciones or ""
            })
            
            # Acumular totales
            total_m3_cargados += m3_cargados
            total_m3_descargados += total_m3
            total_diferencia += diferencia
        
        return {
            "items": items, 
            "total": len(items),
            "total_m3_cargados": total_m3_cargados,
            "total_m3_descargados": total_m3_descargados,
            "total_diferencia": total_diferencia
        }
        
    except Exception as e:
        import traceback
        print(f"Error en listar_descargas: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


# ====== Endpoints de conciliación ======
@router.put("/{id_descarga}/conciliar")
def conciliar_descarga_individual(
    id_descarga: int,
    concilio_numero: int,  # NUEVO: Recibir número como query parameter
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Marcar una descarga como conciliada con número específico"""
    try:
        if not concilio_numero or concilio_numero <= 0:
            raise HTTPException(status_code=400, detail="Número de concilio inválido")
        
        # Verificar si existe
        query_check = text("""
            SELECT id_descarga 
            FROM descargas 
            WHERE id_descarga = :id
        """)
        descarga_existente = db.execute(query_check, {"id": id_descarga}).fetchone()
        
        if not descarga_existente:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        # Actualizar ambas columnas
        query_update = text("""
            UPDATE descargas 
            SET conciliado = 1,
                concilio_numero = :concilio_numero 
            WHERE id_descarga = :id
        """)
        
        result = db.execute(query_update, {
            "id": id_descarga,
            "concilio_numero": concilio_numero
        })
        db.commit()
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
            
        return {
            "ok": True, 
            "concilio_numero": concilio_numero,
            "message": f"Descarga marcada como conciliada en Concilio {concilio_numero}"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al conciliar: {str(e)}")
    
@router.put("/{id_descarga}/desconciliar")
def desconciliar_descarga(
    id_descarga: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Desmarcar una descarga como conciliada"""
    try:
        # Verificar si existe
        query_check = text("""
            SELECT id_descarga 
            FROM descargas 
            WHERE id_descarga = :id
        """)
        descarga_existente = db.execute(query_check, {"id": id_descarga}).fetchone()
        
        if not descarga_existente:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        # Actualizar estado de conciliación (TINYINT(1) = 0 para false)
        query_update = text("""
            UPDATE descargas 
            SET conciliado = 0 
            WHERE id_descarga = :id
        """)
        
        result = db.execute(query_update, {"id": id_descarga})
        db.commit()
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
            
        return {"ok": True, "message": "Descarga desconciliada"}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al desconciliar: {str(e)}")


@router.post("/conciliar-lote")
def conciliar_descargas_lote(
    payload: ConciliarLoteIn,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Conciliar múltiples descargas a la vez con número de concilio"""
    try:
        if not payload.ids_descargas:
            raise HTTPException(status_code=400, detail="No se proporcionaron IDs de descargas")
        
        if not payload.concilio_numero or payload.concilio_numero <= 0:
            raise HTTPException(status_code=400, detail="Número de concilio inválido")
        
        # Usar parámetros nombrados para seguridad
        placeholders = ', '.join([f':id_{i}' for i in range(len(payload.ids_descargas))])
        params = {f'id_{i}': id_val for i, id_val in enumerate(payload.ids_descargas)}
        params['concilio_numero'] = payload.concilio_numero
        
        # Actualizar ambas columnas: conciliado = 1 y concilio_numero
        query_update = text(f"""
            UPDATE descargas 
            SET conciliado = 1, 
                concilio_numero = :concilio_numero 
            WHERE id_descarga IN ({placeholders})
        """)
        
        result = db.execute(query_update, params)
        db.commit()
        
        return {
            "ok": True, 
            "conciliadas": result.rowcount,
            "concilio_numero": payload.concilio_numero,
            "message": f"{result.rowcount} descarga(s) marcada(s) en Concilio {payload.concilio_numero}"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al conciliar en lote: {str(e)}")
    
@router.get("/cargas-disponibles")
def listar_cargas_sin_descarga(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        query = text("""
            SELECT 
                c.id_carga,
                c.folio,
                c.id_operador,
                c.id_empresa,
                COALESCE(op.nombre_operador, c.nombre_operador) AS nombre_operador,
                c.total_m3_cargados,
                c.fecha_carga,
                c.destino,
                COALESCE(ov.placas_tractocamion, c.placas_tractocamion) AS placas_tracto,
                COALESCE(ov.placas_gondola1, c.placas_gondola1) AS placas_g1,
                COALESCE(ov.placas_gondola2, c.placas_gondola2) AS placas_g2,
                p.proveedor_nombre as proveedor,
                c.observaciones
            FROM cargasdescargas c
            LEFT JOIN operador_versiones ov 
                ON c.id_operador_version = ov.id_operador_version
            LEFT JOIN operadores_nuevo op 
                ON ov.id_operador = op.id_operador
            LEFT JOIN descargas d ON c.id_carga = d.id_carga
            LEFT JOIN proveedores p ON c.proveedor_id = p.proveedor_id
            WHERE d.id_descarga IS NULL 
              AND c.estado_carga != 'Cancelada'
            ORDER BY c.fecha_carga DESC, c.id_carga DESC
        """)
        
        cargas = db.execute(query).fetchall()
        
        return {
            "cargas": [
                {
                    "id_carga": carga.id_carga,
                    "folio": carga.folio,
                    "id_operador": carga.id_operador,
                    "id_empresa": carga.id_empresa,
                    "nombre_operador": carga.nombre_operador or "Sin nombre",
                    "total_m3_cargados": float(carga.total_m3_cargados),
                    "fecha_carga": str(carga.fecha_carga),
                    "placas_tracto": carga.placas_tracto or "",
                    "placas_g1": carga.placas_g1 or "",
                    "placas_g2": carga.placas_g2 or "",
                    "proveedor": carga.proveedor or "",
                    "observaciones": carga.observaciones or ""
                }
                for carga in cargas
            ]
        }
    except Exception as e:
        print(f"Error en cargas-disponibles: {str(e)}") # Log para debug
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    
@router.get("/operadores")
def listar_operadores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de operadores con placas del tracto (sin teléfono)"""
    try:
        query = text("""
            SELECT 
                numero_operador,
                nombre_operador,
                placas_tractocamion,
                placas_gondola1,
                placas_gondola2,
                capacidad_carga_m3
            FROM operadores 
            ORDER BY nombre_operador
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
                    "capacidad_carga_m3": float(op.capacidad_carga_m3) if op.capacidad_carga_m3 else 0.0
                }
                for op in operadores
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.post("/")
def crear_descarga(
    descarga: DescargaCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Crear nueva descarga"""
    try:
        # Verificar si la carga existe y obtener sus datos
        query_carga = text("""
            SELECT 
                c.folio, c.id_operador, o.nombre_operador, c.total_m3_cargados,
                c.destino, c.destino_id, c.placas_gondola1, c.placas_gondola2,
                c.id_empresa, c.origen_id, c.observaciones
            FROM cargasdescargas c
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            WHERE c.id_carga = :id_carga
        """)
        carga_data = db.execute(query_carga, {"id_carga": descarga.id_carga}).fetchone()
        
        if not carga_data:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        # Verificar si ya existe una descarga para esta carga
        query_check = text("SELECT id_descarga FROM descargas WHERE id_carga = :id_carga")
        existing = db.execute(query_check, {"id_carga": descarga.id_carga}).fetchone()
        
        if existing:
            raise HTTPException(status_code=400, detail="Ya existe una descarga para esta carga")
        
        # Calcular totales
        total_m3_descargados = descarga.m3_descargados_g1 + (descarga.m3_descargados_g2 or 0)
        
        # CORRECCIÓN: Usar destino o establecer predeterminado
        destino_final = carga_data.destino or "Destino no especificado"
        
        # Insertar nueva descarga CON TODOS LOS CAMPOS VINCULADOS DE LA CARGA
        query_insert = text("""
            INSERT INTO descargas (
                id_carga, fecha_descarga, hora_descarga, destino,
                m3_descargados, m3_descargados_g1, m3_descargados_g2,
                id_empresa, nombre_operador_descarga, 
                placas_gondola1_descarga, placas_gondola2_descarga,
                codigo_barras_ticket_descarga, codigo_barras_ticket_descarga_1,
                destino_id, origen_id
            ) VALUES (
                :id_carga, :fecha_descarga, :hora_descarga, :destino,
                :m3_descargados, :m3_descargados_g1, :m3_descargados_g2,
                :id_empresa, :nombre_operador,
                :placas_gondola1, :placas_gondola2,
                :ticket_g1, :ticket_g2,
                :destino_id, :origen_id
            )
        """)
        
        db.execute(query_insert, {
            "id_carga": descarga.id_carga,
            "fecha_descarga": descarga.fecha_descarga,
            "hora_descarga": descarga.hora_descarga,
            "destino": destino_final,
            "m3_descargados": total_m3_descargados,  # NUEVO CAMPO: suma de g1 + g2
            "m3_descargados_g1": descarga.m3_descargados_g1,
            "m3_descargados_g2": descarga.m3_descargados_g2 or 0,
            "id_empresa": carga_data.id_empresa,
            "nombre_operador": carga_data.nombre_operador,
            "placas_gondola1": carga_data.placas_gondola1,
            "placas_gondola2": carga_data.placas_gondola2,
            "ticket_g1": descarga.ticket_g1,
            "ticket_g2": descarga.ticket_g2,
            "destino_id": carga_data.destino_id,
            "origen_id": carga_data.origen_id
        })
        
        if descarga.observaciones is not None:
            query_update_obs = text("""
                UPDATE cargasdescargas 
                SET observaciones = :observaciones
                WHERE id_carga = :id_carga
            """)
            
            db.execute(query_update_obs, {
                "observaciones": descarga.observaciones,
                "id_carga": descarga.id_carga
            })
            
        db.commit()
        
        return {"ok": True, "message": "Descarga creada exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.put("/{descarga_id}")
def actualizar_descarga(
    descarga_id: int,
    descarga: DescargaUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar una descarga"""
    try:
        # Verificar si la descarga existe y obtener datos relacionados
        query_check = text("""
            SELECT d.id_carga, d.m3_descargados_g1, d.m3_descargados_g2, d.m3_descargados
            FROM descargas d
            WHERE d.id_descarga = :descarga_id
        """)
        descarga_actual = db.execute(query_check, {"descarga_id": descarga_id}).fetchone()
        
        if not descarga_actual:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        id_carga = descarga_actual.id_carga  # ✅ Definir id_carga aquí
        
        # Calcular los nuevos valores para m3_descargados
        m3_g1_final = descarga.m3_descargados_g1 if descarga.m3_descargados_g1 is not None else descarga_actual.m3_descargados_g1
        m3_g2_final = descarga.m3_descargados_g2 if descarga.m3_descargados_g2 is not None else descarga_actual.m3_descargados_g2
        total_m3_descargados = m3_g1_final + m3_g2_final
        
        # Construir query de actualización dinámicamente
        update_fields = []
        params = {"descarga_id": descarga_id}
        
        if descarga.fecha_descarga is not None:
            update_fields.append("fecha_descarga = :fecha_descarga")
            params["fecha_descarga"] = descarga.fecha_descarga
            
        if descarga.hora_descarga is not None:
            update_fields.append("hora_descarga = :hora_descarga")
            params["hora_descarga"] = descarga.hora_descarga
            
        if descarga.m3_descargados_g1 is not None:
            update_fields.append("m3_descargados_g1 = :m3_descargados_g1")
            params["m3_descargados_g1"] = descarga.m3_descargados_g1
            
        if descarga.m3_descargados_g2 is not None:
            update_fields.append("m3_descargados_g2 = :m3_descargados_g2")
            params["m3_descargados_g2"] = descarga.m3_descargados_g2
            
        if descarga.ticket_g1 is not None:
            update_fields.append("codigo_barras_ticket_descarga = :ticket_g1")
            params["ticket_g1"] = descarga.ticket_g1

        if descarga.ticket_g2 is not None:
            update_fields.append("codigo_barras_ticket_descarga_1 = :ticket_g2")
            params["ticket_g2"] = descarga.ticket_g2

        # SIEMPRE actualizar m3_descargados (la suma total)
        update_fields.append("m3_descargados = :m3_descargados")
        params["m3_descargados"] = total_m3_descargados

        # Si se proporcionan observaciones, actualizarlas en cargasdescargas
        observaciones_actualizadas = False
        if descarga.observaciones is not None:
            query_update_observaciones = text("""
                UPDATE cargasdescargas 
                SET observaciones = :observaciones
                WHERE id_carga = :id_carga
            """)
            db.execute(query_update_observaciones, {
                "observaciones": descarga.observaciones,
                "id_carga": id_carga
            })
            observaciones_actualizadas = True

        if update_fields:
            query_update = text(f"""
                UPDATE descargas 
                SET {', '.join(update_fields)}
                WHERE id_descarga = :descarga_id
            """)
            db.execute(query_update, params)
            db.commit()
            
            # Si se modificaron los m³, actualizar pagos_historial
            if any(field in ['m3_descargados_g1', 'm3_descargados_g2'] for field in update_fields):
                # Actualizar pagos_historial
                _actualizar_pagos_historial(db, id_carga, total_m3_descargados)
        
        mensaje = "Descarga actualizada exitosamente"
        if observaciones_actualizadas:
            mensaje += " y observaciones de la carga actualizadas"
            
        return {"ok": True, "message": mensaje}
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    
@router.put("/{descarga_id}/actualizar-m3")
def actualizar_m3_descargados(
    descarga_id: int,
    m3_data: dict,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar específicamente los m³ descargados y recalcular todo"""
    try:
        # Verificar si la descarga existe
        query_check = text("""
            SELECT id_carga, m3_descargados_g1, m3_descargados_g2
            FROM descargas 
            WHERE id_descarga = :descarga_id
        """)
        descarga_actual = db.execute(query_check, {"descarga_id": descarga_id}).fetchone()
        
        if not descarga_actual:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        # Actualizar los m³
        update_fields = []
        params = {"descarga_id": descarga_id}
        
        if 'm3_descargados_g1' in m3_data:
            update_fields.append("m3_descargados_g1 = :m3_descargados_g1")
            params["m3_descargados_g1"] = m3_data['m3_descargados_g1']
            
        if 'm3_descargados_g2' in m3_data:
            update_fields.append("m3_descargados_g2 = :m3_descargados_g2")
            params["m3_descargados_g2"] = m3_data['m3_descargados_g2']
        
        if update_fields:
            query_update = text(f"""
                UPDATE descargas 
                SET {', '.join(update_fields)}
                WHERE id_descarga = :descarga_id
            """)
            db.execute(query_update, params)
            db.commit()
            
            # Recalcular total m³ descargados para actualizar pagos
            m3_descargados_final = (
                (m3_data.get('m3_descargados_g1') or descarga_actual.m3_descargados_g1) +
                (m3_data.get('m3_descargados_g2') or descarga_actual.m3_descargados_g2 or 0)
            )
            
            # Actualizar pagos_historial
            _actualizar_pagos_historial(db, descarga_actual.id_carga, m3_descargados_final)
            
            return {
                "ok": True, 
                "message": "m³ actualizados correctamente",
                "nuevo_monto": "Recalculado automáticamente"
            }
        else:
            raise HTTPException(status_code=400, detail="No se proporcionaron datos para actualizar")
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.delete("/{descarga_id}")
def eliminar_descarga(
    descarga_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Eliminar una descarga y sus relaciones"""
    try:
        # Verificar si existe
        query_check = text("""
            SELECT id_descarga, id_carga 
            FROM descargas 
            WHERE id_descarga = :descarga_id
        """)
        existing = db.execute(query_check, {"descarga_id": descarga_id}).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        # Obtener viaje relacionado
        query_viaje = text("""
            SELECT viajes_id 
            FROM viajes 
            WHERE descarga_id = :descarga_id
        """)
        viaje = db.execute(query_viaje, {"descarga_id": descarga_id}).fetchone()

        # Si existe viaje, eliminar su historial y el viaje
        if viaje:
            db.execute(
                text("DELETE FROM pagos_historial WHERE viaje_id = :viaje_id"),
                {"viaje_id": viaje[0]}
            )
            db.execute(
                text("DELETE FROM viajes WHERE descarga_id = :descarga_id"),
                {"descarga_id": descarga_id}
            )

        # Finalmente eliminar la descarga
        result = db.execute(
            text("DELETE FROM descargas WHERE id_descarga = :descarga_id"),
            {"descarga_id": descarga_id}
        )
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")

        db.commit()

        return {"ok": True, "message": "Descarga eliminada exitosamente"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error eliminando descarga: {str(e)}")

@router.get("/{descarga_id}/detalles")
def obtener_detalles_descarga(
    descarga_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener detalles completos de una descarga"""
    try:
        query = text("""
            SELECT 
                d.id_descarga,
                d.id_carga,
                c.folio,
                d.fecha_descarga,
                d.hora_descarga,
                COALESCE(d.nombre_operador_descarga, o.nombre_operador) as nombre_operador,
                o.placas_tractocamion,                              -- PLACAS TRACTO
                COALESCE(d.placas_gondola1_descarga, c.placas_gondola1) as placas_gondola1,  -- PLACAS GÓNDOLA 1
                COALESCE(d.placas_gondola2_descarga, c.placas_gondola2) as placas_gondola2,  -- PLACAS GÓNDOLA 2
                d.m3_descargados_g1 as m3_mina,
                d.m3_descargados as m3_gondola1,
                COALESCE(d.m3_descargados_g2, 0) as m3_gondola2,
                c.total_m3_cargados,
                (d.m3_descargados_g1 + d.m3_descargados + COALESCE(d.m3_descargados_g2, 0)) as total_m3,
                (c.total_m3_cargados - (d.m3_descargados_g1 + d.m3_descargados + COALESCE(d.m3_descargados_g2, 0))) as diferencia,
                d.codigo_barras_ticket_descarga as ticket_g1,
                d.codigo_barras_ticket_descarga_1 as ticket_g2,
                COALESCE(d.destino, c.destino) as destino,
                c.id_operador,
                o.nombre_operador as nombre_operador_carga,
                d.conciliado  -- NUEVO CAMPO: estado de conciliación
            FROM descargas d
            INNER JOIN cargasdescargas c ON d.id_carga = c.id_carga
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            WHERE d.id_descarga = :descarga_id
        """)
        
        descarga = db.execute(query, {"descarga_id": descarga_id}).fetchone()
        
        if not descarga:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        return {
            "id_descarga": descarga.id_descarga,
            "id_carga": descarga.id_carga,
            "folio": descarga.folio,
            "fecha_descarga": str(descarga.fecha_descarga),
            "hora_descarga": str(descarga.hora_descarga) if descarga.hora_descarga else None,
            "nombre_operador": descarga.nombre_operador,
            "placas_tractocamion": descarga.placas_tractocamion,
            "placas_gondola1": descarga.placas_gondola1,
            "placas_gondola2": descarga.placas_gondola2,
            "m3_mina": float(descarga.m3_mina),
            "m3_gondola1": float(descarga.m3_gondola1),
            "m3_gondola2": float(descarga.m3_gondola2),
            "m3_cargados": float(descarga.total_m3_cargados),
            "total_m3": float(descarga.total_m3),
            "diferencia": float(descarga.diferencia),
            "ticket_g1": descarga.ticket_g1,
            "ticket_g2": descarga.ticket_g2,
            "destino": descarga.destino,
            "id_operador": descarga.id_operador,
            "nombre_operador_carga": descarga.nombre_operador_carga,
            "conciliado": bool(descarga.conciliado)  # NUEVO CAMPO
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional, Dict
from pydantic import BaseModel
from sqlalchemy import text
from datetime import datetime

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/lasdescargas", tags=["lasdescargas"])

# ====== Modelos ======
class DescargaOut(BaseModel):
    id_descarga: int
    id_carga: int
    folio: str
    fecha_descarga: str
    fecha_carga: str  # NUEVO CAMPO
    hora_descarga: Optional[str] = None
    nombre_operador: str
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    m3_cargados: float
    m3_descargados_g1: float
    m3_descargados_g2: float
    total_m3_descargados: float
    diferencia: float
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    destino: str
    conciliado: Optional[bool] = False
    concilio_numero: Optional[int] = None
    proveedor: Optional[str] = None
    observaciones: Optional[str] = None
    
class DescargaCreate(BaseModel):
    id_carga: int
    fecha_descarga: str
    hora_descarga: Optional[str] = None
    m3_descargados_g1: float
    m3_descargados_g2: Optional[float] = 0
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    observaciones: Optional[str] = None

class DescargaUpdate(BaseModel):
    fecha_descarga: Optional[str] = None
    hora_descarga: Optional[str] = None
    m3_descargados_g1: Optional[float] = None
    m3_descargados_g2: Optional[float] = None
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    obtener_detalles_descarga: Optional[bool] = False
    observaciones: Optional[str] = None

class DescargasList(BaseModel):
    items: List[DescargaOut]
    total: int
    total_m3_cargados: float
    total_m3_descargados: float
    total_diferencia: float

class CargaDisponible(BaseModel):
    id_carga: int
    folio: str
    nombre_operador: str
    total_m3_cargados: float
    fecha_carga: str
    destino: str

class ConciliarLoteIn(BaseModel):
    ids_descargas: list[int]
    concilio_numero: Optional[int] = None

class OperadorSelect(BaseModel):
    nombre_operador: str
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    capacidad_carga_m3: Optional[float] = None

# ====== Servicios Auxiliares ======
def _calcular_totales_y_diferencia(m3_cargados: float, m3_descargados_g1: float, m3_descargados_g2: float) -> tuple:
    """Calcular totales y diferencia (descargados - cargados)"""
    total_m3_descargados = m3_descargados_g1 + (m3_descargados_g2 or 0)
    diferencia = total_m3_descargados - m3_cargados  # INVERTIDO: descargados - cargados
    return total_m3_descargados, diferencia

def _actualizar_pagos_historial(db: Session, id_carga: int, m3_descargados: float):
    """Actualizar pagos_historial cuando cambian los m³ descargados"""
    try:
        # Obtener datos de la carga para recalcular montos
        query_carga = text("""
            SELECT c.origen_id, c.destino_id, c.estado_pago, c.fecha_limite_pago,
                   v.viajes_id
            FROM cargasdescargas c
            LEFT JOIN viajes v ON c.id_carga = v.carga_id
            WHERE c.id_carga = :id_carga
        """)
        carga_data = db.execute(query_carga, {"id_carga": id_carga}).fetchone()
        
        if not carga_data or not carga_data.viajes_id:
            return
        
        viaje_id = carga_data.viajes_id
        origen_id = carga_data.origen_id
        destino_id = carga_data.destino_id
        
        # Buscar tarifa vigente
        query_tarifa = text("""
            SELECT tarifas_id, multiplicador 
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
        
        # Calcular nuevo monto
        nuevo_monto = 0.00
        tarifa_id = None
        
        if tarifa:
            tarifa_id = tarifa[0]
            multiplicador = float(tarifa[1])
            nuevo_monto = m3_descargados * multiplicador
        
        # Determinar estado del pago
        estado_pago = 'Pendiente'
        esta_pagado = 0
        
        if carga_data.estado_pago == 'Pagado':
            estado_pago = 'Pagado'
            esta_pagado = 1
        elif carga_data.fecha_limite_pago:
            if carga_data.fecha_limite_pago < datetime.now().date():
                estado_pago = 'Expirado'
            elif (carga_data.fecha_limite_pago - datetime.now().date()).days <= 3:
                estado_pago = 'Próximo a pagar'
        
        # Actualizar o crear pago_historial
        query_check_pago = text("SELECT id FROM pagos_historial WHERE viaje_id = :viaje_id")
        pago_existente = db.execute(query_check_pago, {"viaje_id": viaje_id}).fetchone()
        
        if pago_existente:
            # Actualizar pago existente
            query_update_pago = text("""
                UPDATE pagos_historial 
                SET monto = :monto,
                    tarifa_id = :tarifa_id,
                    estado = :estado,
                    esta_pagado = :esta_pagado
                WHERE viaje_id = :viaje_id
            """)
            db.execute(query_update_pago, {
                "monto": nuevo_monto,
                "tarifa_id": tarifa_id,
                "estado": estado_pago,
                "esta_pagado": esta_pagado,
                "viaje_id": viaje_id
            })
        else:
            # Crear nuevo pago
            query_insert_pago = text("""
                INSERT INTO pagos_historial (
                    viaje_id, tarifa_id, monto, fecha_pago, estado, 
                    fecha_creacion, esta_pagado
                ) VALUES (
                    :viaje_id, :tarifa_id, :monto, NULL, :estado,
                    NOW(), :esta_pagado
                )
            """)
            db.execute(query_insert_pago, {
                "viaje_id": viaje_id,
                "tarifa_id": tarifa_id,
                "monto": nuevo_monto,
                "estado": estado_pago,
                "esta_pagado": esta_pagado
            })
        
        db.commit()
        
    except Exception as e:
        db.rollback()
        print(f"Error actualizando pagos_historial: {str(e)}")

# ====== Endpoints ======
@router.get("/", response_model=DescargasList)
def listar_descargas(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener todas las descargas con información de cargas relacionadas"""
    try:
        query = text("""
        SELECT 
            d.id_descarga,
            d.id_carga,
            c.folio,
            d.fecha_descarga,
            d.hora_descarga,
            c.fecha_carga,
            
            COALESCE(on_nuevo.nombre_operador) as nombre_operador,
            
            COALESCE(ov.placas_tractocamion, o_viejo.placas_tractocamion, '') as placas_tractocamion,
            
            COALESCE(ov.placas_gondola1, o_viejo.placas_gondola1, '') as placas_gondola1,
            
            COALESCE(ov.placas_gondola2, o_viejo.placas_gondola2, '') as placas_gondola2,
            
            c.total_m3_cargados AS m3_cargados,
            d.m3_descargados_g1,
            COALESCE(d.m3_descargados_g2, 0) as m3_descargados_g2,
            d.m3_descargados AS total_m3_descargados,
            (d.m3_descargados - c.total_m3_cargados) AS diferencia,
            d.codigo_barras_ticket_descarga as ticket_g1,
            d.codigo_barras_ticket_descarga_1 as ticket_g2,
            COALESCE(d.destino, c.destino) as destino,
            d.conciliado,
            d.concilio_numero,
            p.proveedor_nombre as proveedor,
            c.observaciones
        FROM descargas d
        INNER JOIN cargasdescargas c ON d.id_carga = c.id_carga

        -- RUTA NUEVA: A través de id_operador_version
        LEFT JOIN operador_versiones ov ON c.id_operador_version = ov.id_operador_version
        LEFT JOIN operadores_nuevo on_nuevo ON ov.id_operador = on_nuevo.id_operador

        -- RUTA VIEJA: A través del id_operador directo (suponiendo que numero_operador es el ID viejo)
        LEFT JOIN operadores o_viejo ON c.id_operador = o_viejo.numero_operador

        LEFT JOIN proveedores p ON c.proveedor_id = p.proveedor_id
        ORDER BY d.fecha_descarga DESC, d.id_descarga DESC;
        """)
        
        descargas = db.execute(query).fetchall()
        
        items = []
        total_m3_cargados = 0.0
        total_m3_descargados = 0.0
        total_diferencia = 0.0
        
        for descarga in descargas:
            m3_cargados = float(descarga.m3_cargados)
            m3_descargados_g1 = float(descarga.m3_descargados_g1)
            m3_descargados_g2 = float(descarga.m3_descargados_g2)
            total_m3 = float(descarga.total_m3_descargados)
            diferencia = float(descarga.diferencia)
            
            # LIMPIAR EL NOMBRE DEL OPERADOR - QUITAR EL TELÉFONO
            nombre_operador_limpio = descarga.nombre_operador or "N/A"
            if '|' in nombre_operador_limpio:
                nombre_operador_limpio = nombre_operador_limpio.split('|')[0].strip()
            
            # Manejar el campo conciliado (puede ser None en registros antiguos)
            conciliado_val = bool(descarga.conciliado) if descarga.conciliado is not None else False
            concilio_numero_val = descarga.concilio_numero if descarga.concilio_numero is not None else None

            items.append({
                "id_descarga": descarga.id_descarga,
                "id_carga": descarga.id_carga,
                "folio": descarga.folio,
                "fecha_descarga": str(descarga.fecha_descarga),
                "fecha_carga": str(descarga.fecha_carga),
                "hora_descarga": str(descarga.hora_descarga) if descarga.hora_descarga else None,
                "nombre_operador": nombre_operador_limpio,
                "placas_tractocamion": descarga.placas_tractocamion,
                "placas_gondola1": descarga.placas_gondola1,
                "placas_gondola2": descarga.placas_gondola2,
                "m3_cargados": m3_cargados,
                "m3_descargados_g1": m3_descargados_g1,
                "m3_descargados_g2": m3_descargados_g2,
                "total_m3_descargados": total_m3,
                "diferencia": diferencia,
                "ticket_g1": descarga.ticket_g1,
                "ticket_g2": descarga.ticket_g2,
                "destino": descarga.destino or "N/A",
                "conciliado": conciliado_val,
                "concilio_numero": concilio_numero_val,
                "proveedor": descarga.proveedor or "",
                "observaciones": descarga.observaciones or ""
            })
            
            # Acumular totales
            total_m3_cargados += m3_cargados
            total_m3_descargados += total_m3
            total_diferencia += diferencia
        
        return {
            "items": items, 
            "total": len(items),
            "total_m3_cargados": total_m3_cargados,
            "total_m3_descargados": total_m3_descargados,
            "total_diferencia": total_diferencia
        }
        
    except Exception as e:
        import traceback
        print(f"Error en listar_descargas: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


# ====== Endpoints de conciliación ======
@router.put("/{id_descarga}/conciliar")
def conciliar_descarga_individual(
    id_descarga: int,
    concilio_numero: int,  # NUEVO: Recibir número como query parameter
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Marcar una descarga como conciliada con número específico"""
    try:
        if not concilio_numero or concilio_numero <= 0:
            raise HTTPException(status_code=400, detail="Número de concilio inválido")
        
        # Verificar si existe
        query_check = text("""
            SELECT id_descarga 
            FROM descargas 
            WHERE id_descarga = :id
        """)
        descarga_existente = db.execute(query_check, {"id": id_descarga}).fetchone()
        
        if not descarga_existente:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        # Actualizar ambas columnas
        query_update = text("""
            UPDATE descargas 
            SET conciliado = 1,
                concilio_numero = :concilio_numero 
            WHERE id_descarga = :id
        """)
        
        result = db.execute(query_update, {
            "id": id_descarga,
            "concilio_numero": concilio_numero
        })
        db.commit()
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
            
        return {
            "ok": True, 
            "concilio_numero": concilio_numero,
            "message": f"Descarga marcada como conciliada en Concilio {concilio_numero}"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al conciliar: {str(e)}")
    
@router.put("/{id_descarga}/desconciliar")
def desconciliar_descarga(
    id_descarga: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Desmarcar una descarga como conciliada"""
    try:
        # Verificar si existe
        query_check = text("""
            SELECT id_descarga 
            FROM descargas 
            WHERE id_descarga = :id
        """)
        descarga_existente = db.execute(query_check, {"id": id_descarga}).fetchone()
        
        if not descarga_existente:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        # Actualizar estado de conciliación (TINYINT(1) = 0 para false)
        query_update = text("""
            UPDATE descargas 
            SET conciliado = 0 
            WHERE id_descarga = :id
        """)
        
        result = db.execute(query_update, {"id": id_descarga})
        db.commit()
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
            
        return {"ok": True, "message": "Descarga desconciliada"}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al desconciliar: {str(e)}")


@router.post("/conciliar-lote")
def conciliar_descargas_lote(
    payload: ConciliarLoteIn,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Conciliar múltiples descargas a la vez con número de concilio"""
    try:
        if not payload.ids_descargas:
            raise HTTPException(status_code=400, detail="No se proporcionaron IDs de descargas")
        
        if not payload.concilio_numero or payload.concilio_numero <= 0:
            raise HTTPException(status_code=400, detail="Número de concilio inválido")
        
        # Usar parámetros nombrados para seguridad
        placeholders = ', '.join([f':id_{i}' for i in range(len(payload.ids_descargas))])
        params = {f'id_{i}': id_val for i, id_val in enumerate(payload.ids_descargas)}
        params['concilio_numero'] = payload.concilio_numero
        
        # Actualizar ambas columnas: conciliado = 1 y concilio_numero
        query_update = text(f"""
            UPDATE descargas 
            SET conciliado = 1, 
                concilio_numero = :concilio_numero 
            WHERE id_descarga IN ({placeholders})
        """)
        
        result = db.execute(query_update, params)
        db.commit()
        
        return {
            "ok": True, 
            "conciliadas": result.rowcount,
            "concilio_numero": payload.concilio_numero,
            "message": f"{result.rowcount} descarga(s) marcada(s) en Concilio {payload.concilio_numero}"
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al conciliar en lote: {str(e)}")
    
@router.get("/cargas-disponibles")
def listar_cargas_sin_descarga(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        query = text("""
            SELECT 
                c.id_carga,
                c.folio,
                c.id_operador,
                c.id_empresa,
                COALESCE(op.nombre_operador, c.nombre_operador) AS nombre_operador,
                c.total_m3_cargados,
                c.fecha_carga,
                c.destino,
                COALESCE(ov.placas_tractocamion, c.placas_tractocamion) AS placas_tracto,
                COALESCE(ov.placas_gondola1, c.placas_gondola1) AS placas_g1,
                COALESCE(ov.placas_gondola2, c.placas_gondola2) AS placas_g2,
                p.proveedor_nombre as proveedor,
                c.observaciones
            FROM cargasdescargas c
            LEFT JOIN operador_versiones ov 
                ON c.id_operador_version = ov.id_operador_version
            LEFT JOIN operadores_nuevo op 
                ON ov.id_operador = op.id_operador
            LEFT JOIN descargas d ON c.id_carga = d.id_carga
            LEFT JOIN proveedores p ON c.proveedor_id = p.proveedor_id
            WHERE d.id_descarga IS NULL 
              AND c.estado_carga != 'Cancelada'
            ORDER BY c.fecha_carga DESC, c.id_carga DESC
        """)
        
        cargas = db.execute(query).fetchall()
        
        return {
            "cargas": [
                {
                    "id_carga": carga.id_carga,
                    "folio": carga.folio,
                    "id_operador": carga.id_operador,
                    "id_empresa": carga.id_empresa,
                    "nombre_operador": carga.nombre_operador or "Sin nombre",
                    "total_m3_cargados": float(carga.total_m3_cargados),
                    "fecha_carga": str(carga.fecha_carga),
                    "placas_tracto": carga.placas_tracto or "",
                    "placas_g1": carga.placas_g1 or "",
                    "placas_g2": carga.placas_g2 or "",
                    "proveedor": carga.proveedor or "",
                    "observaciones": carga.observaciones or ""
                }
                for carga in cargas
            ]
        }
    except Exception as e:
        print(f"Error en cargas-disponibles: {str(e)}") # Log para debug
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    
@router.get("/operadores")
def listar_operadores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de operadores con placas del tracto (sin teléfono)"""
    try:
        query = text("""
            SELECT 
                numero_operador,
                nombre_operador,
                placas_tractocamion,
                placas_gondola1,
                placas_gondola2,
                capacidad_carga_m3
            FROM operadores 
            ORDER BY nombre_operador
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
                    "capacidad_carga_m3": float(op.capacidad_carga_m3) if op.capacidad_carga_m3 else 0.0
                }
                for op in operadores
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.post("/")
def crear_descarga(
    descarga: DescargaCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Crear nueva descarga"""
    try:
        # Verificar si la carga existe y obtener sus datos
        query_carga = text("""
            SELECT 
                c.folio, c.id_operador, o.nombre_operador, c.total_m3_cargados,
                c.destino, c.destino_id, c.placas_gondola1, c.placas_gondola2,
                c.id_empresa, c.origen_id, c.observaciones
            FROM cargasdescargas c
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            WHERE c.id_carga = :id_carga
        """)
        carga_data = db.execute(query_carga, {"id_carga": descarga.id_carga}).fetchone()
        
        if not carga_data:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        # Verificar si ya existe una descarga para esta carga
        query_check = text("SELECT id_descarga FROM descargas WHERE id_carga = :id_carga")
        existing = db.execute(query_check, {"id_carga": descarga.id_carga}).fetchone()
        
        if existing:
            raise HTTPException(status_code=400, detail="Ya existe una descarga para esta carga")
        
        # Calcular totales
        total_m3_descargados = descarga.m3_descargados_g1 + (descarga.m3_descargados_g2 or 0)
        
        # CORRECCIÓN: Usar destino o establecer predeterminado
        destino_final = carga_data.destino or "Destino no especificado"
        
        # Insertar nueva descarga CON TODOS LOS CAMPOS VINCULADOS DE LA CARGA
        query_insert = text("""
            INSERT INTO descargas (
                id_carga, fecha_descarga, hora_descarga, destino,
                m3_descargados, m3_descargados_g1, m3_descargados_g2,
                id_empresa, nombre_operador_descarga, 
                placas_gondola1_descarga, placas_gondola2_descarga,
                codigo_barras_ticket_descarga, codigo_barras_ticket_descarga_1,
                destino_id, origen_id
            ) VALUES (
                :id_carga, :fecha_descarga, :hora_descarga, :destino,
                :m3_descargados, :m3_descargados_g1, :m3_descargados_g2,
                :id_empresa, :nombre_operador,
                :placas_gondola1, :placas_gondola2,
                :ticket_g1, :ticket_g2,
                :destino_id, :origen_id
            )
        """)
        
        db.execute(query_insert, {
            "id_carga": descarga.id_carga,
            "fecha_descarga": descarga.fecha_descarga,
            "hora_descarga": descarga.hora_descarga,
            "destino": destino_final,
            "m3_descargados": total_m3_descargados,  # NUEVO CAMPO: suma de g1 + g2
            "m3_descargados_g1": descarga.m3_descargados_g1,
            "m3_descargados_g2": descarga.m3_descargados_g2 or 0,
            "id_empresa": carga_data.id_empresa,
            "nombre_operador": carga_data.nombre_operador,
            "placas_gondola1": carga_data.placas_gondola1,
            "placas_gondola2": carga_data.placas_gondola2,
            "ticket_g1": descarga.ticket_g1,
            "ticket_g2": descarga.ticket_g2,
            "destino_id": carga_data.destino_id,
            "origen_id": carga_data.origen_id
        })
        
        if descarga.observaciones is not None:
            query_update_obs = text("""
                UPDATE cargasdescargas 
                SET observaciones = :observaciones
                WHERE id_carga = :id_carga
            """)
            
            db.execute(query_update_obs, {
                "observaciones": descarga.observaciones,
                "id_carga": descarga.id_carga
            })
            
        db.commit()
        
        return {"ok": True, "message": "Descarga creada exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.put("/{descarga_id}")
def actualizar_descarga(
    descarga_id: int,
    descarga: DescargaUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar una descarga"""
    try:
        # Verificar si la descarga existe y obtener datos relacionados
        query_check = text("""
            SELECT d.id_carga, d.m3_descargados_g1, d.m3_descargados_g2, d.m3_descargados
            FROM descargas d
            WHERE d.id_descarga = :descarga_id
        """)
        descarga_actual = db.execute(query_check, {"descarga_id": descarga_id}).fetchone()
        
        if not descarga_actual:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        id_carga = descarga_actual.id_carga  # ✅ Definir id_carga aquí
        
        # Calcular los nuevos valores para m3_descargados
        m3_g1_final = descarga.m3_descargados_g1 if descarga.m3_descargados_g1 is not None else descarga_actual.m3_descargados_g1
        m3_g2_final = descarga.m3_descargados_g2 if descarga.m3_descargados_g2 is not None else descarga_actual.m3_descargados_g2
        total_m3_descargados = m3_g1_final + m3_g2_final
        
        # Construir query de actualización dinámicamente
        update_fields = []
        params = {"descarga_id": descarga_id}
        
        if descarga.fecha_descarga is not None:
            update_fields.append("fecha_descarga = :fecha_descarga")
            params["fecha_descarga"] = descarga.fecha_descarga
            
        if descarga.hora_descarga is not None:
            update_fields.append("hora_descarga = :hora_descarga")
            params["hora_descarga"] = descarga.hora_descarga
            
        if descarga.m3_descargados_g1 is not None:
            update_fields.append("m3_descargados_g1 = :m3_descargados_g1")
            params["m3_descargados_g1"] = descarga.m3_descargados_g1
            
        if descarga.m3_descargados_g2 is not None:
            update_fields.append("m3_descargados_g2 = :m3_descargados_g2")
            params["m3_descargados_g2"] = descarga.m3_descargados_g2
            
        if descarga.ticket_g1 is not None:
            update_fields.append("codigo_barras_ticket_descarga = :ticket_g1")
            params["ticket_g1"] = descarga.ticket_g1

        if descarga.ticket_g2 is not None:
            update_fields.append("codigo_barras_ticket_descarga_1 = :ticket_g2")
            params["ticket_g2"] = descarga.ticket_g2

        # SIEMPRE actualizar m3_descargados (la suma total)
        update_fields.append("m3_descargados = :m3_descargados")
        params["m3_descargados"] = total_m3_descargados

        # Si se proporcionan observaciones, actualizarlas en cargasdescargas
        observaciones_actualizadas = False
        if descarga.observaciones is not None:
            query_update_observaciones = text("""
                UPDATE cargasdescargas 
                SET observaciones = :observaciones
                WHERE id_carga = :id_carga
            """)
            db.execute(query_update_observaciones, {
                "observaciones": descarga.observaciones,
                "id_carga": id_carga
            })
            observaciones_actualizadas = True

        if update_fields:
            query_update = text(f"""
                UPDATE descargas 
                SET {', '.join(update_fields)}
                WHERE id_descarga = :descarga_id
            """)
            db.execute(query_update, params)
            db.commit()
            
            # Si se modificaron los m³, actualizar pagos_historial
            if any(field in ['m3_descargados_g1', 'm3_descargados_g2'] for field in update_fields):
                # Actualizar pagos_historial
                _actualizar_pagos_historial(db, id_carga, total_m3_descargados)
        
        mensaje = "Descarga actualizada exitosamente"
        if observaciones_actualizadas:
            mensaje += " y observaciones de la carga actualizadas"
            
        return {"ok": True, "message": mensaje}
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    
@router.put("/{descarga_id}/actualizar-m3")
def actualizar_m3_descargados(
    descarga_id: int,
    m3_data: dict,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Actualizar específicamente los m³ descargados y recalcular todo"""
    try:
        # Verificar si la descarga existe
        query_check = text("""
            SELECT id_carga, m3_descargados_g1, m3_descargados_g2
            FROM descargas 
            WHERE id_descarga = :descarga_id
        """)
        descarga_actual = db.execute(query_check, {"descarga_id": descarga_id}).fetchone()
        
        if not descarga_actual:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        # Actualizar los m³
        update_fields = []
        params = {"descarga_id": descarga_id}
        
        if 'm3_descargados_g1' in m3_data:
            update_fields.append("m3_descargados_g1 = :m3_descargados_g1")
            params["m3_descargados_g1"] = m3_data['m3_descargados_g1']
            
        if 'm3_descargados_g2' in m3_data:
            update_fields.append("m3_descargados_g2 = :m3_descargados_g2")
            params["m3_descargados_g2"] = m3_data['m3_descargados_g2']
        
        if update_fields:
            query_update = text(f"""
                UPDATE descargas 
                SET {', '.join(update_fields)}
                WHERE id_descarga = :descarga_id
            """)
            db.execute(query_update, params)
            db.commit()
            
            # Recalcular total m³ descargados para actualizar pagos
            m3_descargados_final = (
                (m3_data.get('m3_descargados_g1') or descarga_actual.m3_descargados_g1) +
                (m3_data.get('m3_descargados_g2') or descarga_actual.m3_descargados_g2 or 0)
            )
            
            # Actualizar pagos_historial
            _actualizar_pagos_historial(db, descarga_actual.id_carga, m3_descargados_final)
            
            return {
                "ok": True, 
                "message": "m³ actualizados correctamente",
                "nuevo_monto": "Recalculado automáticamente"
            }
        else:
            raise HTTPException(status_code=400, detail="No se proporcionaron datos para actualizar")
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.delete("/{descarga_id}")
def eliminar_descarga(
    descarga_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Eliminar una descarga y sus relaciones"""
    try:
        # Verificar si existe
        query_check = text("""
            SELECT id_descarga, id_carga 
            FROM descargas 
            WHERE id_descarga = :descarga_id
        """)
        existing = db.execute(query_check, {"descarga_id": descarga_id}).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        # Obtener viaje relacionado
        query_viaje = text("""
            SELECT viajes_id 
            FROM viajes 
            WHERE descarga_id = :descarga_id
        """)
        viaje = db.execute(query_viaje, {"descarga_id": descarga_id}).fetchone()

        # Si existe viaje, eliminar su historial y el viaje
        if viaje:
            db.execute(
                text("DELETE FROM pagos_historial WHERE viaje_id = :viaje_id"),
                {"viaje_id": viaje[0]}
            )
            db.execute(
                text("DELETE FROM viajes WHERE descarga_id = :descarga_id"),
                {"descarga_id": descarga_id}
            )

        # Finalmente eliminar la descarga
        result = db.execute(
            text("DELETE FROM descargas WHERE id_descarga = :descarga_id"),
            {"descarga_id": descarga_id}
        )
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")

        db.commit()

        return {"ok": True, "message": "Descarga eliminada exitosamente"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error eliminando descarga: {str(e)}")

@router.get("/{descarga_id}/detalles")
def obtener_detalles_descarga(
    descarga_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener detalles completos de una descarga"""
    try:
        query = text("""
            SELECT 
                d.id_descarga,
                d.id_carga,
                c.folio,
                d.fecha_descarga,
                d.hora_descarga,
                COALESCE(d.nombre_operador_descarga, o.nombre_operador) as nombre_operador,
                o.placas_tractocamion,                              -- PLACAS TRACTO
                COALESCE(d.placas_gondola1_descarga, c.placas_gondola1) as placas_gondola1,  -- PLACAS GÓNDOLA 1
                COALESCE(d.placas_gondola2_descarga, c.placas_gondola2) as placas_gondola2,  -- PLACAS GÓNDOLA 2
                d.m3_descargados_g1 as m3_mina,
                d.m3_descargados as m3_gondola1,
                COALESCE(d.m3_descargados_g2, 0) as m3_gondola2,
                c.total_m3_cargados,
                (d.m3_descargados_g1 + d.m3_descargados + COALESCE(d.m3_descargados_g2, 0)) as total_m3,
                (c.total_m3_cargados - (d.m3_descargados_g1 + d.m3_descargados + COALESCE(d.m3_descargados_g2, 0))) as diferencia,
                d.codigo_barras_ticket_descarga as ticket_g1,
                d.codigo_barras_ticket_descarga_1 as ticket_g2,
                COALESCE(d.destino, c.destino) as destino,
                c.id_operador,
                o.nombre_operador as nombre_operador_carga,
                d.conciliado  -- NUEVO CAMPO: estado de conciliación
            FROM descargas d
            INNER JOIN cargasdescargas c ON d.id_carga = c.id_carga
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            WHERE d.id_descarga = :descarga_id
        """)
        
        descarga = db.execute(query, {"descarga_id": descarga_id}).fetchone()
        
        if not descarga:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        
        return {
            "id_descarga": descarga.id_descarga,
            "id_carga": descarga.id_carga,
            "folio": descarga.folio,
            "fecha_descarga": str(descarga.fecha_descarga),
            "hora_descarga": str(descarga.hora_descarga) if descarga.hora_descarga else None,
            "nombre_operador": descarga.nombre_operador,
            "placas_tractocamion": descarga.placas_tractocamion,
            "placas_gondola1": descarga.placas_gondola1,
            "placas_gondola2": descarga.placas_gondola2,
            "m3_mina": float(descarga.m3_mina),
            "m3_gondola1": float(descarga.m3_gondola1),
            "m3_gondola2": float(descarga.m3_gondola2),
            "m3_cargados": float(descarga.total_m3_cargados),
            "total_m3": float(descarga.total_m3),
            "diferencia": float(descarga.diferencia),
            "ticket_g1": descarga.ticket_g1,
            "ticket_g2": descarga.ticket_g2,
            "destino": descarga.destino,
            "id_operador": descarga.id_operador,
            "nombre_operador_carga": descarga.nombre_operador_carga,
            "conciliado": bool(descarga.conciliado)  # NUEVO CAMPO
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
