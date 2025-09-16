/* app.js — ANFERMEX (full)
   - API harden: usa window.API_BASE o '/api'
   - Login + Dashboard (cargas, descargas, operadores, empresas)
   - Formularios con modal
   - Hora 24h (type="time") -> el backend la normaliza
   - Escáner: cámara + pistola HID (F9/F10), fija el valor sin cerrar modal
*/

/* ================== Núcleo API ================== */
const API = ((w) => {
  let base = (w.API_BASE || "/api").replace(/\/+$/, "");
  try { console.log("[API Harden] activo. API_BASE =", base); } catch {}
  return base;
})(window);

const $ = (s, r = document) => r.querySelector(s);

// Token
const getToken = () => localStorage.getItem("token");
const setToken  = (t) => localStorage.setItem("token", t);
const clearToken = () => localStorage.removeItem("token");

// Headers con auth si hay token
function authHeaders() {
  const t = getToken();
  return t ? { Authorization: "Bearer " + t } : {};
}

// fetch JSON con mensajes de error legibles
async function fetchJSON(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
      ...authHeaders(),
    },
  });
  const ct = res.headers.get("content-type") || "";
  const body = ct.includes("application/json") ? await res.json().catch(()=> ({})) : await res.text();

  if (!res.ok) {
    // busca detalle amigable
    let msg = "";
    if (typeof body === "object" && body) {
      msg = body.detail || body.message || JSON.stringify(body);
    } else {
      msg = String(body || (res.status + " " + res.statusText));
    }
    throw new Error(`${res.status} @ ${opts.method || "GET"} ${url} ${msg ? ("— " + msg) : ""}`);
  }
  return body;
}

/* ================== Helpers de datos ================== */
// primer valor válido
const pick = (obj, ...keys) => {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && String(v).trim?.() !== "") return v;
  }
  return "";
};

// case-insensitive
const pickCI = (obj, ...keys) => {
  if (!obj) return "";
  const map = Object.fromEntries(Object.keys(obj).map(k => [k.toLowerCase(), k]));
  for (const k of keys) {
    if (k in obj && obj[k] !== null && obj[k] !== undefined && String(obj[k]).trim() !== "") return obj[k];
    const real = map[k.toLowerCase()];
    if (real && obj[real] !== null && obj[real] !== undefined && String(obj[real]).trim() !== "") return obj[real];
  }
  return "";
};

// fuzzy
const fuzzyPick = (obj, ...needles) => {
  if (!obj) return "";
  const entries = Object.entries(obj);
  for (const n of needles) {
    const nlc = String(n).toLowerCase();
    const hit = entries.find(([k, v]) =>
      k && String(k).toLowerCase().includes(nlc) &&
      v !== undefined && v !== null && String(v).trim() !== ""
    );
    if (hit) return hit[1];
  }
  return "";
};

// limpia "Nombre | 555-..."
const cleanOperadorName = (txt) => String(txt || "").split("|")[0].trim();

// HHMMSS / 25500 / '07:05' -> 'HH:MM:SS'
const asHHMMSS = (val) => {
  if (val === null || val === undefined || val === "") return "";
  // si ya viene con ':'
  if (String(val).includes(":")) {
    const parts = String(val).split(":");
    const hh = (parts[0] || "00").padStart(2, "0");
    const mm = (parts[1] || "00").padStart(2, "0");
    const ss = (parts[2] || "00").padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }
  const n = Number(val);
  if (Number.isFinite(n)) {
    // HHMMSS numérico 0..235959
    const s = String(n).padStart(6, "0");
    if (s.length === 6) return `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`;
  }
  let s = String(val).replace(/\D/g, "");
  if (s.length === 4) s += "00";
  if (s.length === 6) return `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`;
  return "";
};
const asHHMM = (val) => {
  const f = asHHMMSS(val);
  return f ? f.slice(0,5) : "";
};

/* ================== Navegación tabs ================== */
function openTab(name) {
  document.querySelectorAll("[data-panel]").forEach(p => p.classList.add("hide"));
  const p = document.querySelector(`[data-panel="${name}"]`);
  if (p) p.classList.remove("hide");
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.id === "tab-" + name));
}

