// ANFEXT v5.4 — modo “a prueba de todo”
// - Sin tocar tu HTML: trabaja con #gridDescargas si existe o con la tabla que tenga columna "Acciones".
// - Quita emoji de cámara incluso si viene de ::before o background (inyecta CSS).
// - Botón de ticket -> "Escanear" por proximidad o por clases que contengan scan/camera.
// - Editar/Eliminar: delegación global, detecta por texto/clase/title/aria y también Material Icons.
// - Rutas robustas (GET/DELETE) + fallback raspando la fila para editar.

(function () {
  // ---------- Helpers ----------
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const first = (list, root=document) => list.map(s=>$(s,root)).find(Boolean) || null;
  const getToken = () => {
    try { return localStorage.getItem("anf_token")||localStorage.getItem("token")||localStorage.getItem("access_token")||""; }
    catch { return ""; }
  };
  const toast = (m) => { if (typeof window.toast === "function") { try { window.toast(m, "info", 1100); } catch {} } };

  // ---------- Inyecta CSS para matar íconos/emoji de cámara ----------
  (function injectCss(){
    if ($('#anf-patch-style')) return;
    const css = `
      /* Apaga pseudo-elementos que meten emoji/ícono de cámara */
      [class*="scan"]::before, [class*="camera"]::before, [class*="ticket"]::before { content: none !important; }
      /* Quita backgrounds de cámara */
      button[class*="scan"], button[class*="camera"], button[id*="scan"], button[id*="camera"] { background-image: none !important; }
    `;
    const st = document.createElement('style');
    st.id = 'anf-patch-style';
    st.textContent = css;
    document.head.appendChild(st);
  })();

  // ---------- Selectores tolerantes ----------
  const SEL = {
    // Descargas (form)
    d_idCarga : ["#alta-descarga-idcarga",'input[name="id_carga"]'],
    d_m3g1    : ['#alta-descarga-m3g1','input[name="m3_g1"]','#m3_g1'],
    d_m3g2    : ['#alta-descarga-m3g2','input[name="m3_g2"]','#m3_g2'],
    d_ticket1 : ['#alta-descarga-ticket1','input[name="ticket_g1"]','#ticketG1','input[id*="ticket"][id*="g1"], input[name*="ticket"][name*="g1"]'],
    d_ticket2 : ['#alta-descarga-ticket2','input[name="ticket_g2"]','#ticketG2','input[id*="ticket"][id*="g2"], input[name*="ticket"][name*="g2"]'],
    d_total   : ['#totalDescarga','input[name="total"]','.total-descarga'],
    d_dif     : ['#difDescarga','input[name="dif"]','.dif-descarga'],
    d_destino : ['#desc-destino','input[name="destino"]','.desc-destino'],
    d_m3mina  : ['#m3_mina','input[name="m3_mina"]','.m3-mina'],
    d_folio   : ['#desc-folio','input[name="folio"]'],
    d_fecha   : ['#alta-descarga-fecha','input[name="fecha_descarga"]'],
    d_hora    : ['#horaDescarga','input[name="hora_descarga"]','input[name="hora"]'],
    d_operador: ['#desc-operador','input[name="operador"]','.desc-operador'],

    // Tabla descargas
    d_table   : ['#gridDescargas','#tabla-descargas','.tabla-descargas','table[data-kind="descargas"]']
  };

  // ---------- Autorrelleno por id_carga (si lo usas en tu flujo) ----------
  async function fetchCarga(id){
    const headers={"Accept":"application/json"}; const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
    const r = await fetch(`/api/cargas/${encodeURIComponent(id)}`, {headers});
    if(!r.ok) throw new Error(`HTTP ${r.status}`); return r.json();
  }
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

  // ---------- “Escanear” (quita emoji + pistola) ----------
  function nearButton(input){
    if(!input) return null;
    // 1) en el mismo contenedor
    let cont = input.closest('.input-with-btn, .field, .row, .form-group, td, th, div, label') || input.parentElement;
    while(cont){
      const btn = $$('button', cont).find(b=>b.offsetParent!==null) || $('button', cont);
      if(btn) return btn;
      cont = cont.parentElement;
      if(!cont || cont===document.body) break;
    }
    // 2) hermano siguiente
    let n=input.nextElementSibling; while(n){ if(n.tagName==="BUTTON") return n; n=n.nextElementSibling; }
    return null;
  }
  function normalizeLabel(s){ return (s||"").replace(/\s+/g,' ').trim().toLowerCase(); }
  function findTicketByLabel(text){
    const labs = $$('label, .label, .form-label, th, td, div, span')
      .filter(n => normalizeLabel(n.textContent).includes(normalizeLabel(text)));
    for (const lab of labs){
      const scope = lab.closest('tr, .row, .field, .form-group, div') || lab.parentElement;
      if (!scope) continue;
      const inp = $('input[type="text"], input:not([type]), input[type="search"], input[type="tel"], input[type="number"]', scope);
      if (inp) return inp;
    }
    return null;
  }
  function applyScanButton(input){
    if(!input) return;
    const btn = nearButton(input)
             || $$('button').find(b => /scan|camera|ticket/i.test(b.id+b.className));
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
    const t1 = first(SEL.d_ticket1) || findTicketByLabel('ticket g1');
    const t2 = first(SEL.d_ticket2) || findTicketByLabel('ticket g2');
    applyScanButton(t1); applyScanButton(t2);
    attachHID(t1); attachHID(t2);
    // hotkeys
    if(!window._anfHK){
      document.addEventListener('keydown', e=>{
        if(e.key==='F9' && t1){ e.preventDefault(); t1.focus(); t1.select?.(); }
        if(e.key==='F10'&& t2){ e.preventDefault(); t2.focus(); t2.select?.(); }
      });
      window._anfHK = true;
    }
  }

  // ---------- Editar / Eliminar en tabla ----------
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
  async function apiFetch(url, opts={}){
    const headers = Object.assign({"Accept":"application/json"}, opts.headers||{});
    const t=getToken(); if(t) headers["Authorization"]=`Bearer ${t}`;
    const r = await fetch(url, Object.assign({}, opts, {headers}));
    return r;
  }
  async function apiGetDescarga(id){
    const tries = [
      `/api/descargas/${encodeURIComponent(id)}`,
      `/api/descargas?id=${encodeURIComponent(id)}`,
      `/api/descargas/by-id/${encodeURIComponent(id)}`
    ];
    let lastErr;
    for(const url of tries){
      try{
        const r = await apiFetch(url);
        if(r.ok) return await r.json();
        lastErr = new Error(`${r.status} ${r.statusText} on ${url}`);
      }catch(e){ lastErr = e; }
    }
    throw lastErr || new Error("GET por id falló");
  }
  async function apiDeleteDescarga(id){
    // intenta path param
    let r = await apiFetch(`/api/descargas/${encodeURIComponent(id)}`, { method:"DELETE" });
    if (r.ok) return;
    // intenta ?id=
    r = await apiFetch(`/api/descargas?id=${encodeURIComponent(id)}`, { method:"DELETE" });
    if (r.ok) return;
    throw new Error(`DELETE falló (${r.status} ${r.statusText})`);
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
    // Respeta handlers nativos
    if (typeof window.editarDescarga === "function") { window.editarDescarga(id); return; }
    if (typeof window.onEditarDescarga === "function") { window.onEditarDescarga(id); return; }

    let d=null;
    try { d = await apiGetDescarga(id); }
    catch(e){ console.warn("[ANFEXT] GET fallback", e?.message||e); d = scrapeRowData(node); }

    const set = (sels, val) => setVal(sels, val);
    if (d){
      set(SEL.d_idCarga,  d.id_carga ?? d.idCarga ?? "");
      set(SEL.d_m3g1,     d.m3_g1 ?? d.g1 ?? "");
      set(SEL.d_m3g2,     d.m3_g2 ?? d.g2 ?? "");
      set(SEL.d_ticket1,  d.ticket_g1 ?? d.ticket1 ?? "");
      set(SEL.d_ticket2,  d.ticket_g2 ?? d.ticket2 ?? "");
      set(SEL.d_destino,  d.destino ?? "");
      // intenta autorrelleno extra
      const idCE = first(SEL.d_idCarga); if(idCE) idCE.dispatchEvent(new Event("change"));
      // abre modal si existe
      const dlg = $('#modal-descarga, #modal') || $('#modal');
      if (dlg && dlg.showModal) dlg.showModal();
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
    if (!table || table._anfBind54) return;
    // Delegación global (captura clicks en cualquier hijo)
    table.addEventListener('click', async (ev)=>{
      let el = ev.target;
      // sube hasta 3 niveles por si el click fue en <i> o <span> dentro del botón
      for (let i=0; i<3 && el; i++){
        if (el.matches?.('button,a,[role="button"],.action,.btn,.icon-btn')) break;
        el = el.parentElement;
      }
      if (!el) return;

      // No estorbar handlers inline
      if (el.hasAttribute?.('onclick') || el._anfHandled) return;

      const id = el.dataset?.id || getIdFromRow(el);
      if (!/^\d+$/.test(id)) return;

      // ¿Qué acción es?
      const del = isDeleteNode(el);
      const edt = isEditNode(el) && !del;
      if (!del && !edt){
        // heurística por posición dentro de la celda
        const sib = [...el.parentElement.querySelectorAll('button,a,[role="button"],.btn,.action')].filter(b=>b.offsetParent!==null);
        const idx = sib.indexOf(el);
        if (idx===0) { await onEdit(el, id); el._anfHandled = true; return; }
        if (idx===1) { await onDelete(el, id); el._anfHandled = true; return; }
        return;
      }

      el._anfHandled = true;
      if (del) { await onDelete(el, id); return; }
      if (edt) { await onEdit(el, id); return; }
    }, true);

    table._anfBind54 = true;
  }

  // ---------- Observers (cuando aparecen modal/tabla dinámicamente) ----------
  function watchDom(){
    const obs = new MutationObserver((muts)=>{
      let needScan=false, needAct=false, needTot=false;
      for (const m of muts){
        m.addedNodes && m.addedNodes.forEach(n=>{
          if (!(n instanceof HTMLElement)) return;
          if (n.querySelector?.('input[id*="ticket"], input[name*="ticket"]')) needScan=true;
          if (n.querySelector?.('table')) needAct=true;
          if (n.querySelector?.('input[name="m3_g1"], #alta-descarga-m3g1, #m3_g1')) needTot=true;
        });
      }
      if (needScan) setupScanner();
      if (needAct)  setupActions();
      if (needTot)  recomputeTotales();
    });
    obs.observe(document.body, { childList:true, subtree:true });
  }

  // ---------- Init ----------
  function init(){
    setupScanner();
    setupActions();
    // totales en vivo
    const m3g1 = first(SEL.d_m3g1), m3g2 = first(SEL.d_m3g2);
    m3g1 && m3g1.addEventListener('input', recomputeTotales);
    m3g2 && m3g2.addEventListener('input', recomputeTotales);
    watchDom();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
