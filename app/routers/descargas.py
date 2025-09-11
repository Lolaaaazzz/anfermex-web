# app/routers/descargas.py
from datetime import date, datetime
from typing import Optional, List, Any, Dict

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, field_validator
from sqlalchemy import text
from sqlalchemy.orm import Session

# 👇 Ajusta este import a tu proyecto
from app.db import get_db  # e.g., "from ..db import get_db" si tu paquete es distinto

router = APIRouter(prefix="/api", tags=["descargas"])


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
    fecha_descarga: Optional[date] = None  # acepta "YYYY-MM-DD"

    @field_validator("fecha_descarga", mode="before")
    @classmethod
    def parse_fecha(cls, v):
        if v in (None, "", "null"):
            return None
        if isinstance(v, date):
            return v
        # Permite "YYYY-MM-DD" o "YYYY-MM-DD HH:MM:SS"
        try:
            return datetime.fromisoformat(str(v)).date()
        except Exception:
            # último intento con solo fecha
            try:
                return datetime.strptime(str(v), "%Y-%m-%d").date()
            except Exception:
                raise ValueError("fecha_descarga debe ser ISO date (YYYY-MM-DD)")

class DescargaCreate(DescargaBase):
    # Para crear, requerimos al menos id_carga o fecha (ajusta a tu negocio si es distinto)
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
    fecha: Optional[datetime] = None  # devolvemos con alias "fecha" (como ya usabas en el grid)

    class Config:
        from_attributes = True


# =========================
#   HELPERS
# =========================
def _row_to_dict(row: Any) -> Dict[str, Any]:
    """Convierte RowMapping a dict normal."""
    if row is None:
        return {}
    return dict(row)

def _sanitize_update_payload(d: Dict[str, Any]) -> Dict[str, Any]:
    """Quita llaves None para armar SET dinámico en UPDATE."""
    return {k: v for k, v in d.items() if v is not None}


# =========================
#   ENDPOINTS
# =========================

@router.get("/descargas", response_model=List[DescargaOut])
def list_descargas(
    db: Session = Depends(get_db),
    f: Optional[date] = Query(None, description="Desde (YYYY-MM-DD)"),
    t: Optional[date] = Query(None, description="Hasta (YYYY-MM-DD)"),
    limit: int = Query(500, ge=1, le=10000),
    offset: int = Query(0, ge=0),
):
    """
    Lista descargas. Soporta filtro por rango de fechas (fecha_descarga).
    Orden: fecha DESC, id_descarga DESC.
    """
    params: Dict[str, Any] = {"limit": limit, "offset": offset}
    where = []

    if f:
        where.append("d.fecha_descarga >= :f")
        params["f"] = f
    if t:
        # incluir el día completo
        where.append("d.fecha_descarga <= :t")
        params["t"] = t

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
    Devuelve una descarga por ID.
    (Este endpoint faltaba y es el que el frontend llama para Editar.)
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
    """
    Crea una descarga. Solo inserta las columnas presentes en el payload.
    """
    data = payload.model_dump()
    cols = []
    vals = []
    params: Dict[str, Any] = {}

    for k, v in data.items():
        if v is not None:
            cols.append(k)
            vals.append(f":{k}")
            params[k] = v

    if not cols:
        raise HTTPException(status_code=400, detail="No hay campos válidos para insertar")

    sql = f"INSERT INTO descargas ({', '.join(cols)}) VALUES ({', '.join(vals)})"
    db.execute(text(sql), params)
    db.commit()

    # Obtener el id autoincrement (MySQL)
    new_id_row = db.execute(text("SELECT LAST_INSERT_ID() AS id")).mappings().first()
    new_id = int(new_id_row["id"]) if new_id_row and "id" in new_id_row else None
    if not new_id:
        raise HTTPException(status_code=500, detail="No se pudo obtener el ID insertado")

    return get_descarga(new_id, db)  # reutiliza el get


@router.put("/descargas/{id_descarga}", response_model=DescargaOut)
def update_descarga(
    id_descarga: int,
    payload: DescargaUpdate,
    db: Session = Depends(get_db),
):
    """
    Actualiza una descarga. Solo actualiza los campos presentes (no-None).
    """
    # Verifica que exista
    _ = get_descarga(id_descarga, db)

    data = _sanitize_update_payload(payload.model_dump())
    if not data:
        # Nada que actualizar
        return get_descarga(id_descarga, db)

    sets = []
    params: Dict[str, Any] = {"id": id_descarga}
    for k, v in data.items():
        sets.append(f"{k} = :{k}")
        params[k] = v

    sql = f"UPDATE descargas SET {', '.join(sets)} WHERE id_descarga = :id"
    db.execute(text(sql), params)
    db.commit()

    return get_descarga(id_descarga, db)


@router.delete("/descargas/{id_descarga}", status_code=204)
def delete_descarga(
    id_descarga: int,
    db: Session = Depends(get_db),
):
    """
    Elimina una descarga por ID.
    """
    # Opcional: verificar existencia primero (para un 404 limpio)
    row = db.execute(
        text("SELECT 1 FROM descargas WHERE id_descarga = :id"),
        {"id": id_descarga},
    ).first()
    if not row:
        raise HTTPException(status_code=404, detail="Descarga no encontrada")

    db.execute(text("DELETE FROM descargas WHERE id_descarga = :id"), {"id": id_descarga})
    db.commit()
    return
