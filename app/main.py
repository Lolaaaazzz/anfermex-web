
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .routers import auth, cargas, descargas, catalogos, reportes

app = FastAPI(title="ANFERMEX Web")

origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api", tags=["auth"])
app.include_router(cargas.router, prefix="/api", tags=["cargas"])
app.include_router(descargas.router, prefix="/api", tags=["descargas"])
app.include_router(catalogos.router, prefix="/api", tags=["catálogos"])
app.include_router(reportes.router, prefix="/api", tags=["reportes"])

static_dir = os.path.join(os.path.dirname(__file__), "static")
app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")
