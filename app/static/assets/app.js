// =============================
// ANFERMEX - Frontend App JS
// =============================

// ------- Config / Helpers -------
const API = "/api";

function getToken() { return localStorage.getItem("token"); }
function setToken(t) { localStorage.setItem("token", t); }
function clearToken() { localStorage.removeItem("token"); }

function authHeaders() {
  const t = getToken();
  return t ? { Authorization: "Bearer " + t } : {};
}

async function fetchJSON(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
      ...authHeaders(),
    },
  });
  if (res.status === 401) {
    // Sesión caducada o sin login: volver al login
    clearToken();
    if (!location.pathname.endsWith("/index.html") && location.pathname !== "/") {
      location.href = "/index.html";
    }
    throw new Error("Unauthorized");
  }
  if (!res.ok) {
    let msg = "";
    try { msg = (await res.json()).detail || await res.text(); } catch { msg = "Error"; }
    throw new Error(msg || "Error");
  }
  // si el endpoint no devuelve JSON (por ejemplo binario), usa res.json() con try/catch
  return res.json();
}

function $(sel) { return document.querySelector(sel); }
function $on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }

// ------- Login -------
(function initLogin() {
  const form = $("#loginForm");
  if (!form) return;

  $on(form, "submit", async (e) => {
    e.preventDefault();
    const u = $("#user")?.value?.trim();
    const p = $("#pass")?.value || "";
    if (!u || !p) { alert("Escribe usuario y contraseña"); return; }

    try {
      // IMPORTANTE: endpoint y nombres de campos correctos para FastAPI
      const data = await fetchJSON(`${API}/auth/login`, {
        method: "POST",
        body: JSON.stringify({ username: u, password: p }),
      });
      // Esperamos { access_token, token_type, user: {...} }
      setToken(data.access_token);
      // Ir al dashboard
      window.location.href = "/dashboard.html";
    } catch (err) {
      alert("Login inválido");
    }
  });
})();

// ------- Tabs / Dashboard -------
async function loadTab(tab) {
  document.querySelectorAll("[data-panel]").forEach(node => node.classList.add("hide"));
  const panel = document.querySelector(`[data-panel="${tab}"]`);
  if (panel) panel.classList.remove("hide");

  if (tab === "cargas") await loadCargas();
  if (tab === "descargas") await loadDescargas();
  if (tab === "operadores") await loadOperadores();
  if (tab === "empresas") await loadEmpresas();
}

$on($("#tab-cargas"), () => "click", () => loadTab("cargas"));
$on($("#tab-descargas"), () => "click", () => loadTab("descargas"));
$on($("#tab-operadores"), () => "click", () => loadTab("operadores"));
$on($("#tab-empresas"), () => "click", () => loadTab("empresas"));

// ------- Render Cargas -------
async function loadCargas() {
  const tbody = $("#gridCargas tbody");
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="12">Cargando...</td></tr>`;

  const df = $("#filtroFechaDesdeC")?.value || "";
  const dt = $("#filtroFechaHastaC")?.value || "";
  const qs = new URLSearchParams();
  if (df) qs.set("date_from", df);
  if (dt) qs.set("date_to", dt);

  const data = await fetchJSON(`${API}/cargas?${qs.toString()}`);
  const rows = data.items || [];
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td>${r.id ?? ""}</td>
      <td>${r.folio ?? ""}</td>
      <td>${r.fecha ?? ""}</td>
      <td>${r.hora ?? ""}</td>
      <td>${r.operador ?? ""}</td>
      <td>${r.placas_tracto ?? ""}</td>
      <td>${r.gondola1 ?? ""}</td>
      <td>${r.gondola2 ?? ""}</td>
      <td class="num">${r.m3_cargados ?? ""}</td>
      <td>
        <button class="btn-sm" onclick="openEditCarga(${r.id})">Editar</button>
        <button class="btn-sm danger" onclick="delCarga(${r.id})">Eliminar</button>
      </td>
    </tr>
  `).join("");
}

