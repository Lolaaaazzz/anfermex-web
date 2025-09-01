import os
import hashlib
import jwt
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from .db import get_db  # assumes app/db.py defines get_db()

SECRET = os.getenv("AUTH_SECRET", "change-me")
ALGO = "HS256"
TOKEN_HOURS = int(os.getenv("JWT_EXPIRES_HOURS", "12"))

router = APIRouter(prefix="/api/auth", tags=["auth"])

class LoginBody(BaseModel):
    user: str
    password: str

@router.post("/login")
def login(body: LoginBody, db: Session = Depends(get_db)):
    # Passwords are stored as SHA256 hex in DB (based on your Python app)
    user = body.user.strip()
    pwd_sha = hashlib.sha256(body.password.encode("utf-8")).hexdigest()

    row = db.execute(
        text("""
            SELECT id_usuario, nombre_usuario, rol
            FROM usuarios
            WHERE nombre_usuario=:u AND contrasena=:p
            LIMIT 1
        """),
        {"u": user, "p": pwd_sha},
    ).mappings().first()

    if not row:
        raise HTTPException(status_code=401, detail="Usuario/contraseña inválidos")

    exp = datetime.utcnow() + timedelta(hours=TOKEN_HOURS)
    payload = {"sub": str(row["id_usuario"]), "usr": row["nombre_usuario"], "rol": row["rol"], "exp": exp}
    token = jwt.encode(payload, SECRET, algorithm=ALGO)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": row["id_usuario"], "nombre": row["nombre_usuario"], "rol": row["rol"]},
        "expires_in_hours": TOKEN_HOURS,
    }
