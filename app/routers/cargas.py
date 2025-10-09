# app/routers/cargas.py
from fastapi import APIRouter, Depends, Query, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import date
from typing import List, Optional
from ..db import get_db
from ..deps import role_required  # RBAC
import re

router = APIRouter(prefix="/api", tags=["cargas"])

# ----------------- Utilidades -----------------
def _to_time_hhmmss(v: str | int | None) -> str | None:
    """
    Normaliza variadas formas de hora a 'HH:MM:SS' (MySQL TIME).
    Acepta:
      - 'HH:MM' o 'HH:MM:SS'
      - '0331', '331' -> '03:31:00'
      - enteros tipo 25500, 705, 170530 (HHMMSS o HHMM) -> HH:MM:SS
      - cadenas con 'a. m.' / 'p. m.' -> se extraen dígitos y se formatea
    Retorna None si no hay nada usable.
    """
    if v is None:
        return None
    s = str(v).strip()

    # 1) Si ya parece 'HH:MM' o 'HH:MM:SS'
    m = re.match(r"^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*$", s)
    if m:
        hh = int(m.group(1))
        mm = int(m.group(2))
        ss = int(m.group(3) or 0)
        if 0 <= hh <= 23 and 0 <= mm <= 59 and 0 <= ss <= 59:
            return f"{hh:02d}:{mm:02d}:{ss:02d}"
        return None

    # 2) Quitar todo lo que no sea dígito (maneja '03:31 a. m.')
    digits = re.sub(r"\D+", "", s)
    if not digits:
        return None

    # 2a) Si son 6 dígitos -> HHMMSS
    if len(digits) == 6:
        hh, mm, ss = int(digits[:2]), int(digits[2:4]), int(digits[4:6])
        if 0 <= hh <= 23 and 0 <= mm <= 59 and 0 <= ss <= 59:
            return f"{hh:02d}:{mm:02d}:{ss:02d}"

    # 2b) Si son 4 dígitos -> HHMM
    if len(digits) == 4:
        hh, mm = int(digits[:2]), int(digits[2:4])
        if 0 <= hh <= 23 and 0 <= mm <= 59:
            return f"{hh:02d}:{mm:02d}:00"

    # 2c) Si son 3 dígitos -> HMM (ej. 731 -> 07:31)
    if len(digits) == 3:
        hh, mm = int(digits[:1]), int(digits[1:3])
        if 0 <= hh <= 23 and 0 <= mm <= 59:
            return f"{hh:02d}:{mm:02d}:00"

    # 2d) Si son 1-2 dígitos no es interpretable como HH:MM
    return None


def _coalesce_id_empresa(db: Session, id_operador: int | None, id_empresa: int | None) -> int:
    """
    Si viene id_empresa, úsalo.
    Si no, intenta deducirlo del operador (tabla operadores).
    Si no hay manera, devuelve 0 (asumiendo que tu columna es NOT NULL).
    """
    if id_empresa not in (None, "", "null", "None"):
        try:
            return int(id_empresa)  # usa el que vino
        except Exception:
            pass

    if id_operador:
        row = db.execute(
            text("SELECT COALESCE(id_empresa, empresa_id, 0) AS emp FROM operadores WHERE numero_operador = :n"),
            {"n": id_operador},
        ).mappings().first()
        if row and row.get("emp") is not None:
            try:
                return int(row["emp"])
            except Exception:
                pass

    # Valor de seguridad si la columna es NOT NULL
    return 0


# ----------------- Esquemas -----------------
class CargaIn(BaseModel):
    folio: str
    fecha: date
    hora: str
    id_operador: int
    operador: Optional[str] = None
    placas_tractocamion: Optional[str] = None
    placas_gondola1: Optional[str] = None
    placas_gondola2: Optional[str] = None
    destino: Optional[str] = None  # ✅ Este es el nombre textual
    m3_cargados: Optional[float] = 0
    id_empresa: Optional[int] = None
    origen: Optional[str] = None
    