/* ================== Cache empresas ================== */
const CACHE = {
  empresas: new Map(),
  empresasLoaded: false,
};
const refreshEmpresas = async () => {
  try {
    const { items = [] } = await fetchJSON(`${API}/empresas`);
    CACHE.empresas.clear();
    items.forEach(e => {
      const id = String(pickCI(e, "id", "id_empresa", "empresa_id") || fuzzyPick(e, "id_empresa", "empresa_id", "id"));
      if (id) CACHE.empresas.set(id, pickCI(e, "nombre", "empresa", "razon_social") || fuzzyPick(e, "razon", "empresa", "nombre"));
    });
    CACHE.empresasLoaded = true;
  } catch (e) {
    console.warn("No pude cargar empresas:", e.message);
  }
};
const empresaName = (id) => (id || id === 0) ? (CACHE.empresas.get(String(id)) || "") : "";

/* ================== Login ================== */
(function () {
  if (document.body.dataset.page !== "login") return;
  const form = $("#loginForm");
  form && form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = $("#user").value.trim();
    const password = $("#pass").value;
    if (!username || !password) return alert("Escribe usuario y contraseña");
    try {
      const data = await fetchJSON(`${API}/auth/login`, {
        method: "POST",
        body: JSON.stringify({ username, password })
      });
      setToken(data.access_token);
      location.href = "/app/static/dashboard.html";
    } catch (err) {
      alert("Login inválido: " + err.message);
    }
  });
})();

/* ================== Dashboard ================== */
(function () {
  if (document.body.dataset.page !== "dashboard") return;
  if (!getToken()) { location.href = "/"; return; }

  refreshEmpresas();

  // Clicks generales
  document.addEventListener("click", (e) => {
    const tab = e.target.closest(".tab, [data-tab], [data-target]");
    if (tab) {
      const id = (tab.id || tab.dataset.tab || tab.dataset.target || "").replace(/^tab-/, "");
      if (!id) return;
      e.preventDefault();
      openTab(id);
      if (id === "cargas") loadCargas();
      else if (id === "descargas") loadDescargas();
      else if (id === "operadores") loadOperadores();
      else if (id === "empresas") loadEmpresas();
      return;
    }
    if (e.target.closest("#btn-logout")) { e.preventDefault(); clearToken(); location.href = "/"; return; }

    if (e.target.closest("#btnNewCarga"))     { e.preventDefault(); openCargaForm(); return; }
    if (e.target.closest("#btnNewDescarga"))  { e.preventDefault(); openDescargaForm(); return; }
    if (e.target.closest("#btnNewOperador"))  { e.preventDefault(); openOperadorForm(); return; }
    if (e.target.closest("#btnNewEmpresa"))   { e.preventDefault(); openEmpresaForm(); return; }

    if (e.target.closest("#btnFiltrarC")) { e.preventDefault(); loadCargas(); return; }
    if (e.target.closest("#btnFiltrarD")) { e.preventDefault(); loadDescargas(); return; }

    // Reportes (IDs antiguos y nuevos)
    if (e.target.closest("#btnPdfCargas") || e.target.closest("#pdfCargas"))        { e.preventDefault(); openPdf("cargas"); return; }
    if (e.target.closest("#btnPdfDescargas") || e.target.closest("#pdfDescargas"))  { e.preventDefault(); openPdf("descargas"); return; }
    if (e.target.closest("#pdfOperadores")) { e.preventDefault(); openPdf("operadores"); return; }
    if (e.target.closest("#pdfEmpresas"))   { e.preventDefault(); openPdf("empresas"); return; }
    if (e.target.closest("#btnPlantillaC") || e.target.closest("#csvCargas"))       { e.preventDefault(); openPlantilla("cargas"); return; }
    if (e.target.closest("#btnPlantillaD") || e.target.closest("#csvDescargas"))    { e.preventDefault(); openPlantilla("descargas"); return; }
    if (e.target.closest("#csvOperadores")) { e.preventDefault(); openPlantilla("operadores"); return; }
    if (e.target.closest("#csvEmpresas"))   { e.preventDefault(); openPlantilla("empresas"); return; }
  });

  // Tab por defecto
  window.requestAnimationFrame(() => { openTab("cargas"); loadCargas(); });
})();

