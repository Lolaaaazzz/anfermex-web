# app/routers/cargas.py
from fastapi import APIRouter, Depends, Query, HTTPException, Body
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api", tags=["cargas"])

def _cols(db: Session, table: str) -> set[str]:
    rows = db.execute(text(f"SHOW COLUMNS FROM {table}")).mappings().all()
    return {r["Field"] for r in rows}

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
        o.nombre_operador AS operador,
        o.numero_telefono AS telefono,
        o.placas_tractocamion AS placas_tracto,
        o.placas_gondola1 AS gondola1,
        o.placas_gondola2 AS gondola2,
        c.destino,
        COALESCE(c.m3_cargados_mina, c.m3_mina, c.m3_cargados, 0) AS m3_cargados
      FROM cargasdescargas c
      LEFT JOIN operadores o ON o.numero_operador = c.id_operador
      WHERE 1=1 {df} {dt}
      ORDER BY c.fecha_carga, c.folio
    """
    rows = db.execute(text(sql), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": [dict(r) for r in rows]}

@router.get("/cargas/{id_carga}")
def get_carga(id_carga: int, db: Session = Depends(get_db)):
    row = db.execute(
        text("""
          SELECT
            c.id_carga AS id,
            c.folio,
            c.fecha_carga AS fecha,
            o.nombre_operador AS operador,
            o.numero_telefono AS telefono,
            o.placas_tractocamion AS placas_tracto,
            o.placas_gondola1 AS gondola1,
            o.placas_gondola2 AS gondola2,
            c.destino,
            COALESCE(c.m3_cargados_mina, c.m3_mina, c.m3_cargados, 0) AS m3_cargados
          FROM cargasdescargas c
          LEFT JOIN operadores o ON o.numero_operador = c.id_operador
          WHERE c.id_carga = :id
        """),
        {"id": id_carga},
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return dict(row)

@router.post("/cargas", status_code=201)
def create_carga(
    payload: dict = Body(...),
    db: Session = Depends(get_db),
):
    # payload: {folio, fecha, id_operador, destino, m3}
    cols = _cols(db, "cargasdescargas")
    fecha_col = "fecha_carga" if "fecha_carga" in cols else ("fecha" if "fecha" in cols else None)
    if not fecha_col:
        raise HTTPException(500, detail="No existe una columna de fecha para cargas (fecha_carga/fecha).")

    m3_col = "m3_cargados_mina" if "m3_cargados_mina" in cols else ("m3_mina" if "m3_mina" in cols else ("m3_cargados" if "m3_cargados" in cols else None))
    if not m3_col:
        raise HTTPException(500, detail="No existe una columna m3 en cargas (m3_cargados_mina/m3_mina/m3_cargados).")

    fields = []
    values = {}
    if "folio" in cols and payload.get("folio"):
        fields.append("folio = :folio"); values["folio"] = str(payload["folio"])
    if fecha_col:
        fields.append(f"{fecha_col} = :fecha"); values["fecha"] = payload.get("fecha")
    if "id_operador" in cols and payload.get("id_operador") is not None:
        fields.append("id_operador = :id_operador"); values["id_operador"] = int(payload["id_operador"])
    if "destino" in cols and payload.get("destino") is not None:
        fields.append("destino = :destino"); values["destino"] = str(payload["destino"])
    fields.append(f"{m3_col} = :m3"); values["m3"] = float(payload.get("m3") or 0)

    if not fields:
        raise HTTPException(400, detail="Payload vacío.")

    sql = f"INSERT INTO cargasdescargas SET {', '.join(fields)}"
    res = db.execute(text(sql), values)
    db.commit()
    new_id = res.lastrowid
    return get_carga(new_id, db)
