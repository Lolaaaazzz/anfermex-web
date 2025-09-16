/* =========================================================
 *  ANFERMEX – app.js (panel + login)
 *  - Tabs estables
 *  - Listados y acciones (delegación)
 *  - Crear Carga con hora 24h (HH:MM:SS)
 *  - fetchJSON con API_BASE
 * =======================================================*/

/* ---------- Config API ---------- */
const API = (window.API_BASE || "/api").replace(/\/+$/, "");

/* ---------- Helpers DOM ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function toast(msg, type = "info", ms = 1400) {
  try {
    // si tienes un sistema de toasts global
    if (typeof window.toast === "function") return window.toast(msg, type, ms);
  } catch {}
  console.log(`[${type.toUpperCase()}]`, msg);
}

function showErrorBanner(container, text) {
  if (!container) return;
  container.innerHTML = `
    <div class="alert error" style="margin-bottom:10px;">
      ${text}
    </div>
  `;
}

function toDbTime(val) {
  // Entrada esperada: "HH:MM" (type="time") o "HH:MM:SS"
  if (!val) return "";
  // normaliza HH:MM
  const m = String(val).match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (m) {
    const hh = String(Math.min(23, parseInt(m[1], 10))).padStart(2, "0");
    const mm = String(Math.min(59, parseInt(m[2], 10))).padStart(2, "0");
    const ss = String(m[3] ? Math.min(59, parseInt(m[3], 10)) : 0).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }
  // si por alguna razón llega "7320" u otros números, lo convertimos a HHMM
  const n = String(val).replace(/\D+/g, "");
  if (n.length >= 3) {
    const hh = String(Math.min(23, parseInt(n.slice(0, -2), 10))).padStart(2, "0");
    const mm = String(Math.min(59, parseInt(n.slice(-2), 10))).padStart(2, "0");
    return `${hh}:${mm}:00`;
  }
  return "";
}

/* ---------- Red ---------- */
async function fetchJSON(path, opts = {}) {
  const url = path.startsWith("http") ? path : `${API}${path}`;
  const headers = Object.assign(
    { "Accept": "application/json" },
    opts.body ? { "Content-Type": "application/json" } : {},
    opts.headers || {}
  );
  const res = await fetch(url, Object.assign({}, opts, {
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  }));

  let data = null;
  const isJSON = res.headers.get("content-type")?.includes("application/json");
  if (isJSON) {
    try { data = await res.json(); } catch { data = null; }
  } else {
    try { data = await res.text(); } catch { data = null; }
  }

  if (!res.ok) {
    const err = new Error((data && data.detail) || `${res.status} ${res.statusText}`);
    err.status = res.status;
    err.raw = data;
    err.data = data;
    throw err;
  }
  return data;
}

/* ---------- Login (index) ---------- */
async function handleLogin(ev) {
  ev.preventDefault();
  const u = $("#user")?.value?.trim();
  const p = $("#pass")?.value?.trim();
  if (!u || !p) return;

  try {
    await fetchJSON("/auth/login", { method: "POST", body: { username: u, password: p } });
    location.href = "/app/static/assets/dashboard.html";
  } catch (e) {
    alert(e?.data?.detail || e.message || "No se pudo iniciar sesión.");
  }
}

/* =========================================================
 *  DASHBOARD
 * =======================================================*/

/* ---------- Tabs ---------- */
function switchTab(tabBtnId) {
  $$(".tabs .tab").forEach(b => b.classList.remove("active"));
  const btn = document.getElementById(tabBtnId);
  if (btn) btn.classList.add("active");

  const panelKey = tabBtnId.replace(/^tab-/, "");
  $$('main.container section[data-panel]').forEach(s => {
    if (s.getAttribute("data-panel") === panelKey) s.classList.remove("hide");
    else s.classList.add("hide");
  });

  if (panelKey === "cargas") loadCargas();
  else if (panelKey === "descargas") loadDescargas();
  else if (panelKey === "operadores") loadOperadores();
  else if (panelKey === "empresas") loadEmpresas();
}

