/* ===============================
   ANFERMEX • app.js  (full build)
   =============================== */

/* ---------- API base + hardener ---------- */
(function () {
  const ABS = new URL((window.API_BASE || "/api").replace(/\/+$/, ""), location.href);
  function fix(u) {
    try {
      const url = new URL(u, location.href);
      // Si piden /api relativo al host actual → reescribir al host/BASE declarada
      if (url.origin === location.origin && url.pathname.startsWith("/api")) {
        const tail = url.pathname.replace(/^\/api/, "");
        return new URL(ABS.pathname + tail + url.search + url.hash, ABS.origin).toString();
      }
      // No mezclar http en página https cuando es el mismo host
      if (location.protocol === "https:" && url.protocol === "http:" && url.host === ABS.host) {
        url.protocol = "https:";
        return url.toString();
      }
      return url.toString();
    } catch {
      return u;
    }
  }
  const _f = window.fetch;
  window.fetch = (input, init) => _f(typeof input === "string" ? fix(input) : fix(input.url || String(input)), init);
  const _open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u, ...r) { return _open.call(this, m, fix(u), ...r); };
  window.API = ABS.toString(); // útil en consola
  console.log("[API Harden] activo. API_BASE =", ABS.toString());
})();

/* ---------- Helpers generales ---------- */
const $ = (s, r = document) => r.querySelector(s);
const on = (el, ev, fn) => el && el.addEventListener(ev, fn);

const pick = (obj, ...keys) => {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && String(v).trim?.() !== "") return v;
  }
  return "";
};
const pickCI = (obj, ...keys) => {
  if (!obj) return "";
  const map = Object.fromEntries(Object.keys(obj).map(k => [k.toLowerCase(), k]));
  for (const k of keys) {
    if (k in obj && obj[k] != null && String(obj[k]).trim() !== "") return obj[k];
    const real = map[k.toLowerCase()];
    if (real && obj[real] != null && String(obj[real]).trim() !== "") return obj[real];
  }
  return "";
};
const fuzzyPick = (obj, ...needles) => {
  if (!obj) return "";
  const entries = Object.entries(obj);
  for (const n of needles) {
    const nlc = String(n).toLowerCase();
    const hit = entries.find(([k, v]) =>
      k && String(k).toLowerCase().includes(nlc) &&
      v !== undefined && v !== null && String(v).trim() !== ""
    );
    if (hit) return hit[1];
  }
  return "";
};

// Hora UI ⇄ DB
const toDbTime = (val) => {
  if (!val) return null;              // permite null si el backend lo tolera
  if (/^\d{2}:\d{2}$/.test(val)) return `${val}:00`;  // HH:MM -> HH:MM:SS
  if (/^\d{2}:\d{2}:\d{2}$/.test(val)) return val;    // ya es HH:MM:SS
  // si viene como número (segundos 0..86400 ó HHMMSS)
  const n = Number(val);
  if (Number.isFinite(n)) {
    if (n >= 0 && n <= 86400) { // segundos
      const hh = Math.floor(n / 3600);
      const mm = Math.floor((n % 3600) / 60);
      const ss = Math.floor(n % 60);
      return `${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}:${String(ss).padStart(2,"0")}`;
    }
    let s = String(n);
    if (s.length <= 6) { s = s.padStart(6, "0"); return `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`; }
  }
  // por si llega "25500"
  const only = String(val).replace(/\D/g, "");
  if (only.length === 6) return `${only.slice(0,2)}:${only.slice(2,4)}:${only.slice(4,6)}`;
  if (only.length === 4) return `${only.slice(0,2)}:${only.slice(2,4)}:00`;
  return val; // último recurso
};
const toUiTime = (val) => {
  // devuelve HH:MM para <input type="time">
  if (!val) return "";
  const full = toDbTime(val);
  return full ? String(full).slice(0,5) : "";
};
const fmtDateYMD = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

