# app/routers/auth.py - VERSIÓN COMPLETA Y CORREGIDA

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Optional

from ..db import get_db
from ..auth import hash_plain, create_token, get_current_user, get_permisos_usuario

router = APIRouter(prefix="/api/auth", tags=["auth"])

# ====== Schemas ======
class LoginBody(BaseModel):
    username: str
    password: str

class LoginOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    username: str
    permisos: Optional[dict] = None  # ✅ Agregar permisos

class UserInfoOut(BaseModel):
    id_usuario: int
    nombre_usuario: str
    rol: str
    permisos: dict

# ====== User fetch (soporta varias convenciones de columnas) ======
def _fetch_user_row(db: Session, username: str):
    """
    Devuelve dict con: id, username, role, pass_hash  o None si no existe.
    """
    candidates = [
        # Tu esquema observado en Workbench
        """
        SELECT
          id_usuario      AS id,
          nombre_usuario  AS username,
          rol             AS role,
          contrasena      AS pass_hash
        FROM usuarios
        WHERE nombre_usuario = :u
        LIMIT 1
        """,
        # Otras variantes comunes
        "SELECT id, usuario AS username, role, password_sha256 AS pass_hash FROM usuarios WHERE usuario=:u LIMIT 1",
        "SELECT id, username AS username, role, password_hash  AS pass_hash FROM usuarios WHERE username=:u LIMIT 1",
        "SELECT id, username AS username, role, password       AS pass_hash FROM usuarios WHERE username=:u LIMIT 1",
        "SELECT id, usuario  AS username, rol  AS role, password_sha256 AS pass_hash FROM usuarios WHERE usuario=:u LIMIT 1",
    ]
    for sql in candidates:
        try:
            row = db.execute(text(sql), {"u": username}).mappings().first()
            if row:
                return dict(row)
        except Exception:
            # Si falla por columnas inexistentes, intentamos la siguiente
            continue
    return None

# ====== Login ======
@router.post("/login", response_model=LoginOut)
def login(body: LoginBody, db: Session = Depends(get_db)):
    user = _fetch_user_row(db, body.username)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario no encontrado")

    # Comparar SHA-256
    submitted = hash_plain(body.password)
    stored = (user.get("pass_hash") or "").strip()
    if submitted.lower() != stored.lower():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Contraseña inválida")

    uid = int(user.get("id") or 0)
    role = (user.get("role") or "operador").lower()
    username = user.get("username") or body.username

    token = create_token(user_id=uid, username=username, role=role)
    
    # 🔥 Obtener permisos del usuario
    permisos = get_permisos_usuario(role)

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": role,
        "username": username,
        "permisos": permisos  # ✅ Devolver permisos en el login
    }

@router.get("/me", response_model=UserInfoOut)
def get_me(user: dict = Depends(get_current_user)):
    """Obtener información del usuario actual con sus permisos"""
    permisos = get_permisos_usuario(user["role"])
    
    return {
        "id_usuario": user["id"],
        "nombre_usuario": user["username"],
        "rol": user["role"],
        "permisos": permisos
    }
