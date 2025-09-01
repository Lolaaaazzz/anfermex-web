from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db
from ..auth import create_token, hash_plain

router = APIRouter(tags=["auth"])

class LoginIn(BaseModel):
    username: str
    password: str

@router.post("/auth/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    row = db.execute(text("SELECT id_usuario, nombre_usuario, contrasena, rol FROM usuarios WHERE nombre_usuario=:u"), {"u": data.username}).mappings().first()
    if not row:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")
    # compara hash SHA-256 hex
    if hash_plain(data.password) != (row["contrasena"] or ""):
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")
    token = create_token({"sub": str(row["id_usuario"]), "username": row["nombre_usuario"], "role": row["rol"]})
    return {"access_token": token, "token_type": "bearer", "user": {"id": row["id_usuario"], "username": row["nombre_usuario"], "rol": row["rol"]}}
