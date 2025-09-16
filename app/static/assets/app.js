/* ANFERMEX – app.js (build: 2025-09-16)
   - Usa window.API_BASE inyectado en index/dashboard
   - SOLO usa rutas REST canónicas:
       GET    /api/<recurso>
       POST   /api/<recurso>
       PUT    /api/<recurso>/{id}
       DELETE /api/<recurso>/{id}
   - Scanner estable (no cierra modal), F9/F10 focos
   - Hora amigable en 24h en tablas y formulario
*/

///////////////////////////////
// ====== Config & Utils =====
///////////////////////////////
const API = (window.API_BASE || "/api").replace(/\/+$/, ""); // sin slash final

const $ = (s, r=document) => r.querySelector(s);

function getToken(){ try { return localStorage.getItem("token") || localStorage.getItem("anf_token") || ""; } catch { return ""; } }
function setToken(t){ try { localStorage.setItem("token", t); } catch {} }
function clearToken(){ try { localStorage.removeItem("token"); } catch {} }

function authHeaders(){
  const t = getToken();
  return t ? { Authorization: "Bearer " + t } : {};
}

async function fetchJSON(url, opts = {}){
  const isHttp = /^http:\/\//i.test(url);
  const isHttpsPage = location.protocol === "https:";
  if (isHttpsPage && isHttp) {
    throw new Error("Mixed Content: estás pidiendo HTTP desde una página HTTPS.");
  }
  const res = await fetch(url, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(opts.headers || {}),
      ...authHeaders()
    },
    cache: "no-store",
  });
  const ct = res.headers.get("content-type") || "";
  const body = ct.includes("application/json") ? await res.json().catch(()=>null) : await res.text().catch(()=>null);
  if (!res.ok) {
    const detail = typeof body === "string" ? body : (body?.detail || JSON.stringify(body));
    const msg = `${res.status} @ ${opts.method || "GET"} ${url.replace(API, API)}`; // deja URL tal cual
    throw new Error(detail ? `${msg}\n${detail}` : msg);
  }
  return body;
}

const pick = (obj, ...keys) => {
  for (const k of keys){ const v=obj?.[k]; if (v!==undefined && v!==null && String(v).trim?.()!=="") return v; }
  return "";
};
const pickCI = (obj, ...keys) => {
  if (!obj) return "";
  const map = Object.fromEntries(Object.keys(obj).map(k => [k.toLowerCase(), k]));
  for (const k of keys){
    if (k in obj && obj[k]!=null && String(obj[k]).trim()!=="") return obj[k];
    const real = map[k.toLowerCase()];
    if (real && obj[real]!=null && String(obj[real]).trim()!=="") return obj[real];
  }
  return "";
};

// Hora: acepta 25500 / "073000" / "0730" / segundos, etc. Devuelve HH:MM (24h)
function formatHoraShort(val){
  if (val===null || val===undefined || val==="") return "";
  // num segundos 0..86400
  const n = Number(val);
  if (Number.isFinite(n)){
    if (n>=0 && n<=86400){
      const hh = Math.floor(n/3600), mm = Math.floor((n%3600)/60);
      return `${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}`;
    }
    // 25500 => 02:55:00 => 02:55
    let s = String(n);
    if (s.length<=6){
      s = s.padStart(6,"0"); // HHMMSS
      return `${s.slice(0,2)}:${s.slice(2,4)}`;
    }
  }
  // string "0730"/"073000"
  let s = String(val).replace(/\D/g,"");
  if (s.length===4) return `${s.slice(0,2)}:${s.slice(2,4)}`;
  if (s.length===6) return `${s.slice(0,2)}:${s.slice(2,4)}`;
  return String(val);
}

// UI: banner de error arriba del modal (si existe)
function showFormError(msg){
  const body = $("#modalBody");
  if (!body) return alert(msg);
  let box = body.querySelector(".form-error");
  if (!box){
    box = document.createElement("div");
    box.className = "form-error";
    box.style = "background:#ffd5d5;color:#4d0000;border:1px solid #ffb5b5;padding:10px;border-radius:8px;margin:-4px 0 10px";
    body.prepend(box);
  }
  box.textContent = msg;
}

