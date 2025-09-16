# app/routers/descargas.py
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

# NUEVO: sólo para el POST (modelo de entrada)
from pydantic import BaseModel
from typing import Optional
from datetime import date, time

router = APIRouter(prefix="/api", tags=["descargas"])

@router.get("/descargas")
def list_descargas(
    date_from: str | None = Query(None),
    date_to: str | None = Query(None),
    db: Session = Depends(get_db),
):
    df = "AND d.fecha_descarga >= :df" if date_from else ""
    dt = "AND d.fecha_descarga <= :dt" if date_to else ""

    sql = f"""
        SELECT
          d.id_descarga AS id,
          c.folio       AS folio,
          d.fecha_descarga AS fecha,
          COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
          COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
          d.m3_descargados_g1 AS m3_desc_g1,
          d.m3_descargados_g2 AS m3_desc_g2,
          d.codigo_barras_ticket_descarga   AS ticket_g1,
          d.codigo_barras_ticket_descarga_1 AS ticket_g2
        FROM descargas d
        JOIN cargasdescargas c ON c.id_carga = d.id_carga
        WHERE 1=1 {df} {dt}
        ORDER BY d.fecha_descarga, c.folio
    """

    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": [dict(r) for r in rows]}

# ================== NUEVO: modelo para crear ==================
class DescargaIn(BaseModel):
    id_carga: int
    id_empresa: int
    destino: str

    # Fechas/horas
    fecha_descarga: date
    hora_descarga: Optional[time] = None

    # Volúmenes (si no llega m3_descargados, se calcula = g1+g2)
    m3_cargados: float
    m3_descargados: Optional[float] = None
    m3_descargados_g1: Optional[float] = None
    m3_descargados_g2: Optional[float] = None

    # Snapshots / extras
    nombre_operador_descarga: Optional[str] = None
    placas_gondola1_descarga: Optional[str] = None
    placas_gondola2_descarga: Optional[str] = None
    observaciones: Optional[str] = None

    # Tickets (modo escáner)
    codigo_barras_ticket_descarga: Optional[str] = None
    codigo_barras_ticket_descarga_1: Optional[str] = None

@router.post("/descargas")
def crear_descarga(payload: DescargaIn, db: Session = Depends(get_db)):
    """
    Inserta una descarga en tabla `descargas`.
    Reglas:
      - Si no viene m3_descargados, se calcula como (g1 or 0) + (g2 or 0).
      - Requiere: id_carga, id_empresa, destino, fecha_descarga, m3_cargados y m3_descargados (directo o calculado).
    """
    # Calcular m3_descargados si no viene
    m3_desc = payload.m3_descargados
    if m3_desc is None:
        g1 = float(payload.m3_descargados_g1 or 0)
        g2 = float(payload.m3_descargados_g2 or 0)
        m3_desc = g1 + g2
        if m3_desc == 0:
            raise HTTPException(status_code=400, detail="m3_descargados requerido si no hay g1/g2")

    destino = (payload.destino or "").strip()
    if not destino:
        raise HTTPException(status_code=400, detail="destino es requerido")

    sql = text("""
        INSERT INTO descargas (
            id_carga,
            fecha_descarga,
            hora_descarga,
            destino,
            m3_cargados,
            m3_descargados,
            m3_descargados_g1,
            m3_descargados_g2,
            id_empresa,
            nombre_operador_descarga,
            placas_gondola1_descarga,
            placas_gondola2_descarga,
            observaciones,
            codigo_barras_ticket_descarga,
            codigo_barras_ticket_descarga_1
        ) VALUES (
            :id_carga,
            :fecha_descarga,
            :hora_descarga,
            :destino,
            :m3_cargados,
            :m3_descargados,
            :m3_descargados_g1,
            :m3_descargados_g2,
            :id_empresa,
            :nombre_operador_descarga,
            :placas_gondola1_descarga,
            :placas_gondola2_descarga,
            :observaciones,
            :codigo_barras_ticket_descarga,
            :codigo_barras_ticket_descarga_1
        )
    """)

    params = {
        "id_carga": payload.id_carga,
        "fecha_descarga": payload.fecha_descarga,      # DATE
        "hora_descarga": payload.hora_descarga,        # TIME or None
        "destino": destino,
        "m3_cargados": float(payload.m3_cargados),
        "m3_descargados": float(m3_desc),
        "m3_descargados_g1": float(payload.m3_descargados_g1) if payload.m3_descargados_g1 is not None else None,
        "m3_descargados_g2": float(payload.m3_descargados_g2) if payload.m3_descargados_g2 is not None else None,
        "id_empresa": payload.id_empresa,
        "nombre_operador_descarga": payload.nombre_operador_descarga or None,
        "placas_gondola1_descarga": payload.placas_gondola1_descarga or None,
        "placas_gondola2_descarga": payload.placas_gondola2_descarga or None,
        "observaciones": payload.observaciones or None,
        "codigo_barras_ticket_descarga": payload.codigo_barras_ticket_descarga or None,
        "codigo_barras_ticket_descarga_1": payload.codigo_barras_ticket_descarga_1 or None,
    }

    try:
        db.execute(sql, params)
        new_id = db.execute(text("SELECT LAST_INSERT_ID()")).scalar()
        db.commit()
        return {"ok": True, "id_descarga": int(new_id)}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

@router.delete("/descargas/{id_descarga}")
def delete_descarga(id_descarga: int, db: Session = Depends(get_db)):
    res = db.execute(text("DELETE FROM descargas WHERE id_descarga = :id"), {"id": id_descarga})
    db.commit()
    if res.rowcount == 0:
        raise HTTPException(status_code=404, detail="Descarga no encontrada")
    return {"ok": True}
