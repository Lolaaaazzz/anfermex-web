/* ===========================
   ANFERMEX • app.js (v14)
   ===========================
   - Usa window.API_BASE si está definido en el HTML (https://anfermex-web-production.up.railway.app/api)
   - Reescribe rutas /api → absolutas y fuerza HTTPS si hace falta
   - Lista Cargas / Descargas / Operadores / Empresas
   - Modal "Crear carga" con hora 24h y normalización robusta a HH:MM:SS
   - Mensajería de error visible en el modal
================================ */

// ---------- API base + harden ----------
(function harden() {
  const base = (window.API_BASE || "/api").replace(/\/+$/, "");
  const apiAbs = new URL(base, location.href);
  const apiHost = apiAbs.host;

  function fixUrl(u) {
    try {
      const url = new URL(u, location.href);

      // Si la página es HTTPS y el API quedó en HTTP en el mismo host, forzamos HTTPS
      if (location.protocol === "https:" && url.protocol === "http:" && url.host === apiHost) {
        url.protocol = "https:";
      }

      // Si el código usa "/api/..." lo remapeamos al API_BASE absoluto
      if (url.origin === location.origin && url.pathname.startsWith("/api/")) {
        const tail = url.pathname.replace(/^\/api/, "");
        const out = new URL(apiAbs.pathname + tail + url.search + url.hash, apiAbs.origin);
        return out.toString();
      }
      return url.toString();
    } catch {
      return u;
    }
  }

  const _fetch = window.fetch;
  window.fetch = function (input, init) {
    const fixed = typeof input === "string" ? fixUrl(input) : fixUrl(input?.url || String(input));
    return _fetch(fixed, init);
  };
  const _open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u, ...r) {
    return _open.call(this, m, fixUrl(u), ...r);
  };

  window.API = base; // utilitario
  console.log("[API Harden] activo. API_BASE =", base);
})();

// ---------- Utils ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function toast(msg, type = "info", ms = 1800) {
  // Si tienes tu propio toast, úsalo:
  if (typeof window.toast === "function") {
    try { window.toast(msg, type, ms); } catch {}
    return;
  }
  console.log(`[${type}] ${msg}`);
}

async function fetchJSON(url, opts = {}) {
  const o = Object.assign({ headers: { "Accept": "application/json" } }, opts);
  if (o.body && typeof o.body !== "string") {
    o.headers["Content-Type"] = "application/json";
    o.body = JSON.stringify(o.body);
  }
  const r = await fetch(url, o);
  // Cadenas de error útiles para consola
  const text = await r.text().catch(() => "");
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!r.ok) {
    const e = new Error(`${r.status} ${r.statusText}`);
    e.status = r.status; e.data = data; e.raw = text;
    throw e;
  }
  return data ?? null;
}

// ---------- Fecha & Hora ----------
function toYMD(v) {
  if (!v) return "";
  // soporta 'dd/mm/aaaa' y 'aaaa-mm-dd'
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(v)) {
    const [dd, mm, aa] = v.split("/");
    return `${aa}-${mm}-${dd}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  // intenta parsear Date
  const d = new Date(v);
  if (isNaN(d)) return "";
  const yy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

// Hora robusta → HH:MM:SS (evita errores tipo '7320' / '6000')
function toDbTime(raw) {
  if (raw == null) return null;
  let val = String(raw).trim();

  // 1) Si ya viene con ':' tipo HH:MM o HH:MM:SS
  const m = val.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (m) {
    let hh = Math.min(23, Math.max(0, parseInt(m[1], 10)));
    let mm = Math.min(59, Math.max(0, parseInt(m[2], 10)));
    let ss = Math.min(59, Math.max(0, m[3] ? parseInt(m[3], 10) : 0));
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  }

  // 2) Limpiamos (ej: "01:40 a. m." → "0140")
  const digits = val.replace(/\D+/g, "");
  if (!digits) return null;

  // a) si parece "segundos" (pequeño), mapear
  const asNum = Number(digits);
  if (Number.isFinite(asNum) && asNum <= 86400) {
    const hh = Math.floor(asNum / 3600);
    const mm = Math.floor((asNum % 3600) / 60);
    const ss = Math.floor(asNum % 60);
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  }

  // b) HH, HHMM
  if (digits.length <= 2) {
    const hh = Math.min(23, parseInt(digits, 10));
    return `${String(hh).padStart(2, "0")}:00:00`;
  }
  if (digits.length === 3 || digits.length === 4) {
    const hh = Math.min(23, parseInt(digits.slice(0, digits.length - 2), 10));
    const mm = Math.min(59, parseInt(digits.slice(-2), 10));
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00`;
  }

  // c) HHMMSS (o más → tomamos los 6 últimos)
  const p = digits.padStart(6, "0").slice(-6);
  let hh = Math.min(23, parseInt(p.slice(0, 2), 10));
  let mm = Math.min(59, parseInt(p.slice(2, 4), 10));
  let ss = Math.min(59, parseInt(p.slice(4, 6), 10));
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

