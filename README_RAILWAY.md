# Deploy a Railway
1) Sube este folder a GitHub.
2) En Railway: New Project → Deploy from GitHub → selecciona este repo.
3) En Variables (Settings → Variables):
   - DB_URL = mysql+pymysql://USUARIO:CONTRASENA@HOST:PUERTO/BASE?charset=utf8mb4
   - (opcional) ALLOWED_ORIGINS = *
4) Deploy. Railway pondrá tu app en https://<tu-subdominio>.up.railway.app
5) Prueba: https://<tu-subdominio>.up.railway.app/api/health debe devolver {"ok": true}.

## MySQL en Railway
- New → Database → MySQL → espera a que se aprovisione.
- En la pestaña Connect verás HOST, USER, PASSWORD, PORT y DATABASE.
- Forma un DB_URL así:
  mysql+pymysql://USER:PASSWORD@HOST:PORT/DATABASE?charset=utf8mb4
