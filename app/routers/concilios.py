# app/routers/concilios.py
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse, JSONResponse, Response
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text
from datetime import date, datetime
import uuid
from pathlib import Path

from ..db import get_db
from ..auth import require_permiso
from ..config import subir_archivo_ftp, descargar_archivo_ftp, eliminar_archivo_ftp

router = APIRouter(prefix="/api/concilios", tags=["concilios"])

# ====== Configuración de archivos ======
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXTENSIONS = {"pdf", "xls", "xlsx"}

print("📁 Sistema de concilios configurado para almacenamiento en Hostinger FTP")

# ====== Modelos ======
class ConcilioOut(BaseModel):
    id_concilio: int
    contrato_id: Optional[int] = None
    contrato_nombre: Optional[str] = None
    numero_concilio: int
    fecha_concilio: Optional[str] = None
    observaciones: Optional[str] = None
    tiene_archivo: bool = False
    nombre_archivo: Optional[str] = None
    tipo_archivo: Optional[str] = None
    url_archivo: Optional[str] = None

class ConcilioCreate(BaseModel):
    contrato_id: int
    numero_concilio: int
    fecha_concilio: Optional[str] = None
    observaciones: Optional[str] = None

class ConcilioUpdate(BaseModel):
    observaciones: Optional[str] = None

class ConciliosList(BaseModel):
    items: List[ConcilioOut]
    total: int

# ====== Función para generar URL pública ======
def generar_url_archivo(nombre_archivo: str) -> str:
    """Generar URL pública para acceder al archivo"""
    return f"/api/concilios/archivos/{nombre_archivo}"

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
                c.observaciones,
                ca.id_archivo as tiene_archivo,
                ca.nombre_archivo,
                ca.tipo_archivo,
                ca.ruta_archivo
            FROM concilios c
            LEFT JOIN contratos co ON c.contrato_id = co.contrato_id
            LEFT JOIN concilios_archivos ca ON c.id_concilio = ca.id_concilio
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
            url_archivo = None
            if concilio.tiene_archivo and concilio.ruta_archivo:
                url_archivo = generar_url_archivo(concilio.ruta_archivo)
            
            items.append({
                "id_concilio": concilio.id_concilio,
                "contrato_id": concilio.contrato_id,
                "contrato_nombre": concilio.contrato_nombre or "",
                "numero_concilio": concilio.numero_concilio,
                "fecha_concilio": str(concilio.fecha_concilio) if concilio.fecha_concilio else "",
                "observaciones": concilio.observaciones or "",
                "tiene_archivo": bool(concilio.tiene_archivo),
                "nombre_archivo": concilio.nombre_archivo or "",
                "tipo_archivo": concilio.tipo_archivo or "",
                "url_archivo": url_archivo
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
def crear_concilio(
    data: ConcilioCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("crear_concilios"))
):
    """Crear un nuevo concilio"""
    try:
        query_contrato = text("SELECT contrato_id FROM contratos WHERE contrato_id = :contrato_id")
        contrato = db.execute(query_contrato, {"contrato_id": data.contrato_id}).fetchone()
        if not contrato:
            raise HTTPException(status_code=404, detail="Contrato no encontrado")
        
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
        
        query_insert = text("""
            INSERT INTO concilios (
                contrato_id, numero_concilio, fecha_concilio, observaciones
            ) VALUES (
                :contrato_id, :numero_concilio, :fecha_concilio, :observaciones
            )
        """)
        
        db.execute(query_insert, {
            "contrato_id": data.contrato_id,
            "numero_concilio": data.numero_concilio,
            "fecha_concilio": data.fecha_concilio or date.today().isoformat(),
            "observaciones": data.observaciones
        })
        db.commit()
        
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
async def subir_archivo_concilio(
    concilio_id: int,
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("crear_concilios"))
):
    """Subir un archivo a Hostinger vía FTP para un concilio existente"""
    try:
        query_check = text("SELECT id_concilio FROM concilios WHERE id_concilio = :id")
        concilio = db.execute(query_check, {"id": concilio_id}).fetchone()
        if not concilio:
            raise HTTPException(status_code=404, detail="Concilio no encontrado")
        
        extension = archivo.filename.split('.')[-1].lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Solo se permiten archivos: {', '.join(ALLOWED_EXTENSIONS)}"
            )
        
        content = await archivo.read()
        
        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"El archivo excede el tamaño máximo de {MAX_FILE_SIZE // (1024*1024)}MB"
            )
        
        nombre_original = archivo.filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        nombre_unico = f"concilio_{concilio_id}_{timestamp}_{uuid.uuid4().hex[:8]}.{extension}"
        
        try:
            ruta_remota = subir_archivo_ftp(content, nombre_unico)
            print(f"✅ Archivo subido exitosamente a Hostinger FTP: {ruta_remota}")
        except Exception as e:
            print(f"❌ Error al subir por FTP a Hostinger: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Error al guardar el archivo en Hostinger vía FTP: {str(e)}"
            )
        
        tipo_archivo = "pdf" if extension == "pdf" else "excel"
        
        query_check_archivo = text("""
            SELECT id_archivo, ruta_archivo, nombre_archivo 
            FROM concilios_archivos 
            WHERE id_concilio = :id
        """)
        archivo_existente = db.execute(query_check_archivo, {"id": concilio_id}).fetchone()
        
        if archivo_existente:
            if archivo_existente.ruta_archivo:
                try:
                    eliminar_archivo_ftp(archivo_existente.ruta_archivo)
                except Exception as e:
                    print(f"Error eliminando archivo anterior en Hostinger: {str(e)}")
            
            query_update = text("""
                UPDATE concilios_archivos 
                SET nombre_archivo = :nombre_archivo,
                    ruta_archivo = :ruta_archivo,
                    tipo_archivo = :tipo_archivo,
                    fecha_subida = NOW()
                WHERE id_concilio = :id
            """)
            db.execute(query_update, {
                "nombre_archivo": nombre_original,
                "ruta_archivo": nombre_unico,
                "tipo_archivo": tipo_archivo,
                "id": concilio_id
            })
        else:
            query_insert = text("""
                INSERT INTO concilios_archivos (
                    id_concilio, nombre_archivo, ruta_archivo, tipo_archivo
                ) VALUES (
                    :id_concilio, :nombre_archivo, :ruta_archivo, :tipo_archivo
                )
            """)
            db.execute(query_insert, {
                "id_concilio": concilio_id,
                "nombre_archivo": nombre_original,
                "ruta_archivo": nombre_unico,
                "tipo_archivo": tipo_archivo
            })
        
        db.commit()
        
        url_archivo = generar_url_archivo(nombre_unico)
        
        return {
            "ok": True,
            "message": "Archivo subido exitosamente a Hostinger",
            "nombre_archivo": nombre_original,
            "ruta_archivo": ruta_remota,
            "url_archivo": url_archivo,
            "tamaño": len(content),
            "ubicacion": "Hostinger FTP /public_html/concilios"
        }
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al subir archivo: {str(e)}")

