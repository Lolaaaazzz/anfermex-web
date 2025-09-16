// ====================== Helpers base ======================
// API: usa window.API_BASE si existe; NO agrego /api automáticamente.
// Además, si la página está en https y el API viene en http, lo subo a https para evitar Mixed Content.
let API = (window.API_BASE && window.API_BASE.trim() !== "" ? window.API_BASE.trim() : location.origin)
  .replace(/\/+$/, "");
try {
  const locHttps = location.protocol === "https:";
  const apiUrl = new URL(API, location.href);
  if (locHttps && apiUrl.protocol === "http:") {
    apiUrl.protocol = "https:";
    API = apiUrl.toString().replace(/\/+$/, "");
  }
} catch (_) {}

const $ = (s) => document.querySelector(s);

// on(el, 'click', handler)  ó  on(el, handler)  (asume 'click')
const on = (el, ev, fn) => {
  if (!el) return;
  if (typeof ev === "function" && !fn) el.addEventListener("click", ev);
  else el.addEventListener(ev, fn);
};

function getToken() { return localStorage.getItem("token"); }
function setToken(t) { localStorage.setItem("token", t); }
function clearToken() { localStorage.removeItem("token"); }

function authHeaders() {
  const t = getToken();
  return t ? { Authorization: "Bearer " + t } : {};
}

// fetch JSON con timeout y mensajes claros
async function fetchJSON(url, opts = {}) {
  const controller = new AbortController();
  const to = setTimeout(() => controller.abort(), opts.timeout ?? 15000);

  try {
    const res = await fetch(url, {
      cache: "no-store",
      ...opts,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(opts.headers || {}),
        ...authHeaders()
      }
    });
    const ct = res.headers.get("content-type") || "";
    const body = ct.includes("application/json") ? await res.json() : await res.text();

    if (!res.ok) {
      const msg = body?.detail || body?.message || (typeof body === "string" ? body : JSON.stringify(body));
      throw new Error(msg || `HTTP ${res.status}`);
    }
    return body;

  } catch (err) {
    if (err.name === "AbortError") throw new Error("Timeout al llamar API (15s). Revisa conectividad del backend.");
    const msg = (err?.message || "").toLowerCase();
    if (msg.includes("failed to fetch") || msg.includes("network"))
      throw new Error("No se pudo contactar al API. Posibles causas: CORS bloqueado, URL incorrecta, HTTPS mezclado con HTTP o el servicio está caído.");
    throw err;
  } finally {
    clearTimeout(to);
  }
}

// POST/PUT fallbacks (manejan 405 cambiando ruta)
async function postFallback(urls, payload) {
  let lastErr = "No se pudo crear el recurso.";
  for (const u of urls) {
    try { return await fetchJSON(u, { method: "POST", body: JSON.stringify(payload) }); }
    catch (e) {
      const m = (e?.message || "").toLowerCase();
      if (m.includes("method not allowed") || m.includes("405")) { lastErr = e.message; continue; }
      throw e;
    }
  }
  throw new Error(lastErr);
}
async function putFallback(urls, payload) {
  let lastErr = "No se pudo actualizar el recurso.";
  for (const u of urls) {
    try { return await fetchJSON(u, { method: "PUT", body: JSON.stringify(payload) }); }
    catch (e) {
      const m = (e?.message || "").toLowerCase();
      if (m.includes("method not allowed") || m.includes("405")) { lastErr = e.message; continue; }
      throw e;
    }
  }
  throw new Error(lastErr);
}
function buildCreateUrls(resource) {
  const base = `${API}/${resource}`;
  return [base, `${base}/`, `${base}/create`, `${base}/crear`, `${base}/registrar`, `${base}/nuevo`, `${base}/alta`, `${base}/add`];
}
function buildUpdateUrls(resource, id) {
  const base = `${API}/${resource}/${encodeURIComponent(id)}`;
  return [base, `${base}/`];
}
async function apiCreate(resource, payload) { return await postFallback(buildCreateUrls(resource), payload); }
async function apiUpdate(resource, id, payload) { return await putFallback(buildUpdateUrls(resource, id), payload); }

// Normalizador de colecciones: [], {items:[]}, {rows:[]}, {data:[]}
const toItems = (data) => Array.isArray(data) ? data : (data?.items || data?.rows || data?.data || []);