function openTab(name){
  document.querySelectorAll("[data-panel]").forEach(p => p.classList.add("hide"));
  const p = document.querySelector(`[data-panel="${name}"]`);
  if (p) p.classList.remove("hide");
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.id === "tab-" + name));
}

/////////////////////////////////
// ====== Login (index) ========
/////////////////////////////////
(function(){
  if (document.body.dataset.page !== "login") return;
  const form = $("#loginForm");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = $("#user").value.trim();
    const password = $("#pass").value;
    if (!username || !password) return alert("Escribe usuario y contraseña");
    try{
      const data = await fetchJSON(`${API}/auth/login`, {
        method: "POST",
        body: JSON.stringify({ username, password })
      });
      setToken(data?.access_token || data?.token || "");
      location.href = "/app/static/dashboard.html";
    }catch(err){
      showFormError("Login inválido: " + err.message);
    }
  });
})();

/////////////////////////////////////
// ====== Dashboard bootstrap ======
/////////////////////////////////////
const CACHE = { empresas: new Map(), empresasLoaded: false };

async function refreshEmpresas(){
  try{
    const { items = [] } = await fetchJSON(`${API}/empresas`);
    CACHE.empresas.clear();
    items.forEach(e => {
      const id = String(pickCI(e,"id","id_empresa","empresa_id") || "");
      if (id) CACHE.empresas.set(id, pickCI(e,"nombre","empresa","razon_social"));
    });
    CACHE.empresasLoaded = true;
  }catch(e){ console.warn("Empresas cache:", e.message); }
}
const empresaName = (id) => CACHE.empresas.get(String(id)) || "";

(function(){
  if (document.body.dataset.page !== "dashboard") return;
  if (!getToken()){ location.href = "/"; return; }

  // Tabs & botones
  document.addEventListener("click", (e) => {
    const btnTab = e.target.closest(".tab");
    if (btnTab){
      const key = btnTab.id.replace("tab-","");
      openTab(key);
      if (key==="cargas") loadCargas();
      else if (key==="descargas") loadDescargas();
      else if (key==="operadores") loadOperadores();
      else if (key==="empresas") loadEmpresas();
      return;
    }
    if (e.target.closest("#btn-logout")){ e.preventDefault(); clearToken(); location.href="/"; return; }

    if (e.target.closest("#btnNewCarga"))     { e.preventDefault(); openCargaForm(); return; }
    if (e.target.closest("#btnNewDescarga"))  { e.preventDefault(); openDescargaForm(); return; }
    if (e.target.closest("#btnNewOperador"))  { e.preventDefault(); openOperadorForm(); return; }
    if (e.target.closest("#btnNewEmpresa"))   { e.preventDefault(); openEmpresaForm(); return; }

    if (e.target.closest("#btnFiltrarC")) { e.preventDefault(); loadCargas(); return; }
    if (e.target.closest("#btnFiltrarD")) { e.preventDefault(); loadDescargas(); return; }
  });

  // Arranque
  refreshEmpresas();
  window.requestAnimationFrame(() => { openTab("cargas"); loadCargas(); });
})();

