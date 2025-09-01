
// ===== Helpers =====
const API = "/api";
const Q = (s)=>document.querySelector(s);
const on = (el,ev,fn)=>el&&el.addEventListener(ev,fn);

function token(){ return localStorage.getItem("token")||""; }
function setToken(t){ localStorage.setItem("token", t); }
function authHeaders(){ const t=token(); return t?{Authorization:"Bearer "+t}:{ }; }

async function jsonFetch(url, opts={}){
  const res = await fetch(url, {...opts, headers:{ "Content-Type":"application/json", ...(opts.headers||{}), ...authHeaders() }});
  const ct = res.headers.get("content-type")||"";
  const isJSON = ct.includes("application/json");
  const body = isJSON ? await res.json() : await res.text();
  if(!res.ok){ throw new Error(isJSON ? (body.detail||JSON.stringify(body)) : body); }
  return body;
}

// ===== Login Page =====
(function(){
  const form = Q("#loginForm");
  if(!form) return;
  on(form,"submit", async (e)=>{
    e.preventDefault();
    const username = Q("#user").value.trim();
    const password = Q("#pass").value;
    if(!username || !password){ alert("Escribe usuario y contraseña"); return; }
    try{
      const data = await jsonFetch(`${API}/auth/login`, { method:"POST", body: JSON.stringify({ username, password })});
      setToken(data.access_token);
      location.href = "/dashboard.html";
    }catch(err){
      alert("Login inválido: " + err.message);
    }
  });
})();

// ===== Dashboard =====
(async function(){
  if(document.body.dataset.page !== "dashboard") return;

  // Tabs
  const setTab = (name)=>{
    document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active", b.dataset.tab===name));
    document.querySelectorAll("[data-panel]").forEach(p=>p.classList.toggle("hide", p.dataset.panel!==name));
  };
  on(Q("[data-tab='cargas']"), "click", ()=>{ setTab("cargas"); loadCargas(); });
  on(Q("[data-tab='descargas']"), "click", ()=>{ setTab("descargas"); loadDescargas(); });
  on(Q("[data-tab='operadores']"), "click", ()=>{ setTab("operadores"); loadOperadores(); });
  on(Q("[data-tab='empresas']"), "click", ()=>{ setTab("empresas"); loadEmpresas(); });
  on(Q("#logout"), "click", ()=>{ localStorage.removeItem("token"); location.href="/"; });

  setTab("cargas");
  await loadCargas();

  async function loadCargas(){
    const df = Q("#df_c")?.value||""; const dt = Q("#dt_c")?.value||"";
    const qs = new URLSearchParams(); if(df) qs.set("date_from",df); if(dt) qs.set("date_to",dt);
    const data = await jsonFetch(`${API}/cargas?${qs.toString()}`);
    const rows = data.items||[];
    const tbody = Q("#tblCargas tbody");
    tbody.innerHTML = rows.map(r=>`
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
      </tr>
    `).join("");
  }
  on(Q("#filtrar_c"), "click", loadCargas);

  async function loadDescargas(){
    const df = Q("#df_d")?.value||""; const dt = Q("#dt_d")?.value||"";
    const qs = new URLSearchParams(); if(df) qs.set("date_from",df); if(dt) qs.set("date_to",dt);
    const data = await jsonFetch(`${API}/descargas?${qs.toString()}`);
    const rows = data.items||[];
    const tbody = Q("#tblDescargas tbody");
    tbody.innerHTML = rows.map(r=>{
      const total = Number(r.m3_desc_g1||0)+Number(r.m3_desc_g2||0);
      const dif = (total - Number(r.m3_mina||0)).toFixed(2);
      const cls = (Number(dif)<0) ? "neg" : "pos";
      return `
      <tr>
        <td>${r.id??""}</td>
        <td>${r.folio??""}</td>
        <td>${r.fecha??""}</td>
        <td>${r.operador??""}</td>
        <td class="num">${r.m3_mina??""}</td>
        <td class="num">${r.m3_desc_g1??""}</td>
        <td class="num">${r.m3_desc_g2??""}</td>
        <td class="num">${total.toFixed(2)}</td>
        <td class="num ${cls}">${dif}</td>
        <td>${r.ticket_g1??""}</td>
        <td>${r.ticket_g2??""}</td>
      </tr>`;
    }).join("");
  }
  on(Q("#filtrar_d"), "click", loadDescargas);

  async function loadOperadores(){
    const data = await jsonFetch(`${API}/operadores`);
    const rows = data.items||[];
    const tbody = Q("#tblOperadores tbody");
    tbody.innerHTML = rows.map(r=>`
      <tr><td>${r.id??""}</td><td>${r.nombre??""}</td><td>${r.telefono??""}</td><td>${r.empresa??""}</td></tr>
    `).join("");
  }

  async function loadEmpresas(){
    const data = await jsonFetch(`${API}/empresas`);
    const rows = data.items||[];
    const tbody = Q("#tblEmpresas tbody");
    tbody.innerHTML = rows.map(r=>`
      <tr><td>${r.id??""}</td><td>${r.nombre??""}</td></tr>
    `).join("");
  }
})();
