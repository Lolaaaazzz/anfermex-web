// ===== ANFERMEX — UI + API + Login + Altas + Autorrelleno + Escáner =====

// Mini DOM helpers
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

// ---------- Token helpers ----------
const TOKEN_KEY = "anf_token";
function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } }
function setToken(t) { try { localStorage.setItem(TOKEN_KEY, t || ""); } catch {} }
function clearToken() { try { localStorage.removeItem(TOKEN_KEY); } catch {} }

// ---------- Toasts ----------
(function ensureToastHost() {
  if (!$("#toast-host")) {
    const d = document.createElement("div");
    d.id = "toast-host";
    d.style.position = "fixed";
    d.style.top = "16px";
    d.style.right = "16px";
    d.style.zIndex = "9999";
    d.style.display = "grid";
    d.style.gap = "8px";
    document.body.appendChild(d);
  }
})();
function toast(msg, type = "info", timeout = 3000) {
  const host = $("#toast-host");
  const box = document.createElement("div");
  box.textContent = msg;
  box.style.padding = "10px 14px";
  box.style.borderRadius = "10px";
  box.style.boxShadow = "0 6px 20px rgba(0,0,0,.25)";
  box.style.font = "14px/1.3 system-ui,Segoe UI,Roboto,Arial,sans-serif";
  box.style.color = "#fff";
  box.style.background = (
    type === "ok"   ? "#10b981" :
    type === "warn" ? "#f59e0b" :
    type === "bad"  ? "#ef4444" :
                      "#3b82f6"
  );
  host.appendChild(box);
  setTimeout(() => { box.style.opacity = "0"; box.style.transform = "translateY(-6px)"; }, timeout);
  setTimeout(() => box.remove(), timeout + 400);
}

// ---------- Loader ----------
let __loader = null;
function loading(on = true, text = "Procesando...") {
  if (on) {
    if (__loader) return;
    const d = document.createElement("div");
    d.id = "global-loader";
    d.style.position = "fixed";
    d.style.inset = "0";
    d.style.background = "rgba(0,0,0,.25)";
    d.style.display = "grid";
    d.style.placeItems = "center";
    d.style.zIndex = "9998";
    d.innerHTML = `
      <div style="background:#0b1422;color:#fff;padding:14px 18px;border-radius:12px;min-width:220px;text-align:center">
        <div style="font-weight:700;margin-bottom:6px">ANFERMEX</div>
        <div style="opacity:.85">${text}</div>
      </div>`;
    document.body.appendChild(d);
    __loader = d;
  } else {
    if (__loader) { __loader.remove(); __loader = null; }
  }
}

// ---------- API wrapper ----------
// Auto-usa el token guardado, y permite override con {token}
async function api(path, { method = "GET", body = null, token = undefined, headers = {} } = {}) {
  const opts = { method, headers: { "Accept": "application/json", ...headers } };
  const authToken = (token === undefined) ? getToken() : token;
  if (authToken) opts.headers["Authorization"] = `Bearer ${authToken}`;
  if (body != null) { opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(body); }
  let res;
  try { res = await fetch(path, opts); }
  catch { throw new Error("No se pudo conectar con el servidor."); }
  const ctype = res.headers.get("content-type") || "";
  if (!res.ok) {
    let detail = res.statusText;
    if (ctype.includes("application/json")) {
      try { const j = await res.json(); detail = j.detail || j.error || detail; } catch {}
    } else {
      try { detail = await res.text(); } catch {}
    }
    const err = new Error(detail); err.status = res.status; throw err;
  }
  if (ctype.includes("application/json")) return res.json();
  return res; // PDF u otros
}

// ---------- Validadores ----------
const v = {
  required: (val) => (val != null && String(val).trim() !== "") || "Campo requerido",
  number:   (val) => (/^-?\d+(\.\d+)?$/.test(String(val)) || "Solo números"),
};

// ================== LOGIN ==================
async function handleLogin(e) {
  e?.preventDefault?.();
  const user = $("#login-username")?.value ?? "";
  const pass = $("#login-password")?.value ?? "";

  for (const [name, val, checks] of [
    ["Usuario", user, [v.required]],
    ["Contraseña", pass, [v.required]],
  ]) {
    for (const check of checks) {
      const ok = check(val);
      if (ok !== true) { toast(`${name}: ${ok}`, "bad"); return; }
    }
  }

  loading(true, "Validando credenciales...");
  try {
    // Intentamos soportar formatos comunes de payload
    const payload = { username: user, password: pass };
    const r = await api("/api/auth/login", { method: "POST", body: payload, token: "" }); // sin token
    // Intentamos descubrir el token en varias claves típicas
    const token = r?.access_token || r?.token || r?.jwt || r?.data?.token;
    if (!token) throw new Error("No se recibió token. Revisa la respuesta de /api/auth/login.");
    setToken(token);
    toast("Acceso concedido ✅", "ok");
    // Redirige al dashboard
    window.location.href = "/app/static/dashboard.html";
  } catch (err) {
    toast(`Login fallido: ${err.message}`, "bad");
    clearToken();
  } finally {
    loading(false);
  }
}

