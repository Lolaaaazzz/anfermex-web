# app/routers/cargas.py
from datetime import date
from typing import Optional, Union

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, validator
from sqlalchemy.orm import Session
from sqlalchemy import text

from ..db import get_db

router = APIRouter(prefix="/api", tags=["cargas"])


# --------------------- Helpers ---------------------
def _to_seconds(val: Optional[Union[str, int, float]]) -> int:
    """
    Acepta: 25500, "25500", "07:05", "07:05:00", "070500", "70500" (HHMMSS), "HHMM"
    Devuelve segundos enteros [0..86400).
    """
    if val is None or val == "":
        return 0
    if isinstance(val, (int, float)):
        n = int(val)
        # si parece HHMM o HHMMSS (<= 6 dígitos), interpretamos como 'reloj'
        s = str(n)
        if len(s) in (4, 5, 6):
            if len(s) == 4:  # HHMM
                hh, mm = int(s[:2]), int(s[2:4])
                return hh * 3600 + mm * 60
            if len(s) == 5:  # HHHMM? -> relleno
                s = s.zfill(6)
            # HHMMSS
            hh, mm, ss = int(s[:2]), int(s[2:4]), int(s[4:6])
            return hh * 3600 + mm * 60 + ss
        # de lo contrario ya son segundos
        return max(0, min(n, 86399))

    s = str(val).strip()
    # formato con ":" → HH:MM(:SS)?
    if ":" in s:
        parts = s.split(":")
        parts += ["00"] * (3 - len(parts))
        hh, mm, ss = (int(parts[0] or 0), int(parts[1] or 0), int(parts[2] or 0))
        return max(0, min(hh * 3600 + mm * 60 + ss, 86399))

    # sólo dígitos → intentar HHMM / HHMMSS
    digits = "".join(ch for ch in s if ch.isdigit())
    if len(digits) == 4:
        hh, mm = int(digits[:2]), int(digits[2:4])
        return hh * 3600 + mm * 60
    if len(digits) == 6:
        hh, mm, ss = int(digits[:2]), int(digits[2:4]), int(digits[4:6])
        return hh * 3600 + mm * 60 + ss

    # intentar segundos en crudo
    try:
        return max(0, min(int(digits), 86399))
    except Exception:
        return 0


# --------------------- Schemas ---------------------
class CargaIn(BaseModel):
    folio: str = Field(..., min_length=1)
    fecha: date
    hora: Optional[Union[str, int]] = 0
    id_operador: Optional[Union[int, str]] = None
    operador: Optional[str] = None
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    destino: Optional[str] = None
    m3_cargados: Optional[float] = 0

    @validator("folio")
    def _v_folio(cls, v):
        v = (v or "").strip()
        if not v:
            raise ValueError("folio requerido")
        return v

    @validator("hora", pre=True)
    def _v_hora(cls, v):
        return _to_seconds(v)


class CargaOut(BaseModel):
    id: int
    folio: str
    fecha: date
    hora: int
    operador: Optional[str] = None
    tel_operador: Optional[str] = None
    placas_tracto: Optional[str] = None
    gondola1: Optional[str] = None
    gondola2: Optional[str] = None
    destino: Optional[str] = None
    m3_cargados: Optional[float] = None


# --------------------- Rutas ---------------------
@router.get("/cargas")
def list_cargas(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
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


@router.get("/cargas/{id_carga}", response_model=CargaOut)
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
    return CargaOut(**dict(row))


@router.post("/cargas")
def create_carga(payload: CargaIn, db: Session = Depends(get_db)):
    """
    Inserta en MySQL sin usar RETURNING. Usa LAST_INSERT_ID() para recuperar el id.
    """
    data = payload.dict()
    sql_ins = text(
        """
        INSERT INTO cargasdescargas
          (folio, fecha_carga, hora_carga, id_operador, nombre_operador,
           placas_tractocamion, placas_gondola1, placas_gondola2,
           destino, total_m3_cargados)
        VALUES
          (:folio, :fecha, :hora, :id_operador, :operador,
           :placas_tractocamion, :placas_gondola1, :placas_gondola2,
           :destino, :m3_cargados)
        """
    )
    try:
        db.execute(sql_ins, data)
        # Recuperar el id generado (MySQL)
        new_id = db.execute(text("SELECT LAST_INSERT_ID() AS id")).mappings().first()["id"]
        db.commit()
        return {"id": new_id, "ok": True}
    except Exception as e:
        db.rollback()
        # burbujea el mensaje de SQL en detalle para que lo veas en el modal
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/cargas/{id_carga}")
def update_carga(id_carga: int, payload: CargaIn, db: Session = Depends(get_db)):
    data = payload.dict()
    data["id"] = id_carga
    sql_up = text(
        """
        UPDATE cargasdescargas SET
          folio = :folio,
          fecha_carga = :fecha,
          hora_carga = :hora,
          id_operador = :id_operador,
          nombre_operador = :operador,
          placas_tractocamion = :placas_tractocamion,
          placas_gondola1 = :placas_gondola1,
          placas_gondola2 = :placas_gondola2,
          destino = :destino,
          total_m3_cargados = :m3_cargados
        WHERE id_carga = :id
        """
    )
    try:
        res = db.execute(sql_up, data)
        db.commit()
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        return {"ok": True}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/cargas/{id_carga}")
def delete_carga(id_carga: int, db: Session = Depends(get_db)):
    res = db.execute(text("DELETE FROM cargasdescargas WHERE id_carga = :id"), {"id": id_carga})
    db.commit()
    if res.rowcount == 0:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return {"ok": True}
