from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Optional, List
from pydantic import BaseModel
import json
from datetime import datetime

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/auditoria", tags=["auditoria"])

# ============================================
# MODELOS
# ============================================

class AuditoriaOut(BaseModel):
    id_auditoria: int
    entidad: str
    entidad_id: int
    folio: Optional[str] = None
    accion: str
    usuario_id: Optional[int] = None
    usuario_nombre: Optional[str] = None
    usuario_rol: Optional[str] = None
    fecha_hora: str
    campo_modificado: Optional[str] = None
    valor_anterior: Optional[str] = None
    valor_nuevo: Optional[str] = None
    detalles_adicionales: Optional[dict] = None

class AuditoriaList(BaseModel):
    items: List[AuditoriaOut]
    total: int

class AuditoriaFiltros(BaseModel):
    entidad: Optional[str] = None
    folio: Optional[str] = None
    usuario: Optional[str] = None
    fecha_desde: Optional[str] = None
    fecha_hasta: Optional[str] = None
    accion: Optional[str] = None
    limit: int = 100
    offset: int = 0

# ============================================
# FUNCIONES DE AUDITORÍA (REUTILIZABLES)
# ============================================

def registrar_auditoria(
    db: Session,
    entidad: str,
    entidad_id: int,
    folio: str,
    accion: str,
    usuario_id: int,
    usuario_nombre: str,
    usuario_rol: str = None,
    campo_modificado: str = None,
    valor_anterior: str = None,
    valor_nuevo: str = None,
    detalles_adicionales: dict = None
):
    """Registrar una acción en la tabla de auditoría - FUNCIÓN REUTILIZABLE"""
    try:
        query = text("""
            INSERT INTO auditoria_cambios (
                entidad, entidad_id, folio, accion, 
                usuario_id, usuario_nombre, usuario_rol,
                fecha_hora, campo_modificado, valor_anterior, valor_nuevo,
                detalles_adicionales
            ) VALUES (
                :entidad, :entidad_id, :folio, :accion,
                :usuario_id, :usuario_nombre, :usuario_rol,
                CONVERT_TZ(NOW(), 'UTC', 'America/Mexico_City'), 
                :campo_modificado, :valor_anterior, :valor_nuevo,
                :detalles_adicionales
            )
        """)
        
        db.execute(query, {
            "entidad": entidad,
            "entidad_id": entidad_id,
            "folio": folio,
            "accion": accion,
            "usuario_id": usuario_id,
            "usuario_nombre": usuario_nombre,
            "usuario_rol": usuario_rol,
            "campo_modificado": campo_modificado,
            "valor_anterior": valor_anterior,
            "valor_nuevo": valor_nuevo,
            "detalles_adicionales": json.dumps(detalles_adicionales) if detalles_adicionales else None
        })
        
        db.commit()
        return True
        
    except Exception as e:
        print(f"⚠️ Error registrando auditoría: {str(e)}")
        db.rollback()
        return False

def obtener_nombre_usuario(user: dict) -> tuple:
    """Obtener nombre y rol del usuario - FUNCIÓN REUTILIZABLE"""
    if not user:
        return "Usuario Desconocido", "Usuario"
    
    nombre = (
        user.get('username') or
        user.get('nombre_usuario') or 
        user.get('email') or 
        user.get('sub') or
        f"Usuario_{user.get('id')}" if user.get('id') else "Usuario Desconocido"
    )
    
    rol = (
        user.get('role') or
        user.get('rol') or 
        user.get('tipo_usuario') or
        'Usuario'
    )
    
    return nombre, rol

