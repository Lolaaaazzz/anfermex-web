// ANFEXT v5.1 — Add-on NO invasivo para tu dashboard.
// - Quita emoji/ícono de cámara por texto "Escanear" detectando el botón ADYACENTE a los inputs de ticket.
// - Autorrelleno Descargas por ID de Carga, TOTAL y DIF en vivo, pistola HID (F9/F10, Enter sanea).
// - Autocompleta Operador en Cargas por ID o “N - Nombre”.
// - Editar/Eliminar en tabla Descargas por delegación robusta (texto, clase, aria, o posición en celda).
// - Incluye MutationObserver para reenganchar cuando se abren modales o se re-renderiza la tabla.

(function () {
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

    // Tabla descargas (intentamos localizar dentro del panel de descargas si existe)
    panel_desc: ['#panel-descargas','.panel-descargas'],
    d_table   : ['#tabla-descargas','.tabla-descargas','table[data-kind="descargas"]','table'],

    // Cargas (crear/editar)
    c_idOper  : ['#id_operador','input[name="id_operador"]'],
    c_operador: ['#operador','input[name="operador"]'],
    c_tracto  : ['#tracto','input[name="placas_tracto"]','input[name="placas_tractocamion"]'],
    c_g1      : ['#gondola1','input[name="placas_gondola1"]'],
    c_g2      : ['#gondola2','input[name="placas_gondola2"]'],
  };

  // ------- helpers -------
  const $ = (s, r=document) => r.querySelector(s);
  function first(list, root=document){ for (const s of list){ const el=$(s, root); if (el) return el; } return null; }
  function setVal(el, v){ if(!el) return; if ("value" in el) el.value = v ?? ""; else el.textContent = v ?? ""; }
  function getVal(el){ return el ? (("value" in el) ? el.value : el.textContent) : ""; }
  function num(x){ const n=parseFloat(String(x??"").replace(",", ".")); return isNaN(n)?0:n; }
  function getToken(){ try { return localStorage.getItem("anf_token")||localStorage.getItem("token")||localStorage.getItem("access_token")||""; } catch { return ""; } }
  function toast(m){ if(typeof window.toast==="function") try{ window.toast(m,"info",1100);}catch{} }

  // ------- autorrelleno descargas -------
  async function fetchCarga(id){
    const headers={"Accept":"application/json"}; const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
    const res = await fetch(`/api/cargas/${encodeURIComponent(id)}`, {headers});
    if(!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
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

  // ------- totales/dif -------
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
    const g1=first(SEL.d_m3g1, root), g2=first(SEL.d_m3g2, root);
    g1 && g1.addEventListener("input",recomputeTotales);
    g2 && g2.addEventListener("input",recomputeTotales);
  }

  // ------- pistola / botones "Escanear" por proximidad -------
  let scanTarget="g1";
  function setScan(t){
    scanTarget=t;
    const el = (t==="g1")? first(SEL.d_ticket1) : first(SEL.d_ticket2);
    el && el.focus(); toast(`Escáner → Ticket ${t.toUpperCase()}`);
  }
  function attachScanFilter(input){
    if(!input) return;
    let last=0, buf="";
    input.addEventListener("keydown",(e)=>{
      const now=performance.now(), fast=now-last<12; last=now;
      if(fast && e.key.length===1){ buf+=e.key; e.preventDefault(); return; }
      if(e.key==="Enter"){ const raw=(buf||input.value||"")+""; input.value=raw.replace(/\D+/g,""); buf=""; toast("Código capturado"); }
    });
  }
  function buttonNextTo(input){
    if(!input) return null;
    const parent = input.closest(".input-with-btn, label, .field, .row, div");
    if(parent){
      // Preferimos el 1er botón visible
      const btn = [...parent.querySelectorAll("button")].find(b=>b.offsetParent!==null) || parent.querySelector("button");
      if(btn) return btn;
    }
    let n = input.nextElementSibling;
    while(n){ if(n.tagName==="BUTTON") return n; n=n.nextElementSibling; }
    return null;
  }
  function cleanCameraButtons(root=document){
    const t1=first(SEL.d_ticket1, root), t2=first(SEL.d_ticket2, root);
    [t1,t2].forEach((inp, idx)=>{
      const btn = buttonNextTo(inp);
      if(!btn) return;
      btn.innerHTML = "Escanear";
      btn.classList.add("anf-scan-btn");
      btn.removeAttribute("aria-label");
      btn.querySelectorAll("svg,img").forEach(n=>n.remove());
      if(!btn._anfBind){
        btn.addEventListener("click",()=> setScan(idx===0?"g1":"g2"));
        btn._anfBind = true;
      }
    });
  }
  function bindScanner(root=document){
    attachScanFilter(first(SEL.d_ticket1, root));
    attachScanFilter(first(SEL.d_ticket2, root));
    document.addEventListener("keydown",(ev)=>{
      if(ev.key==="F9"){ev.preventDefault(); setScan("g1");}
      if(ev.key==="F10"){ev.preventDefault(); setScan("g2");}
    });
    cleanCameraButtons(root);
    setTimeout(()=> setScan(first(SEL.d_ticket1)?"g1":"g2"), 250);
  }

  // ------- cargas: operador -------
  async function fetchOper(id){
    const headers={"Accept":"application/json"}; const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
    const res=await fetch(`/api/operadores/${encodeURIComponent(id)}`,{headers});
    if(!res.ok) throw new Error(`HTTP ${res.status}`); return res.json();
  }
  async function rellenarOperPorId(){
    const idEl=first(SEL.c_idOper); if(!idEl) return;
    const id=String(getVal(idEl)).trim(); if(!/^\d+$/.test(id)) return;
    try{
      const r=await fetchOper(id);
      setVal(first(SEL.c_operador), r.nombre_operador || r.nombre || `${id} -`);
      setVal(first(SEL.c_tracto),   r.placas_tractocamion || r.placas_tracto || "");
      setVal(first(SEL.c_g1),       r.placas_gondola1 || "");
      setVal(first(SEL.c_g2),       r.placas_gondola2 || "");
      toast("Operador cargado");
    }catch(e){ console.warn("[ANFEXT] operador", e); }
  }
  function detectarIdEnOperador(){
    const opEl=first(SEL.c_operador), idEl=first(SEL.c_idOper);
    if(!opEl || !idEl) return;
    const m=String(getVal(opEl)).match(/^\s*(\d+)\s*-\s*/);
    if(m && !getVal(idEl)){ setVal(idEl, m[1]); rellenarOperPorId(); }
  }
  function bindCargas(root=document){
    const idEl=first(SEL.c_idOper, root), opEl=first(SEL.c_operador, root);
    idEl && idEl.addEventListener("change",rellenarOperPorId);
    idEl && idEl.addEventListener("blur",  rellenarOperPorId);
    opEl && opEl.addEventListener("blur",  detectarIdEnOperador);
    setTimeout(detectarIdEnOperador, 300);
  }

  // ------- descargas: editar/eliminar (delegation robusto) -------
  function getRowDescargaId(node){
    const withData = node.closest("[data-id]"); if(withData) return withData.getAttribute("data-id");
    const tr = node.closest("tr"); if(!tr) return "";
    const cand = [...tr.children].find(td => /^\s*\d+\s*$/.test(td.textContent||""));
    return cand ? cand.textContent.trim() : "";
  }
  function classifyAction(btn){
    const txt = (btn.textContent || "").toLowerCase();
    const cls = (btn.className || "").toLowerCase();
    const title = (btn.getAttribute("title") || btn.getAttribute("aria-label") || "").toLowerCase();

    const isDelete = /eliminar|delete|borrar|trash|remove/.test(txt+cls+title) ||
                     btn.querySelector('.fa-trash,.icon-trash,.bi-trash');
    const isEdit   = /editar|edit|pencil/.test(txt+cls+title) ||
                     btn.querySelector('.fa-edit,.fa-pen,.icon-edit,.bi-pencil');

    if(!isDelete && !isEdit){
      const btns = [...btn.parentElement.querySelectorAll("button,a")].filter(b=>b.offsetParent!==null);
      const idx = btns.indexOf(btn);
      return { isEdit: idx===0, isDelete: idx===1 };
    }
    return { isEdit, isDelete };
  }
  async function apiDeleteDescarga(id){
    const headers={"Accept":"application/json"}; const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
    const res=await fetch(`/api/descargas/${encodeURIComponent(id)}`,{method:"DELETE",headers});
    if(!res.ok) throw new Error(`HTTP ${res.status}`);
  }
  async function apiGetDescarga(id){
    const headers={"Accept":"application/json"}; const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
    const res=await fetch(`/api/descargas/${encodeURIComponent(id)}`,{headers});
    if(!res.ok) throw new Error(`HTTP ${res.status}`); return res.json();
  }
  function tryOpenDescargaModal(){
    const dlg=$("#modal-descarga");
    if(dlg && typeof dlg.showModal==="function"){ try{ dlg.showModal(); return true;}catch{} }
    return false;
  }
  async function handleEditarFallback(id){
    if (typeof window.editarDescarga === "function") { window.editarDescarga(id); return; }
    if (typeof window.onEditarDescarga === "function") { window.onEditarDescarga(id); return; }
    try{
      const d=await apiGetDescarga(id);
      setVal(first(SEL.d_idCarga), d.id_carga ?? d.idCarga ?? "");
      setVal(first(SEL.d_fecha),   (d.fecha_descarga||d.fecha||"").slice(0,10));
      setVal(first(SEL.d_m3g1),    d.m3_g1 ?? d.g1 ?? "");
      setVal(first(SEL.d_m3g2),    d.m3_g2 ?? d.g2 ?? "");
      setVal(first(SEL.d_ticket1), d.ticket_g1 ?? d.ticket1 ?? "");
      setVal(first(SEL.d_ticket2), d.ticket_g2 ?? d.ticket2 ?? "");
      setVal(first(SEL.d_destino), d.destino ?? "");
      await autorrellenoDesc();
      recomputeTotales();
      tryOpenDescargaModal();
      toast(`Editando descarga #${id}`);
    }catch(e){ console.warn("[ANFEXT] editar fallback", e); toast("No se pudo cargar la descarga"); }
  }
  function getDescargasTable(){
    const panel = first(SEL.panel_desc) || document;
    let table = first(SEL.d_table, panel);
    if(panel && (!table || !panel.contains(table))) table = panel.querySelector("table");
    return table;
  }
  function bindTablaDescargas(){
    const table = getDescargasTable(); if (!table || table._anfBind) return;
    table.addEventListener("click", async (ev)=>{
      const btn = ev.target.closest("button,a"); if(!btn) return;
      if(btn.hasAttribute("onclick") || btn._anfHandled) return;

      const {isEdit, isDelete} = classifyAction(btn);
      if(!isEdit && !isDelete) return;

      const id = btn.dataset.id || getRowDescargaId(btn);
      if(!id) return;

      btn._anfHandled = true;

      if(isDelete){
        if(!confirm(`¿Eliminar descarga #${id}?`)) return;
        try{
          await apiDeleteDescarga(id);
          const tr=btn.closest("tr"); tr && tr.remove();
          toast("Descarga eliminada");
        }catch(e){ alert("No se pudo eliminar: "+e.message); }
        return;
      }
      if(isEdit){
        await handleEditarFallback(id);
        return;
      }
    }, true);
    table._anfBind = true;
  }

  // ------- MutationObserver para reenganchar al vuelo -------
  function watchDom(){
    const obs = new MutationObserver((muts)=>{
      let needClean = false, needBindTable = false, needBindTotals = false;
      for(const m of muts){
        if(m.addedNodes && m.addedNodes.length){
          m.addedNodes.forEach(n=>{
            if(!(n instanceof HTMLElement)) return;
            if(n.matches && (n.matches("dialog,#modal-descarga") || n.querySelector?.("#modal-descarga"))){
              needClean = true; needBindTotals = true;
            }
            if(n.querySelector?.("table")) needBindTable = true;
          });
        }
      }
      if(needClean) { cleanCameraButtons(document); }
      if(needBindTotals){ bindTotales(document); }
      if(needBindTable){ bindTablaDescargas(); }
    });
    obs.observe(document.body, { childList:true, subtree:true });
  }

  // ------- init -------
  function init(){
    const idCE=first(SEL.d_idCarga);
    if(idCE){ idCE.addEventListener("change",autorrellenoDesc); idCE.addEventListener("blur",autorrellenoDesc); }
    bindTotales();
    bindScanner();
    bindTablaDescargas();
    bindCargas();
    watchDom();
    setTimeout(recomputeTotales, 200);
  }
  document.addEventListener("DOMContentLoaded", init);
})();