function toUiTime(val) {
  if (!val) return "";
  const full = toDbTime(val);
  return full ? full.slice(0, 5) : "";
}

// ---------- Render helpers ----------
function setTableEmpty(tbody, cols) {
  tbody.innerHTML = `<tr><td colspan="${cols}" style="text-align:center;opacity:.7">—</td></tr>`;
}

function showErrorBanner(container, msg) {
  container.innerHTML = `
    <div class="alert error" style="margin-bottom:12px">
      ${msg}
    </div>`;
}

// ---------- Cargas ----------
async function loadCargas() {
  const tbody = $("#gridCargas tbody");
  if (!tbody) return;
  setTableEmpty(tbody, 11);
  try {
    const data = await fetchJSON("/api/cargas");
    const items = data?.items || data || [];
    if (!items.length) { setTableEmpty(tbody, 11); return; }
    tbody.innerHTML = items.map(it => `
      <tr data-id="${it.id}">
        <td>${it.id ?? ""}</td>
        <td>${it.folio ?? ""}</td>
        <td>${it.fecha ?? ""}</td>
        <td>${toUiTime(it.hora ?? "")}</td>
        <td>${it.operador ?? ""}</td>
        <td>${it.placas_tracto ?? it.placas_tractocamion ?? ""}</td>
        <td>${it.gondola1 ?? it.placas_gondola1 ?? ""}</td>
        <td>${it.gondola2 ?? it.placas_gondola2 ?? ""}</td>
        <td class="num">${it.m3_cargados ?? ""}</td>
        <td>${it.destino ?? ""}</td>
        <td>
          <button class="btn btn-ghost btn-sm" data-act="edit" data-id="${it.id}">Editar</button>
          <button class="btn btn-danger btn-sm" data-act="del" data-id="${it.id}">Eliminar</button>
        </td>
      </tr>
    `).join("");
  } catch (e) {
    console.error(e);
    setTableEmpty(tbody, 11);
  }
}

function buildCargaForm() {
  const now = new Date();
  const today = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");

  return `
    <div id="formError"></div>

    <div class="grid2 gap">
      <div>
        <label>Folio</label>
        <input id="c_folio" placeholder="0001" />
      </div>
      <div>
        <label>Fecha</label>
        <input id="c_fecha" type="date" value="${toYMD(today)}" />
      </div>
    </div>

    <div class="grid2 gap">
      <div>
        <label>Hora</label>
        <div class="input-with-icon">
          <input id="c_hora" type="time" step="60" value="${hh}:${mm}" />
          <span class="icon">⏱</span>
        </div>
      </div>
      <div>
        <label>ID Operador</label>
        <input id="c_idop" inputmode="numeric" placeholder="37" />
      </div>
    </div>

    <div class="grid2 gap">
      <div>
        <label>Operador</label>
        <input id="c_operador" placeholder="Nombre del operador" />
      </div>
      <div>
        <label>Tracto</label>
        <input id="c_tracto" placeholder="Placas tracto" />
      </div>
    </div>

    <div class="grid2 gap">
      <div>
        <label>Góndola 1</label>
        <input id="c_g1" placeholder="Placas góndola 1" />
      </div>
      <div>
        <label>Góndola 2</label>
        <input id="c_g2" placeholder="Placas góndola 2 (opcional)" />
      </div>
    </div>

    <div class="grid2 gap">
      <div>
        <label>M³ cargados</label>
        <input id="c_m3" inputmode="decimal" placeholder="0" />
      </div>
      <div>
        <label>Destino</label>
        <input id="c_dest" placeholder="Destino" />
      </div>
    </div>
  `;
}

