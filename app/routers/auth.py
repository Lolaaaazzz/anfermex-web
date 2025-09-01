# app/auth.py
import os
import hashlib
from datetime import datetime, timedelta, timezone

import jwt  # <- requiere PyJWT en requirements.txt

JWT_SECRET = os.getenv("JWT_SECRET", "PLEASE_CHANGE_ME_SUPER_SECRET")
JWT_ALG = "HS256"
JWT_TTL_MIN = int(os.getenv("JWT_TTL_MIN", "720"))  # 12 horas por defecto


def hash_plain(password: str) -> str:
    """
    Devuelve SHA-256 en hex para comparar con usuarios.contrasena (que está guardada con SHA2).
    """
    if password is None:
        return ""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def create_token(user_id: int, username: str, role: str) -> str:
    """
    Crea un JWT simple (HS256) con sub, username, role, iat y exp.
    """
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "username": username,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=JWT_TTL_MIN)).timestamp()),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)
