# app/routers/cargas.py
from fastapi import APIRouter, Depends, Query, HTTPException, Body
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api", tags=["cargas"])


# --- helper: convierte "HH:MM" | "HH:MM:SS" | 25500 -> segundos
def to_seconds(val):
    if val is None or val == "":
        return 0
    try:
        n = int(val)
        # si viene ya en segundos "25500" lo dejamos
        if 0 <= n <= 86400:
            return n
        # si viniera "HHMMSS" numérico, lo normalizamos
        s = str(n).zfill(6)
        hh, mm, ss = int(s[:2]), int(s[2:4]), int(s[4:6])
        return hh * 3600 + mm * 60 + ss
    except Exception:
        s = str(val).strip()
        parts = s.split(":")
        if len(parts) == 2:
            hh, mm = int(parts[0]), int(parts[1])
            return hh * 3600 + mm * 60
        if len(parts) == 3:
            hh, mm, ss = int(parts[0]), int(parts[1]), int(parts[2])
            return hh * 3600 + mm * 60 + ss
        return 0


# ================== ENDPOINTS ==================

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


@router.post("/cargas")
def create_carga(
    data: dict = Body(...),
    db: Session = Depends(get_db),
):
    # Mapea nombres del front a columnas de la BD
    payload = {
        "folio":               data.get("folio"),
        "fecha":               data.get("fecha") or data.get("fecha_carga"),
        "hora":                to_seconds(data.get("hora")),
        "id_operador":         data.get("id_operador"),
        "nombre_operador":     data.get("operador") or data.get("nombre_operador"),
        "placas_tractocamion": data.get("placas_tractocamion") or data.get("placas_tracto"),
        "placas_gondola1":     data.get("gondola1") or data.get("placas_gondola1"),
        "placas_gondola2":     data.get("gondola2") or data.get("placas_gondola2"),
        "destino":             data.get("destino"),
        "m3_cargados":         data.get("m3_cargados") or data.get("m3") or 0,
    }

    sql = """
        INSERT INTO cargasdescargas
        (folio, fecha_carga, hora_carga, id_operador, nombre_operador,
         placas_tractocamion, placas_gondola1, placas_gondola2, destino, total_m3_cargados)
        VALUES
        (:folio, :fecha, :hora, :id_operador, :nombre_operador,
         :placas_tractocamion, :placas_gondola1, :placas_gondola2, :destino, :m3_cargados)
    """
    try:
        db.execute(text(sql), payload)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

    new_id = db.execute(text("SELECT LAST_INSERT_ID() AS id")).scalar()
    return {"id": int(new_id or 0), "ok": True}


@router.delete("/cargas/{id_carga}")
def delete_carga(id_carga: int, db: Session = Depends(get_db)):
    res = db.execute(text("DELETE FROM cargasdescargas WHERE id_carga = :id"), {"id": id_carga})
    db.commit()
    if res.rowcount == 0:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return {"ok": True}
