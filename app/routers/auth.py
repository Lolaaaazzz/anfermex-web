from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text

from ..db import get_db
from ..auth import create_token, hash_plain  # usamos tu helper existente

router = APIRouter()

class LoginIn(BaseModel):
    username: str
    password: str

@router.post("/auth/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    # 1) Traer usuario por nombre
    sql = text("""
        SELECT id_usuario, nombre_usuario, contrasena, rol
        FROM usuarios
        WHERE nombre_usuario = :u
        LIMIT 1
    """)
    row = db.execute(sql, {"u": data.username}).mappings().first()
    if not row:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    stored = (row.get("contrasena") or "").strip()
    entered_hash = hash_plain(data.password)  # SHA-256 hex usando tu helper

    # 2) Aceptar tanto hash SHA-256 como contraseña en claro (por si tu tabla quedó mixta)
    ok = (stored == entered_hash) or (stored == data.password)
    if not ok:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    # 3) Emitir token
    payload = {
        "sub": str(row["id_usuario"]),
        "username": row["nombre_usuario"],
        "rol": row["rol"],
    }
    token = create_token(payload)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": row["id_usuario"],
            "username": row["nombre_usuario"],
            "rol": row["rol"],
        },
    }