// Coerciones limpias
const strOrNull = (v) => { const s = (v ?? "").toString().trim(); return s === "" ? null : s; };
const numOrNull = (v) => { const s = (v ?? "").toString().trim(); if (s === "") return null; const n = Number(s.replace(",", ".")); return Number.isFinite(n) ? n : null; };
const intOrNull = (v) => { const s = (v ?? "").toString().trim(); if (s === "") return null; const n = parseInt(s,10); return Number.isFinite(n) ? n : null; };

// pick helpers
const pick = (obj, ...keys) => { for (const k of keys) { const v = obj?.[k]; if (v !== undefined && v !== null && String(v).trim?.() !== "") return v; } return ""; };
const pickCI = (obj, ...keys) => {
  if (!obj) return "";
  const map = Object.fromEntries(Object.keys(obj).map(k => [k.toLowerCase(), k]));
  for (const k of keys) {
    if (k in obj && obj[k] != null && String(obj[k]).trim() !== "") return obj[k];
    const real = map[k.toLowerCase()];
    if (real && obj[real] != null && String(obj[real]).trim() !== "") return obj[real];
  }
  return "";
};
const fuzzyPick = (obj, ...needles) => {
  if (!obj) return "";
  const entries = Object.entries(obj);
  for (const n of needles) {
    const nlc = String(n).toLowerCase();
    const hit = entries.find(([k,v]) => k && String(k).toLowerCase().includes(nlc) && v != null && String(v).trim() !== "");
    if (hit) return hit[1];
  }
  return "";
};

// Formato/limpieza
const cleanOperadorName = (txt) => String(txt || "").split("|")[0].trim();
const formatHoraFull = (val) => {
  if (val === null || val === undefined || val === "") return "";
  const n = Number(val);
  if (Number.isFinite(n)) {
    if (n >= 0 && n <= 86400) {
      const hh = Math.floor(n/3600), mm = Math.floor((n%3600)/60), ss = Math.floor(n%60);
      return `${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}:${String(ss).padStart(2,"0")}`;
    }
    let s = String(n);
    if (s.length <= 6) { s = s.padStart(6,"0"); return `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`; }
  }
  let s = String(val).replace(/\D/g,"");
  if (s.length === 4) return `${s.slice(0,2)}:${s.slice(2,4)}:00`;
  if (s.length === 6) return `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`;
  return String(val);
};
const formatHoraShort = (val) => { const full = formatHoraFull(val); return full ? full.slice(0,5) : ""; };

// helpers para input time 24h
function anyToHHMM(val) { const full = formatHoraFull(val); return full ? full.slice(0,5) : ""; }
function hhmmToHHMMSS(s) {
  if (!s) return null;
  const parts = String(s).trim().split(":");
  let hh = parts[0] || "00", mm = parts[1] || "00", ss = parts[2] || "00";
  if (hh.length===1) hh="0"+hh; if (mm.length===1) mm="0"+mm; if (ss.length===1) ss="0"+ss;
  return `${hh}${mm}${ss}`;
}

function openTab(name) {
  document.querySelectorAll("[data-panel]").forEach(p => p.classList.add("hide"));
  const p = document.querySelector(`[data-panel="${name}"]`);
  if (p) p.classList.remove("hide");
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.id === "tab-" + name));
}

// ====================== Cache Empresas ======================
const CACHE = { empresas: new Map(), empresasLoaded: false };
const refreshEmpresas = async () => {
  try {
    const data = await fetchJSON(`${API}/empresas`);
    const items = toItems(data);
    CACHE.empresas.clear();
    items.forEach(e => {
      const id = String(pickCI(e,"id","id_empresa","empresa_id") || fuzzyPick(e,"id_empresa","empresa_id","id"));
      if (id) CACHE.empresas.set(id, pickCI(e,"nombre","empresa","razon_social") || fuzzyPick(e,"razon","empresa","nombre"));
    });
    CACHE.empresasLoaded = true;
  } catch (e) { console.warn("No pude cargar empresas:", e.message); }
};
const empresaName = (id) => (!id && id !== 0) ? "" : (CACHE.empresas.get(String(id)) || "");