/* ================== Loaders ================== */
async function loadCargas() {
  const tbody = $("#gridCargas tbody"); if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="11">Cargando...</td></tr>`;
  const qs = new URLSearchParams();
  const df = $("#filtroFechaDesdeC")?.value || ""; if (df) qs.set("date_from", df);
  const dt = $("#filtroFechaHastaC")?.value || ""; if (dt) qs.set("date_to", dt);
  const { items = [] } = await fetchJSON(`${API}/cargas?${qs.toString()}`);
  tbody.innerHTML = items.map(r => {
    const operador = pickCI(r, "operador", "nombre_operador", "conductor", "nombre");
    const tracto   = pickCI(r, "placas_tracto", "placas_tractocamion", "tracto");
    const g1       = pickCI(r, "gondola1", "placas_gondola1", "g1");
    const g2       = pickCI(r, "gondola2", "placas_gondola2", "g2");
    const horaFmt  = asHHMM(pickCI(r, "hora", "time"));
    const m3       = pickCI(r, "m3_cargados", "m3_mina", "m3");
    const id       = pickCI(r, "id", "id_carga");
    return `
      <tr>
        <td>${id}</td>
        <td>${pickCI(r, "folio", "id_folio")}</td>
        <td>${pickCI(r, "fecha", "date")}</td>
        <td>${horaFmt || "<span class='muted'>—</span>"}</td>
        <td>${operador || "<span class='muted'>—</span>"}</td>
        <td>${tracto   || "<span class='muted'>—</span>"}</td>
        <td>${g1       || "<span class='muted'>—</span>"}</td>
        <td>${g2       || "<span class='muted'>—</span>"}</td>
        <td class="num">${(m3 || m3 === 0) ? m3 : "<span class='muted'>—</span>"}</td>
        <td>${pickCI(r, "destino", "ubicacion") || "<span class='muted'>—</span>"}</td>
        <td>
          <button class="btn-sm" onclick="openCargaForm(${JSON.stringify(id)})">Editar</button>
          <button class="btn-sm danger" onclick="delCarga(${JSON.stringify(id)})">Eliminar</button>
        </td>
      </tr>`;
  }).join("");
}

async function loadDescargas() {
  const tbody = $("#gridDescargas tbody"); if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="12">Cargando...</td></tr>`;
  const qs = new URLSearchParams();
  const df = $("#filtroFechaDesdeD")?.value || ""; if (df) qs.set("date_from", df);
  const dt = $("#filtroFechaHastaD")?.value || ""; if (dt) qs.set("date_to", dt);
  const { items = [] } = await fetchJSON(`${API}/descargas?${qs.toString()}`);
  tbody.innerHTML = items.map(r => {
    const mMina = Number(pickCI(r, "m3_mina", "m3_cargados") || 0);
    const g1 = Number(pickCI(r, "m3_desc_g1", "m3_g1") || 0);
    const g2 = Number(pickCI(r, "m3_desc_g2", "m3_g2") || 0);
    const total = +(g1 + g2).toFixed(2);
    const dif = +(total - mMina).toFixed(2);
    const difCls = dif < 0 ? "neg" : dif > 0 ? "pos" : "neu";
    const operador = cleanOperadorName(pickCI(r, "operador", "nombre_operador") || "");
    const id = pickCI(r, "id", "id_descarga");
    return `
      <tr>
        <td>${id}</td>
        <td>${pickCI(r,"folio","id_folio")}</td>
        <td>${pickCI(r,"fecha","date")}</td>
        <td>${operador || "<span class='muted'>—</span>"}</td>
        <td class="num">${(mMina || mMina === 0) ? mMina : "<span class='muted'>—</span>"}</td>
        <td class="num">${(g1 || g1 === 0) ? g1 : "<span class='muted'>—</span>"}</td>
        <td class="num">${(g2 || g2 === 0) ? g2 : "<span class='muted'>—</span>"}</td>
        <td class="num">${total.toFixed(2)}</td>
        <td class="num"><span class="badge ${difCls}">${dif.toFixed(2)}</span></td>
        <td class="mono ellipsis" title="${pickCI(r,"ticket_g1","g1_ticket") || ""}">${pickCI(r,"ticket_g1","g1_ticket") || "—"}</td>
        <td class="mono ellipsis" title="${pickCI(r,"ticket_g2","g2_ticket") || ""}">${pickCI(r,"ticket_g2","g2_ticket") || "—"}</td>
        <td>
          <button class="btn-sm" onclick="openDescargaForm(${JSON.stringify(id)})">Editar</button>
          <button class="btn-sm danger" onclick="delDescarga(${JSON.stringify(id)})">Eliminar</button>
        </td>
      </tr>`;
  }).join("");
}

