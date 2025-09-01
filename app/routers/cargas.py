
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter()

class CargaIn(BaseModel):
    folio: str
    fecha_carga: str
    hora_carga: Optional[str] = None
    id_operador: int
    nombre_operador: Optional[str] = None
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    id_empresa: int
    destino: str
    total_m3_cargados: float

@router.get("/cargas")
def listar_cargas(date_from: str = Query(None), date_to: str = Query(None), db: Session = Depends(get_db)):
    df = "AND c.fecha_carga >= :df" if date_from else ""
    dt = "AND c.fecha_carga <= :dt" if date_to else ""
    sql = f"""
        SELECT c.id_carga AS id, c.folio, c.fecha_carga, c.hora_carga,
               c.nombre_operador AS operador, o.numero_telefono AS tel_operador,
               c.placas_tractocamion AS placas_tracto, c.placas_gondola1 AS gondola1, c.placas_gondola2 AS gondola2,
               c.destino, c.total_m3_cargados AS m3_cargados
        FROM cargasdescargas c
        LEFT JOIN operadores o ON o.numero_operador = c.id_operador
        WHERE 1=1 {df} {dt}
        ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": rows}

@router.post("/cargas")
def crear_carga(data: CargaIn, db: Session = Depends(get_db)):
    sql = text("""
        INSERT INTO cargasdescargas (folio, fecha_carga, hora_carga, id_operador, nombre_operador,
            placas_tractocamion, placas_gondola1, placas_gondola2, id_empresa, destino, total_m3_cargados)
        VALUES (:folio, :fecha, :hora, :op, :nom, :pt, :g1, :g2, :emp, :dest, :m3)
    """)
    db.execute(sql, {
        "folio": data.folio, "fecha": data.fecha_carga, "hora": data.hora_carga,
        "op": data.id_operador, "nom": data.nombre_operador, "pt": data.placas_tractocamion,
        "g1": data.placas_gondola1, "g2": data.placas_gondola2, "emp": data.id_empresa,
        "dest": data.destino, "m3": data.total_m3_cargados
    })
    db.commit()
    return {"ok": True}
