# app/routers/operadores.py
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api", tags=["operadores"])

def _cols(db: Session, table: str) -> set[str]:
    rows = db.execute(text(f"SHOW COLUMNS FROM {table}")).mappings().all()
    return {r["Field"] for r in rows}

@router.get("/operadores")
def list_operadores(db: Session = Depends(get_db)):
    sql = """
      SELECT
        numero_operador AS id,
        nombre_operador,
        numero_telefono,
        id_empresa,
        placas_tractocamion AS tracto,
        placas_gondola1 AS g1,
        placas_gondola2 AS g2
      FROM operadores
      ORDER BY nombre_operador
    """
    rows = db.execute(text(sql)).mappings().all()
    return {"items": [dict(r) for r in rows]}

@router.get("/operadores/{id}")
def get_operador(id: int, db: Session = Depends(get_db)):
    row = db.execute(
        text("""
          SELECT
            numero_operador AS id,
            nombre_operador,
            numero_telefono,
            id_empresa,
            placas_tractocamion AS placas_tractocamion,
            placas_gondola1 AS placas_gondola1,
            placas_gondola2 AS placas_gondola2,
            capacidad_carga_m3
          FROM operadores
          WHERE numero_operador = :id
        """),
        {"id": id},
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Operador no encontrado")
    return dict(row)

@router.post("/operadores", status_code=201)
def create_operador(payload: dict = Body(...), db: Session = Depends(get_db)):
    cols = _cols(db, "operadores")
    fields = []
    values = {}

    if "numero_operador" in cols and payload.get("id") is not None:
        fields.append("numero_operador = :id"); values["id"] = int(payload["id"])
    if "nombre_operador" in cols and payload.get("nombre"):
        fields.append("nombre_operador = :nom"); values["nom"] = str(payload["nombre"])
    if "numero_telefono" in cols and payload.get("telefono") is not None:
        fields.append("numero_telefono = :tel"); values["tel"] = str(payload["telefono"])
    if "id_empresa" in cols and payload.get("id_empresa") is not None:
        fields.append("id_empresa = :emp"); values["emp"] = int(payload["id_empresa"])
    if "placas_tractocamion" in cols and payload.get("placas_tracto") is not None:
        fields.append("placas_tractocamion = :pt"); values["pt"] = str(payload["placas_tracto"])
    if "placas_gondola1" in cols and payload.get("g1") is not None:
        fields.append("placas_gondola1 = :g1"); values["g1"] = str(payload["g1"])
    if "placas_gondola2" in cols and payload.get("g2") is not None:
        fields.append("placas_gondola2 = :g2"); values["g2"] = str(payload["g2"])

    if not fields:
        raise HTTPException(400, detail="Payload vacío.")

    sql = f"INSERT INTO operadores SET {', '.join(fields)}"
    db.execute(text(sql), values)
    db.commit()
    return {"ok": True}