/* ---------- Fetch JSON con errores bonitos ---------- */
async function fetchJSON(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) }
  });
  const ct = res.headers.get("content-type") || "";
  let body;
  try { body = ct.includes("json") ? await res.json() : await res.text(); }
  catch { body = await res.text().catch(()=> ""); }
  if (!res.ok) {
    const msg = (body && (body.detail || body.message)) || (typeof body === "string" ? body : JSON.stringify(body));
    throw new Error(`${res.status} @ ${url} ${msg || ""}`.trim());
  }
  return body;
}

/* ---------- UI: Tabs / Panels ---------- */
function openTab(name) {
  document.querySelectorAll("[data-panel]").forEach(p => p.classList.toggle("hide", p.dataset.panel !== name));
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.id === "tab-" + name));
}

/* ---------- Cache Empresas ---------- */
const CACHE = { empresas: new Map(), empresasLoaded: false };
async function refreshEmpresas() {
  try {
    const { items = [] } = await fetchJSON("/api/empresas");
    CACHE.empresas.clear();
    items.forEach(e => {
      const id = String(pickCI(e, "id", "id_empresa", "empresa_id") || fuzzyPick(e, "id_empresa", "empresa_id", "id"));
      const nombre = pickCI(e, "nombre", "empresa", "razon_social") || fuzzyPick(e, "razon", "empresa", "nombre");
      if (id) CACHE.empresas.set(id, nombre || "");
    });
    CACHE.empresasLoaded = true;
  } catch (e) {
    console.warn("Empresas no disponibles:", e.message);
  }
}
const empresaName = (id) => (id == null ? "" : CACHE.empresas.get(String(id)) || "");

/* ---------- Modal ---------- */
function openModal(title, inner, onok) {
  const dlg = $("#modal"), body = $("#modalBody"), ttl = $("#modalTitle"), ok = $("#modalOk");
  ttl.textContent = title; body.innerHTML = inner;
  const handler = async (ev) => {
    ev.preventDefault();
    try { await onok?.(); dlg.close("ok"); }
    catch (e) { alert(e.message || e); }
  };
  ok.onclick = handler;
  dlg.showModal();
}

