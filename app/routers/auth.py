from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db
from ..auth import create_token, hash_plain

router = APIRouter()

class LoginIn(BaseModel):
    username: str
    password: str

@router.post("/auth/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    sql = text("""
        SELECT id_usuario, nombre_usuario, contrasena, rol
        FROM usuarios
        WHERE nombre_usuario = :u
        LIMIT 1
    """)
    row = db.execute(sql, {"u": data.username}).mappings().first()

    if not row:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    stored = str(row["contrasena"] or "").strip()
    sent_h = hash_plain(data.password)  # sha256 hex minúscula

    # Soportar ambas: hash o texto plano
    ok = False
    if len(stored) == 64 and all(c in "0123456789abcdefABCDEF" for c in stored):
        ok = (stored.lower() == sent_h)         # guardado como sha256
    else:
        ok = (stored == data.password)          # guardado como texto plano (temporal)

    if not ok:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    token = create_token({"uid": row["id_usuario"], "user": row["nombre_usuario"], "rol": row["rol"]})
    return {"access_token": token, "token_type": "bearer", "user": {"id": row["id_usuario"], "username": row["nombre_usuario"], "rol": row["rol"]}}
