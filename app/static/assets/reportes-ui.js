// Reportes UI - ANFERMEX v2.3
// - Auto-inyecta controles si faltan en el DOM
// - "Destino" solo en Cargas / Descargas / Volteos (por viaje) / Volteos (hoja de pago)
// - JWT en fetch de PDFs
// - Soporta múltiples destinos separados por coma o punto y coma (dest_in)

(() => {
  // -------- API base segura (igual que app.js) --------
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

  const $ = (s, r = document) => r.querySelector(s);

  // ====== 1) Asegurar que exista el toolbar de Reportes con sus controles ======
  function ensureReportesControls() {
    const panel = document.querySelector('section[data-panel="reportes"]');
    if (!panel) return null;

    let filters = panel.querySelector(".toolbar .filters");
    // Si no existe toolbar/filters, créalos completos
    if (!filters) {
      const toolbar = document.createElement("div");
      toolbar.className = "toolbar";

      const h3 = document.createElement("h3");
      h3.textContent = "Generar reportes PDF";

      filters = document.createElement("div");
      filters.className = "filters";

      toolbar.appendChild(h3);
      toolbar.appendChild(filters);
      panel.prepend(toolbar);
    }

    // Helper para crear/asegurar un elemento por id
    const ensure = (tag, id, attrs = {}) => {
      let el = document.getElementById(id);
      if (!el) {
        el = document.createElement(tag);
        el.id = id;
        Object.entries(attrs).forEach(([k, v]) => (el[k] = v));
        filters.appendChild(el);
      }
      return el;
    };

    // tipoReporte
    const tipoSel = ensure("select", "tipoReporte");
    if (!tipoSel.options.length) {
      tipoSel.innerHTML = `
        <option value="cargas">Cargas</option>
        <option value="descargas">Descargas</option>
        <option value="operadores">Operadores</option>
        <option value="empresas">Empresas</option>
      `;
    }
    // Viajes por empresa (si falta)
    if (!tipoSel.querySelector('option[value="empresas_viajes"]')) {
      const opt = document.createElement("option");
      opt.value = "empresas_viajes";
      opt.textContent = "Viajes por empresa";
      tipoSel.appendChild(opt);
    }
    // Hoja de pago – Volteos (agrupado) (si falta)
    if (!tipoSel.querySelector('option[value="volteos_pagos"]')) {
      const opt = document.createElement("option");
      opt.value = "volteos_pagos";
      opt.textContent = "Hoja de pago – Volteos (agrupado)";
      tipoSel.appendChild(opt);
    }
    // NUEVO: Volteos (por viaje) -> muestra columnas No., Folio, Placa, M3 mina, Ticket m3, Precio, Status
    if (!tipoSel.querySelector('option[value="volteos"]')) {
      const opt = document.createElement("option");
      opt.value = "volteos";
      opt.textContent = "Volteos (por viaje)";
      tipoSel.appendChild(opt);
    }

    // periodoReporte
    const periodoSel = ensure("select", "periodoReporte");
    if (!periodoSel.options.length) {
      periodoSel.innerHTML = `
        <option value="today">Diario</option>
        <option value="week">Semanal</option>
        <option value="month">Mensual</option>
        <option value="custom">Personalizado</option>
      `;
    }

    // fechas
    const desdeInp = ensure("input", "desdeReporte", { placeholder: "Desde (dd/mm/aaaa)" });
    const hastaInp = ensure("input", "hastaReporte", { placeholder: "Hasta (dd/mm/aaaa)" });
    desdeInp.type = "date";
    hastaInp.type  = "date";

    // empresa (opcional)
    const empresaSel = ensure("select", "empresaReporte");
    if (!empresaSel.options.length) {
      const opt0 = document.createElement("option");
      opt0.value = "";
      opt0.textContent = "Todas las empresas";
      empresaSel.appendChild(opt0);
    }

    // wrapper destino + input (opcional, visible solo en cargas/descargas/volteos/volteos_pagos)
    let wrapDest = $("#wrapDestinoReporte");
    if (!wrapDest) {
      wrapDest = document.createElement("span");
      wrapDest.id = "wrapDestinoReporte";
      wrapDest.style.display = "none";
      filters.appendChild(wrapDest);
    }
    let destinoInp = $("#destinoReporte");
    if (!destinoInp) {
      destinoInp = document.createElement("input");
      destinoInp.id = "destinoReporte";
      destinoInp.className = "quick-input";
      destinoInp.placeholder = "Destino (opcional) — separa múltiples con coma o ;";
      wrapDest.appendChild(destinoInp);
    }

    // botón
    const genBtn = ensure("button", "btnGenerarReporte");
    genBtn.classList.add("btn");
    genBtn.textContent = "Generar PDF";

    return { tipoSel, periodoSel, desdeInp, hastaInp, empresaSel, destinoInp, wrapDest, genBtn };
  }

  const ctrl = ensureReportesControls();
  if (!ctrl) {
    console.warn("[Reportes UI] No se encontró el panel de reportes.");
    return;
  }
  const { tipoSel, periodoSel, desdeInp, hastaInp, empresaSel, destinoInp, wrapDest, genBtn } = ctrl;

  // ====== 2) Helpers de fecha ======
  const fmt = (d) => d.toISOString().slice(0, 10);
  const parseDate = (str) => {
    if (!str) return null;
    if (str.includes("-")) return new Date(str + "T00:00:00");
    const [dd, mm, aa] = str.split("/");
    if (!aa || !mm || !dd) return null;
    return new Date(`${aa}-${mm}-${dd}T00:00:00`);
  };
  const toYMD = (str) => { const d = parseDate(str); return d ? fmt(d) : ""; };
  const startOfWeek  = (d) => { const x = new Date(d); const day = x.getDay(); const diff = (day + 6) % 7; x.setDate(x.getDate() - diff); x.setHours(0,0,0,0); return x; };
  const endOfWeek    = (d) => { const s = startOfWeek(d); const x = new Date(s); x.setDate(s.getDate() + 6); x.setHours(23,59,59,999); return x; };
  const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
  const endOfMonth   = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0);

  // ====== 3) UI dinámico (fechas + mostrar/ocultar "Destino") ======
  function toggleDestino() {
    const kind = (tipoSel.value || "").toLowerCase();
    wrapDest.style.display =
      (kind === "cargas" || kind === "descargas" || kind === "volteos" || kind === "volteos_pagos")
        ? ""
        : "none";
  }

  function refreshUI() {
    const kind = (tipoSel.value || "").toLowerCase();
    const period = (periodoSel.value || "").toLowerCase();

    // catálogos sin rango
    if (kind === "operadores" || kind === "empresas") {
      desdeInp.style.display = "none";
      hastaInp.style.display = "none";
    } else {
      // con rango
      desdeInp.style.display = "";
      hastaInp.style.display = "";
      const today = new Date();
      if (period === "today") {
        desdeInp.value = fmt(today);
        hastaInp.value = fmt(today);
        hastaInp.style.display = "none";
      } else if (period === "week") {
        const s = startOfWeek(today), e = endOfWeek(today);
        desdeInp.value = fmt(s); hastaInp.value = fmt(e);
        hastaInp.style.display = "";
      } else if (period === "month") {
        const s = startOfMonth(today), e = endOfMonth(today);
        desdeInp.value = fmt(s); hastaInp.value = fmt(e);
        hastaInp.style.display = "";
      } else {
        desdeInp.value = fmt(today);
        hastaInp.value = fmt(today);
        hastaInp.style.display = "";
      }
    }
    toggleDestino();
  }

  desdeInp.addEventListener("change", () => {
    const period = (periodoSel.value || "").toLowerCase();
    if (period === "week") {
      const d = parseDate(desdeInp.value) || new Date();
      desdeInp.value = fmt(startOfWeek(d));
      hastaInp.value = fmt(endOfWeek(d));
    }
    if (period === "month") {
      const d = parseDate(desdeInp.value) || new Date();
      desdeInp.value = fmt(startOfMonth(d));
      hastaInp.value = fmt(endOfMonth(d));
    }
  });

  tipoSel.addEventListener("change", refreshUI);
  periodoSel.addEventListener("change", refreshUI);
  refreshUI();

  // ====== 4) Construcción de URL ======
  function splitDestinos(raw) {
    // Soporta comas o punto y coma como separador
    return raw
      .split(/[;,]/g)
      .map(s => s.trim())
      .filter(Boolean);
  }

  function addDestinoParamsIfNeeded(kind, p) {
    const raw = (destinoInp && destinoInp.value || "").trim();
    if (!raw) return;
    if (!["cargas", "descargas", "volteos", "volteos_pagos"].includes(kind)) return; // solo aplica aquí
    const parts = splitDestinos(raw);
    if (parts.length > 1) parts.forEach(v => p.append("dest_in", v));
    else p.set("dest", parts[0]);
  }

  function buildUrl(kind, d1, d2) {
    // operadores (con empresa opcional)
    if (kind === "operadores") {
      const p = new URLSearchParams();
      if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
      const qs = p.toString();
      return `${API}/reportes/operadores/pdf${qs ? "?" + qs : ""}`;
    }
    // empresas
    if (kind === "empresas") return `${API}/reportes/empresas/pdf`;

    // viajes por empresa
    if (kind === "empresas_viajes") {
      const p = new URLSearchParams();
      p.set("period", "custom");
      p.set("from", d1);
      p.set("to", d2);
      if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
      return `${API}/reportes/empresas/viajes/pdf?${p.toString()}`;
    }

    // Hoja de pago – Volteos (AGRUPADO)
    if (kind === "volteos_pagos") {
      const p = new URLSearchParams();
      p.set("period", "custom");
      p.set("from", d1);
      p.set("to", d2);
      if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
      addDestinoParamsIfNeeded(kind, p);
      return `${API}/reportes/volteos/pagos/pdf?${p.toString()}`;
    }

    // NUEVO: Volteos (POR VIAJE) -> columnas No., Folio, Placa, M3 mina, Ticket m3, Precio, Status
    if (kind === "volteos") {
      const p = new URLSearchParams();
      p.set("period", "custom");
      p.set("from", d1);
      p.set("to", d2);
      if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
      addDestinoParamsIfNeeded(kind, p);
      return `${API}/reportes/volteos/pdf?${p.toString()}`;
    }

    // cargas / descargas con rango
    const p = new URLSearchParams();
    p.set("period", "custom"); p.set("from", d1); p.set("to", d2);
    if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
    addDestinoParamsIfNeeded(kind, p);
    return `${API}/reportes/${kind}/pdf?${p.toString()}`;
  }

  // ====== 5) Abrir PDF con JWT ======
  async function openPdfWithAuth(url) {
    const token = localStorage.getItem("token") || localStorage.getItem("anf_token");
    if (!token) { alert("No hay token. Inicia sesión nuevamente."); return; }
    try {
      const res = await fetch(url, { headers: { Authorization: "Bearer " + token } });
      if (!res.ok) throw new Error(res.status + " " + res.statusText);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, "_blank");
    } catch (err) {
      alert("Error al generar PDF: " + err.message);
    }
  }

  // ====== 6) Click ======
  genBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const kind   = (tipoSel.value || "").toLowerCase();
    const period = (periodoSel.value || "").toLowerCase();

    if (kind === "operadores" || kind === "empresas") {
      const url = buildUrl(kind, "", "");
      return openPdfWithAuth(url);
    }

    let from = toYMD(desdeInp.value);
    let to   = (hastaInp.style.display === "none") ? from : toYMD(hastaInp.value);
    if (!from) { alert("Selecciona la fecha (Desde)."); return; }
    if (!to) to = from;

    if (period === "week") {
      const d = parseDate(from) || new Date();
      from = fmt(startOfWeek(d)); to = fmt(endOfWeek(d));
    } else if (period === "month") {
      const d = parseDate(from) || new Date();
      from = fmt(startOfMonth(d)); to = fmt(endOfMonth(d));
    }

    const url = buildUrl(kind, from, to);
    openPdfWithAuth(url);
  });

  // ====== 7) Rellenar combo de empresas (si existe endpoint) ======
  (async () => {
    if (!empresaSel) return;
    try {
      const token = localStorage.getItem("token") || localStorage.getItem("anf_token") || "";
      // Si tu API_BASE ya apunta a /api, aquí quedará /api/empresas
      const res = await fetch(API.replace(/\/reportes$/, "") + "/empresas", {
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }
      });
      if (!res.ok) return; // silencioso si 401/404
      const data = await res.json().catch(() => ({ items: [] }));
      const items = Array.isArray(data) ? data : (data.items || []);
      for (const e of items) {
        const opt = document.createElement("option");
        opt.value = (e.id || e.id_empresa || "").toString();
        opt.textContent = e.nombre || e.empresa || e.razon_social || opt.value;
        empresaSel.appendChild(opt);
      }
    } catch (err) {
      console.warn("[Reportes UI] No se pudo cargar empresas:", err);
    }
  })();

  console.log("[Reportes UI v2.3] listo");
})();
