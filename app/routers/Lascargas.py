# app/routers/cargas.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text
from datetime import datetime

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/lascargas", tags=["lascargas"])

# ====== Modelos ======
class CargaOut(BaseModel):
    id_carga: int
    folio: str
    fecha_carga: str
    hora_carga: Optional[str] = None
    id_operador: int
    nombre_operador: str
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    id_empresa: int
    nombre_empresa: str
    destino: str
    total_m3_cargados: float
    estado_pago: str
    fecha_limite_pago: Optional[str] = None
    origen_id: Optional[int] = None  # ✅ También opcional
    destino_id: Optional[int] = None  # ✅ Opcional
    origen_nombre: str
    destino_nombre: str

class CargaCreate(BaseModel):
    folio: str
    fecha_carga: str
    hora_carga: Optional[str] = None
    id_operador: int
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    id_empresa: int
    destino: str
    total_m3_cargados: float
    origen_id: int
    destino_id: int

class CargasList(BaseModel):
    items: List[CargaOut]
    total: int

class OperadorSelect(BaseModel):
    numero_operador: int
    nombre_operador: str
    placas_tractocamion: Optional[str]
    placas_gondola1: Optional[str]
    placas_gondola2: Optional[str]

class EmpresaSelect(BaseModel):
    id_empresa: int
    nombre_empresa: str

class LugarSelect(BaseModel):
    lugares_id: int
    lugares_nombre: str
    lugares_tipoLugar: str

# ====== Endpoints ======

