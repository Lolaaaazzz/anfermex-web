// =======================
//  ANFERMEX - app.js
// =======================

const API = "/api";

function getToken(){ return localStorage.getItem("token"); }
function setToken(t){ localStorage.setItem("token", t); }
function clearToken(){ localStorage.removeItem("token"); }

function authHeaders(){
  const t = getToken();
  return t ? { Authorization: "Bearer " + t } : {};
}

async function fetchJSON(url, opts={}){
  const res = await fetch(url, {
    ...opts,
    headers: {
      "Content-Type":"application/json",
      ...(opts.headers||{}),
      ...authHeaders(),
    }
  });

  if(!res.ok){
    let message = `HTTP ${res.status}`;
    try{
      const ct = res.headers.get("content-type") || "";
      if(ct.includes("application/json")){
        const j = await res.json();
        message = j.detail || j.message || JSON.stringify(j);
      }else{
        message = await res.text();
      }
    }catch(_){}
    throw new Error(message);
  }

  if(res.status === 204) return {};
  const len = res.headers.get("content-length");
  if(len === "0") return {};
  return res.json();
}

function $(s){ return document.querySelector(s); }
function $all(s){ return Array.from(document.querySelectorAll(s)); }
function $on(el, ev, fn){ if(el) el.addEventListener(ev, fn); }

// ---------- LOGIN ----------
(function initLogin(){
  const form = $("#loginForm");
  if(!form) return;

  $on(form, "submit", async (e)=>{
    e.preventDefault();
    const username = $("#user")?.value?.trim();
    const password = $("#pass")?.value ?? "";
    if(!username || !password){ alert("Escribe usuario y contraseña"); return; }

    try{
      // OJO: el backend espera { username, password }
      const data = await fetchJSON(`${API}/auth/login`, {
        method: "POST",
        body: JSON.stringify({ username, password })
      });

      if(!data?.access_token) throw new Error("Respuesta de login inválida");
      setToken(data.access_token);
      window.location.href = "/dashboard.html";
    }catch(err){
      console.error("Login error:", err);
      alert("Login inválido: " + (err.message || String(err)));
    }
  });
})();

// ---------- DASHBOARD TABS ----------
async function loadTab(tab){
  $all("[data-panel]").forEach(n => n.classList.add("hide"));
  const panel = document.querySelector(`[data-panel="${tab}"]`);
  if(panel) panel.classList.remove("hide");

  if(tab==="cargas")     await loadCargas();
  if(tab==="descargas")  await loadDescargas();
  if(tab==="operadores") await loadOperadores();
  if(tab==="empresas")   await loadEmpresas();
}

$on($("#tab-cargas"), "click", ()=>loadTab("cargas"));
$on($("#tab-descargas"), "click", ()=>loadTab("descargas"));
$on($("#tab-operadores"), "click", ()=>loadTab("operadores"));
$on($("#tab-empresas"), "click", ()=>loadTab("empresas"));

// ---------- CARGAS ----------
async function loadCargas(){
  const tbody = $("#gridCargas tbody");
  if(!tbody) return;
  tbody.innerHTML = `<tr><td colspan="10">Cargando...</td></tr>`;

  const df = $("#filtroFechaDesdeC")?.value || "";
  const dt = $("#filtroFechaHastaC")?.value || "";
  const qs = new URLSearchParams();
  if(df) qs.set("date_from", df);
  if(dt) qs.set("date_to", dt);

  try{
    const data = await fetchJSON(`${API}/cargas?${qs}`);
    const rows = data.items || [];
    tbody.innerHTML = rows.map(r => `
      <tr>
        <td>${r.id??""}</td>
        <td>${r.folio??""}</td>
        <td>${r.fecha??""}</td>
        <td>${r.hora??""}</td>
        <td>${r.operador??""}</td>
        <td>${r.placas_tracto??""}</td>
        <td>${r.gondola1??""}</td>
        <td>${r.gondola2??""}</td>
        <td class="num">${r.m3_cargados??""}</td>
        <td>
          <button class="btn-sm" onclick="openEditCarga(${r.id})">Editar</button>
          <button class="btn-sm danger" onclick="delCarga(${r.id})">Eliminar</button>
        </td>
      </tr>`).join("");
  }catch(e){
    tbody.innerHTML = `<tr><td colspan="10">Error: ${e.message}</td></tr>`;
  }
}

