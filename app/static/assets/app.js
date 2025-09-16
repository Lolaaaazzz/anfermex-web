// ============================
// ANFERMEX • app.js (v13+)
// ============================

// ===== Helpers base =====
const API = (window.API_BASE || "/api").replace(/\/+$/, "");
const $ = (s, r = document) => r.querySelector(s);

function getToken() { try { return localStorage.getItem("token") || localStorage.getItem("anf_token") || ""; } catch { return ""; } }
function setToken(t) { try { localStorage.setItem("token", t); } catch {} }
function clearToken() { try { localStorage.removeItem("token"); } catch {} }
function authHeaders() {
  const t = getToken();
  return t ? { Authorization: "Bearer " + t } : {};
}

async function fetchJSON(url, opts = {}) {
  // Normaliza /api relativo para que respete API_BASE
  const fullUrl = (()=>{
    try {
      const u = new URL(url, location.href);
      if (u.origin === location.origin && u.pathname.startsWith("/api")) {
        const tail = u.pathname.replace(/^\/api/, "");
        return new URL(API + tail + u.search + u.hash, location.origin).toString();
      }
      return url;
    } catch { return url; }
  })();

  const res = await fetch(fullUrl, {
    ...opts,
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json",
      ...(opts.headers || {}),
      ...authHeaders()
    },
    cache: "no-store",
  });
  const ct = res.headers.get("content-type") || "";
  const body = ct.includes("application/json") ? await res.json().catch(()=> ({})) : await res.text().catch(()=> "");
  if (!res.ok) {
    const msg = body?.detail || body?.message || (typeof body === "string" ? body : JSON.stringify(body));
    const err = new Error(msg || `${res.status} ${res.statusText}`);
    err.status = res.status;
    err.url = fullUrl;
    throw err;
  }
  return body;
}