async function loadOperadores() {
  const tb = $("#gridOperadores tbody"); if (!tb) return;
  tb.innerHTML = `<tr><td colspan="8">Cargando...</td></tr>`;
  const { items = [] } = await fetchJSON(`${API}/operadores`);
  tb.innerHTML = items.map(o => {
    const id       = pickCI(o, "id", "id_operador", "numero_operador");
    const nombre   = pickCI(o, "nombre", "nombre_operador", "operador", "nombreCompleto");
    const tel      = pickCI(o, "telefono", "numero_telefono", "tel");
    const idEmp    = pickCI(o, "id_empresa", "empresa_id", "idEmp");
    const empNom   = pickCI(o, "empresa", "nombre_empresa") || empresaName(idEmp);
    const tracto   = pickCI(o, "placas_tractocamion", "placas_tracto", "tracto", "placas_tracto_camion");
    const g1       = pickCI(o, "placas_gondola1", "gondola1", "placas_g1");
    const g2       = pickCI(o, "placas_gondola2", "gondola2", "placas_g2");
    return `
      <tr>
        <td>${id}</td>
        <td>${nombre || "<span class='muted'>—</span>"}</td>
        <td>${tel || "<span class='muted'>—</span>"}</td>
        <td>${empNom || "<span class='muted'>—</span>"}</td>
        <td>${tracto || "<span class='muted'>—</span>"}</td>
        <td>${g1 || "<span class='muted'>—</span>"}</td>
        <td>${g2 || "<span class='muted'>—</span>"}</td>
        <td>
          <button class="btn-sm" onclick="openOperadorForm(${JSON.stringify(id)})">Editar</button>
          <button class="btn-sm danger" onclick="delOperador(${JSON.stringify(id)})">Eliminar</button>
        </td>
      </tr>`;
  }).join("");
}

async function loadEmpresas() {
  const tb = $("#gridEmpresas tbody"); if (!tb) return;
  tb.innerHTML = `<tr><td colspan="6">Cargando...</td></tr>`;
  const { items = [] } = await fetchJSON(`${API}/empresas`);

  // refresca cache para Operadores
  CACHE.empresas.clear();
  items.forEach(e => {
    const id = String(pickCI(e,"id","id_empresa","empresa_id") || fuzzyPick(e,"id_empresa","empresa_id","id"));
    if (id) CACHE.empresas.set(id, pickCI(e,"nombre","empresa","razon_social") || fuzzyPick(e,"razon","empresa","nombre"));
  });
  CACHE.empresasLoaded = true;

  tb.innerHTML = items.map(e => {
    const id     = pickCI(e,"id","id_empresa","empresa_id") || fuzzyPick(e,"id_empresa","empresa_id","id");
    const nombre = pickCI(e,"nombre","empresa","razon_social") || fuzzyPick(e,"razon","empresa","nombre");
    const plazo  = pickCI(e,"plazo","plazo_dias","dias_plazo","dias","dias_credito","diaspago","plazo_pago")
                || fuzzyPick(e,"plazo","dias","credito");
    const cuenta = pickCI(e,"cuenta","no_cuenta","numero_cuenta","cta","cuenta_bancaria","num_cuenta")
                || fuzzyPick(e,"cuenta","bancaria");
    const banco  = pickCI(e,"banco","nombre_banco","bank","institucion","banco_nombre")
                || fuzzyPick(e,"banco","bank","institucion");
    return `
      <tr>
        <td>${id}</td>
        <td>${nombre || "<span class='muted'>—</span>"}</td>
        <td>${(plazo || plazo === 0) ? plazo : "<span class='muted'>—</span>"}</td>
        <td>${cuenta || "<span class='muted'>—</span>"}</td>
        <td>${banco  || "<span class='muted'>—</span>"}</td>
        <td>
          <button class="btn-sm" onclick="openEmpresaForm(${JSON.stringify(id)})">Editar</button>
          <button class="btn-sm danger" onclick="delEmpresa(${JSON.stringify(id)})">Eliminar</button>
        </td>
      </tr>`;
  }).join("");
}

