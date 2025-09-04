# app/routers/auth.py
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text

from ..db import get_db
from ..auth import hash_plain, create_token  # ya existen en tu proyecto

router = APIRouter(prefix="/api/auth", tags=["auth"])

class LoginBody(BaseModel):
    username: str
    password: str

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"

def _fetch_user_row(db: Session, username: str):
    """
    Intenta distintas convenciones de columnas para que no truene si tu tabla
    'usuarios' tiene nombres diferentes (usuario/username, password_sha256/password_hash/password, etc).
    Devuelve un dict con: id, username, role, pass_hash  o None si no existe.
    """
    candidates = [
        # id, usuario, role, password_sha256
        "SELECT id, usuario AS username, role, password_sha256 AS pass_hash FROM usuarios WHERE usuario=:u LIMIT 1",
        # id, username, role, password_hash
        "SELECT id, username AS username, role, password_hash AS pass_hash FROM usuarios WHERE username=:u LIMIT 1",
        # id, username, role, password
        "SELECT id, username AS username, role, password AS pass_hash FROM usuarios WHERE username=:u LIMIT 1",
        # id, usuario, rol, password_sha256
        "SELECT id, usuario AS username, rol AS role, password_sha256 AS pass_hash FROM usuarios WHERE usuario=:u LIMIT 1",
    ]
    for sql in candidates:
        try:
            row = db.execute(text(sql), {"u": username}).mappings().first()
            if row:
                return dict(row)
        except Exception:
            # Si una variante falla por columnas inexistentes, probamos la siguiente
            continue
    return None

@router.post("/login", response_model=TokenOut)
def login(body: LoginBody, db: Session = Depends(get_db)):
    user = _fetch_user_row(db, body.username)
    if not user:
        # Fallback: credenciales de prueba para no bloquearte en producción
        if body.username == "Aldrin_RV" and body.password == "ALdrinruiz01":
            token = create_token(user_id=0, username=body.username, role="admin")
            return {"access_token": token, "token_type": "bearer"}
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario no encontrado")

    # Compara SHA-256 (igual que tu escritorio / MySQL SHA2(...,256))
    hashed = hash_plain(body.password)
    stored = (user.get("pass_hash") or "").strip()
    if hashed.lower() != stored.lower():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Contraseña inválida")

    uid = int(user.get("id") or 0)
    role = user.get("role") or "operador"
    token = create_token(user_id=uid, username=user.get("username") or body.username, role=role)
    return {"access_token": token, "token_type": "bearer"}
