
import os
from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session

from .db import get_db
from .routers import auth, catalogos, cargas, descargas, reportes

app = FastAPI(title="ANFERMEX Web")

# CORS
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

# Routers
app.include_router(auth.router, prefix=API_PREFIX, tags=["auth"])
app.include_router(catalogos.router, prefix=API_PREFIX, tags=["catalogos"])
app.include_router(cargas.router, prefix=API_PREFIX, tags=["cargas"])
app.include_router(descargas.router, prefix=API_PREFIX, tags=["descargas"])
app.include_router(reportes.router, prefix=API_PREFIX, tags=["reportes"])

# Estáticos (UI)
static_dir = os.path.join(os.path.dirname(__file__), "static")
app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")

@app.exception_handler(Exception)
async def on_error(request: Request, exc: Exception):
    return JSONResponse({"detail": str(exc)}, status_code=500)
