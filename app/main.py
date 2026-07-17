import os
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.responses import RedirectResponse

# Routers
from app.routers import auth, pagos, lugares
from app.routers.Lascargas import router as lascargas_router
from app.routers.lasdescargas import router as lasdescargas_router
from app.routers.losOperadores import router as losOperadores_router
from app.routers.lasEmpresas import router as lasEmpresas_router
from app.routers.lugares import router as lugares_router
from app.routers.tarifas import router as tarifas_router
from app.routers.concilios import router as concilios_router
from app.routers.contratos import router as contratos_router

# 🔥 Importar funciones de auth
from app.auth import get_current_user, get_permisos_usuario

APP_TITLE = "ANFERMEX Web"
APP_VERSION = os.getenv("APP_VERSION", "1.0.0")

app = FastAPI(
    title=APP_TITLE,
    version=APP_VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------- CORS ----------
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
static_dir = os.path.join("app", "static")
app.mount("/app/static", StaticFiles(directory=static_dir, html=True), name="static")

# ---------- Redirects básicos ----------
@app.get("/")
def root():
    return RedirectResponse(url="/app/static/index.html", status_code=307)

@app.get("/panel")
def panel():
    return RedirectResponse(url="/app/static/dashboardCargas.html", status_code=307)

# ---------- 🔥 ENDPOINT DE RESPALDO PARA /me ----------
@app.get("/api/auth/me")
def get_me_fallback(user: dict = Depends(get_current_user)):
    """Endpoint de respaldo para obtener información del usuario"""
    permisos = get_permisos_usuario(user["role"])
    return {
        "id_usuario": user["id"],
        "nombre_usuario": user["username"],
        "rol": user["role"],
        "permisos": permisos
    }

# ---------- Routers REST ----------
app.include_router(auth.router)
app.include_router(pagos.router)
app.include_router(lasdescargas_router)
app.include_router(lascargas_router)
app.include_router(losOperadores_router)
app.include_router(lasEmpresas_router)
app.include_router(lugares_router)
app.include_router(tarifas_router)
app.include_router(concilios_router)
app.include_router(contratos_router)

@app.get("/healthz")
def healthz():
    return {"ok": True}

@app.get("/version")
def version():
    return {"version": APP_VERSION, "name": APP_TITLE}