/* ---------- LOADERS (tablas) ---------- */
async function loadCargas() {
  const tb = $("#gridCargas tbody"); if (!tb) return;
  tb.innerHTML = `<tr><td colspan="11">Cargando…</td></tr>`;
  const qs = new URLSearchParams();
  const df = $("#filtroFechaDesdeC")?.value || ""; if (df) qs.set("date_from", df);
  const dt = $("#filtroFechaHastaC")?.value || ""; if (dt) qs.set("date_to", dt);
  const { items = [] } = await fetchJSON(`/api/cargas?${qs.toString()}`);
  tb.innerHTML = items.map(r => {
    return `<tr>
      <td>${pickCI(r,"id","id_carga")}</td>
      <td>${pickCI(r,"folio") || ""}</td>
      <td>${fmtDateYMD(pickCI(r,"fecha","fecha_carga"))}</td>
      <td>${toUiTime(pickCI(r,"hora","hora_carga")) || "<span class='muted'>—</span>"}</td>
      <td>${pickCI(r,"operador","nombre_operador") || ""}</td>
      <td>${pickCI(r,"placas_tracto","placas_tractocamion") || ""}</td>
      <td>${pickCI(r,"gondola1","placas_gondola1") || ""}</td>
      <td>${pickCI(r,"gondola2","placas_gondola2") || ""}</td>
      <td>${pickCI(r,"m3_cargados","total_m3_cargados") || ""}</td>
      <td>${pickCI(r,"destino") || ""}</td>
      <td><button class="btn-sm danger" onclick="delCarga(${JSON.stringify(pickCI(r,"id","id_carga"))})">Eliminar</button></td>
    </tr>`;
  }).join("");
}
async function loadDescargas() {
  const tb = $("#gridDescargas tbody"); if (!tb) return;
  tb.innerHTML = `<tr><td colspan="12">Cargando…</td></tr>`;
  const qs = new URLSearchParams();
  const df = $("#filtroFechaDesdeD")?.value || ""; if (df) qs.set("date_from", df);
  const dt = $("#filtroFechaHastaD")?.value || ""; if (dt) qs.set("date_to", dt);
  const { items = [] } = await fetchJSON(`/api/descargas?${qs.toString()}`);
  tb.innerHTML = items.map(r => {
    const mM = Number(pickCI(r,"m3_mina","m3_cargados") || 0);
    const g1 = Number(pickCI(r,"m3_desc_g1","m3_g1") || 0);
    const g2 = Number(pickCI(r,"m3_desc_g2","m3_g2") || 0);
    const total = +(g1 + g2).toFixed(2);
    const dif   = +(total - mM).toFixed(2);
    const cls = dif < 0 ? "neg" : dif > 0 ? "pos" : "neu";
    return `<tr>
      <td>${pickCI(r,"id","id_descarga")}</td>
      <td>${pickCI(r,"folio") || ""}</td>
      <td>${fmtDateYMD(pickCI(r,"fecha"))}</td>
      <td>${(pickCI(r,"operador","nombre_operador") || "").split("|")[0].trim()}</td>
      <td class="num">${mM || 0}</td>
      <td class="num">${g1 || 0}</td>
      <td class="num">${g2 || 0}</td>
      <td class="num">${total.toFixed(2)}</td>
      <td class="num"><span class="badge ${cls}">${dif.toFixed(2)}</span></td>
      <td class="mono ellipsis" title="${pickCI(r,"ticket_g1") || ""}">${pickCI(r,"ticket_g1") || "—"}</td>
      <td class="mono ellipsis" title="${pickCI(r,"ticket_g2") || ""}">${pickCI(r,"ticket_g2") || "—"}</td>
      <td>
        <button class="btn-sm" onclick="openDescargaForm(${JSON.stringify(pickCI(r,"id","id_descarga"))})">Editar</button>
        <button class="btn-sm danger" onclick="delDescarga(${JSON.stringify(pickCI(r,"id","id_descarga"))})">Eliminar</button>
      </td>
    </tr>`;
  }).join("");
}
async function loadOperadores() {
  const tb = $("#gridOperadores tbody"); if (!tb) return;
  tb.innerHTML = `<tr><td colspan="8">Cargando…</td></tr>`;
  const { items = [] } = await fetchJSON(`/api/operadores`);
  tb.innerHTML = items.map(o => {
    const id = pickCI(o,"id","id_operador","numero_operador");
    const emp = pickCI(o,"empresa","nombre_empresa") || empresaName(pickCI(o,"id_empresa","empresa_id"));
    return `<tr>
      <td>${id}</td>
      <td>${pickCI(o,"nombre","nombre_operador") || ""}</td>
      <td>${pickCI(o,"telefono","numero_telefono") || ""}</td>
      <td>${emp || ""}</td>
      <td>${pickCI(o,"placas_tractocamion","placas_tracto") || ""}</td>
      <td>${pickCI(o,"placas_gondola1","gondola1") || ""}</td>
      <td>${pickCI(o,"placas_gondola2","gondola2") || ""}</td>
      <td>
        <button class="btn-sm" onclick="openOperadorForm(${JSON.stringify(id)})">Editar</button>
        <button class="btn-sm danger" onclick="delOperador(${JSON.stringify(id)})">Eliminar</button>
      </td>
    </tr>`;
  }).join("");
}
async function loadEmpresas() {
  const tb = $("#gridEmpresas tbody"); if (!tb) return;
  tb.innerHTML = `<tr><td colspan="6">Cargando…</td></tr>`;
  const { items = [] } = await fetchJSON(`/api/empresas`);
  // refresca cache
  CACHE.empresas.clear();
  items.forEach(e=>{
    const id = String(pickCI(e,"id","id_empresa","empresa_id") || fuzzyPick(e,"id_empresa","empresa_id","id"));
    const nombre = pickCI(e,"nombre","empresa","razon_social") || fuzzyPick(e,"razon","empresa","nombre");
    if (id) CACHE.empresas.set(id, nombre || "");
  });
  CACHE.empresasLoaded = true;

  tb.innerHTML = items.map(e => {
    const id = pickCI(e,"id","id_empresa","empresa_id") || fuzzyPick(e,"id_empresa","empresa_id","id");
    const nombre = pickCI(e,"nombre","empresa","razon_social") || fuzzyPick(e,"razon","empresa","nombre");
    const plazo  = pickCI(e,"plazo","plazo_dias","dias_plazo","dias","dias_credito","diaspago","plazo_pago") || fuzzyPick(e,"plazo","dias","credito");
    const cuenta = pickCI(e,"cuenta","no_cuenta","numero_cuenta","cta","cuenta_bancaria","num_cuenta") || fuzzyPick(e,"cuenta","bancaria");
    const banco  = pickCI(e,"banco","nombre_banco","bank","institucion","banco_nombre") || fuzzyPick(e,"banco","bank","institucion");
    return `<tr>
      <td>${id}</td>
      <td>${nombre || ""}</td>
      <td>${plazo || ""}</td>
      <td>${cuenta || ""}</td>
      <td>${banco || ""}</td>
      <td>
        <button class="btn-sm" onclick="openEmpresaForm(${JSON.stringify(id)})">Editar</button>
        <button class="btn-sm danger" onclick="delEmpresa(${JSON.stringify(id)})">Eliminar</button>
      </td>
    </tr>`;
  }).join("");
}