function bindLoginUI() {
  const form = $("#login-form");
  if (!form) return;
  form.addEventListener("submit", handleLogin);
  $("#login-btn")?.addEventListener("click", handleLogin);
  // Si ya hay token, puedes saltarte login:
  // if (getToken()) window.location.href = "/app/static/dashboard.html";
}

// ================== ALTAS (Dashboard) ==================
async function crearCarga(e) {
  e?.preventDefault?.();
  const folio   = $("#alta-carga-folio")?.value ?? "";
  const fecha   = $("#alta-carga-fecha")?.value ?? "";
  const idOper  = $("#alta-carga-idoperador")?.value ?? "";
  const destino = $("#alta-carga-destino")?.value ?? "";
  const m3      = $("#alta-carga-m3")?.value ?? "";

  for (const [name, val, checks] of [
    ["Folio", folio,   [v.required]],
    ["Fecha", fecha,   [v.required]],
    ["Operador", idOper,[v.required]],
    ["M3", m3,         [v.required, v.number]],
  ]) {
    for (const check of checks) {
      const ok = check(val);
      if (ok !== true) { toast(`${name}: ${ok}`, "bad"); return; }
    }
  }

  loading(true, "Registrando carga...");
  try {
    const payload = { folio, fecha, id_operador: Number(idOper), destino, m3: Number(m3) };
    await api("/api/cargas", { method: "POST", body: payload });
    toast("Carga creada ✅", "ok");
    (e?.target?.reset?.())?.();
  } catch (err) {
    toast(`Error: ${err.message}`, "bad");
  } finally {
    loading(false);
  }
}

async function crearDescarga(e) {
  e?.preventDefault?.();
  const idCarga = $("#alta-descarga-idcarga")?.value ?? "";
  const fecha   = $("#alta-descarga-fecha")?.value ?? "";
  const m3g1    = $("#alta-descarga-m3g1")?.value ?? "0";
  const m3g2    = $("#alta-descarga-m3g2")?.value ?? "0";
  const t1      = $("#alta-descarga-ticket1")?.value ?? "";
  const t2      = $("#alta-descarga-ticket2")?.value ?? "";

  for (const [name, val, checks] of [
    ["ID Carga", idCarga, [v.required, v.number]],
    ["Fecha",    fecha,   [v.required]],
  ]) {
    for (const check of checks) {
      const ok = check(val);
      if (ok !== true) { toast(`${name}: ${ok}`, "bad"); return; }
    }
  }

  loading(true, "Registrando descarga...");
  try {
    const payload = { id_carga: Number(idCarga), fecha, m3_g1: Number(m3g1||0), m3_g2: Number(m3g2||0), ticket_g1: t1, ticket_g2: t2 };
    await api("/api/descargas", { method: "POST", body: payload });
    toast("Descarga creada ✅", "ok");
    (e?.target?.reset?.())?.();
  } catch (err) {
    toast(`Error: ${err.message}`, "bad");
  } finally {
    loading(false);
  }
}

async function crearOperador(e) {
  e?.preventDefault?.();
  const id       = $("#alta-op-id")?.value ?? "";
  const nombre   = $("#alta-op-nombre")?.value ?? "";
  const tel      = $("#alta-op-tel")?.value ?? "";
  const empresa  = $("#alta-op-empresa")?.value ?? "";
  const tracto   = $("#alta-op-tracto")?.value ?? "";
  const g1       = $("#alta-op-g1")?.value ?? "";
  const g2       = $("#alta-op-g2")?.value ?? "";

  for (const [name, val, checks] of [
    ["Número de operador", id, [v.required, v.number]],
    ["Nombre",             nombre, [v.required]],
  ]) {
    for (const check of checks) {
      const ok = check(val);
      if (ok !== true) { toast(`${name}: ${ok}`, "bad"); return; }
    }
  }

  loading(true, "Creando operador...");
  try {
    const payload = { id: Number(id), nombre, telefono: tel, id_empresa: empresa ? Number(empresa) : null, placas_tracto: tracto, g1, g2 };
    await api("/api/operadores", { method: "POST", body: payload });
    toast("Operador creado ✅", "ok");
    (e?.target?.reset?.())?.();
  } catch (err) {
    toast(`Error: ${err.message}`, "bad");
  } finally {
    loading(false);
  }
}