@router.get("/archivos/{nombre_archivo}")
def servir_archivo(
    nombre_archivo: str,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("ver_concilios"))
):
    """Servir archivo desde Hostinger FTP a través de la API"""
    try:
        contenido_bytes = descargar_archivo_ftp(nombre_archivo)
        
        extension = nombre_archivo.split('.')[-1].lower()
        media_type = "application/pdf" if extension == "pdf" else "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        
        return Response(
            content=contenido_bytes,
            media_type=media_type,
            headers={"Content-Disposition": f"inline; filename=\"{nombre_archivo}\""}
        )
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"No se pudo obtener el archivo desde Hostinger: {str(e)}")

@router.get("/{concilio_id}/descargar")
def descargar_archivo_concilio(
    concilio_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("ver_concilios"))
):
    """Forzar descarga del archivo asociado a un concilio desde Hostinger FTP"""
    try:
        query = text("""
            SELECT nombre_archivo, ruta_archivo, tipo_archivo 
            FROM concilios_archivos 
            WHERE id_concilio = :id
        """)
        archivo = db.execute(query, {"id": concilio_id}).fetchone()
        
        if not archivo or not archivo.ruta_archivo:
            raise HTTPException(status_code=404, detail="El concilio no tiene archivo asociado")
        
        contenido_bytes = descargar_archivo_ftp(archivo.ruta_archivo)
        
        return Response(
            content=contenido_bytes,
            media_type="application/octet-stream",
            headers={"Content-Disposition": f"attachment; filename=\"{archivo.nombre_archivo}\""}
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
    """Leer (previsualizar) el archivo asociado a un concilio desde Hostinger FTP"""
    try:
        query = text("""
            SELECT nombre_archivo, ruta_archivo, tipo_archivo 
            FROM concilios_archivos 
            WHERE id_concilio = :id
        """)
        archivo = db.execute(query, {"id": concilio_id}).fetchone()
        
        if not archivo or not archivo.ruta_archivo:
            raise HTTPException(status_code=404, detail="El concilio no tiene archivo asociado")
        
        contenido_bytes = descargar_archivo_ftp(archivo.ruta_archivo)
        
        if archivo.tipo_archivo == "pdf":
            return Response(
                content=contenido_bytes,
                media_type="application/pdf",
                headers={"Content-Disposition": f"inline; filename=\"{archivo.nombre_archivo}\""}
            )
        else:
            return Response(
                content=contenido_bytes,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                headers={"Content-Disposition": f"attachment; filename=\"{archivo.nombre_archivo}\""}
            )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.delete("/{concilio_id}")
def eliminar_concilio(
    concilio_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("eliminar_concilios"))
):
    """Eliminar un concilio y su archivo asociado en Hostinger FTP"""
    try:
        query_check = text("SELECT id_concilio FROM concilios WHERE id_concilio = :id")
        concilio = db.execute(query_check, {"id": concilio_id}).fetchone()
        if not concilio:
            raise HTTPException(status_code=404, detail="Concilio no encontrado")
        
        query_archivo = text("""
            SELECT ruta_archivo FROM concilios_archivos WHERE id_concilio = :id
        """)
        archivo = db.execute(query_archivo, {"id": concilio_id}).fetchone()
        
        if archivo and archivo.ruta_archivo:
            try:
                eliminar_archivo_ftp(archivo.ruta_archivo)
                print(f"✅ Archivo eliminado de Hostinger FTP: {archivo.ruta_archivo}")
            except Exception as e:
                print(f"Error eliminando archivo FTP: {str(e)}")
        
        db.execute(text("DELETE FROM concilios_archivos WHERE id_concilio = :id"), {"id": concilio_id})
        db.execute(text("DELETE FROM concilios WHERE id_concilio = :id"), {"id": concilio_id})
        db.commit()
        
        return {"ok": True, "message": "Concilio eliminado exitosamente"}
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/{concilio_id}")
def obtener_concilio(
    concilio_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("ver_concilios"))
):
    """Obtener un concilio específico con su información de archivo"""
    try:
        query = """
            SELECT 
                c.id_concilio,
                c.contrato_id,
                co.nombre as contrato_nombre,
                c.numero_concilio,
                c.fecha_concilio,
                c.observaciones,
                ca.id_archivo as tiene_archivo,
                ca.nombre_archivo,
                ca.tipo_archivo,
                ca.ruta_archivo
            FROM concilios c
            LEFT JOIN contratos co ON c.contrato_id = co.contrato_id
            LEFT JOIN concilios_archivos ca ON c.id_concilio = ca.id_concilio
            WHERE c.id_concilio = :id
        """
        concilio = db.execute(text(query), {"id": concilio_id}).fetchone()
        
        if not concilio:
            raise HTTPException(status_code=404, detail="Concilio no encontrado")
        
        url_archivo = None
        if concilio.tiene_archivo and concilio.ruta_archivo:
            url_archivo = generar_url_archivo(concilio.ruta_archivo)
        
        return {
            "id_concilio": concilio.id_concilio,
            "contrato_id": concilio.contrato_id,
            "contrato_nombre": concilio.contrato_nombre or "",
            "numero_concilio": concilio.numero_concilio,
            "fecha_concilio": str(concilio.fecha_concilio) if concilio.fecha_concilio else "",
            "observaciones": concilio.observaciones or "",
            "tiene_archivo": bool(concilio.tiene_archivo),
            "nombre_archivo": concilio.nombre_archivo or "",
            "tipo_archivo": concilio.tipo_archivo or "",
            "ruta_archivo": concilio.ruta_archivo or "",
            "url_archivo": url_archivo
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.delete("/{concilio_id}/archivo")
def eliminar_solo_archivo_concilio(
    concilio_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("eliminar_concilios"))
):
    """Eliminar únicamente el archivo asociado a un concilio en Hostinger FTP y en la BD"""
    try:
        query_archivo = text("""
            SELECT id_archivo, ruta_archivo FROM concilios_archivos WHERE id_concilio = :id
        """)
        archivo = db.execute(query_archivo, {"id": concilio_id}).fetchone()
        
        if not archivo:
            raise HTTPException(status_code=404, detail="El concilio no tiene archivo asociado")
        
        # Eliminar archivo físico de Hostinger FTP
        if archivo.ruta_archivo:
            try:
                eliminar_archivo_ftp(archivo.ruta_archivo)
                print(f"✅ Archivo eliminado de Hostinger FTP: {archivo.ruta_archivo}")
            except Exception as e:
                print(f"Error eliminando archivo FTP: {str(e)}")
        
        # Eliminar registro de la tabla concilios_archivos
        db.execute(text("DELETE FROM concilios_archivos WHERE id_concilio = :id"), {"id": concilio_id})
        db.commit()
        
        return {"ok": True, "message": "Archivo eliminado exitosamente del concilio"}
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al eliminar archivo: {str(e)}")
