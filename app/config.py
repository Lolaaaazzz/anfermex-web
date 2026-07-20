# app/config.py
import os
from pathlib import Path
from typing import Optional

class Config:
    # ====== CONFIGURACIÓN DE RUTAS ======
    
    # Directorio base de la aplicación (Railway)
    BASE_DIR = Path(__file__).parent.parent  # app/
    
    # ====== CONFIGURACIÓN PARA ALMACENAMIENTO EN HOSTINGER ======
    # En Hostinger, usamos una carpeta dedicada para archivos
    # No necesitamos public_html porque Railway sirve el frontend
    
    # Obtener configuración desde variables de entorno
    HOSTINGER_HOST = os.getenv("HOSTINGER_HOST", "ftp://194.164.64.144") 
    HOSTINGER_USER = os.getenv("HOSTINGER_USER", "u223710194")
    HOSTINGER_PASS = os.getenv("HOSTINGER_PASS", "Algopocousual12@")
    HOSTINGER_ROOT = os.getenv("HOSTINGER_ROOT", "/home/u123456789/concilios_archivos")
    
    # Ruta local donde se monta el almacenamiento remoto
    # O podemos usar directamente la ruta si tenemos acceso
    STORAGE_PATH = Path(os.getenv("STORAGE_PATH", "/mnt/hostinger/concilios_archivos"))
    
    # Si no tenemos montado, usamos una carpeta local como fallback
    LOCAL_STORAGE = Path("app/static/uploads/concilios")
    
    # Configuración de archivos
    MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB
    ALLOWED_EXTENSIONS = ['pdf', 'xls', 'xlsx']
    
    @classmethod
    def get_storage_path(cls) -> Path:
        """Obtener la ruta de almacenamiento en Hostinger"""
        # Intentar usar la ruta configurada
        if cls.STORAGE_PATH and cls.STORAGE_PATH.exists():
            return cls.STORAGE_PATH
        
        # Fallback a local
        return cls.LOCAL_STORAGE
    
    @classmethod
    def get_concilio_path(cls) -> Path:
        """Obtener la ruta para archivos de concilios en Hostinger"""
        path = cls.get_storage_path()
        path.mkdir(parents=True, exist_ok=True)
        return path
    
    @classmethod
    def get_url_for_file(cls, filename: str) -> str:
        """Generar URL pública para el archivo (a través de la API)"""
        # Los archivos se sirven a través de la API de FastAPI
        return f"/api/concilios/archivos/{filename}"

# Instancia global
config = Config()