function openCargaModal() {
  const dlg = $("#modal");
  $("#modalTitle").textContent = "Crear carga";
  const body = $("#modalBody");
  body.innerHTML = buildCargaForm();

  // Botón guardar → manejado aquí para poder validar
  const ok = $("#modalOk");
  ok.onclick = async (ev) => {
    ev.preventDefault();
    await saveCarga();
  };

  if (dlg && dlg.showModal) dlg.showModal();
}

async function saveCarga() {
  const errBox = $("#formError");
  errBox.innerHTML = "";

  // Leer inputs
  const folio = $("#c_folio")?.value?.trim() || null;
  const fecha = toYMD($("#c_fecha")?.value);
  const hora  = toDbTime($("#c_hora")?.value);
  const idop  = $("#c_idop")?.value?.trim();
  const operador = $("#c_operador")?.value?.trim() || null;
  const tracto   = $("#c_tracto")?.value?.trim() || null;
  const g1 = $("#c_g1")?.value?.trim() || null;
  const g2 = $("#c_g2")?.value?.trim() || null;
  const m3 = $("#c_m3")?.value?.trim();
  const dest = $("#c_dest")?.value?.trim() || null;

  // Validaciones mínimas (evita 422/500 del backend)
  if (!folio) { showErrorBanner(errBox, "El folio es obligatorio."); return; }
  if (!fecha) { showErrorBanner(errBox, "La fecha es obligatoria."); return; }
  if (!hora)  { showErrorBanner(errBox, "La hora es obligatoria."); return; }
  if (!idop || isNaN(Number(idop))) { showErrorBanner(errBox, "ID Operador inválido."); return; }
  const m3num = Number(m3 ?? "0");
  if (!Number.isFinite(m3num) || m3num < 0) { showErrorBanner(errBox, "M³ cargados inválido."); return; }

  // Payload que espera el backend (nombres alineados a tu cargas.py)
  const payload = {
    folio: String(folio),
    fecha: fecha,                  // YYYY-MM-DD
    hora: hora,                    // HH:MM:SS
    id_operador: Number(idop),
    operador: operador,            // nombre_operador (puede ser null)
    placas_tractocamion: tracto,
    placas_gondola1: g1,
    placas_gondola2: g2,
    destino: dest,
    m3_cargados: m3num
  };

  try {
    await fetchJSON("/api/cargas", { method: "POST", body: payload });
    toast("Carga guardada", "success");
    $("#modal")?.close();
    await loadCargas();
  } catch (e) {
    console.error("POST /api/cargas", e);
    const detail = e?.data?.detail || e?.raw || e.message || "Error desconocido";
    showErrorBanner(errBox, String(detail));
  }
}

// ---------- Descargas / Operadores / Empresas (listado básico) ----------
async function loadDescargas() {
  const tbody = $("#gridDescargas tbody");
  if (!tbody) return;
  setTableEmpty(tbody, 12);
  try {
    const data = await fetchJSON("/api/descargas");
    const items = data?.items || data || [];
    if (!items.length) { setTableEmpty(tbody, 12); return; }
    tbody.innerHTML = items.map(it => {
      const g1 = Number(it.m3_g1 ?? it.g1 ?? 0) || 0;
      const g2 = Number(it.m3_g2 ?? it.g2 ?? 0) || 0;
      const mina = Number(it.m3_mina ?? 0) || 0;
      const total = g1 + g2;
      const dif = +(total - mina).toFixed(2);
      return `
        <tr data-id="${it.id}">
          <td>${it.id ?? ""}</td>
          <td>${it.folio ?? ""}</td>
          <td>${it.fecha ?? ""}</td>
          <td>${it.operador ?? ""}</td>
          <td class="num">${mina}</td>
          <td class="num">${g1}</td>
          <td class="num">${g2}</td>
          <td class="num">${total}</td>
          <td class="num">${dif}</td>
          <td>${it.ticket_g1 ?? ""}</td>
          <td>${it.ticket_g2 ?? ""}</td>
          <td>
            <button class="btn btn-ghost btn-sm" data-act="edit" data-id="${it.id}">Editar</button>
            <button class="btn btn-danger btn-sm" data-act="del" data-id="${it.id}">Eliminar</button>
          </td>
        </tr>
      `;
    }).join("");
  } catch (e) {
    console.error(e);
    setTableEmpty(tbody, 12);
  }
}

