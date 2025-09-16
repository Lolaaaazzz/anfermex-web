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
    cache: "no-store", // evita respuestas cacheadas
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
    const msg = body?.detail || body?.message || (typeof body === "string" ? body : JSON.stringify(body));
    throw new Error(msg);
  }
  return body;
}

// ===== Helpers de fallback para POST/PUT (evita 405) =====
async function postFallback(urls, payload) {
  let lastErr = "No se pudo crear el recurso.";
  for (const url of urls) {
    try {
      return await fetchJSON(url, { method: "POST", body: JSON.stringify(payload) });
    } catch (e) {
      const msg = (e?.message || "").toLowerCase();
      if (msg.includes("method not allowed") || msg.includes("405")) { lastErr = e.message; continue; }
      throw e; // otro error: lo mostramos
    }
  }
  throw new Error(lastErr);
}
async function putFallback(urls, payload) {
  let lastErr = "No se pudo actualizar el recurso.";
  for (const url of urls) {
    try {
      return await fetchJSON(url, { method: "PUT", body: JSON.stringify(payload) });
    } catch (e) {
      const msg = (e?.message || "").toLowerCase();
      if (msg.includes("method not allowed") || msg.includes("405")) { lastErr = e.message; continue; }
      throw e;
    }
  }
  throw new Error(lastErr);
}
function buildCreateUrls(resource) {
  const base = `${API}/${resource}`;
  return [
    `${base}`, `${base}/`, `${base}/create`, `${base}/crear`, `${base}/registrar`, `${base}/nuevo`, `${base}/alta`, `${base}/add`
  ];
}
function buildUpdateUrls(resource, id) {
  const base = `${API}/${resource}/${encodeURIComponent(id)}`;
  return [`${base}`, `${base}/`];
}
async function apiCreate(resource, payload) {
  return await postFallback(buildCreateUrls(resource), payload);
}
async function apiUpdate(resource, id, payload) {
  return await putFallback(buildUpdateUrls(resource, id), payload);
}

// Normaliza respuestas: [], {items:[]}, {rows:[]}, {data:[]}
const toItems = (data) => {
  if (Array.isArray(data)) return data;
  if (data?.items) return data.items;
  if (data?.rows)  return data.rows;
  if (data?.data)  return data.data;
  return [];
};

// Coerción de tipos para payloads
const strOrNull = (v) => {
  const s = (v ?? "").toString().trim();
  return s === "" ? null : s;
};
const numOrNull = (v) => {
  const s = (v ?? "").toString().trim();
  if (s === "") return null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
const intOrNull = (v) => {
  const s = (v ?? "").toString().trim();
  if (s === "") return null;
  const n = parseInt(s, 10);
  return Number.isFinite(n) ? n : null;
};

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

// Detección difusa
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

// Limpia nombre operador (quita " | teléfono")
const cleanOperadorName = (txt) => String(txt || "").split("|")[0].trim();

// Formato hora
const formatHoraFull = (val) => {
  if (val === null || val === undefined || val === "") return "";
  const n = Number(val);
  if (Number.isFinite(n)) {
    if (n >= 0 && n <= 86400) {
      const hh = Math.floor(n / 3600), mm = Math.floor((n % 3600) / 60), ss = Math.floor(n % 60);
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
const formatHoraShort = (val) => {
  const full = formatHoraFull(val);
  return full ? full.slice(0,5) : "";
};

function openTab(name) {
  document.querySelectorAll("[data-panel]").forEach(p => p.classList.add("hide"));
  const p = document.querySelector(`[data-panel="${name}"]`);
  if (p) p.classList.remove("hide");
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.id === "tab-" + name));
}

// ===== Cache (Empresas) =====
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
      const data = await fetchJSON(`${API}/auth/login`, { method: "POST", body: JSON.stringify({ username, password }) });
      setToken(data.access_token);
      location.href = "/app/static/dashboard.html";
    } catch (err) { alert("Login inválido: " + err.message); }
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

    // Reportes (ids nuevos y viejos)
    if (e.target.closest("#btnPdfCargas") || e.target.closest("#pdfCargas"))       { e.preventDefault(); openPdf("cargas"); return; }
    if (e.target.closest("#btnPdfDescargas") || e.target.closest("#pdfDescargas")) { e.preventDefault(); openPdf("descargas"); return; }
    if (e.target.closest("#btnPlantillaC") || e.target.closest("#csvCargas"))      { e.preventDefault(); openPlantilla("cargas"); return; }
    if (e.target.closest("#btnPlantillaD") || e.target.closest("#csvDescargas"))   { e.preventDefault(); openPlantilla("descargas"); return; }
    if (e.target.closest("#pdfOperadores"))                                        { e.preventDefault(); openPdf("operadores"); return; }
    if (e.target.closest("#pdfEmpresas"))                                          { e.preventDefault(); openPdf("empresas"); return; }
    if (e.target.closest("#csvOperadores"))                                        { e.preventDefault(); openPlantilla("operadores"); return; }
    if (e.target.closest("#csvEmpresas"))                                          { e.preventDefault(); openPlantilla("empresas"); return; }
  });

  const bindIf = (sel, fn) => { const el = document.querySelector(sel); if (el) el.addEventListener("click", (e)=>{ e.preventDefault(); fn(); }); };
  bindIf("#tab-cargas",     () => { openTab("cargas");     loadCargas(); });
  bindIf("#tab-descargas",  () => { openTab("descargas");  loadDescargas(); });
  bindIf("#tab-operadores", () => { openTab("operadores"); loadOperadores(); });
  bindIf("#tab-empresas",   () => { openTab("empresas");   loadEmpresas(); });
  bindIf("#tab-reportes",   () => { openTab("reportes");   });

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

// ===== Modal helper (NO se cierra si hay error) =====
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
      await (onok?.());  // si onok lanza error, NO cerramos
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

// ===== Forms CRUD =====
async function openCargaForm(id = null) {
  let r = { fecha: new Date().toISOString().slice(0, 10) };
  if (id) r = await fetchJSON(`${API}/cargas/${id}`);
  const html = `
    <div class="form-grid">
      <label>Folio <input id="c_folio" value="${r.folio || ""}"></label>
      <label>Fecha <input type="date" id="c_fecha" value="${r.fecha || ""}"></label>
      <label>Hora <input id="c_hora" value="${r.hora || ""}" placeholder="HHMMSS / HHMM / segundos"></label>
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
      hora:          strOrNull($("#c_hora").value),
      id_operador:   strOrNull($("#c_idop").value),   // si backend quiere num: intOrNull
      placas_tracto: strOrNull($("#c_tracto").value),
      gondola1:      strOrNull($("#c_g1").value),
      gondola2:      strOrNull($("#c_g2").value),
      m3_cargados:   numOrNull($("#c_m3").value),
      destino:       strOrNull($("#c_destino").value)
    };
    if (id) await apiUpdate("cargas", id, payload);
    else     await apiCreate("cargas", payload);

    // Aviso si la fecha queda fuera del filtro actual
    const fFrom = $("#filtroFechaDesdeC"), fTo = $("#filtroFechaHastaC");
    if ((fFrom?.value || fTo?.value) && payload.fecha) {
      const ok =
        (!fFrom.value || fFrom.value <= payload.fecha) &&
        (!fTo.value   || payload.fecha <= fTo.value);
      if (!ok) { alert(`Guardado OK.\nNota: la fecha ${payload.fecha} queda fuera del filtro actual.`); }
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
      <label>M³ mina <in