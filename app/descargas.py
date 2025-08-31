
from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session
from ..db import get_db

router = APIRouter()

@router.get("/descargas")
def list_descargas(
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    q: str | None = Query(default=None),
    db: Session = Depends(get_db)
):
    df = "AND fecha >= :df" if date_from else ""
    dt = "AND fecha <= :dt" if date_to else ""
    kw = "AND (folio LIKE :q OR destino LIKE :q OR operador LIKE :q)" if q else ""
    params = {"df": date_from, "dt": date_to, "q": f"%{q}%" if q else None}

    sql_view = f"""
        SELECT id, folio, fecha, destino, operador, placa_g1, placa_g2,
               m3_mina, m3_desc_g1, m3_desc_g2,
               (COALESCE(m3_desc_g1,0)+COALESCE(m3_desc_g2,0)) AS total_m3,
               ((COALESCE(m3_desc_g1,0)+COALESCE(m3_desc_g2,0)) - COALESCE(m3_mina,0)) AS dif,
               ticket_g1, ticket_g2
        FROM descargas
        WHERE 1=1 {df} {dt} {kw}
        ORDER BY fecha, folio
    """
    try:
        rows = db.execute(text(sql_view), params).mappings().all()
    except Exception:
        sql_fallback = f"""
            SELECT
              d.id_descarga AS id,
              c.folio       AS folio,
              d.fecha_descarga AS fecha,
              d.destino,
              COALESCE(d.nombre_operador_descarga, c.nombre_operador) AS operador,
              COALESCE(d.placas_gondola1_descarga, c.placas_gondola1) AS placa_g1,
              COALESCE(d.placas_gondola2_descarga, c.placas_gondola2) AS placa_g2,
              COALESCE(d.m3_cargados, c.total_m3_cargados) AS m3_mina,
              d.m3_descargados_g1 AS m3_desc_g1,
              d.m3_descargados_g2 AS m3_desc_g2,
              (COALESCE(d.m3_descargados_g1,0)+COALESCE(d.m3_descargados_g2,0)) AS total_m3,
              ((COALESCE(d.m3_descargados_g1,0)+COALESCE(d.m3_descargados_g2,0)) - COALESCE(COALESCE(d.m3_cargados, c.total_m3_cargados),0)) AS dif,
              d.codigo_barras_ticket_descarga    AS ticket_g1,
              d.codigo_barras_ticket_descarga_1  AS ticket_g2
            FROM descargas d
            JOIN cargasdescargas c ON c.id_carga = d.id_carga
            WHERE 1=1
                { "AND d.fecha_descarga >= :df" if date_from else "" }
                { "AND d.fecha_descarga <= :dt" if date_to else "" }
                { "AND (c.folio LIKE :q OR d.destino LIKE :q OR COALESCE(d.nombre_operador_descarga,c.nombre_operador) LIKE :q)" if q else "" }
            ORDER BY d.fecha_descarga, c.folio
        """
        rows = db.execute(text(sql_fallback), params).mappings().all()
    return {"items": rows}
