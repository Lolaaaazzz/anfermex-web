# app/routers/reportes.py
from io import BytesIO
from datetime import datetime, date
from typing import Optional, List, Dict, Any, Callable

from fastapi import APIRouter, Depends, Query, Response, HTTPException
from reportlab.lib.pagesizes import LETTER, landscape
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet

from app.db import get_db  # <- tu dep de DB (como ya la usas en el resto)

router = APIRouter(prefix="/api/reportes", tags=["reportes"])


# ========= Helpers =========
def _parse_date(s: Optional[str]) -> Optional[date]:
  if not s:
    return None
  try:
    return datetime.strptime(s, "%Y-%m-%d").date()
  except Exception:
    return None

def _fmt_hora(val) -> str:
  if val in (None, ""):
    return ""
  try:
    n = int(val)
    # segundos
    if 0 <= n <= 86400:
      hh = n // 3600
      mm = (n % 3600) // 60
      return f"{hh:02d}:{mm:02d}"
    # HHMMSS/HHMM sin ceros
    s = str(n).rjust(6, "0")
    return f"{s[:2]}:{s[2:4]}"
  except Exception:
    # ya viene “hh:mm”
    return str(val)[:5]

def _header(title: str, subtitle: str):
  styles = getSampleStyleSheet()
  return [
    Paragraph(f"<b>{title}</b>", styles["Title"]),
    Paragraph(subtitle, styles["Normal"]),
    Spacer(1, 12),
  ]

def _build_pdf(elements) -> bytes:
  buff = BytesIO()
  doc = SimpleDocTemplate(
    buff,
    pagesize=landscape(LETTER),
    leftMargin=20, rightMargin=20, topMargin=16, bottomMargin=16,
    title="Reporte",
  )
  doc.build(elements)
  pdf = buff.getvalue()
  buff.close()
  return pdf


# ========= Adaptadores de datos =========
# Intentamos reutilizar tus funciones de lista (si existen).
# Si en tu proyecto se llaman distinto, dime los nombres y lo ajusto.
def _get_loader(module_name: str, func_name: str) -> Optional[Callable]:
  try:
    mod = __import__(module_name, fromlist=[func_name])
    return getattr(mod, func_name)
  except Exception:
    return None

def _query_cargas(db, dfrom: Optional[date], dto: Optional[date]) -> List[Dict[str, Any]]:
  # 1) Usa función existente si la tienes
  for cand in [("app.routers.cargas", "list_cargas"),
               ("app.routers.cargas", "get_list"),
               ("app.routers.cargas", "listar")]:
    f = _get_loader(*cand)
    if f:
      return f(db=db, date_from=dfrom, date_to=dto)  # firma esperada

  # 2) Fallback SQL genérico (ajusta nombres si difieren)
  try:
    cur = db.cursor(dictionary=True)
    sql = "SELECT * FROM cargas WHERE 1=1"
    params = []
    if dfrom:
      sql += " AND fecha >= %s"; params.append(dfrom)
    if dto:
      sql += " AND fecha <= %s"; params.append(dto)
    sql += " ORDER BY fecha, folio"
    cur.execute(sql, params)
    rows = cur.fetchall()
    cur.close()
    return rows
  except Exception as e:
    raise HTTPException(status_code=500, detail=f"No se pudieron obtener cargas: {e}")

def _query_descargas(db, dfrom: Optional[date], dto: Optional[date]) -> List[Dict[str, Any]]:
  for cand in [("app.routers.descargas", "list_descargas"),
               ("app.routers.descargas", "get_list"),
               ("app.routers.descargas", "listar")]:
    f = _get_loader(*cand)
    if f:
      return f(db=db, date_from=dfrom, date_to=dto)

  try:
    cur = db.cursor(dictionary=True)
    sql = "SELECT * FROM descargas WHERE 1=1"
    params = []
    if dfrom:
      sql += " AND fecha >= %s"; params.append(dfrom)
    if dto:
      sql += " AND fecha <= %s"; params.append(dto)
    sql += " ORDER BY fecha, folio"
    cur.execute(sql, params)
    rows = cur.fetchall()
    cur.close()
    return rows
  except Exception as e:
    raise HTTPException(status_code=500, detail=f"No se pudieron obtener descargas: {e}")


