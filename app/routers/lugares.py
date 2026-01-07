from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional, List
from ..db import get_db
from ..deps import role_required  # RBAC

router = APIRouter(prefix="/api", tags=["lugares"])
TABLE = "lugares"

# -------- Helpers --------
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
class LugarIn(BaseModel):
    nombre: str
    tipo: str

class LugarUpdate(BaseModel):
    nombre: Optional[str] = None
    tipo: Optional[str] = None


# =====================================================
# LISTAR TODOS
# =====================================================
@router.get(
    "/lugares"
)
def list_lugares(db: Session = Depends(get_db)):
    sql = text("""
        SELECT 
            lugares_id   AS id,
            lugares_nombre AS nombre,
            lugares_tipoLugar AS tipo
        FROM lugares
        ORDER BY lugares_nombre
    """)
    rows = db.execute(sql).mappings().all()
    return {"items": [dict(r) for r in rows]}


# =====================================================
# OBTENER POR ID
# =====================================================
@router.get(
    "/lugares/{lugar_id}"
)
def get_lugar(lugar_id: int, db: Session = Depends(get_db)):
    row = db.execute(
        text("""
            SELECT 
                lugares_id AS id,
                lugares_nombre AS nombre,
                lugares_tipoLugar AS tipo
            FROM lugares
            WHERE lugares_id = :id
        """),
        {"id": lugar_id},
    ).mappings().first()

    if not row:
        raise HTTPException(status_code=404, detail="Lugar no encontrado")

    return dict(row)


# =====================================================
# CREAR
# =====================================================
@router.post("/", status_code=status.HTTP_201_CREATED)
def crear_lugar(data: LugarIn, db: Session = Depends(get_db)):
    if data.tipo not in ("Mina", "Tiro"):
        raise HTTPException(status_code=400, detail="Tipo inválido")

    existe = db.execute(
        text("SELECT 1 FROM lugares WHERE lugares_nombre = :n"),
        {"n": data.nombre},
    ).first()

    if existe:
        raise HTTPException(status_code=409, detail="Ya existe un lugar con ese nombre")

    db.execute(
        text("""
            INSERT INTO lugares (lugares_nombre, lugares_tipoLugar)
            VALUES (:nombre, :tipo)
        """),
        {"nombre": data.nombre, "tipo": data.tipo},
    )
    db.commit()

    return {"message": "Lugar creado correctamente"}


@router.put(
    "/lugares/{lugar_id}",)
def update_lugar(lugar_id: int, data: LugarUpdate, db: Session = Depends(get_db)):
    # Verificar existencia
    existe = db.execute(
        text("SELECT 1 FROM lugares WHERE lugares_id = :id"),
        {"id": lugar_id},
    ).first()

    if not existe:
        raise HTTPException(status_code=404, detail="Lugar no encontrado")

    campos = []
    params = {"id": lugar_id}

    if data.nombre is not None:
        campos.append("lugares_nombre = :nombre")
        params["nombre"] = data.nombre

    if data.tipo is not None:
        if data.tipo not in ("Mina", "Tiro"):
            raise HTTPException(
                status_code=400,
                detail="El tipo debe ser 'Mina' o 'Tiro'"
            )
        campos.append("lugares_tipoLugar = :tipo")
        params["tipo"] = data.tipo

    if not campos:
        raise HTTPException(
            status_code=400,
            detail="No se enviaron campos para actualizar"
        )

    db.execute(
        text(f"""
            UPDATE lugares
            SET {', '.join(campos)}
            WHERE lugares_id = :id
        """),
        params,
    )
    db.commit()

    return {"message": "Lugar actualizado correctamente"}


@router.delete(
    "/lugares/{lugar_id}"
)
def delete_lugar(lugar_id: int, db: Session = Depends(get_db)):
    # Verificar existencia
    existe = db.execute(
        text("SELECT 1 FROM lugares WHERE lugares_id = :id"),
        {"id": lugar_id},
    ).first()

    if not existe:
        raise HTTPException(status_code=404, detail="Lugar no encontrado")

    db.execute(
        text("DELETE FROM lugares WHERE lugares_id = :id"),
        {"id": lugar_id},
    )
    db.commit()

    return {"message": "Lugar eliminado correctamente"}


@router.get(
    "/lugares/tipo/{tipo}"
)
def list_lugares_por_tipo(tipo: str, db: Session = Depends(get_db)):
    if tipo not in ("Mina", "Tiro"):
        raise HTTPException(
            status_code=400,
            detail="El tipo debe ser 'Mina' o 'Tiro'"
        )

    rows = db.execute(
        text("""
            SELECT 
                lugares_id AS id,
                lugares_nombre AS nombre,
                lugares_tipoLugar AS tipo
            FROM lugares
            WHERE lugares_tipoLugar = :tipo
            ORDER BY lugares_nombre
        """),
        {"tipo": tipo},
    ).mappings().all()

    return {"items": [dict(r) for r in rows]}
