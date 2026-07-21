import paramiko
import os
import io

SFTP_HOST = os.getenv("HOSTINGER_FTP_HOST", "194.164.64.144")
SFTP_USER = os.getenv("HOSTINGER_FTP_USER", "u223710194")
SFTP_PASS = os.getenv("HOSTINGER_FTP_PASS", "Algopocousual12$")
SFTP_PORT = int(os.getenv("HOSTINGER_FTP_PORT", 65002))
REMOTE_DIR = os.getenv("HOSTINGER_REMOTE_DIR", "/public_html/concilios")

def conectar_sftp():
    """Crea una conexión SFTP segura sobre SSH"""
    if not SFTP_PASS:
        raise Exception("La variable HOSTINGER_FTP_PASS no está configurada en Railway.")

    transport = paramiko.Transport((SFTP_HOST, SFTP_PORT))
    transport.connect(username=SFTP_USER, password=SFTP_PASS)
    sftp = paramiko.SFTPClient.from_transport(transport)
    return sftp, transport

def asegurar_directorio_remoto(sftp, ruta_remota):
    """Asegura que las carpetas remotas existan en Hostinger vía SFTP"""
    directorios = [d for d in ruta_remota.split('/') if d]
    path_actual = ""
    for d in directorios:
        path_actual += f"/{d}"
        try:
            sftp.chdir(path_actual)
        except IOError:
            try:
                sftp.mkdir(path_actual)
                sftp.chdir(path_actual)
            except Exception as e:
                print(f"Error creando directorio SFTP {path_actual}: {e}")

def subir_archivo_ftp(contenido_bytes: bytes, nombre_archivo: str) -> str:
    """Sube un archivo en memoria a Hostinger vía SFTP"""
    sftp, transport = conectar_sftp()
    try:
        asegurar_directorio_remoto(sftp, REMOTE_DIR)
        
        bio = io.BytesIO(contenido_bytes)
        ruta_completa = f"{REMOTE_DIR}/{nombre_archivo}"
        sftp.putfo(bio, ruta_completa)
        
        return ruta_completa
    finally:
        sftp.close()
        transport.close()

def descargar_archivo_ftp(nombre_archivo: str) -> bytes:
    """Descarga un archivo desde Hostinger a memoria vía SFTP"""
    sftp, transport = conectar_sftp()
    try:
        bio = io.BytesIO()
        ruta_completa = f"{REMOTE_DIR}/{nombre_archivo}"
        sftp.getfo(ruta_completa, bio)
        bio.seek(0)
        return bio.read()
    finally:
        sftp.close()
        transport.close()

def eliminar_archivo_ftp(nombre_archivo: str):
    """Elimina un archivo del servidor Hostinger vía SFTP"""
    sftp, transport = conectar_sftp()
    try:
        ruta_completa = f"{REMOTE_DIR}/{nombre_archivo}"
        sftp.remove(ruta_completa)
    except Exception as e:
        print(f"No se pudo eliminar de Hostinger vía SFTP: {e}")
    finally:
        sftp.close()
        transport.close()