/* ================== Modal helper ================== */
function showBannerError(msg) {
  const body = $("#modalBody");
  if (!body) return;
  let box = body.querySelector(".alert");
  if (!box) {
    box = document.createElement("div");
    box.className = "alert";
    body.prepend(box);
  }
  box.textContent = msg;
}
function openModal(title, inner, onok) {
  const dlg = $("#modal"), body = $("#modalBody"), ttl = $("#modalTitle"), ok = $("#modalOk");
  ttl.textContent = title; body.innerHTML = inner;
  const handler = async (ev) => {
    ev.preventDefault();
    try { onok && await onok(); dlg.close("ok"); } catch { /* error ya mostrado */ }
    ok.removeEventListener("click", handler);
  };
  ok.addEventListener("click", handler, { once:true });
  dlg.showModal();
}

/* ================== CRUD: CARGAS ================== */
async function saveCarga(payload, id = null) {
  const url = id == null ? `${API}/cargas` : `${API}/cargas/${encodeURIComponent(id)}`;
  const method = id == null ? "POST" : "PUT";
  return await fetchJSON(url, { method, body: JSON.stringify(payload) });
}
async function openCargaForm(id = null) {
  let r = { fecha: new Date().toISOString().slice(0, 10) };
  if (id) r = await fetchJSON(`${API}/cargas/${id}`);

  const html = `
    <div class="form-grid">
      <label>Folio <input id="c_folio" value="${r.folio || ""}"></label>
      <label>Fecha <input type="date" id="c_fecha" value="${r.fecha || new Date().toISOString().slice(0,10)}"></label>
      <label>Hora <input id="c_hora" type="time" step="1" value="${asHHMMSS(r.hora) || ""}"></label>
      <label>ID Operador <input id="c_idop" value="${r.id_operador || ""}"></label>
      <label>Operador <input id="c_operador" value="${cleanOperadorName(r.operador || "")}" disabled></label>
      <label>Tracto <input id="c_tracto" value="${r.placas_tracto || ""}"></label>
      <label>Góndola 1 <input id="c_g1" value="${r.gondola1 || ""}"></label>
      <label>Góndola 2 <input id="c_g2" value="${r.gondola2 || ""}"></label>
      <label>M³ cargados <input id="c_m3" type="number" step="0.01" value="${r.m3_cargados || ""}"></label>
      <label>Destino <input id="c_destino" value="${r.destino || ""}"></label>
    </div>`;
  openModal(id ? `Editar carga #${id}` : "Crear carga", html, async () => {
    const payload = {
      folio: $("#c_folio").value.trim() || null,
      fecha: $("#c_fecha").value || null,
      hora: $("#c_hora").value || null, // HH:MM[:SS] -> backend normaliza
      id_operador: $("#c_idop").value.trim() || null,
      nombre_operador: $("#c_operador").value.trim() || null,
      placas_tractocamion: $("#c_tracto").value.trim() || null,
      placas_gondola1: $("#c_g1").value.trim() || null,
      placas_gondola2: $("#c_g2").value.trim() || null,
      destino: $("#c_destino").value.trim() || null,
      m3_cargados: $("#c_m3").value || null
    };
    try {
      await saveCarga(payload, id);
      await loadCargas();
    } catch (e) {
      showBannerError(e.message || String(e));
      throw e;
    }
  });

  // Auto-rellenar por ID operador
  $("#c_idop")?.addEventListener("change", async (e) => {
    const v = e.target.value.trim(); if (!v) return;
    try {
      const op = await fetchJSON(`${API}/operadores/${encodeURIComponent(v)}`);
      $("#c_operador").value = op?.nombre_operador || op?.nombre || "";
      $("#c_tracto").value   = op?.placas_tractocamion || "";
      $("#c_g1").value       = op?.placas_gondola1 || "";
      $("#c_g2").value       = op?.placas_gondola2 || "";
    } catch (err) { console.warn(err); }
  });
}
async function delCarga(id) {
  if (!confirm("¿Eliminar carga " + id + "?")) return;
  await fetchJSON(`${API}/cargas/${id}`, { method: "DELETE" });
  loadCargas();
}

