# app/routers/pagos.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/contratos", tags=["contratos"])

# ====== Modelos ======
class ContratoOut(BaseModel):
    id: int
    nombre: str
    fecha_inicio: str
    fecha_fin: str
    created_at: str
    metros_cubicos_establecidos: str
    metros_cubicos_actuales: str
    

