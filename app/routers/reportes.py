# ------------------------------------------------------------
# PARCHE DE OBTENCIÓN: fallback y filtrado local por fecha
# ------------------------------------------------------------
from datetime import datetime, date
from typing import Iterable, Optional, Tuple, List, Dict, Any
import urllib.parse

# Intenta varias llaves típicas donde suele venir la fecha
_DATE_KEYS_DEFAULT = (
    "fecha", "fecha_carga", "fecha_registro", "date", "created_at",
    "createdAt", "f_carga", "f_fecha"
)

def _parse_date_any(s: str) -> Optional[date]:
    """Convierte '2025-08-18' o '18/08/2025' a date. Devuelve None si falla."""
    if not s or not isinstance(s, str):
        return None
    s = s.strip()
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%Y/%m/%d", "%d-%m-%Y"):
        try:
            return datetime.strptime(s, fmt).date()
        except Exception:
            pass
    return None

def _row_date(row: Dict[str, Any], extra_keys: Iterable[str] = ()) -> Optional[date]:
    """Regresa la fecha de una fila buscando en varias llaves."""
    for key in list(extra_keys) + list(_DATE_KEYS_DEFAULT):
        v = row.get(key)
        if isinstance(v, (str,)):
            d = _parse_date_any(v)
            if d:
                return d
    # Si la fecha viene embebida en un subobjeto (raro, pero pasa)
    for key, v in row.items():
        if isinstance(v, dict):
            d = _row_date(v, extra_keys=extra_keys)
            if d:
                return d
    return None

def _local_filter_by_period(rows: List[Dict[str, Any]],
                            dfrom: date,
                            dto: date,
                            extra_date_keys: Iterable[str] = ()) -> List[Dict[str, Any]]:
    """Filtra filas por rango [dfrom, dto] usando la fecha detectada en cada fila."""
    out: List[Dict[str, Any]] = []
    for r in rows:
        dr = _row_date(r, extra_keys=extra_date_keys)
        if dr and dfrom <= dr <= dto:
            out.append(r)
    return out

def _extract_rows_from_payload(status: int, data: Any) -> List[Dict[str, Any]]:
    """Acepta list directo o busca listas dentro de dicts comunes (data, rows, items, cargas…)."""
    rows: List[Dict[str, Any]] = []
    if status == 200:
        if isinstance(data, list):
            rows = [x for x in data if isinstance(x, dict)]
        elif isinstance(data, dict):
            for key in ("data", "rows", "items", "cargas", "records", "result", "lista"):
                v = data.get(key)
                if isinstance(v, list):
                    rows = [x for x in v if isinstance(x, dict)]
                    if rows:
                        break
            if not rows:
                # como último recurso: primera lista que encuentre
                for v in data.values():
                    if isinstance(v, list):
                        rows = [x for x in v if isinstance(x, dict)]
                        if rows:
                            break
    return rows

def http_get_json(url: str, timeout: float = 25.0) -> Tuple[int, Any]:
    """(Dejas tu versión actual si ya la tienes así)"""
    import json, urllib.request
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            code = resp.getcode()
            raw = resp.read()
            try:
                data = json.loads(raw.decode("utf-8"))
            except Exception:
                data = raw.decode("utf-8", errors="ignore")
            return code, data
    except Exception as e:
        return 599, {"error": str(e), "url": url}

def _build_url(base: str, **params) -> str:
    qs = urllib.parse.urlencode({k: v for k, v in params.items() if v is not None})
    return f"{base}?{qs}" if qs else base