async function loadOperadores() {
  const tbody = $("#gridOperadores tbody");
  if (!tbody) return;
  setTableEmpty(tbody, 8);
  try {
    const data = await fetchJSON("/api/operadores");
    const items = data?.items || data || [];
    if (!items.length) { setTableEmpty(tbody, 8); return; }
    tbody.innerHTML = items.map(o => `
      <tr>
        <td>${o.id ?? o.numero_operador ?? ""}</td>
        <td>${o.nombre_operador ?? ""}</td>
        <td>${o.numero_telefono ?? ""}</td>
        <td>${o.empresa ?? ""}</td>
        <td>${o.placas_tractocamion ?? ""}</td>
        <td>${o.placas_gondola1 ?? ""}</td>
        <td>${o.placas_gondola2 ?? ""}</td>
        <td>
          <button class="btn btn-ghost btn-sm" data-act="edit" data-id="${o.id ?? o.numero_operador}">Editar</button>
          <button class="btn btn-danger btn-sm" data-act="del" data-id="${o.id ?? o.numero_operador}">Eliminar</button>
        </td>
      </tr>
    `).join("");
  } catch (e) {
    console.error(e);
    setTableEmpty(tbody, 8);
  }
}

async function loadEmpresas() {
  const tbody = $("#gridEmpresas tbody");
  if (!tbody) return;
  setTableEmpty(tbody, 6);
  try {
    const data = await fetchJSON("/api/empresas");
    const items = data?.items || data || [];
    if (!items.length) { setTableEmpty(tbody, 6); return; }
    tbody.innerHTML = items.map(emp => `
      <tr>
        <td>${emp.id ?? ""}</td>
        <td>${emp.nombre ?? ""}</td>
        <td>${emp.plazo ?? ""}</td>
        <td>${emp.cuenta ?? ""}</td>
        <td>${emp.banco ?? ""}</td>
        <td>
          <button class="btn btn-ghost btn-sm" data-act="edit" data-id="${emp.id}">Editar</button>
          <button class="btn btn-danger btn-sm" data-act="del" data-id="${emp.id}">Eliminar</button>
        </td>
      </tr>
    `).join("");
  } catch (e) {
    console.error(e);
    setTableEmpty(tbody, 6);
  }
}

// ---------- Tabs ----------
function switchTab(id) {
  $$(".tabs .tab").forEach(b => b.classList.remove("active"));
  $(`#${id}`)?.classList.add("active");

  const panel = id.replace("tab-", "");
  $$("main .container > section, main .container section").forEach(s => s.classList.add("hide"));
  $(`section[data-panel="${panel}"]`)?.classList.remove("hide");

  // Cargar datos al cambiar
  if (panel === "cargas") loadCargas();
  if (panel === "descargas") loadDescargas();
  if (panel === "operadores") loadOperadores();
  if (panel === "empresas") loadEmpresas();
}

// ---------- Login (index.html) ----------
async function handleLogin(e) {
  e.preventDefault();
  const u = $("#user")?.value?.trim();
  const p = $("#pass")?.value ?? "";
  if (!u || !p) return;

  try {
    await fetchJSON("/api/login", { method: "POST", body: { username: u, password: p } });
    location.href = "/app/static/dashboard.html";
  } catch (err) {
    alert("Usuario o contraseña inválidos.");
  }
}

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  // Index
  const loginForm = $("#loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
    return; // no sigas en index
  }

  // Dashboard
  $("#tab-cargas")?.addEventListener("click", () => switchTab("tab-cargas"));
  $("#tab-descargas")?.addEventListener("click", () => switchTab("tab-descargas"));
  $("#tab-operadores")?.addEventListener("click", () => switchTab("tab-operadores"));
  $("#tab-empresas")?.addEventListener("click", () => switchTab("tab-empresas"));
  $("#tab-reportes")?.addEventListener("click", () => switchTab("tab-reportes"));

  $("#btn-logout")?.addEventListener("click", () => { location.href = "/"; });

  // Botón Crear carga
  $("#btnNewCarga")?.addEventListener("click", openCargaModal);

  // Cargar por defecto el panel activo (Cargas)
  switchTab("tab-cargas");
});
