
import os, hashlib, datetime as dt
from typing import Optional
from jose import jwt

SECRET_KEY = os.getenv("SECRET_KEY", "anfermex-secret-key")
ALGO = "HS256"
EXPIRE_MIN = int(os.getenv("TOKEN_EXPIRE_MIN", "720"))  # 12h

def hash_plain(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

def create_token(sub: str, extra: Optional[dict]=None) -> str:
    payload = {"sub": sub, "iat": int(dt.datetime.utcnow().timestamp()),
               "exp": int((dt.datetime.utcnow() + dt.timedelta(minutes=EXPIRE_MIN)).timestamp())}
    if extra:
        payload.update(extra)
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGO)

def verify_token(token: str) -> dict:
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGO])
