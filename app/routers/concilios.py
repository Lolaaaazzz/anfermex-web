# app/routers/concilios.py
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text
from datetime import date, datetime
import os
import shutil
import uuid
from pathlib import Path

from ..db import get_db
from ..auth import get_current_user, require_permiso, require_roles

router = APIRouter(prefix="/api/concilios", tags=["concilios"])

# ====== Directorio para almacenar archivos ======
UPLOAD_DIR = Path("app/static/uploads/concilios")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# ====== Modelos ======
class ConcilioOut(BaseModel):
    id_concilio: int
    contrato_id: int
    contrato_nombre: Optional[str] = None
    numero_concilio: int
    fecha_concilio: str
    nombre_archivo: str
    ruta_archivo: str
    tipo_archivo: str
    tipo_contrato: str
    observaciones: Optional[str] = None
    created_at: str
    updated_at: str

class ConcilioCreate(BaseModel):
    contrato_id: int
    numero_concilio: int
    fecha_concilio: Optional[str] = None
    tipo_contrato: str
    observaciones: Optional[str] = None

class ConcilioUpdate(BaseModel):
    tipo_contrato: Optional[str] = None
    observaciones: Optional[str] = None

class ConciliosList(BaseModel):
    items: List[ConcilioOut]
    total: int

# ====== Endpoints ======

@router.get("/", response_model=ConciliosList)
def listar_concilios(
    contrato_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("ver_concilios"))
):
    """Obtener todos los concilios con filtro opcional por contrato"""
    try:
        query = """
            SELECT 
                c.id_concilio,
                c.contrato_id,
                co.nombre as contrato_nombre,
                c.numero_concilio,
                c.fecha_concilio,
                c.nombre_archivo,
                c.ruta_archivo,
                c.tipo_archivo,
                c.tipo_contrato,
                c.observaciones,
                c.created_at,
                c.updated_at
            FROM concilios c
            LEFT JOIN contratos co ON c.contrato_id = co.contrato_id
            WHERE 1=1
        """
        params = {}
        
        if contrato_id:
            query += " AND c.contrato_id = :contrato_id"
            params["contrato_id"] = contrato_id
        
        query += " ORDER BY c.fecha_concilio DESC, c.numero_concilio DESC"
        
        concilios = db.execute(text(query), params).fetchall()
        
        items = []
        for concilio in concilios:
            items.append({
                "id_concilio": concilio.id_concilio,
                "contrato_id": concilio.contrato_id,
                "contrato_nombre": concilio.contrato_nombre or "",
                "numero_concilio": concilio.numero_concilio,
                "fecha_concilio": str(concilio.fecha_concilio) if concilio.fecha_concilio else "",
                "nombre_archivo": concilio.nombre_archivo or "",
                "ruta_archivo": concilio.ruta_archivo or "",
                "tipo_archivo": concilio.tipo_archivo or "",
                "tipo_contrato": concilio.tipo_contrato or "",
                "observaciones": concilio.observaciones or "",
                "created_at": str(concilio.created_at) if concilio.created_at else "",
                "updated_at": str(concilio.updated_at) if concilio.updated_at else ""
            })
        
        return {"items": items, "total": len(items)}
        
    except Exception as e:
        print(f"Error en listar_concilios: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/contratos")
