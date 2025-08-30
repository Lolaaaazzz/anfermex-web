import os
from fastapi import FastAPI, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session
from .db import get_db
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="ANFERMEX Web")

# Serve frontend (static) from ./static
static_dir = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(static_dir, exist_ok=True)
app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")

# CORS (si quisieras consumir desde otro dominio)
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

@app.get(f"{API_PREFIX}/cargas")
def list_cargas(date_from: str = Query(None), date_to: str = Query(None), db: Session = Depends(get_db)):
    sql = """
        SELECT id_carga AS id, folio, fecha_carga AS fecha, hora_carga AS hora,
               operador, tel_operador, placas_tracto, gondola1, gondola2, destino,
               m3_cargados
        FROM cargas
        WHERE 1=1 {df} {dt}
        ORDER BY fecha_carga, hora_carga, folio
    """
    df = "AND fecha_carga >= :df" if date_from else ""
    dt = "AND fecha_carga <= :dt" if date_to else ""
    rows = db.execute(text(sql.format(df=df, dt=dt)), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": rows}

@app.get(f"{API_PREFIX}/descargas")
def list_descargas(date_from: str = Query(None), date_to: str = Query(None), db: Session = Depends(get_db)):
    sql = """
        SELECT id_descarga AS id, folio, fecha_descarga AS fecha,
               destino, operador, placa_g1, placa_g2,
               m3_carga_mina AS m3_mina, m3_desc_g1, m3_desc_g2,
               (COALESCE(m3_desc_g1,0)+COALESCE(m3_desc_g2,0)) AS total_m3,
               ((COALESCE(m3_desc_g1,0)+COALESCE(m3_desc_g2,0)) - COALESCE(m3_carga_mina,0)) AS dif,
               ticket_g1, ticket_g2
        FROM descargas
        WHERE 1=1 {df} {dt}
        ORDER BY fecha_descarga, folio
    """
    df = "AND fecha_descarga >= :df" if date_from else ""
    dt = "AND fecha_descarga <= :dt" if date_to else ""
    rows = db.execute(text(sql.format(df=df, dt=dt)), {"df": date_from, "dt": date_to}).mappings().all()
    return {"items": rows}

@app.get(f"{API_PREFIX}/operadores")
def list_operadores(db: Session = Depends(get_db)):
    sql = """
        SELECT o.id_operador AS id, o.nombre_operador AS nombre, o.numero_telefono AS telefono,
               e.nombre_empresa AS empresa
        FROM operadores o
        LEFT JOIN empresas e ON e.id_empresa = o.id_empresa
        ORDER BY o.nombre_operador
    """
    rows = db.execute(text(sql)).mappings().all()
    return {"items": rows}

@app.get(f"{API_PREFIX}/empresas")
def list_empresas(db: Session = Depends(get_db)):
    rows = db.execute(text("SELECT id_empresa AS id, nombre_empresa AS nombre FROM empresas ORDER BY nombre_empresa")).mappings().all()
    return {"items": rows}