/* ---------- Forms: CARGA ---------- */
function openCargaForm() {
  const html = `
    <div class="form-grid">
      <label>Folio <input id="c_folio" placeholder="0001"></label>
      <label>Fecha <input id="c_fecha" type="date" value="${new Date().toISOString().slice(0,10)}"></label>
      <label>Hora <input id="c_hora" type="time"></label>
      <label>ID Operador <input id="c_idop" type="number" placeholder="(opcional)"></label>
      <label>Operador <input id="c_operador" placeholder="Nombre operador"></label>
      <label>Tracto <input id="c_tracto"></label>
      <label>Góndola 1 <input id="c_g1"></label>
      <label>Góndola 2 <input id="c_g2"></label>
      <label>M³ cargados <input id="c_m3" type="number" step="0.01"></label>
      <label>Destino <input id="c_destino"></label>
    </div>`;
  openModal("Crear carga", html, async () => {
    const payload = {
      folio: $("#c_folio").value.trim() || null,
      fecha: $("#c_fecha").value || null,
      hora:  toDbTime($("#c_hora").value) || null,
      id_operador: $("#c_idop").value ? Number($("#c_idop").value) : null,
      operador: $("#c_operador").value.trim() || null,
      placas_tractocamion: $("#c_tracto").value.trim() || null,
      placas_gondola1: $("#c_g1").value.trim() || null,
      placas_gondola2: $("#c_g2").value.trim() || null,
      m3_cargados: $("#c_m3").value ? Number($("#c_m3").value) : 0,
      destino: $("#c_destino").value.trim() || null
    };
    await fetchJSON(`/api/cargas`, { method: "POST", body: JSON.stringify(payload) });
    await loadCargas();
  });

  // Autorrelleno por ID Operador (si existe endpoint)
  on($("#c_idop"), "change", async () => {
    const id = $("#c_idop").value.trim();
    if (!id) return;
    try {
      const op = await fetchJSON(`/api/operadores/${encodeURIComponent(id)}`);
      $("#c_operador").value = op?.nombre_operador || op?.nombre || $("#c_operador").value;
      $("#c_tracto").value = op?.placas_tractocamion || $("#c_tracto").value;
      $("#c_g1").value = op?.placas_gondola1 || $("#c_g1").value;
      $("#c_g2").value = op?.placas_gondola2 || $("#c_g2").value;
    } catch {}
  });
}
async function delCarga(id) {
  if (!confirm("¿Eliminar carga?")) return;
  await fetchJSON(`/api/cargas/${id}`, { method: "DELETE" });
  await loadCargas();
}