def fetch_rows(kind: str, period: Dict[str, date]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Obtiene filas del backend intentando varias rutas/parámetros.
    Si no hay datos, cae a pedir sin filtros y filtra localmente por fecha.
    """
    base = "/api/cargas" if kind == "cargas" else "/api/descargas"
    dfrom, dto = period["from"], period["to"]

    attempts: List[Dict[str, Any]] = []
    collected: List[Dict[str, Any]] = []

    # 1) Intenta variantes de parámetros de fecha comunes (por si tu backend los soporta)
    param_variants = [
        {"from": dfrom.isoformat(), "to": dto.isoformat(), "limit": 100000},
        {"fecha_desde": dfrom.isoformat(), "fecha_hasta": dto.isoformat(), "limit": 100000},
        {"desde": dfrom.isoformat(), "hasta": dto.isoformat(), "limit": 100000},
        {"fechaini": dfrom.isoformat(), "fechafin": dto.isoformat(), "limit": 100000},
        {"start_date": dfrom.isoformat(), "end_date": dto.isoformat(), "limit": 100000},
        {"date_from": dfrom.isoformat(), "date_to": dto.isoformat(), "limit": 100000},
        {"inicio": dfrom.isoformat(), "fin": dto.isoformat(), "limit": 100000},
        {"start": dfrom.isoformat(), "end": dto.isoformat(), "limit": 100000},
        # d/m/Y por si el backend espera ese formato
        {"from": dfrom.strftime("%d/%m/%Y"), "to": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"fecha_desde": dfrom.strftime("%d/%m/%Y"), "fecha_hasta": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"desde": dfrom.strftime("%d/%m/%Y"), "hasta": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"fechaini": dfrom.strftime("%d/%m/%Y"), "fechafin": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"start_date": dfrom.strftime("%d/%m/%Y"), "end_date": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"date_from": dfrom.strftime("%d/%m/%Y"), "date_to": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"inicio": dfrom.strftime("%d/%m/%Y"), "fin": dto.strftime("%d/%m/%Y"), "limit": 100000},
        {"start": dfrom.strftime("%d/%m/%Y"), "end": dto.strftime("%d/%m/%Y"), "limit": 100000},
        # “día” exacto
        {"fecha": dfrom.isoformat(), "limit": 100000},
        {"date": dfrom.isoformat(), "limit": 100000},
        {"day": dfrom.isoformat(), "limit": 100000},
    ]

    for params in param_variants:
        url = _build_url(base, **params)
        st, payload = http_get_json(url)
        rows = _extract_rows_from_payload(st, payload)
        attempts.append({"url": url, "status": st, "count": len(rows)})
        if rows:
            collected = rows
            break

    # 2) Si no se obtuvo nada, pedir TODO y filtrar localmente
    if not collected:
        # varias rutas que hemos visto en backends
        bulk_urls = [
            _build_url(base, limit=100000),
            _build_url(base + "/list", limit=100000),
            _build_url(base + "/range", limit=100000),
            _build_url(base + "/filtrar", limit=100000),
            _build_url(base + "/dia", limit=100000),
        ]
        # extras por si defines env REPORTS_EXTRA_..._URLS
        import os
        extra = os.getenv("REPORTS_EXTRA_CARGAS_URLS" if kind == "cargas" else "REPORTS_EXTRA_DESCARGAS_URLS", "")
        for frag in [x.strip() for x in extra.split(",") if x.strip()]:
            bulk_urls.append(_build_url(frag if frag.startswith("/") else ("/" + frag), limit=100000))

        raw_all: List[Dict[str, Any]] = []
        for url in bulk_urls:
            st, payload = http_get_json(url)
            rows = _extract_rows_from_payload(st, payload)
            attempts.append({"url": url, "status": st, "count": len(rows)})
            if rows:
                raw_all = rows
                break

        if raw_all:
            # filtra por periodo usando claves de fecha conocidas
            collected = _local_filter_by_period(raw_all, dfrom, dto)

    meta = {
        "ok": True,
        "source": "http_internal",
        "attempts": attempts,
        "picked": None,
        "rows": len(collected),
        "error": None,
        "local_filter": {"applied": bool(not attempts or (attempts and attempts[-1]["count"] == 0))}
    }
    return collected, meta