// Fallback para creación/edición cuando el backend no acepta POST /api/{recurso}
async function sendJSONWithFallback(type, payload, mode) {
  const base = API;
  const pathsCreate = [
    `${base}/${type}`,
    `${base}/${type}/crear`,
    `${base}/${type}/create`,
    `${base}/${type}/nuevo`,
    `${base}/${type}/registrar`,
  ];
  const methodsCreate = ["POST","PUT"];

  const attempts = [];
  if (mode === "create") {
    for (const p of pathsCreate) for (const m of methodsCreate) attempts.push({ url: p, method: m });
  } else {
    const id = payload?.id ?? payload?.id_carga ?? payload?.id_descarga ?? payload?.id_operador ?? payload?.id_empresa;
    const candidates = [
      `${base}/${type}/${encodeURIComponent(id)}`,
      `${base}/${type}/update/${encodeURIComponent(id)}`,
      `${base}/${type}/editar/${encodeURIComponent(id)}`
    ];
    for (const p of candidates) for (const m of ["PUT","POST"]) attempts.push({ url: p, method: m });
  }

  let lastErr;
  for (const t of attempts) {
    try {
      const res = await fetch(t.url, {
        method: t.method,
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const ct = res.headers.get("content-type") || "";
        return ct.includes("application/json") ? await res.json() : await res.text();
      }
      // Si es error de ruta/método, seguimos probando
      if (![404,405,501].includes(res.status)) {
        const msg = await res.text().catch(()=> "");
        throw new Error(`${res.status} ${res.statusText} — ${msg}`);
      }
      lastErr = new Error(`${res.status} ${res.statusText} @ ${t.method} ${t.url}`);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error(`No hay endpoint compatible para ${type} (${mode})`);
}

// Primer valor válido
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

// Limpia nombre de operador removiendo teléfono si viene como "Nombre | 555-..."
const cleanOperadorName = (txt) => {
  if (!txt) return "";
  return String(txt).split("|")[0].trim();
};

// ===== Formato de hora =====
// Acepta: "HH:MM", "HH:MM:SS", "HHMM", "HHMMSS", segundos, o "25,500" == 02:55:00? (mantendremos flexible)
const formatHoraFull = (val) => {
  if (val === null || val === undefined || val === "") return "";
  const n = Number(String(val).replace(/[^\d]/g, ""));
  // HHMM o HHMMSS
  if (!isNaN(n)) {
    let s = String(n);
    if (s.length === 4) { s = s.padStart(4,"0"); return `${s.slice(0,2)}:${s.slice(2,4)}:00`; }
    if (s.length === 6) { return `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`; }
    if (n >= 0 && n <= 86400) {
      // segundos
      const hh = Math.floor(n / 3600);
      const mm = Math.floor((n % 3600) / 60);
      const ss = Math.floor(n % 60);
      return `${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}:${String(ss).padStart(2,"0")}`;
    }
  }
  // Texto "HH:MM" o "HH:MM:SS"
  const m = String(val).match(/^(\d{1,2}):?(\d{2})(?::?(\d{2}))?$/);
  if (m) return `${String(m[1]).padStart(2,"0")}:${m[2]}:${m[3]||"00"}`;
  return String(val);
};
const formatHoraShort = (val) => {
  const full = formatHoraFull(val);
  return full ? full.slice(0,5) : "";
};

// ===== Tabs =====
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

// ===== LOGIN =====
(function () {
  if (document.body.dataset.page !== "login") return;
  const form = $("#loginForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = $("#user").value.trim();
    const password = $("#pass").value;
    if (!username || !password) return alert("Escribe usuario y contraseña");
    try {
      const data = await fetchJSON(`${API}/auth/login`, {
        method: "POST",
        body: JSON.stringify({ username, password })
      });
      const token = data?.access_token || data?.token;
      if (token) setToken(token);
      location.href = "/app/static/dashboard.html";
    } catch (err) {
      alert("Login inválido: " + (err.message || "Error"));
    }
  });
})();

// ===== DASHBOARD =====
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
  });

  const bindIf = (sel, fn) => { const el = document.querySelector(sel); if (el) el.addEventListener("click", (e)=>{ e.preventDefault(); fn(); }); };
  bindIf("#tab-cargas",     () => { openTab("cargas");     loadCargas(); });
  bindIf("#tab-descargas",  () => { openTab("descargas");  loadDescargas(); });
  bindIf("#tab-operadores", () => { openTab("operadores"); loadOperadores(); });
  bindIf("#tab-empresas",   () => { openTab("empresas");   loadEmpresas(); });
  bindIf("#tab-reportes",   () => { openTab("reportes");   /* lazy */ });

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
  try {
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
            <button class="btn-sm" onclick="openCargaForm(${JSON.stringify(pickCI(r,'id','id_carga'))})">Editar</button>
            <button class="btn-sm danger" onclick="delCarga(${JSON.stringify(pickCI(r,'id','id_carga'))})">Eliminar</button>
          </td>
        </tr>`;
    }).join("");
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="11">Error: ${e.message}</td></tr>`;
  }
}

