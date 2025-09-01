// === Config ===
const API = '/api';

// === Helpers ===
const $ = (q, ctx=document) => ctx.querySelector(q);
const $$ = (q, ctx=document) => Array.from(ctx.querySelectorAll(q));

function fmtHora(raw){
  if(!raw) return '00:00';
  if(typeof raw === 'string' && raw.includes(':')){
    const [h,m] = raw.split(':'); 
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
  }
  const n = Number(raw);
  if(Number.isNaN(n)) return String(raw);
  // Heurística: si viene en segundos (>= 3600) -> HH:MM
  if(n >= 3600){
    const h = Math.floor(n/3600), m = Math.floor((n%3600)/60);
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
  }
  // Si viene como minutos (>= 60) -> HH:MM
  if(n >= 60){
    const h = Math.floor(n/60), m = n%60;
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
  }
  // fallback
  return `${String(n).padStart(2,'0')}:00`;
}

async function api(path, opts={}){
  const r = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  if(!r.ok){
    const t = await r.text();
    throw new Error(`HTTP ${r.status}: ${t}`);
  }
  return await r.json();
}

// === Tabs ===
$$('.tabs button').forEach(b=>{
  b.addEventListener('click', ()=>{
    $$('.tabs button').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    const key = b.dataset.tab;
    $$('.tab').forEach(s=>s.classList.remove('active'));
    $(`#tab-${key}`).classList.add('active');
  });
});

// === Cargas ===
async function loadCargas(){
  const from = $('#cargas-desde').value || '';
  const to   = $('#cargas-hasta').value || '';
  const q = new URLSearchParams();
  if(from) q.set('date_from', from);
  if(to) q.set('date_to', to);
  const data = await api(`/cargas?${q.toString()}`);
  const tbody = $('#tbl-cargas tbody'); tbody.innerHTML='';
  for(const r of data.items){
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.id}</td>
      <td class="badge">${r.folio || ''}</td>
      <td>${r.fecha || ''}</td>
      <td>${fmtHora(r.hora)}</td>
      <td>${r.operador || ''}</td>
      <td>${Number(r.m3_cargados ?? r.m3).toFixed(2)}</td>
      <td>
        <button class="btn-icon" data-edit="${r.id}">✏️</button>
        <button class="btn-icon" data-del="${r.id}">🗑️</button>
      </td>`;
    tbody.appendChild(tr);
  }
  // actions
  tbody.onclick = async (ev)=>{
    const edit = ev.target.closest('[data-edit]');
    const del  = ev.target.closest('[data-del]');
    if(edit){
      const id = edit.dataset.edit;
      const {item} = await api(`/cargas/${id}`);
      fillCargaModal(item);
      $('#dlg-carga').showModal();
    }else if(del){
      const id = del.dataset.del;
      if(confirm('¿Eliminar carga?')){
        await api(`/cargas/${id}`, {method:'DELETE'});
        await loadCargas();
      }
    }
  };
}

function fillCargaModal(item){
  $('#dlg-carga-title').textContent = `Editar carga #${item.id}`;
  $('#carga-id').value = item.id;
  $('#carga-folio').value = item.folio || '';
  $('#carga-fecha').value = item.fecha || '';
  $('#carga-hora').value = (item.hora && item.hora.length<=5)? item.hora : '';
  $('#carga-id-operador').value = item.id_operador || '';
  $('#carga-operador').value = item.operador || '';
  $('#carga-tel').value = item.tel_operador || '';
  $('#carga-placas-tracto').value = item.placas_tracto || '';
  $('#carga-g1').value = item.gondola1 || '';
  $('#carga-g2').value = item.gondola2 || '';
  $('#carga-destino').value = item.destino || '';
  $('#carga-m3').value = item.m3_cargados || item.m3 || '';
}

// Autorrelleno por operador
$('#carga-id-operador').addEventListener('change', async e=>{
  const idop = e.target.value.trim();
  if(!idop) return;
  try{
    const {item} = await api(`/catalogos/operador/${idop}`);
    $('#carga-operador').value = item.nombre || '';
    $('#carga-tel').value = item.telefono || '';
    $('#carga-placas-tracto').value = item.placas_tracto || '';
    $('#carga-g1').value = item.gondola1 || '';
    $('#carga-g2').value = item.gondola2 || '';
  }catch(_){ /* ignore */ }
});