// ====================== Login ======================
(function () {
  if (document.body.dataset.page !== "login") return;
  const form = $("#loginForm");
  on(form, "submit", async (e) => {
    e.preventDefault();
    const username = $("#user").value.trim();
    const password = $("#pass").value;
    if (!username || !password) return alert("Escribe usuario y contraseña");
    try {
      const data = await fetchJSON(`${API}/auth/login`, { method: "POST", body: JSON.stringify({ username, password }) });
      setToken(data.access_token);
      location.href = "/app/static/dashboard.html";
    } catch (err) { alert("Login inválido: " + err.message); }
  });
})();

// ====================== Dashboard ======================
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

    if (e.target.closest("#btn-logout")) { e.preventDefault(); clearToken(); location.href = "/"; return; }

    if (e.target.closest("#btnNewCarga"))     { e.preventDefault(); openCargaForm(); return; }
    if (e.target.closest("#btnNewDescarga"))  { e.preventDefault(); openDescargaForm(); return; }
    if (e.target.closest("#btnNewOperador"))  { e.preventDefault(); openOperadorForm(); return; }
    if (e.target.closest("#btnNewEmpresa"))   { e.preventDefault(); openEmpresaForm(); return; }

    if (e.target.closest("#btnFiltrarC")) { e.preventDefault(); loadCargas(); return; }
    if (e.target.closest("#btnFiltrarD")) { e.preventDefault(); loadDescargas(); return; }

    // Reportes (ids nuevos y viejos)
    if (e.target.closest("#btnPdfCargas")   || e.target.closest("#pdfCargas"))      { e.preventDefault(); openPdf("cargas"); return; }
    if (e.target.closest("#btnPdfDescargas")|| e.target.closest("#pdfDescargas"))   { e.preventDefault(); openPdf("descargas"); return; }
    if (e.target.closest("#btnPlantillaC")  || e.target.closest("#csvCargas"))      { e.preventDefault(); openPlantilla("cargas"); return; }
    if (e.target.closest("#btnPlantillaD")  || e.target.closest("#csvDescargas"))   { e.preventDefault(); openPlantilla("descargas"); return; }
    if (e.target.closest("#pdfOperadores")) { e.preventDefault(); openPdf("operadores"); return; }
    if (e.target.closest("#pdfEmpresas"))   { e.preventDefault(); openPdf("empresas"); return; }
    if (e.target.closest("#csvOperadores")) { e.preventDefault(); openPlantilla("operadores"); return; }
    if (e.target.closest("#csvEmpresas"))   { e.preventDefault(); openPlantilla("empresas"); return; }
  });

  const bindIf = (sel, fn) => { const el = document.querySelector(sel); if (el) el.addEventListener("click", (e)=>{ e.preventDefault(); fn(); }); };
  bindIf("#tab-cargas",     () => { openTab("cargas");     loadCargas(); });
  bindIf("#tab-descargas",  () => { openTab("descargas");  loadDescargas(); });
  bindIf("#tab-operadores", () => { openTab("operadores"); loadOperadores(); });
  bindIf("#tab-empresas",   () => { openTab("empresas");   loadEmpresas(); });
  bindIf("#tab-reportes",   () => { openTab("reportes");   });

  window.requestAnimationFrame(() => { openTab("cargas"); loadCargas(); });
})();