/* ---------- Grids ---------- */
function rowActions(id) {
  return `
    <div class="actions">
      <button class="btn btn-ghost" data-act="edit" data-id="${id}">Editar</button>
      <button class="btn btn-danger" data-act="del" data-id="${id}">Eliminar</button>
    </div>
  `;
}

/* Cargas */
async function loadCargas() {
  const tb = $("#gridCargas tbody");
  if (!tb) return;
  tb.innerHTML = `<tr><td colspan="11">Cargando…</td></tr>`;

  try {
    const r = await fetchJSON("/cargas");
    const items = r?.items || r || [];
    if (!items.length) {
      tb.innerHTML = `<tr><td colspan="11">Sin registros</td></tr>`;
      return;
    }
    const rows = items.map(it => {
      const hora = it.hora && /^\d+$/.test(String(it.hora))
        ? formatHoraFromInt(it.hora)
        : (it.hora || "");
      return `
        <tr>
          <td>${it.id ?? ""}</td>
          <td>${it.folio ?? ""}</td>
          <td>${it.fecha ?? ""}</td>
          <td>${hora}</td>
          <td>${it.operador ?? ""}</td>
          <td>${it.placas_tracto ?? it.placas_tractocamion ?? ""}</td>
          <td>${it.gondola1 ?? it.placas_gondola1 ?? ""}</td>
          <td>${it.gondola2 ?? it.placas_gondola2 ?? ""}</td>
          <td class="num">${it.m3_cargados ?? it.m3 ?? ""}</td>
          <td>${it.destino ?? ""}</td>
          <td>${rowActions(it.id ?? "")}</td>
        </tr>
      `;
    }).join("");
    tb.innerHTML = rows;
  } catch (e) {
    console.error(e);
    tb.innerHTML = `<tr><td colspan="11">Error: ${e.message}</td></tr>`;
  }
}

/* Descargas */
async function loadDescargas() {
  const tb = $("#gridDescargas tbody");
  if (!tb) return;
  tb.innerHTML = `<tr><td colspan="12">Cargando…</td></tr>`;

  try {
    const r = await fetchJSON("/descargas");
    const items = r?.items || r || [];
    if (!items.length) {
      tb.innerHTML = `<tr><td colspan="12">Sin registros</td></tr>`;
      return;
    }
    const rows = items.map(it => {
      const total = Number((Number(it.m3_g1 || 0) + Number(it.m3_g2 || 0)).toFixed(2));
      const dif   = Number((total - Number(it.m3_mina || 0)).toFixed(2));
      return `
        <tr>
          <td>${it.id ?? ""}</td>
          <td>${it.folio ?? ""}</td>
          <td>${it.fecha ?? ""}</td>
          <td>${it.operador ?? ""}</td>
          <td class="num">${it.m3_mina ?? ""}</td>
          <td class="num">${it.m3_g1 ?? ""}</td>
          <td class="num">${it.m3_g2 ?? ""}</td>
          <td class="num">${total}</td>
          <td class="num">${dif}</td>
          <td>${it.ticket_g1 ?? ""}</td>
          <td>${it.ticket_g2 ?? ""}</td>
          <td>${rowActions(it.id ?? "")}</td>
        </tr>
      `;
    }).join("");
    tb.innerHTML = rows;
  } catch (e) {
    console.error(e);
    tb.innerHTML = `<tr><td colspan="12">Error: ${e.message}</td></tr>`;
  }
}