$('#btn-crear-carga').onclick = ()=>{
  $('#dlg-carga-title').textContent = 'Nueva carga';
  $('#carga-id').value='';
  $$('[id^="carga-"]').forEach(i=>{ if(i.tagName==='INPUT') i.value=''; });
  $('#dlg-carga').showModal();
};

$('#btn-guardar-carga').onclick = async ()=>{
  const body = {
    id: $('#carga-id').value || null,
    folio: $('#carga-folio').value,
    fecha: $('#carga-fecha').value,
    hora:  $('#carga-hora').value,
    id_operador: $('#carga-id-operador').value || null,
    destino: $('#carga-destino').value || null,
    placas_tracto: $('#carga-placas-tracto').value || null,
    gondola1: $('#carga-g1').value || null,
    gondola2: $('#carga-g2').value || null,
    m3: parseFloat($('#carga-m3').value || '0')
  };
  await api('/cargas', {method: body.id? 'PUT':'POST', body});
  $('#dlg-carga').close();
  await loadCargas();
};

// === Descargas ===
async function loadDescargas(){
  const from = $('#desc-desde').value || '';
  const to   = $('#desc-hasta').value || '';
  const q = new URLSearchParams();
  if(from) q.set('date_from', from);
  if(to) q.set('date_to', to);
  const data = await api(`/descargas?${q.toString()}`);
  const tbody = $('#tbl-descargas tbody'); tbody.innerHTML='';
  for(const r of data.items){
    const diff = (Number(r.m3_desc_g1||0)+Number(r.m3_desc_g2||0)) - Number(r.m3_mina||0);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.id}</td>
      <td class="badge">${r.folio||''}</td>
      <td>${r.fecha||''}</td>
      <td>${r.operador||''}</td>
      <td>${r.m3_desc_g1??''}</td>
      <td>${r.m3_desc_g2??''}</td>
      <td>${r.m3_mina??''}</td>
      <td>${(Number(r.m3_desc_g1||0)+Number(r.m3_desc_g2||0)).toFixed(2)}</td>
      <td style="color:${diff>=0?'#22c55e':'#f43f5e'}">${diff.toFixed(2)}</td>
      <td>${r.ticket_g1||''}</td>
      <td>${r.ticket_g2||''}</td>
      <td>
        <button class="btn-icon" data-edit-d="${r.id}">✏️</button>
        <button class="btn-icon" data-del-d="${r.id}">🗑️</button>
      </td>`;
    tbody.appendChild(tr);
  }
  tbody.onclick = async (ev)=>{
    const e = ev.target.closest('[data-edit-d]');
    const d = ev.target.closest('[data-del-d]');
    if(e){
      const id = e.dataset.editD;
      const {item} = await api(`/descargas/${id}`);
      fillDescModal(item);
      $('#dlg-descarga').showModal();
    }else if(d){
      const id = d.dataset.delD;
      if(confirm('¿Eliminar descarga?')){
        await api(`/descargas/${id}`, {method:'DELETE'});
        await loadDescargas();
      }
    }
  };
}

function fillDescModal(item){
  $('#dlg-descarga-title').textContent = `Editar descarga #${item.id}`;
  $('#desc-id').value = item.id;
  $('#desc-id-carga').value = item.id_carga || '';
  $('#desc-folio').value = item.folio || '';
  $('#desc-fecha').value = item.fecha || '';
  $('#desc-hora').value = (item.hora && item.hora.length<=5)? item.hora : '';
  $('#desc-operador').value = item.operador || '';
  $('#desc-g1').value = item.placa_g1 || item.g1 || '';
  $('#desc-g2').value = item.placa_g2 || item.g2 || '';
  $('#desc-m3-mina').value = item.m3_mina || '';
  $('#desc-m3-g1').value = item.m3_desc_g1 || '';
  $('#desc-m3-g2').value = item.m3_desc_g2 || '';
  $('#desc-ticket-g1').value = item.ticket_g1 || '';
  $('#desc-ticket-g2').value = item.ticket_g2 || '';
}