# ============================================
# ENDPOINTS DE AUDITORÍA
# ============================================
@router.get("/entidades-disponibles")
def obtener_entidades_disponibles(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Obtener lista de entidades que tienen registros en la auditoría.
    Útil para mostrar solo los checkboxes con datos disponibles.
    """
    try:
        query = text("""
            SELECT 
                entidad, 
                COUNT(*) as total,
                MIN(fecha_hora) as primera_vez,
                MAX(fecha_hora) as ultima_vez
            FROM auditoria_cambios
            GROUP BY entidad
            ORDER BY entidad
        """)
        resultados = db.execute(query).fetchall()
        
        entidades = []
        for r in resultados:
            entidades.append({
                "entidad": r.entidad,
                "total": r.total,
                "primera_vez": str(r.primera_vez) if r.primera_vez else None,
                "ultima_vez": str(r.ultima_vez) if r.ultima_vez else None
            })
        
        return {
            "entidades": entidades,
            "total_entidades": len(entidades),
            "total_registros": sum(e["total"] for e in entidades)
        }
        
    except Exception as e:
        print(f"❌ Error en obtener_entidades_disponibles: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error al obtener entidades: {str(e)}")

@router.get("/", response_model=AuditoriaList)
def obtener_auditoria(
    entidad: Optional[str] = Query(None, description="Filtrar por una entidad específica"),
    entidades: Optional[str] = Query(None, description="Múltiples entidades separadas por coma: CARGA,DESCARGA"),
    folio: Optional[str] = Query(None, description="Filtrar por folio (búsqueda parcial)"),
    usuario: Optional[str] = Query(None, description="Filtrar por nombre de usuario (búsqueda parcial)"),
    accion: Optional[str] = Query(None, description="Filtrar por acción: CREACION, EDICION, ELIMINACION, CAMBIO_ESTADO"),
    fecha_desde: Optional[str] = Query(None, description="Fecha inicio (YYYY-MM-DD)"),
    fecha_hasta: Optional[str] = Query(None, description="Fecha fin (YYYY-MM-DD)"),
    limit: int = Query(50, ge=1, le=500, description="Registros por página"),
    offset: int = Query(0, ge=0, description="Paginación offset"),
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Obtener historial de cambios con filtros avanzados.
    """
    try:
        params = {}
        where_conditions = []
        
        # ✅ LOGS DE DEPURACIÓN
        print("=" * 60)
        print(f"🔍 PARÁMETROS RECIBIDOS:")
        print(f"  - entidad: {entidad}")
        print(f"  - entidades: {entidades}")
        print(f"  - folio: {folio}")
        print(f"  - usuario: {usuario}")
        print(f"  - accion: {accion}")
        print(f"  - fecha_desde: {fecha_desde}")
        print(f"  - fecha_hasta: {fecha_hasta}")
        print("=" * 60)
        
        # ✅ MANEJAR ENTIDADES MÚLTIPLES
        if entidades:
            # Separar por coma y limpiar
            lista_entidades = [e.strip().upper() for e in entidades.split(',') if e.strip()]
            print(f"📋 Lista de entidades procesada: {lista_entidades}")
            
            if lista_entidades:
                # Construir IN clause con parámetros nombrados
                entidad_placeholders = []
                for i, ent in enumerate(lista_entidades):
                    param_name = f"entidad_{i}"
                    entidad_placeholders.append(f":{param_name}")
                    params[param_name] = ent
                where_conditions.append(f" entidad IN ({', '.join(entidad_placeholders)})")
                print(f"📝 WHERE clause entidades: {where_conditions[-1]}")
        elif entidad:
            # ✅ BACKWARD COMPATIBILITY: Si solo se envía una entidad
            where_conditions.append(" entidad = :entidad")
            params["entidad"] = entidad
            print(f"📝 WHERE clause entidad única: {where_conditions[-1]}")
        
        if folio:
            where_conditions.append(" folio LIKE :folio")
            params["folio"] = f"%{folio}%"
        
        if usuario:
            where_conditions.append(" usuario_nombre LIKE :usuario")
            params["usuario"] = f"%{usuario}%"
        
        if accion:
            where_conditions.append(" accion = :accion")
            params["accion"] = accion
        
        if fecha_desde:
            where_conditions.append(" DATE(fecha_hora) >= :fecha_desde")
            params["fecha_desde"] = fecha_desde
        
        if fecha_hasta:
            where_conditions.append(" DATE(fecha_hora) <= :fecha_hasta")
            params["fecha_hasta"] = fecha_hasta
        
        where_clause = "".join(where_conditions) if where_conditions else ""
        print(f"📝 WHERE clause completa: {where_clause}")
        print(f"📝 Params: {params}")
        
        # Contar total
        count_sql = f"""
            SELECT COUNT(*) as total 
            FROM auditoria_cambios 
            WHERE 1=1{where_clause}
        """
        print(f"📊 Count SQL: {count_sql}")
        total = db.execute(text(count_sql), params).scalar() or 0
        print(f"📊 Total encontrado: {total}")
        
        # Obtener datos
        data_sql = f"""
            SELECT 
                id_auditoria, entidad, entidad_id, folio, accion,
                usuario_id, usuario_nombre, usuario_rol,
                fecha_hora, campo_modificado, valor_anterior, valor_nuevo,
                detalles_adicionales
            FROM auditoria_cambios
            WHERE 1=1{where_clause}
            ORDER BY fecha_hora DESC, id_auditoria DESC
            LIMIT :limit OFFSET :offset
        """
        params["limit"] = limit
        params["offset"] = offset
        
        registros = db.execute(text(data_sql), params).fetchall()
        print(f"📋 Registros encontrados: {len(registros)}")
        print("=" * 60)
        
        items = []
        for r in registros:
            items.append({
                "id_auditoria": r.id_auditoria,
                "entidad": r.entidad,
                "entidad_id": r.entidad_id,
                "folio": r.folio,
                "accion": r.accion,
                "usuario_id": r.usuario_id,
                "usuario_nombre": r.usuario_nombre,
                "usuario_rol": r.usuario_rol,
                "fecha_hora": str(r.fecha_hora) if r.fecha_hora else "",
                "campo_modificado": r.campo_modificado,
                "valor_anterior": r.valor_anterior,
                "valor_nuevo": r.valor_nuevo,
                "detalles_adicionales": json.loads(r.detalles_adicionales) if r.detalles_adicionales else None
            })
        
        return {
            "items": items,
            "total": total
        }
        
    except Exception as e:
        print(f"❌ Error en obtener_auditoria: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error al obtener auditoría: {str(e)}")

@router.get("/entidad/{entidad_id}")
def obtener_auditoria_por_entidad(
    entidad_id: int,
    entidad: str = Query("CARGA", description="Tipo de entidad"),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener historial de cambios de una entidad específica"""
    try:
        data_sql = """
            SELECT 
                id_auditoria, entidad, entidad_id, folio, accion,
                usuario_id, usuario_nombre, usuario_rol,
                fecha_hora, campo_modificado, valor_anterior, valor_nuevo,
                detalles_adicionales
            FROM auditoria_cambios
            WHERE entidad_id = :entidad_id AND entidad = :entidad
            ORDER BY fecha_hora DESC, id_auditoria DESC
            LIMIT :limit OFFSET :offset
        """
        
        registros = db.execute(text(data_sql), {
            "entidad_id": entidad_id,
            "entidad": entidad,
            "limit": limit,
            "offset": offset
        }).fetchall()
        
        items = []
        for r in registros:
            items.append({
                "id_auditoria": r.id_auditoria,
                "entidad": r.entidad,
                "entidad_id": r.entidad_id,
                "folio": r.folio,
                "accion": r.accion,
                "usuario_id": r.usuario_id,
                "usuario_nombre": r.usuario_nombre,
                "usuario_rol": r.usuario_rol,
                "fecha_hora": str(r.fecha_hora) if r.fecha_hora else "",
                "campo_modificado": r.campo_modificado,
                "valor_anterior": r.valor_anterior,
                "valor_nuevo": r.valor_nuevo,
                "detalles_adicionales": json.loads(r.detalles_adicionales) if r.detalles_adicionales else None
            })
        
        return {
            "items": items,
            "total": len(items)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener auditoría: {str(e)}")

@router.get("/resumen")
def obtener_resumen_auditoria(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener resumen estadístico de auditoría"""
    try:
        # Total de registros
        total = db.execute(text("SELECT COUNT(*) FROM auditoria_cambios")).scalar() or 0
        
        # Registros por entidad
        por_entidad = db.execute(text("""
            SELECT entidad, COUNT(*) as total
            FROM auditoria_cambios
            GROUP BY entidad
        """)).fetchall()
        
        # Registros por acción
        por_accion = db.execute(text("""
            SELECT accion, COUNT(*) as total
            FROM auditoria_cambios
            GROUP BY accion
        """)).fetchall()
        
        # Últimos 7 días
        ultimos_7_dias = db.execute(text("""
            SELECT DATE(fecha_hora) as fecha, COUNT(*) as total
            FROM auditoria_cambios
            WHERE fecha_hora >= DATE_SUB(NOW(), INTERVAL 7 DAY)
            GROUP BY DATE(fecha_hora)
            ORDER BY fecha DESC
        """)).fetchall()
        
        return {
            "total_registros": total,
            "por_entidad": [{"entidad": r.entidad, "total": r.total} for r in por_entidad],
            "por_accion": [{"accion": r.accion, "total": r.total} for r in por_accion],
            "ultimos_7_dias": [{"fecha": str(r.fecha), "total": r.total} for r in ultimos_7_dias]
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener resumen: {str(e)}")
