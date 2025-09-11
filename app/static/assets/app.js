// ===== Helpers =====
const API = "/api";
const $ = (s) => document.querySelector(s);

// on(el, 'click', handler)  ó  on(el, handler)  (asume 'click')
const on = (el, ev, fn) => {
  if (!el) return;
  if (typeof ev === "function" && !fn) {
    el.addEventListener("click", ev);
  } else {
    el.addEventListener(ev, fn);
  }
};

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
      ...authHeaders()
    }
  });
  const ct = res.headers.get("content-type") || "";
  let body = ct.includes("application/json") ? await res.json() : await res.text();
  if (!res.ok) {
    const msg = body?.detail || (typeof body === "string" ? body : JSON.stringify(body));
    throw new Error(msg);
  }
  return body;
}

// Primer valor válido (no null/undefined/"")
const pick = (obj, ...keys) => {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && String(v).trim?.() !== "") return v;
  }
  return "";
};

// Case-insensitive + alias directo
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

// Detección difusa: busca por "contiene" (case-insensitive)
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

// Limpia nombre de operador removiendo teléfono si viene como "Nombre | 555-..." (para Descargas)
const cleanOperadorName = (txt) => {
  if (!txt) return "";
  return String(txt).split("|")[0].trim();
};

// Formato hora base (devuelve HH:MM:SS)
const formatHoraFull = (val) => {
  if (val === null || val === undefined || val === "") return "";
  const n = Number(val);
  if (Number.isFinite(n)) {
    // segundos desde 00:00
    if (n >= 0 && n <= 86400) {
      const hh = Math.floor(n / 3600);
      const mm = Math.floor((n % 3600) / 60);
      const ss = Math.floor(n % 60);
      return `${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}:${String(ss).padStart(2,"0")}`;
    }
    // HHMMSS sin ceros iniciales
    let s = String(n);
    if (s.length <= 6) {
      s = s.padStart(6, "0");
      return `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`;
    }
  }
  // strings tipo "HHMM" o "HHMMSS"
  let s = String(val).replace(/\D/g, "");
  if (s.length === 4) return `${s.slice(0,2)}:${s.slice(2,4)}:00`;
  if (s.length === 6) return `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`;
  return String(val);
};

// Versión corta para tabla (HH:MM)
const formatHoraShort = (val) => {
  const full = formatHoraFull(val);
  if (!full) return "";
  return full.slice(0,5); // HH:MM
};

function openTab(name) {
  document.querySelectorAll("[data-panel]").forEach(p => p.classList.add("hide"));
  const p = document.querySelector(`[data-panel="${name}"]`);
  if (p) p.classList.remove("hide");
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.id === "tab-" + name));
}

// ===== Cache (Empresas) =====
const CACHE = {
  empresas: new Map(), // id -> nombre
  empresasLoaded: false,
};
const refreshEmpresas = async () => {
  try {
    const { items = [] } = await fetchJSON(`${API}/empresas`);
    CACHE.empresas.clear();
    items.forEach(e => {
      const id = String(pickCI(e,"id","id_empresa","empresa_id") || fuzzyPick(e,"id_empresa","empresa_id","id"));
      if (id) CACHE.empresas.set(id, pickCI(e,"nombre","empresa","razon_social") || fuzzyPick(e,"razon","empresa","nombre"));
    });
    CACHE.empresasLoaded = true;
  } catch (e) {
    console.warn("No pude cargar empresas:", e.message);
  }
};
const empresaName = (id) => {
  if (!id && id !== 0) return "";
  return CACHE.empresas.get(String(id)) || "";
};

