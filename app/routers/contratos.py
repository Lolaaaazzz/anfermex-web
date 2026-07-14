# app/routers/contratos.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional, List
from datetime import date

from ..db import get_db
# from ..auth import get_current_user # Descomenta si usas autenticación

router = APIRouter(prefix="/api/contratos", tags=["contratos"])

# ====== Modelos ======
class ContratoIn(BaseModel):
    nombre: str
    fecha_inicio: date
    fecha_fin: date
    metros_cubicos_establecidos: float

class ContratoUpdate(BaseModel):
    nombre: str
    fecha_inicio: date
    fecha_fin: date
    metros_cubicos_establecidos: float

# ====== Endpoints ======

@router.get("")
def list_contratos(db: Session = Depends(get_db)):
    """
    Obtiene todos los contratos y calcula los m3 actuales dinámicamente
    sumando las descargas vinculadas a los concilios de cada contrato.
    """
    rows = db.execute(text("""
        SELECT 
            c.contrato_id,
            c.nombre,
            c.fecha_inicio,
            c.fecha_fin,
            c.metros_cubicos_establecidos,
            -- Sumamos los m3 de las descargas vinculadas a sus concilios. 
            -- Si no hay descargas, devuelve 0 usando COALESCE.
            COALESCE(SUM(d.m3_descargados), 0) AS metros_cubicos_actuales
        FROM contratos c
        LEFT JOIN concilios con ON c.contrato_id = con.contrato_id
        LEFT JOIN descargas d ON con.id_concilio = d.id_concilio
        GROUP BY 
            c.contrato_id, c.nombre, c.fecha_inicio, c.fecha_fin, c.metros_cubicos_establecidos
        ORDER BY c.fecha_inicio DESC
    """)).mappings().all()

    return {"items": [dict(r) for r in rows]}

@router.post("", status_code=status.HTTP_201_CREATED)
def crear_contrato(data: ContratoIn, db: Session = Depends(get_db)):
    """
    Crea un nuevo contrato.
    """
    db.execute(text("""
        INSERT INTO contratos (
            nombre,
            fecha_inicio,
            fecha_fin,
            metros_cubicos_establecidos,
            metros_cubicos_actuales
        ) VALUES (
            :nom, :fi, :ff, :m3est, 0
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
    Modifica los parámetros de un contrato existente.
    """
    # Verificar existencia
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