// Al teclear ID de carga -> autopoblar datos de la carga
$('#desc-id-carga').addEventListener('change', async e=>{
  const id = e.target.value.trim();
  if(!id) return;
  try{
    const {item} = await api(`/cargas/${id}`);
    $('#desc-folio').value = item.folio || '';
    $('#desc-operador').value = item.operador || '';
    $('#desc-g1').value = item.gondola1 || '';
    $('#desc-g2').value = item.gondola2 || '';
    $('#desc-m3-mina').value = item.m3_cargados || item.m3 || '';
  }catch(_){}
});

$('#btn-crear-descarga').onclick = ()=>{
  $('#dlg-descarga-title').textContent = 'Nueva descarga';
  $('#desc-id').value='';
  $$('[id^="desc-"]').forEach(i=>{ if(i.tagName==='INPUT') i.value=''; });
  $('#dlg-descarga').showModal();
};

$('#btn-guardar-desc').onclick = async ()=>{
  const body = {
    id: $('#desc-id').value || null,
    id_carga: $('#desc-id-carga').value,
    fecha: $('#desc-fecha').value,
    hora: $('#desc-hora').value,
    placa_g1: $('#desc-g1').value || null,
    placa_g2: $('#desc-g2').value || null,
    m3_mina: parseFloat($('#desc-m3-mina').value || '0'),
    m3_desc_g1: parseFloat($('#desc-m3-g1').value || '0'),
    m3_desc_g2: parseFloat($('#desc-m3-g2').value || '0'),
    ticket_g1: $('#desc-ticket-g1').value || null,
    ticket_g2: $('#desc-ticket-g2').value || null,
  };
  await api('/descargas', {method: body.id? 'PUT':'POST', body});
  $('#dlg-descarga').close();
  await loadDescargas();
};

// === Barcode Scan (G1/G2) ===
async function scanTo(input){
  if ('BarcodeDetector' in window){
    try{
      const detector = new BarcodeDetector({formats:['code_128','code_39','qr_code','ean_13','ean_8','upc_a','upc_e']});
      const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      const video = document.createElement('video');
      video.srcObject = stream; video.autoplay = true;
      document.body.appendChild(video); video.style.position='fixed'; video.style.bottom='-9999px';
      await new Promise(r=>video.onloadedmetadata=r);
      let found=null, tries=0;
      while(!found && tries<200){
        const bmp = await createImageBitmap(video);
        const codes = await detector.detect(bmp);
        if(codes && codes[0]) found = codes[0].rawValue;
        tries++;
        await new Promise(r=>setTimeout(r,80));
      }
      stream.getTracks().forEach(t=>t.stop());
      video.remove();
      if(found){ input.value = found; }
    }catch(e){
      alert('No se pudo acceder a la cámara o BarcodeDetector no disponible.');
    }
  }else{
    alert('Este navegador no soporta escaneo nativo. Usa una pistola láser o ingresa manualmente.');
  }
}
$('#btn-scan-g1').onclick = ()=> scanTo($('#desc-ticket-g1'));
$('#btn-scan-g2').onclick = ()=> scanTo($('#desc-ticket-g2'));

// === Reportes ===
$('#rep-cargas').onclick = ()=>{
  const d = $('#rep-desde').value, h = $('#rep-hasta').value;
  const q = new URLSearchParams(); if(d) q.set('from', d); if(h) q.set('to', h);
  window.open(`${API}/reportes/cargas.pdf?${q.toString()}`, '_blank');
};
$('#rep-descargas').onclick = ()=>{
  const d = $('#rep-desde').value, h = $('#rep-hasta').value;
  const q = new URLSearchParams(); if(d) q.set('from', d); if(h) q.set('to', h);
  window.open(`${API}/reportes/descargas.pdf?${q.toString()}`, '_blank');
};

// init
$('#cargas-filtrar').onclick = loadCargas;
$('#desc-filtrar').onclick = loadDescargas;
loadCargas();
loadDescargas();
