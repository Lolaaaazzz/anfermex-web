
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from ..db import get_db

router = APIRouter()

# --------- EMPRESAS ---------
class EmpresaIn(BaseModel):
    nombre_empresa: str = Field(..., max_length=100)
    plazo_credito_dias: Optional[int] = 10
    numero_cuenta_bancaria: Optional[str] = None
    banco: Optional[str] = None

@router.get("/empresas")
def listar_empresas(db: Session = Depends(get_db)):
    rows = db.execute(text("SELECT id_empresa, nombre_empresa, plazo_credito_dias, numero_cuenta_bancaria, banco FROM empresas ORDER BY nombre_empresa")).mappings().all()
    return {"items": rows}

@router.post("/empresas")
def crear_empresa(data: EmpresaIn, db: Session = Depends(get_db)):
    sql = text("""
        INSERT INTO empresas (nombre_empresa, plazo_credito_dias, numero_cuenta_bancaria, banco)
        VALUES (:n, :p, :c, :b)
    """)
    db.execute(sql, {"n": data.nombre_empresa, "p": data.plazo_credito_dias, "c": data.numero_cuenta_bancaria, "b": data.banco})
    db.commit()
    return {"ok": True}

# --------- OPERADORES ---------
class OperadorIn(BaseModel):
    numero_operador: int
    nombre_operador: str
    numero_telefono: Optional[str] = None
    id_empresa: int
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    capacidad_carga_m3: Optional[float] = 0.0

@router.get("/operadores")
def listar_operadores(db: Session = Depends(get_db)):
    sql = text("""
        SELECT o.numero_operador, o.nombre_operador, o.numero_telefono,
               o.id_empresa, e.nombre_empresa, o.placas_tractocamion, o.placas_gondola1, o.placas_gondola2, o.capacidad_carga_m3
        FROM operadores o
        LEFT JOIN empresas e ON e.id_empresa = o.id_empresa
        ORDER BY o.nombre_operador
    """)
    rows = db.execute(sql).mappings().all()
    return {"items": rows}

@router.post("/operadores")
def crear_operador(data: OperadorIn, db: Session = Depends(get_db)):
    sql = text("""
        INSERT INTO operadores (numero_operador, nombre_operador, numero_telefono, id_empresa,
            placas_tractocamion, placas_gondola1, placas_gondola2, capacidad_carga_m3)
        VALUES (:no, :na, :tel, :emp, :pt, :g1, :g2, :cap)
    """)
    db.execute(sql, {
        "no": data.numero_operador, "na": data.nombre_operador, "tel": data.numero_telefono,
        "emp": data.id_empresa, "pt": data.placas_tractocamion, "g1": data.placas_gondola1,
        "g2": data.placas_gondola2, "cap": data.capacidad_carga_m3
    })
    db.commit()
    return {"ok": True}