# ----------------- Rutas (con RBAC) -----------------
@router.get(
    "/cargas",
    dependencies=[Depends(role_required("admin", "supervisor", "operador"))],
)
def list_cargas(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str]   = Query(None),
    dest: Optional[str]      = Query(None, description="Filtro por destino con LIKE"),
    dest_in: Optional[List[str]] = Query(None, description="Lista de destinos exactos (repite dest_in=)"),
    db: Session = Depends(get_db),
):
    """
    Lista cargas con filtros:
      - date_from / date_to (YYYY-MM-DD)
      - dest (LIKE %dest%)
      - dest_in (IN (...)) usando dest_in=valor&dest_in=valor2
    """
    conds = ["1=1"]
    params: dict = {}

    if date_from:
        conds.append("c.fecha_carga >= :df")
        params["df"] = date_from
    if date_to:
        conds.append("c.fecha_carga <= :dt")
        params["dt"] = date_to

    # Filtro por destino (LIKE)
    if dest:
        conds.append("c.destino LIKE :dest")
        params["dest"] = f"%{dest.strip()}%"

    # Filtro por varios destinos exactos (IN)
    if dest_in:
        values = [d.strip() for d in dest_in if d and d.strip()]
        if values:
            placeholders = []
            for i, val in enumerate(values):
                key = f"d{i}"
                placeholders.append(f":{key}")
                params[key] = val
            conds.append(f"c.destino IN ({', '.join(placeholders)})")

    where_sql = " AND ".join(conds)

    sql = f"""
       SELECT
         c.id_carga AS id,
         c.folio,
         c.fecha_carga AS fecha,
         c.hora_carga AS hora,
         COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
         o.numero_telefono AS tel_operador,
         c.placas_tractocamion AS placas_tracto,
         c.placas_gondola1 AS gondola1,
         c.placas_gondola2 AS gondola2,
         c.destino,
         c.total_m3_cargados AS m3_cargados
       FROM cargasdescargas c
       LEFT JOIN operadores o ON o.numero_operador = c.id_operador
       WHERE {where_sql}
       ORDER BY c.fecha_carga, c.hora_carga, c.folio
    """
    rows = db.execute(text(sql), params).mappings().all()
    return {"items": [dict(r) for r in rows]}


@router.get(
    "/cargas/{id_carga}",
    dependencies=[Depends(role_required("admin", "supervisor", "operador"))],
)
def get_carga(id_carga: int, db: Session = Depends(get_db)):
    row = db.execute(
        text(
            """
            SELECT
              c.id_carga AS id,
              c.folio,
              c.fecha_carga AS fecha,
              c.hora_carga AS hora,
              c.id_operador,
              COALESCE(c.nombre_operador, o.nombre_operador) AS operador,
              o.numero_telefono AS tel_operador,
              c.placas_tractocamion,
              c.placas_gondola1,
              c.placas_gondola2,
              c.destino,
              c.total_m3_cargados AS m3_cargados,
              c.id_empresa
            FROM cargasdescargas c
            LEFT JOIN operadores o ON o.numero_operador = c.id_operador
            WHERE c.id_carga = :id
            """
        ),
        {"id": id_carga},
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return dict(row)


@router.post(
    "/cargas",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(role_required("admin", "supervisor", "operador"))],
)
def create_carga(payload: CargaIn, db: Session = Depends(get_db)):
    # Validación de hora
    hora_norm = _to_time_hhmmss(payload.hora)
    if not hora_norm:
        raise HTTPException(status_code=422, detail="Hora inválida. Usa formato HH:MM (24h).")

    id_emp = _coalesce_id_empresa(db, payload.id_operador, payload.id_empresa)

    sql = text(
        """
        INSERT INTO cargasdescargas
          (folio, fecha_carga, hora_carga, id_operador, nombre_operador,
           placas_tractocamion, placas_gondola1, placas_gondola2,
           destino, total_m3_cargados, id_empresa)
        VALUES
          (:folio, :fecha, :hora, :id_operador, :nombre_operador,
           :placas_tractocamion, :placas_gondola1, :placas_gondola2,
           :destino, :m3_cargados, :id_empresa)
        """
    )

    res = db.execute(
        sql,
        {
            "folio": payload.folio,
            "fecha": str(payload.fecha),
            "hora": hora_norm,
            "id_operador": payload.id_operador,
            "nombre_operador": payload.operador or None,
            "placas_tractocamion": payload.placas_tractocamion or None,
            "placas_gondola1": payload.placas_gondola1 or None,
            "placas_gondola2": payload.placas_gondola2 or None,
            "destino": payload.destino or None,
            "m3_cargados": float(payload.m3_cargados or 0),
            "id_empresa": id_emp,
        },
    )
    db.commit()
    new_id = res.lastrowid
    return {"id": int(new_id), "ok": True}