/* ---------- Forms: DESCARGA ---------- */
async function openDescargaForm(id = null) {
  let r = { fecha: new Date().toISOString().slice(0,10) };
  if (id) r = await fetchJSON(`/api/descargas/${id}`);

  const html = `
  <div class="form-grid">
    <label>ID Carga <input id="d_idc" value="${r.id_carga || ""}"></label>
    <label>Folio <input id="d_folio" value="${r.folio || ""}" disabled></label>
    <label>Fecha <input id="d_fecha" type="date" value="${r.fecha || ""}"></label>
    <label>Hora <input id="d_hora" value="${toUiTime(r.hora || "")}" disabled></label>
    <label>Operador <input id="d_operador" value="${(r.operador || "").split("|")[0].trim()}" disabled></label>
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
      fecha:    $("#d_fecha").value || null,
      // hora se guarda desde la carga; aquí sólo conservar (si backend lo acepta)
      m3_mina:  $("#d_mina").value ? Number($("#d_mina").value) : null,
      m3_desc_g1: $("#d_g1").value ? Number($("#d_g1").value) : null,
      m3_desc_g2: $("#d_g2").value ? Number($("#d_g2").value) : null,
      ticket_g1: $("#d_t1").value.trim() || null,
      ticket_g2: $("#d_t2").value.trim() || null,
      destino:   $("#d_destino").value.trim() || null
    };
    if (id) await fetchJSON(`/api/descargas/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    else     await fetchJSON(`/api/descargas`,     { method: "POST", body: JSON.stringify(payload) });
    await loadDescargas();
  });

  // Autorelleno desde Carga
  on($("#d_idc"), "change", async () => {
    const v = $("#d_idc").value.trim(); if (!v) return;
    try {
      const c = await fetchJSON(`/api/cargas/${encodeURIComponent(v)}`);
      $("#d_folio").value = c?.folio || "";
      $("#d_operador").value = (c?.operador || "").split("|")[0].trim();
      $("#d_mina").value = c?.m3_cargados || "";
      $("#d_destino").value = c?.destino || "";
      $("#d_hora").value = toUiTime(c?.hora || "");
    } catch {}
  });

  // Scanner (cámara + HID)
  const scanTicket = async (inputId) => {
    const el = document.getElementById(inputId);
    const dlg = document.getElementById("modal");
    try {
      if (!("BarcodeDetector" in window)) throw new Error("no_detector");
      const detector = new BarcodeDetector({ formats: ["code_128","ean_13","ean_8","qr_code"] });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const video = document.createElement("video");
      video.srcObject = stream; video.playsInline = true; await video.play();
      const canvas = document.createElement("canvas"); const ctx = canvas.getContext("2d");
      const loop = async () => {
        if (!dlg.open) { stream.getTracks().forEach(t=>t.stop()); return; }
        if (video.readyState === 4) {
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          ctx.drawImage(video,0,0);
          const bmp = await createImageBitmap(canvas);
          const codes = await detector.detect(bmp);
          if (codes.length) {
            el.value = codes[0].rawValue || codes[0].raw || "";
            stream.getTracks().forEach(t=>t.stop());
            el.focus(); el.select?.();
            return;
          }
        }
        requestAnimationFrame(loop);
      };
      loop();
    } catch {
      // HID (pistola) — dejar foco y seleccionar, Enter limpia no-dígitos
      el.focus(); el.select?.();
    }
  };
  on($("#scan1"), "click", () => scanTicket("d_t1"));
  on($("#scan2"), "click", () => scanTicket("d_t2"));

  // HID helpers
  const attachHID = (input) => {
    if (!input || input._hid) return;
    let last=0, buf='';
    input.addEventListener('keydown', e=>{
      const now=performance.now(), fast=now-last<12; last=now;
      if(fast && e.key.length===1){ buf+=e.key; e.preventDefault(); return; }
      if(e.key==='Enter'){ const raw=(buf||input.value||'')+''; input.value = raw.replace(/\D+/g,''); buf=''; e.preventDefault(); }
    });
    input._hid = true;
  };
  attachHID($("#d_t1")); attachHID($("#d_t2"));
  document.addEventListener("keydown",(e)=>{
    const dlg = $("#modal[open]"); if (!dlg) return;
    if (e.key==="F7" && $("#d_t1")) { e.preventDefault(); $("#d_t1").focus(); $("#d_t1").select?.(); }
    if (e.key==="F8" && $("#d_t2")) { e.preventDefault(); $("#d_t2").focus(); $("#d_t2").select?.(); }
    if (e.key==="Enter" && e.target.tagName!=="TEXTAREA") { e.preventDefault(); $("#modalOk")?.click(); }
  }, { once:true });
}
async function delDescarga(id) {
  if (!confirm("¿Eliminar descarga?")) return;
  await fetchJSON(`/api/descargas/${id}`, { method: "DELETE" });
  await loadDescargas();
}

