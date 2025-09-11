# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.responses import RedirectResponse

# Routers existentes
from app.routers import auth, cargas, descargas, operadores, empresas
# NUEVO: reportes centralizado
from app.routers import reportes

app = FastAPI(title="ANFERMEX Web")

# CORS (ajusta orígenes si quieres restringir)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static (sirve /app/static/*)
app.mount("/app/static", StaticFiles(directory="app/static"), name="static")

# Home -> login
@app.get("/")
def root():
    return RedirectResponse(url="/app/static/index.html")

# Dashboard directo (por si navegas manualmente)
@app.get("/panel")
def panel():
    return RedirectResponse(url="/app/static/dashboard.html")

# Routers REST
app.include_router(auth.router)        # /api/auth/...
app.include_router(cargas.router)      # /api/cargas/...
app.include_router(descargas.router, prefix="/api")  # /api/descargas/...
app.include_router(operadores.router)  # /api/operadores/...
app.include_router(empresas.router)    # /api/empresas/...

# Router de reportes (PDF + plantillas)
app.include_router(reportes.router)    # /api/reportes/...

# Health básico
@app.get("/healthz")
def healthz():
    return {"ok": True}
