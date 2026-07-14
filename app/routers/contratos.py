# app/routers/contratos.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional, List
from datetime import date

from ..db import get_db

router = APIRouter(prefix="/api/contratos", tags=["contratos"])

# ====== Modelos ======
class ContratoIn(BaseModel):
    nombre: str
    fecha_inicio: date
    fecha_fin: Optional[date] = None
    metros_cubicos_establecidos: float

class ContratoUpdate(BaseModel):
    nombre: str
    fecha_inicio: date
    fecha_fin: Optional[date] = None
    metros_cubicos_establecidos: float

class EstadoContratoIn(BaseModel):
    activo: bool

# ====== Endpoints ======

@router.get("")
def list_contratos(db: Session = Depends(get_db)):
    """
    Obtiene todos los contratos calculando el progreso real en base a las descargas
    de sus cargas asociadas. Incluye el estado 'activo'.
    """
    rows = db.execute(text("""
        SELECT 
            c.contrato_id,
            c.nombre,
            c.fecha_inicio,
            c.fecha_fin,
            c.metros_cubicos_establecidos,
            c.activo,
            -- Suma de m3 descargados filtrando por las cargas asociadas a este contrato
            COALESCE(SUM(d.m3_descargados), 0) AS metros_cubicos_actuales
        FROM contratos c
        LEFT JOIN cargasdescargas cg ON c.contrato_id = cg.contrato_id
        LEFT JOIN descargas d ON cg.id_carga = d.id_carga
        GROUP BY 
            c.contrato_id, c.nombre, c.fecha_inicio, c.fecha_fin, c.metros_cubicos_establecidos, c.activo
        ORDER BY c.activo DESC, c.fecha_inicio DESC
    """)).mappings().all()

    return {"items": [dict(r) for r in rows]}

@router.post("", status_code=status.HTTP_201_CREATED)
def crear_contrato(data: ContratoIn, db: Session = Depends(get_db)):
    """
    Crea un nuevo contrato (Abierto por defecto).
    """
    db.execute(text("""
        INSERT INTO contratos (
            nombre,
            fecha_inicio,
            fecha_fin,
            metros_cubicos_establecidos,
            activo
        ) VALUES (
            :nom, :fi, :ff, :m3est, 1
        )
    """), {
        "nom": data.nombre,
        "fi": data.fecha_inicio,
        "ff": data.fecha_fin,
        "m3est": data.metros_cubicos_establecidos
    })
    
    db.commit()
    return {"message": "Contrato creado correctamente"}

@router.put("/{contrato_id}")
def update_contrato(contrato_id: int, data: ContratoUpdate, db: Session = Depends(get_db)):
    """
    Modifica parámetros del contrato.
    """
    existe = db.execute(text("SELECT 1 FROM contratos WHERE contrato_id = :id"), {"id": contrato_id}).first()
    if not existe:
        raise HTTPException(status_code=404, detail="Contrato no encontrado")

    db.execute(text("""
        UPDATE contratos
        SET 
            nombre = :nom,
            fecha_inicio = :fi,
            fecha_fin = :ff,
            metros_cubicos_establecidos = :m3est
        WHERE contrato_id = :id
    """), {
        "nom": data.nombre,
        "fi": data.fecha_inicio,
        "ff": data.fecha_fin,
        "m3est": data.metros_cubicos_establecidos,
        "id": contrato_id
    })

    db.commit()
    return {"message": "Contrato actualizado correctamente"}

@router.patch("/{contrato_id}/estado")
def cambiar_estado_contrato(contrato_id: int, data: EstadoContratoIn, db: Session = Depends(get_db)):
    """
    Cierra o abre un contrato. Si se cierra, asigna automáticamente la fecha de fin al día de hoy.
    """
    existe = db.execute(text("SELECT 1 FROM contratos WHERE contrato_id = :id"), {"id": contrato_id}).first()
    if not existe:
        raise HTTPException(status_code=404, detail="Contrato no encontrado")

    hoy = date.today()

    if not data.activo:
        # Si se va a CERRAR (activo = 0), guardamos la fecha de fin hoy
        db.execute(text("""
            UPDATE contratos 
            SET activo = 0, fecha_fin = :fecha 
            WHERE contrato_id = :id
        """), {"fecha": hoy, "id": contrato_id})
        msg = "Contrato cerrado formalmente el día de hoy."
    else:
        # Si se va a REABRIR (activo = 1), removemos o reseteamos la fecha fin (o la dejamos nula para extensión)
        db.execute(text("""
            UPDATE contratos 
            SET activo = 1, fecha_fin = NULL 
            WHERE contrato_id = :id
        """), {"id": contrato_id})
        msg = "Contrato reabierto exitosamente."

    db.commit()
    return {"message": msg}