async function crearEmpresa(e) {
  e?.preventDefault?.();
  const nombre = $("#alta-empr-nombre")?.value ?? "";
  const plazo  = $("#alta-empr-plazo")?.value ?? "";
  const cuenta = $("#alta-empr-cuenta")?.value ?? "";
  const banco  = $("#alta-empr-banco")?.value ?? "";

  for (const [name, val, checks] of [
    ["Nombre", nombre, [v.required]],
  ]) {
    for (const check of checks) {
      const ok = check(val);
      if (ok !== true) { toast(`${name}: ${ok}`, "bad"); return; }
    }
  }

  loading(true, "Creando empresa...");
  try {
    const payload = { nombre, plazo: plazo ? Number(plazo) : null, cuenta, banco };
    await api("/api/empresas", { method: "POST", body: payload });
    toast("Empresa creada ✅", "ok");
    (e?.target?.reset?.())?.();
  } catch (err) {
    toast(`Error: ${err.message}`, "bad");
  } finally {
    loading(false);
  }
}

// ---------- Autorrelleno Descargas por ID Carga ----------
async function autorrellenoDescargaPorIDCarga() {
  const idCarga = $("#alta-descarga-idcarga")?.value ?? "";
  if (!/^\d+$/.test(idCarga)) return;
  loading(true, "Buscando carga...");
  try {
    const r = await api(`/api/cargas/${idCarga}`);
    $("#alta-descarga-fecha") && ($("#alta-descarga-fecha").value = (r.fecha || "").slice(0,10));
    $("#alta-descarga-ticket1") && ($("#alta-descarga-ticket1").placeholder = `Folio ${r.folio || ""} • ${r.operador || ""}`);
    $("#alta-descarga-ticket2") && ($("#alta-descarga-ticket2").placeholder = `Destino ${r.destino || ""}`);
    toast("Datos de la carga encontrados ✅", "ok");
  } catch (err) {
    toast(`No se encontró la carga: ${err.message}`, "warn");
  } finally {
    loading(false);
  }
}

// ======================= MODO ESCÁNER HID (Tickets) =======================
let scanTarget = "g1"; // "g1" | "g2"
function setScanTarget(t) {
  scanTarget = t;
  const t1 = $("#alta-descarga-ticket1");
  const t2 = $("#alta-descarga-ticket2");
  if (scanTarget === "g1" && t1) { t1.focus(); toast("Escáner → Ticket G1", "info"); }
  if (scanTarget === "g2" && t2) { t2.focus(); toast("Escáner → Ticket G2", "info"); }
}
document.addEventListener("keydown", (ev) => {
  if (ev.key === "F9")  { ev.preventDefault(); setScanTarget("g1"); }
  if (ev.key === "F10") { ev.preventDefault(); setScanTarget("g2"); }
});

// Filtro rápido para entradas de escáner (limpia a dígitos al presionar Enter)
function attachScanFilter(input) {
  if (!input) return;
  let lastTime = 0, buf = "";
  input.addEventListener("keydown", (e) => {
    const now = performance.now();
    const delta = now - lastTime;
    lastTime = now;
    const isFast = delta < 12; // escáner escribe muy rápido
    if (isFast && e.key.length === 1) { buf += e.key; e.preventDefault(); return; }
    if (e.key === "Enter") {
      const raw = (buf || e.target.value || "").toString();
      e.target.value = raw.replace(/\D+/g, "");
      buf = "";
      toast("Código capturado", "ok", 1200);
    }
  });
}

// ======================= Reportes rápidos (UI) =======================
function bindReportesUI() {
  const btn = $("#rep-cargas-btn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const f = $("#rep-cargas-from")?.value || "";
    const t = $("#rep-cargas-to")?.value || "";
    if (!f || !t) { toast("Selecciona FROM y TO", "warn"); return; }
    const url = `/api/reportes/cargas/pdf?period=custom&from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}`;
    window.open(url, "_blank");
  });
}

// ======================= INIT =======================
function initANF() {
  // Si estamos en login:
  bindLoginUI();

  // Si estamos en dashboard:
  $("#form-alta-carga")?.addEventListener("submit", crearCarga);
  $("#form-alta-descarga")?.addEventListener("submit", crearDescarga);
  $("#form-alta-operador")?.addEventListener("submit", crearOperador);
  $("#form-alta-empresa")?.addEventListener("submit", crearEmpresa);

  $("#alta-descarga-idcarga")?.addEventListener("change", autorrellenoDescargaPorIDCarga);
  $("#alta-descarga-idcarga")?.addEventListener("blur", autorrellenoDescargaPorIDCarga);

  attachScanFilter($("#alta-descarga-ticket1"));
  attachScanFilter($("#alta-descarga-ticket2"));

  bindReportesUI();

  // default: G1
  setTimeout(() => setScanTarget("g1"), 300);
}
document.addEventListener("DOMContentLoaded", initANF);
