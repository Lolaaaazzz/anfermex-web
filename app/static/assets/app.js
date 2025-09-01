// ===== Helpers =====
const API = "/api";
function getToken() { return localStorage.getItem("token"); }
function setToken(t) { localStorage.setItem("token", t); }
function authHeaders() {
  const t = getToken();
  return t ? { Authorization: "Bearer " + t } : {};
}
async function fetchJSON(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}), ...authHeaders() }
  });
  if (!res.ok) {
    const txt = await res.text();
    // intenta propagar el JSON de error si existe
    try { throw new Error(JSON.stringify(JSON.parse(txt))); }
    catch { throw new Error(txt); }
  }
  return res.json();
}
function $(sel) { return document.querySelector(sel); }
function $on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }

// ===== Login =====
(function initLogin() {
  const form = $("#loginForm");
  $on(form, "submit", async (e) => {
    e.preventDefault();
    const u = $("#user")?.value?.trim();
    const p = $("#pass")?.value || "";
    try {
      // BACKEND: /api/login  espera {username, password}
      const data = await fetchJSON(`${API}/login`, {
        method: "POST",
        body: JSON.stringify({ username: u, password: p })
      });
      setToken(data.access_token);
      window.location.href = "/dashboard.html";
    } catch (err) {
      try {
        const j = JSON.parse(err.message);
        alert(j.detail || "Login inválido");
      } catch {
        alert("Login inválido");
      }
    }
  });
})();

// ===== Tabs / Dashboard =====
async function loadTab(tab) {
  document.querySelectorAll("[data-panel]").forEach(node => node.classList.add("hide"));
  const panel = document.querySelector(`[data-panel="${tab}"]`);
  if (panel) panel.classList.remove("hide");

  if (tab === "cargas") { await loadCargas(); }
  if (tab === "descargas") { await loadDescargas(); }
  if (tab === "operadores") { await loadOperadores(); }
  if (tab === "empresas") { await loadEmpresas(); }
}

$on($("#tab-cargas"), () => loadTab("cargas"));
$on($("#tab-descargas"), () => loadTab("descargas"));
$on($("#tab-operadores"), () => loadTab("operadores"));
$on($("#tab-empresas"), () => loadTab("empresas"));

// ===== Render Cargas =====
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
      <td>${r.operador ?? r.nombre_operador ?? ""}</td>
      <td>${r.placas_tracto ?? r.placas_tractocamion ?? ""}</td>
      <td>${r.gondola1 ?? r.placas_gondola1 ?? ""}</td>
      <td>${r.gondola2 ?? r.placas_gondola2 ?? ""}</td>
      <td class="num">${r.m3_cargados ?? r.total_m3_cargados ?? ""}</td>
      <td>
        <button class="btn-sm" onclick="openEditCarga(${r.id})">Editar</button>
        <button class="btn-sm danger" onclick="delCarga(${r.id})">Eliminar</button>
      </td>
    </tr>
  `).join("");
}

// ===== Render Descargas =====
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
    const m3g1 = Number(r.m3_desc_g1 || r.m3_g1 || 0);
    const m3g2 = Number(r.m3_desc_g2 || r.m3_g2 || 0);
    const mina = Number(r.m3_mina || r.m3_carga_mina || 0);
    const total = (m3g1 + m3g2).toFixed(2);
    const dif = (Number(total) - mina).toFixed(2);
    const difClass = Number(dif) < 0 ? "neg" : "pos";
    return `
    <tr>
      <td>${r.id ?? r.id_descarga ?? ""}</td>
      <td>${r.folio ?? ""}</td>
      <td>${r.fecha ?? r.fecha_descarga ?? ""}</td>
      <td>${r.operador ?? r.nombre_operador_descarga ?? ""}</td>
      <td class="num">${mina || ""}</td>
      <td class="num">${m3g1 || ""}</td>
      <td class="num">${m3g2 || ""}</td>
      <td class="num">${total}</td>
      <td class="num ${difClass}">${dif}</td>
      <td>${r.ticket_g1 ?? r.codigo_barras_ticket_descarga ?? ""}</td>
      <td>${r.ticket_g2 ?? r.codigo_barras_ticket_descarga_1 ?? ""}</td>
      <td>
        <button class="btn-sm" onclick="openEditDescarga(${r.id ?? r.id_descarga})">Editar</button>
        <button class="btn-sm danger" onclick="delDescarga(${r.id ?? r.id_descarga})">Eliminar</button>
      </td>
    </tr>`;
  }).join("");
}

// ===== Catálogos básicos (listados) =====
async function loadOperadores() {
  const tbody = $("#gridOperadores tbody");
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="6">Cargando...</td></tr>`;
  const data = await fetchJSON(`${API}/operadores`);
  const rows = data.items || [];
  tbody.innerHTML = rows.map(o => `
    <tr>
      <td>${o.id ?? o.numero_operador ?? ""}</td>
      <td>${o.nombre ?? o.nombre_operador ?? ""}</td>
      <td>${o.telefono ?? o.numero_telefono ?? ""}</td>
      <td>${o.empresa ?? o.nombre_empresa ?? ""}</td>
      <td>${o.placas_tractocamion ?? ""}</td>
      <td>${o.placas_gondola1 ?? ""} / ${o.placas_gondola2 ?? ""}</td>
    </tr>
  `).join("");
}