/* Operadores */
async function loadOperadores() {
  const tb = $("#gridOperadores tbody");
  if (!tb) return;
  tb.innerHTML = `<tr><td colspan="8">Cargando…</td></tr>`;
  try {
    const r = await fetchJSON("/operadores");
    const items = r?.items || r || [];
    if (!items.length) {
      tb.innerHTML = `<tr><td colspan="8">Sin registros</td></tr>`;
      return;
    }
    const rows = items.map(it => `
      <tr>
        <td>${it.id ?? it.numero_operador ?? ""}</td>
        <td>${it.nombre_operador ?? it.nombre ?? ""}</td>
        <td>${it.numero_telefono ?? it.telefono ?? ""}</td>
        <td>${it.empresa ?? ""}</td>
        <td>${it.placas_tractocamion ?? it.tracto ?? ""}</td>
        <td>${it.placas_gondola1 ?? it.g1 ?? ""}</td>
        <td>${it.placas_gondola2 ?? it.g2 ?? ""}</td>
        <td>${rowActions(it.id ?? it.numero_operador ?? "")}</td>
      </tr>
    `).join("");
    tb.innerHTML = rows;
  } catch (e) {
    console.error(e);
    tb.innerHTML = `<tr><td colspan="8">Error: ${e.message}</td></tr>`;
  }
}

/* Empresas */
async function loadEmpresas() {
  const tb = $("#gridEmpresas tbody");
  if (!tb) return;
  tb.innerHTML = `<tr><td colspan="6">Cargando…</td></tr>`;
  try {
    const r = await fetchJSON("/empresas");
    const items = r?.items || r || [];
    if (!items.length) {
      tb.innerHTML = `<tr><td colspan="6">Sin registros</td></tr>`;
      return;
    }
    const rows = items.map(it => `
      <tr>
        <td>${it.id ?? ""}</td>
        <td>${it.nombre ?? ""}</td>
        <td>${it.plazo ?? ""}</td>
        <td>${it.cuenta ?? ""}</td>
        <td>${it.banco ?? ""}</td>
        <td>${rowActions(it.id ?? "")}</td>
      </tr>
    `).join("");
    tb.innerHTML = rows;
  } catch (e) {
    console.error(e);
    tb.innerHTML = `<tr><td colspan="6">Error: ${e.message}</td></tr>`;
  }
}

/* ---------- Crear Carga ---------- */
function formatHoraFromInt(n) {
  // back compat si API devuelve 25500
  const s = String(n).padStart(4, "0");
  const h = s.length > 2 ? s.slice(0, -2) : s;
  const m = s.slice(-2);
  return `${h}:${m}`;
}

