# app/deps.py
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
from .auth import JWT_SECRET, JWT_ALG

# Autenticación con esquema Bearer
security = HTTPBearer(auto_error=False)

def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(security)
) -> dict:
    """
    Valida el token JWT y devuelve un dict con:
    { sub: user_id, username: str, role: str }
    """
    if not creds:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token requerido"
        )
    token = creds.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expirado"
        )
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido"
        )

    return {
        "sub": payload.get("sub"),
        "username": payload.get("username"),
        "role": (payload.get("role") or "operador").lower(),
    }

def role_required(*allowed_roles: str):
    """
    Dependencia para restringir acceso según rol.
    Uso:
        @router.post("/...", dependencies=[Depends(role_required("admin"))])
    """
    allowed = {r.lower() for r in allowed_roles}

    def _dep(user=Depends(get_current_user)):
        if user["role"] not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Permisos insuficientes"
            )
        return user

    return _dep
