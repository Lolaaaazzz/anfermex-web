# app/routers/descargas.py
from datetime import date, datetime
from typing import Optional, List, Any, Dict

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, field_validator
from sqlalchemy import text
from sqlalchemy.orm import Session

# ⬇️ Ajusta si tu get_db vive en otro módulo (p. ej. from ..db import get_db)
from app.db import get_db

router = APIRouter(tags=["descargas"])  # ⚠️ SIN prefix aquí

# ---------- Modelos ----------
class DescargaBase(BaseModel):
    id_carga: Optional[int] = None
    m3_g1: Optional[float] = None
    m3_g2: Optional[float] = None
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    destino: Optional[str] = None
    fecha_descarga: Optional[date] = None

    @field_validator("fecha_descarga", mode="before")
    @classmethod
    def _parse_fecha(cls, v):
        if v in (None, "", "null"): return None
        if isinstance(v, date): return v
        try:
            return datetime.fromisoformat(str(v)).date()
        except Exception:
            try:
                return datetime.strptime(str(v), "%Y-%m-%d").date()
            except Exception:
                raise ValueError("fecha_descarga debe ser YYYY-MM-DD")

class DescargaCreate(DescargaBase): pass
class DescargaUpdate(DescargaBase): pass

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

# ---------- Helpers ----------
def _row(row: Any) -> Dict[str, Any]:
    return {} if row is None else dict(row)

def _sanitize(d: Dict[str, Any]) -> Dict[str, Any]:
    return {k: v for k, v in d.items() if v is not None}

# ---------- Endpoints ----------
@router.get("/descargas", response_model=List[DescargaOut])
def list_descargas(
    db: Session = Depends(get_db),
    f: Optional[date] = Query(None, description="Desde YYYY-MM-DD"),
    t: Optional[date] = Query(None, description="Hasta YYYY-MM-DD"),
    limit: int = Query(500, ge=1, le=10000),
    offset: int = Query(0, ge=0),
):
    params: Dict[str, Any] = {"limit": limit, "offset": offset}
    where = []
    if f: where.append("d.fecha_descarga >= :f"); params["f"] = f
    if t: where.append("d.fecha_descarga <= :t"); params["t"] = t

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
    return [DescargaOut(**_row(r)) for r in rows]

@router.get("/descargas/{id_descarga}", response_model=DescargaOut)
def get_descarga(id_descarga: int, db: Session = Depends(get_db)):
    row = db.execute(text("""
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
    """), {"id": id_descarga}).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Descarga no encontrada")
    return DescargaOut(**_row(row))

@router.post("/descargas", response_model=DescargaOut, status_code=201)
def create_descarga(payload: DescargaCreate, db: Session = Depends(get_db)):
    data = payload.model_dump()
    cols, vals, params = [], [], {}
    for k, v in data.items():
        if v is not None:
            cols.append(k); vals.append(f":{k}"); params[k] = v
    if not cols:
        raise HTTPException(status_code=400, detail="Sin campos para insertar")

    db.execute(text(f"INSERT INTO descargas ({', '.join(cols)}) VALUES ({', '.join(vals)})"), params)
    db.commit()
    new_id = db.execute(text("SELECT LAST_INSERT_ID() AS id")).mappings().first()
    new_id = int(new_id["id"]) if new_id and "id" in new_id else None
    if not new_id:
        raise HTTPException(status_code=500, detail="No se obtuvo ID insertado")
    return get_descarga(new_id, db)

@router.put("/descargas/{id_descarga}", response_model=DescargaOut)
def update_descarga(id_descarga: int, payload: DescargaUpdate, db: Session = Depends(get_db)):
    _ = get_descarga(id_descarga, db)  # 404 si no existe
    data = _sanitize(payload.model_dump())
    if not data:
        return get_descarga(id_descarga, db)

    sets = [f"{k} = :{k}" for k in data.keys()]
    params = dict(data); params["id"] = id_descarga
    db.execute(text(f"UPDATE descargas SET {', '.join(sets)} WHERE id_descarga = :id"), params)
    db.commit()
    return get_descarga(id_descarga, db)

@router.delete("/descargas/{id_descarga}", status_code=204)
def delete_descarga(id_descarga: int, db: Session = Depends(get_db)):
    exists = db.execute(text("SELECT 1 FROM descargas WHERE id_descarga = :id"), {"id": id_descarga}).first()
    if not exists:
        raise HTTPException(status_code=404, detail="Descarga no encontrada")
    db.execute(text("DELETE FROM descargas WHERE id_descarga = :id"), {"id": id_descarga})
    db.commit()
    return
