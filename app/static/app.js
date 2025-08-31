
const $ = (sel) => document.querySelector(sel);
const API = "/api";

async function fetchJSON(url){
  const r = await fetch(url);
  if(!r.ok) throw new Error(await r.text());
  return await r.json();
}

function switchTab(name){
  document.querySelectorAll(".tab").forEach(s => s.classList.add("hidden"));
  $("#tab-"+name).classList.remove("hidden");
}

// CARGAS
async function loadCargas(){
  const from = $("#c_from").value;
  const to   = $("#c_to").value;
  const q    = $("#c_q").value;
  const qs   = new URLSearchParams();
  if(from) qs.set("date_from", from);
  if(to)   qs.set("date_to", to);
  if(q)    qs.set("q", q);
  const data = await fetchJSON(`${API}/cargas?${qs.toString()}`);
  const cols = ["folio","fecha","hora","operador","destino","m3_cargados","placas_tracto","gondola1","gondola2"];
  const thead = `<tr>${cols.map(c=>`<th>${c.toUpperCase().replaceAll("_"," ")}</th>`).join("")}</tr>`;
  $("#tbl_cargas thead").innerHTML = thead;
  $("#tbl_cargas tbody").innerHTML = data.items.map(r => `<tr>${cols.map(c=>`<td>${r[c]??""}</td>`).join("")}</tr>`).join("");
}

// DESCARGAS
async function loadDescargas(){
  const from = $("#d_from").value;
  const to   = $("#d_to").value;
  const q    = $("#d_q").value;
  const qs   = new URLSearchParams();
  if(from) qs.set("date_from", from);
  if(to)   qs.set("date_to", to);
  if(q)    qs.set("q", q);
  const data = await fetchJSON(`${API}/descargas?${qs.toString()}`);
  const cols = ["folio","fecha","operador","destino","placa_g1","placa_g2","m3_mina","m3_desc_g1","m3_desc_g2","total_m3","dif","ticket_g1","ticket_g2"];
  $("#tbl_desc thead").innerHTML = `<tr>${cols.map(c=>`<th>${c.toUpperCase().replaceAll("_"," ")}</th>`).join("")}</tr>`;
  $("#tbl_desc tbody").innerHTML = data.items.map(r => `<tr>${cols.map(c=>`<td>${r[c]??""}</td>`).join("")}</tr>`).join("");
}

// CATÁLOGOS
async function loadEmpresas(){
  const data = await fetchJSON(`${API}/empresas`);
  const cols = ["id","nombre"];
  $("#tbl_emp thead").innerHTML = `<tr>${cols.map(c=>`<th>${c.toUpperCase()}</th>`).join("")}</tr>`;
  $("#tbl_emp tbody").innerHTML = data.items.map(r => `<tr>${cols.map(c=>`<td>${r[c]??""}</td>`).join("")}</tr>`).join("");
}
async function loadOperadores(){
  const data = await fetchJSON(`${API}/operadores`);
  const cols = ["id","nombre","telefono","empresa"];
  $("#tbl_ops thead").innerHTML = `<tr>${cols.map(c=>`<th>${c.toUpperCase()}</th>`).join("")}</tr>`;
  $("#tbl_ops tbody").innerHTML = data.items.map(r => `<tr>${cols.map(c=>`<td>${r[c]??""}</td>`).join("")}</tr>`).join("");
}

// REPORTES
function openReport(type){
  const from = $("#r_from").value;
  const to   = $("#r_to").value;
  const qs = new URLSearchParams();
  if(from) qs.set("from_", from);
  if(to)   qs.set("to_", to);
  const url = `${API}/reportes/${type}.pdf?${qs.toString()}`;
  window.open(url, "_blank");
}

// Events
document.querySelectorAll("nav button").forEach(b => {
  b.addEventListener("click", e => {
    const tab = e.currentTarget.getAttribute("data-tab");
    switchTab(tab);
    if(tab==="cargas") loadCargas();
    if(tab==="descargas") loadDescargas();
    if(tab==="catalogos"){ loadEmpresas(); loadOperadores(); }
  });
});
$("#c_search").onclick = loadCargas;
$("#d_search").onclick = loadDescargas;
$("#btn_report_c").onclick = ()=>openReport("cargas");
$("#btn_report_d").onclick = ()=>openReport("descargas");

// Init
switchTab("cargas");
loadCargas();
