
import os, time, hashlib
import jwt  # PyJWT
from fastapi import HTTPException, Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from sqlalchemy import text
from .db import get_db

SECRET_KEY = os.getenv("SECRET_KEY", "cambia-esto")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "720"))

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/login")

def sha256_hex(s: str) -> str:
    return hashlib.sha256(s.encode("utf-8")).hexdigest()

def create_access_token(sub: str, role: str):
    now = int(time.time())
    payload = {"sub": sub, "role": role, "iat": now, "exp": now + ACCESS_TOKEN_EXPIRE_MINUTES*60}
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")

def decode_token(token: str):
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Token inválido")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    data = decode_token(token)
    name = data.get("sub")
    if not name:
        raise HTTPException(status_code=401, detail="No autorizado")
    row = db.execute(text("SELECT id_usuario, nombre_usuario, rol FROM usuarios WHERE nombre_usuario=:u"),
                     {"u": name}).mappings().first()
    if not row:
        raise HTTPException(status_code=401, detail="Usuario no existe")
    return {"id": row["id_usuario"], "nombre": row["nombre_usuario"], "rol": row["rol"]}