// ===== Login =====
(function () {
  if (document.body.dataset.page !== "login") return;
  const form = $("#loginForm");
  on(form, "submit", async (e) => {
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

// ===== Dashboard =====
(function () {
  if (document.body.dataset.page !== "dashboard") return;
  if (!getToken()) { location.href = "/"; return; }

  refreshEmpresas();

  const tabKeyFromEl = (el) => {
    let key = (el.dataset.tab || el.dataset.target || el.id || "").toLowerCase();
    if (key.startsWith("tab-")) key = key.slice(4);
    if (!key) {
      const txt = (el.textContent || "").trim().toLowerCase();
      if (txt.includes("cargas")) key = "cargas";
      else if (txt.includes("descargas")) key = "descargas";
      else if (txt.includes("operadores")) key = "operadores";
      else if (txt.includes("empresas")) key = "empresas";
      else if (txt.includes("reportes")) key = "reportes";
    }
    return key;
  };

  document.addEventListener("click", (e) => {
    const btnTab = e.target.closest(".tab, [data-tab], [data-target]");
    if (btnTab) {
      const key = tabKeyFromEl(btnTab);
      if (!key) return;
      e.preventDefault();
      openTab(key);
      if (key === "cargas") loadCargas();
      else if (key === "descargas") loadDescargas();
      else if (key === "operadores") loadOperadores();
      else if (key === "empresas") loadEmpresas();
      return;
    }

    const btnLogout = e.target.closest("#btn-logout");
    if (btnLogout) { e.preventDefault(); clearToken(); location.href = "/"; return; }

    if (e.target.closest("#btnNewCarga")) { e.preventDefault(); openCargaForm(); return; }
    if (e.target.closest("#btnNewDescarga")) { e.preventDefault(); openDescargaForm(); return; }
    if (e.target.closest("#btnNewOperador")) { e.preventDefault(); openOperadorForm(); return; }
    if (e.target.closest("#btnNewEmpresa")) { e.preventDefault(); openEmpresaForm(); return; }

    if (e.target.closest("#btnFiltrarC")) { e.preventDefault(); loadCargas(); return; }
    if (e.target.closest("#btnFiltrarD")) { e.preventDefault(); loadDescargas(); return; }

    // ==== Reportes: soporta ambos sets de IDs ====
    // Antiguos:
    if (e.target.closest("#btnPdfCargas"))     { e.preventDefault(); openPdf("cargas"); return; }
    if (e.target.closest("#btnPdfDescargas"))  { e.preventDefault(); openPdf("descargas"); return; }
    if (e.target.closest("#btnPlantillaC"))    { e.preventDefault(); openPlantilla("cargas"); return; }
    if (e.target.closest("#btnPlantillaD"))    { e.preventDefault(); openPlantilla("descargas"); return; }
    // Nuevos:
    if (e.target.closest("#pdfCargas"))        { e.preventDefault(); openPdf("cargas"); return; }
    if (e.target.closest("#pdfDescargas"))     { e.preventDefault(); openPdf("descargas"); return; }
    if (e.target.closest("#pdfOperadores"))    { e.preventDefault(); openPdf("operadores"); return; }
    if (e.target.closest("#pdfEmpresas"))      { e.preventDefault(); openPdf("empresas"); return; }
    if (e.target.closest("#csvCargas"))        { e.preventDefault(); openPlantilla("cargas"); return; }
    if (e.target.closest("#csvDescargas"))     { e.preventDefault(); openPlantilla("descargas"); return; }
    if (e.target.closest("#csvOperadores"))    { e.preventDefault(); openPlantilla("operadores"); return; }
    if (e.target.closest("#csvEmpresas"))      { e.preventDefault(); openPlantilla("empresas"); return; }
  });

  const bindIf = (sel, fn) => { const el = document.querySelector(sel); if (el) el.addEventListener("click", (e)=>{ e.preventDefault(); fn(); }); };
  bindIf("#tab-cargas",     () => { openTab("cargas");     loadCargas(); });
  bindIf("#tab-descargas",  () => { openTab("descargas");  loadDescargas(); });
  bindIf("#tab-operadores", () => { openTab("operadores"); loadOperadores(); });
  bindIf("#tab-empresas",   () => { openTab("empresas");   loadEmpresas(); });
  bindIf("#tab-reportes",   () => { openTab("reportes");   /* lazy sin fetch */ });

  window.requestAnimationFrame(() => {
    openTab("cargas");
    loadCargas();
  });
})();

// ===== Loaders =====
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
    const horaFmt  = formatHoraShort(pickCI(r, "hora", "time"));
    const m3       = pickCI(r,"m3_cargados","m3_mina","m3");
    return `
      <tr>
        <td>${pickCI(r,"id","id_carga")}</td>
        <td>${pickCI(r,"folio","id_folio")}</td>
        <td>${pickCI(r,"fecha","date")}</td>
        <td>${horaFmt || "<span class='muted'>—</span>"}</td>
        <td>${operador || "<span class='muted'>—</span>"}</td>
        <td>${tracto   || "<span class='muted'>—</span>"}</td>
        <td>${g1       || "<span class='muted'>—</span>"}</td>
        <td>${g2       || "<span class='muted'>—</span>"}</td>
        <td class="num">${(m3 || m3 === 0) ? m3 : "<span class='muted'>—</span>"}</td>
        <td>${pickCI(r,"destino","ubicacion") || "<span class='muted'>—</span>"}</td>
        <td>
          <button class="btn-sm" onclick="openCargaForm(${JSON.stringify(pickCI(r,"id","id_carga"))})">Editar</button>
          <button class="btn-sm danger" onclick="delCarga(${JSON.stringify(pickCI(r,"id","id_carga"))})">Eliminar</button>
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
    const mMina = Number(pickCI(r,"m3_mina","m3_cargados") || 0);
    const g1 = Number(pickCI(r,"m3_desc_g1","m3_g1") || 0);
    const g2 = Number(pickCI(r,"m3_desc_g2","m3_g2") || 0);
    const total = +(g1 + g2).toFixed(2);
    const dif = +(total - mMina).toFixed(2);
    const difCls = dif < 0 ? "neg" : dif > 0 ? "pos" : "neu";

    // Operador SIN teléfono
    const operador = cleanOperadorName(pickCI(r,"operador","nombre_operador") || "");

    return `
      <tr>
        <td>${pickCI(r,"id","id_descarga")}</td>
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
          <button class="btn-sm" onclick="openDescargaForm(${JSON.stringify(pickCI(r,"id","id_descarga"))})">Editar</button>
          <button class="btn-sm danger" onclick="delDescarga(${JSON.stringify(pickCI(r,"id","id_descarga"))})">Eliminar</button>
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
        <td><button class="btn-sm" onclick="openEmpresaForm(${JSON.stringify(id)})">Editar</button>
            <button class="btn-sm danger" onclick="delEmpresa(${JSON.stringify(id)})">Eliminar</button></td>
      </tr>`;
  }).join("");
}

// ===== Modal helper =====
function openModal(title, inner, onok) {
  const dlg = $("#modal"), body = $("#modalBody"), ttl = $("#modalTitle"), ok = $("#modalOk");
  ttl.textContent = title; body.innerHTML = inner;
  const handler = (ev) => { ev.preventDefault(); dlg.close("ok"); ok.removeEventListener("click", handler); onok && onok(); };
  ok.addEventListener("click", handler);
  dlg.showModal();
}

// ===== Forms CRUD =====
async function openCargaForm(id = null) {
  let r = { fecha: new Date().toISOString().slice(0, 10) };
  if (id) r = await fetchJSON(`${API}/cargas/${id}`);
  const html = `
    <div class="form-grid">
      <label>Folio <input id="c_folio" value="\${r.folio || ""}"></label>
      <label>Fecha <input type="date" id="c_fecha" value="\${r.fecha || ""}"></label>
      <label>Hora <input id="c_hora" value="\${r.hora || ""}" placeholder="HHMMSS / HHMM / segundos"></label>
      <label>ID Operador <input id="c_idop" value="\${r.id_operador || ""}"></label>
      <label>Operador <input id="c_operador" value="\${r.operador || ""}" disabled></label>
      <label>Tracto <input id="c_tracto" value="\${r.placas_tracto || ""}"></label>
      <label>Góndola 1 <input id="c_g1" value="\${r.gondola1 || ""}"></label>
      <label>Góndola 2 <input id="c_g2" value="\${r.gondola2 || ""}"></label>
      <label>M³ cargados <input id="c_m3" value="\${r.m3_cargados || ""}"></label>
      <label>Destino <input id="c_destino" value="\${r.destino || ""}"></label>
    </div>`;
  openModal(id ? `Editar carga #${id}` : "Crear carga", html, async () => {
    const payload = {
      folio: $("#c_folio").value.trim(), fecha: $("#c_fecha").value, hora: $("#c_hora").value,
      id_operador: $("#c_idop").value.trim(), placas_tracto: $("#c_tracto").value.trim(),
      gondola1: $("#c_g1").value.trim(), gondola2: $("#c_g2").value.trim(),
      m3_cargados: $("#c_m3").value.trim(), destino: $("#c_destino").value.trim()
    };
    if (id) await fetchJSON(`${API}/cargas/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    else await fetchJSON(`${API}/cargas`, { method: "POST", body: JSON.stringify(payload) });
    loadCargas();
  });
  on($("#c_idop"), "change", async (e) => {
    const idv = e.target.value.trim(); if (!idv) return;
    try {
      const op = await fetchJSON(`${API}/operadores/${encodeURIComponent(idv)}`);
      $("#c_operador").value = op?.nombre_operador || op?.nombre || "";
      $("#c_tracto").value = op?.placas_tractocamion || "";
      $("#c_g1").value = op?.placas_gondola1 || "";
      $("#c_g2").value = op?.placas_gondola2 || "";
    } catch (err) { console.warn(err); }
  });
}
async function delCarga(id) {
  if (!confirm("¿Eliminar carga " + id + "?")) return;
  await fetchJSON(`${API}/cargas/${id}`, { method: "DELETE" });
  loadCargas();
}

async function openDescargaForm(id = null) {
  let r = { fecha: new Date().toISOString().slice(0, 10) };
  if (id) r = await fetchJSON(`${API}/descargas/${id}`);
  const html = `
    <div class="form-grid">
      <label>ID Carga <input id="d_idc" value="\${r.id_carga || ""}"></label>
      <label>Folio <input id="d_folio" value="\${r.folio || ""}" disabled></label>
      <label>Fecha <input type="date" id="d_fecha" value="\${r.fecha || ""}"></label>
      <label>Hora <input id="d_hora" value="${formatHoraShort(r.hora || "")}" disabled></label>
      <label>Operador <input id="d_operador" value="${cleanOperadorName(r.operador || "")}" disabled></label>
      <label>M³ mina <input id="d_mina" value="\${r.m3_mina || ""}"></label>
      <label>M³ G1 <input id="d_g1" value="\${r.m3_desc_g1 || ""}"></label>
      <label>M³ G2 <input id="d_g2" value="\${r.m3_desc_g2 || ""}"></label>
      <label>Ticket G1
        <div class="scanrow">
          <input id="d_t1" value="\${r.ticket_g1 || ""}">
          <button type="button" class="btn-sm scan-btn" id="scan1" style="color:#000;font-weight:700">Escanear</button>
        </div>
      </label>
      <label>Ticket G2
        <div class="scanrow">
          <input id="d_t2" value="\${r.ticket_g2 || ""}">
          <button type="button" class="btn-sm scan-btn" id="scan2" style="color:#000;font-weight:700">Escanear</button>
        </div>
      </label>
      <label>Destino <input id="d_destino" value="\${r.destino || ""}"></label>
    </div>`;
  openModal(id ? `Editar descarga #${id}` : "Crear descarga", html, async () => {
    const payload = {
      id_carga: $("#d_idc").value.trim(), fecha: $("#d_fecha").value, hora: $("#d_hora").value,
      m3_mina: $("#d_mina").value, m3_desc_g1: $("#d_g1").value, m3_desc_g2: $("#d_g2").value,
      ticket_g1: $("#d_t1").value.trim(), ticket_g2: $("#d_t2").value.trim(), destino: $("#d_destino").value.trim()
    };
    if (id) await fetchJSON(`${API}/descargas/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    else await fetchJSON(`${API}/descargas`, { method: "POST", body: JSON.stringify(payload) });
    loadDescargas();
  });
  on($("#d_idc"), "change", async () => {
    const v = $("#d_idc").value.trim(); if (!v) return;
    try {
      const c = await fetchJSON(`${API}/cargas/${encodeURIComponent(v)}`);
      $("#d_folio").value = c?.folio || "";
      $("#d_operador").value = cleanOperadorName(c?.operador || "");
      $("#d_mina").value = c?.m3_cargados || "";
      $("#d_destino").value = c?.destino || "";
    } catch (e) { console.warn(e); }
  });

  // Escaneo con cámara (fallback a pistola HID)
  const scanTicket = async (inputId) => {
    const el = document.getElementById(inputId);
    if ("BarcodeDetector" in window) {
      try {
        const detector = new BarcodeDetector({ formats: ["code_128", "ean_13", "ean_8", "qr_code"] });
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const video = document.createElement("video");
        video.srcObject = stream; video.playsInline = true; await video.play();
        const canvas = document.createElement("canvas"); const ctx = canvas.getContext("2d");
        const tick = async () => {
          if (video.readyState === 4) {
            canvas.width = video.videoWidth; canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0);
            const bmp = await createImageBitmap(canvas);
            const codes = await detector.detect(bmp);
            if (codes.length) { el.value = codes[0].rawValue || codes[0].raw || ""; stream.getTracks().forEach(t => t.stop()); return; }
          }
          requestAnimationFrame(tick);
        };
        tick();
      } catch (e) { el.focus(); alert("Activa cámara o usa pistola láser."); }
    } else { el.focus(); alert("Con pistola láser: enfoca el input y escanea."); }
  };
  on($("#scan1"), () => scanTicket("d_t1"));
  on($("#scan2"), () => scanTicket("d_t2"));
}
async function delDescarga(id) {
  if (!confirm("¿Eliminar descarga " + id + "?")) return;
  await fetchJSON(`${API}/descargas/${id}`, { method: "DELETE" });
  loadDescargas();
}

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
      <label>Empresa
        <select id="o_emp">${opts}</select>
      </label>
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

// ===== Reportes (PDF/Plantillas) =====

// Construye QS para periodo: si hay #repPeriod (today/week/month/custom) lo usa.
// Si no existe, mantiene compatibilidad con tus inputs #repFrom/#repTo y #repTipo.
function buildReportQS() {
  const qs = new URLSearchParams();

  const periodSel = document.querySelector("#repPeriod");
  if (periodSel) {
    const period = periodSel.value || "today";
    qs.set("period", period);
    if (period === "custom") {
      const f = $("#repFrom")?.value || "";
      const t = $("#repTo")?.value || "";
      if (f) qs.set("from", f);
      if (t) qs.set("to", t);
    }
    return qs.toString();
  }

  // compat anterior
  const from = $("#repFrom")?.value || "";
  const to   = $("#repTo")?.value || "";
  const agg  = $("#repTipo")?.value || ""; // si lo usabas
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
  // si usas #plantillaRows mantenemos compat, si no, va sin QS
  const rows = $("#plantillaRows")?.value || "";
  const qs = rows ? `?${new URLSearchParams({ rows }).toString()}` : "";
  window.open(`${API}/reportes/${tipo}/plantilla${qs}`, "_blank");
}

/* ===== UX extra para ESCÁNER HID (pistola) =====
   - Selecciona el texto al enfocar inputs (para sobreescribir rápido)
   - F7 -> enfoca Ticket G1; F8 -> Ticket G2 (cuando existan)
   - Enter dentro de un modal -> Guardar (equivalente click en "Guardar")
*/
document.addEventListener("focusin", (e) => {
  if (e.target.matches("input[type='text'], input:not([type]), input[type='number']")) {
    e.target.select?.();
  }
});
document.addEventListener("keydown", (e) => {
  const dlg = document.querySelector("#modal[open]");
  if (!dlg) return;

  if (e.key === "F7" && document.querySelector("#d_t1")) {
    e.preventDefault();
    document.querySelector("#d_t1").focus();
    return;
  }
  if (e.key === "F8" && document.querySelector("#d_t2")) {
    e.preventDefault();
    document.querySelector("#d_t2").focus();
    return;
  }
  if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") {
    e.preventDefault();
    document.querySelector("#modalOk")?.click();
  }
});
