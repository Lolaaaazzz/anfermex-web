# app/routers/concilios.py
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text
from datetime import date, datetime
import uuid
from pathlib import Path

from ..db import get_db
from ..auth import require_permiso
from ..config import config

router = APIRouter(prefix="/api/concilios", tags=["concilios"])

# ====== Directorio para almacenar archivos ======
STORAGE_PATH = config.get_storage_path()
MAX_FILE_SIZE = config.MAX_FILE_SIZE
ALLOWED_EXTENSIONS = config.ALLOWED_EXTENSIONS

print(f"📁 Almacenamiento de concilios en: {STORAGE_PATH}")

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
                ca.tipo_archivo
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
        6 
        concilios = db.execute(text(query), params).fetchall()
        
        items = []
        for concilio in concilios:
            url_archivo = None
            if concilio.tiene_archivo and concilio.nombre_archivo:
                url_archivo = generar_url_archivo(concilio.nombre_archivo)
            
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
async def subir_archivo_concilio(
    concilio_id: int,
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("crear_concilios"))
):
    """Subir un archivo a Hostinger para un concilio existente"""
    try:
        # Verificar que el concilio existe
        query_check = text("SELECT id_concilio FROM concilios WHERE id_concilio = :id")
        concilio = db.execute(query_check, {"id": concilio_id}).fetchone()
        if not concilio:
            raise HTTPException(status_code=404, detail="Concilio no encontrado")
        
        # Validar tipo de archivo
        extension = archivo.filename.split('.')[-1].lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Solo se permiten archivos: {', '.join(ALLOWED_EXTENSIONS)}"
            )
        
        # Leer el contenido del archivo
        content = await archivo.read()
        
        # Verificar tamaño
        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"El archivo excede el tamaño máximo de {MAX_FILE_SIZE // (1024*1024)}MB"
            )
        
        # Generar nombre único para el archivo
        nombre_original = archivo.filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        nombre_unico = f"concilio_{concilio_id}_{timestamp}_{uuid.uuid4().hex[:8]}.{extension}"
        
        # Asegurar que el directorio existe en Hostinger
        try:
            STORAGE_PATH.mkdir(parents=True, exist_ok=True)
        except Exception as e:
            print(f"❌ Error creando carpeta en Hostinger: {e}")
            raise HTTPException(
                status_code=500,
                detail="No se pudo crear la carpeta en Hostinger. Verifica los permisos."
            )
        
        # Guardar archivo en Hostinger
        ruta_archivo = STORAGE_PATH / nombre_unico
        
        try:
            with open(ruta_archivo, "wb") as f:
                f.write(content)
            print(f"✅ Archivo guardado en: {ruta_archivo}")
        except Exception as e:
            print(f"❌ Error guardando archivo: {e}")
            raise HTTPException(
                status_code=500,
                detail="Error al guardar el archivo en Hostinger. Verifica los permisos de escritura."
            )
        
        # Determinar tipo_archivo
        tipo_archivo = "pdf" if extension == "pdf" else "excel"
        
        # Guardar en la base de datos
        query_check_archivo = text("""
            SELECT id_archivo, ruta_archivo FROM concilios_archivos WHERE id_concilio = :id
        """)
        archivo_existente = db.execute(query_check_archivo, {"id": concilio_id}).fetchone()
        
        if archivo_existente:
            # Si existe, eliminar el archivo anterior
            try:
                old_file = Path(archivo_existente.ruta_archivo)
                if old_file.exists():
                    old_file.unlink()
            except Exception as e:
                print(f"Error eliminando archivo anterior: {str(e)}")
            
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
                "ruta_archivo": str(ruta_archivo),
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
                "ruta_archivo": str(ruta_archivo),
                "tipo_archivo": tipo_archivo
            })
        
        db.commit()
        
        # Generar URL pública
        url_archivo = generar_url_archivo(nombre_unico)
        
        return {
            "ok": True,
            "message": "Archivo subido exitosamente a Hostinger",
            "nombre_archivo": nombre_original,
            "ruta_archivo": str(ruta_archivo),
            "url_archivo": url_archivo,
            "tamaño": len(content),
            "ubicacion": str(STORAGE_PATH)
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
    """Servir archivo desde Hostinger a través de la API"""
    try:
        # Buscar el archivo en la base de datos
        query = text("""
            SELECT nombre_archivo, ruta_archivo, tipo_archivo 
            FROM concilios_archivos 
            WHERE ruta_archivo LIKE :nombre
        """)
        archivo = db.execute(query, {"nombre": f"%{nombre_archivo}"}).fetchone()
        
        if not archivo:
            raise HTTPException(status_code=404, detail="Archivo no encontrado")
        
        ruta = Path(archivo.ruta_archivo)
        if not ruta.exists():
            raise HTTPException(status_code=404, detail="El archivo no existe en el servidor")
        
        # Determinar el tipo de contenido
        extension = nombre_archivo.split('.')[-1].lower()
        
        if extension == "pdf":
            return FileResponse(
                path=ruta,
                filename=archivo.nombre_archivo,
                media_type="application/pdf",
                headers={"Content-Disposition": f"inline; filename=\"{archivo.nombre_archivo}\""}
            )
        else:
            return FileResponse(
                path=ruta,
                filename=archivo.nombre_archivo,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                headers={"Content-Disposition": f"attachment; filename=\"{archivo.nombre_archivo}\""}
            )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/{concilio_id}/descargar")
def descargar_archivo_concilio(
    concilio_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("ver_concilios"))
):
    """Forzar descarga del archivo asociado a un concilio"""
    try:
        query = text("""
            SELECT nombre_archivo, ruta_archivo, tipo_archivo 
            FROM concilios_archivos 
            WHERE id_concilio = :id
        """)
        archivo = db.execute(query, {"id": concilio_id}).fetchone()
        
        if not archivo:
            raise HTTPException(status_code=404, detail="El concilio no tiene archivo asociado")
        
        ruta = Path(archivo.ruta_archivo)
        if not ruta.exists():
            raise HTTPException(status_code=404, detail="El archivo no existe en el servidor")
        
        return FileResponse(
            path=ruta,
            filename=archivo.nombre_archivo,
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
    """Leer (previsualizar) el archivo asociado a un concilio"""
    try:
        query = text("""
            SELECT nombre_archivo, ruta_archivo, tipo_archivo 
            FROM concilios_archivos 
            WHERE id_concilio = :id
        """)
        archivo = db.execute(query, {"id": concilio_id}).fetchone()
        
        if not archivo:
            raise HTTPException(status_code=404, detail="El concilio no tiene archivo asociado")
        
        ruta = Path(archivo.ruta_archivo)
        if not ruta.exists():
            raise HTTPException(status_code=404, detail="El archivo no existe en el servidor")
        
        if archivo.tipo_archivo == "pdf":
            return FileResponse(
                path=ruta,
                filename=archivo.nombre_archivo,
                media_type="application/pdf",
                headers={"Content-Disposition": f"inline; filename=\"{archivo.nombre_archivo}\""}
            )
        else:
            return FileResponse(
                path=ruta,
                filename=archivo.nombre_archivo,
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
    """Eliminar un concilio y su archivo asociado"""
    try:
        # Verificar que el concilio existe
        query_check = text("SELECT id_concilio FROM concilios WHERE id_concilio = :id")
        concilio = db.execute(query_check, {"id": concilio_id}).fetchone()
        if not concilio:
            raise HTTPException(status_code=404, detail="Concilio no encontrado")
        
        # Obtener y eliminar el archivo si existe
        query_archivo = text("""
            SELECT ruta_archivo FROM concilios_archivos WHERE id_concilio = :id
        """)
        archivo = db.execute(query_archivo, {"id": concilio_id}).fetchone()
        
        if archivo and archivo.ruta_archivo:
            try:
                file_path = Path(archivo.ruta_archivo)
                if file_path.exists():
                    file_path.unlink()
                    print(f"✅ Archivo eliminado: {file_path}")
            except Exception as e:
                print(f"Error eliminando archivo: {str(e)}")
        
        # Eliminar el registro de archivos
        db.execute(text("DELETE FROM concilios_archivos WHERE id_concilio = :id"), {"id": concilio_id})
        
        # Eliminar el concilio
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
        if concilio.tiene_archivo and concilio.nombre_archivo:
            url_archivo = generar_url_archivo(concilio.nombre_archivo)
        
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
    
@router.get("/debug/storage")
def debug_storage(
    db: Session = Depends(get_db),
    user: dict = Depends(require_permiso("ver_concilios"))
):
    """Endpoint de depuración para ver dónde se guardan los archivos"""
    import os
    
    # Obtener la ruta de almacenamiento
    storage_path = config.get_storage_path()
    
    # Verificar si existe y qué contiene
    existe = storage_path.exists()
    es_directorio = storage_path.is_dir() if existe else False
    
    archivos = []
    if existe and es_directorio:
        try:
            archivos = [f.name for f in storage_path.iterdir() if f.is_file()]
        except Exception as e:
            archivos = [f"Error al leer: {str(e)}"]
    
    # También mostrar el directorio actual y variables de entorno
    return {
        "storage_path": str(storage_path.absolute()),
        "existe": existe,
        "es_directorio": es_directorio,
        "total_archivos": len(archivos),
        "archivos": archivos[:20],
        "configuracion": {
            "STORAGE_PATH": os.getenv("STORAGE_PATH", "No configurado en Railway")
        },
        "directorio_actual": str(Path.cwd()),
        "listado_raiz": [str(p) for p in Path("/").iterdir() if p.is_dir()][:10] if Path("/").exists() else []
    }
