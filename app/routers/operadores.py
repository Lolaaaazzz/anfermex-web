# app/routers/operadores.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional
from ..db import get_db

router = APIRouter(prefix="/api", tags=["operadores"])

# ==========================
# Modelos de entrada (Pydantic)
# ==========================
class OperadorIn(BaseModel):
    id: int
    nombre: str
    telefono: Optional[str] = None
    id_empresa: Optional[int] = None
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
# Utilidades
# ==========================
def normalize_phone(p: Optional[str]) -> Optional[str]:
    if not p:
        return None
    digits = "".join(ch for ch in p if ch.isdigit())
    return digits or None

def normalize_plate(p: Optional[str]) -> Optional[str]:
    if p is None:
        return None
    v = p.strip().upper()
    return v or None

# ==========================
# Listar
# ==========================
@router.get("/operadores")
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
# Obtener por ID
# ==========================
@router.get("/operadores/{id}")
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
# Crear
# ==========================
@router.post("/operadores")
def crear_operador(payload: OperadorIn, db: Session = Depends(get_db)):
    # Validaciones ligeras y normalizaciones (sin romper UX)
    if not str(payload.id).isdigit():
        raise HTTPException(status_code=400, detail="ID de operador debe ser numérico")

    # Checar duplicado
    dup = db.execute(
        text("SELECT 1 FROM operadores WHERE numero_operador = :id LIMIT 1"),
        {"id": payload.id},
    ).first()
    if dup:
        raise HTTPException(status_code=409, detail="Ya existe un operador con ese ID")

    telefono = normalize_phone(payload.telefono)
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
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

# ==========================
# Actualizar (PUT parcial; ID en path, no se cambia)
# ==========================
@router.put("/operadores/{id}")
def update_operador(id: int, payload: OperadorUpdate, db: Session = Depends(get_db)):
    data = payload.model_dump(exclude_unset=True)

    if not data:
        return {"ok": True, "id": id}

    # Normalizaciones
    if "telefono" in data:
        data["telefono"] = normalize_phone(data["telefono"])
    if "placas_tractocamion" in data:
        data["placas_tractocamion"] = normalize_plate(data["placas_tractocamion"])
    if "placas_gondola1" in data:
        data["placas_gondola1"] = normalize_plate(data["placas_gondola1"])
    if "placas_gondola2" in data:
        data["placas_gondola2"] = normalize_plate(data["placas_gondola2"])
    if "nombre" in data and data["nombre"]:
        data["nombre"] = data["nombre"].strip()

    # Construir SET dinámico mapeando a columnas reales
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
        raise HTTPException(status_code=500, detail=f"DB error: {e}")

# ==========================
# Eliminar
# ==========================
@router.delete("/operadores/{id}")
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
