# app/routers/auth.py
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text

from ..db import get_db
from ..auth import hash_plain, create_token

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

# ====== User fetch (soporta varias convenciones de columnas) ======
def _fetch_user_row(db: Session, username: str):
    """
    Devuelve dict con: id, username, role, pass_hash  o None si no existe.
    Prioriza el esquema real que tienes:
      - id_usuario, nombre_usuario, contrasena, rol
    y luego prueba variantes por compatibilidad.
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

    # Usar SHA-256 explícitamente en lugar de hash_plain()
    import hashlib
    submitted = hashlib.sha256(body.password.encode('utf-8')).hexdigest()
    stored = (user.get("pass_hash") or "").strip()
    
    # Debug: imprime los valores para ver qué está pasando
    print(f"Password ingresada: {body.password}")
    print(f"SHA-256 calculado: {submitted}")
    print(f"Hash almacenado: {stored}")
    print(f"¿Coinciden? {submitted.lower() == stored.lower()}")
    
    if submitted.lower() != stored.lower():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Contraseña inválida")

    uid = int(user.get("id") or 0)
    role = (user.get("role") or "operador").lower()
    username = user.get("username") or body.username

    token = create_token(user_id=uid, username=username, role=role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": role,
        "username": username,
    }
