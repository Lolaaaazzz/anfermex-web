# anfermex-web
FastAPI + web estática para ANFERMEX (deploy en Railway)

## Smoke Tests — ANFERMEX Web

### 1) Salud / versión
# Navegador:
https://<tu-subdominio>.up.railway.app/healthz
https://<tu-subdominio>.up.railway.app/api/reportes/version

# PowerShell:
curl https://<tu-subdominio>.up.railway.app/healthz
curl https://<tu-subdominio>.up.railway.app/api/reportes/version

# Bash:
curl -sS https://<tu-subdominio>.up.railway.app/healthz | jq
curl -sS https://<tu-subdominio>.up.railway.app/api/reportes/version | jq


### 2) Login (opcional para probar flujo UI)
# Desde el login web normal en / (front), o vía API:
# Reemplaza usuario/contraseña por los reales de tu BD
curl -sS -X POST \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' \
  https://<tu-subdominio>.up.railway.app/api/auth/login


### 3) Diagnóstico de datos (sin PDF)
# Confirma que hay filas (ajusta fechas a tu rango con datos)
# Descargas:
https://<tu-subdominio>.up.railway.app/api/reportes/diag?kind=descargas&period=custom&from=2025-09-01&to=2025-09-10

# Cargas:
https://<tu-subdominio>.up.railway.app/api/reportes/diag?kind=cargas&period=custom&from=2025-09-01&to=2025-09-10


### 4) Generar PDF (abre en el navegador)
# Descargas - semana actual:
https://<tu-subdominio>.up.railway.app/api/reportes/descargas/pdf?period=week

# Cargas - rango personalizado:
https://<tu-subdominio>.up.railway.app/api/reportes/cargas/pdf?period=custom&from=2025-09-01&to=2025-09-10