async function loadEmpresas() {
  const tbody = $("#gridEmpresas tbody");
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="3">Cargando...</td></tr>`;
  const data = await fetchJSON(`${API}/empresas`);
  const rows = data.items || [];
  tbody.innerHTML = rows.map(e => `
    <tr>
      <td>${e.id ?? e.id_empresa ?? ""}</td>
      <td>${e.nombre ?? e.nombre_empresa ?? ""}</td>
      <td>${e.plazo_credito_dias ?? ""}</td>
    </tr>
  `).join("");
}

// ===== Autorrelleno operador en Cargas =====
$on($("#c_id_operador"), "change", async (e) => {
  const id = (e.target.value || "").trim();
  if (!id) return;
  try {
    const op = await fetchJSON(`${API}/operadores/${encodeURIComponent(id)}`);
    $("#c_operador") && ($("#c_operador").value = op?.nombre_operador || op?.nombre || "");
    $("#c_gondola1") && ($("#c_gondola1").value = op?.placas_gondola1 || "");
    $("#c_gondola2") && ($("#c_gondola2").value = op?.placas_gondola2 || "");
    $("#c_placas_tracto") && ($("#c_placas_tracto").value = op?.placas_tractocamion || op?.placas_tracto || "");
  } catch (err) { console.warn(err); }
});

// ===== Escáner de código de barras (Chrome Android/Pistola láser) =====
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
      // Con pistola láser funciona como teclado: enfoca el input y escanea
      input.focus();
      alert("Apunta la pistola láser al input seleccionado para capturar el código.");
    }
  } catch (e) { console.warn(e); }
}
window.scanTicket = scanTicket;

// ===== Acciones editar/eliminar (stubs para cuando actives las rutas de edición) =====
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

// ===== Reportes PDF =====
$on($("#btnPdfCargas"), "click", () => {
  const from = $("#repFrom")?.value || "";
  const to = $("#repTo")?.value || "";
  const qs = new URLSearchParams(); if (from) qs.set("from", from); if (to) qs.set("to", to);
  window.open(`${API}/reportes/cargas/pdf?${qs.toString()}`, "_blank");
});
$on($("#btnPdfDescargas"), "click", () => {
  const from = $("#repFrom")?.value || "";
  const to = $("#repTo")?.value || "";
  const qs = new URLSearchParams(); if (from) qs.set("from", from); if (to) qs.set("to", to);
  window.open(`${API}/reportes/descargas/pdf?${qs.toString()}`, "_blank");
});

// Si estamos en dashboard, cargar tab por defecto
document.addEventListener("DOMContentLoaded", () => {
  if (document.body?.dataset?.page === "dashboard") {
    loadTab("cargas");
  }
});
