# app/routers/descargas.py
from fastapi import APIRouter, Depends, Query, HTTPException, Body
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api", tags=["descargas"])

def _cols(db: Session, table: str) -> set[str]:
    rows = db.execute(text(f"SHOW COLUMNS FROM {table}")).mappings().all()
    return {r["Field"] for r in rows}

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
        c.folio,
        d.fecha_descarga AS fecha,
        o.nombre_operador AS operador,
        COALESCE(c.m3_cargados_mina, c.m3_mina, c.m3_cargados, 0) AS m3_mina,
        COALESCE(d.m3_g1, 0) AS m3_g1,
        COALESCE(d.m3_g2, 0) AS m3_g2,
        (COALESCE(d.m3_g1, 0) + COALESCE(d.m3_g2, 0)) AS total,
        (COALESCE(d.m3_g1, 0) + COALESCE(d.m3_g2, 0)) - COALESCE(c.m3_cargados_mina, c.m3_mina, c.m3_cargados, 0) AS dif,
        d.ticket_g1,
        d.ticket_g2
      FROM descargas d
      LEFT JOIN cargasdescargas c ON c.id_carga = d.id_carga
      LEFT JOIN operadores o ON o.numero_operador = c.id_operador
      WHERE 1=1 {df} {dt}
      ORDER BY d.fecha_descarga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": [dict(r) for r in rows]}

@router.post("/descargas", status_code=201)
def create_descarga(
    payload: dict = Body(...),
    db: Session = Depends(get_db),
):
    # payload: {id_carga, fecha, m3_g1, m3_g2, ticket_g1, ticket_g2}
    cols_d = _cols(db, "descargas")
    fecha_col = "fecha_descarga" if "fecha_descarga" in cols_d else ("fecha" if "fecha" in cols_d else None)
    if not fecha_col:
        raise HTTPException(500, detail="No existe columna de fecha para descargas (fecha_descarga/fecha).")

    fields = []
    values = {}

    if "id_carga" in cols_d and payload.get("id_carga") is not None:
        fields.append("id_carga = :id_carga"); values["id_carga"] = int(payload["id_carga"])
    if fecha_col:
        fields.append(f"{fecha_col} = :fecha"); values["fecha"] = payload.get("fecha")
    if "m3_g1" in cols_d:
        fields.append("m3_g1 = :m3_g1"); values["m3_g1"] = float(payload.get("m3_g1") or 0)
    if "m3_g2" in cols_d:
        fields.append("m3_g2 = :m3_g2"); values["m3_g2"] = float(payload.get("m3_g2") or 0)
    if "ticket_g1" in cols_d and payload.get("ticket_g1") is not None:
        fields.append("ticket_g1 = :t1"); values["t1"] = str(payload["ticket_g1"])
    if "ticket_g2" in cols_d and payload.get("ticket_g2") is not None:
        fields.append("ticket_g2 = :t2"); values["t2"] = str(payload["ticket_g2"])

    if not fields:
        raise HTTPException(400, detail="Payload vacío o columnas no existen.")

    sql = f"INSERT INTO descargas SET {', '.join(fields)}"
    res = db.execute(text(sql), values)
    db.commit()
    new_id = res.lastrowid

    row = db.execute(
        text("""
          SELECT
            d.id_descarga AS id,
            c.folio,
            d.fecha_descarga AS fecha,
            o.nombre_operador AS operador,
            COALESCE(c.m3_cargados_mina, c.m3_mina, c.m3_cargados, 0) AS m3_mina,
            COALESCE(d.m3_g1, 0) AS m3_g1,
            COALESCE(d.m3_g2, 0) AS m3_g2,
            (COALESCE(d.m3_g1, 0) + COALESCE(d.m3_g2, 0)) AS total,
            (COALESCE(d.m3_g1, 0) + COALESCE(d.m3_g2, 0)) - COALESCE(c.m3_cargados_mina, c.m3_mina, c.m3_cargados, 0) AS dif,
            d.ticket_g1, d.ticket_g2
          FROM descargas d
          LEFT JOIN cargasdescargas c ON c.id_carga = d.id_carga
          LEFT JOIN operadores o ON o.numero_operador = c.id_operador
          WHERE d.id_descarga = :id
        """),
        {"id": new_id},
    ).mappings().first()
    return dict(row)
