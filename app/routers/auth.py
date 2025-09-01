from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db
import hashlib, secrets

router = APIRouter()

class LoginIn(BaseModel):
    username: str
    password: str

def sha256_hex(s: str) -> str:
    return hashlib.sha256((s or "").encode("utf-8")).hexdigest()

@router.post("/auth/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    sql = text("""
        SELECT id_usuario, nombre_usuario, contrasena, rol
        FROM usuarios
        WHERE nombre_usuario = :u
    """)
    row = db.execute(sql, {"u": data.username}).mappings().first()
    if not row:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    stored = (row.get("contrasena") or "").strip()
    plain_ok = stored == data.password
    hash_ok = stored.lower() == sha256_hex(data.password).lower()
    if not (plain_ok or hash_ok):
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    token = secrets.token_urlsafe(24)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": row.get("id_usuario"),
            "username": row.get("nombre_usuario"),
            "rol": row.get("rol"),
        }
    }
