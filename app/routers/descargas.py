# app/routers/descargas.py
from datetime import date, datetime, timedelta
from typing import Optional, List, Any, Dict, Tuple

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session
import logging

# Ajusta si tu get_db vive en otra ruta:
try:
    from app.db import get_db
except Exception:
    # fallback por si el paquete es relativo
    from ..db import get_db  # type: ignore

log = logging.getLogger("anfermex.descargas")

router = APIRouter(tags=["descargas"])  # SIN prefix aquí (se añade en main.py)


# ---------------------------
# Utilidades de fechas
# ---------------------------
def parse_date_any(v: Optional[str]) -> Optional[date]:
    if v is None:
        return None
    s = str(v).strip()
    if not s:
        return None
    # ISO y variantes comunes
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(s[:10], fmt).date()
        except Exception:
            pass
    try:
        return datetime.fromisoformat(s).date()
    except Exception:
        return None


def period_range(period: Optional[str]) -> Tuple[Optional[date], Optional[date]]:
    if not period:
        return (None, None)
    p = period.lower().strip()
    today = date.today()
    if p == "today":
        return (today, today)
    if p == "week":
        start = today - timedelta(days=today.weekday())
        end = start + timedelta(days=6)
        return (start, end)
    if p == "month":
        start = today.replace(day=1)
        if start.month == 12:
            nextm = start.replace(year=start.year + 1, month=1, day=1)
        else:
            nextm = start.replace(month=start.month + 1, day=1)
        end = nextm - timedelta(days=1)
        return (start, end)
    return (None, None)


# ---------------------------
# Modelos (compat v1/v2)
# ---------------------------
class DescargaBase(BaseModel):
    id_carga: Optional[int] = None
    m3_g1: Optional[float] = None
    m3_g2: Optional[float] = None
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    destino: Optional[str] = None
    # OJO: aquí dejamos date “crudo”; si te llega string lo parseamos en endpoint
    fecha_descarga: Optional[date] = None


class DescargaCreate(DescargaBase):
    pass


class DescargaUpdate(DescargaBase):
    pass


class DescargaOut(BaseModel):
    id_descarga: int
    id_carga: Optional[int] = None
    m3_g1: Optional[float] = None
    m3_g2: Optional[float] = None
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    destino: Optional[str] = None
    fecha: Optional[datetime] = None  # alias (fecha_descarga)

    class Config:
        from_attributes = True


# ---------------------------
# Helpers
# ---------------------------
def rowdict(row: Any) -> Dict[str, Any]:
    return {} if row is None else dict(row)


def sanitize_update(d: Dict[str, Any]) -> Dict[str, Any]:
    return {k: v for k, v in d.items() if v is not None}


# ---------------------------
# Endpoints
# ---------------------------

@router.get("/descargas/ping")
def ping():
    return {"ok": True, "at": datetime.utcnow().isoformat()}


@router.get("/descargas", response_model=List[DescargaOut])
def list_descargas(
    db: Session = Depends(get_db),
    # Variantes tolerantes de parámetros:
    f: Optional[str] = Query(None, description="Desde (YYYY-MM-DD o DD/MM/YYYY)"),
    t: Optional[str] = Query(None, description="Hasta (YYYY-MM-DD o DD/MM/YYYY)"),
    from_: Optional[str] = Query(None, alias="from"),
    to_: Optional[str] = Query(None, alias="to"),
    desde: Optional[str] = None,
    hasta: Optional[str] = None,
    fromDate: Optional[str] = None,
    toDate: Optional[str] = None,
    period: Optional[str] = None,
    limit: int = Query(500, ge=1, le=10000),
    offset: int = Query(0, ge=0),
):
    """
    Lista descargas. Filtros tolerantes:
      - f/t, from/to, desde/hasta, fromDate/toDate, period=today|week|month
      - Fechas aceptan 'YYYY-MM-DD' y 'DD/MM/YYYY'
    Sin filtros => últimos 500.
    """
    try:
        pf, pt = period_range(period)
        ff = parse_date_any(f) or parse_date_any(from_) or parse_date_any(desde) or parse_date_any(fromDate) or pf
        tt = parse_date_any(t) or parse_date_any(to_) or parse_date_any(hasta) or parse_date_any(toDate) or pt

        params: Dict[str, Any] = {"limit": limit, "offset": offset}
        where = []
        if ff:
            where.append("d.fecha_descarga >= :f")
            params["f"] = ff
        if tt:
            where.append("d.fecha_descarga <= :t")
            params["t"] = tt

        where_sql = ("WHERE " + " AND ".join(where)) if where else ""
        sql = f"""
            SELECT
                d.id_descarga,
                d.id_carga,
                d.m3_g1,
                d.m3_g2,
                d.ticket_g1,
                d.ticket_g2,
                d.destino,
                d.fecha_descarga AS fecha
            FROM descargas d
            {where_sql}
            ORDER BY d.fecha_descarga DESC, d.id_descarga DESC
            LIMIT :limit OFFSET :offset
        """
        rows = db.execute(text(sql), params).mappings().all()
        return [DescargaOut(**rowdict(r)) for r in rows]
    except Exception as e:
        log.exception("Error en list_descargas")
        raise HTTPException(status_code=500, detail=f"list_descargas: {e}")


