# app/main.py
import os
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session
from .db import get_db
from .routers import auth, cargas, descargas, operadores, empresas, reportes

app = FastAPI(title="ANFERMEX Web")

origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api"

@app.get(f"{API_PREFIX}/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"ok": True}

app.include_router(auth.router)
app.include_router(cargas.router)
app.include_router(descargas.router)
app.include_router(operadores.router)
app.include_router(empresas.router)
from app.routers import reportes
app.include_router(reportes.router)



static_dir = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(static_dir, exist_ok=True)
app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")
