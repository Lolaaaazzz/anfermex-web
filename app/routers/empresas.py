# app/routers/empresas.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from ..db import get_db
from ..deps import role_required  # RBAC

router = APIRouter(prefix="/api", tags=["empresas"])
TABLE = "empresas"

# -------- Helpers: introspección de columnas --------
def get_cols(db: Session) -> List[str]:
    q = text("""
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME = :t
        ORDER BY ORDINAL_POSITION
    """)
    return [r[0] for r in db.execute(q, {"t": TABLE}).all()]

def col_exists(cols: List[str], name: str) -> bool:
    return name in cols

# -------- Modelos --------
class EmpresaIn(BaseModel):
    nombre: str
    plazo: Optional[int] = None
    cuenta: Optional[str] = None
    banco: Optional[str] = None

class EmpresaUpdate(BaseModel):
    nombre: Optional[str] = None
    plazo: Optional[int] = None
    cuenta: Optional[str] = None
    banco: Optional[str] = None

# -------- Listar (admin/supervisor) --------
@router.get(
    "/empresas",
    dependencies=[Depends(role_required("admin", "supervisor"))],
)
def list_empresas(db: Session = Depends(get_db)):
    cols = get_cols(db)

    # Siempre: id y nombre según tu esquema
    select_parts = ["id_empresa AS id", "nombre_empresa AS nombre"]

    # Opcionales, solo si existen físicamente
    if col_exists(cols, "plazo"):  select_parts.append("plazo")
    if col_exists(cols, "cuenta"): select_parts.append("cuenta")
    if col_exists(cols, "banco"):  select_parts.append("banco")

    sql = text(f"SELECT {', '.join(select_parts)} FROM {TABLE} ORDER BY nombre_empresa")
    rows = db.execute(sql).mappings().all()
    return {"items": [dict(r) for r in rows]}

# -------- Obtener por ID (admin/supervisor) --------
@router.get(
    "/empresas/{emp_id}",
    dependencies=[Depends(role_required("admin", "supervisor"))],
)
def get_empresa(emp_id: int, db: Session = Depends(get_db)):
    cols = get_cols(db)
    select_parts = ["id_empresa AS id", "nombre_empresa AS nombre"]
    if col_exists(cols, "plazo"):  select_parts.append("plazo")
    if col_exists(cols, "cuenta"): select_parts.append("cuenta")
    if col_exists(cols, "banco"):  select_parts.append("banco")

    row = db.execute(
        text(f"SELECT {', '.join(select_parts)} FROM {TABLE} WHERE id_empresa = :id"),
        {"id": emp_id},
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")
    return dict(row)

# -------- Crear (admin/supervisor) --------
@router.post(
    "/empresas",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(role_required("admin", "supervisor"))],
)
def crear_empresa(payload: EmpresaIn, db: Session = Depends(get_db)):
    cols = get_cols(db)

    insert_cols = ["nombre_empresa"]
    params: Dict[str, Any] = {"nombre_empresa": (payload.nombre or "").strip()}

    if not params["nombre_empresa"]:
        raise HTTPException(status_code=400, detail="El nombre es obligatorio")

    if col_exists(cols, "plazo") and payload.plazo is not None:
        insert_cols.append("plazo");  params["plazo"]  = int(payload.plazo)
    if col_exists(cols, "cuenta"):
        insert_cols.append("cuenta"); params["cuenta"] = (payload.cuenta or "").strip() or None
    if col_exists(cols, "banco"):
        insert_cols.append("banco");  params["banco"]  = (payload.banco  or "").strip() or None

    placeholders = ", ".join(f":{c}" for c in insert_cols)
    sql = text(f"INSERT INTO {TABLE} ({', '.join(insert_cols)}) VALUES ({placeholders})")

    try:
        db.execute(sql, params)
        new_id = db.execute(text("SELECT LAST_INSERT_ID()")).scalar()
        db.commit()
        return {"ok": True, "id": int(new_id)}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

# -------- Actualizar (SOLO admin) --------
@router.put(
    "/empresas/{emp_id}",
    dependencies=[Depends(role_required("admin"))],
)
def update_empresa(emp_id: int, payload: EmpresaUpdate, db: Session = Depends(get_db)):
    data = payload.model_dump(exclude_unset=True)
    if not data:
        return {"ok": True, "id": emp_id}

    cols = get_cols(db)
    sets, params = [], {"id": emp_id}

    if "nombre" in data:
        nombre = (data["nombre"] or "").strip()
        if not nombre:
            raise HTTPException(status_code=400, detail="El nombre no puede ir vacío")
        sets.append("nombre_empresa = :nombre")
        params["nombre"] = nombre
    if "plazo" in data and col_exists(cols, "plazo"):
        sets.append("plazo = :plazo")
        params["plazo"] = None if data["plazo"] is None else int(data["plazo"])
    if "cuenta" in data and col_exists(cols, "cuenta"):
        sets.append("cuenta = :cuenta")
        params["cuenta"] = (data["cuenta"] or "").strip() or None
    if "banco" in data and col_exists(cols, "banco"):
        sets.append("banco = :banco")
        params["banco"] = (data["banco"] or "").strip() or None

    if not sets:
        return {"ok": True, "id": emp_id}

    sql = text(f"UPDATE {TABLE} SET {', '.join(sets)} WHERE id_empresa = :id")
    try:
        res = db.execute(sql, params)
        db.commit()
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Empresa no encontrada")
        return {"ok": True, "id": emp_id}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

# -------- Eliminar (SOLO admin) --------
@router.delete(
    "/empresas/{emp_id}",
    dependencies=[Depends(role_required("admin"))],
)
def delete_empresa(emp_id: int, db: Session = Depends(get_db)):
    try:
        res = db.execute(text(f"DELETE FROM {TABLE} WHERE id_empresa = :id"), {"id": emp_id})
        db.commit()
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Empresa no encontrada")
        return {"ok": True}
    except Exception as e:
        db.rollback()
        msg = str(e).lower()
        if "foreign key" in msg:
            raise HTTPException(status_code=409, detail="No se puede eliminar: la empresa está en uso")
        raise HTTPException(status_code=500, detail=f"DB error: {e}")