// ====================== Loaders ======================
async function loadCargas() {
  const tbody = $("#gridCargas tbody"); if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="11">Cargando...</td></tr>`;
  const qs = new URLSearchParams();
  const df = $("#filtroFechaDesdeC")?.value || ""; if (df) qs.set("date_from", df);
  const dt = $("#filtroFechaHastaC")?.value || ""; if (dt) qs.set("date_to", dt);
  qs.set("_", Date.now());
  let data;
  try { data = await fetchJSON(`${API}/cargas?${qs.toString()}`); }
  catch (e) { tbody.innerHTML = `<tr><td colspan="11">Error: ${e.message}</td></tr>`; return; }

  const items = toItems(data);
  tbody.innerHTML = items.map(r => {
    const operador = pickCI(r,"operador","nombre_operador","conductor","nombre");
    const tracto   = pickCI(r,"placas_tracto","placas_tractocamion","tracto");
    const g1       = pickCI(r,"gondola1","placas_gondola1","g1");
    const g2       = pickCI(r,"gondola2","placas_gondola2","g2");
    const horaFmt  = formatHoraShort(pickCI(r,"hora","time"));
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
  qs.set("_", Date.now());
  let data;
  try { data = await fetchJSON(`${API}/descargas?${qs.toString()}`); }
  catch (e) { tbody.innerHTML = `<tr><td colspan="12">Error: ${e.message}</td></tr>`; return; }

  const items = toItems(data);
  tbody.innerHTML = items.map(r => {
    const mMina = Number(pickCI(r,"m3_mina","m3_cargados") || 0);
    const g1 = Number(pickCI(r,"m3_desc_g1","m3_g1") || 0);
    const g2 = Number(pickCI(r,"m3_desc_g2","m3_g2") || 0);
    const total = +(g1 + g2).toFixed(2);
    const dif = +(total - mMina).toFixed(2);
    const difCls = dif < 0 ? "neg" : dif > 0 ? "pos" : "neu";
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
  let items = [];
  try { const data = await fetchJSON(`${API}/operadores`); items = toItems(data); }
  catch (err) { tb.innerHTML = `<tr><td colspan="8">Error: ${err.message}</td></tr>`; return; }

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
  let items = [];
  try { const data = await fetchJSON(`${API}/empresas`); items = toItems(data); }
  catch (err) { tb.innerHTML = `<tr><td colspan="6">Error: ${err.message}</td></tr>`; return; }

  // refresca cache
  CACHE.empresas.clear();
  items.forEach(e => {
    const id = String(pickCI(e,"id","id_empresa","empresa_id") || fuzzyPick(e,"id_empresa","empresa_id","id"));
    if (id) CACHE.empresas.set(id, pickCI(e,"nombre","empresa","razon_social") || fuzzyPick(e,"razon","empresa","nombre"));
  });
  CACHE.empresasLoaded = true;

  tb.innerHTML = items.map(e => {
    const id     = pickCI(e,"id","id_empresa","empresa_id") || fuzzyPick(e,"id_empresa","empresa_id","id");
    const nombre = pickCI(e,"nombre","empresa","razon_social") || fuzzyPick(e,"razon","empresa","nombre");
    const plazo  = pickCI(e,"plazo","plazo_dias","dias_plazo","dias","dias_credito","diaspago","plazo_pago") || fuzzyPick(e,"plazo","dias","credito");
    const cuenta = pickCI(e,"cuenta","no_cuenta","numero_cuenta","cta","cuenta_bancaria","num_cuenta") || fuzzyPick(e,"cuenta","bancaria");
    const banco  = pickCI(e,"banco","nombre_banco","bank","institucion","banco_nombre") || fuzzyPick(e,"banco","bank","institucion");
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

// ====================== Modal reutilizable ======================
function openModal(title, inner, onok) {
  const dlg = $("#modal"), body = $("#modalBody"), ttl = $("#modalTitle"), ok = $("#modalOk");
  ttl.textContent = title;
  body.innerHTML = `<div id="modalMsg" class="modal-msg" style="display:none;margin-bottom:8px;padding:8px;border-radius:6px;background:#ffecec;border:1px solid #ffb3b3;color:#7a0000;font-size:13px;"></div>` + inner;

  const msgEl = $("#modalMsg");
  const showErr = (txt) => { if (!msgEl) return; msgEl.textContent = txt || "Error"; msgEl.style.display = "block"; };
  const clearErr = () => { if (!msgEl) return; msgEl.textContent = ""; msgEl.style.display = "none"; };

  const handler = async (ev) => {
    ev.preventDefault();
    clearErr();
    ok.disabled = true;
    try {
      await (onok?.()); // si lanza error, NO cerramos
      dlg.close("ok");
    } catch (err) {
      showErr(err?.message || String(err));
    } finally {
      ok.disabled = false;
    }
  };
  ok.addEventListener("click", handler, { once: true });
  dlg.showModal();
}

// ====================== CRUD: Cargas ======================
async function openCargaForm(id = null) {
  let r = { fecha: new Date().toISOString().slice(0, 10) };
  if (id) r = await fetchJSON(`${API}/cargas/${id}`);
  const html = `
    <div class="form-grid">
      <label>Folio <input id="c_folio" value="${r.folio || ""}"></label>
      <label>Fecha <input type="date" id="c_fecha" value="${r.fecha || ""}"></label>
      <label>Hora <input id="c_hora" type="time" step="1" value="${anyToHHMM(r.hora || "")}"></label>
      <label>ID Operador <input id="c_idop" value="${r.id_operador || ""}"></label>
      <label>Operador <input id="c_operador" value="${r.operador || ""}" disabled></label>
      <label>Tracto <input id="c_tracto" value="${r.placas_tracto || ""}"></label>
      <label>Góndola 1 <input id="c_g1" value="${r.gondola1 || ""}"></label>
      <label>Góndola 2 <input id="c_g2" value="${r.gondola2 || ""}"></label>
      <label>M³ cargados <input id="c_m3" value="${r.m3_cargados || ""}"></label>
      <label>Destino <input id="c_destino" value="${r.destino || ""}"></label>
    </div>`;
  openModal(id ? `Editar carga #${id}` : "Crear carga", html, async () => {
    const payload = {
      folio:         strOrNull($("#c_folio").value),
      fecha:         $("#c_fecha").value || null,
      hora:          hhmmToHHMMSS($("#c_hora").value), // HHMMSS
      id_operador:   strOrNull($("#c_idop").value),
      placas_tracto: strOrNull($("#c_tracto").value),
      gondola1:      strOrNull($("#c_g1").value),
      gondola2:      strOrNull($("#c_g2").value),
      m3_cargados:   numOrNull($("#c_m3").value),
      destino:       strOrNull($("#c_destino").value)
    };
    if (id) await apiUpdate("cargas", id, payload);
    else     await apiCreate("cargas", payload);

    const fFrom = $("#filtroFechaDesdeC"), fTo = $("#filtroFechaHastaC");
    if ((fFrom?.value || fTo?.value) && payload.fecha) {
      const ok = (!fFrom.value || fFrom.value <= payload.fecha) && (!fTo.value || payload.fecha <= fTo.value);
      if (!ok) alert(`Guardado OK.\nNota: la fecha ${payload.fecha} queda fuera del filtro actual.`);
    }
    openTab("cargas");
    await loadCargas();
  });

  on($("#c_idop"), "change", async (e) => {
    const idv = e.target.value.trim(); if (!idv) return;
    try {
      const op = await fetchJSON(`${API}/operadores/${encodeURIComponent(idv)}`);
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

// ====================== CRUD: Descargas ======================
async function openDescargaForm(id = null) {
  let r = { fecha: new Date().toISOString().slice(0, 10) };
  if (id) r = await fetchJSON(`${API}/descargas/${id}`);
  const html = `
    <div class="form-grid">
      <label>ID Carga <input id="d_idc" value="${r.id_carga || ""}"></label>
      <label>Folio <input id="d_folio" value="${r.folio || ""}" disabled></label>
      <label>Fecha <input type="date" id="d_fecha" value="${r.fecha || ""}"></label>
      <label>Hora <input id="d_hora" value="${formatHoraShort(r.hora || "")}" disabled></label>
      <label>Operador <input id="d_operador" value="${cleanOperadorName(r.operador || "")}" disabled></label>
      <label>M³ mina <input id="d_mina" value="${r.m3_mina || ""}"></label>
      <label>M³ G1 <input id="d_g1" value="${r.m3_desc_g1 || ""}"></label>
      <label>M³ G2 <input id="d_g2" value="${r.m3_desc_g2 || ""}"></label>
      <label>Ticket G1
        <div class="scanrow">
          <input id="d_t1" class="no-enter" autocomplete="off" inputmode="numeric" value="${r.ticket_g1 || ""}">
          <button type="button" class="btn-sm scan-btn" id="scan1">Escanear</button>
        </div>
      </label>
      <label>Ticket G2
        <div class="scanrow">
          <input id="d_t2" class="no-enter" autocomplete="off" inputmode="numeric" value="${r.ticket_g2 || ""}">
          <button type="button" class="btn-sm scan-btn" id="scan2">Escanear</button>
        </div>
      </label>
      <label>Destino <input id="d_destino" value="${r.destino || ""}"></label>
    </div>`;
  openModal(id ? `Editar descarga #${id}` : "Crear descarga", html, async () => {
    const payload = {
      id_carga:     intOrNull($("#d_idc").value),
      fecha:        $("#d_fecha").value || null,
      hora:         strOrNull($("#d_hora").value),
      m3_mina:      numOrNull($("#d_mina").value),
      m3_desc_g1:   numOrNull($("#d_g1").value),
      m3_desc_g2:   numOrNull($("#d_g2").value),
      ticket_g1:    strOrNull($("#d_t1").value),
      ticket_g2:    strOrNull($("#d_t2").value),
      destino:      strOrNull($("#d_destino").value)
    };
    if (id) await apiUpdate("descargas", id, payload);
    else     await apiCreate("descargas", payload);
    loadDescargas();
  });

  // Enter no cierra modal cuando se usa pistola HID
  ["d_t1","d_t2"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); } });
  });

  // Autorrelleno desde ID Carga
  on($("#d_idc"), "change", async () => {
    const v = $("#d_idc").value.trim(); if (!v) return;
    try {
      const c = await fetchJSON(`${API}/cargas/${encodeURIComponent(v)}`);
      $("#d_folio").value    = c?.folio || "";
      $("#d_operador").value = cleanOperadorName(c?.operador || "");
      $("#d_mina").value     = c?.m3_cargados || "";
      $("#d_destino").value  = c?.destino || "";
    } catch (e) { console.warn(e); }
  });

  // ===== Escáner cámara =====
  let _scanState = { stream: null, looping: false, track: null, torch: false };
  const stopScanner = () => {
    try { _scanState.looping = false; } catch {}
    try { _scanState.track?.applyConstraints?.({ advanced: [{ torch: false }] }); } catch {}
    try { _scanState.stream?.getTracks()?.forEach(t => t.stop()); } catch {}
    _scanState = { stream: null, looping: false, track: null, torch: false };
    document.querySelector("#scanOverlay")?.remove();
  };
  document.querySelector("#modal")?.addEventListener("close", stopScanner, { once: true });

  async function startScanner(inputId) {
    if (_scanState.stream) stopScanner();

    if (location.protocol !== "https:" && location.hostname !== "localhost") {
      alert("Para usar la cámara necesitas HTTPS (localhost en dev sí funciona).");
      return;
    }

    const overlay = document.createElement("div");
    overlay.id = "scanOverlay";
    overlay.style.cssText = `
      position: fixed; inset: 0; background: rgba(0,0,0,.6);
      display:flex; align-items:center; justify-content:center; z-index: 9999;
    `;
    overlay.innerHTML = `
      <div style="background:#111;border:1px solid #333;border-radius:12px; padding:16px; width:min(460px, 92vw); color:#eaeaf0;">
        <div style="display:flex; gap:8px; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <strong>Escanear código</strong>
          <div style="display:flex; gap:8px;">
            <button id="scanTorch" class="btn-sm scan-btn" title="Linterna">Linterna</button>
            <button id="scanCancel" class="btn-sm scan-btn">Cancelar</button>
          </div>
        </div>
        <video id="scanVideo" style="width:100%;border-radius:8px; background:#000;" playsinline muted></video>
        <div style="margin-top:10px; font-size:12px; opacity:.8">
          Apunta el código al centro. Se cerrará al detectar.
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelector("#scanCancel").addEventListener("click", stopScanner);

    if (!("BarcodeDetector" in window)) {
      stopScanner();
      alert("Tu navegador no soporta lectura por cámara aquí. Usa pistola HID (lector) como teclado.");
      document.getElementById(inputId)?.focus();
      return;
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
    } catch (err) {
      stopScanner();
      const msg =
        err.name === "NotAllowedError" ? "Permiso de cámara denegado."
      : err.name === "NotFoundError"   ? "No se encontró cámara disponible."
      : err.name === "NotReadableError"? "La cámara está en uso por otra app."
      : err.name === "SecurityError"   ? "Bloqueo de seguridad (HTTPS requerido)."
      : `No se pudo abrir la cámara: ${err.message}`;
      alert(msg + " Usa pistola HID como alternativa.");
      document.getElementById(inputId)?.focus();
      return;
    }

    _scanState.stream = stream;
    const video = overlay.querySelector("#scanVideo");
    video.srcObject = stream;
    await video.play();

    _scanState.track = stream.getVideoTracks?.()[0] || null;
    const torchBtn  = overlay.querySelector("#scanTorch");
    const canTorch  = !!_scanState.track?.getCapabilities?.().torch;
    torchBtn.style.display = canTorch ? "inline-block" : "none";
    torchBtn.addEventListener("click", async () => {
      if (!canTorch) return;
      _scanState.torch = !_scanState.torch;
      try { await _scanState.track.applyConstraints({ advanced: [{ torch: _scanState.torch }] }); }
      catch (e) { console.debug("No se pudo cambiar linterna:", e?.message || e); }
    });

    const formats = ["qr_code","code_128","code_39","codabar","ean_13","ean_8","itf","pdf417","upc_a","upc_e","data_matrix","aztec"];
    const detector = new BarcodeDetector({ formats });

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    _scanState.looping = true;
    let lastTime = 0;

    const loop = async (ts) => {
      if (!_scanState.looping) return;
      if (ts - lastTime < 66) { requestAnimationFrame(loop); return; }
      lastTime = ts;

      if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        try {
          const bmp = await createImageBitmap(canvas);
          const codes = await detector.detect(bmp);
          if (codes && codes.length) {
            const val = codes[0]?.rawValue || codes[0]?.raw || "";
            const el = document.getElementById(inputId);
            if (el) { el.value = val; el.focus(); el.select?.(); }
            stopScanner();
            return;
          }
        } catch (e) { /* seguimos */ }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  on($("#scan1"), () => startScanner("d_t1"));
  on($("#scan2"), () => startScanner("d_t2"));
}
async function delDescarga(id) {
  if (!confirm("¿Eliminar descarga " + id + "?")) return;
  await fetchJSON(`${API}/descargas/${id}`, { method: "DELETE" });
  loadDescargas();
}

// ====================== CRUD: Operadores ======================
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
      id:                     intOrNull($("#o_id").value), // si backend espera string: usa strOrNull
      nombre:                 strOrNull($("#o_nom").value),
      telefono:               strOrNull($("#o_tel").value),
      id_empresa:             intOrNull($("#o_emp").value),
      placas_tractocamion:    strOrNull($("#o_tracto").value),
      placas_gondola1:        strOrNull($("#o_g1").value),
      placas_gondola2:        strOrNull($("#o_g2").value)
    };
    if (id) await apiUpdate("operadores", id, payload);
    else     await apiCreate("operadores", payload);
    loadOperadores();
  });
}
async function delOperador(id) {
  if (!confirm("¿Eliminar operador " + id + "?")) return;
  await fetchJSON(`${API}/operadores/${id}`, { method: "DELETE" });
  loadOperadores();
}

// ====================== CRUD: Empresas ======================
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
    if (id) await apiUpdate("empresas", id, payload);
    else     await apiCreate("empresas", payload);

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

// ====================== Reportes ======================
function buildReportQS() {
  const qs = new URLSearchParams();
  const periodSel = document.querySelector("#periodoReporte") || document.querySelector("#repPeriod");
  if (periodSel) {
    const period = periodSel.value || "today";
    qs.set("period", period);
    if (period === "custom") {
      const f = ($("#desdeReporte") || $("#repFrom"))?.value || "";
      const t = ($("#hastaReporte") || $("#repTo"))?.value || "";
      if (f) qs.set("from", f);
      if (t) qs.set("to", t);
    }
    return qs.toString();
  }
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

// ====================== UX HID (pistola) ======================
document.addEventListener("focusin", (e) => {
  if (e.target.matches("input[type='text'], input:not([type]), input[type='number'], input[type='time']")) e.target.select?.();
});
document.addEventListener("keydown", (e) => {
  const dlg = document.querySelector("#modal[open]");
  if (!dlg) return;

  if (e.key === "F7" && document.querySelector("#d_t1")) { e.preventDefault(); document.querySelector("#d_t1").focus(); return; }
  if (e.key === "F8" && document.querySelector("#d_t2")) { e.preventDefault(); document.querySelector("#d_t2").focus(); return; }

  const isNoEnter = e.target?.closest?.(".no-enter");
  const scanOpen  = !!document.querySelector("#scanOverlay");

  if (e.key === "Enter" && e.target.tagName !== "TEXTAREA" && !isNoEnter && !scanOpen) {
    e.preventDefault();
    document.querySelector("#modalOk")?.click();
  }
});