@router.get("/", response_model=CargasList)
def listar_cargas(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener todas las cargas"""
    try:
        query = text("""
            SELECT 
                c.id_carga,
                c.folio,
                c.fecha_carga,
                c.hora_carga,
                c.id_operador,
                o.nombre_operador,
                c.placas_tractocamion,
                c.placas_gondola1,
                c.placas_gondola2,
                c.id_empresa,
                e.nombre_empresa,
                c.destino,
                c.total_m3_cargados,
                c.estado_pago,
                c.fecha_limite_pago,
                c.origen_id,
                c.destino_id,
                lo.lugares_nombre as origen_nombre,
                ld.lugares_nombre as destino_nombre
            FROM cargasdescargas c
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            LEFT JOIN empresas e ON c.id_empresa = e.id_empresa
            LEFT JOIN lugares lo ON c.origen_id = lo.lugares_id
            LEFT JOIN lugares ld ON c.destino_id = ld.lugares_id
            ORDER BY c.fecha_carga DESC, c.id_carga DESC
        """)
        
        cargas = db.execute(query).fetchall()
        
        items = []
        for carga in cargas:
            items.append({
                "id_carga": carga.id_carga,
                "folio": carga.folio,
                "fecha_carga": str(carga.fecha_carga),
                "hora_carga": str(carga.hora_carga) if carga.hora_carga else None,
                "id_operador": carga.id_operador,
                "nombre_operador": carga.nombre_operador or "N/A",
                "placas_tractocamion": carga.placas_tractocamion,
                "placas_gondola1": carga.placas_gondola1,
                "placas_gondola2": carga.placas_gondola2,
                "id_empresa": carga.id_empresa,
                "nombre_empresa": carga.nombre_empresa or "N/A",
                "destino": carga.destino,
                "total_m3_cargados": float(carga.total_m3_cargados),
                "estado_pago": carga.estado_pago or "Pendiente",
                "fecha_limite_pago": str(carga.fecha_limite_pago) if carga.fecha_limite_pago else None,
                "origen_id": carga.origen_id,
                "destino_id": carga.destino_id,
                "origen_nombre": carga.origen_nombre or "N/A",
                "destino_nombre": carga.destino_nombre or "N/A"
            })
        
        return {"items": items, "total": len(items)}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/operadores")
def listar_operadores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de operadores"""
    try:
        query = text("""
            SELECT 
                numero_operador,
                nombre_operador,
                placas_tractocamion,
                placas_gondola1,
                placas_gondola2
            FROM operadores 
            ORDER BY nombre_operador
        """)
        
        operadores = db.execute(query).fetchall()
        
        return {
            "operadores": [
                {
                    "numero_operador": op.numero_operador,
                    "nombre_operador": op.nombre_operador,
                    "placas_tractocamion": op.placas_tractocamion,
                    "placas_gondola1": op.placas_gondola1,
                    "placas_gondola2": op.placas_gondola2
                }
                for op in operadores
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/empresas")
def listar_empresas(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de empresas"""
    try:
        query = text("SELECT id_empresa, nombre_empresa FROM empresas ORDER BY nombre_empresa")
        empresas = db.execute(query).fetchall()
        
        return {
            "empresas": [
                {"id_empresa": emp.id_empresa, "nombre_empresa": emp.nombre_empresa}
                for emp in empresas
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/lugares")
def listar_lugares(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de lugares (orígenes y destinos)"""
    try:
        query = text("""
            SELECT lugares_id, lugares_nombre, lugares_tipoLugar 
            FROM lugares 
            ORDER BY lugares_tipoLugar, lugares_nombre
        """)
        lugares = db.execute(query).fetchall()
        
        return {
            "lugares": [
                {
                    "lugares_id": lug.lugares_id,
                    "lugares_nombre": lug.lugares_nombre,
                    "lugares_tipoLugar": lug.lugares_tipoLugar
                }
                for lug in lugares
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/folios")
def obtener_rango_folios(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener rango de folios existentes"""
    try:
        query = text("""
            SELECT MIN(CAST(folio AS UNSIGNED)) as min_folio, 
                   MAX(CAST(folio AS UNSIGNED)) as max_folio 
            FROM cargasdescargas 
            WHERE folio REGEXP '^[0-9]+$'
        """)
        result = db.execute(query).fetchone()
        
        # Obtener el siguiente folio disponible
        query_next = text("""
            SELECT MAX(CAST(folio AS UNSIGNED)) + 1 as next_folio
            FROM cargasdescargas 
            WHERE folio REGEXP '^[0-9]+$'
        """)
        next_folio = db.execute(query_next).fetchone()
        
        return {
            "min_folio": result.min_folio or 1,
            "max_folio": result.max_folio or 1,
            "next_folio": next_folio.next_folio or 1
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.post("/")
def crear_carga(
    carga: CargaCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Crear nueva carga"""
    try:
        # Verificar si el folio ya existe
        query_check = text("SELECT id_carga FROM cargasdescargas WHERE folio = :folio")
        existing = db.execute(query_check, {"folio": carga.folio}).fetchone()
        
        if existing:
            raise HTTPException(status_code=400, detail="El folio ya existe")
        
        # Insertar nueva carga
        query_insert = text("""
            INSERT INTO cargasdescargas (
                folio, fecha_carga, hora_carga, id_operador, placas_tractocamion,
                placas_gondola1, placas_gondola2, id_empresa, destino, 
                total_m3_cargados, origen_id, destino_id, estado_pago
            ) VALUES (
                :folio, :fecha_carga, :hora_carga, :id_operador, :placas_tractocamion,
                :placas_gondola1, :placas_gondola2, :id_empresa, :destino,
                :total_m3_cargados, :origen_id, :destino_id, 'Pendiente'
            )
        """)
        
        db.execute(query_insert, {
            "folio": carga.folio,
            "fecha_carga": carga.fecha_carga,
            "hora_carga": carga.hora_carga,
            "id_operador": carga.id_operador,
            "placas_tractocamion": carga.placas_tractocamion,
            "placas_gondola1": carga.placas_gondola1,
            "placas_gondola2": carga.placas_gondola2,
            "id_empresa": carga.id_empresa,
            "destino": carga.destino,
            "total_m3_cargados": carga.total_m3_cargados,
            "origen_id": carga.origen_id,
            "destino_id": carga.destino_id
        })
        
        db.commit()
        
        return {"ok": True, "message": "Carga creada exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.delete("/{carga_id}")
def eliminar_carga(
    carga_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Eliminar una carga"""
    try:
        # Verificar si existe
        query_check = text("SELECT id_carga FROM cargasdescargas WHERE id_carga = :carga_id")
        existing = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        # Verificar si tiene descargas asociadas
        query_descargas = text("SELECT id_descarga FROM descargas WHERE id_carga = :carga_id")
        descargas = db.execute(query_descargas, {"carga_id": carga_id}).fetchall()
        
        if descargas:
            raise HTTPException(
                status_code=400, 
                detail="No se puede eliminar la carga porque tiene descargas asociadas"
            )
        
        # Eliminar carga
        query_delete = text("DELETE FROM cargasdescargas WHERE id_carga = :carga_id")
        result = db.execute(query_delete, {"carga_id": carga_id})
        db.commit()
        
        return {"ok": True, "message": "Carga eliminada exitosamente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