// ------- Render Descargas -------
async function loadDescargas() {
  const tbody = $("#gridDescargas tbody");
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="15">Cargando...</td></tr>`;

  const df = $("#filtroFechaDesdeD")?.value || "";
  const dt = $("#filtroFechaHastaD")?.value || "";
  const qs = new URLSearchParams();
  if (df) qs.set("date_from", df);
  if (dt) qs.set("date_to", dt);

  const data = await fetchJSON(`${API}/descargas?${qs.toString()}`);
  const rows = data.items || [];
  tbody.innerHTML = rows.map(r => {
    const total = (Number(r.m3_desc_g1 || 0) + Number(r.m3_desc_g2 || 0)).toFixed(2);
    const dif = (Number(total) - Number(r.m3_mina || 0)).toFixed(2);
    const difClass = Number(dif) < 0 ? "neg" : "pos";
    return `
      <tr>
        <td>${r.id ?? ""}</td>
        <td>${r.folio ?? ""}</td>
        <td>${r.fecha ?? ""}</td>
        <td>${r.operador ?? ""}</td>
        <td class="num">${r.m3_mina ?? ""}</td>
        <td class="num">${r.m3_desc_g1 ?? ""}</td>
        <td class="num">${r.m3_desc_g2 ?? ""}</td>
        <td class="num">${total}</td>
        <td class="num ${difClass}">${dif}</td>
        <td>${r.ticket_g1 ?? ""}</td>
        <td>${r.ticket_g2 ?? ""}</td>
        <td>
          <button class="btn-sm" onclick="openEditDescarga(${r.id})">Editar</button>
          <button class="btn-sm danger" onclick="delDescarga(${r.id})">Eliminar</button>
        </td>
      </tr>
    `;
  }).join("");
}

// ------- Operadores / Empresas (listas simples) -------
async function loadOperadores() {
  const tbody = $("#gridOperadores tbody");
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="4">Cargando...</td></tr>`;
  const data = await fetchJSON(`${API}/operadores`);
  const rows = data.items || [];
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td>${r.id ?? r.numero_operador ?? ""}</td>
      <td>${r.nombre ?? r.nombre_operador ?? ""}</td>
      <td>${r.telefono ?? r.numero_telefono ?? ""}</td>
      <td>${r.empresa ?? r.nombre_empresa ?? ""}</td>
    </tr>
  `).join("");
}

async function loadEmpresas() {
  const tbody = $("#gridEmpresas tbody");
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="2">Cargando...</td></tr>`;
  const data = await fetchJSON(`${API}/empresas`);
  const rows = data.items || [];
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td>${r.id ?? r.id_empresa ?? ""}</td>
      <td>${r.nombre ?? r.nombre_empresa ?? ""}</td>
    </tr>
  `).join("");
}

// ------- Autorrelleno Operador en formulario de Cargas -------
$on($("#c_id_operador"), "change", async (e) => {
  const id = (e.target.value || "").trim();
  if (!id) return;
  try {
    const op = await fetchJSON(`${API}/operadores/${encodeURIComponent(id)}`);
    if ($("#c_operador")) $("#c_operador").value = op?.nombre_operador || op?.nombre || "";
    if ($("#c_gondola1")) $("#c_gondola1").value = op?.placas_gondola1 || "";
    if ($("#c_gondola2")) $("#c_gondola2").value = op?.placas_gondola2 || "";
    if ($("#c_placas_tracto")) $("#c_placas_tracto").value = op?.placas_tractocamion || "";
  } catch (err) {
    console.warn(err);
  }
});

// ------- Escáner de Códigos (Chrome Android / Pistola láser) -------
async function scanTicket(inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  try {
    if ("BarcodeDetector" in window) {
      const detector = new window.BarcodeDetector({ formats: ["code_128", "ean_13", "ean_8", "qr_code"] });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const video = document.createElement("video");
      video.srcObject = stream; video.playsInline = true; await video.play();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      const tick = async () => {
        if (video.readyState === 4) {
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          const bitmap = await createImageBitmap(canvas);
          const codes = await detector.detect(bitmap);
          if (codes.length) {
            input.value = codes[0].rawValue || codes[0].raw || "";
            stream.getTracks().forEach(t => t.stop());
            return;
          }
        }
        requestAnimationFrame(tick);
      };
      tick();
    } else {
      input.focus();
      alert("Escáner láser: coloca el cursor en el campo y dispara el lector.");
    }
  } catch (e) {
    console.warn(e);
  }
}
window.scanTicket = scanTicket;

// ------- Acciones Editar/Eliminar (stubs y deletes reales) -------
function openEditCarga(id) { alert("Abrir modal Editar Carga ID " + id); }
function openEditDescarga(id) { alert("Abrir modal Editar Descarga ID " + id); }

async function delCarga(id) {
  if (!confirm("¿Eliminar carga " + id + "?")) return;
  try {
    await fetchJSON(`${API}/cargas/${id}`, { method: "DELETE" });
    loadCargas();
  } catch (e) { alert("Error eliminando"); }
}

async function delDescarga(id) {
  if (!confirm("¿Eliminar descarga " + id + "?")) return;
  try {
    await fetchJSON(`${API}/descargas/${id}`, { method: "DELETE" });
    loadDescargas();
  } catch (e) { alert("Error eliminando"); }
}
window.openEditCarga = openEditCarga;
window.openEditDescarga = openEditDescarga;
window.delCarga = delCarga;
window.delDescarga = delDescarga;

// ------- Reportes PDF -------
$on($("#btnPdfCargas"), "click", () => {
  const from = $("#repFrom")?.value || "";
  const to = $("#repTo")?.value || "";
  const qs = new URLSearchParams();
  if (from) qs.set("from", from);
  if (to) qs.set("to", to);
  window.open(`${API}/reportes/cargas/pdf?${qs.toString()}`, "_blank");
});

$on($("#btnPdfDescargas"), "click", () => {
  const from = $("#repFrom")?.value || "";
  const to = $("#repTo")?.value || "";
  const qs = new URLSearchParams();
  if (from) qs.set("from", from);
  if (to) qs.set("to", to);
  window.open(`${API}/reportes/descargas/pdf?${qs.toString()}`, "_blank");
});

// ------- Cargar tab por defecto en dashboard -------
document.addEventListener("DOMContentLoaded", () => {
  if (document.body?.dataset?.page === "dashboard") {
    loadTab("cargas");
  }
});
