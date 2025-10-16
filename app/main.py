# app/main.py
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.responses import RedirectResponse
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from fastapi.middleware.httpsredirect import HTTPSRedirectMiddleware
from starlette.middleware.proxy_headers import ProxyHeadersMiddleware

app.add_middleware(ProxyHeadersMiddleware, trusted_hosts="*")
# Routers
from app.routers import auth, cargas, descargas, operadores, empresas, reportes, pagos
from app.routers.Lascargas import router as lascargas_router
from app.routers.Lasdescargas import router as lasdescargas_router

APP_TITLE = "ANFERMEX Web"
APP_VERSION = os.getenv("APP_VERSION", "1.0.0")

app = FastAPI(
    title=APP_TITLE,
    version=APP_VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------- CORS ----------
# Puedes fijar CORS_ORIGINS="https://tu-dominio.com,https://otro.com"
cors_origins = os.getenv("CORS_ORIGINS", "*")
allow_origins = [o.strip() for o in cors_origins.split(",")] if cors_origins else ["*"]
allow_credentials = os.getenv("CORS_ALLOW_CREDENTIALS", "true").lower() == "true"

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- Static ----------
# Sirve /app/static/* (CSS/JS/HTML). Con html=True intenta servir index.html en carpetas.
static_dir = os.path.join("app", "static")
app.mount("/app/static", StaticFiles(directory=static_dir, html=True), name="static")

# ---------- Redirects básicos ----------
@app.get("/")
def root():
    # Home -> login (index.html)
    return RedirectResponse(url="/app/static/index.html", status_code=307)

@app.get("/panel")
def panel():
    # Acceso directo al dashboard si navegas manualmente
    return RedirectResponse(url="/app/static/dashboard.html", status_code=307)

# ---------- Routers REST ----------
app.include_router(auth.router)        # /api/auth/...
app.include_router(cargas.router)      # /api/cargas/...
app.include_router(descargas.router)   # /api/descargas/...
app.include_router(operadores.router)  # /api/operadores/...
app.include_router(empresas.router)    # /api/empresas/...
app.include_router(reportes.router)    # /api/reportes/...
app.include_router(pagos.router)
app.include_router(lasdescargas_router)
app.include_router(lascargas_router)
@app.get("/healthz")
def healthz():
    return {"ok": True}

@app.get("/version")
def version():
    return {"version": APP_VERSION, "name": APP_TITLE}