@router.put(
    "/cargas/{id_carga}",
    dependencies=[Depends(role_required("admin"))],  # SOLO admin puede editar
)
def update_carga(id_carga: int, payload: CargaIn, db: Session = Depends(get_db)):
    try:
        hora_norm = _to_time_hhmmss(payload.hora)
        if not hora_norm:
            raise HTTPException(status_code=422, detail="Hora inválida. Usa formato HH:MM (24h).")

        id_emp = _coalesce_id_empresa(db, payload.id_operador, payload.id_empresa)
        
        # DEBUG: Verificar datos recibidos
        print(f"DEBUG - Datos recibidos para carga {id_carga}:")
        print(f"  Destino (texto): {payload.destino}")
        
        # Buscar IDs de lugares
        destino_id = None
        origen_id = None
        
        if payload.destino:
            destino_id = _buscar_id_lugar(db, payload.destino, 'Tiro')
            print(f"  Destino ID encontrado: {destino_id}")
            
        # Si necesitas origen, puedes obtenerlo de diferentes formas:
        # Opción 1: Si el frontend envía el origen
        if hasattr(payload, 'origen') and payload.origen:
            origen_id = _buscar_id_lugar(db, payload.origen, 'Mina')
            print(f"  Origen ID encontrado: {origen_id}")
        # Opción 2: Si no se envía, buscar en la carga existente
        else:
            # Obtener el origen_id actual de la base de datos
            carga_actual = db.execute(
                text("SELECT origen_id FROM cargasdescargas WHERE id_carga = :id"),
                {"id": id_carga}
            ).fetchone()
            if carga_actual and carga_actual[0]:
                origen_id = carga_actual[0]
                print(f"  Origen ID de BD existente: {origen_id}")

        sql = text(
            """
            UPDATE cargasdescargas
               SET folio = :folio,
                   fecha_carga = :fecha,
                   hora_carga = :hora,
                   id_operador = :id_operador,
                   nombre_operador = :nombre_operador,
                   placas_tractocamion = :placas_tractocamion,
                   placas_gondola1 = :placas_gondola1,
                   placas_gondola2 = :placas_gondola2,
                   destino = :destino,
                   total_m3_cargados = :m3_cargados,
                   id_empresa = :id_empresa,
                   destino_id = :destino_id,
                   origen_id = :origen_id
             WHERE id_carga = :id
            """
        )

        params = {
            "id": id_carga,
            "folio": payload.folio,
            "fecha": str(payload.fecha),
            "hora": hora_norm,
            "id_operador": payload.id_operador,
            "nombre_operador": payload.operador or None,
            "placas_tractocamion": payload.placas_tractocamion or None,
            "placas_gondola1": payload.placas_gondola1 or None,
            "placas_gondola2": payload.placas_gondola2 or None,
            "destino": payload.destino or None,
            "m3_cargados": float(payload.m3_cargados or 0),
            "id_empresa": id_emp,
            "destino_id": destino_id,
            "origen_id": origen_id,
        }

        print(f"DEBUG - Ejecutando UPDATE con parámetros: {params}")

        res = db.execute(sql, params)
        db.commit()
        
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
            
        print(f"DEBUG - Carga {id_carga} actualizada exitosamente")
        return {"ok": True, "id": id_carga}
        
    except Exception as e:
        print(f"ERROR en update_carga: {str(e)}")
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

def _buscar_id_lugar(db: Session, nombre_lugar: str, tipo_lugar: str = None) -> Optional[int]:
    """
    Busca el ID de un lugar por nombre en la tabla lugares
    """
    if not nombre_lugar:
        return None
    
    query = "SELECT lugares_id FROM lugares WHERE lugares_nombre = :nombre"
    params = {"nombre": nombre_lugar.strip()}
    
    if tipo_lugar:
        query += " AND lugares_tipoLugar = :tipo"
        params["tipo"] = tipo_lugar
    
    result = db.execute(text(query), params).fetchone()
    return result[0] if result else None

@router.delete(
    "/cargas/{id_carga}",
    dependencies=[Depends(role_required("admin"))],  # SOLO admin puede eliminar
)
def delete_carga(id_carga: int, db: Session = Depends(get_db)):
    res = db.execute(text("DELETE FROM cargasdescargas WHERE id_carga = :id"), {"id": id_carga})
    db.commit()
    if res.rowcount == 0:
        raise HTTPException(status_code=404, detail="Carga no encontrada")
    return {"ok": True}