function buildCargaForm() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm   = String(now.getMonth() + 1).padStart(2, "0");
  const dd   = String(now.getDate()).padStart(2, "0");
  const hh   = String(now.getHours()).padStart(2, "0");
  const mi   = String(now.getMinutes()).padStart(2, "0");

  return `
    <div id="formError"></div>

    <div class="grid2 gap">
      <div>
        <label>Folio</label>
        <input id="c_folio" placeholder="0001" />
      </div>
      <div>
        <label>Fecha</label>
        <input id="c_fecha" type="date" value="${yyyy}-${mm}-${dd}" />
      </div>
    </div>

    <div class="grid2 gap">
      <div>
        <label>Hora</label>
        <div class="input-with-icon">
          <input id="c_hora" type="time" step="60" value="${hh}:${mi}" />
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
  $("#modalBody").innerHTML = buildCargaForm();

  const ok = $("#modalOk");
  ok.onclick = async (ev) => { ev.preventDefault(); await saveCarga(); };

  dlg?.showModal?.();
}

async function saveCarga() {
  const errBox = $("#formError");
  errBox.innerHTML = "";

  const folio = $("#c_folio")?.value?.trim();
  const fecha = $("#c_fecha")?.value;
  const hora  = toDbTime($("#c_hora")?.value);
  const idop  = $("#c_idop")?.value?.trim();
  const operador = $("#c_operador")?.value?.trim() || null;
  const tracto   = $("#c_tracto")?.value?.trim() || null;
  const g1 = $("#c_g1")?.value?.trim() || null;
  const g2 = $("#c_g2")?.value?.trim() || null;
  const m3 = $("#c_m3")?.value?.trim();
  const dest = $("#c_dest")?.value?.trim() || null;

  if (!folio) { showErrorBanner(errBox, "El folio es obligatorio."); return; }
  if (!fecha) { showErrorBanner(errBox, "La fecha es obligatoria."); return; }
  if (!hora)  { showErrorBanner(errBox, "La hora es obligatoria."); return; }
  if (!idop || isNaN(Number(idop))) { showErrorBanner(errBox, "ID Operador inválido."); return; }
  const m3num = Number(m3 ?? "0");
  if (!Number.isFinite(m3num) || m3num < 0) { showErrorBanner(errBox, "M³ cargados inválido."); return; }

  const payload = {
    folio: String(folio),
    fecha: fecha,            // YYYY-MM-DD
    hora: hora,              // HH:MM:SS
    id_operador: Number(idop),
    operador: operador,
    placas_tractocamion: tracto,
    placas_gondola1: g1,
    placas_gondola2: g2,
    destino: dest,
    m3_cargados: m3num
  };

  try {
    await fetchJSON("/cargas", { method: "POST", body: payload });
    toast("Carga guardada", "success");
    $("#modal")?.close();
    await loadCargas();
  } catch (e) {
    console.error(e);
    const msg = e?.data?.detail || e?.raw || e.message || "No se pudo guardar.";
    showErrorBanner(errBox, msg);
  }
}

/* ---------- Delegación acciones (edit/del) ---------- */
document.addEventListener("click", async (ev) => {
  const btn = ev.target.closest('button[data-act][data-id]');
  if (!btn) return;

  const act = btn.getAttribute("data-act");
  const id  = btn.getAttribute("data-id");

  const inCargas    = !!btn.closest("#gridCargas");
  const inDescargas = !!btn.closest("#gridDescargas");
  const inOps       = !!btn.closest("#gridOperadores");
  const inEmp       = !!btn.closest("#gridEmpresas");

  try {
    if (act === "edit") {
      if (inCargas) {
        toast(`Editar carga #${id}`);
        // Aquí podrías abrir modal de edición si lo implementas
      } else if (inDescargas) {
        toast(`Editar descarga #${id}`);
      } else if (inOps) {
        toast(`Editar operador #${id}`);
      } else if (inEmp) {
        toast(`Editar empresa #${id}`);
      }
    } else if (act === "del") {
      if (!confirm("¿Seguro de eliminar?")) return;
      if (inCargas) {
        await fetchJSON(`/cargas/${encodeURIComponent(id)}`, { method: "DELETE" });
        await loadCargas();
      } else if (inDescargas) {
        await fetchJSON(`/descargas/${encodeURIComponent(id)}`, { method: "DELETE" });
        await loadDescargas();
      } else if (inOps) {
        await fetchJSON(`/operadores/${encodeURIComponent(id)}`, { method: "DELETE" });
        await loadOperadores();
      } else if (inEmp) {
        await fetchJSON(`/empresas/${encodeURIComponent(id)}`, { method: "DELETE" });
        await loadEmpresas();
      }
      toast("Eliminado", "success");
    }
  } catch (e) {
    console.error(e);
    alert(e?.data?.detail || e.message || "No se pudo completar la acción.");
  }
});

/* ---------- INIT ---------- */
document.addEventListener("DOMContentLoaded", () => {
  // index.html
  const loginForm = $("#loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
    return;
  }

  // dashboard.html
  $("#tab-cargas")?.addEventListener("click", () => switchTab("tab-cargas"));
  $("#tab-descargas")?.addEventListener("click", () => switchTab("tab-descargas"));
  $("#tab-operadores")?.addEventListener("click", () => switchTab("tab-operadores"));
  $("#tab-empresas")?.addEventListener("click", () => switchTab("tab-empresas"));
  $("#tab-reportes")?.addEventListener("click", () => switchTab("tab-reportes"));
  $("#btn-logout")?.addEventListener("click", () => { location.href = "/"; });

  $("#btnNewCarga")?.addEventListener("click", openCargaModal);

  // Arranque por defecto
  switchTab("tab-cargas");
});