/* ---------- Forms: OPERADOR ---------- */
async function openOperadorForm(id = null) {
  if (!CACHE.empresasLoaded) await refreshEmpresas();
  let o = { id:"", nombre:"", telefono:"", id_empresa:"", placas_tractocamion:"", placas_gondola1:"", placas_gondola2:"" };
  if (id) o = await fetchJSON(`/api/operadores/${id}`);

  const sel = [`<option value="">— Sin empresa —</option>`]
    .concat(Array.from(CACHE.empresas.entries()).map(([k,v]) => `<option value="${k}" ${(String(pickCI(o,"id_empresa","empresa_id"))===String(k))?"selected":""}>${v}</option>`))
    .join("");

  const html = `
  <div class="form-grid">
    <label>ID <input id="o_id" value="${pickCI(o,"id","numero_operador")}" ${id ? "disabled" : ""}></label>
    <label>Nombre <input id="o_nom" value="${pickCI(o,"nombre","nombre_operador")}"></label>
    <label>Teléfono <input id="o_tel" value="${pickCI(o,"telefono","numero_telefono")}"></label>
    <label>Empresa <select id="o_emp">${sel}</select></label>
    <label>Tracto <input id="o_tracto" value="${pickCI(o,"placas_tractocamion","placas_tracto")}"></label>
    <label>G1 <input id="o_g1" value="${pickCI(o,"placas_gondola1","gondola1")}"></label>
    <label>G2 <input id="o_g2" value="${pickCI(o,"placas_gondola2","gondola2")}"></label>
  </div>`;
  openModal(id ? `Editar operador #${pickCI(o,"id","numero_operador")}` : "Nuevo operador", html, async () => {
    const payload = {
      id: $("#o_id").value.trim(),
      nombre: $("#o_nom").value.trim(),
      telefono: $("#o_tel").value.trim(),
      id_empresa: $("#o_emp").value.trim() || null,
      placas_tractocamion: $("#o_tracto").value.trim(),
      placas_gondola1: $("#o_g1").value.trim(),
      placas_gondola2: $("#o_g2").value.trim()
    };
    if (id) await fetchJSON(`/api/operadores/${id}`, { method: "PUT",  body: JSON.stringify(payload) });
    else     await fetchJSON(`/api/operadores`,     { method: "POST", body: JSON.stringify(payload) });
    await loadOperadores();
  });
}
async function delOperador(id) {
  if (!confirm("¿Eliminar operador?")) return;
  await fetchJSON(`/api/operadores/${id}`, { method: "DELETE" });
  await loadOperadores();
}

/* ---------- Forms: EMPRESA ---------- */
async function openEmpresaForm(id = null) {
  let e = { nombre:"", plazo:10, cuenta:"", banco:"" };
  if (id) {
    const raw = await fetchJSON(`/api/empresas/${id}`);
    e = {
      nombre: pickCI(raw,"nombre","empresa","razon_social") || fuzzyPick(raw,"razon","empresa","nombre") || "",
      plazo: Number(pickCI(raw,"plazo","plazo_dias","dias_plazo","dias","dias_credito","diaspago","plazo_pago") || fuzzyPick(raw,"plazo","dias","credito") || 10),
      cuenta: pickCI(raw,"cuenta","no_cuenta","numero_cuenta","cta","cuenta_bancaria","num_cuenta") || "",
      banco:  pickCI(raw,"banco","nombre_banco","bank","institucion","banco_nombre") || ""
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
    if (id) await fetchJSON(`/api/empresas/${id}`, { method: "PUT",  body: JSON.stringify(payload) });
    else     await fetchJSON(`/api/empresas`,     { method: "POST", body: JSON.stringify(payload) });
    await loadEmpresas(); await refreshEmpresas(); await loadOperadores();
  });
}
async function delEmpresa(id) {
  if (!confirm("¿Eliminar empresa?")) return;
  await fetchJSON(`/api/empresas/${id}`, { method: "DELETE" });
  await loadEmpresas(); await refreshEmpresas(); await loadOperadores();
}

