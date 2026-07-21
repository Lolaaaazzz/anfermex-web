import paramiko
import os
import io

FTP_HOST = os.getenv("HOSTINGER_FTP_HOST", "194.164.64.144")
FTP_USER = os.getenv("HOSTINGER_FTP_USER", "u223710194")
FTP_PASS = os.getenv("HOSTINGER_FTP_PASS", "Algopocousual12$")
FTP_PORT = int(os.getenv("HOSTINGER_FTP_PORT", 65002))
REMOTE_DIR = os.getenv("HOSTINGER_REMOTE_DIR", "/public_html/concilios")

def conectar_ftp():
    ftp = ftplib.FTP()
    ftp.connect(FTP_HOST, FTP_PORT, timeout=30)
    ftp.login(FTP_USER, FTP_PASS)
    return ftp

def asegurar_directorio_remoto(ftp, ruta_remota):
    """Asegura que las carpetas remotas existan en Hostinger"""
    directorios = [d for d in ruta_remota.split('/') if d]
    path_actual = ""
    for d in directorios:
        path_actual += f"/{d}"
        try:
            ftp.cwd(path_actual)
        except ftplib.error_perm:
            try:
                ftp.mkd(path_actual)
                ftp.cwd(path_actual)
            except Exception as e:
                print(f"Error creando directorio FTP {path_actual}: {e}")

def subir_archivo_ftp(contenido_bytes: bytes, nombre_archivo: str) -> str:
    """Sube un archivo en memoria a Hostinger vía FTP"""
    ftp = conectar_ftp()
    try:
        asegurar_directorio_remoto(ftp, REMOTE_DIR)
        
        # Guardar archivo remoto
        bio = io.BytesIO(contenido_bytes)
        ftp.storbinary(f"STOR {nombre_archivo}", bio)
        
        ruta_remota_completa = f"{REMOTE_DIR}/{nombre_archivo}"
        return ruta_remota_completa
    finally:
        ftp.quit()

def descargar_archivo_ftp(nombre_archivo: str) -> bytes:
    """Descarga un archivo desde Hostinger a memoria"""
    ftp = conectar_ftp()
    try:
        ftp.cwd(REMOTE_DIR)
        bio = io.BytesIO()
        ftp.retrbinary(f"RETR {nombre_archivo}", bio.write)
        bio.seek(0)
        return bio.read()
    finally:
        ftp.quit()

def eliminar_archivo_ftp(nombre_archivo: str):
    """Elimina un archivo del servidor Hostinger"""
    ftp = conectar_ftp()
    try:
        ftp.cwd(REMOTE_DIR)
        ftp.delete(nombre_archivo)
    except Exception as e:
        print(f"No se pudo eliminar de Hostinger: {e}")
    finally:
        ftp.quit()