/* ================== CRUD: DESCARGAS ================== */
async function saveDescarga(payload, id = null) {
  const url = id == null ? `${API}/descargas` : `${API}/descargas/${encodeURIComponent(id)}`;
  const method = id == null ? "POST" : "PUT";
  return await fetchJSON(url, { method, body: JSON.stringify(payload) });
}
async function openDescargaForm(id = null) {
  let r = { fecha: new Date().toISOString().slice(0, 10) };
  if (id) r = await fetchJSON(`${API}/descargas/${id}`);
  const html = `
    <div class="form-grid">
      <label>ID Carga <input id="d_idc" value="${r.id_carga || ""}"></label>
      <label>Folio <input id="d_folio" value="${r.folio || ""}" disabled></label>
      <label>Fecha <input type="date" id="d_fecha" value="${r.fecha || ""}"></label>
      <label>Hora <input id="d_hora" value="${asHHMM(r.hora) || ""}" disabled></label>
      <label>Operador <input id="d_operador" value="${cleanOperadorName(r.operador || "")}" disabled></label>
      <label>M³ mina <input id="d_mina" value="${r.m3_mina || ""}"></label>
      <label>M³ G1 <input id="d_g1" value="${r.m3_desc_g1 || ""}"></label>
      <label>M³ G2 <input id="d_g2" value="${r.m3_desc_g2 || ""}"></label>
      <label>Ticket G1 <div class="scanrow"><input id="d_t1" value="${r.ticket_g1 || ""}"><button type="button" class="btn-sm" id="scan1">Escanear</button></div></label>
      <label>Ticket G2 <div class="scanrow"><input id="d_t2" value="${r.ticket_g2 || ""}"><button type="button" class="btn-sm" id="scan2">Escanear</button></div></label>
      <label>Destino <input id="d_destino" value="${r.destino || ""}"></label>
    </div>`;
  openModal(id ? `Editar descarga #${id}` : "Crear descarga", html, async () => {
    const payload = {
      id_carga: $("#d_idc").value.trim(),
      fecha: $("#d_fecha").value,
      hora: $("#d_hora").value,
      m3_mina: $("#d_mina").value,
      m3_desc_g1: $("#d_g1").value,
      m3_desc_g2: $("#d_g2").value,
      ticket_g1: $("#d_t1").value.trim(),
      ticket_g2: $("#d_t2").value.trim(),
      destino: $("#d_destino").value.trim()
    };
    try {
      await saveDescarga(payload, id);
      await loadDescargas();
    } catch (e) {
      showBannerError(e.message || String(e));
      throw e;
    }
  });

  // autocompletar por ID carga
  $("#d_idc")?.addEventListener("change", async () => {
    const v = $("#d_idc").value.trim(); if (!v) return;
    try {
      const c = await fetchJSON(`${API}/cargas/${encodeURIComponent(v)}`);
      $("#d_folio").value = c?.folio || "";
      $("#d_operador").value = cleanOperadorName(c?.operador || "");
      $("#d_mina").value = c?.m3_cargados || "";
      $("#d_destino").value = c?.destino || "";
      $("#d_hora").value = asHHMM(c?.hora || "");
    } catch (e) { console.warn(e); }
  });

  // Escáner (cámara + HID)
  const scanTicket = async (inputId) => {
    const el = document.getElementById(inputId);
    if ("BarcodeDetector" in window) {
      try {
        const detector = new BarcodeDetector({ formats: ["code_128", "ean_13", "ean_8", "qr_code"] });
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const video = document.createElement("video");
        video.srcObject = stream; video.playsInline = true; await video.play();
        const canvas = document.createElement("canvas"); const ctx = canvas.getContext("2d");
        let stopped = false;
        const stop = () => { if (stopped) return; stopped = true; stream.getTracks().forEach(t => t.stop()); };
        const tick = async () => {
          if (stopped) return;
          if (video.readyState === 4) {
            canvas.width = video.videoWidth; canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0);
            const bmp = await createImageBitmap(canvas);
            const codes = await detector.detect(bmp);
            if (codes.length) { el.value = codes[0].rawValue || codes[0].raw || ""; stop(); return; }
          }
          requestAnimationFrame(tick);
        };
        tick();
      } catch (e) {
        el.focus(); alert("Activa cámara o usa pistola láser.");
      }
    } else { el.focus(); alert("Con pistola láser: enfoca el input y escanea."); }
  };
  $("#scan1")?.addEventListener("click", () => scanTicket("d_t1"));
  $("#scan2")?.addEventListener("click", () => scanTicket("d_t2"));

  // HID: F9/F10 y limpiar con ENTER
  const hid = (inp) => {
    if (!inp || inp._hid) return;
    let last=0, buf='';
    inp.addEventListener('keydown', e=>{
      const now=performance.now(), fast=now-last<12; last=now;
      if(fast && e.key.length===1){ buf+=e.key; e.preventDefault(); return; }
      if(e.key==='Enter'){ const raw=(buf||inp.value||'')+''; inp.value = raw.replace(/\D+/g,''); buf=''; }
    });
    inp._hid=true;
  };
  hid($("#d_t1")); hid($("#d_t2"));
  document.addEventListener("keydown", (e) => {
    const dlg = document.querySelector("#modal[open]"); if (!dlg) return;
    if (e.key === "F9" && $("#d_t1")) { e.preventDefault(); $("#d_t1").focus(); $("#d_t1").select?.(); }
    if (e.key === "F10" && $("#d_t2")){ e.preventDefault(); $("#d_t2").focus(); $("#d_t2").select?.(); }
    if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") {
      e.preventDefault(); document.querySelector("#modalOk")?.click();
    }
  }, { once:true });
}
async function delDescarga(id) {
  if (!confirm("¿Eliminar descarga " + id + "?")) return;
  await fetchJSON(`${API}/descargas/${id}`, { method: "DELETE" });
  loadDescargas();
}

