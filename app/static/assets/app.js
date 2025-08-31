
const API = '/api';

// ---- login ----
const loginForm = document.getElementById('loginForm');
if (loginForm){
  loginForm.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const r = await fetch(API+'/auth/login',{
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({username, password})
    });
    const msg = document.getElementById('msg');
    if(!r.ok){ msg.textContent = 'Usuario o contraseña incorrectos'; return; }
    const data = await r.json();
    localStorage.setItem('token', data.access_token);
    location.href = '/dashboard.html';
  });
}

// ---- dashboard ----
if (location.pathname.endsWith('/dashboard.html')){
  const token = localStorage.getItem('token');
  if(!token) location.href='/';

  const auth = { 'Authorization': 'Bearer '+token, 'Content-Type':'application/json' };

  // tabs
  document.querySelectorAll('.tabs button').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('.tabs button').forEach(b=>b.classList.remove('active'));
      document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-'+btn.dataset.tab).classList.add('active');
    });
  });
  document.getElementById('logoutBtn').onclick = ()=>{ localStorage.removeItem('token'); location.href='/'; };

  // Helpers
  const q = sel => document.querySelector(sel);
  const tbody = id => q('#'+id+' tbody');

  // ---- CARGAS ----
  async function loadCargas(){
    const params = new URLSearchParams();
    if(q('#c_df').value) params.append('date_from', q('#c_df').value);
    if(q('#c_dt').value) params.append('date_to', q('#c_dt').value);
    const r = await fetch(API+'/cargas?'+params.toString(), {headers: auth});
    const data = await r.json();
    const tb = tbody('cargas_tbl'); tb.innerHTML='';
    (data.items||[]).forEach(x=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${x.folio||''}</td><td>${x.fecha_carga||''}</td><td>${x.hora_carga||''}</td>
      <td>${x.operador||''}</td><td>${x.tel_operador||''}</td><td>${x.placas_tracto||''}</td>
      <td>${x.gondola1||''}</td><td>${x.gondola2||''}</td><td>${x.destino||''}</td><td>${x.m3_cargados||''}</td>`;
      tb.appendChild(tr);
    });
  }
  q('#c_reload').onclick = loadCargas;
  q('#c_form').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const body = {
      folio: q('#c_folio').value, fecha_carga: q('#c_fecha').value, hora_carga: q('#c_hora').value,
      id_operador: Number(q('#c_operador').value), nombre_operador: q('#c_nomop').value,
      placas_tractocamion: q('#c_pt').value, placas_gondola1: q('#c_g1').value,
      placas_gondola2: q('#c_g2').value, id_empresa: Number(q('#c_emp').value),
      destino: q('#c_dest').value, total_m3_cargados: Number(q('#c_m3').value)
    };
    const r = await fetch(API+'/cargas', {method:'POST', headers:auth, body:JSON.stringify(body)});
    if (r.ok){ loadCargas(); e.target.reset(); } else alert('Error al crear carga');
  });

  // ---- DESCARGAS ----
  async function loadDescargas(){
    const params = new URLSearchParams();
    if(q('#d_df').value) params.append('date_from', q('#d_df').value);
    if(q('#d_dt').value) params.append('date_to', q('#d_dt').value);
    const r = await fetch(API+'/descargas?'+params.toString(), {headers: auth});
    const data = await r.json();
    const tb = tbody('descargas_tbl'); tb.innerHTML='';
    (data.items||[]).forEach(x=>{
      const tr = document.createElement('tr');
      let dif = Number(x.dif||0);
      const difFmt = (dif>0?'+':'') + dif.toFixed(2);
      tr.innerHTML = `<td>${x.folio||''}</td><td>${x.fecha||''}</td><td>${x.destino||''}</td>
      <td>${x.operador||''}</td><td>${x.placa_g1||''}</td><td>${x.placa_g2||''}</td>
      <td>${Number(x.m3_mina||0).toFixed(2)}</td><td>${Number(x.m3_desc_g1||0).toFixed(2)}</td>
      <td>${Number(x.m3_desc_g2||0).toFixed(2)}</td><td>${Number(x.total_m3||0).toFixed(2)}</td>
      <td>${difFmt}</td><td>${x.ticket_g1||''}</td><td>${x.ticket_g2||''}</td>`;
      tb.appendChild(tr);
    });
  }
  q('#d_reload').onclick = loadDescargas;
  q('#d_form').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const body = {
      id_carga:Number(q('#d_idc').value), fecha_descarga:q('#d_fecha').value, hora_descarga:q('#d_hora').value,
      destino:q('#d_dest').value, m3_cargados:Number(q('#d_m3c').value), m3_descargados:Number(q('#d_m3d').value),
      m3_descargados_g1:Number(q('#d_g1').value||0), m3_descargados_g2:Number(q('#d_g2').value||0),
      id_empresa:Number(q('#d_emp').value), nombre_operador_descarga:q('#d_op').value,
      placas_gondola1_descarga:q('#d_pg1').value, placas_gondola2_descarga:q('#d_pg2').value,
      codigo_barras_ticket_descarga:q('#d_t1').value, codigo_barras_ticket_descarga_1:q('#d_t2').value
    };
    const r = await fetch(API+'/descargas', {method:'POST', headers:auth, body:JSON.stringify(body)});
    if (r.ok){ loadDescargas(); e.target.reset(); } else alert('Error al crear descarga');
  });

  // ---- OPERADORES ----
  async function loadOperadores(){
    const r = await fetch(API+'/operadores', {headers: auth});
    const data = await r.json();
    const tb = tbody('operadores_tbl'); tb.innerHTML='';
    (data.items||[]).forEach(x=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${x.numero_operador}</td><td>${x.nombre_operador}</td><td>${x.numero_telefono||''}</td>
      <td>${x.nombre_empresa||x.id_empresa}</td><td>${x.placas_tractocamion||''}</td>
      <td>${x.placas_gondola1||''}</td><td>${x.placas_gondola2||''}</td><td>${x.capacidad_carga_m3||''}</td>`;
      tb.appendChild(tr);
    });
  }
  q('#o_form').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const body = {
      numero_operador:Number(q('#o_id').value), nombre_operador:q('#o_nom').value,
      numero_telefono:q('#o_tel').value, id_empresa:Number(q('#o_emp').value),
      placas_tractocamion:q('#o_pt').value, placas_gondola1:q('#o_g1').value,
      placas_gondola2:q('#o_g2').value, capacidad_carga_m3:Number(q('#o_cap').value||0)
    };
    const r = await fetch(API+'/operadores', {method:'POST', headers:auth, body:JSON.stringify(body)});
    if (r.ok){ loadOperadores(); e.target.reset(); } else alert('Error al crear operador');
  });

  // ---- EMPRESAS ----
  async function loadEmpresas(){
    const r = await fetch(API+'/empresas', {headers: auth});
    const data = await r.json();
    const tb = tbody('empresas_tbl'); tb.innerHTML='';
    (data.items||[]).forEach(x=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${x.id_empresa}</td><td>${x.nombre_empresa}</td><td>${x.plazo_credito_dias||''}</td>
      <td>${x.numero_cuenta_bancaria||''}</td><td>${x.banco||''}</td>`;
      tb.appendChild(tr);
    });
  }
  q('#e_form').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const body = {
      nombre_empresa:q('#e_nom').value, plazo_credito_dias:Number(q('#e_plazo').value||10),
      numero_cuenta_bancaria:q('#e_cuenta').value, banco:q('#e_banco').value
    };
    const r = await fetch(API+'/empresas', {method:'POST', headers:auth, body:JSON.stringify(body)});
    if (r.ok){ loadEmpresas(); e.target.reset(); } else alert('Error al crear empresa');
  });

  // initial loads
  loadCargas(); loadDescargas(); loadEmpresas(); loadOperadores();
}
