// Reportes UI - ANFERMEX v1.7
// - Destino SOLO visible y aplicado en Cargas/Descargas
// - Empresa SOLO visible y aplicada en Operadores / Viajes por empresa
(() => {
  // API base segura
  let API = (window.API_BASE && window.API_BASE.trim() !== "" ? window.API_BASE.trim() : location.origin)
    .replace(/\/+$/, "");
  try {
    const locHttps = location.protocol === "https:";
    const apiUrl = new URL(API, location.href);
    if (locHttps && apiUrl.protocol === "http:") { apiUrl.protocol = "https:"; API = apiUrl.toString().replace(/\/+$/, ""); }
  } catch (_){}

  const $ = (s, r = document) => r.querySelector(s);

  // Controles del panel
  const tipoSel     = $("#tipoReporte");
  const periodoSel  = $("#periodoReporte");
  const desdeInp    = $("#desdeReporte");
  const hastaInp    = $("#hastaReporte");
  const genBtn      = $("#btnGenerarReporte");

  // Controles opcionales
  const empresaSel  = $("#empresaReporte");   // <select> con id de empresa
  const destinoInp  = $("#destinoReporte");   // <input>  destino(s), coma = múltiples

  if (!tipoSel || !periodoSel || !desdeInp || !hastaInp || !genBtn) return;

  // Inserta "Viajes por empresa" si no existe
  if (!tipoSel.querySelector('option[value="empresas_viajes"]')) {
    const opt = document.createElement("option");
    opt.value = "empresas_viajes";
    opt.textContent = "Viajes por empresa";
    tipoSel.appendChild(opt);
  }

  // Helpers fecha
  const fmt = (d) => d.toISOString().slice(0,10);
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

  // Forzar type=date
  desdeInp.type = "date";
  hastaInp.type = "date";

  // Helpers UI: usamos el contenedor padre si existe, si no el propio input
  const destBox = destinoInp ? (destinoInp.closest(".filter") || destinoInp.parentElement || destinoInp) : null;
  const empBox  = empresaSel ? (empresaSel.closest(".filter")  || empresaSel.parentElement  || empresaSel) : null;

  function toggle(el, show) { if (!el) return; el.style.display = show ? "" : "none"; }

  function refreshUI() {
    const kind = tipoSel.value;
    const period = periodoSel.value;

    // Mostrar/ocultar filtros:
    // - Destino SOLO para cargas y descargas
    toggle(destBox, kind === "cargas" || kind === "descargas");
    // - Empresa SOLO para operadores y viajes por empresa
    toggle(empBox, kind === "operadores" || kind === "empresas_viajes");

    // Catálogos sin rango
    if (kind === "operadores" || kind === "empresas") {
      desdeInp.style.display = "none";
      hastaInp.style.display = "none";
      return;
    }

    // Con rango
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

  // ---- Construcción de URL (con filtros correctos) ----
  function addDestinoParamsIfNeeded(kind, p) {
    if (!destinoInp || !destinoInp.value) return;
    if (kind !== "cargas" && kind !== "descargas") return; // SOLO cargas/descargas
    const raw = destinoInp.value.trim();
    if (!raw) return;
    const parts = raw.split(",").map(s => s.trim()).filter(Boolean);
    if (parts.length > 1) parts.forEach(v => p.append("dest_in", v));
    else p.set("dest", raw);
  }

  function buildUrl(kind, d1, d2) {
    if (kind === "operadores") {
      const p = new URLSearchParams();
      if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
      const qs = p.toString();
      return `${API}/reportes/operadores/pdf${qs ? "?" + qs : ""}`;
    }
    if (kind === "empresas") {
      return `${API}/reportes/empresas/pdf`;
    }
    if (kind === "empresas_viajes") {
      const p = new URLSearchParams();
      p.set("period", "custom"); p.set("from", d1); p.set("to", d2);
      if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
      return `${API}/reportes/empresas/viajes/pdf?${p.toString()}`;
    }
    // Cargas / Descargas
    const p = new URLSearchParams();
    p.set("period", "custom"); p.set("from", d1); p.set("to", d2);
    addDestinoParamsIfNeeded(kind, p);
    return `${API}/reportes/${kind}/pdf?${p.toString()}`;
  }

  // ---- Abrir PDF con token ----
  async function openPdfWithAuth(url) {
    const token = localStorage.getItem("token") || localStorage.getItem("anf_token");
    if (!token) { alert("No hay token. Inicia sesión nuevamente."); return; }
    try {
      const res = await fetch(url, { headers: { Authorization: "Bearer " + token } });
      if (!res.ok) throw new Error(res.status + " " + res.statusText);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, "_blank");
    } catch (err) { alert("Error al generar PDF: " + err.message); }
  }

  // ---- Acción: Generar PDF ----
  genBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const kind   = tipoSel.value;
    const period = periodoSel.value;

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
})();