/* ================== CRUD: OPERADORES ================== */
async function openOperadorForm(id = null) {
  if (!CACHE.empresasLoaded) await refreshEmpresas();

  let o = { id: "", nombre: "", telefono: "", id_empresa: "", placas_tractocamion: "", placas_gondola1: "", placas_gondola2: "" };
  if (id) o = await fetchJSON(`${API}/operadores/${id}`);

  const idEmp = pickCI(o,"id_empresa","empresa_id","idEmp");
  const opts = [`<option value="">— Sin empresa —</option>`]
    .concat(Array.from(CACHE.empresas.entries()).map(([k,v]) =>
      `<option value="${k}" ${String(idEmp)===String(k)?"selected":""}>${v}</option>`)).join("");

  const html = `
    <div class="form-grid">
      <label>ID <input id="o_id" value="${pickCI(o,"id","numero_operador")}" ${id ? "disabled" : ""}></label>
      <label>Nombre <input id="o_nom" value="${pickCI(o,"nombre","nombre_operador") }"></label>
      <label>Teléfono <input id="o_tel" value="${pickCI(o,"telefono","numero_telefono") }"></label>
      <label>Empresa <select id="o_emp">${opts}</select></label>
      <label>Tracto <input id="o_tracto" value="${pickCI(o,"placas_tractocamion","placas_tracto")}"></label>
      <label>G1 <input id="o_g1" value="${pickCI(o,"placas_gondola1","gondola1")}"></label>
      <label>G2 <input id="o_g2" value="${pickCI(o,"placas_gondola2","gondola2")}"></label>
    </div>`;
  openModal(id ? `Editar operador #${pickCI(o,"id","numero_operador")}` : "Nuevo operador", html, async () => {
    const payload = {
      id: $("#o_id").value.trim(),
      nombre: $("#o_nom").value.trim(),
      telefono: $("#o_tel").value.trim(),
      id_empresa: $("#o_emp").value.trim() || null,
      placas_tractocamion: $("#o_tracto").value.trim(),
      placas_gondola1: $("#o_g1").value.trim(),
      placas_gondola2: $("#o_g2").value.trim()
    };
    if (id) await fetchJSON(`${API}/operadores/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    else await fetchJSON(`${API}/operadores`, { method: "POST", body: JSON.stringify(payload) });
    loadOperadores();
  });
}
async function delOperador(id) {
  if (!confirm("¿Eliminar operador " + id + "?")) return;
  await fetchJSON(`${API}/operadores/${id}`, { method: "DELETE" });
  loadOperadores();
}

/* ================== CRUD: EMPRESAS ================== */
async function openEmpresaForm(id = null) {
  let e = { nombre: "", plazo: 10, cuenta: "", banco: "" };
  if (id) {
    const raw = await fetchJSON(`${API}/empresas/${id}`);
    e = {
      nombre: pickCI(raw,"nombre","empresa","razon_social") || fuzzyPick(raw,"razon","empresa","nombre") || "",
      plazo:  Number(pickCI(raw,"plazo","plazo_dias","dias_plazo","dias","dias_credito","diaspago","plazo_pago") || fuzzyPick(raw,"plazo","dias","credito") || 10),
      cuenta: pickCI(raw,"cuenta","no_cuenta","numero_cuenta","cta","cuenta_bancaria","num_cuenta") || fuzzyPick(raw,"cuenta","bancaria") || "",
      banco:  pickCI(raw,"banco","nombre_banco","bank","institucion","banco_nombre") || fuzzyPick(raw,"banco","bank","institucion") || ""
    };
  }

  const html = `
    <div class="form-grid">
      <label>Nombre <input id="em_nom" value="${e.nombre}"></label>
      <label>Plazo (días) <input id="em_plazo" type="number" value="${e.plazo}"></label>
      <label>Cuenta <input id="em_cuenta" value="${e.cuenta}"></label>
      <label>Banco <input id="em_banco" value="${e.banco}"></label>
    </div>`;
  openModal(id ? `Editar empresa #${id}` : "Nueva empresa", html, async () => {
    const payload = {
      nombre: $("#em_nom").value.trim(),
      plazo:  Number($("#em_plazo").value || 0),
      cuenta: $("#em_cuenta").value.trim(),
      banco:  $("#em_banco").value.trim()
    };
    if (id) await fetchJSON(`${API}/empresas/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    else     await fetchJSON(`${API}/empresas`,        { method: "POST", body: JSON.stringify(payload) });

    await loadEmpresas();
    await refreshEmpresas();
    await loadOperadores();
  });
}
async function delEmpresa(id) {
  if (!confirm("¿Eliminar empresa " + id + "?")) return;
  await fetchJSON(`${API}/empresas/${id}`, { method: "DELETE" });
  await loadEmpresas();
  await refreshEmpresas();
  await loadOperadores();
}

/* ================== Reportes ================== */
function buildReportQS() {
  const qs = new URLSearchParams();

  const periodSel = document.querySelector("#periodoReporte") || document.querySelector("#repPeriod");
  if (periodSel) {
    const period = periodSel.value || "today";
    qs.set("period", period);
    if (period === "custom") {
      const f = $("#desdeReporte")?.value || $("#repFrom")?.value || "";
      const t = $("#hastaReporte")?.value || $("#repTo")?.value || "";
      if (f) qs.set("from", f);
      if (t) qs.set("to", t);
    } else if (period === "week" || period === "month" || period === "today") {
      const f = $("#desdeReporte")?.value || "";
      const t = $("#hastaReporte")?.value || "";
      if (f) qs.set("from", f);
      if (t) qs.set("to", t || f);
    }
    return qs.toString();
  }

  // compat anterior
  const from = $("#repFrom")?.value || "";
  const to   = $("#repTo")?.value || "";
  const agg  = $("#repTipo")?.value || "";
  if (from) qs.set("from", from);
  if (to)   qs.set("to", to);
  if (agg)  qs.set("tipo", agg);
  return qs.toString();
}
function openPdf(tipo) {
  const qs = buildReportQS();
  window.open(`${API}/reportes/${tipo}/pdf?${qs}`, "_blank");
}
function openPlantilla(tipo) {
  const rows = $("#plantillaRows")?.value || "";
  const qs = rows ? `?${new URLSearchParams({ rows }).toString()}` : "";
  window.open(`${API}/reportes/${tipo}/plantilla${qs}`, "_blank");
}

/* ================== UX extra ================== */
// seleccionar texto al enfocar inputs (útil para pistola HID)
document.addEventListener("focusin", (e) => {
  if (e.target.matches("input[type='text'], input:not([type]), input[type='number'], input[type='time']")) {
    e.target.select?.();
  }
});
