# app/routers/cargas.py
from fastapi import APIRouter, Depends, Query, HTTPException, Body, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api", tags=["cargas"])


# -------------------------- Schemas --------------------------
class CargaIn(BaseModel):
    folio: str | None = None
    fecha: str | None = None                 # 'YYYY-MM-DD'
    hora: str | int | None = None            # 'HH:MM' | 'HH:MM:SS' | 'HHMMSS' | segundos | int tipo 25500
    id_operador: int | str | None = None
    nombre_operador: str | None = None       # opcional; si no viene se toma del join con operadores
    placas_tractocamion: str | None = None
    placas_gondola1: str | None = None
    placas_gondola2: str | None = None
    destino: str | None = None
    m3_cargados: float | int | None = None   # total_m3_cargados


# Normaliza hora a entero “HHMMSS” (o la deja int si ya lo es)
def _norm_hora(v) -> int | None:
    if v is None or v == "":
        return None
    # ya numérico (25500, 73500, …)
    try:
        n = int(v)
        return n
    except Exception:
        pass
    s = str(v).strip()
    # quitar no-dígitos
    only = "".join(ch for ch in s if ch.isdigit())
    if len(only) == 4:  # HHMM
        only = only + "00"
    if len(only) == 6:  # HHMMSS
        try:
            return int(only)
        except Exception:
            return None
    # “HH:MM[:SS]”
    if ":" in s:
        parts = s.split(":")
        hh = parts[0].zfill(2)
        mm = (parts[1] if len(parts) > 1 else "00").zfill(2)
        ss = (parts[2] if len(parts) > 2 else "00").zfill(2)
        try:
            return int(f"{hh}{mm}{ss}")
        except Exception:
            return None
    return None


# -------------------------- Listado --------------------------
@router.get("/cargas")
def list_cargas(
    date_from: str | None = Query(None),
    date_to: str | None = Query(None),
    db: Session = Depends(get_db),
):
    df = "AND c.fecha_carga >= :df" if date_from else ""
    dt = "AND c.fecha_carga <= :dt" if date_to else ""
    sql = f"""
       SELECT
         c.id_carga AS id,
         c.folio,
         c.fecha_carga AS fecha,
         c.hora_carga AS hora,
         COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
         o.numero_telefono AS tel_operador,
         c.placas_tractocamion AS placas_tracto,
         c.placas_gondola1 AS gondola1,
         c.placas_gondola2 AS gondola2,
         c.destino,
         c.total_m3_cargados AS m3_cargados
       FROM cargasdescargas c
       LEFT JOIN operadores o ON o.numero_operador = c.id_operador
       WHERE 1=1 {df} {dt}
       ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": [dict(r) for r in rows]}


@router.get("/cargas/{id_carga}")
def get_carga(id_carga: int, db: Session = Depends(get_db)):
    row = db.execute(
        text(
            """
            SELECT
              c.id_carga AS id,
              c.folio,
              c.fecha_carga AS fecha,
              c.hora_carga AS hora,
              COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
              o.numero_telefono AS tel_operador,
              c.placas_tractocamion AS placas_tracto,
              c.placas_gondola1 AS gondola1,
              c.placas_gondola2 AS gondola2,
              c.destino,
              c.total_m3_cargados AS m3_cargados
            FROM cargasdescargas c
            LEFT JOIN operadores o ON o.numero_operador = c.id_operador
            WHERE c.id_carga = :id
            """
        ),
        {"id": id_carga},
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return dict(row)


# -------------------------- CREAR --------------------------
@router.post("/cargas", status_code=status.HTTP_201_CREATED)
def create_carga(payload: CargaIn = Body(...), db: Session = Depends(get_db)):
    hora = _norm_hora(payload.hora)

    params = {
        "folio": payload.folio,
        "fecha": payload.fecha,
        "hora": hora,
        "id_operador": payload.id_operador,
        "nombre_operador": payload.nombre_operador,
        "placas_tractocamion": payload.placas_tractocamion,
        "placas_gondola1": payload.placas_gondola1,
        "placas_gondola2": payload.placas_gondola2,
        "destino": payload.destino,
        "m3_cargados": payload.m3_cargados,
    }

    # Campos mínimos
    if not params["fecha"]:
        raise HTTPException(status_code=400, detail="Campo 'fecha' es requerido")
    if params["hora"] is None:
        params["hora"] = 0  # por compatibilidad si el front aún no envía hora
    if params["m3_cargados"] is None:
        params["m3_cargados"] = 0

    # PostgreSQL soporta RETURNING; si usas otro motor, cambia por lastval() o similar
    sql = text(
        """
        INSERT INTO cargasdescargas
          (folio, fecha_carga, hora_carga, id_operador, nombre_operador,
           placas_tractocamion, placas_gondola1, placas_gondola2, destino, total_m3_cargados)
        VALUES
          (:folio, :fecha, :hora, :id_operador, :nombre_operador,
           :placas_tractocamion, :placas_gondola1, :placas_gondola2, :destino, :m3_cargados)
        RETURNING id_carga
        """
    )
    new_id = db.execute(sql, params).scalar_one()
    db.commit()
    return get_carga(new_id, db)


# -------------------------- EDITAR --------------------------
@router.put("/cargas/{id_carga}")
def update_carga(id_carga: int, payload: CargaIn = Body(...), db: Session = Depends(get_db)):
    hora = _norm_hora(payload.hora)

    # Solo seteamos lo que venga no-nulo
    sets = []
    params: dict = {"id": id_carga}

    def add(col, val, key):
        if val is not None:
            sets.append(f"{col} = :{key}")
            params[key] = val

    add("folio", payload.folio, "folio")
    add("fecha_carga", payload.fecha, "fecha")
    add("hora_carga", hora, "hora")
    add("id_operador", payload.id_operador, "id_operador")
    add("nombre_operador", payload.nombre_operador, "nombre_operador")
    add("placas_tractocamion", payload.placas_tractocamion, "placas_tractocamion")
    add("placas_gondola1", payload.placas_gondola1, "placas_gondola1")
    add("placas_gondola2", payload.placas_gondola2, "placas_gondola2")
    add("destino", payload.destino, "destino")
    add("total_m3_cargados", payload.m3_cargados, "m3_cargados")

    if not sets:
        raise HTTPException(status_code=400, detail="Sin cambios")

    sql = text(f"UPDATE cargasdescargas SET {', '.join(sets)} WHERE id_carga = :id")
    res = db.execute(sql, params)
    db.commit()

    if res.rowcount == 0:
        raise HTTPException(status_code=404, detail="Carga no encontrada")

    return get_carga(id_carga, db)


# -------------------------- ELIMINAR --------------------------
@router.delete("/cargas/{id_carga}")
def delete_carga(id_carga: int, db: Session = Depends(get_db)):
    res = db.execute(text("DELETE FROM cargasdescargas WHERE id_carga = :id"), {"id": id_carga})
    db.commit()
    if res.rowcount == 0:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return {"ok": True}
