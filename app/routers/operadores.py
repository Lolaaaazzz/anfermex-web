# app/routers/operadores.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional
from ..db import get_db
from ..deps import role_required  # RBAC

router = APIRouter(prefix="/api", tags=["operadores"])

# ==========================
# Modelos
# ==========================
class OperadorIn(BaseModel):
    id: int
    nombre: str
    telefono: Optional[str] = None
    id_empresa: int                       # obligatorio (NOT NULL en DB)
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    capacidad_carga_m3: Optional[float] = None

class OperadorUpdate(BaseModel):
    nombre: Optional[str] = None
    telefono: Optional[str] = None
    id_empresa: Optional[int] = None
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    capacidad_carga_m3: Optional[float] = None

# ==========================
# Utils
# ==========================
def keep_phone_format(p: Optional[str]) -> Optional[str]:
    """Guarda el teléfono exactamente como lo ingresa el usuario."""
    if p is None:
        return None
    return p.strip() or None

def normalize_plate(p: Optional[str]) -> Optional[str]:
    if p is None:
        return None
    v = p.strip().upper()
    return v or None

def assert_empresa_exists(db: Session, id_emp: int):
    """Lanza 400 si la empresa no existe (evita error de FK)."""
    ok = db.execute(text("SELECT 1 FROM empresas WHERE id_empresa = :e LIMIT 1"), {"e": id_emp}).first()
    if not ok:
        raise HTTPException(status_code=400, detail=f"La empresa con ID {id_emp} no existe")

# ==========================
# Listar  (admin/supervisor)
# ==========================
@router.get(
    "/operadores",
    dependencies=[Depends(role_required("admin", "supervisor"))],
)
def list_operadores(db: Session = Depends(get_db)):
    sql = """
      SELECT
        numero_operador AS id,
        nombre_operador,
        numero_telefono,
        id_empresa,
        placas_tractocamion,
        placas_gondola1,
        placas_gondola2,
        capacidad_carga_m3
      FROM operadores
      ORDER BY nombre_operador
    """
    rows = db.execute(text(sql)).mappings().all()
    return {"items": [dict(r) for r in rows]}

# ==========================
# Obtener por ID (admin/supervisor)
# ==========================
@router.get(
    "/operadores/{id}",
    dependencies=[Depends(role_required("admin", "supervisor"))],
)
def get_operador(id: int, db: Session = Depends(get_db)):
    row = db.execute(
        text(
            """
            SELECT
              numero_operador AS id,
              nombre_operador,
              numero_telefono,
              id_empresa,
              placas_tractocamion,
              placas_gondola1,
              placas_gondola2,
              capacidad_carga_m3
            FROM operadores
            WHERE numero_operador = :id
            """
        ),
        {"id": id},
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Operador no encontrado")
    return dict(row)

# ==========================
# Crear (admin/supervisor)
# ==========================
@router.post(
    "/operadores",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(role_required("admin", "supervisor"))],
)
def crear_operador(payload: OperadorIn, db: Session = Depends(get_db)):
    if not str(payload.id).isdigit():
        raise HTTPException(status_code=400, detail="ID de operador debe ser numérico")

    # Checar duplicado
    dup = db.execute(
        text("SELECT 1 FROM operadores WHERE numero_operador = :id LIMIT 1"),
        {"id": payload.id},
    ).first()
    if dup:
        raise HTTPException(status_code=409, detail="Ya existe un operador con ese ID")

    # Validar empresa (obligatorio)
    assert_empresa_exists(db, payload.id_empresa)

    telefono = keep_phone_format(payload.telefono)
    placas_t = normalize_plate(payload.placas_tractocamion)
    placas_g1 = normalize_plate(payload.placas_gondola1)
    placas_g2 = normalize_plate(payload.placas_gondola2)

    sql = text("""
        INSERT INTO operadores (
          numero_operador,
          nombre_operador,
          numero_telefono,
          id_empresa,
          placas_tractocamion,
          placas_gondola1,
          placas_gondola2,
          capacidad_carga_m3
        ) VALUES (
          :numero_operador,
          :nombre_operador,
          :numero_telefono,
          :id_empresa,
          :placas_tractocamion,
          :placas_gondola1,
          :placas_gondola2,
          :capacidad_carga_m3
        )
    """)

    params = {
      "numero_operador": payload.id,
      "nombre_operador": payload.nombre.strip(),
      "numero_telefono": telefono,
      "id_empresa": payload.id_empresa,
      "placas_tractocamion": placas_t,
      "placas_gondola1": placas_g1,
      "placas_gondola2": placas_g2,
      "capacidad_carga_m3": payload.capacidad_carga_m3
    }

    try:
        db.execute(sql, params)
        db.commit()
        return {"ok": True, "id": payload.id}
    except Exception as e:
        db.rollback()
        msg = str(e)
        if "foreign key" in msg.lower():
            raise HTTPException(status_code=400, detail="id_empresa inválido: esa empresa no existe")
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

# ==========================
# Actualizar (SOLO admin)
# ==========================
@router.put(
    "/operadores/{id}",
    dependencies=[Depends(role_required("admin"))],
)
def update_operador(id: int, payload: OperadorUpdate, db: Session = Depends(get_db)):
    data = payload.model_dump(exclude_unset=True)
    if not data:
        return {"ok": True, "id": id}

    # Validar empresa si viene
    if "id_empresa" in data and data["id_empresa"] is not None:
        assert_empresa_exists(db, int(data["id_empresa"]))

    # Normalizaciones
    if "telefono" in data:
        data["telefono"] = keep_phone_format(data["telefono"])
    if "placas_tractocamion" in data:
        data["placas_tractocamion"] = normalize_plate(data["placas_tractocamion"])
    if "placas_gondola1" in data:
        data["placas_gondola1"] = normalize_plate(data["placas_gondola1"])
    if "placas_gondola2" in data:
        data["placas_gondola2"] = normalize_plate(data["placas_gondola2"])
    if "nombre" in data and data["nombre"]:
        data["nombre"] = data["nombre"].strip()

    mapping = {
        "nombre": "nombre_operador",
        "telefono": "numero_telefono",
        "id_empresa": "id_empresa",
        "placas_tractocamion": "placas_tractocamion",
        "placas_gondola1": "placas_gondola1",
        "placas_gondola2": "placas_gondola2",
        "capacidad_carga_m3": "capacidad_carga_m3",
    }

    set_parts = []
    params = {"id": id}
    for k, col in mapping.items():
        if k in data:
            set_parts.append(f"{col} = :{k}")
            params[k] = data[k]

    if not set_parts:
        return {"ok": True, "id": id}

    sql = text(f"""
      UPDATE operadores
      SET {", ".join(set_parts)}
      WHERE numero_operador = :id
    """)

    try:
        res = db.execute(sql, params)
        db.commit()
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Operador no encontrado")
        return {"ok": True, "id": id}
    except Exception as e:
        db.rollback()
        msg = str(e)
        if "foreign key" in msg.lower():
            raise HTTPException(status_code=400, detail="id_empresa inválido: esa empresa no existe")
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

# ==========================
# Eliminar (SOLO admin)
# ==========================
@router.delete(
    "/operadores/{id}",
    dependencies=[Depends(role_required("admin"))],
)
def delete_operador(id: int, db: Session = Depends(get_db)):
    try:
        res = db.execute(text("DELETE FROM operadores WHERE numero_operador = :id"), {"id": id})
        db.commit()
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Operador no encontrado")
        return {"ok": True}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {e}")