///////////////////////////////
// ====== Loaders (tables) ===
///////////////////////////////
async function loadCargas(){
  const tbody = $("#gridCargas tbody"); if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="11">Cargando...</td></tr>`;
  const qs = new URLSearchParams();
  const df = $("#filtroFechaDesdeC")?.value || ""; if (df) qs.set("date_from", df);
  const dt = $("#filtroFechaHastaC")?.value || ""; if (dt) qs.set("date_to", dt);
  try{
    const { items = [] } = await fetchJSON(`${API}/cargas?${qs.toString()}`);
    tbody.innerHTML = items.map(r => {
      const horaFmt = formatHoraShort(pickCI(r,"hora","time"));
      return `
        <tr>
          <td>${pickCI(r,"id","id_carga")}</td>
          <td>${pickCI(r,"folio","id_folio")}</td>
          <td>${pickCI(r,"fecha","date")}</td>
          <td>${horaFmt || "<span class='muted'>—</span>"}</td>
          <td>${pickCI(r,"operador","nombre_operador") || "<span class='muted'>—</span>"}</td>
          <td>${pickCI(r,"placas_tracto","placas_tractocamion","tracto") || "<span class='muted'>—</span>"}</td>
          <td>${pickCI(r,"gondola1","placas_gondola1") || "<span class='muted'>—</span>"}</td>
          <td>${pickCI(r,"gondola2","placas_gondola2") || "<span class='muted'>—</span>"}</td>
          <td class="num">${pickCI(r,"m3_cargados","m3") || "<span class='muted'>—</span>"}</td>
          <td>${pickCI(r,"destino") || "<span class='muted'>—</span>"}</td>
          <td>
            <button class="btn-sm" onclick="openCargaForm(${JSON.stringify(pickCI(r,"id","id_carga"))})">Editar</button>
            <button class="btn-sm danger" onclick="delCarga(${JSON.stringify(pickCI(r,"id","id_carga"))})">Eliminar</button>
          </td>
        </tr>`;
    }).join("");
  }catch(e){
    tbody.innerHTML = `<tr><td colspan="11">Error: ${e.message}</td></tr>`;
  }
}

async function loadDescargas(){
  const tbody = $("#gridDescargas tbody"); if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="12">Cargando...</td></tr>`;
  const qs = new URLSearchParams();
  const df = $("#filtroFechaDesdeD")?.value || ""; if (df) qs.set("date_from", df);
  const dt = $("#filtroFechaHastaD")?.value || ""; if (dt) qs.set("date_to", dt);
  try{
    const { items = [] } = await fetchJSON(`${API}/descargas?${qs.toString()}`);
    tbody.innerHTML = items.map(r => {
      const mMina = Number(pickCI(r,"m3_mina","m3_cargados") || 0);
      const g1 = Number(pickCI(r,"m3_desc_g1","m3_g1") || 0);
      const g2 = Number(pickCI(r,"m3_desc_g2","m3_g2") || 0);
      const total = +(g1+g2).toFixed(2);
      const dif = +(total - mMina).toFixed(2);
      const difCls = dif < 0 ? "neg" : dif > 0 ? "pos" : "neu";
      return `
        <tr>
          <td>${pickCI(r,"id","id_descarga")}</td>
          <td>${pickCI(r,"folio","id_folio")}</td>
          <td>${pickCI(r,"fecha","date")}</td>
          <td>${pickCI(r,"operador","nombre_operador") || "<span class='muted'>—</span>"}</td>
          <td class="num">${mMina.toFixed(2)}</td>
          <td class="num">${g1.toFixed(2)}</td>
          <td class="num">${g2.toFixed(2)}</td>
          <td class="num">${total.toFixed(2)}</td>
          <td class="num"><span class="badge ${difCls}">${dif.toFixed(2)}</span></td>
          <td class="mono ellipsis">${pickCI(r,"ticket_g1","g1_ticket") || "—"}</td>
          <td class="mono ellipsis">${pickCI(r,"ticket_g2","g2_ticket") || "—"}</td>
          <td>
            <button class="btn-sm" onclick="openDescargaForm(${JSON.stringify(pickCI(r,"id","id_descarga"))})">Editar</button>
            <button class="btn-sm danger" onclick="delDescarga(${JSON.stringify(pickCI(r,"id","id_descarga"))})">Eliminar</button>
          </td>
        </tr>`;
    }).join("");
  }catch(e){
    tbody.innerHTML = `<tr><td colspan="12">Error: ${e.message}</td></tr>`;
  }
}

