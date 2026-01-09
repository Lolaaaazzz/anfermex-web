from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional, Dict
from sqlalchemy import text
from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/lasEmpresas", tags=["lasEmpresas"])


# ======== MODELOS ========
class EmpresaBase(BaseModel):
    nombre_empresa: str
    plazo_credito_dias: Optional[int] = 0
    numero_cuenta_bancaria: Optional[str] = None
    banco: Optional[str] = None
    titular_empresa: Optional[str] = None
    numero_telefono: Optional[str] = None

class Empresa(EmpresaBase):
    id_empresa: int


# ======== ENDPOINTS ========

@router.get("/", response_model=List[Dict])
def listar_empresas(db=Depends(get_db), user: dict = Depends(get_current_user)):
    """Listar todas las empresas ordenadas alfabéticamente"""
    try:
        query = text("""
            SELECT id_empresa, nombre_empresa, plazo_credito_dias,
                   numero_cuenta_bancaria, banco, titular_empresa, numero_telefono
            FROM empresas
            ORDER BY nombre_empresa ASC
        """)
        rows = db.execute(query).fetchall()
        result = []
        for r in rows:
            result.append({
                "id_empresa": r.id_empresa,
                "nombre_empresa": r.nombre_empresa,
                "plazo_credito_dias": r.plazo_credito_dias,
                "numero_cuenta_bancaria": r.numero_cuenta_bancaria,
                "titular_empresa": r.titular_empresa,
                "numero_telefono": r.numero_telefono,
                "banco": r.banco
            })
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{id_empresa}", response_model=Dict)
def obtener_empresa(id_empresa: int, db=Depends(get_db), user: dict = Depends(get_current_user)):
    try:
        print(f"🔍 Buscando empresa con ID: {id_empresa}")
        
        query = text("""
            SELECT id_empresa, nombre_empresa, plazo_credito_dias,
                   numero_cuenta_bancaria, banco, titular_empresa, numero_telefono
            FROM empresas
            WHERE id_empresa = :id_empresa
        """)
        
        result = db.execute(query, {"id_empresa": id_empresa})
        row = result.fetchone()
        
        print(f"📊 Tipo de resultado: {type(result)}")
        print(f"📊 Tipo de row: {type(row)}")
        
        if not row:
            print(f"❌ No se encontró empresa con ID {id_empresa}")
            raise HTTPException(status_code=404, detail="Empresa no encontrada")
        
        # DIFERENTES FORMAS DE OBTENER LOS DATOS
        print("\n=== MÉTODO 1: Acceso por índice ==")
        print(f"row[0] (id_empresa): {row[0] if row else 'N/A'}")
        print(f"row[1] (nombre_empresa): {row[1] if row else 'N/A'}")
        
        print("\n=== MÉTODO 2: Acceso por nombre de columna ==")
        print(f"row.id_empresa: {row.id_empresa if hasattr(row, 'id_empresa') else 'No tiene atributo'}")
        print(f"row.nombre_empresa: {row.nombre_empresa if hasattr(row, 'nombre_empresa') else 'No tiene atributo'}")
        
        print("\n=== MÉTODO 3: Usando _mapping ==")
        if hasattr(row, '_mapping'):
            print(f"row._mapping: {row._mapping}")
            print(f"Claves en _mapping: {list(row._mapping.keys())}")
        
        print("\n=== MÉTODO 4: Intentar dict() ==")
        try:
            empresa_dict = dict(row)
            print(f"dict(row): {empresa_dict}")
            print(f"Claves: {list(empresa_dict.keys())}")
        except Exception as e:
            print(f"Error con dict(row): {e}")
        
        print("\n=== MÉTODO 5: Usar row._asdict() si existe ==")
        if hasattr(row, '_asdict'):
            empresa_dict = row._asdict()
            print(f"row._asdict(): {empresa_dict}")
        
        # DECIDIR QUÉ MÉTODO USAR PARA RETORNAR
        if hasattr(row, '_mapping'):
            empresa_dict = dict(row._mapping)
        elif hasattr(row, '_asdict'):
            empresa_dict = row._asdict()
        else:
            # Intentar construir manualmente
            empresa_dict = {
                "id_empresa": row[0],
                "nombre_empresa": row[1],
                "plazo_credito_dias": row[2],
                "numero_cuenta_bancaria": row[3],
                "banco": row[4],
                "titular_empresa": row[5],
                "numero_telefono": row[6]
            }
        
        print(f"\n✅ Retornando: {empresa_dict}")
        return empresa_dict
        
    except Exception as e:
        print(f"💥 Error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")
@router.post("/")
def crear_empresa(payload: EmpresaBase, db=Depends(get_db), user: dict = Depends(get_current_user)):
    try:
        query = text("""
            INSERT INTO empresas (nombre_empresa, plazo_credito_dias, numero_cuenta_bancaria, banco, titular_empresa, numero_telefono)
            VALUES (:nombre_empresa, :plazo_credito_dias, :numero_cuenta_bancaria, :banco, :titular_empresa, :numero_telefono)
        """)
        db.execute(query, payload.model_dump())
        db.commit()
        return {"ok": True, "message": "Empresa creada correctamente"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{id_empresa}")
def actualizar_empresa(id_empresa: int, payload: EmpresaBase, db=Depends(get_db), user: dict = Depends(get_current_user)):
    try:
        query = text("""
            UPDATE empresas
            SET nombre_empresa = :nombre_empresa,
                plazo_credito_dias = :plazo_credito_dias,
                numero_cuenta_bancaria = :numero_cuenta_bancaria,
                banco = :banco,
                titular_empresa = :titular_empresa,
                numero_telefono = :numero_telefono
            WHERE id_empresa = :id_empresa
        """)
        params = payload.model_dump()
        params["id_empresa"] = id_empresa
        db.execute(query, params)
        db.commit()
        return {"ok": True, "message": "Empresa actualizada"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{id_empresa}")
def eliminar_empresa(id_empresa: int, db=Depends(get_db), user: dict = Depends(get_current_user)):
    try:
        ref = db.execute(text("SELECT 1 FROM operadores WHERE id_empresa = :id LIMIT 1"), {"id": id_empresa}).fetchone()
        if ref:
            raise HTTPException(status_code=400, detail="No se puede eliminar: hay operadores vinculados a esta empresa")

        db.execute(text("DELETE FROM empresas WHERE id_empresa = :id"), {"id": id_empresa})
        db.commit()
        return {"ok": True, "message": "Empresa eliminada"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