// ---------- DESCARGAS ----------
async function loadDescargas(){
  const tbody = $("#gridDescargas tbody");
  if(!tbody) return;
  tbody.innerHTML = `<tr><td colspan="12">Cargando...</td></tr>`;

  const df = $("#filtroFechaDesdeD")?.value || "";
  const dt = $("#filtroFechaHastaD")?.value || "";
  const qs = new URLSearchParams();
  if(df) qs.set("date_from", df);
  if(dt) qs.set("date_to", dt);

  try{
    const data = await fetchJSON(`${API}/descargas?${qs}`);
    const rows = data.items || [];
    tbody.innerHTML = rows.map(r=>{
      const total = (Number(r.m3_desc_g1||0)+Number(r.m3_desc_g2||0)).toFixed(2);
      const dif   = (Number(total)-Number(r.m3_mina||0)).toFixed(2);
      const difClass = Number(dif) < 0 ? "neg" : "pos";
      return `
        <tr>
          <td>${r.id??""}</td>
          <td>${r.folio??""}</td>
          <td>${r.fecha??""}</td>
          <td>${r.operador??""}</td>
          <td class="num">${r.m3_mina??""}</td>
          <td class="num">${r.m3_desc_g1??""}</td>
          <td class="num">${r.m3_desc_g2??""}</td>
          <td class="num">${total}</td>
          <td class="num ${difClass}">${dif}</td>
          <td>${r.ticket_g1??""}</td>
          <td>${r.ticket_g2??""}</td>
          <td>
            <button class="btn-sm" onclick="openEditDescarga(${r.id})">Editar</button>
            <button class="btn-sm danger" onclick="delDescarga(${r.id})">Eliminar</button>
          </td>
        </tr>`;
    }).join("");
  }catch(e){
    tbody.innerHTML = `<tr><td colspan="12">Error: ${e.message}</td></tr>`;
  }
}

// ---------- OPERADORES ----------
async function loadOperadores(){
  const tbody = $("#gridOperadores tbody");
  if(!tbody) return;
  tbody.innerHTML = `<tr><td colspan="5">Cargando...</td></tr>`;
  try{
    const data = await fetchJSON(`${API}/operadores`);
    const rows = data.items || [];
    tbody.innerHTML = rows.map(r => `
      <tr>
        <td>${r.id??""}</td>
        <td>${r.nombre??""}</td>
        <td>${r.telefono??""}</td>
        <td>${r.empresa??""}</td>
        <td>
          <button class="btn-sm" onclick="openEditOperador(${r.id})">Editar</button>
          <button class="btn-sm danger" onclick="delOperador(${r.id})">Eliminar</button>
        </td>
      </tr>`).join("");
  }catch(e){
    tbody.innerHTML = `<tr><td colspan="5">Error: ${e.message}</td></tr>`;
  }
}

// ---------- EMPRESAS ----------
async function loadEmpresas(){
  const tbody = $("#gridEmpresas tbody");
  if(!tbody) return;
  tbody.innerHTML = `<tr><td colspan="3">Cargando...</td></tr>`;
  try{
    const data = await fetchJSON(`${API}/empresas`);
    const rows = data.items || [];
    tbody.innerHTML = rows.map(r => `
      <tr>
        <td>${r.id??""}</td>
        <td>${r.nombre??""}</td>
        <td>
          <button class="btn-sm" onclick="openEditEmpresa(${r.id})">Editar</button>
          <button class="btn-sm danger" onclick="delEmpresa(${r.id})">Eliminar</button>
        </td>
      </tr>`).join("");
  }catch(e){
    tbody.innerHTML = `<tr><td colspan="3">Error: ${e.message}</td></tr>`;
  }
}

// ---------- Autorrelleno por operador en Cargas ----------
$on($("#c_id_operador"), "change", async (e)=>{
  const id = (e.target.value || "").trim();
  if(!id) return;
  try{
    const op = await fetchJSON(`${API}/operadores/${encodeURIComponent(id)}`);
    if($("#c_operador"))      $("#c_operador").value      = op?.nombre_operador || op?.nombre || "";
    if($("#c_gondola1"))      $("#c_gondola1").value      = op?.placas_gondola1 || "";
    if($("#c_gondola2"))      $("#c_gondola2").value      = op?.placas_gondola2 || "";
    if($("#c_placas_tracto")) $("#c_placas_tracto").value = op?.placas_tractocamion || "";
  }catch(err){
    console.warn("Autorrelleno operador:", err);
  }
});

