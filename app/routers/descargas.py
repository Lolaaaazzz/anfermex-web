
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter()

class DescargaIn(BaseModel):
    id_carga: int
    fecha_descarga: str
    hora_descarga: Optional[str] = None
    destino: str
    m3_cargados: float
    m3_descargados: float
    m3_descargados_g1: Optional[float] = None
    m3_descargados_g2: Optional[float] = None
    id_empresa: int
    nombre_operador_descarga: Optional[str] = None
    placas_gondola1_descarga: Optional[str] = None
    placas_gondola2_descarga: Optional[str] = None
    observaciones: Optional[str] = None
    codigo_barras_ticket_descarga: Optional[str] = None
    codigo_barras_ticket_descarga_1: Optional[str] = None

@router.get("/descargas")
def listar_descargas(date_from: str = Query(None), date_to: str = Query(None), db: Session = Depends(get_db)):
    df = "AND d.fecha_descarga >= :df" if date_from else ""
    dt = "AND d.fecha_descarga <= :dt" if date_to else ""
    sql = f"""
        SELECT d.id_descarga AS id, c.folio, d.fecha_descarga AS fecha,
               d.destino,
               COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
               COALESCE(d.placas_gondola1_descarga, c.placas_gondola1) AS placa_g1,
               COALESCE(d.placas_gondola2_descarga, c.placas_gondola2) AS placa_g2,
               COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
               d.m3_descargados_g1 AS m3_desc_g1,
               d.m3_descargados_g2 AS m3_desc_g2,
               d.m3_descargados AS total_m3,
               (d.m3_descargados - COALESCE(d.m3_cargados, c.total_m3_cargados)) AS dif,
               d.codigo_barras_ticket_descarga AS ticket_g1,
               d.codigo_barras_ticket_descarga_1 AS ticket_g2
        FROM descargas d
        JOIN cargasdescargas c ON c.id_carga = d.id_carga
        WHERE 1=1 {df} {dt}
        ORDER BY d.fecha_descarga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": rows}

@router.post("/descargas")
def crear_descarga(data: DescargaIn, db: Session = Depends(get_db)):
    sql = text("""
        INSERT INTO descargas (id_carga, fecha_descarga, hora_descarga, destino, m3_cargados, m3_descargados,
            m3_descargados_g1, m3_descargados_g2, id_empresa, nombre_operador_descarga,
            placas_gondola1_descarga, placas_gondola2_descarga, observaciones,
            codigo_barras_ticket_descarga, codigo_barras_ticket_descarga_1)
        VALUES (:idc, :fd, :hd, :dest, :m3c, :m3d, :g1, :g2, :emp, :op,
            :pg1, :pg2, :obs, :t1, :t2)
    """ )
    db.execute(sql, {
        "idc": data.id_carga, "fd": data.fecha_descarga, "hd": data.hora_descarga,
        "dest": data.destino, "m3c": data.m3_cargados, "m3d": data.m3_descargados,
        "g1": data.m3_descargados_g1, "g2": data.m3_descargados_g2, "emp": data.id_empresa,
        "op": data.nombre_operador_descarga, "pg1": data.placas_gondola1_descarga,
        "pg2": data.placas_gondola2_descarga, "obs": data.observaciones,
        "t1": data.codigo_barras_ticket_descarga, "t2": data.codigo_barras_ticket_descarga_1
    })
    db.commit()
    return {"ok": True}