# ========= Endpoints =========
@router.get("/cargas/pdf")
def pdf_cargas(
  response: Response,
  db = Depends(get_db),
  from_: Optional[str] = Query(None, alias="from"),
  to_: Optional[str]   = Query(None, alias="to"),
):
  dfrom, dto = _parse_date(from_), _parse_date(to_)
  rows = _query_cargas(db, dfrom, dto)

  elements = []
  elements += _header("Reporte de Cargas", f"Rango: {dfrom or '—'} a {dto or '—'}")

  data = [["ID", "Folio", "Fecha", "Hora", "Operador", "Tracto", "G1", "G2", "M³", "Destino"]]
  for r in rows:
    data.append([
      r.get("id") or r.get("id_carga"),
      r.get("folio") or r.get("id_folio"),
      r.get("fecha") or r.get("date"),
      _fmt_hora(r.get("hora") or r.get("time")),
      r.get("operador") or r.get("nombre_operador") or "",
      r.get("placas_tracto") or r.get("placas_tractocamion") or "",
      r.get("gondola1") or r.get("placas_gondola1") or "",
      r.get("gondola2") or r.get("placas_gondola2") or "",
      r.get("m3_cargados") or r.get("m3_mina") or r.get("m3") or "",
      r.get("destino") or r.get("ubicacion") or "",
    ])

  tbl = Table(data, repeatRows=1)
  tbl.setStyle(TableStyle([
    ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#0e2a47")),
    ("TEXTCOLOR",  (0,0), (-1,0), colors.white),
    ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
    ("FONTSIZE",   (0,0), (-1,0), 10),
    ("GRID",       (0,0), (-1,-1), 0.25, colors.HexColor("#1f3b57")),
    ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
    ("ALIGN", (-2,1), (-2,-1), "RIGHT"),
  ]))
  elements.append(tbl)

  pdf = _build_pdf(elements)
  response.headers["Content-Disposition"] = 'inline; filename="cargas.pdf"'
  response.media_type = "application/pdf"
  return pdf


@router.get("/descargas/pdf")
def pdf_descargas(
  response: Response,
  db = Depends(get_db),
  from_: Optional[str] = Query(None, alias="from"),
  to_: Optional[str]   = Query(None, alias="to"),
):
  dfrom, dto = _parse_date(from_), _parse_date(to_)
  rows = _query_descargas(db, dfrom, dto)

  elements = []
  elements += _header("Reporte de Descargas", f"Rango: {dfrom or '—'} a {dto or '—'}")

  data = [["ID", "Folio", "Fecha", "Operador", "M³ mina", "M³ G1", "M³ G2", "TOTAL", "DIF", "Ticket G1", "Ticket G2"]]
  for r in rows:
    m1 = float(r.get("m3_desc_g1") or r.get("m3_g1") or 0)
    m2 = float(r.get("m3_desc_g2") or r.get("m3_g2") or 0)
    total = round(m1 + m2, 2)
    mmina = float(r.get("m3_mina") or r.get("m3_cargados") or 0)
    dif = round(total - mmina, 2)

    data.append([
      r.get("id") or r.get("id_descarga"),
      r.get("folio") or r.get("id_folio"),
      r.get("fecha") or r.get("date"),
      (r.get("operador") or r.get("nombre_operador") or "").split("|")[0].strip(),
      mmina, m1, m2, total, dif,
      r.get("ticket_g1") or r.get("g1_ticket") or "",
      r.get("ticket_g2") or r.get("g2_ticket") or "",
    ])

  tbl = Table(data, repeatRows=1)
  tbl.setStyle(TableStyle([
    ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#0e2a47")),
    ("TEXTCOLOR",  (0,0), (-1,0), colors.white),
    ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
    ("FONTSIZE",   (0,0), (-1,0), 10),
    ("GRID",       (0,0), (-1,-1), 0.25, colors.HexColor("#1f3b57")),
    ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.whitesmoke, colors.HexColor("#eef3f8")]),
    ("ALIGN", (4,1), (8,-1), "RIGHT"),
  ]))
  elements.append(tbl)

  pdf = _build_pdf(elements)
  response.headers["Content-Disposition"] = 'inline; filename="descargas.pdf"'
  response.media_type = "application/pdf"
  return pdf
