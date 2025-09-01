from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter()

@router.get("/operadores")
def list_operadores(db: Session = Depends(get_db)):
    sql = text("""
        SELECT o.numero_operador AS id,
               o.nombre_operador AS nombre,
               o.numero_telefono AS telefono,
               e.nombre_empresa AS empresa
        FROM operadores o
        LEFT JOIN empresas e ON e.id_empresa = o.id_empresa
        ORDER BY o.nombre_operador
    """)
    rows = db.execute(sql).mappings().all()
    return {"items": [dict(r) for r in rows]}

@router.get("/operadores/{id}")
def get_operador(id: int, db: Session = Depends(get_db)):
    sql = text("""
        SELECT o.numero_operador AS id,
               o.nombre_operador AS nombre_operador,
               o.numero_telefono AS numero_telefono,
               o.placas_tractocamion AS placas_tractocamion,
               o.placas_gondola1 AS placas_gondola1,
               o.placas_gondola2 AS placas_gondola2
        FROM operadores o
        WHERE o.numero_operador = :id
    """)
    row = db.execute(sql, {"id": id}).mappings().first()
    return dict(row) if row else {}
