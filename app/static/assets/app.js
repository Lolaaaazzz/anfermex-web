// ===================== app.js (SIN <script>) =====================
(() => {
  // ====== API base + hardening ======
  const API = (window.API_BASE || "/api").replace(/\/+$/, "");
  (function hardenFetch() {
    const apiAbs = new URL(API, location.href);
    const apiHost = apiAbs.host;
    const fixUrl = (u) => {
      try {
        const url = new URL(u, location.href);
        if (location.protocol === "https:" && url.protocol === "http:" && url.host === apiHost) {
          url.protocol = "https:";
        }
        if (url.origin === location.origin && url.pathname.startsWith("/api")) {
          const tail = url.pathname.replace(/^\/api/, "");
          const out  = new URL(apiAbs.pathname + tail + url.search + url.hash, apiAbs.origin);
          return out.toString();
        }
        return url.toString();
      } catch { return u; }
    };
    const _fetch = window.fetch;
    window.fetch = function(input, init){
      const fixed = typeof input === "string" ? fixUrl(input)
                    : fixUrl(input?.url || String(input));
      return _fetch(fixed, init);
    };
    const _open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(m, u, ...r){ return _open.call(this, m, fixUrl(u), ...r); };
    console.log("[API Harden] activo. API_BASE =", API);
  })();

  // ====== Helpers ======
  const $ = (s, r=document) => r.querySelector(s);
  const on = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };
  const authHeaders = () => {
    const t = localStorage.getItem("token") || localStorage.getItem("anf_token") || "";
    return t ? { Authorization: "Bearer " + t } : {};
  };
  async function fetchJSON(url, opts={}){
    const res = await fetch(url, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        ...(opts.headers||{}),
        ...authHeaders(),
      },
    });
    const ct = res.headers.get("content-type") || "";
    const body = ct.includes("application/json") ? await res.json().catch(()=>null) : await res.text().catch(()=>null);
    if (!res.ok) {
      const msg = (body && (body.detail || body.message)) || `${res.status} ${res.statusText}`;
      throw new Error(msg);
    }
    return body;
  }
  const toHHMM = (val) => {
    if (!val) return "";
    if (/^\d{1,6}$/.test(String(val))) { let s = String(val).padStart(6, "0"); return `${s.slice(0,2)}:${s.slice(2,4)}`; }
    if (/^\d{2}:\d{2}/.test(String(val))) return val.slice(0,5);
    return "";
  };
  const toDbTime = (ui) => {
    if (!ui) return null;
    const [h="00", m="00"] = String(ui).split(":");
    return `${h.padStart(2,"0")}:${m.padStart(2,"0")}:00`;
  };
  const fmt2 = (n) => (n==null||isNaN(n) ? "—" : Number(n).toFixed(2));

  // ====== Hora: validación / limpieza (24h)
  function validTimeHHMM(ui){
    if (!ui || !/^\d{2}:\d{2}$/.test(ui)) return false;
    const [h, m] = ui.split(":").map(n=>+n);
    return h>=0 && h<=23 && m>=0 && m<=59;
  }
  function safeHHMM(val){
    const s = String(val||"");
    if (/^\d{2}:\d{2}:\d{2}$/.test(s)) return s.slice(0,5);
    if (/^\d{2}:\d{2}$/.test(s) && validTimeHHMM(s)) return s;
    const t = toHHMM(s);
    return validTimeHHMM(t) ? t : "";
  }

  // ====== Operador: etiqueta limpia para Descargas
  function formatOperadorDisplay(opId, opStr){
    let base = (opStr || "").split("|")[0].trim();
    const alreadyHasId = new RegExp(`^\\s*${opId}\\s*-\\s*`).test(base);
    if (opId && !alreadyHasId) base = `${opId} - ${base}`;
    return base.replace(/\s+/g, " ").trim() || "—";
  }

  // ====== Cache de Empresas (para operadores)
  const EMP_CACHE = { list: null, map: null, ts: 0 };
  async function getEmpresasCache(force=false){
    const now = Date.now();
    if (!force && EMP_CACHE.list && (now - EMP_CACHE.ts) < 60_000) return EMP_CACHE;
    const { items=[] } = await fetchJSON(`${API}/empresas`);
    const map = {};
    for (const e of items) map[String(e.id)] = e.nombre || e.empresa || e.razon_social || "";
    EMP_CACHE.list = items;
    EMP_CACHE.map  = map;
    EMP_CACHE.ts   = now;
    return EMP_CACHE;
  }

  // ====== Quick search helpers (client-side) ======
  const norm = (s) => (s||"").toString().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  function rowMatches(rowData, query){
    const q = norm(query).trim();
    if (!q) return true;
    const tokens = q.split(/\s+/);
    return tokens.every(tok => {
      const m = tok.match(/^(id|op|emp|folio|dest):(.+)$/);
      if (m){
        const [,k,val] = m;
        const v = norm(val);
        const field = {
          id:   rowData.id,
          op:   rowData.operador,
          emp:  rowData.empresa,
          folio:rowData.folio,
          dest: rowData.destino,
        }[k] || "";
        return norm(field).includes(v);
      }
      return norm(rowData.all).includes(tok);
    });
  }
  function wireQuickSearch(inputEl, tableEl, projector){
    if (!inputEl || !tableEl) return;
    inputEl.addEventListener("input", () => {
      const q = inputEl.value;
      for (const tr of tableEl.querySelectorAll("tbody tr")){
        const data = projector(tr);
        tr.style.display = rowMatches(data, q) ? "" : "none";
      }
    });
  }

  // ====== Roles (RBAC) ======
  const ROLE = (localStorage.getItem("role") || "operador").toLowerCase();

  /**
   * can(action, resource)
   * action: "create" | "edit" | "delete" | "tabs"
   * resource: "cargas" | "descargas" | "operadores" | "empresas" | "reportes"
   */
  function can(action, resource){
    const policy = {
      admin: {
        tabs: new Set(["cargas","descargas","operadores","empresas","reportes"]),
        create: { cargas:true, descargas:true, operadores:true, empresas:true },
        edit:   { cargas:true, descargas:true, operadores:true, empresas:true },
        delete: { cargas:true, descargas:true, operadores:true, empresas:true },
      },
      supervisor: {
        tabs: new Set(["cargas","descargas","operadores","empresas"]),
        create: { cargas:true, descargas:true, operadores:true, empresas:true },
        edit:   { cargas:false, descargas:false, operadores:false, empresas:false },
        delete: { cargas:false, descargas:false, operadores:false, empresas:false },
      },
      operador: {
        tabs: new Set(["cargas","descargas"]),
        create: { cargas:true, descargas:true, operadores:false, empresas:false },
        edit:   { cargas:false, descargas:false, operadores:false, empresas:false },
        delete: { cargas:false, descargas:false, operadores:false, empresas:false },
      }
    }[ROLE] || {
      tabs: new Set(["cargas","descargas"]),
      create: { cargas:false, descargas:false, operadores:false, empresas:false },
      edit:   { cargas:false, descargas:false, operadores:false, empresas:false },
      delete: { cargas:false, descargas:false, operadores:false, empresas:false },
    };

    if (action === "tabs") return policy.tabs;
    if (action === "create") return !!policy.create?.[resource];
    if (action === "edit")   return !!policy.edit?.[resource];
    if (action === "delete") return !!policy.delete?.[resource];
    return false;
  }

  function applyRoleUI(){
    const allowedTabs = can("tabs");
    const tabMap = [
      ["cargas",     "#tab-cargas"],
      ["descargas",  "#tab-descargas"],
      ["operadores", "#tab-operadores"],
      ["empresas",   "#tab-empresas"],
      ["reportes",   "#tab-reportes"],
    ];
    let firstShown = null;
    for (const [name, sel] of tabMap){
      const el = document.querySelector(sel);
      if (!el) continue;
      const ok = allowedTabs.has(name);
      el.style.display = ok ? "" : "none";
      if (!firstShown && ok) firstShown = name;
    }
    // Botones de creación por recurso
    const btns = [
      ["#btnNewCarga",     "cargas"],
      ["#btnNewDescarga",  "descargas"],
      ["#btnNewOperador",  "operadores"],
      ["#btnNewEmpresa",   "empresas"],
    ];
    for (const [sel, res] of btns){
      const b = document.querySelector(sel);
      if (b) b.style.display = can("create", res) ? "" : "none";
    }

    // Si la activa no es válida, abre la primera permitida
    const activeTab = document.querySelector(".tab.active");
    const activeName = activeTab?.id?.replace(/^tab-/, "");
    if (!allowedTabs.has(activeName) && firstShown){
      openTab(firstShown);
      if (firstShown === "cargas") loadCargas();
      else if (firstShown === "descargas") loadDescargas();
      else if (firstShown === "operadores") loadOperadores();
      else if (firstShown === "empresas") loadEmpresas();
    }
  }

  // ====== Tabs & boot ======
  function openTab(name) {
    document.querySelectorAll("[data-panel]").forEach(p => p.classList.add("hide"));
    const p = document.querySelector(`[data-panel="${name}"]`);
    if (p) p.classList.remove("hide");
    document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.id === "tab" + "-" + name));
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest(".tab");
    if (t) {
      const name = t.id?.replace(/^tab-/, "");
      const allowed = can("tabs");
      if (!allowed.has(name)) { e.preventDefault(); return; }
      if (name === "cargas")    { e.preventDefault(); openTab("cargas");    loadCargas(); }
      if (name === "descargas") { e.preventDefault(); openTab("descargas"); loadDescargas(); }
      if (name === "operadores"){ e.preventDefault(); openTab("operadores");loadOperadores(); }
      if (name === "empresas")  { e.preventDefault(); openTab("empresas");  loadEmpresas(); }
      if (name === "reportes")  { e.preventDefault(); openTab("reportes");  }
    }
    if (e.target.closest("#btn-logout")) {
      e.preventDefault();
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      location.href = "/";
    }

    // Botones crear (valida CREATE por recurso)
    if (e.target.closest("#btnNewCarga"))    { e.preventDefault(); if(!can("create","cargas")) return alert("Sin permisos para crear."); openCargaForm(); }
    if (e.target.closest("#btnNewDescarga")) { e.preventDefault(); if(!can("create","descargas")) return alert("Sin permisos para crear."); openDescargaForm(); }
    if (e.target.closest("#btnNewOperador")) { e.preventDefault(); if(!can("create","operadores")) return alert("Sin permisos para crear."); openOperadorForm(); }
    if (e.target.closest("#btnNewEmpresa"))  { e.preventDefault(); if(!can("create","empresas")) return alert("Sin permisos para crear."); openEmpresaForm(); }

    if (e.target.closest("#btnFiltrarC"))    { e.preventDefault(); loadCargas(); }
    if (e.target.closest("#btnFiltrarD"))    { e.preventDefault(); loadDescargas(); }

    // Limpiar filtros
    if (e.target.closest("#btnClearC")) {
      e.preventDefault();
      const ids = ["filtroFechaDesdeC","filtroFechaHastaC","qCargas"];
      ids.forEach(id => { const el = document.getElementById(id); if (el) { el.value = ""; el.dispatchEvent(new Event("input",{bubbles:true})); el.dispatchEvent(new Event("change",{bubbles:true})); }});
      loadCargas();
    }
    if (e.target.closest("#btnClearD")) {
      e.preventDefault();
      const ids = ["filtroFechaDesdeD","filtroFechaHastaD","qDescargas"];
      ids.forEach(id => { const el = document.getElementById(id); if (el) { el.value = ""; el.dispatchEvent(new Event("input",{bubbles:true})); el.dispatchEvent(new Event("change",{bubbles:true})); }});
      loadDescargas();
    }
  });

  window.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "login") return;
    applyRoleUI();
    openTab("cargas");
    loadCargas();
  });

  // ====== Modal helpers ======
  function modalError(msg) {
    const body = $("#modalBody");
    if (!body) return;
    let box = body.querySelector(".alert");
    if (!box) { box = document.createElement("div"); box.className = "alert"; body.prepend(box); }
    box.textContent = msg;
  }
  function clearModalError() {
    const body = $("#modalBody");
    body?.querySelector(".alert")?.remove();
  }
  function openModal(title, inner, onok) {
    const dlg  = $("#modal");
    const body = $("#modalBody");
    const ttl  = $("#modalTitle");
    const ok   = $("#modalOk");
    ttl.textContent = title;
    body.innerHTML  = inner;
    clearModalError();
    const handler = (ev) => { ev.preventDefault(); onok?.(); };
    ok.addEventListener("click", handler, { once: true });
    dlg.showModal();
  }

  // ========================= CARGAS ========================
  async function loadCargas() {
    const tb = $("#gridCargas tbody"); if (!tb) return;
    tb.innerHTML = `<tr><td colspan="11">Cargando...</td></tr>`;
    const q = new URLSearchParams();
    const df = $("#filtroFechaDesdeC")?.value || ""; if (df) q.set("date_from", df);
    const dt = $("#filtroFechaHastaC")?.value || ""; if (dt) q.set("date_to", dt);
    try {
      const { items = [] } = await fetchJSON(`${API}/cargas?${q.toString()}`);
      tb.innerHTML = items.map(r => `
        <tr>
          <td>${r.id}</td>
          <td>${r.folio ?? "—"}</td>
          <td>${r.fecha ?? "—"}</td>
          <td>${safeHHMM(r.hora) || "—"}</td>
          <td>${r.operador ?? "—"}</td>
          <td>${r.placas_tracto ?? r.placas_tractocamion ?? "—"}</td>
          <td>${r.gondola1 ?? "—"}</td>
          <td>${r.gondola2 ?? "—"}</td>
          <td class="num">${r.m3_cargados ?? "—"}</td>
          <td>${r.destino ?? "—"}</td>
          <td>
            ${ can("edit","cargas")   ? `<button class="btn-sm" data-edit-carga="${r.id}">Editar</button>` : "" }
            ${ can("delete","cargas") ? `<button class="btn-sm danger" data-del-carga="${r.id}">Eliminar</button>` : "" }
          </td>
        </tr>
      `).join("");

      // Quick search Cargas
      const projC = (tr) => {
        const t = tr.querySelectorAll("td");
        return {
          id:      t[0]?.textContent || "",
          folio:   t[1]?.textContent || "",
          fecha:   t[2]?.textContent || "",
          hora:    t[3]?.textContent || "",
          operador:t[4]?.textContent || "",
          destino: t[9]?.textContent || "",
          all:     tr.textContent || ""
        };
      };
      wireQuickSearch(document.getElementById("qCargas"),
                      document.getElementById("gridCargas"),
                      projC);
    } catch (e) {
      tb.innerHTML = `<tr><td colspan="11">Error: ${e.message}</td></tr>`;
    }
  }

  on($("#gridCargas"), "click", async (e) => {
    const ed = e.target.closest("[data-edit-carga]");
    const rm = e.target.closest("[data-del-carga]");
    if (ed) {
      if (!can("edit","cargas")) return alert("Sin permisos para editar.");
      e.preventDefault(); openCargaForm(ed.getAttribute("data-edit-carga"));
    }
    if (rm) {
      if (!can("delete","cargas")) return alert("Sin permisos para eliminar.");
      e.preventDefault();
      const id = rm.getAttribute("data-del-carga");
      if (!confirm(`¿Eliminar carga #${id}?`)) return;
      try { await fetchJSON(`${API}/cargas/${id}`, { method: "DELETE" }); loadCargas(); }
      catch (err) { alert("No se pudo eliminar: " + err.message); }
    }
  });

  async function openCargaForm(id=null) {
    let r = {};
    if (id) { try { r = await fetchJSON(`${API}/cargas/${id}`); } catch(e){ modalError(e.message); r={}; } }
    else { r = { fecha: new Date().toISOString().slice(0,10) }; }

    const html = `
      <style>
        .alert{background:#ffdada;color:#5b0b0b;padding:10px 12px;border-radius:8px;margin-bottom:10px}
        .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
        .form-grid label{display:flex;flex-direction:column;gap:6px}
        .form-grid input{padding:10px;border-radius:10px;border:1px solid #26344a;background:#0f1928;color:#e8f0ff}
      </style>
      <div class="form-grid">
        <label>Folio <input id="c_folio" value="${r.folio ?? ""}" autocomplete="one-time-code" required></label>
        <label>Fecha <input id="c_fecha" type="date" value="${r.fecha ?? ""}" required></label>
        <label>Hora <input id="c_hora" type="time" step="60" value="${safeHHMM(r.hora)||""}" required></label>
        <label>ID Operador <input id="c_id_operador" inputmode="numeric" value="${r.id_operador ?? ""}" required></label>
        <label>Operador <input id="c_operador" value="${r.operador ?? ""}" placeholder="(autorrellenable)"></label>
        <label>Tracto <input id="c_tracto" value="${r.placas_tractocamion || r.placas_tracto || ""}"></label>
        <label>Góndola 1 <input id="c_g1" value="${r.gondola1 ?? ""}"></label>
        <label>Góndola 2 <input id="c_g2" value="${r.gondola2 ?? ""}"></label>
        <label>M³ cargados <input id="c_m3" type="number" step="0.01" value="${r.m3_cargados ?? ""}"></label>
        <label>Destino <input id="c_destino" value="${r.destino ?? ""}"></label>
        <label style="display:none">ID Empresa <input id="c_id_empresa" value="${r.id_empresa ?? ""}"></label>
      </div>
    `;

    openModal(id ? `Editar carga #${id}` : "Crear carga", html, async () => {
      clearModalError();
      const folio      = $("#c_folio")?.value.trim();
      const fecha      = $("#c_fecha")?.value;
      const horaUI     = $("#c_hora")?.value.trim();
      const idOperText = $("#c_id_operador")?.value.trim();

      if (!folio) return modalError("Folio es obligatorio");
      if (!fecha) return modalError("Fecha es obligatoria");
      if (!horaUI) return modalError("Hora es obligatoria");
      if (!validTimeHHMM(horaUI)) return modalError("Hora inválida (usa HH:MM de 00:00 a 23:59)");
      if (!idOperText) return modalError("ID Operador es obligatorio");
      if (!/^\d+$/.test(idOperText)) return modalError("ID Operador debe ser numérico");

      const payload = {
        folio,
        fecha,
        hora: toDbTime(horaUI),
        id_operador: Number(idOperText),
        operador: $("#c_operador")?.value.trim() || null,
        placas_tractocamion: $("#c_tracto")?.value.trim() || null,
        placas_gondola1: $("#c_g1")?.value.trim() || null,
        placas_gondola2: $("#c_g2")?.value.trim() || null,
        destino: $("#c_destino")?.value.trim() || null,
        m3_cargados: Number($("#c_m3")?.value || 0),
        id_empresa: $("#c_id_empresa")?.value ? Number($("#c_id_empresa").value) : null,
      };

      try {
        if (id) {
          if (!can("edit","cargas")) return modalError("Sin permisos para editar.");
          await fetchJSON(`${API}/cargas/${id}`, { method: "PUT", body: JSON.stringify(payload) });
        } else {
          if (!can("create","cargas")) return modalError("Sin permisos para crear.");
          await fetchJSON(`${API}/cargas`,      { method: "POST", body: JSON.stringify(payload) });
        }
        $("#modal")?.close();
        loadCargas();
      } catch (err) { modalError(err.message); }
    });

    on($("#c_id_operador"), "change", async () => {
      const v = $("#c_id_operador").value.trim(); if (!v) return;
      try {
        const op = await fetchJSON(`${API}/operadores/${encodeURIComponent(v)}`);
        $("#c_operador").value   = op?.nombre_operador || op?.nombre || "";
        $("#c_tracto").value     = op?.placas_tractocamion || op?.placas_tracto || "";
        $("#c_g1").value         = op?.placas_gondola1 || "";
        $("#c_g2").value         = op?.placas_gondola2 || "";
        $("#c_id_empresa").value = op?.id_empresa || op?.empresa_id || "";
      } catch {}
    });
  }

  // ======================= DESCARGAS =======================
  async function loadDescargas() {
    const tb = $("#gridDescargas tbody"); if (!tb) return;
    tb.innerHTML = `<tr><td colspan="12">Cargando...</td></tr>`;
    const q = new URLSearchParams();
    const df = $("#filtroFechaDesdeD")?.value || ""; if (df) q.set("date_from", df);
    const dt = $("#filtroFechaHastaD")?.value || ""; if (dt) q.set("date_to", dt);
    try {
      const { items = [] } = await fetchJSON(`${API}/descargas?${q.toString()}`);
      tb.innerHTML = items.map(r => {
        const mMina = Number(r.m3_mina||0), g1 = Number(r.m3_desc_g1||0), g2 = Number(r.m3_desc_g2||0);
        const tot = +(g1+g2).toFixed(2), dif = +(tot - mMina).toFixed(2);
        const cls = dif<0 ? "neg" : dif>0 ? "pos" : "neu";
        const opDisplay = formatOperadorDisplay(r.operador_id, r.operador);
        return `
        <tr>
          <td>${r.id}</td>
          <td>${r.folio ?? "—"}</td>
          <td>${r.fecha ?? "—"}</td>
          <td>${opDisplay}</td>
          <td class="num">${fmt2(mMina)}</td>
          <td class="num">${fmt2(g1)}</td>
          <td class="num">${fmt2(g2)}</td>
          <td class="num">${fmt2(tot)}</td>
          <td class="num"><span class="badge ${cls}">${fmt2(dif)}</span></td>
          <td class="mono ellipsis" title="${r.ticket_g1||""}">${r.ticket_g1||"—"}</td>
          <td class="mono ellipsis" title="${r.ticket_g2||""}">${r.ticket_g2||"—"}</td>
          <td>
            ${ can("edit","descargas")   ? `<button class="btn-sm" data-edit-desc="${r.id}">Editar</button>` : "" }
            ${ can("delete","descargas") ? `<button class="btn-sm danger" data-del-desc="${r.id}">Eliminar</button>` : "" }
          </td>
        </tr>`;
      }).join("");

      // Quick search Descargas
      const projD = (tr) => {
        const t = tr.querySelectorAll("td");
        return {
          id:      t[0]?.textContent || "",
          folio:   t[1]?.textContent || "",
          fecha:   t[2]?.textContent || "",
          operador:t[3]?.textContent || "",
          destino: "",
          all:     tr.textContent || ""
        };
      };
      wireQuickSearch(document.getElementById("qDescargas"),
                      document.getElementById("gridDescargas"),
                      projD);
    } catch (e) {
      tb.innerHTML = `<tr><td colspan="12">Error: ${e.message}</td></tr>`;
    }
  }

  on($("#gridDescargas"), "click", async (e) => {
    const ed = e.target.closest("[data-edit-desc]");
    const rm = e.target.closest("[data-del-desc]");
    if (ed) {
      if (!can("edit","descargas")) return alert("Sin permisos para editar.");
      e.preventDefault(); openDescargaForm(ed.getAttribute("data-edit-desc"));
    }
    if (rm) {
      if (!can("delete","descargas")) return alert("Sin permisos para eliminar.");
      e.preventDefault();
      const id = rm.getAttribute("data-del-desc");
      if (!confirm(`¿Eliminar descarga #${id}?`)) return;
      try { await fetchJSON(`${API}/descargas/${id}`, { method: "DELETE" }); loadDescargas(); }
      catch (err) { alert("No se pudo eliminar: " + err.message); }
    }
  });

  async function openDescargaForm(id=null) {
    let r = {};
    if (id) { try { r = await fetchJSON(`${API}/descargas/${id}`); } catch(e){ modalError(e.message); r={}; } }
    else    { r = { fecha: new Date().toISOString().slice(0,10) }; }

    const operadorEtq = formatOperadorDisplay(r.operador_id, r.operador);

    const html = `
      <style>
        .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
        .form-grid label{display:flex;flex-direction:column;gap:6px}
        .form-grid input{padding:10px;border-radius:10px;border:1px solid #26344a;background:#0f1928;color:#e8f0ff}
        .input-with-btn{display:flex;gap:6px;align-items:center}
        .btn-sm{padding:6px 10px;border-radius:8px;border:1px solid #2e3b55;background:#172236;color:#dfe8ff;cursor:pointer}
      </style>
      <div class="form-grid">
        <label>ID Carga <input id="d_idc" value="${r.id_carga||""}" inputmode="numeric" ${id ? "disabled" : ""}></label>
        <label>Folio <input id="d_folio" value="${r.folio||""}" disabled></label>
        <label>Fecha <input id="d_fecha" type="date" value="${(r.fecha||"").slice(0,10)}"></label>
        <label>Operador <input id="d_operador" value="${operadorEtq}" disabled></label>
        <label>M³ mina <input id="d_mina" type="number" step="0.01" value="${r.m3_mina ?? r.m3_cargados ?? ""}"></label>
        <label>M³ G1   <input id="d_g1"   type="number" step="0.01" value="${r.m3_desc_g1||""}"></label>
        <label>M³ G2   <input id="d_g2"   type="number" step="0.01" value="${r.m3_desc_g2||""}"></label>
        <label>Ticket G1 <div class="input-with-btn"><input id="d_t1" value="${r.ticket_g1||""}"><button id="scan1" type="button" class="btn-sm">Escanear</button></div></label>
        <label>Ticket G2 <div class="input-with-btn"><input id="d_t2" value="${r.ticket_g2||""}"><button id="scan2" type="button" class="btn-sm">Escanear</button></div></label>
        <label>Destino <input id="d_destino" value="${r.destino||""}"></label>
        <input id="d_id_empresa" type="hidden" value="${r.id_empresa||""}">
      </div>`;
    openModal(id?"Editar descarga":"Crear descarga", html, async () => {
      clearModalError();
      const id_carga = $("#d_idc")?.value.trim();
      const fecha    = $("#d_fecha")?.value || "";
      const m3_mina  = $("#d_mina")?.value;
      const g1       = $("#d_g1")?.value;
      const g2       = $("#d_g2")?.value;
      const t1       = $("#d_t1")?.value.trim();
      const t2       = $("#d_t2")?.value.trim();
      const destino  = $("#d_destino")?.value.trim();
      const operador = $("#d_operador")?.value.trim();
      const emp      = $("#d_id_empresa")?.value.trim();

      if (!id_carga) return modalError("ID Carga es obligatorio");
      if (!fecha)    return modalError("Fecha es obligatoria");
      if (!destino)  return modalError("Destino es obligatorio");
      if (!emp)      return modalError("No hay ID de empresa asociado a la carga");

      const payload = {
        id_empresa: Number(emp),
        destino,
        fecha_descarga: fecha,
        hora_descarga: null,
        m3_cargados: Number(m3_mina||0),
        m3_descargados_g1: g1===""? null : Number(g1),
        m3_descargados_g2: g2===""? null : Number(g2),
        nombre_operador_descarga: (operador || "").replace(/^\s*\d+\s*-\s*/, "").trim() || null,
        codigo_barras_ticket_descarga: t1 || null,
        codigo_barras_ticket_descarga_1: t2 || null
      };
      try {
        if (id) {
          if (!can("edit","descargas")) return modalError("Sin permisos para editar.");
          await fetchJSON(`${API}/descargas/${id}`, { method:"PUT", body: JSON.stringify(payload) });
        } else {
          if (!can("create","descargas")) return modalError("Sin permisos para crear.");
          payload.id_carga = Number(id_carga);
          await fetchJSON(`${API}/descargas`,      { method:"POST", body: JSON.stringify(payload) });
        }
        $("#modal")?.close(); loadDescargas();
      } catch(e){ modalError(e.message); }
    });

    if (!id) on($("#d_idc"), "change", async () => {
      const v = $("#d_idc").value.trim(); if (!v) return;
      try {
        const c = await fetchJSON(`${API}/cargas/${encodeURIComponent(v)}`);
        $("#d_folio").value      = c?.folio || "";
        $("#d_operador").value   = formatOperadorDisplay(c?.id_operador, c?.operador);
        $("#d_mina").value       = c?.m3_cargados || c?.m3 || "";
        $("#d_destino").value    = c?.destino || "";
        $("#d_id_empresa").value = c?.id_empresa || c?.empresa_id || "";
      } catch {}
    });

    on($("#scan1"), "click", () => $("#d_t1")?.focus());
    on($("#scan2"), "click", () => $("#d_t2")?.focus());
  }

  // ======================== OPERADORES =====================
  async function loadOperadores() {
    const tb = $("#gridOperadores tbody"); if (!tb) return;
    tb.innerHTML = `<tr><td colspan="9">Cargando...</td></tr>`;
    try {
      const [{ items=[] }, empCache] = await Promise.all([
        fetchJSON(`${API}/operadores`),
        getEmpresasCache()
      ]);
      const mapEmp = empCache.map || {};
      tb.innerHTML = items.map(o => {
        const empName = o.id_empresa ? (mapEmp[String(o.id_empresa)] || o.id_empresa) : "—";
        const tel = o.telefono_pretty || o.telefono || o.numero_telefono || "—";
        const cap = o.capacidad_carga_m3!=null ? fmt2(o.capacidad_carga_m3) : "—";
        return `
        <tr>
          <td>${o.id || o.numero_operador || ""}</td>
          <td>${o.nombre || o.nombre_operador || "—"}</td>
          <td>${tel}</td>
          <td>${empName}</td>
          <td>${o.placas_tractocamion || o.placas_tracto || "—"}</td>
          <td>${o.placas_gondola1 || "—"}</td>
          <td>${o.placas_gondola2 || "—"}</td>
          <td class="num">${cap}</td>
          <td>
            ${ can("edit","operadores")   ? `<button class="btn-sm" data-edit-op="${o.id||o.numero_operador}">Editar</button>` : "" }
            ${ can("delete","operadores") ? `<button class="btn-sm danger" data-del-op="${o.id||o.numero_operador}">Eliminar</button>` : "" }
          </td>
        </tr>`;
      }).join("");

      // Quick search Operadores
      const projO = (tr) => {
        const t = tr.querySelectorAll("td");
        return {
          id:      t[0]?.textContent || "",
          operador:t[1]?.textContent || "",
          telefono:t[2]?.textContent || "",
          empresa: t[3]?.textContent || "",
          all:     tr.textContent || ""
        };
      };
      wireQuickSearch(document.getElementById("qOperadores"),
                      document.getElementById("gridOperadores"),
                      projO);
    } catch (e) {
      tb.innerHTML = `<tr><td colspan="9">Error: ${e.message}</td></tr>`;
    }
  }

  async function openOperadorForm(id=null) {
    let o = { id:"", nombre:"", telefono:"", id_empresa:"", placas_tractocamion:"", placas_gondola1:"", placas_gondola2:"", capacidad_carga_m3:"" };
    if (id) { try { o = await fetchJSON(`${API}/operadores/${id}`); } catch(e){ modalError(e.message); } }

    const empCache = await getEmpresasCache();
    const empOptions = (empCache.list || []).map(e =>
      `<option value="${e.id}">${e.nombre}</option>`
    ).join("");
    const currEmp = o.id_empresa || o.empresa_id || "";

    const html = `
      <style>.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.form-grid label{display:flex;flex-direction:column;gap:6px}.form-grid input, .form-grid select{padding:10px;border-radius:10px;border:1px solid #26344a;background:#0f1928;color:#e8f0ff}</style>
      <div class="form-grid">
        <label>ID <input id="o_id" value="${o.id||o.numero_operador||""}" ${id?"disabled":""}></label>
        <label>Nombre <input id="o_nom" value="${o.nombre||o.nombre_operador||""}"></label>
        <label>Teléfono <input id="o_tel" value="${o.telefono_pretty||o.telefono||o.numero_telefono||""}"></label>
        <label>Empresa
          <select id="o_emp">
            <option value="">— Sin empresa —</option>
            ${empOptions}
          </select>
        </label>
        <label>Tracto <input id="o_tracto" value="${o.placas_tractocamion||o.placas_tracto||""}"></label>
        <label>G1 <input id="o_g1" value="${o.placas_gondola1||""}"></label>
        <label>G2 <input id="o_g2" value="${o.placas_gondola2||""}"></label>
        <label>M³ (capacidad) <input id="o_cap" type="number" step="0.01" value="${o.capacidad_carga_m3 ?? ""}"></label>
      </div>`;
    openModal(id?"Editar operador":"Nuevo operador", html, async () => {
      clearModalError();
      const payload = {
        id: $("#o_id")?.value.trim(),
        nombre: $("#o_nom")?.value.trim(),
        telefono: $("#o_tel")?.value.trim(), // se envía tal cual lo escribes
        id_empresa: $("#o_emp")?.value || null,
        placas_tractocamion: $("#o_tracto")?.value.trim(),
        placas_gondola1: $("#o_g1")?.value.trim(),
        placas_gondola2: $("#o_g2")?.value.trim(),
        capacidad_carga_m3: $("#o_cap")?.value === "" ? null : Number($("#o_cap")?.value)
      };
      try {
        if (id) {
          if (!can("edit","operadores")) return modalError("Sin permisos para editar.");
          await fetchJSON(`${API}/operadores/${id}`, { method:"PUT", body: JSON.stringify(payload) });
        } else {
          if (!can("create","operadores")) return modalError("Sin permisos para crear.");
          await fetchJSON(`${API}/operadores`,      { method:"POST", body: JSON.stringify(payload) });
        }
        $("#modal")?.close(); loadOperadores();
      } catch(e){ modalError(e.message); }
    });

    const sel = $("#o_emp");
    if (sel && currEmp) sel.value = String(currEmp);
  }

  on($("#gridOperadores"), "click", async (e) => {
    const ed = e.target.closest("[data-edit-op]");
    const rm = e.target.closest("[data-del-op]");
    if (ed) {
      if (!can("edit","operadores")) return alert("Sin permisos para editar.");
      e.preventDefault(); openOperadorForm(ed.getAttribute("data-edit-op"));
    }
    if (rm) {
      if (!can("delete","operadores")) return alert("Sin permisos para eliminar.");
      e.preventDefault();
      const id = rm.getAttribute("data-del-op");
      if (!confirm(`¿Eliminar operador #${id}?`)) return;
      try { await fetchJSON(`${API}/operadores/${id}`, { method:"DELETE" }); loadOperadores(); }
      catch (err) { alert("No se pudo eliminar: " + err.message); }
    }
  });

  // ========================= EMPRESAS ======================
  async function loadEmpresas() {
    const tb = $("#gridEmpresas tbody"); if (!tb) return;
    tb.innerHTML = `<tr><td colspan="6">Cargando...</td></tr>`;
    try {
      const { items=[] } = await fetchJSON(`${API}/empresas`);
      tb.innerHTML = items.map(e => `
        <tr>
          <td>${e.id||e.id_empresa||""}</td>
          <td>${e.nombre||e.empresa||e.razon_social||"—"}</td>
          <td>${e.plazo ?? "—"}</td>
          <td>${e.cuenta || "—"}</td>
          <td>${e.banco  || "—"}</td>
          <td>
            ${ can("edit","empresas")   ? `<button class="btn-sm" data-edit-emp="${e.id||e.id_empresa}">Editar</button>` : "" }
            ${ can("delete","empresas") ? `<button class="btn-sm danger" data-del-emp="${e.id||e.id_empresa}">Eliminar</button>` : "" }
          </td>
        </tr>`).join("");

      // Quick search Empresas
      const projE = (tr) => {
        const t = tr.querySelectorAll("td");
        return {
          id:     t[0]?.textContent || "",
          nombre: t[1]?.textContent || "",
          cuenta: t[3]?.textContent || "",
          banco:  t[4]?.textContent || "",
          all:    tr.textContent || ""
        };
      };
      wireQuickSearch(document.getElementById("qEmpresas"),
                      document.getElementById("gridEmpresas"),
                      projE);
    } catch (e) {
      tb.innerHTML = `<tr><td colspan="6">Error: ${e.message}</td></tr>`;
    }
  }

  async function openEmpresaForm(id=null) {
    let x = { nombre:"", plazo:10, cuenta:"", banco:"" };
    if (id) { try { x = await fetchJSON(`${API}/empresas/${id}`); } catch(e){ modalError(e.message); } }
    const html = `
      <style>.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.form-grid label{display:flex;flex-direction:column;gap:6px}.form-grid input{padding:10px;border-radius:10px;border:1px solid #26344a;background:#0f1928;color:#e8f0ff}</style>
      <div class="form-grid">
        <label>Nombre <input id="em_nom" value="${x.nombre||x.empresa||x.razon_social||""}"></label>
        <label>Plazo (días) <input id="em_plazo" type="number" value="${x.plazo||x.plazo_dias||10}"></label>
        <label>Cuenta <input id="em_cuenta" value="${x.cuenta||x.cuenta_bancaria||""}"></label>
        <label>Banco <input id="em_banco" value="${x.banco||x.bank||""}"></label>
      </div>`;
    openModal(id?"Editar empresa":"Nueva empresa", html, async () => {
      clearModalError();
      const payload = {
        nombre: $("#em_nom")?.value.trim(),
        plazo:  Number($("#em_plazo")?.value || 0),
        cuenta: $("#em_cuenta")?.value.trim(),
        banco:  $("#em_banco")?.value.trim()
      };
      try {
        if (id) {
          if (!can("edit","empresas")) return modalError("Sin permisos para editar.");
          await fetchJSON(`${API}/empresas/${id}`, { method:"PUT", body: JSON.stringify(payload) });
        } else {
          if (!can("create","empresas")) return modalError("Sin permisos para crear.");
          await fetchJSON(`${API}/empresas`,      { method:"POST", body: JSON.stringify(payload) });
        }
        await getEmpresasCache(true); // refrescar cache para operadores
        $("#modal")?.close(); loadEmpresas();
      } catch(e){ modalError(e.message); }
    });
  }

  on($("#gridEmpresas"), "click", async (e) => {
    const ed = e.target.closest("[data-edit-emp]");
    const rm = e.target.closest("[data-del-emp]");
    if (ed) {
      if (!can("edit","empresas")) return alert("Sin permisos para editar.");
      e.preventDefault(); openEmpresaForm(ed.getAttribute("data-edit-emp"));
    }
    if (rm) {
      if (!can("delete","empresas")) return alert("Sin permisos para eliminar.");
      e.preventDefault();
      const id = rm.getAttribute("data-del-emp");
      if (!confirm(`¿Eliminar empresa #${id}?`)) return;
      try { await fetchJSON(`${API}/empresas/${id}`, { method:"DELETE" }); await getEmpresasCache(true); loadEmpresas(); }
      catch (err) { alert("No se pudo eliminar: " + err.message); }
    }
  });

  // ====== Login page ======
  function parseJwt(token){
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch { return null; }
  }

  (function loginBoot() {
    if (document.body.dataset.page !== "login") return;
    const form = $("#loginForm");
    on(form, "submit", async (e) => {
      e.preventDefault();
      const username = $("#user")?.value.trim();
      const password = $("#pass")?.value;
      if (!username || !password) return alert("Escribe usuario y contraseña");
      try {
        const data = await fetchJSON(`${API}/auth/login`, {
          method: "POST",
          body: JSON.stringify({ username, password })
        });
        // token + role (si el backend no manda role, lo leemos del JWT)
        const token = data.access_token;
        localStorage.setItem("token", token);
        const roleFromApi = (data.role || "").toLowerCase();
        if (roleFromApi) {
          localStorage.setItem("role", roleFromApi);
        } else {
          const payload = parseJwt(token) || {};
          const role = (payload.role || "operador").toLowerCase();
          localStorage.setItem("role", role);
        }
        location.href = "/app/static/dashboard.html";
      } catch (err) {
        alert("Login inválido: " + err.message);
      }
    });
  })();

})();
