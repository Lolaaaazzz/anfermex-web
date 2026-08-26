from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional, List
from datetime import date

from ..db import get_db
from ..deps import role_required  # si luego quieres RBAC

router = APIRouter(prefix="/api/tarifas", tags=["tarifas"])

class TarifaIn(BaseModel):
    origen_id: int
    destino_id: int
    distancia_km: float
    multiplicador: float
    fecha_inicio: Optional[date] = None   # default 2024-01-01


class TarifaUpdate(BaseModel):
    distancia_km: float
    multiplicador: float
    
@router.get("/vigentes")
def list_tarifas_vigentes(db: Session = Depends(get_db)):
    rows = db.execute(text("""
        SELECT 
            t.tarifas_id,
            t.origen_id,
            o.lugares_nombre  AS origen_nombre,
            t.destino_id,
            d.lugares_nombre  AS destino_nombre,
            t.distancia_km,
            t.multiplicador,
            t.fecha_inicio,
            t.fecha_fin
        FROM tarifas t
        INNER JOIN lugares o ON o.lugares_id = t.origen_id
        INNER JOIN lugares d ON d.lugares_id = t.destino_id
        WHERE t.fecha_fin IS NULL
        ORDER BY o.lugares_nombre, d.lugares_nombre
    """)).mappings().all()

    return {"items": [dict(r) for r in rows]}

@router.get("/historial/{origen_id}/{destino_id}")
def historial_tarifas(origen_id: int, destino_id: int, db: Session = Depends(get_db)):
    rows = db.execute(text("""
        SELECT 
            t.tarifas_id,
            t.origen_id,
            o.lugares_nombre AS origen_nombre,
            t.destino_id,
            d.lugares_nombre AS destino_nombre,
            t.distancia_km,
            t.multiplicador,
            t.fecha_inicio,
            t.fecha_fin
        FROM tarifas t
        INNER JOIN lugares o ON o.lugares_id = t.origen_id
        INNER JOIN lugares d ON d.lugares_id = t.destino_id
        WHERE t.origen_id = :o
          AND t.destino_id = :d
        ORDER BY t.fecha_inicio DESC
    """), {"o": origen_id, "d": destino_id}).mappings().all()

    return {"items": [dict(r) for r in rows]}

@router.get("/todas")
def list_todas_las_tarifas(db: Session = Depends(get_db)):
    rows = db.execute(text("""
        SELECT 
            t.tarifas_id AS tarifa_id,
            t.origen_id,
            o.lugares_nombre AS origen_nombre,
            t.destino_id,
            d.lugares_nombre AS destino_nombre,
            t.distancia_km,
            t.multiplicador,
            t.fecha_inicio,
            t.fecha_fin,
            (t.fecha_fin IS NULL) AS es_vigente
        FROM tarifas t
        INNER JOIN lugares o ON o.lugares_id = t.origen_id
        INNER JOIN lugares d ON d.lugares_id = t.destino_id
        ORDER BY es_vigente DESC, o.lugares_nombre, d.lugares_nombre, t.fecha_inicio DESC
    """)).mappings().all()

    return {"items": [dict(r) for r in rows]}

@router.get("/vigente/{origen_id}/{destino_id}")
def get_tarifa_vigente(origen_id: int, destino_id: int, db: Session = Depends(get_db)):
    row = db.execute(text("""
        SELECT 
            t.tarifas_id,
            t.origen_id,
            o.lugares_nombre AS origen_nombre,
            t.destino_id,
            d.lugares_nombre AS destino_nombre,
            t.distancia_km,
            t.multiplicador,
            t.fecha_inicio,
            t.fecha_fin
        FROM tarifas t
        INNER JOIN lugares o ON o.lugares_id = t.origen_id
        INNER JOIN lugares d ON d.lugares_id = t.destino_id
        WHERE t.origen_id = :o
          AND t.destino_id = :d
          AND t.fecha_fin IS NULL
        LIMIT 1
    """), {"o": origen_id, "d": destino_id}).mappings().first()

    if not row:
        raise HTTPException(status_code=404, detail="No existe tarifa vigente")

    return dict(row)

@router.post("", status_code=status.HTTP_201_CREATED)
def crear_tarifa(data: TarifaIn, db: Session = Depends(get_db)):
    fecha_inicio = data.fecha_inicio or date(2024, 1, 1)

    # Validar que no exista tarifa vigente
    existe = db.execute(text("""
        SELECT 1 FROM tarifas
        WHERE origen_id = :o
          AND destino_id = :d
          AND fecha_fin IS NULL
    """), {"o": data.origen_id, "d": data.destino_id}).first()

    if existe:
        raise HTTPException(
            status_code=409,
            detail="Ya existe una tarifa vigente para esta ruta"
        )

    db.execute(text("""
        INSERT INTO tarifas (
            origen_id,
            destino_id,
            distancia_km,
            multiplicador,
            fecha_inicio,
            fecha_fin
        ) VALUES (
            :o, :d, :km, :mult, :fi, NULL
        )
    """), {
        "o": data.origen_id,
        "d": data.destino_id,
        "km": data.distancia_km,
        "mult": data.multiplicador,
        "fi": fecha_inicio
    })

    db.commit()
    return {"message": "Tarifa creada correctamente"}

@router.put("/{tarifa_id}")
def update_tarifa(tarifa_id: int, data: TarifaUpdate, db: Session = Depends(get_db)):
    # Obtener tarifa actual
    actual = db.execute(text("""
        SELECT *
        FROM tarifas
        WHERE tarifas_id = :id
    """), {"id": tarifa_id}).mappings().first()

    if not actual:
        raise HTTPException(status_code=404, detail="Tarifa no encontrada")

    if actual["fecha_fin"] is not None:
        raise HTTPException(
            status_code=400,
            detail="No se puede editar una tarifa histórica"
        )

    hoy = date.today()

    # 1. Cerrar tarifa actual
    db.execute(text("""
        UPDATE tarifas
        SET fecha_fin = :fin
        WHERE tarifas_id = :id
    """), {"fin": hoy, "id": tarifa_id})

    # 2. Crear nueva versión
    db.execute(text("""
        INSERT INTO tarifas (
            origen_id,
            destino_id,
            distancia_km,
            multiplicador,
            fecha_inicio,
            fecha_fin
        ) VALUES (
            :o, :d, :km, :mult, :fi, NULL
        )
    """), {
        "o": actual["origen_id"],
        "d": actual["destino_id"],
        "km": data.distancia_km,
        "mult": data.multiplicador,
        "fi": hoy
    })

    db.commit()
    return {"message": "Tarifa actualizada (nueva versión creada)"}

@router.delete("/{tarifa_id}")
def delete_tarifa(tarifa_id: int, db: Session = Depends(get_db)):
    # Verificar existencia
    existe = db.execute(text("""
        SELECT 1 FROM tarifas WHERE tarifas_id = :id
    """), {"id": tarifa_id}).first()

    if not existe:
        raise HTTPException(status_code=404, detail="Tarifa no encontrada")

    # Verificar que no esté en pagos_historial
    usada = db.execute(text("""
        SELECT 1 FROM pagos_historial WHERE tarifa_id = :id LIMIT 1
    """), {"id": tarifa_id}).first()

    if usada:
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar una tarifa que ya fue usada en pagos"
        )

    db.execute(text("""
        DELETE FROM tarifas WHERE tarifas_id = :id
    """), {"id": tarifa_id})

    db.commit()
    return {"message": "Tarifa eliminada correctamente"}
