# app/routers/descargas.py
from datetime import date, datetime, timedelta
from typing import Optional, List, Any, Dict, Tuple

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, field_validator
from sqlalchemy import text
from sqlalchemy.orm import Session

# ⬇️ Ajusta si tu get_db vive en otro módulo
from app.db import get_db

router = APIRouter(tags=["descargas"])  # ⚠️ sin prefix aquí


# =========================
#   Utilidades de fechas
# =========================
def _parse_date_any(v: Optional[str]) -> Optional[date]:
    """
    Acepta 'YYYY-MM-DD' o 'DD/MM/YYYY'. Devuelve date o None.
    """
    if v is None:
        return None
    s = str(v).strip()
    if not s:
        return None
    # ISO primero
    try:
        return datetime.fromisoformat(s).date()
    except Exception:
        pass
    # Formato común DD/MM/YYYY
    try:
        return datetime.strptime(s, "%d/%m/%Y").date()
    except Exception:
        pass
    # YYYY/MM/DD por si acaso
    try:
        return datetime.strptime(s, "%Y/%m/%d").date()
    except Exception:
        pass
    # Fallback: solo fecha si viene con tiempo
    try:
        return datetime.strptime(s[:10], "%Y-%m-%d").date()
    except Exception:
        return None


def _period_to_range(period: Optional[str]) -> Tuple[Optional[date], Optional[date]]:
    """
    today/week/month -> rango (f, t). Semanas: lunes a domingo.
    """
    if not period:
        return (None, None)
    p = period.lower().strip()
    today = date.today()
    if p == "today":
        return (today, today)
    if p == "week":
        # lunes de la semana actual
        start = today - timedelta(days=today.weekday())
        end = start + timedelta(days=6)
        return (start, end)
    if p == "month":
        start = today.replace(day=1)
        # siguiente mes - 1 día
        if start.month == 12:
            nextm = start.replace(year=start.year + 1, month=1, day=1)
        else:
            nextm = start.replace(month=start.month + 1, day=1)
        end = nextm - timedelta(days=1)
        return (start, end)
    return (None, None)


# =========================
#   MODELOS (Pydantic)
# =========================
class DescargaBase(BaseModel):
    id_carga: Optional[int] = None
    m3_g1: Optional[float] = None
    m3_g2: Optional[float] = None
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    destino: Optional[str] = None
    fecha_descarga: Optional[date] = None  # acepta ISO

    @field_validator("fecha_descarga", mode="before")
    @classmethod
    def parse_fecha(cls, v):
        if v in (None, "", "null"):
            return None
        if isinstance(v, date):
            return v
        parsed = _parse_date_any(v)
        if parsed is None:
            raise ValueError("fecha_descarga debe ser YYYY-MM-DD o DD/MM/YYYY")
        return parsed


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
    fecha: Optional[datetime] = None  # alias de fecha_descarga

    class Config:
        from_attributes = True


# =========================
#   HELPERS
# =========================
def _row_to_dict(row: Any) -> Dict[str, Any]:
    return {} if row is None else dict(row)


def _sanitize_update_payload(d: Dict[str, Any]) -> Dict[str, Any]:
    return {k: v for k, v in d.items() if v is not None}


# =========================
#   ENDPOINTS
# =========================

@router.get("/descargas", response_model=List[DescargaOut])
def list_descargas(
    db: Session = Depends(get_db),

    # Variantes tolerantes de parámetros:
    # f/t (ISO), from/to, desde/hasta, fromDate/toDate, period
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
    Lista descargas. Filtros súper tolerantes:
      - f/t, from/to, desde/hasta, fromDate/toDate
      - period: today|week|month
      - Fechas aceptan 'YYYY-MM-DD' y 'DD/MM/YYYY'
    Si no hay filtros, devuelve últimos 500.
    """
    # 1) Resolver periodo si lo mandan
    pf, pt = _period_to_range(period)

    # 2) Resolver fechas por alias (prioridad: f/t -> from/to -> desde/hasta -> fromDate/toDate -> period)
    ff = _parse_date_any(f) or _parse_date_any(from_) or _parse_date_any(desde) or _parse_date_any(fromDate) or pf
    tt = _parse_date_any(t) or _parse_date_any(to_) or _parse_date_any(hasta) or _parse_date_any(toDate) or pt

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
    return [DescargaOut(**_row_to_dict(r)) for r in rows]


@router.get("/descargas/{id_descarga}", response_model=DescargaOut)
def get_descarga(
    id_descarga: int,
    db: Session = Depends(get_db),
):
    """
    Devuelve una descarga por ID (usado por Editar en el frontend).
    """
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
    return DescargaOut(**_row_to_dict(row))


@router.post("/descargas", response_model=DescargaOut, status_code=201)
def create_descarga(
    payload: DescargaCreate,
    db: Session = Depends(get_db),
):
    data = payload.model_dump()
    cols, vals, params = [], [], {}
    for k, v in data.items():
        if v is not None:
            cols.append(k)
            vals.append(f":{k}")
            params[k] = v
    if not cols:
        raise HTTPException(status_code=400, detail="No hay campos válidos para insertar")

    db.execute(text(f"INSERT INTO descargas ({', '.join(cols)}) VALUES ({', '.join(vals)})"), params)
    db.commit()

    new_id_row = db.execute(text("SELECT LAST_INSERT_ID() AS id")).mappings().first()
    new_id = int(new_id_row["id"]) if new_id_row and "id" in new_id_row else None
    if not new_id:
        raise HTTPException(status_code=500, detail="No se pudo obtener el ID insertado")

    return get_descarga(new_id, db)


@router.put("/descargas/{id_descarga}", response_model=DescargaOut)
def update_descarga(
    id_descarga: int,
    payload: DescargaUpdate,
    db: Session = Depends(get_db),
):
    _ = get_descarga(id_descarga, db)  # 404 si no existe

    data = _sanitize_update_payload(payload.model_dump())
    if not data:
        return get_descarga(id_descarga, db)

    sets = [f"{k} = :{k}" for k in data.keys()]
    params = dict(data); params["id"] = id_descarga

    db.execute(text(f"UPDATE descargas SET {', '.join(sets)} WHERE id_descarga = :id"), params)
    db.commit()
    return get_descarga(id_descarga, db)


@router.delete("/descargas/{id_descarga}", status_code=204)
def delete_descarga(
    id_descarga: int,
    db: Session = Depends(get_db),
):
    exists = db.execute(text("SELECT 1 FROM descargas WHERE id_descarga = :id"), {"id": id_descarga}).first()
    if not exists:
        raise HTTPException(status_code=404, detail="Descarga no encontrada")

    db.execute(text("DELETE FROM descargas WHERE id_descarga = :id"), {"id": id_descarga})
    db.commit()
    return
