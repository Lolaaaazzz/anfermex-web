// Reportes UI - ANFERMEX v1.5 (JWT + empresas_viajes + filtros empresa/destino para cargas/descargas)
(() => {
  // API base segura (igual que app.js)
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

  const $ = (s, r = document) => r.querySelector(s);

  // Controles del panel "Reportes"
  const tipoSel     = $("#tipoReporte");
  const periodoSel  = $("#periodoReporte");
  const desdeInp    = $("#desdeReporte");
  const hastaInp    = $("#hastaReporte");
  const genBtn      = $("#btnGenerarReporte");

  // Filtros opcionales (si existen en el HTML se usan)
  const empresaSel  = $("#empresaReporte");   // <select> con ID de empresa
  const destinoInp  = $("#destinoReporte");   // <input>  texto: "Tonalá" o "Tonalá, Zalatitán"

  if (!tipoSel || !periodoSel || !desdeInp || !hastaInp || !genBtn) return;

  // Inserta opción "Viajes por empresa" si no está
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

  // Forzamos input tipo date
  desdeInp.type = "date";
  hastaInp.type = "date";

  function refreshUI() {
    const kind = tipoSel.value;
    const period = periodoSel.value;

    // Catálogos puros sin rango: operadores/empresas
    if (kind === "operadores" || kind === "empresas") {
      desdeInp.style.display = "none";
      hastaInp.style.display = "none";
      return;
    }

    // Con rango: cargas, descargas y empresas_viajes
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

  // Helper: añade filtros de destino a URLSearchParams
  function addDestinoParams(p) {
    if (!destinoInp || !destinoInp.value) return;
    const raw = destinoInp.value.trim();
    if (!raw) return;
    // Si trae comas => lista exacta (dest_in), si no => LIKE (dest)
    const parts = raw.split(",").map(s => s.trim()).filter(Boolean);
    if (parts.length > 1) {
      parts.forEach(v => p.append("dest_in", v));
    } else {
      p.set("dest", raw); // <- nombre correcto que espera el backend
    }
  }

  // Construcción de URL según tipo (+ filtros opcionales)
  function buildUrl(kind, d1, d2) {
    // Catálogo Operadores (con filtro opcional por empresa)
    if (kind === "operadores") {
      const p = new URLSearchParams();
      if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
      const qs = p.toString();
      return `${API}/reportes/operadores/pdf${qs ? "?" + qs : ""}`;
    }

    // Catálogo Empresas
    if (kind === "empresas") {
      return `${API}/reportes/empresas/pdf`;
    }

    // Viajes por empresa (con rango y filtro opcional por empresa)
    if (kind === "empresas_viajes") {
      const p = new URLSearchParams();
      p.set("period", "custom");
      p.set("from", d1);
      p.set("to", d2);
      if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
      return `${API}/reportes/empresas/viajes/pdf?${p.toString()}`;
    }

    // Cargas / Descargas (con rango) + filtros empresa/destino
    const p = new URLSearchParams();
    p.set("period", "custom");
    p.set("from", d1);
    p.set("to", d2);
    if (empresaSel && empresaSel.value) p.set("id_empresa", empresaSel.value);
    addDestinoParams(p);
    return `${API}/reportes/${kind}/pdf?${p.toString()}`;
  }

  // Abrir PDF con token (Authorization)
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
