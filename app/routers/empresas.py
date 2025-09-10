# app/routers/empresas.py
from fastapi import APIRouter, Depends, Body, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api", tags=["empresas"])

def _cols(db: Session, table: str) -> set[str]:
    rows = db.execute(text(f"SHOW COLUMNS FROM {table}")).mappings().all()
    return {r["Field"] for r in rows}

@router.get("/empresas")
def list_empresas(db: Session = Depends(get_db)):
    rows = db.execute(
        text("SELECT id_empresa AS id, nombre_empresa AS nombre FROM empresas ORDER BY nombre_empresa")
    ).mappings().all()
    return {"items": [dict(r) for r in rows]}

@router.post("/empresas", status_code=201)
def create_empresa(payload: dict = Body(...), db: Session = Depends(get_db)):
    cols = _cols(db, "empresas")
    fields = []
    values = {}

    if "nombre_empresa" in cols and payload.get("nombre"):
        fields.append("nombre_empresa = :nom"); values["nom"] = str(payload["nombre"])
    if "plazo_credito_dias" in cols and payload.get("plazo") is not None:
        fields.append("plazo_credito_dias = :plz"); values["plz"] = int(payload["plazo"])
    if "numero_cuenta_bancaria" in cols and payload.get("cuenta") is not None:
        fields.append("numero_cuenta_bancaria = :cta"); values["cta"] = str(payload["cuenta"])
    if "banco" in cols and payload.get("banco") is not None:
        fields.append("banco = :bco"); values["bco"] = str(payload["banco"])

    if not fields:
        raise HTTPException(400, detail="Payload vacío.")

    sql = f"INSERT INTO empresas SET {', '.join(fields)}"
    db.execute(text(sql), values)
    db.commit()
    return {"ok": True}
