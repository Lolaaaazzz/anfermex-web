// ANFEXT v5.4.2 — compatible con API global y HTTPS
// - Elimina emoji en botones Ticket, deja "Escanear"
// - Pistola HID: F9 -> Ticket G1, F10 -> Ticket G2 (Enter limpia a dígitos)
// - Editar/Eliminar por delegación
// - GET/DELETE usan la misma API base que app.js (evita Mixed Content)

(function () {
  // -------- API base segura (igual a app.js) --------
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

  // -------- Helpers --------
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const first = (list, root=document) => list.map(s=>$(s,root)).find(Boolean) || null;
  const getToken = () => {
    try { return localStorage.getItem("token") || localStorage.getItem("anf_token") || localStorage.getItem("access_token") || ""; }
    catch { return ""; }
  };
  const toast = (m) => { if (typeof window.toast === "function") { try { window.toast(m, "info", 1100); } catch {} } };

  // -------- Selectores tolerantes --------
  const SEL = {
    d_idCarga : ["#alta-descarga-idcarga",'input[name="id_carga"]', '#d_idc'],
    d_m3g1    : ['#alta-descarga-m3g1','input[name="m3_g1"]','#m3_g1', '#d_g1'],
    d_m3g2    : ['#alta-descarga-m3g2','input[name="m3_g2"]','#m3_g2', '#d_g2'],
    d_ticket1 : ['#alta-descarga-ticket1','input[name="ticket_g1"]','#ticketG1',
                 'input[id*="ticket"][id*="g1"]','input[name*="ticket"][name*="g1"]','#d_t1'],
    d_ticket2 : ['#alta-descarga-ticket2','input[name="ticket_g2"]','#ticketG2',
                 'input[id*="ticket"][id*="g2"]','input[name*="ticket"][name*="g2"]','#d_t2'],
    d_total   : ['#totalDescarga','input[name="total"]','.total-descarga'],
    d_dif     : ['#difDescarga','input[name="dif"]','.dif-descarga'],
    d_destino : ['#desc-destino','input[name="destino"]','.desc-destino'],
    d_m3mina  : ['#m3_mina','input[name="m3_mina"]','.m3-mina'],
    d_folio   : ['#desc-folio','input[name="folio"]'],
    d_fecha   : ['#alta-descarga-fecha','input[name="fecha_descarga"]'],
    d_hora    : ['#horaDescarga','input[name="hora_descarga"]','input[name="hora"]'],
    d_operador: ['#desc-operador','input[name="operador"]','.desc-operador'],
    d_table   : ['#gridDescargas','#tabla-descargas','.tabla-descargas','table[data-kind="descargas"]']
  };

  // -------- Totales / DIF --------
  function setVal(selList, val){
    for (const s of selList){ const el=$(s); if(el){ if("value" in el) el.value = val ?? ""; else el.textContent = val ?? ""; return true; } }
    return false;
  }
  function num(x){ const n=parseFloat(String(x??"").replace(",", ".")); return isNaN(n)?0:n; }
  function recomputeTotales(){
    const g1 = num(first(SEL.d_m3g1)?.value);
    const g2 = num(first(SEL.d_m3g2)?.value);
    const mina = num(first(SEL.d_m3mina)?.value);
    const total = +(g1+g2).toFixed(2);
    const dif   = +(total - mina).toFixed(2);
    setVal(SEL.d_total, total); setVal(SEL.d_dif, dif);
  }

  // -------- Botones “Escanear” + pistola HID --------
  function nearButton(input){
    if(!input) return null;
    let cont = input.closest('.input-with-btn, .field, .row, .form-group, td, th, div, label') || input.parentElement;
    while(cont){
      const btn = $$('button', cont).find(b=>b.offsetParent!==null) || $('button', cont);
      if(btn) return btn;
      cont = cont.parentElement;
      if(!cont || cont===document.body) break;
    }
    let n=input.nextElementSibling; while(n){ if(n.tagName==="BUTTON") return n; n=n.nextElementSibling; }
    return null;
  }
  function applyScanButton(input){
    if(!input) return;
    let btn = nearButton(input) || document.getElementById('scan1') || document.getElementById('scan2') || null;
    if(!btn) return;
    btn.textContent = "Escanear";
    btn.style.backgroundImage = "none";
    btn.removeAttribute('aria-label');
    btn.querySelectorAll('svg,img,i').forEach(n=>n.remove());
    if(!btn._anfScan){ btn.addEventListener('click', ()=>{ input.focus(); input.select?.(); }); btn._anfScan=true; }
  }
  function attachHID(input){
    if(!input || input._hid) return;
    let last=0, buf='';
    input.addEventListener('keydown', e=>{
      const now=performance.now(), fast=now-last<12; last=now;
      if(fast && e.key.length===1){ buf+=e.key; e.preventDefault(); return; }
      if(e.key==='Enter'){ const raw=(buf||input.value||'')+''; input.value = raw.replace(/\D+/g,''); buf=''; }
    });
    input._hid = true;
  }
  function setupScanner(){
    const t1 = first(SEL.d_ticket1);
    const t2 = first(SEL.d_ticket2);
    applyScanButton(t1); applyScanButton(t2);
    attachHID(t1); attachHID(t2);

    const b1 = document.getElementById('scan1');
    const b2 = document.getElementById('scan2');
    if (b1 && (t1 || t2)) { b1.textContent='Escanear'; b1.onclick = () => { (t1||t2).focus(); (t1||t2).select?.(); }; }
    if (b2 && (t2 || t1)) { b2.textContent='Escanear'; b2.onclick = () => { (t2||t1).focus(); (t2||t1).select?.(); }; }

    if(!window._anfHK){
      document.addEventListener('keydown', e=>{
        if(e.key==='F9' && t1){ e.preventDefault(); t1.focus(); t1.select?.(); }
        if(e.key==='F10'&& t2){ e.preventDefault(); t2.focus(); t2.select?.(); }
      });
      window._anfHK = true;
    }
  }

  // -------- Editar / Eliminar (tabla) --------
  function findDescargasTable(){
    const pref = $('#gridDescargas'); if (pref) return pref;
    const tables = $$('table');
    const score = (tbl)=>{
      const h = (tbl.tHead?.textContent||'').toLowerCase();
      let s = 0;
      if(/\bacciones\b/.test(h)) s+=4;
      if(/ticket|m³|m3|mina|g1|g2|total|dif/.test(h)) s+=3;
      return s;
    };
    return tables.map(t=>({t,s:score(t)})).sort((a,b)=>b.s-a.s)[0]?.t || null;
  }
  function getIdFromRow(node){
    const tr = node.closest('tr'); if(!tr) return '';
    const td = [...tr.children].find(td => /^\s*\d+\s*$/.test((td.textContent||"")));
    return td ? td.textContent.trim() : (tr.dataset.id || '');
  }
  function isDeleteNode(el){
    const txt=(el.textContent||'').toLowerCase();
    const cls=(el.className||'').toLowerCase();
    const aria=(el.getAttribute?.('title')||el.getAttribute?.('aria-label')||'').toLowerCase();
    const isIconTxt = (el.matches?.('.material-icons,.mdi') && /delete|delete_forever|trash/.test(txt));
    return /eliminar|delete|borrar|trash|remove/.test(txt+cls+aria) || isIconTxt || el.querySelector?.('.fa-trash,.bi-trash,.icon-trash');
  }
  function isEditNode(el){
    const txt=(el.textContent||'').toLowerCase();
    const cls=(el.className||'').toLowerCase();
    const aria=(el.getAttribute?.('title')||el.getAttribute?.('aria-label')||'').toLowerCase();
    const isIconTxt = (el.matches?.('.material-icons,.mdi') && /edit|mode_edit|create|pencil/.test(txt));
    return /editar|edit|pencil|lapiz|modificar/.test(txt+cls+aria) || isIconTxt || el.querySelector?.('.fa-edit,.fa-pen,.icon-edit,.bi-pencil');
  }

  async function apiFetch(path, opts={}){
    const url = (path.startsWith("http://") || path.startsWith("https://")) ? path : `${API}${path.startsWith("/")?"":"/"}${path}`;
    const headers = Object.assign({"Accept":"application/json"}, opts.headers||{});
    const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
    return await fetch(url, Object.assign({}, opts, { headers, cache:"no-store" }));
  }
  async function apiGetDescarga(id){
    const tries = [
      `/descargas/${encodeURIComponent(id)}`,
      `/descargas?id=${encodeURIComponent(id)}`,
      `/descargas/by-id/${encodeURIComponent(id)}`
    ].map(p => `/api${p.startsWith("/api")?"":p}`);
    let lastErr;
    for(const path of tries){
      try{
        const r = await apiFetch(path);
        if(r.ok) return await r.json();
        lastErr = new Error(`${r.status} ${r.statusText} on ${path}`);
      }catch(e){ lastErr = e; }
    }
    throw lastErr || new Error("GET por id falló");
  }
  async function apiDeleteDescarga(id){
    const paths = [
      `/api/descargas/${encodeURIComponent(id)}`,
      `/api/descargas?id=${encodeURIComponent(id)}`
    ];
    let last;
    for (const p of paths){
      const r = await apiFetch(p, { method:"DELETE" });
      if (r.ok) return;
      last = r;
    }
    throw new Error(`DELETE falló (${last?.status} ${last?.statusText})`);
  }

  function scrapeRowData(node){
    const tr = node.closest('tr'); if(!tr) return null;
    const ths = [...(tr.closest('table')?.tHead?.querySelectorAll('th')||[])].map(th=>(th.textContent||'').trim().toLowerCase());
    const tds = [...tr.children].map(td => (td.textContent||'').trim());
    const get = (key)=>{ const i=ths.findIndex(h=>h.includes(key)); return i>=0?tds[i]:""; };
    return {
      id_carga: get('id') || "",
      m3_g1: get('m³ g1')||get('m3 g1')||"",
      m3_g2: get('m³ g2')||get('m3 g2')||"",
      ticket_g1: get('ticket g1') || "",
      ticket_g2: get('ticket g2') || "",
      destino: get('destino') || ""
    };
  }

  async function onEdit(node, id){
    if (typeof window.editarDescarga === "function") { window.editarDescarga(id); return; }
    if (typeof window.onEditarDescarga === "function") { window.onEditarDescarga(id); return; }

    let d=null;
    try { d = await apiGetDescarga(id); }
    catch(e){ console.warn("[ANFEXT] GET fallback", e?.message||e); d = scrapeRowData(node); }

    if(d){
      setVal(SEL.d_idCarga,  d.id_carga ?? d.idCarga ?? "");
      setVal(SEL.d_m3g1,     d.m3_g1 ?? d.g1 ?? "");
      setVal(SEL.d_m3g2,     d.m3_g2 ?? d.g2 ?? "");
      setVal(SEL.d_ticket1,  d.ticket_g1 ?? d.ticket1 ?? "");
      setVal(SEL.d_ticket2,  d.ticket_g2 ?? d.ticket2 ?? "");
      setVal(SEL.d_destino,  d.destino ?? "");

      const idCE = first(SEL.d_idCarga); if(idCE) idCE.dispatchEvent(new Event("change"));
      const dlg = $('#modal-descarga, #modal'); if (dlg && dlg.showModal) dlg.showModal();
      toast(`Editando descarga #${id}`);
    } else {
      alert("No se pudo obtener datos de la descarga.");
    }
  }

  async function onDelete(node, id){
    if (!confirm(`¿Eliminar descarga #${id}?`)) return;
    try{
      await apiDeleteDescarga(id);
      node.closest('tr')?.remove();
      toast("Descarga eliminada");
    }catch(e){
      alert("No se pudo eliminar: " + e.message);
    }
  }

  function setupActions(){
    const table = findDescargasTable();
    if (!table || table._anfBind542) return;

    table.addEventListener('click', async (ev)=>{
      let el = ev.target;
      for (let i=0; i<3 && el; i++){
        if (el.matches?.('button,a,[role="button"],.action,.btn,.icon-btn')) break;
        el = el.parentElement;
      }
      if (!el) return;
      if (el.hasAttribute?.('onclick') || el._anfHandled) return;

      const id = el.dataset?.id || getIdFromRow(el);
      if (!/^\d+$/.test(id)) return;

      const isDel = isDeleteNode(el);
      const isEdt = isEditNode(el) && !isDel;

      if (!isDel && !isEdt){
        const sib = [...el.parentElement.querySelectorAll('button,a,[role="button"],.btn,.action')].filter(b=>b.offsetParent!==null);
        const idx = sib.indexOf(el);
        if (idx===0) { el._anfHandled=true; await onEdit(el, id); return; }
        if (idx===1) { el._anfHandled=true; await onDelete(el, id); return; }
        return;
      }

      el._anfHandled = true;
      if (isDel) { await onDelete(el, id); return; }
      if (isEdt) { await onEdit(el, id); return; }
    }, true);

    table._anfBind542 = true;
  }

  // -------- Observer --------
  function watchDom(){
    const obs = new MutationObserver((muts)=>{
      let needScan=false, needAct=false, needTot=false;
      for (const m of muts){
        m.addedNodes && m.addedNodes.forEach(n=>{
          if (!(n instanceof HTMLElement)) return;
          if (n.querySelector?.('input#d_t1, input#d_t2, input[id*="ticket"], input[name*="ticket"]')) needScan=true;
          if (n.querySelector?.('table')) needAct=true;
          if (n.querySelector?.('input[name="m3_g1"], #alta-descarga-m3g1, #m3_g1, #d_g1')) needTot=true;
        });
      }
      if (needScan) setupScanner();
      if (needAct)  setupActions();
      if (needTot)  recomputeTotales();
    });
    obs.observe(document.body, { childList:true, subtree:true });
  }

  // -------- Init --------
  function init(){
    setupScanner();
    setupActions();
    const g1 = first(SEL.d_m3g1), g2 = first(SEL.d_m3g2);
    g1 && g1.addEventListener('input', recomputeTotales);
    g2 && g2.addEventListener('input', recomputeTotales);
    watchDom();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
