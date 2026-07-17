# app/routers/auth.py
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Optional

from ..db import get_db
from ..auth import (
    hash_plain,
    verify_password,
    create_token,
    get_current_user,
    get_permisos_usuario,
    PERMISOS
)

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
    permisos: Optional[dict] = None

class UserInfoOut(BaseModel):
    id_usuario: int
    nombre_usuario: str
    rol: str
    permisos: dict

# ====== User fetch (soporta varias convenciones de columnas) ======
def _fetch_user_row(db: Session, username: str):
    """
    Devuelve dict con: id, username, role, pass_hash o None si no existe.
    Prioriza el esquema real que tienes.
    """
    candidates = [
        # Tu esquema observado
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
        # Variantes alternativas por si el esquema cambia
        "SELECT id, usuario AS username, role, password_sha256 AS pass_hash FROM usuarios WHERE usuario=:u LIMIT 1",
        "SELECT id, username AS username, role, password_hash AS pass_hash FROM usuarios WHERE username=:u LIMIT 1",
        "SELECT id, username AS username, role, password AS pass_hash FROM usuarios WHERE username=:u LIMIT 1",
        "SELECT id, usuario AS username, rol AS role, password_sha256 AS pass_hash FROM usuarios WHERE usuario=:u LIMIT 1",
    ]
    for sql in candidates:
        try:
            row = db.execute(text(sql), {"u": username}).mappings().first()
            if row:
                return dict(row)
        except Exception:
            continue
    return None

# ====== Login ======
@router.post("/login", response_model=LoginOut)
def login(body: LoginBody, db: Session = Depends(get_db)):
    """Iniciar sesión y obtener token con permisos"""
    user = _fetch_user_row(db, body.username)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario o contraseña incorrectos"
        )

    # Verificar contraseña
    submitted = hash_plain(body.password)
    stored = (user.get("pass_hash") or "").strip()
    if submitted.lower() != stored.lower():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario o contraseña incorrectos"
        )

    uid = int(user.get("id") or 0)
    role = (user.get("role") or "operador").lower()
    username = user.get("username") or body.username

    # Crear token
    token = create_token(user_id=uid, username=username, role=role)
    
    # Obtener permisos del usuario
    permisos = get_permisos_usuario(role)

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": role,
        "username": username,
        "permisos": permisos
    }

# ====== Obtener información del usuario actual ======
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

# ====== Endpoint para obtener permisos de un rol (para frontend) ======
@router.get("/permisos/{role}")
def get_permisos_por_rol(role: str):
    """Obtener todos los permisos de un rol específico"""
    if role not in PERMISOS:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Rol '{role}' no encontrado"
        )
    
    return {
        "role": role,
        "permisos": PERMISOS.get(role, {})
    }

# ====== Endpoint para listar todos los roles disponibles ======
@router.get("/roles")
def listar_roles():
    """Listar todos los roles disponibles en el sistema"""
    return {
        "roles": list(PERMISOS.keys()),
        "permisos_disponibles": list(PERMISOS["admin"].keys())
    }
