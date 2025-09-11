// ANFEXT v5.3 — Add-on NO invasivo para tu dashboard.
// - Compatible con tu DOM original (#gridDescargas).
// - Descargas: autorrelleno por ID de carga, TOTAL/DIF en vivo.
// - Pistola HID: F9 -> Ticket G1, F10 -> Ticket G2. Enter sanea a dígitos.
// - Botón de cámara -> texto "Escanear" por proximidad a inputs de tickets.
// - Cargas: autocompleta Operador (por ID o “N - Nombre”).
// - Tabla Descargas: Editar/Eliminar por delegación (texto, clase, aria o posición).
// - EDITAR robusto: intenta GET por varias rutas y, si falla, precarga rascando la fila.

(function () {
  // ================== Selectores tolerantes ==================
  const SEL = {
    // Descargas (crear/editar)
    d_idCarga : ["#alta-descarga-idcarga",'input[name="id_carga"]'],
    d_folio   : ['#desc-folio','input[name="folio"]'],
    d_fecha   : ["#alta-descarga-fecha",'input[name="fecha_descarga"]'],
    d_hora    : ['#horaDescarga','input[name="hora_descarga"]','input[name="hora"]'],
    d_operador: ['#desc-operador','input[name="operador"]','.desc-operador'],
    d_m3mina  : ['#m3_mina','input[name="m3_mina"]','.m3-mina'],
    d_m3g1    : ['#alta-descarga-m3g1','input[name="m3_g1"]','#m3_g1'],
    d_m3g2    : ['#alta-descarga-m3g2','input[name="m3_g2"]','#m3_g2'],
    d_total   : ['#totalDescarga','input[name="total"]','.total-descarga'],
    d_dif     : ['#difDescarga','input[name="dif"]','.dif-descarga'],
    d_ticket1 : ['#alta-descarga-ticket1','input[name="ticket_g1"]','#ticketG1'],
    d_ticket2 : ['#alta-descarga-ticket2','input[name="ticket_g2"]','#ticketG2'],
    d_destino : ['#desc-destino','input[name="destino"]','.desc-destino'],

    // Tabla Descargas (tu HTML original)
    panel_desc: ['[data-panel="descargas"]','body'],
    d_table   : ['#gridDescargas','#tabla-descargas','.tabla-descargas','table[data-kind="descargas"]'],

    // Cargas
    c_idOper  : ['#id_operador','input[name="id_operador"]'],
    c_operador: ['#operador','input[name="operador"]'],
    c_tracto  : ['#tracto','input[name="placas_tracto"]','input[name="placas_tractocamion"]'],
    c_g1      : ['#gondola1','input[name="placas_gondola1"]'],
    c_g2      : ['#gondola2','input[name="placas_gondola2"]'],
  };

  // ================== Helpers ==================
  const $ = (s, r=document) => r.querySelector(s);
  function first(list, root=document){ for (const s of list){ const el=$(s,root); if (el) return el; } return null; }
  function setVal(el, v){ if(!el) return; if("value" in el) el.value = v ?? ""; else el.textContent = v ?? ""; }
  function getVal(el){ return el ? (("value" in el) ? el.value : el.textContent) : ""; }
  function num(x){ const n=parseFloat(String(x??"").replace(",", ".")); return isNaN(n)?0:n; }
  function getToken(){ try{ return localStorage.getItem("anf_token")||localStorage.getItem("token")||localStorage.getItem("access_token")||""; }catch{ return ""; } }
  function toast(m){ if(typeof window.toast==="function") try{ window.toast(m,"info",1100);}catch{} }

  // ================== Descargas: autorrelleno por ID de carga ==================
  async function fetchCarga(id){
    const headers={"Accept":"application/json"}; const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
    const r = await fetch(`/api/cargas/${encodeURIComponent(id)}`, {headers});
    if(!r.ok) throw new Error(`HTTP ${r.status}`); return r.json();
  }
  function fmtHora(raw){
    if(!raw && raw!==0) return "";
    const s=String(raw).replace(/\D/g,"");
    if(s.length>=6) return `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`;
    if(s.length===4) return `${s.slice(0,2)}:${s.slice(2,4)}:00`;
    if(s.length<=2) return `00:00:${s.padStart(2,"0")}`;
    return s;
  }
  async function autorrellenoDesc(){
    const idEl=first(SEL.d_idCarga); if(!idEl) return;
    const id=String(getVal(idEl)).trim(); if(!/^\d+$/.test(id)) return;
    try{
      const r=await fetchCarga(id);
      setVal(first(SEL.d_folio),   r.folio ?? "");
      setVal(first(SEL.d_fecha),   (r.fecha||"").slice(0,10));
      setVal(first(SEL.d_operador),r.operador ?? "");
      setVal(first(SEL.d_m3mina),  r.m3_cargados ?? r.m3 ?? r.m3_mina ?? "");
      setVal(first(SEL.d_destino), r.destino ?? "");
      const h = r.hora ?? r.hora_carga ?? r.time ?? "";
      if(h) setVal(first(SEL.d_hora), fmtHora(h));
      recomputeTotales(); toast("Autorrelleno listo");
    }catch(e){ console.warn("[ANFEXT] autorrelleno", e); }
  }

  // ================== Totales / DIF ==================
  function recomputeTotales(){
    const g1=num(first(SEL.d_m3g1)?.value);
    const g2=num(first(SEL.d_m3g2)?.value);
    const mina=num(first(SEL.d_m3mina)?.value);
    const total=+(g1+g2).toFixed(2);
    const dif=+(total-mina).toFixed(2);
    setVal(first(SEL.d_total), total);
    setVal(first(SEL.d_dif),   dif);
  }
  function bindTotales(root=document){
    first(SEL.d_m3g1,root)?.addEventListener("input",recomputeTotales);
    first(SEL.d_m3g2,root)?.addEventListener("input",recomputeTotales);
  }

  // ================== Pistola HID y botón "Escanear" por proximidad ==================
  let scanTarget="g1";
  function setScan(t){ scanTarget=t; const el=(t==="g1")?first(SEL.d_ticket1):first(SEL.d_ticket2); el&&el.focus(); toast(`Escáner → Ticket ${t.toUpperCase()}`); }
  function attachScanFilter(input){
    if(!input) return; let last=0, buf="";
    input.addEventListener("keydown",(e)=>{
      const now=performance.now(), fast=now-last<12; last=now;
      if(fast && e.key.length===1){ buf+=e.key; e.preventDefault(); return; }
      if(e.key==="Enter"){ const raw=(buf||input.value||"")+""; input.value = raw.replace(/\D+/g,""); buf=""; toast("Código capturado"); }
    });
  }
  function buttonNextTo(input){
    if(!input) return null;
    const parent = input.closest(".input-with-btn, label, .field, .row, .form-group, div, td, th") || input.parentElement;
    if(parent){
      const btn = [...parent.querySelectorAll("button")].find(b=>b.offsetParent!==null) || parent.querySelector("button");
      if(btn) return btn;
    }
    let n=input.nextElementSibling; while(n){ if(n.tagName==="BUTTON") return n; n=n.nextElementSibling; }
    return null;
  }
  function cleanCameraButtons(root=document){
    const t1=first(SEL.d_ticket1,root), t2=first(SEL.d_ticket2,root);
    [t1,t2].forEach((inp, idx)=>{
      const btn = buttonNextTo(inp); if(!btn) return;
      btn.textContent="Escanear";
      btn.style.backgroundImage="none";
      btn.removeAttribute("aria-label");
      btn.querySelectorAll("svg,img,i").forEach(n=>n.remove());
      if(!btn._anfBind){ btn.addEventListener("click",()=> setScan(idx===0?"g1":"g2")); btn._anfBind=true; }
    });
  }
  function bindScanner(root=document){
    attachScanFilter(first(SEL.d_ticket1,root));
    attachScanFilter(first(SEL.d_ticket2,root));
    document.addEventListener("keydown",(ev)=>{ if(ev.key==="F9"){ev.preventDefault(); setScan("g1");} if(ev.key==="F10"){ev.preventDefault(); setScan("g2");} });
    cleanCameraButtons(root);
    setTimeout(()=> setScan(first(SEL.d_ticket1)?"g1":"g2"), 250);
  }

  // ================== Cargas: operador ==================
  async function fetchOper(id){
    const headers={"Accept":"application/json"}; const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
    const r=await fetch(`/api/operadores/${encodeURIComponent(id)}`,{headers}); if(!r.ok) throw new Error(`HTTP ${r.status}`); return r.json();
  }
  async function rellenarOperPorId(){
    const idEl=first(SEL.c_idOper); if(!idEl) return; const id=String(getVal(idEl)).trim(); if(!/^\d+$/.test(id)) return;
    try{
      const r=await fetchOper(id);
      setVal(first(SEL.c_operador), r.nombre_operador||r.nombre||`${id} -`);
      setVal(first(SEL.c_tracto),   r.placas_tractocamion||r.placas_tracto||"");
      setVal(first(SEL.c_g1),       r.placas_gondola1||"");
      setVal(first(SEL.c_g2),       r.placas_gondola2||"");
      toast("Operador cargado");
    }catch(e){ console.warn("[ANFEXT] operador", e); }
  }
  function detectarIdEnOperador(){
    const opEl=first(SEL.c_operador), idEl=first(SEL.c_idOper); if(!opEl||!idEl) return;
    const m=String(getVal(opEl)).match(/^\s*(\d+)\s*-\s*/); if(m && !getVal(idEl)){ setVal(idEl, m[1]); rellenarOperPorId(); }
  }
  function bindCargas(root=document){
    const idEl=first(SEL.c_idOper,root), opEl=first(SEL.c_operador,root);
    idEl?.addEventListener("change",rellenarOperPorId);
    idEl?.addEventListener("blur",  rellenarOperPorId);
    opEl?.addEventListener("blur",  detectarIdEnOperador);
    setTimeout(detectarIdEnOperador,300);
  }

  // ================== Tabla Descargas: Editar/Eliminar ==================
  function getRowDescargaId(node){
    const withData=node.closest("[data-id]"); if(withData) return withData.getAttribute("data-id");
    const tr=node.closest("tr"); if(!tr) return "";
    const cand=[...tr.children].find(td=>/^\s*\d+\s*$/.test(td.textContent||""));
    return cand?cand.textContent.trim():"";
  }
  function classifyAction(btn){
    const txt=(btn.textContent||"").toLowerCase();
    const cls=(btn.className||"").toLowerCase();
    const aria=(btn.getAttribute("title")||btn.getAttribute("aria-label")||"").toLowerCase();
    const isDelete=/eliminar|delete|borrar|trash|remove/.test(txt+cls+aria) || btn.querySelector('.fa-trash,.bi-trash,.icon-trash');
    const isEdit  =/editar|edit|pencil/.test(txt+cls+aria) || btn.querySelector('.fa-edit,.fa-pen,.icon-edit,.bi-pencil');
    if(!isDelete && !isEdit){
      const sib=[...btn.parentElement.querySelectorAll("button,a")].filter(b=>b.offsetParent!==null);
      const idx=sib.indexOf(btn);
      return { isEdit: idx===0, isDelete: idx===1 };
    }
    return { isEdit, isDelete };
  }

  // ---- GET por ID robusto (prueba varias rutas) ----
  async function apiGetDescargaRobusta(id){
    const headers={"Accept":"application/json"}; const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
    const tries = [
      `/api/descargas/${encodeURIComponent(id)}`,
      `/api/descargas?id=${encodeURIComponent(id)}`,
      `/api/descargas/by-id/${encodeURIComponent(id)}`
    ];
    let lastErr;
    for(const url of tries){
      try{
        const r=await fetch(url,{headers});
        if(r.ok) return await r.json();
        lastErr = new Error(`${r.status} ${r.statusText} on ${url}`);
      }catch(e){ lastErr=e; }
    }
    throw lastErr || new Error("No se pudo obtener la descarga");
  }

  // ---- Raspa datos desde la fila (fallback rápido) ----
  function scrapeDescargaFromRow(btn){
    const tr = btn.closest("tr"); if(!tr) return null;
    const thead = tr.closest("table")?.tHead;
    const ths = thead ? [...thead.querySelectorAll("th")].map(th => (th.textContent||"").trim().toLowerCase()) : [];
    const tds = [...tr.children].map(td => (td.textContent||"").trim());

    const get = (key) => {
      const i = ths.findIndex(h => h.includes(key));
      return i>=0 ? tds[i] : "";
    };

    return {
      id_carga: get("id") || "",
      fecha: get("fecha") || "",
      operador: get("operador") || "",
      m3_mina: get("m³ mina") || get("m3 mina") || "",
      m3_g1: get("m³ g1") || get("m3 g1") || "",
      m3_g2: get("m³ g2") || get("m3 g2") || "",
      total: get("total") || "",
      dif:   get("dif") || "",
      ticket_g1: get("ticket g1") || "",
      ticket_g2: get("ticket g2") || "",
      destino:   get("destino") || ""
    };
  }

  // ---- Editar con fallback ----
  async function handleEditarFallback(id, btnContext){
    if (typeof window.editarDescarga === "function") { window.editarDescarga(id); return; }
    if (typeof window.onEditarDescarga === "function") { window.onEditarDescarga(id); return; }

    let d=null;
    try{
      d = await apiGetDescargaRobusta(id);
    }catch(e){
      console.warn("[ANFEXT] GET por ID falló, usando fila:", e?.message||e);
      d = scrapeDescargaFromRow(btnContext) || null;
    }
    const trySet=(sels,val)=>{ for(const s of sels){ const el=document.querySelector(s); if(el){ el.value = val ?? ""; return true; } } return false; };

    if(d){
      trySet(['#alta-descarga-idcarga','input[name="id_carga"]'], d.id_carga ?? d.idCarga ?? "");
      trySet(['#alta-descarga-m3g1','input[name="m3_g1"]','#m3_g1'], d.m3_g1 ?? d.g1 ?? "");
      trySet(['#alta-descarga-m3g2','input[name="m3_g2"]','#m3_g2'], d.m3_g2 ?? d.g2 ?? "");
      trySet(['#alta-descarga-ticket1','input[name="ticket_g1"]','#ticketG1'], d.ticket_g1 ?? d.ticket1 ?? "");
      trySet(['#alta-descarga-ticket2','input[name="ticket_g2"]','#ticketG2'], d.ticket_g2 ?? d.ticket2 ?? "");
      trySet(['#desc-destino','input[name="destino"]','.desc-destino'], d.destino ?? "");

      // dispara autorrelleno por id_carga si lo tenemos
      const idCarga = (d.id_carga ?? d.idCarga ?? "").toString().trim();
      if(idCarga){
        const idCE = document.querySelector('#alta-descarga-idcarga, input[name="id_carga"]');
        if(idCE){ idCE.value=idCarga; idCE.dispatchEvent(new Event("change")); }
      }
      // abre modal
      const dlg=$("#modal-descarga") || $("#modal");
      if(dlg && typeof dlg.showModal==="function") dlg.showModal();
      toast(`Editando descarga #${id}`);
    }else{
      alert("No se pudo obtener datos de la descarga.");
    }
  }

  function getDescargasTable(){
    const panel=first(SEL.panel_desc)||document; let table=first(SEL.d_table, panel);
    if(panel && (!table || !panel.contains(table))) table=panel.querySelector("#gridDescargas, table");
    return table;
  }
  function bindTablaDescargas(){
    const table=getDescargasTable(); if(!table || table._anfBindV53) return;
    table.addEventListener("click", async (ev)=>{
      const btn=ev.target.closest("button,a"); if(!btn) return;
      if(btn.hasAttribute("onclick") || btn._anfHandled) return;

      const { isEdit, isDelete } = classifyAction(btn);
      if(!isEdit && !isDelete) return;

      const tr = btn.closest("tr");
      const id = btn.dataset.id || (()=>{
        const td=[...(tr?.children||[])].find(td=>/^\s*\d+\s*$/.test((td.textContent||"")));
        return td ? td.textContent.trim() : "";
      })();
      if(!/^\d+$/.test(id)) return;

      btn._anfHandled = true;

      if(isDelete){
        if(!confirm(`¿Eliminar descarga #${id}?`)) return;
        try{
          const headers={"Accept":"application/json"}; const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
          const res=await fetch(`/api/descargas/${encodeURIComponent(id)}`,{method:"DELETE", headers});
          if(!res.ok) throw new Error(`HTTP ${res.status}`);
          tr?.remove(); toast("Descarga eliminada");
        }catch(e){ alert("No se pudo eliminar: "+e.message); }
        return;
      }
      if(isEdit){
        await handleEditarFallback(id, btn);
        return;
      }
    }, true);
    table._anfBindV53 = true;
  }

  // ================== Observer para reenganchar ==================
  function watchDom(){
    const obs=new MutationObserver((muts)=>{
      let needClean=false, needBindTable=false, needBindTotals=false;
      for(const m of muts){
        m.addedNodes && m.addedNodes.forEach(n=>{
          if(!(n instanceof HTMLElement)) return;
          if(n.querySelector?.('#gridDescargas, #tabla-descargas')) needBindTable=true;
          if(n.querySelector?.('input[name="m3_g1"], #alta-descarga-m3g1, #m3_g1')) needBindTotals=true;
          if(n.querySelector?.('input[name="ticket_g1"], #alta-descarga-ticket1, #ticketG1')) needClean=true;
        });
      }
      if(needClean) cleanCameraButtons(document);
      if(needBindTable) bindTablaDescargas();
      if(needBindTotals) bindTotales(document);
    });
    obs.observe(document.body,{childList:true,subtree:true});
  }

  // ================== Init ==================
  function init(){
    const idCE=first(SEL.d_idCarga);
    if(idCE){ idCE.addEventListener("change", autorrellenoDesc); idCE.addEventListener("blur", autorrellenoDesc); }
    bindTotales();
    bindScanner();
    bindTablaDescargas();
    bindCargas();
    watchDom();
    setTimeout(recomputeTotales, 200);
  }
  document.addEventListener("DOMContentLoaded", init);
})();
