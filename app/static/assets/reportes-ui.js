// Reportes UI - ANFERMEX v1.9 (defensivo)
// - Destino SOLO en Cargas/Descargas
// - Empresa SOLO en Operadores/Viajes por empresa
// - Sin id_empresa en Cargas/Descargas

(() => {
  // API base segura
  let API = (window.API_BASE && window.API_BASE.trim() !== "" ? window.API_BASE.trim() : location.origin)
    .replace(/\/+$/, "");
  try {
    const locHttps = location.protocol === "https:";
    const apiUrl = new URL(API, location.href);
    if (locHttps && apiUrl.protocol === "http:") {
      apiUrl.protocol = "https:";
      API = apiUrl.toString().replace(/\/+$/, "");
    }
  } catch (_){}

  const $ = (s, r=document) => r.querySelector(s);

  // Controles mínimos
  const tipoSel    = $("#tipoReporte");
  const periodoSel = $("#periodoReporte");
  const desdeInp   = $("#desdeReporte");
  const hastaInp   = $("#hastaReporte");
  const genBtn     = $("#btnGenerarReporte");

  // Filtros opcionales (si existen en el DOM)
  const empresaSel = $("#empresaReporte");   // <select> ID empresa (opcional)
  const destinoInp = $("#destinoReporte");   // <input> destino(s) (opcional)

  if (!tipoSel || !periodoSel || !desdeInp || !hastaInp || !genBtn) {
    console.warn("[reportes-ui] Faltan controles mínimos. Abortando inicialización.");
    return;
  }

  // Asegura opción "Viajes por empresa"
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
  const startOfWeek  = (d) => { const x=new Date(d); const diff=(x.getDay()+6)%7; x.setDate(x.getDate()-diff); x.setHours(0,0,0,0); return x; };
  const endOfWeek    = (d) => { const s=startOfWeek(d); const x=new Date(s); x.setDate(s.getDate()+6); x.setHours(23,59,59,999); return x; };
  const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const endOfMonth   = (d) => new Date(d.getFullYear(), d.getMonth()+1, 0);

  // Inputs tipo date
  try { desdeInp.type = "date"; hastaInp.type = "date"; } catch {}

  // Contenedores para show/hide (si existen)
  const destBox = destinoInp ? (destinoInp.closest(".filter") || destinoInp.parentElement || destinoInp) : null;
  const empBox  = empresaSel ? (empresaSel.closest(".filter")  || empresaSel.parentElement  || empresaSel) : null;
  const show = (el, vis) => { if (el) el.style.display = vis ? "" : "none"; };

  function refreshUI() {
    const kind   = tipoSel.value;
    const period = periodoSel.value;

    // Visibilidad de filtros opcionales
    show(destBox, kind === "cargas" || kind === "descargas");                 // Destino SOLO en C/D
    show(empBox,  kind === "operadores" || kind === "empresas_viajes");       // Empresa SOLO en Op/Viajes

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
    if (period === "week")  { const d=parseDate(desdeInp.value)||new Date(); desdeInp.value=fmt(startOfWeek(d));  hastaInp.value=fmt(endOfWeek(d)); }
    if (period === "month") { const d=parseDate(desdeInp.value)||new Date(); desdeInp.value=fmt(startOfMonth(d)); hastaInp.value=fmt(endOfMonth(d)); }
  });

  tipoSel.addEventListener("change", refreshUI);
  periodoSel.addEventListener("change", refreshUI);
  refreshUI();

  // Añadir destino SOLO cuando aplica (cargas/descargas)
  function addDestinoParamsIfNeeded(kind, params) {
    if (!destinoInp) return;
    const raw = (destinoInp.value || "").trim();
    if (!raw) return;
    if (kind !== "cargas" && kind !== "descargas") return;
    const parts = raw.split(",").map(s => s.trim()).filter(Boolean);
    if (parts.length > 1) parts.forEach(v => params.append("dest_in", v)); // IN exacto
    else params.set("dest", raw);                                          // LIKE
  }

  // Construcción de URL (con filtros correctos)
  function buildUrl(kind, d1, d2) {
    // Operadores (id_empresa opcional)
    if (kind === "operadores") {
      const p = new URLSearchParams();
      if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
      const qs = p.toString();
      return `${API}/reportes/operadores/pdf${qs ? "?" + qs : ""}`;
    }

    // Empresas (sin filtros)
    if (kind === "empresas") {
      return `${API}/reportes/empresas/pdf`;
    }

    // Viajes por empresa (id_empresa opcional)
    if (kind === "empresas_viajes") {
      const p = new URLSearchParams();
      p.set("period", "custom");
      p.set("from", d1);
      p.set("to", d2);
      if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
      return `${API}/reportes/empresas/viajes/pdf?${p.toString()}`;
    }

    // Cargas / Descargas (NUNCA enviar id_empresa aquí)
    const p = new URLSearchParams();
    p.set("period", "custom");
    p.set("from", d1);
    p.set("to", d2);
    addDestinoParamsIfNeeded(kind, p);
    return `${API}/reportes/${kind}/pdf?${p.toString()}`;
  }

  // Abrir PDF con token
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
      console.error("[reportes-ui] fetch error:", url, err);
    }
  }

  // Acción: Generar PDF
  genBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const kind   = tipoSel.value;
    const period = periodoSel.value;

    // Catálogos sin fecha
    if (kind === "operadores" || kind === "empresas") {
      const url = buildUrl(kind, "", "");
      return openPdfWithAuth(url);
    }

    // Con rango
    let from = toYMD(desdeInp.value);
    let to   = (hastaInp.style.display === "none") ? from : toYMD(hastaInp.value);
    if (!from) { alert("Selecciona la fecha (Desde)."); return; }
    if (!to) to = from;

    if (period === "week")  { const d=parseDate(from)||new Date(); from=fmt(startOfWeek(d));  to=fmt(endOfWeek(d)); }
    if (period === "month") { const d=parseDate(from)||new Date(); from=fmt(startOfMonth(d)); to=fmt(endOfMonth(d)); }

    const url = buildUrl(kind, from, to);
    openPdfWithAuth(url);
  });

  console.log("[reportes-ui v1.9] listo. API:", API,
              "| empresaSel?", !!empresaSel,
              "| destinoInp?", !!destinoInp);
})();
