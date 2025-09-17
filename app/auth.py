# app/auth.py
import os
import hashlib
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, Iterable, Optional

import jwt  # PyJWT
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

JWT_SECRET = os.getenv("JWT_SECRET", "PLEASE_CHANGE_ME_SUPER_SECRET")
JWT_ALG = "HS256"
JWT_TTL_MIN = int(os.getenv("JWT_TTL_MIN", "720"))  # 12h por defecto

bearer_scheme = HTTPBearer(auto_error=False)

# ========== Hash ==========
def hash_plain(password: str) -> str:
    """Hash SHA-256 en hex (compatible con SHA2(...,256) de MySQL)."""
    if password is None:
        return ""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

# ========== JWT ==========
def create_token(user_id: int, username: str, role: str) -> str:
    """Crea un JWT HS256 con sub, username, role, iat y exp."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),          # id de usuario
        "username": username,         # display / login name
        "role": (role or "operador"), # admin | supervisor | operador
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=JWT_TTL_MIN)).timestamp()),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

def decode_token(token: str) -> Dict[str, Any]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token inválido")

# ========== Auth dependencies ==========
def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> Dict[str, Any]:
    """Devuelve dict con {id, username, role} a partir del JWT del header Authorization."""
    if creds is None or creds.scheme.lower() != "bearer":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="No autenticado")

    payload = decode_token(creds.credentials)
    # payload mínimo esperado
    for k in ("sub", "username", "role"):
        if k not in payload:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token incompleto")

    return {
        "id": int(payload["sub"]) if str(payload["sub"]).isdigit() else payload["sub"],
        "username": payload["username"],
        "role": str(payload["role"]).lower(),
    }

def require_roles(*roles: Iterable[str]):
    """Dependencia para proteger endpoints por rol."""
    allow = {str(r).lower() for r in roles}
    def _dep(user = Depends(get_current_user)):
        if user["role"] not in allow:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permisos insuficientes")
        return user
    return _dep
