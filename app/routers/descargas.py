# descargas.py — router robusto para CRUD de "descargas"
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Any, Dict
from datetime import date, datetime
import decimal
import mysql.connector
from mysql.connector import pooling
from fastapi.encoders import jsonable_encoder

# ---------- Pool de conexiones (evita "server has gone away") ----------
POOL_NAME = "mysql_pool_descargas"
POOL_SIZE = 5
dbconfig = {
    "host": "127.0.0.1",         # <-- AJUSTA si usas Railway u otra IP
    "user": "root",              # <-- AJUSTA
    "password": "ALdrinruiz01",  # <-- AJUSTA o usa variables de entorno
    "database": "sedena",        # <-- AJUSTA
    "port": 3306,
    "auth_plugin": "mysql_native_password",
}

cnx_pool = pooling.MySQLConnectionPool(
    pool_name=POOL_NAME,
    pool_size=POOL_SIZE,
    pool_reset_session=True,
    **dbconfig
)

def get_conn():
    return cnx_pool.get_connection()

# ---------- Utilidad: convierte filas a JSON-safe ----------
def json_safe(value: Any) -> Any:
    if isinstance(value, (decimal.Decimal,)):
        return float(value)
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    return value

def row_to_dict(row: Dict[str, Any]) -> Dict[str, Any]:
    return {k: json_safe(v) for k, v in row.items()}

# ---------- Pydantic models (ajusta campos a tu tabla real) ----------
class DescargaBase(BaseModel):
    id_carga: int = Field(..., ge=1)
    fecha: date
    folio: Optional[str] = None
    empresa: Optional[str] = None
    operador: Optional[str] = None
    placas: Optional[str] = None
    destino: Optional[str] = None
    m3_carg_mina: Optional[float] = None   # <-- AJUSTA nombre si difiere
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    total: Optional[float] = None          # <-- AJUSTA si tu tabla lo tiene
    dif: Optional[float] = None            # <-- AJUSTA si tu tabla lo tiene
    tel_operador: Optional[str] = None     # <-- AJUSTA si tu tabla lo tiene

class DescargaIn(DescargaBase):
    pass

class DescargaOut(DescargaBase):
    id_descarga: int

    model_config = ConfigDict(from_attributes=True)

class DescargaUpdate(BaseModel):
    # Todos opcionales para PATCH/PUT
    id_carga: Optional[int] = Field(None, ge=1)
    fecha: Optional[date] = None
    folio: Optional[str] = None
    empresa: Optional[str] = None
    operador: Optional[str] = None
    placas: Optional[str] = None
    destino: Optional[str] = None
    m3_carg_mina: Optional[float] = None
    ticket_g1: Optional[str] = None
    ticket_g2: Optional[str] = None
    total: Optional[float] = None
    dif: Optional[float] = None
    tel_operador: Optional[str] = None

router = APIRouter(prefix="/api/descargas", tags=["descargas"])

# ---------- LIST ----------
@router.get("/", response_model=List[DescargaOut])
def listar_descargas(limit: int = 100, offset: int = 0):
    q = """
    SELECT 
        id_descarga,
        id_carga,
        fecha,
        folio,
        empresa,
        operador,
        placas,
        destino,
        m3_carg_mina,
        ticket_g1,
        ticket_g2,
        total,
        dif,
        tel_operador
    FROM descargas
    ORDER BY id_descarga DESC
    LIMIT %s OFFSET %s
    """
    try:
        conn = get_conn()
        cur = conn.cursor(dictionary=True)
        cur.execute(q, (limit, offset))
        rows = [row_to_dict(r) for r in cur.fetchall()]
        return rows
    except mysql.connector.Error as e:
        raise HTTPException(status_code=500, detail=f"MySQL: {e.msg}")
    finally:
        try:
            cur.close(); conn.close()
        except Exception:
            pass

# ---------- GET BY ID ----------
@router.get("/{id_descarga}", response_model=DescargaOut)
def obtener_descarga(id_descarga: int):
    q = "SELECT * FROM descargas WHERE id_descarga=%s"
    try:
        conn = get_conn()
        cur = conn.cursor(dictionary=True)
        cur.execute(q, (id_descarga,))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="No existe")
        return row_to_dict(row)
    except mysql.connector.Error as e:
        raise HTTPException(status_code=500, detail=f"MySQL: {e.msg}")
    finally:
        try:
            cur.close(); conn.close()
        except Exception:
            pass

# ---------- CREATE ----------
@router.post("/", response_model=DescargaOut, status_code=201)
def crear_descarga(payload: DescargaIn):
    # Ajusta la lista de columnas a tu tabla real
    cols = ["id_carga","fecha","folio","empresa","operador","placas","destino",
            "m3_carg_mina","ticket_g1","ticket_g2","total","dif","tel_operador"]
    vals = [getattr(payload, c) for c in cols]
    placeholders = ",".join(["%s"] * len(cols))

    q = f"INSERT INTO descargas ({','.join(cols)}) VALUES ({placeholders})"
    try:
        conn = get_conn()
        cur = conn.cursor()
        cur.execute(q, vals)
        conn.commit()
        new_id = cur.lastrowid
        cur.close(); conn.close()
        return obtener_descarga(new_id)
    except mysql.connector.Error as e:
        # Errores típicos: FK, NOT NULL, tipos
        raise HTTPException(status_code=400, detail=f"Insert falló: {e.msg}")

# ---------- UPDATE ----------
@router.put("/{id_descarga}", response_model=DescargaOut)
def actualizar_descarga(id_descarga: int, payload: DescargaUpdate):
    data = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not data:
        return obtener_descarga(id_descarga)

    sets = ", ".join([f"{k}=%s" for k in data.keys()])
    vals = list(data.values()) + [id_descarga]
    q = f"UPDATE descargas SET {sets} WHERE id_descarga=%s"
    try:
        conn = get_conn()
        cur = conn.cursor()
        cur.execute(q, vals)
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="No existe")
        conn.commit()
        cur.close(); conn.close()
        return obtener_descarga(id_descarga)
    except mysql.connector.Error as e:
        raise HTTPException(status_code=400, detail=f"Update falló: {e.msg}")

# ---------- DELETE ----------
@router.delete("/{id_descarga}", status_code=204)
def eliminar_descarga(id_descarga: int):
    q = "DELETE FROM descargas WHERE id_descarga=%s"
    try:
        conn = get_conn()
        cur = conn.cursor()
        cur.execute(q, (id_descarga,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="No existe")
        conn.commit()
        return
    except mysql.connector.Error as e:
        raise HTTPException(status_code=400, detail=f"Delete falló: {e.msg}")
    finally:
        try:
            cur.close(); conn.close()
        except Exception:
            pass
