# app/routers/operadores.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter(prefix="/api", tags=["operadores"])

@router.get("/operadores")
def list_operadores(db: Session = Depends(get_db)):
    sql = """
      SELECT
        numero_operador AS id,
        nombre_operador,
        numero_telefono,
        id_empresa,
        placas_tractocamion,
        placas_gondola1,
        placas_gondola2,
        capacidad_carga_m3
      FROM operadores
      ORDER BY nombre_operador
    """
    rows = db.execute(text(sql)).mappings().all()
    return {"items": [dict(r) for r in rows]}

@router.get("/operadores/{id}")
def get_operador(id: int, db: Session = Depends(get_db)):
    row = db.execute(
        text(
            """
            SELECT
              numero_operador AS id,
              nombre_operador,
              numero_telefono,
              id_empresa,
              placas_tractocamion,
              placas_gondola1,
              placas_gondola2,
              capacidad_carga_m3
            FROM operadores
            WHERE numero_operador = :id
            """
        ),
        {"id": id},
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Operador no encontrado")
    return dict(row)