/* ---------- Reportes ---------- */
function buildReportQS() {
  const qs = new URLSearchParams();
  const tipoSel = $("#tipoReporte");
  const periSel = $("#periodoReporte");
  if (tipoSel && periSel) {
    const period = periSel.value || "today";
    qs.set("period", period);
    const f = $("#desdeReporte")?.value || "";
    const t = $("#hastaReporte")?.value || "";
    if (period === "custom") {
      if (f) qs.set("from", f);
      if (t) qs.set("to", t);
    } else {
      // normalizamos usando los inputs (ya seteados por UI)
      if (f) qs.set("from", f);
      if (t) qs.set("to", t);
    }
  } else {
    // compat anterior (#repFrom/#repTo)
    const from = $("#repFrom")?.value || "";
    const to   = $("#repTo")?.value || "";
    if (from) qs.set("from", from);
    if (to)   qs.set("to", to);
  }
  return qs.toString();
}
function openPdf(tipo)        { window.open(`/api/reportes/${tipo}/pdf?${buildReportQS()}`, "_blank"); }
function openPlantilla(tipo)  {
  const rows = $("#plantillaRows")?.value || "";
  const qs = rows ? `?${new URLSearchParams({ rows })}` : "";
  window.open(`/api/reportes/${tipo}/plantilla${qs}`, "_blank");
}

/* ---------- Bootstrap páginas ---------- */

// LOGIN
(function () {
  if (document.body.dataset.page !== "login") return;
  const form = $("#loginForm");
  on(form, "submit", async (e) => {
    e.preventDefault();
    const username = $("#user").value.trim();
    const password = $("#pass").value;
    if (!username || !password) return alert("Escribe usuario y contraseña");
    try {
      const data = await fetchJSON(`/api/auth/login`, { method: "POST", body: JSON.stringify({ username, password }) });
      localStorage.setItem("token", data.access_token);
      location.href = "/app/static/dashboard.html";
    } catch (err) {
      alert("Login inválido: " + err.message);
    }
  });
})();

// DASHBOARD
(function () {
  if (document.body.dataset.page !== "dashboard") return;

  refreshEmpresas();

  document.addEventListener("click", (e) => {
    const btnTab = e.target.closest(".tab");
    if (btnTab) {
      const key = btnTab.id.replace("tab-","");
      openTab(key);
      if (key==="cargas") loadCargas();
      if (key==="descargas") loadDescargas();
      if (key==="operadores") loadOperadores();
      if (key==="empresas") loadEmpresas();
      return;
    }
    if (e.target.closest("#btn-logout")) { e.preventDefault(); localStorage.removeItem("token"); location.href="/"; return; }
    if (e.target.closest("#btnNewCarga")) { e.preventDefault(); openCargaForm(); return; }
    if (e.target.closest("#btnNewDescarga")) { e.preventDefault(); openDescargaForm(); return; }
    if (e.target.closest("#btnNewOperador")) { e.preventDefault(); openOperadorForm(); return; }
    if (e.target.closest("#btnNewEmpresa")) { e.preventDefault(); openEmpresaForm(); return; }
    if (e.target.closest("#btnFiltrarC")) { e.preventDefault(); loadCargas(); return; }
    if (e.target.closest("#btnFiltrarD")) { e.preventDefault(); loadDescargas(); return; }
  });

  // Arranque
  window.requestAnimationFrame(() => { openTab("cargas"); loadCargas(); });
})();

/* ---------- UX extra ---------- */
// seleccionar texto al enfocar (para pistola HID)
document.addEventListener("focusin", (e) => {
  if (e.target.matches("input[type='text'], input:not([type]), input[type='number'], input[type='time'], input[type='date']")) {
    e.target.select?.();
  }
});
