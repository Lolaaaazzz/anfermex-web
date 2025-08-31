
from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session
from ..db import get_db

router = APIRouter()

@router.get("/cargas")
def list_cargas(
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    q: str | None = Query(default=None),
    db: Session = Depends(get_db)
):
    df = "AND fecha >= :df" if date_from else ""
    dt = "AND fecha <= :dt" if date_to else ""
    kw = "AND (folio LIKE :q OR operador LIKE :q OR destino LIKE :q)" if q else ""
    params = {"df": date_from, "dt": date_to, "q": f"%{q}%" if q else None}
    sql_view = f"""
        SELECT id, folio, fecha, hora, operador, tel_operador, placas_tracto,
               gondola1, gondola2, destino, m3_cargados
        FROM cargas
        WHERE 1=1 {df} {dt} {kw}
        ORDER BY fecha, hora, folio
    """
    try:
        rows = db.execute(text(sql_view), params).mappings().all()
    except Exception:
        sql_fallback = f"""
            SELECT
                c.id_carga        AS id,
                c.folio           AS folio,
                c.fecha_carga     AS fecha,
                c.hora_carga      AS hora,
                COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
                o.numero_telefono AS tel_operador,
                c.placas_tractocamion AS placas_tracto,
                c.placas_gondola1 AS gondola1,
                c.placas_gondola2 AS gondola2,
                c.destino         AS destino,
                c.total_m3_cargados AS m3_cargados
            FROM cargasdescargas c
            LEFT JOIN operadores o ON o.numero_operador = c.id_operador
            WHERE 1=1
                { "AND c.fecha_carga >= :df" if date_from else "" }
                { "AND c.fecha_carga <= :dt" if date_to else "" }
                { "AND (c.folio LIKE :q OR c.destino LIKE :q OR COALESCE(c.nombre_operador,o.nombre_operador) LIKE :q)" if q else "" }
            ORDER BY c.fecha_carga, c.hora_carga, c.folio
        """
        rows = db.execute(text(sql_fallback), params).mappings().all()
    return {"items": rows}
