# app/auth.py
import os
import hashlib
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, Iterable, Optional, List

import jwt  # PyJWT
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

JWT_SECRET = os.getenv("JWT_SECRET", "PLEASE_CHANGE_ME_SUPER_SECRET")
JWT_ALG = "HS256"
JWT_TTL_MIN = int(os.getenv("JWT_TTL_MIN", "720"))  # 12h por defecto

bearer_scheme = HTTPBearer(auto_error=False)

# ========== DEFINICIÓN DE PERMISOS POR ROL ==========
PERMISOS = {
    "admin": {
        # Cargas
        "ver_cargas": True,
        "crear_cargas": True,
        "editar_cargas": True,
        "eliminar_cargas": True,
        # Descargas
        "ver_descargas": True,
        "crear_descargas": True,
        "editar_descargas": True,
        "eliminar_descargas": True,
        # Contratos
        "ver_contratos": True,
        "crear_contratos": True,
        "editar_contratos": True,
        "eliminar_contratos": True,
        # Concilios
        "ver_concilios": True,
        "crear_concilios": True,
        "editar_concilios": True,
        "eliminar_concilios": True,
        # Usuarios
        "ver_usuarios": True,
        "crear_usuarios": True,
        "editar_usuarios": True,
        "eliminar_usuarios": True,
        # Exportaciones
        "exportar_excel": True,
        "exportar_pdf": True,
        "ver_reportes": True,
        # Dashboard
        "ver_dashboard": True,
        "ver_metricas": True,
        # Configuración
        "ver_configuracion": True,
        "editar_configuracion": True,
    },
    "supervisor": {
        # Cargas
        "ver_cargas": True,
        "crear_cargas": True,
        "editar_cargas": True,
        "eliminar_cargas": False,
        # Descargas
        "ver_descargas": True,
        "crear_descargas": True,
        "editar_descargas": True,
        "eliminar_descargas": False,
        # Contratos
        "ver_contratos": True,
        "crear_contratos": False,
        "editar_contratos": False,
        "eliminar_contratos": False,
        # Concilios
        "ver_concilios": True,
        "crear_concilios": True,
        "editar_concilios": True,
        "eliminar_concilios": False,
        # Usuarios
        "ver_usuarios": True,
        "crear_usuarios": False,
        "editar_usuarios": False,
        "eliminar_usuarios": False,
        # Exportaciones
        "exportar_excel": True,
        "exportar_pdf": True,
        "ver_reportes": True,
        # Dashboard
        "ver_dashboard": True,
        "ver_metricas": True,
        # Configuración
        "ver_configuracion": True,
        "editar_configuracion": False,
    },
    "operador": {
        "ver_cargas": True,
        "crear_cargas": True,
        "editar_cargas": True,
        "eliminar_cargas": False,
        "ver_descargas": True,
        "crear_descargas": True,
        "editar_descargas": True,
        "eliminar_descargas": False,
        "ver_contratos": True,
        "crear_contratos": False,
        "editar_contratos": False,
        "eliminar_contratos": False,
        "ver_concilios": False,
        "crear_concilios": False,
        "editar_concilios": False,
        "eliminar_concilios": False,
        "ver_usuarios": False,
        "crear_usuarios": False,
        "editar_usuarios": False,
        "eliminar_usuarios": False,
        "exportar_excel": False,
        "exportar_pdf": False,
        "ver_reportes": False,
        "ver_dashboard": True,
        "ver_metricas": False,
        "ver_configuracion": False,
        "editar_configuracion": False,
    },
    "consulta": {
        "ver_cargas": True,
        "crear_cargas": False,
        "editar_cargas": False,
        "eliminar_cargas": False,
        "ver_descargas": True,
        "crear_descargas": False,
        "editar_descargas": False,
        "eliminar_descargas": False,
        "ver_contratos": True,
        "crear_contratos": False,
        "editar_contratos": False,
        "eliminar_contratos": False,
        "ver_concilios": True,
        "crear_concilios": False,
        "editar_concilios": False,
        "eliminar_concilios": False,
        "ver_usuarios": False,
        "crear_usuarios": False,
        "editar_usuarios": False,
        "eliminar_usuarios": False,
        "exportar_excel": False,
        "exportar_pdf": False,
        "ver_reportes": False,
        "ver_dashboard": True,
        "ver_metricas": False,
        "ver_configuracion": False,
        "editar_configuracion": False,
    }
}

# ========== Hash ==========
def hash_plain(password: str) -> str:
    """Hash SHA-256 en hex (compatible con SHA2(...,256) de MySQL)."""
    if password is None:
        return ""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifica si la contraseña coincide con el hash"""
    return hash_plain(plain_password).lower() == hashed_password.lower()

# ========== JWT ==========
def create_token(user_id: int, username: str, role: str) -> str:
    """Crea un JWT HS256 con sub, username, role, iat y exp."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),          # id de usuario
        "username": username,         # display / login name
        "role": (role or "operador"), # admin | supervisor | operador | consulta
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
    """Devuelve dict con {id, username, role} a partir del JWT."""
    if creds is None or creds.scheme.lower() != "bearer":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="No autenticado")

    payload = decode_token(creds.credentials)
    for k in ("sub", "username", "role"):
        if k not in payload:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token incompleto")

    return {
        "id": int(payload["sub"]) if str(payload["sub"]).isdigit() else payload["sub"],
        "username": payload["username"],
        "role": str(payload["role"]).lower(),
    }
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
def require_roles(*roles: Iterable[str]):
    """Dependencia para proteger endpoints por rol."""
    allow = {str(r).lower() for r in roles}
    def _dep(user = Depends(get_current_user)):
        if user["role"] not in allow:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permisos insuficientes")
        return user
    return _dep

def require_permiso(permiso: str):
    """
    Dependencia para proteger endpoints por permiso específico.
    Uso: user: dict = Depends(require_permiso("ver_cargas"))
    """
    def _dep(user = Depends(get_current_user)):
        role = user.get("role")
        if not role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No se pudo determinar el rol del usuario"
            )
        
        permisos_usuario = PERMISOS.get(role, {})
        if not permisos_usuario.get(permiso, False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permiso '{permiso}' no disponible para el rol '{role}'"
            )
        
        return user
    return _dep

def get_permisos_usuario(role: str) -> Dict[str, bool]:
    """Obtener todos los permisos de un rol"""
    return PERMISOS.get(role, {})

def tiene_permiso(role: str, permiso: str) -> bool:
    """Verifica si un rol tiene un permiso específico"""
    return PERMISOS.get(role, {}).get(permiso, False)