def listar_contratos_para_concilios(
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("ver_concilios"))
):
    """Obtener lista de contratos para asociar a concilios"""
    try:
        query = text("""
            SELECT contrato_id, nombre, activo 
            FROM contratos 
            WHERE activo = 1 
            ORDER BY nombre
        """)
        contratos = db.execute(query).fetchall()
        
        return {
            "contratos": [
                {
                    "contrato_id": c.contrato_id,
                    "nombre": c.nombre,
                    "activo": bool(c.activo)
                }
                for c in contratos
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.post("/", status_code=status.HTTP_201_CREATED)
def crear_concilio_sin_archivo(
    data: ConcilioCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("crear_concilios"))
):
    """Crear un concilio sin archivo (para después subir el archivo)"""
    try:
        # Verificar que el contrato existe
        query_contrato = text("SELECT contrato_id FROM contratos WHERE contrato_id = :contrato_id")
        contrato = db.execute(query_contrato, {"contrato_id": data.contrato_id}).fetchone()
        if not contrato:
            raise HTTPException(status_code=404, detail="Contrato no encontrado")
        
        # Verificar que el número de concilio no esté duplicado
        query_check = text("""
            SELECT id_concilio FROM concilios 
            WHERE contrato_id = :contrato_id AND numero_concilio = :numero_concilio
        """)
        existente = db.execute(query_check, {
            "contrato_id": data.contrato_id,
            "numero_concilio": data.numero_concilio
        }).fetchone()
        
        if existente:
            raise HTTPException(
                status_code=400, 
                detail=f"Ya existe un concilio con el número {data.numero_concilio} para este contrato"
            )
        
        # Crear el concilio
        query_insert = text("""
            INSERT INTO concilios (
                contrato_id, numero_concilio, fecha_concilio, tipo_contrato, observaciones
            ) VALUES (
                :contrato_id, :numero_concilio, :fecha_concilio, :tipo_contrato, :observaciones
            )
        """)
        
        db.execute(query_insert, {
            "contrato_id": data.contrato_id,
            "numero_concilio": data.numero_concilio,
            "fecha_concilio": data.fecha_concilio or date.today().isoformat(),
            "tipo_contrato": data.tipo_contrato,
            "observaciones": data.observaciones
        })
        db.commit()
        
        # Obtener el ID del concilio creado
        query_last = text("SELECT LAST_INSERT_ID()")
        concilio_id = db.execute(query_last).fetchone()[0]
        
        return {
            "ok": True,
            "message": "Concilio creado exitosamente",
            "id_concilio": concilio_id
        }
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.post("/{concilio_id}/archivo")
def subir_archivo_concilio(
    concilio_id: int,
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("crear_concilios"))
):
    """Subir un archivo (PDF o Excel) para un concilio existente"""
    try:
        # Verificar que el concilio existe
        query_check = text("SELECT id_concilio FROM concilios WHERE id_concilio = :id")
        concilio = db.execute(query_check, {"id": concilio_id}).fetchone()
        if not concilio:
            raise HTTPException(status_code=404, detail="Concilio no encontrado")
        
        # Validar tipo de archivo
        extension = archivo.filename.split('.')[-1].lower()
        if extension not in ['pdf', 'xls', 'xlsx']:
            raise HTTPException(
                status_code=400,
                detail="Solo se permiten archivos PDF o Excel (.pdf, .xls, .xlsx)"
            )
        
        # Generar nombre único para el archivo
        nombre_original = archivo.filename
        nombre_unico = f"concilio_{concilio_id}_{uuid.uuid4().hex[:8]}.{extension}"
        ruta_archivo = UPLOAD_DIR / nombre_unico
        
        # Guardar el archivo
        content = await archivo.read()
        with open(ruta_archivo, "wb") as f:
            f.write(content)
        
        # Determinar tipo_archivo
        tipo_archivo = "pdf" if extension == "pdf" else "excel"
        
        # Actualizar el concilio con la información del archivo
        query_update = text("""
            UPDATE concilios 
            SET nombre_archivo = :nombre_archivo,
                ruta_archivo = :ruta_archivo,
                tipo_archivo = :tipo_archivo
            WHERE id_concilio = :id
        """)
        db.execute(query_update, {
            "nombre_archivo": nombre_original,
            "ruta_archivo": str(ruta_archivo),
            "tipo_archivo": tipo_archivo,
            "id": concilio_id
        })
        db.commit()
        
        return {
            "ok": True,
            "message": "Archivo subido exitosamente",
            "nombre_archivo": nombre_original,
            "ruta_archivo": str(ruta_archivo)
        }
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/{concilio_id}/descargar")
def descargar_archivo_concilio(
    concilio_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("ver_concilios"))
):
    """Descargar el archivo asociado a un concilio"""
    try:
        # Obtener la ruta del archivo
        query = text("""
            SELECT nombre_archivo, ruta_archivo 
            FROM concilios 
            WHERE id_concilio = :id
        """)
        concilio = db.execute(query, {"id": concilio_id}).fetchone()
        
        if not concilio:
            raise HTTPException(status_code=404, detail="Concilio no encontrado")
        
        if not concilio.ruta_archivo or not Path(concilio.ruta_archivo).exists():
            raise HTTPException(status_code=404, detail="El archivo no existe")
        
        return FileResponse(
            path=concilio.ruta_archivo,
            filename=concilio.nombre_archivo,
            media_type="application/octet-stream"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/{concilio_id}/leer")
def leer_archivo_concilio(
    concilio_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("ver_concilios"))
):
    """Leer (previsualizar) el archivo asociado a un concilio"""
    try:
        query = text("""
            SELECT nombre_archivo, ruta_archivo, tipo_archivo 
            FROM concilios 
            WHERE id_concilio = :id
        """)
        concilio = db.execute(query, {"id": concilio_id}).fetchone()
        
        if not concilio:
            raise HTTPException(status_code=404, detail="Concilio no encontrado")
        
        if not concilio.ruta_archivo or not Path(concilio.ruta_archivo).exists():
            raise HTTPException(status_code=404, detail="El archivo no existe")
        
        # Si es PDF, lo mostramos inline, si es Excel, forzamos descarga
        if concilio.tipo_archivo == "pdf":
            return FileResponse(
                path=concilio.ruta_archivo,
                filename=concilio.nombre_archivo,
                media_type="application/pdf",
                headers={"Content-Disposition": "inline"}
            )
        else:
            # Para Excel, forzamos descarga
            return FileResponse(
                path=concilio.ruta_archivo,
                filename=concilio.nombre_archivo,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.put("/{concilio_id}")
def actualizar_concilio(
    concilio_id: int,
    data: ConcilioUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("editar_concilios"))
):
    """Actualizar información de un concilio"""
    try:
        query_check = text("SELECT id_concilio FROM concilios WHERE id_concilio = :id")
        concilio = db.execute(query_check, {"id": concilio_id}).fetchone()
        if not concilio:
            raise HTTPException(status_code=404, detail="Concilio no encontrado")
        
        update_fields = []
        params = {"id": concilio_id}
        
        if data.tipo_contrato is not None:
            update_fields.append("tipo_contrato = :tipo_contrato")
            params["tipo_contrato"] = data.tipo_contrato
        
        if data.observaciones is not None:
            update_fields.append("observaciones = :observaciones")
            params["observaciones"] = data.observaciones
        
        if update_fields:
            query_update = text(f"""
                UPDATE concilios 
                SET {', '.join(update_fields)}
                WHERE id_concilio = :id
            """)
            db.execute(query_update, params)
            db.commit()
        
        return {"ok": True, "message": "Concilio actualizado exitosamente"}
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.delete("/{concilio_id}")
def eliminar_concilio(
    concilio_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("eliminar_concilios"))
):
    """Eliminar un concilio y su archivo asociado"""
    try:
        # Obtener información del concilio
        query = text("""
            SELECT id_concilio, ruta_archivo 
            FROM concilios 
            WHERE id_concilio = :id
        """)
        concilio = db.execute(query, {"id": concilio_id}).fetchone()
        
        if not concilio:
            raise HTTPException(status_code=404, detail="Concilio no encontrado")
        
        # Eliminar el archivo físico si existe
        if concilio.ruta_archivo and Path(concilio.ruta_archivo).exists():
            try:
                Path(concilio.ruta_archivo).unlink()
            except Exception as e:
                print(f"Error eliminando archivo: {str(e)}")
        
        # Eliminar el registro de la base de datos
        query_delete = text("DELETE FROM concilios WHERE id_concilio = :id")
        db.execute(query_delete, {"id": concilio_id})
        db.commit()
        
        return {"ok": True, "message": "Concilio eliminado exitosamente"}
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/contratos/disponibles")
def obtener_contratos_para_conciliar(
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("ver_concilios"))
):
    """Obtener contratos activos para asociar a concilios"""
    try:
        query = text("""
            SELECT 
                c.contrato_id,
                c.nombre,
                c.activo,
                COUNT(con.id_concilio) as concilios_asociados
            FROM contratos c
            LEFT JOIN concilios con ON c.contrato_id = con.contrato_id
            WHERE c.activo = 1
            GROUP BY c.contrato_id, c.nombre, c.activo
            ORDER BY c.nombre
        """)
        contratos = db.execute(query).fetchall()
        
        return {
            "contratos": [
                {
                    "contrato_id": c.contrato_id,
                    "nombre": c.nombre,
                    "activo": bool(c.activo),
                    "concilios_asociados": c.concilios_asociados or 0
                }
                for c in contratos
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
