# app/routers/descargas.py
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db
from ..deps import role_required  # RBAC

from pydantic import BaseModel
from typing import Optional
from datetime import date, time

router = APIRouter(prefix="/api", tags=["descargas"])

# ===================== LISTAR (admin/supervisor/operador) =====================
@router.get(
    "/descargas",
    dependencies=[Depends(role_required("admin", "supervisor", "operador"))],
)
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
          c.id_operador AS operador_id,
          CONCAT(c.id_operador, ' - ', COALESCE(d.nombre_operador_descarga, c.nombre_operador)) AS operador_etq,
          COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
          d.m3_descargados_g1 AS m3_desc_g1,
          d.m3_descargados_g2 AS m3_desc_g2,
          d.codigo_barras_ticket_descarga   AS ticket_g1,
          d.codigo_barras_ticket_descarga_1 AS ticket_g2,
          d.destino AS destino
        FROM descargas d
        JOIN cargasdescargas c ON c.id_carga = d.id_carga
        WHERE 1=1 {df} {dt}
        ORDER BY d.fecha_descarga, c.folio
    """
    params = {}
    if date_from: params["df"] = date_from
    if date_to:   params["dt"] = date_to

    rows = db.execute(text(sql), params).mappings().all()
    return {"items": [dict(r) for r in rows]}

# ===================== GET BY ID (admin/supervisor/operador) =====================
@router.get(
    "/descargas/{id_descarga}",
    dependencies=[Depends(role_required("admin", "supervisor", "operador"))],
)
def get_descarga(id_descarga: int, db: Session = Depends(get_db)):
    sql = text("""
      SELECT
        d.id_descarga,
        d.id_carga,
        d.fecha_descarga  AS fecha,
        d.hora_descarga   AS hora,
        d.destino,
        d.m3_cargados,
        d.m3_descargados,
        d.m3_descargados_g1,
        d.m3_descargados_g2,
        COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
        d.id_empresa,
        d.nombre_operador_descarga AS operador,
        d.codigo_barras_ticket_descarga   AS ticket_g1,
        d.codigo_barras_ticket_descarga_1 AS ticket_g2,
        c.folio,
        c.id_operador AS operador_id
      FROM descargas d
      LEFT JOIN cargasdescargas c ON c.id_carga = d.id_carga
      WHERE d.id_descarga = :id
    """)
    r = db.execute(sql, {"id": id_descarga}).mappings().first()
    if not r:
        raise HTTPException(status_code=404, detail="Descarga no encontrada")
    return dict(r)

# ===================== MODELOS =====================
class DescargaIn(BaseModel):
    id_carga: int
    id_empresa: int
    destino: str
    fecha_descarga: date
    hora_descarga: Optional[time] = None
    m3_cargados: float
    m3_descargados: Optional[float] = None
    m3_descargados_g1: Optional[float] = None
    m3_descargados_g2: Optional[float] = None
    nombre_operador_descarga: Optional[str] = None
    placas_gondola1_descarga: Optional[str] = None
    placas_gondola2_descarga: Optional[str] = None
    observaciones: Optional[str] = None
    codigo_barras_ticket_descarga: Optional[str] = None
    codigo_barras_ticket_descarga_1: Optional[str] = None

class DescargaUpdate(BaseModel):
    # PUT parcial: NO se permite cambiar id_carga
    id_empresa: Optional[int] = None
    destino: Optional[str] = None
    fecha_descarga: Optional[date] = None
    hora_descarga: Optional[time] = None
    m3_cargados: Optional[float] = None
    m3_descargados: Optional[float] = None
    m3_descargados_g1: Optional[float] = None
    m3_descargados_g2: Optional[float] = None
    nombre_operador_descarga: Optional[str] = None
    placas_gondola1_descarga: Optional[str] = None
    placas_gondola2_descarga: Optional[str] = None
    observaciones: Optional[str] = None
    codigo_barras_ticket_descarga: Optional[str] = None
    codigo_barras_ticket_descarga_1: Optional[str] = None

# ===================== CREAR (admin/supervisor/operador) =====================
@router.post(
    "/descargas",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(role_required("admin", "supervisor", "operador"))],
)
def crear_descarga(payload: DescargaIn, db: Session = Depends(get_db)):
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
        "fecha_descarga": payload.fecha_descarga,
        "hora_descarga": payload.hora_descarga,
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

# ===================== ACTUALIZAR (SOLO admin) =====================
@router.put(
    "/descargas/{id_descarga}",
    dependencies=[Depends(role_required("admin"))],  # SOLO admin puede editar
)
def update_descarga(id_descarga: int, payload: DescargaUpdate, db: Session = Depends(get_db)):
    data = payload.model_dump(exclude_unset=True)

    # valida destino si viene vacío
    if "destino" in data and (data["destino"] or "").strip() == "":
        raise HTTPException(status_code=400, detail="destino es requerido")

    # calcula m3_descargados si no viene y sí hay g1/g2 en el payload
    if data.get("m3_descargados") is None and ("m3_descargados_g1" in data or "m3_descargados_g2" in data):
        g1 = data.get("m3_descargados_g1", None)
        g2 = data.get("m3_descargados_g2", None)
        data["m3_descargados"] = float(g1 or 0) + float(g2 or 0)

    if not data:
        return {"ok": True, "id_descarga": id_descarga}

    # Campos permitidos (id_carga NO se actualiza)
    fields = [
      "fecha_descarga","hora_descarga","destino",
      "m3_cargados","m3_descargados","m3_descargados_g1","m3_descargados_g2",
      "id_empresa","nombre_operador_descarga",
      "placas_gondola1_descarga","placas_gondola2_descarga","observaciones",
      "codigo_barras_ticket_descarga","codigo_barras_ticket_descarga_1"
    ]
    set_cols = [f"{k} = :{k}" for k in fields if k in data]
    if not set_cols:
        return {"ok": True, "id_descarga": id_descarga}

    sql = text(f"UPDATE descargas SET {', '.join(set_cols)} WHERE id_descarga = :id")
    params = {k: data.get(k) for k in fields if k in data}
    params["id"] = id_descarga

    try:
        res = db.execute(sql, params)
        db.commit()
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        return {"ok": True, "id_descarga": id_descarga}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

# ===================== ELIMINAR (SOLO admin) =====================
@router.delete(
    "/descargas/{id_descarga}",
    dependencies=[Depends(role_required("admin"))],  # SOLO admin puede eliminar
)
def delete_descarga(id_descarga: int, db: Session = Depends(get_db)):
    res = db.execute(text("DELETE FROM descargas WHERE id_descarga = :id"), {"id": id_descarga})
    db.commit()
    if res.rowcount == 0:
        raise HTTPException(status_code=404, detail="Descarga no encontrada")
    return {"ok": True}