async function loadDescargas() {
  const tbody = $("#gridDescargas tbody"); if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="12">Cargando...</td></tr>`;
  const qs = new URLSearchParams();
  const df = $("#filtroFechaDesdeD")?.value || ""; if (df) qs.set("date_from", df);
  const dt = $("#filtroFechaHastaD")?.value || ""; if (dt) qs.set("date_to", dt);
  try {
    const { items = [] } = await fetchJSON(`${API}/descargas?${qs.toString()}`);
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
            <button class="btn-sm" onclick="openDescargaForm(${JSON.stringify(pickCI(r,'id','id_descarga'))})">Editar</button>
            <button class="btn-sm danger" onclick="delDescarga(${JSON.stringify(pickCI(r,'id','id_descarga'))})">Eliminar</button>
          </td>
        </tr>`;
    }).join("");
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="12">Error: ${e.message}</td></tr>`;
  }
}

async function loadOperadores() {
  const tb = $("#gridOperadores tbody"); if (!tb) return;
  tb.innerHTML = `<tr><td colspan="8">Cargando...</td></tr>`;
  try {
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
  } catch (e) {
    tb.innerHTML = `<tr><td colspan="8">Error: ${e.message}</td></tr>`;
  }
}

async function loadEmpresas() {
  const tb = $("#gridEmpresas tbody"); if (!tb) return;
  tb.innerHTML = `<tr><td colspan="6">Cargando...</td></tr>`;
  try {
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
  } catch (e) {
    tb.innerHTML = `<tr><td colspan="6">Error: ${e.message}</td></tr>`;
  }
}

// ===== Modal helper =====
function showModalError(msg) {
  const body = $("#modalBody");
  if (!body) return;
  let alert = body.querySelector(".alert");
  if (!alert) {
    alert = document.createElement("div");
    alert.className = "alert";
    alert.style.cssText = "background:#ffe2e2;color:#7a1f1f;border:1px solid #ffbdbd;padding:8px 10px;border-radius:8px;margin-bottom:10px;";
    body.prepend(alert);
  }
  alert.textContent = msg;
}
function openModal(title, inner, onok) {
  const dlg = $("#modal"), body = $("#modalBody"), ttl = $("#modalTitle"), ok = $("#modalOk");
  ttl.textContent = title; body.innerHTML = inner;

  const handler = async (ev) => {
    ev.preventDefault();
    try { await onok?.(); dlg.close("ok"); }
    catch (err) { showModalError(err.message || "Error"); }
  };

  ok.replaceWith(ok.cloneNode(true)); // limpiar listeners previos
  const ok2 = $("#modalOk");
  ok2.addEventListener("click", handler);
  dlg.addEventListener("keydown", (e) => {
    // No cierres el modal con Enter si viene de pistola o queremos validar
    if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") {
      e.preventDefault();
      ok2.click();
    }
  });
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
      <label>Hora <input type="time" step="60" id="c_hora" value="${formatHoraShort(r.hora || "")}"></label>
      <label>ID Operador <input id="c_idop" value="${r.id_operador || ""}"></label>
      <label>Operador <input id="c_operador" value="${cleanOperadorName(r.operador || "")}" disabled></label>
      <label>Tracto <input id="c_tracto" value="${r.placas_tracto || ""}"></label>
      <label>Góndola 1 <input id="c_g1" value="${r.gondola1 || ""}"></label>
      <label>Góndola 2 <input id="c_g2" value="${r.gondola2 || ""}"></label>
      <label>M³ cargados <input id="c_m3" value="${r.m3_cargados || ""}"></label>
      <label>Destino <input id="c_destino" value="${r.destino || ""}"></label>
    </div>`;
  openModal(id ? `Editar carga #${id}` : "Crear carga", html, async () => {
    const payload = {
      folio: $("#c_folio").value.trim(),
      fecha: $("#c_fecha").value,
      hora: formatHoraFull($("#c_hora").value),
      id_operador: $("#c_idop").value.trim(),
      placas_tracto: $("#c_tracto").value.trim(),
      gondola1: $("#c_g1").value.trim(),
      gondola2: $("#c_g2").value.trim(),
      m3_cargados: $("#c_m3").value.trim(),
      destino: $("#c_destino").value.trim()
    };
    if (id) {
      await sendJSONWithFallback("cargas", { id, ...payload }, "update");
    } else {
      await sendJSONWithFallback("cargas", payload, "create");
    }
    await loadCargas();
  });

  // Autorrelleno por ID Operador
  const idopEl = $("#c_idop");
  idopEl?.addEventListener("change", async () => {
    const v = idopEl.value.trim(); if (!v) return;
    try {
      const op = await fetchJSON(`${API}/operadores/${encodeURIComponent(v)}`);
      $("#c_operador").value = cleanOperadorName(op?.nombre_operador || op?.nombre || "");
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
      <label>ID Carga <input id="d_idc" value="${r.id_carga || ""}"></label>
      <label>Folio <input id="d_folio" value="${r.folio || ""}" disabled></label>
      <label>Fecha <input type="date" id="d_fecha" value="${r.fecha || ""}"></label>
      <label>Hora <input id="d_hora" value="${formatHoraShort(r.hora || "")}" disabled></label>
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
      // hora se rellena desde la carga
      m3_mina: $("#d_mina").value,
      m3_desc_g1: $("#d_g1").value,
      m3_desc_g2: $("#d_g2").value,
      ticket_g1: $("#d_t1").value.trim(),
      ticket_g2: $("#d_t2").value.trim(),
      destino: $("#d_destino").value.trim()
    };
    if (id) {
      await sendJSONWithFallback("descargas", { id, ...payload }, "update");
    } else {
      await sendJSONWithFallback("descargas", payload, "create");
    }
    await loadDescargas();
  });

  // Relleno desde ID carga
  $("#d_idc")?.addEventListener("change", async () => {
    const v = $("#d_idc").value.trim(); if (!v) return;
    try {
      const c = await fetchJSON(`${API}/cargas/${encodeURIComponent(v)}`);
      $("#d_folio").value = c?.folio || "";
      $("#d_operador").value = cleanOperadorName(c?.operador || "");
      $("#d_mina").value = c?.m3_cargados || "";
      $("#d_destino").value = c?.destino || "";
      $("#d_hora").value = formatHoraShort(c?.hora || "");
    } catch (e) { console.warn(e); }
  });

  // Escaneo con cámara (mantiene el modal abierto y fija el valor)
  const scanTicket = async (inputId) => {
    const el = document.getElementById(inputId);
    el?.focus();
    if ("BarcodeDetector" in window) {
      try {
        const detector = new BarcodeDetector({ formats: ["code_128", "ean_13", "ean_8", "qr_code"] });
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const video = document.createElement("video");
        video.srcObject = stream; video.playsInline = true; await video.play();
        const canvas = document.createElement("canvas"); const ctx = canvas.getContext("2d");
        let found = false;
        const tick = async () => {
          if (found) return;
          if (video.readyState === 4) {
            canvas.width = video.videoWidth; canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0);
            const bmp = await createImageBitmap(canvas);
            const codes = await detector.detect(bmp);
            if (codes.length) {
              found = true;
              el.value = codes[0].rawValue || codes[0].raw || "";
              stream.getTracks().forEach(t => t.stop());
              el.dispatchEvent(new Event("input"));
              el.blur(); el.focus(); // fija el valor
              return;
            }
          }
          requestAnimationFrame(tick);
        };
        tick();
      } catch (e) {
        // Fallback a pistola HID
        el.focus();
        alert("Activa cámara o usa pistola láser. Con pistola, pon el cursor en el input y escanea.");
      }
    } else {
      el.focus();
      alert("Con pistola láser: enfoca el input y escanea (Enter limpia a dígitos).");
    }
  };
  $("#scan1")?.addEventListener("click", () => scanTicket("d_t1"));
  $("#scan2")?.addEventListener("click", () => scanTicket("d_t2"));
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
    if (id) {
      await sendJSONWithFallback("operadores", { id, ...payload }, "update");
    } else {
      await sendJSONWithFallback("operadores", payload, "create");
    }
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
    if (id) {
      await sendJSONWithFallback("empresas", { id, ...payload }, "update");
    } else {
      await sendJSONWithFallback("empresas", payload, "create");
    }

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

/* ===== UX extra para ESCÁNER HID (pistola) =====
   - Selecciona el texto al enfocar inputs (para sobreescribir rápido)
   - F7 -> enfoca Ticket G1; F8 -> Ticket G2 (cuando existan)
   - Enter dentro de un modal -> Guardar (equivalente click en "Guardar")
*/
document.addEventListener("focusin", (e) => {
  if (e.target.matches("input[type='text'], input:not([type]), input[type='number'], input[type='time']")) {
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

// DEBUG útil
console.log("API =", API);
