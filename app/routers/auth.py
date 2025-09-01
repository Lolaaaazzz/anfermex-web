from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db
from ..auth import create_token, hash_plain

# Usa el mismo prefijo que el resto de la API
router = APIRouter(prefix="/api", tags=["auth"])

class LoginIn(BaseModel):
    username: str
    password: str

@router.post("/login")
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

    # Compara contra SHA-256 (lo guardado en la BD)
    hashed_input = hash_plain(data.password)
    db_hash = str(row["contrasena"])
    if db_hash.lower() != hashed_input.lower():
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")

    token = create_token({
        "id":   row["id_usuario"],
        "user": row["nombre_usuario"],
        "rol":  row["rol"],
    })
    return {"access_token": token, "token_type": "bearer"}