// ---------- Escáner de código de barras ----------
async function scanTicket(inputId){
  const input = document.getElementById(inputId);
  if(!input) return;
  try{
    if("BarcodeDetector" in window){
      const detector = new window.BarcodeDetector({formats:["code_128","ean_13","ean_8","qr_code"]});
      const stream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:"environment" } });
      const video = document.createElement("video");
      video.srcObject = stream; video.playsInline = true; await video.play();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const tick = async ()=>{
        if(video.readyState===4){
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          ctx.drawImage(video,0,0);
          const bmp = await createImageBitmap(canvas);
          const codes = await detector.detect(bmp);
          if(codes.length){
            input.value = codes[0].rawValue || codes[0].raw || "";
            stream.getTracks().forEach(t=>t.stop());
            return;
          }
        }
        requestAnimationFrame(tick);
      };
      tick();
    }else{
      input.focus();
      alert("Con pistola láser funciona como teclado: pon el cursor en el campo y escanea.");
    }
  }catch(e){ console.warn(e); }
}
window.scanTicket = scanTicket;

// ---------- Stubs editar/eliminar ----------
function openEditCarga(id){ alert("Editar Carga ID " + id); }
function openEditDescarga(id){ alert("Editar Descarga ID " + id); }
function openEditOperador(id){ alert("Editar Operador ID " + id); }
function openEditEmpresa(id){ alert("Editar Empresa ID " + id); }

async function delCarga(id){
  if(!confirm("¿Eliminar carga "+id+"?")) return;
  try{ await fetchJSON(`${API}/cargas/${id}`, { method:"DELETE" }); loadCargas(); }
  catch(e){ alert("Error eliminando: " + e.message); }
}
async function delDescarga(id){
  if(!confirm("¿Eliminar descarga "+id+"?")) return;
  try{ await fetchJSON(`${API}/descargas/${id}`, { method:"DELETE" }); loadDescargas(); }
  catch(e){ alert("Error eliminando: " + e.message); }
}
async function delOperador(id){
  if(!confirm("¿Eliminar operador "+id+"?")) return;
  try{ await fetchJSON(`${API}/operadores/${id}`, { method:"DELETE" }); loadOperadores(); }
  catch(e){ alert("Error eliminando: " + e.message); }
}
async function delEmpresa(id){
  if(!confirm("¿Eliminar empresa "+id+"?")) return;
  try{ await fetchJSON(`${API}/empresas/${id}`, { method:"DELETE" }); loadEmpresas(); }
  catch(e){ alert("Error eliminando: " + e.message); }
}
window.openEditCarga = openEditCarga;
window.openEditDescarga = openEditDescarga;
window.openEditOperador = openEditOperador;
window.openEditEmpresa = openEditEmpresa;
window.delCarga = delCarga;
window.delDescarga = delDescarga;
window.delOperador = delOperador;
window.delEmpresa = delEmpresa;

// ---------- Reportes ----------
$on($("#btnPdfCargas"), ()=> {
  const from = $("#repFrom")?.value || "";
  const to   = $("#repTo")?.value || "";
  const qs = new URLSearchParams(); if(from) qs.set("from",from); if(to) qs.set("to",to);
  window.open(`${API}/reportes/cargas/pdf?${qs}`, "_blank");
});
$on($("#btnPdfDescargas"), ()=> {
  const from = $("#repFrom")?.value || "";
  const to   = $("#repTo")?.value || "";
  const qs = new URLSearchParams(); if(from) qs.set("from",from); if(to) qs.set("to",to);
  window.open(`${API}/reportes/descargas/pdf?${qs}`, "_blank");
});

// ---------- Arranque ----------
document.addEventListener("DOMContentLoaded", ()=>{
  if(document.body?.dataset?.page === "dashboard"){
    if(!getToken()){ window.location.href = "/"; return; }
    loadTab("cargas");
  }
});