async function loadOperadores(){
  const tb = $("#gridOperadores tbody"); if (!tb) return;
  tb.innerHTML = `<tr><td colspan="8">Cargando...</td></tr>`;
  try{
    const { items = [] } = await fetchJSON(`${API}/operadores`);
    tb.innerHTML = items.map(o => {
      const id = pickCI(o,"id","id_operador","numero_operador");
      const idEmp = pickCI(o,"id_empresa","empresa_id");
      const empNom = pickCI(o,"empresa","nombre_empresa") || empresaName(idEmp);
      return `
        <tr>
          <td>${id}</td>
          <td>${pickCI(o,"nombre","nombre_operador") || "—"}</td>
          <td>${pickCI(o,"telefono","numero_telefono") || "—"}</td>
          <td>${empNom || "—"}</td>
          <td>${pickCI(o,"placas_tractocamion","placas_tracto") || "—"}</td>
          <td>${pickCI(o,"placas_gondola1","gondola1") || "—"}</td>
          <td>${pickCI(o,"placas_gondola2","gondola2") || "—"}</td>
          <td>
            <button class="btn-sm" onclick="openOperadorForm(${JSON.stringify(id)})">Editar</button>
            <button class="btn-sm danger" onclick="delOperador(${JSON.stringify(id)})">Eliminar</button>
          </td>
        </tr>`;
    }).join("");
  }catch(e){
    tb.innerHTML = `<tr><td colspan="8">Error: ${e.message}</td></tr>`;
  }
}

async function loadEmpresas(){
  const tb = $("#gridEmpresas tbody"); if (!tb) return;
  tb.innerHTML = `<tr><td colspan="6">Cargando...</td></tr>`;
  try{
    const { items = [] } = await fetchJSON(`${API}/empresas`);
    // refresca cache
    CACHE.empresas.clear();
    items.forEach(e => {
      const id = String(pickCI(e,"id","id_empresa","empresa_id")||"");
      if (id) CACHE.empresas.set(id, pickCI(e,"nombre","empresa","razon_social")||"");
    });
    CACHE.empresasLoaded = true;

    tb.innerHTML = items.map(e => {
      const id = pickCI(e,"id","id_empresa","empresa_id");
      return `
        <tr>
          <td>${id}</td>
          <td>${pickCI(e,"nombre","empresa","razon_social") || "—"}</td>
          <td>${pickCI(e,"plazo","plazo_dias","dias_plazo","dias","dias_credito","diaspago","plazo_pago") || "—"}</td>
          <td>${pickCI(e,"cuenta","numero_cuenta","no_cuenta","cuenta_bancaria") || "—"}</td>
          <td>${pickCI(e,"banco","nombre_banco","bank","institucion") || "—"}</td>
          <td>
            <button class="btn-sm" onclick="openEmpresaForm(${JSON.stringify(id)})">Editar</button>
            <button class="btn-sm danger" onclick="delEmpresa(${JSON.stringify(id)})">Eliminar</button>
          </td>
        </tr>`;
    }).join("");
  }catch(e){
    tb.innerHTML = `<tr><td colspan="6">Error: ${e.message}</td></tr>`;
  }
}

///////////////////////////////
// ====== Modal helper =======
///////////////////////////////
function openModal(title, inner, onok){
  const dlg = $("#modal"), body = $("#modalBody"), ttl = $("#modalTitle"), ok = $("#modalOk");
  ttl.textContent = title; body.innerHTML = inner;
  const handler = async (ev) => { ev.preventDefault(); ok.removeEventListener("click", handler); try { await onok?.(); dlg.close("ok"); } catch(e){ showFormError(e.message); ok.addEventListener("click", handler, { once:true }); } };
  ok.addEventListener("click", handler, { once:true });
  dlg.showModal();
}

