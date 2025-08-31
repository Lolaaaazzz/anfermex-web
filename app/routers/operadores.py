
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from ..db import get_db

router = APIRouter()

@router.get("/operadores")
def list_operadores(db: Session = Depends(get_db)):
    sql = '''
        SELECT o.numero_operador AS id,
               o.nombre_operador AS nombre,
               o.numero_telefono AS telefono,
               e.nombre_empresa  AS empresa
        FROM operadores o
        LEFT JOIN empresas e ON e.id_empresa = o.id_empresa
        ORDER BY o.nombre_operador
    '''
    rows = db.execute(text(sql)).mappings().all()
    return {"items": rows}

@router.get("/operadores/options")
def operators_options(db: Session = Depends(get_db)):
    sql = '''
      SELECT
        o.numero_operador AS value,
        CONCAT(o.numero_operador, ' - ', o.nombre_operador) AS label,
        o.placas_tractocamion AS placas_tracto,
        o.placas_gondola1 AS gondola1,
        o.placas_gondola2 AS gondola2,
        e.id_empresa AS id_empresa,
        e.nombre_empresa AS empresa
      FROM operadores o
      LEFT JOIN empresas e ON e.id_empresa = o.id_empresa
      ORDER BY o.nombre_operador
    '''
    rows = db.execute(text(sql)).mappings().all()
    return {"items": rows}
