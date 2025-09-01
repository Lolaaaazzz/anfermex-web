import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from .db import get_db
from fastapi import Depends
from sqlalchemy.orm import Session

from .routers import auth, cargas, descargas, operadores, empresas

app = FastAPI(title="ANFERMEX Web")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/api")
app.include_router(cargas.router, prefix="/api")
app.include_router(descargas.router, prefix="/api")
app.include_router(operadores.router, prefix="/api")
app.include_router(empresas.router, prefix="/api")

@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"ok": True}

# Static
static_dir = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(static_dir, exist_ok=True)

# Serve /assets and html at root
app.mount("/assets", StaticFiles(directory=os.path.join(static_dir, "assets")), name="assets")
app.mount("/", StaticFiles(directory=static_dir, html=True), name="root")