/////////////////////////////////
// ====== Forms: CARGAS ========
/////////////////////////////////
async function openCargaForm(id=null){
  let r = { fecha: new Date().toISOString().slice(0,10) };
  if (id) r = await fetchJSON(`${API}/cargas/${id}`);

  const html = `
    <div class="form-grid">
      <label>Folio <input id="c_folio" value="${r.folio || ""}"></label>
      <label>Fecha <input type="date" id="c_fecha" value="${r.fecha || ""}"></label>
      <label>Hora <input id="c_hora" value="${formatHoraShort(r.hora || "")}" placeholder="HH:MM (24h)"></label>
      <label>ID Operador <input id="c_idop" value="${r.id_operador || ""}"></label>
      <label>Operador <input id="c_operador" value="${r.operador || ""}" disabled></label>
      <label>Tracto <input id="c_tracto" value="${r.placas_tracto || ""}"></label>
      <label>Góndola 1 <input id="c_g1" value="${r.gondola1 || ""}"></label>
      <label>Góndola 2 <input id="c_g2" value="${r.gondola2 || ""}"></label>
      <label>M³ cargados <input id="c_m3" value="${r.m3_cargados || ""}"></label>
      <label>Destino <input id="c_destino" value="${r.destino || ""}"></label>
    </div>`;

  openModal(id ? `Editar carga #${id}` : "Crear carga", html, async () => {
    // normaliza HH:MM -> HHMMSS para backend si lo requiere; aquí enviamos como está (backend acepta enteros/strings)
    const hora = $("#c_hora").value.trim();
    const payload = {
      folio: $("#c_folio").value.trim(),
      fecha: $("#c_fecha").value,
      hora: hora,
      id_operador: $("#c_idop").value.trim(),
      placas_tracto: $("#c_tracto").value.trim(),
      gondola1: $("#c_g1").value.trim(),
      gondola2: $("#c_g2").value.trim(),
      m3_cargados: $("#c_m3").value.trim(),
      destino: $("#c_destino").value.trim()
    };
    if (id) {
      await fetchJSON(`${API}/cargas/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    } else {
      await fetchJSON(`${API}/cargas`, { method: "POST", body: JSON.stringify(payload) });
    }
    await loadCargas();
  });

  // autocompletar por operador
  $("#c_idop")?.addEventListener("change", async () => {
    const idv = $("#c_idop").value.trim(); if (!idv) return;
    try{
      const op = await fetchJSON(`${API}/operadores/${encodeURIComponent(idv)}`);
      $("#c_operador").value = op?.nombre_operador || op?.nombre || "";
      $("#c_tracto").value = op?.placas_tractocamion || "";
      $("#c_g1").value = op?.placas_gondola1 || "";
      $("#c_g2").value = op?.placas_gondola2 || "";
    }catch(e){ console.warn(e.message); }
  });
}
async function delCarga(id){
  if (!confirm("¿Eliminar carga " + id + "?")) return;
  await fetchJSON(`${API}/cargas/${id}`, { method: "DELETE" });
  await loadCargas();
}

///////////////////////////////////
// ====== Forms: DESCARGAS =======
///////////////////////////////////
function attachScannerLogic(){
  const scanBtn = (inputId, btnId) => {
    const input = document.getElementById(inputId);
    const btn = document.getElementById(btnId);
    if (!btn || !input) return;
    btn.textContent = "Escanear";
    // Pistola HID: no cerramos modal; Enter limpia a dígitos
    let last=0, buf="";
    input.addEventListener("keydown", e=>{
      const now=performance.now(), fast=now-last<12; last=now;
      if(fast && e.key.length===1){ buf+=e.key; e.preventDefault(); return; }
      if(e.key==="Enter"){ const raw=(buf||input.value||"")+""; input.value = raw.replace(/\D+/g,""); buf=""; e.preventDefault(); }
    });
    btn.onclick = ()=>{ input.focus(); input.select?.(); };
  };
  scanBtn("d_t1","scan1");
  scanBtn("d_t2","scan2");
}

async function openDescargaForm(id=null){
  let r = { fecha: new Date().toISOString().slice(0,10) };
  if (id) r = await fetchJSON(`${API}/descargas/${id}`);

  const html = `
    <div class="form-grid">
      <label>ID Carga <input id="d_idc" value="${r.id_carga || ""}"></label>
      <label>Folio <input id="d_folio" value="${r.folio || ""}" disabled></label>
      <label>Fecha <input type="date" id="d_fecha" value="${r.fecha || ""}"></label>
      <label>Hora <input id="d_hora" value="${formatHoraShort(r.hora || "")}" disabled></label>
      <label>Operador <input id="d_operador" value="${r.operador || ""}" disabled></label>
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
    if (id) await fetchJSON(`${API}/descargas/${id}`, { method:"PUT", body: JSON.stringify(payload) });
    else     await fetchJSON(`${API}/descargas`,      { method:"POST", body: JSON.stringify(payload) });
    await loadDescargas();
  });

  attachScannerLogic();

  $("#d_idc")?.addEventListener("change", async () => {
    const v = $("#d_idc").value.trim(); if (!v) return;
    try{
      const c = await fetchJSON(`${API}/cargas/${encodeURIComponent(v)}`);
      $("#d_folio").value = c?.folio || "";
      $("#d_operador").value = c?.operador || "";
      $("#d_mina").value = c?.m3_cargados || "";
      $("#d_destino").value = c?.destino || "";
      $("#d_hora").value = formatHoraShort(c?.hora || "");
    }catch(e){ console.warn(e.message); }
  });
}
async function delDescarga(id){
  if (!confirm("¿Eliminar descarga " + id + "?")) return;
  await fetchJSON(`${API}/descargas/${id}`, { method: "DELETE" });
  await loadDescargas();
}

///////////////////////////////////
// ====== Forms: OPERADORES ======
///////////////////////////////////
async function openOperadorForm(id=null){
  if (!CACHE.empresasLoaded) await refreshEmpresas();

  let o = { id:"", nombre:"", telefono:"", id_empresa:"", placas_tractocamion:"", placas_gondola1:"", placas_gondola2:"" };
  if (id) o = await fetchJSON(`${API}/operadores/${id}`);

  const idEmp = pickCI(o,"id_empresa","empresa_id");
  const opts = [`<option value="">— Sin empresa —</option>`]
    .concat(Array.from(CACHE.empresas.entries()).map(([k,v]) =>
      `<option value="${k}" ${String(idEmp)===String(k)?"selected":""}>${v}</option>`)).join("");

  const html = `
    <div class="form-grid">
      <label>ID <input id="o_id" value="${pickCI(o,"id","numero_operador")}" ${id ? "disabled" : ""}></label>
      <label>Nombre <input id="o_nom" value="${pickCI(o,"nombre","nombre_operador")}"></label>
      <label>Teléfono <input id="o_tel" value="${pickCI(o,"telefono","numero_telefono")}"></label>
      <label>Empresa
        <select id="o_emp">${opts}</select>
      </label>
      <label>Tracto <input id="o_tracto" value="${pickCI(o,"placas_tractocamion","placas_tracto")}"></label>
      <label>G1 <input id="o_g1" value="${pickCI(o,"placas_gondola1","gondola1")}"></label>
      <label>G2 <input id="o_g2" value="${pickCI(o,"placas_gondola2","gondola2")}"></label>
    </div>`;
  openModal(id ? `Editar operador #${pickCI(o,"id","numero_operador")}` : "Nuevo operador", html, async () => {
    const payload = {
      id: $("#o_id").value.trim() || pickCI(o,"id","numero_operador"),
      nombre: $("#o_nom").value.trim(),
      telefono: $("#o_tel").value.trim(),
      id_empresa: $("#o_emp").value.trim() || null,
      placas_tractocamion: $("#o_tracto").value.trim(),
      placas_gondola1: $("#o_g1").value.trim(),
      placas_gondola2: $("#o_g2").value.trim()
    };
    if (id) await fetchJSON(`${API}/operadores/${id}`, { method:"PUT", body: JSON.stringify(payload) });
    else     await fetchJSON(`${API}/operadores`,      { method:"POST", body: JSON.stringify(payload) });
    await loadOperadores();
  });
}
async function delOperador(id){
  if (!confirm("¿Eliminar operador " + id + "?")) return;
  await fetchJSON(`${API}/operadores/${id}`, { method:"DELETE" });
  await loadOperadores();
}

/////////////////////////////////
// ====== Forms: EMPRESAS ======
/////////////////////////////////
async function openEmpresaForm(id=null){
  let e = { nombre:"", plazo:10, cuenta:"", banco:"" };
  if (id){
    const raw = await fetchJSON(`${API}/empresas/${id}`);
    e = {
      nombre: pickCI(raw,"nombre","empresa","razon_social") || "",
      plazo:  Number(pickCI(raw,"plazo","plazo_dias","dias_plazo","dias","dias_credito","diaspago","plazo_pago") || 10),
      cuenta: pickCI(raw,"cuenta","no_cuenta","numero_cuenta","cuenta_bancaria") || "",
      banco:  pickCI(raw,"banco","nombre_banco","bank","institucion") || ""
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
    if (id) await fetchJSON(`${API}/empresas/${id}`, { method:"PUT", body: JSON.stringify(payload) });
    else     await fetchJSON(`${API}/empresas`,      { method:"POST", body: JSON.stringify(payload) });

    await loadEmpresas();
    await refreshEmpresas();
    await loadOperadores();
  });
}
async function delEmpresa(id){
  if (!confirm("¿Eliminar empresa " + id + "?")) return;
  await fetchJSON(`${API}/empresas/${id}`, { method:"DELETE" });
  await loadEmpresas();
  await refreshEmpresas();
  await loadOperadores();
}

/////////////////////////////////////
// ====== Reportes (frontend) ======
/////////////////////////////////////
function buildReportQS(){
  const qs = new URLSearchParams();
  const periodSel = document.querySelector("#periodoReporte"); // (dashboard) UI nueva
  const tipoSel   = document.querySelector("#tipoReporte");
  const d1        = document.querySelector("#desdeReporte");
  const d2        = document.querySelector("#hastaReporte");

  if (periodSel && tipoSel){
    const period = periodSel.value || "today";
    if (tipoSel.value === "operadores" || tipoSel.value === "empresas"){
      // catálogos: sin fechas
      return "";
    }
    const from = d1?.value || "";
    const to   = d2?.value || from || "";
    qs.set("period", "custom");
    if (from) qs.set("from", from);
    if (to)   qs.set("to", to);
    return "?" + qs.toString();
  }

  // compat antiguo
  const from = $("#repFrom")?.value || "";
  const to   = $("#repTo")?.value || "";
  if (from) qs.set("from", from);
  if (to)   qs.set("to", to);
  return qs.toString() ? "?" + qs.toString() : "";
}

function openPdf(tipo){
  const qs = buildReportQS();
  window.open(`${API}/reportes/${tipo}/pdf${qs}`, "_blank");
}
function openPlantilla(tipo){
  const rows = $("#plantillaRows")?.value || "";
  const qs = rows ? `?${new URLSearchParams({ rows }).toString()}` : "";
  window.open(`${API}/reportes/${tipo}/plantilla${qs}`, "_blank");
}

///////////////////////////////////////
// ====== UX extra: scanner HID ======
///////////////////////////////////////
document.addEventListener("focusin", (e) => {
  if (e.target.matches("input[type='text'], input:not([type]), input[type='number']")) {
    e.target.select?.();
  }
});
document.addEventListener("keydown", (e) => {
  const dlg = document.querySelector("#modal[open]");
  if (!dlg) return;
  if (e.key === "F7" && document.querySelector("#d_t1")){ e.preventDefault(); document.querySelector("#d_t1").focus(); return; }
  if (e.key === "F8" && document.querySelector("#d_t2")){ e.preventDefault(); document.querySelector("#d_t2").focus(); return; }
  if (e.key === "Enter" && e.target.tagName !== "TEXTAREA"){
    e.preventDefault();
    document.querySelector("#modalOk")?.click();
  }
});

/////////////////////////////
// ====== Debug hint ======
/////////////////////////////
console.log("[API Harden] activo. API_BASE =", API);
