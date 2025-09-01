from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
import os
import re

from ..db import get_db
from ..auth import create_token, hash_plain

router = APIRouter()

HEX64 = re.compile(r"^[0-9a-fA-F]{64}$")
ALLOW_ANY = os.getenv("AUTH_DEBUG_ALLOW_ANY", "0") == "1"   # <- modo puente opcional

class LoginIn(BaseModel):
    username: str
    password: str

@router.post("/auth/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    # 1) Traer el usuario
    row = db.execute(
        text("""
            SELECT id_usuario, nombre_usuario, contrasena, rol
            FROM usuarios
            WHERE nombre_usuario = :u
            LIMIT 1
        """),
        {"u": data.username}
    ).mappings().first()

    if not row:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    stored = (row.get("contrasena") or "").strip()
    entered = data.password or ""

    # 2) Comparaciones tolerantes
    stored_lower = stored.lower()
    entered_hash = (hash_plain(entered) or "").lower()

    ok = False
    # a) Si la BD trae hash SHA-256 hex (64 chars), compara case-insensitive
    if HEX64.match(stored):
        ok = (stored_lower == entered_hash)
    else:
        # b) Si parece texto plano
        ok = (stored == entered)

    # 3) Modo puente opcional (activar con AUTH_DEBUG_ALLOW_ANY=1 en Railway)
    if not ok and ALLOW_ANY:
        ok = True

    if not ok:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    # 4) Emitir token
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
