from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List
from ..db import get_db
from ..deps import role_required  # RBAC

router = APIRouter(prefix="/api", tags=["lugares"])
TABLE = "lugares"

# -------- Helpers --------
def get_cols(db: Session) -> List[str]:
    q = text("""
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME = :t
        ORDER BY ORDINAL_POSITION
    """)
    return [r[0] for r in db.execute(q, {"t": TABLE}).all()]

def col_exists(cols: List[str], name: str) -> bool:
    return name in cols


# -------- Listar lugares (admin/supervisor) --------
@router.get(
    "/lugares",
    dependencies=[Depends(role_required("admin", "supervisor"))],
)
def list_lugares(db: Session = Depends(get_db)):
    cols = get_cols(db)

    # Campos base que necesitas
    select_parts = [
        "lugares_id AS id",
        "lugares_nombre AS nombre",
        "lugares_tipoLugar AS tipo",
    ]

    sql = text(f"""
        SELECT {', '.join(select_parts)}
        FROM {TABLE}
        ORDER BY lugares_nombre
    """)

    rows = db.execute(sql).mappings().all()
    return {"items": [dict(r) for r in rows]}