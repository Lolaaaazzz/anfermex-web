import os
from fastapi import FastAPI, Depends, Query 
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session
from .db import get_db
from .auth import router as auth_router
# Estos routers ya existen en tu repo (no se incluyen en este patch)
from .routers.cargas import router as cargas_router
from .routers.descargas import router as descargas_router
from .routers.operadores import router as operadores_router
from .routers.empresas import router as empresas_router
from .routers.reportes import router as reportes_router
from .routers.catalogos import router as catalogos_router

app = FastAPI(title="ANFERMEX Web")

origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    # simple ping
    return {"ok": True}

# Routers API
app.include_router(auth_router)
app.include_router(cargas_router, prefix="/api")
app.include_router(descargas_router, prefix="/api")
app.include_router(operadores_router, prefix="/api")
app.include_router(empresas_router, prefix="/api")
app.include_router(reportes_router, prefix="/api")
app.include_router(catalogos_router, prefix="/api")

# Static files
static_dir = os.path.join(os.path.dirname(__file__), "static")
app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")