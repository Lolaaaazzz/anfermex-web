# app/routers/empresas.py
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api", tags=["empresas"])

@router.get("/empresas")
def list_empresas(db: Session = Depends(get_db)):
    rows = db.execute(
        text("SELECT id_empresa AS id, nombre_empresa AS nombre FROM empresas ORDER BY nombre_empresa")
    ).mappings().all()
    return {"items": [dict(r) for r in rows]}
