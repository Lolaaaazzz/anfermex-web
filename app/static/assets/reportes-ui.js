// Reportes UI - ANFERMEX v1.2 (empresas_operadores + filtro empresa_id)
(() => {
  // API base segura, igual que app.js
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

  // Controles del panel "Reportes"
  const tipoSel    = $("#tipoReporte");
  const periodoSel = $("#periodoReporte");
  const desdeInp   = $("#desdeReporte");
  const hastaInp   = $("#hastaReporte");
  const genBtn     = $("#btnGenerarReporte");

  if (!tipoSel || !periodoSel || !desdeInp || !hastaInp || !genBtn) return;

  // === Agregar tipo: Empresas – Operadores (viajes)
  if (![...tipoSel.options].some(o => o.value === "empresas_operadores")) {
    const opt = document.createElement("option");
    opt.value = "empresas_operadores";
    opt.textContent = "Empresas – operadores (viajes)";
    tipoSel.appendChild(opt);
  }

  // === Campo opcional: ID Empresa (solo para empresas_operadores)
  // Se crea dinámicamente al lado de fechas
  let empIdWrap = null;
  function ensureEmpresaIdInput() {
    if (empIdWrap) return empIdWrap;
    empIdWrap = document.createElement("span");
    empIdWrap.style.display = "none";
    empIdWrap.style.gap = "6px";
    empIdWrap.style.alignItems = "center";
    empIdWrap.style.whiteSpace = "nowrap";
    empIdWrap.innerHTML = `
      <input id="empresaIdReporte" placeholder="ID Empresa (opcional)" inputmode="numeric"
             style="width: 180px; padding: 8px 10px; border-radius: 10px;
             border: 1px solid #26344a; background:#0f1928; color:#e8f0ff;" />
    `;
    // Insertarlo justo después del input "hasta"
    hastaInp.parentElement?.insertBefore(empIdWrap, hastaInp.nextSibling);
    return empIdWrap;
  }

  const fmt = (d) => d.toISOString().slice(0,10);
  const parseDate = (str) => {
    if (!str) return null;
    if (str.includes("-")) return new Date(str + "T00:00:00");
    const [dd, mm, aa] = str.split("/");
    if (!aa || !mm || !dd) return null;
    return new Date(`${aa}-${mm}-${dd}T00:00:00`);
  };
  const toYMD = (str) => { const d = parseDate(str); return d ? fmt(d) : ""; };

  const startOfWeek = (d) => { const x = new Date(d); const day = x.getDay(); const diff = (day + 6) % 7; x.setDate(x.getDate() - diff); x.setHours(0,0,0,0); return x; };
  const endOfWeek   = (d) => { const s = startOfWeek(d); const x = new Date(s); x.setDate(s.getDate() + 6); x.setHours(23,59,59,999); return x; };
  const startOfMonth= (date) => new Date(date.getFullYear(), date.getMonth(), 1);
  const endOfMonth  = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0);

  // Forzamos type=date en inputs
  desdeInp.type = "date";
  hastaInp.type = "date";

  function refreshUI() {
    const kind   = tipoSel.value;
    const period = periodoSel.value;

    const needsDates = (
      kind === "cargas" ||
      kind === "descargas" ||
      kind === "empresas_operadores"
    );

    // Fechas visibles solo cuando se necesitan
    desdeInp.style.display = needsDates ? "" : "none";
    hastaInp.style.display = needsDates ? "" : "none";

    // Campo empresa_id: solo en empresas_operadores
    ensureEmpresaIdInput();
    empIdWrap.style.display = (kind === "empresas_operadores") ? "" : "none";

    if (!needsDates) return;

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

  desdeInp.addEventListener("change", () => {
    const period = periodoSel.value;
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

  // Construir URL al backend usando API base
  function buildUrl(kind, d1, d2) {
    if (kind === "operadores" || kind === "empresas") {
      return `${API}/reportes/${kind}/pdf`;
    }
    if (kind === "empresas_operadores") {
      const p = new URLSearchParams();
      p.set("period", "custom");
      p.set("from", d1);
      p.set("to", d2);
      const empInput = $("#empresaIdReporte");
      const val = (empInput?.value || "").trim();
      if (val && /^\d+$/.test(val)) p.set("empresa_id", val);
      return `${API}/reportes/empresas/operadores/pdf?${p.toString()}`;
    }
    const p = new URLSearchParams();
    p.set("period", "custom");
    p.set("from", d1);
    p.set("to", d2);
    return `${API}/reportes/${kind}/pdf?${p.toString()}`;
  }

  // Acción: generar PDF
  genBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const kind   = tipoSel.value;
    const period = periodoSel.value;

    if (kind === "operadores" || kind === "empresas") {
      const url = buildUrl(kind, "", "");
      window.open(url, "_blank");
      return;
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
    window.open(url, "_blank");
  });
})();