@router.get("/descargas/{id_descarga}", response_model=DescargaOut)
def get_descarga(id_descarga: int, db: Session = Depends(get_db)):
    try:
        row = db.execute(
            text(
                """
                SELECT
                    d.id_descarga,
                    d.id_carga,
                    d.m3_g1,
                    d.m3_g2,
                    d.ticket_g1,
                    d.ticket_g2,
                    d.destino,
                    d.fecha_descarga AS fecha
                FROM descargas d
                WHERE d.id_descarga = :id
                """
            ),
            {"id": id_descarga},
        ).mappings().first()

        if not row:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")
        return DescargaOut(**rowdict(row))
    except HTTPException:
        raise
    except Exception as e:
        log.exception("Error en get_descarga(%s)", id_descarga)
        raise HTTPException(status_code=500, detail=f"get_descarga: {e}")


@router.post("/descargas", response_model=DescargaOut, status_code=201)
def create_descarga(payload: DescargaCreate, db: Session = Depends(get_db)):
    try:
        data = payload.model_dump()
        # parse fecha si llegó como string
        if isinstance(data.get("fecha_descarga"), str):
            data["fecha_descarga"] = parse_date_any(data["fecha_descarga"])

        cols, vals, params = [], [], {}
        for k, v in data.items():
            if v is not None:
                cols.append(k)
                vals.append(f":{k}")
                params[k] = v
        if not cols:
            raise HTTPException(status_code=400, detail="Sin campos para insertar")

        db.execute(text(f"INSERT INTO descargas ({', '.join(cols)}) VALUES ({', '.join(vals)})"), params)
        db.commit()
        new_id_row = db.execute(text("SELECT LAST_INSERT_ID() AS id")).mappings().first()
        new_id = int(new_id_row["id"]) if new_id_row and "id" in new_id_row else None
        if not new_id:
            raise HTTPException(status_code=500, detail="No se obtuvo ID insertado")
        return get_descarga(new_id, db)
    except HTTPException:
        raise
    except Exception as e:
        log.exception("Error en create_descarga")
        raise HTTPException(status_code=500, detail=f"create_descarga: {e}")


@router.put("/descargas/{id_descarga}", response_model=DescargaOut)
def update_descarga(id_descarga: int, payload: DescargaUpdate, db: Session = Depends(get_db)):
    try:
        _ = get_descarga(id_descarga, db)  # 404 si no existe

        data = payload.model_dump()
        # parse fecha si llegó como string
        if isinstance(data.get("fecha_descarga"), str):
            data["fecha_descarga"] = parse_date_any(data["fecha_descarga"])

        data = sanitize_update(data)
        if not data:
            return get_descarga(id_descarga, db)

        sets = [f"{k} = :{k}" for k in data.keys()]
        params = dict(data); params["id"] = id_descarga
        db.execute(text(f"UPDATE descargas SET {', '.join(sets)} WHERE id_descarga = :id"), params)
        db.commit()
        return get_descarga(id_descarga, db)
    except HTTPException:
        raise
    except Exception as e:
        log.exception("Error en update_descarga(%s)", id_descarga)
        raise HTTPException(status_code=500, detail=f"update_descarga: {e}")


@router.delete("/descargas/{id_descarga}", status_code=204)
def delete_descarga(id_descarga: int, db: Session = Depends(get_db)):
    try:
        exists = db.execute(text("SELECT 1 FROM descargas WHERE id_descarga = :id"), {"id": id_descarga}).first()
        if not exists:
            raise HTTPException(status_code=404, detail="Descarga no encontrada")

        db.execute(text("DELETE FROM descargas WHERE id_descarga = :id"), {"id": id_descarga})
        db.commit()
        return
    except HTTPException:
        raise
    except Exception as e:
        log.exception("Error en delete_descarga(%s)", id_descarga)
        raise HTTPException(status_code=500, detail=f"delete_descarga: {e}")