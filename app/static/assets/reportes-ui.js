// Reportes UI - ANFERMEX v1.3
// - Envía token (fetch->blob)
// - Catálogos (sin fecha) y rangos (cargas/descargas)
// - NUEVO: Empresas – viajes por operador (requiere fechas)

(() => {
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
  const tipoSel    = $("#tipoReporte");
  const periodoSel = $("#periodoReporte");
  const desdeInp   = $("#desdeReporte");
  const hastaInp   = $("#hastaReporte");
  const genBtn     = $("#btnGenerarReporte");

  if (!tipoSel || !periodoSel || !desdeInp || !hastaInp || !genBtn) return;

  // Agregamos la nueva opción al selector si no existe
  if (![...tipoSel.options].some(o => o.value === "empresas_viajes")) {
    const opt = document.createElement("option");
    opt.value = "empresas_viajes";
    opt.textContent = "Empresas – viajes por operador";
    tipoSel.appendChild(opt);
  }

  const authHeaders = () => {
    const t = localStorage.getItem("token") || localStorage.getItem("anf_token") || "";
    return t ? { Authorization: "Bearer " + t } : {};
    };

  async function fetchPdfAndOpen(url) {
    try {
      const res = await fetch(url, { headers: { ...authHeaders() } });
      if (!res.ok) {
        let msg = `${res.status} ${res.statusText}`;
        try {
          const ct = res.headers.get("content-type") || "";
          if (ct.includes("application/json")) {
            const j = await res.json();
            msg = j?.detail || j?.message || msg;
          }
        } catch {}
        alert("No se pudo generar el PDF: " + msg);
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, "_blank");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (e) {
      alert("Error de red al generar el PDF: " + (e?.message || e));
    }
  }

  // ===== Fechas =====
  const fmt = (d) => d.toISOString().slice(0,10);
  const parseDate = (str) => {
    if (!str) return null;
    if (str.includes("-")) return new Date(str + "T00:00:00");
    const [dd, mm, aa] = str.split("/");
    if (!aa || !mm || !dd) return null;
    return new Date(`${aa}-${mm}-${dd}T00:00:00`);
  };
  const toYMD = (str) => { const d = parseDate(str); return d ? fmt(d) : ""; };
  const startOfWeek  = (d) => { const x = new Date(d); const diff = (x.getDay() + 6) % 7; x.setDate(x.getDate()-diff); x.setHours(0,0,0,0); return x; };
  const endOfWeek    = (d) => { const s = startOfWeek(d); const x = new Date(s); x.setDate(s.getDate()+6); x.setHours(23,59,59,999); return x; };
  const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
  const endOfMonth   = (date) => new Date(date.getFullYear(), date.getMonth()+1, 0);

  // Forzar tipo date
  desdeInp.type = "date";
  hastaInp.type = "date";

  function refreshUI() {
    const kind = tipoSel.value;
    const period = periodoSel.value;

    // Catálogos sin fechas: operadores/empresas
    const isCatalog = (kind === "operadores" || kind === "empresas");
    // Reporte nuevo requiere fechas
    const needsDates = (kind === "cargas" || kind === "descargas" || kind === "empresas_viajes");

    desdeInp.style.display = needsDates ? "" : "none";
    hastaInp.style.display = needsDates ? "" : "none";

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
    const d = parseDate(desdeInp.value) || new Date();
    if (period === "week") {
      desdeInp.value = fmt(startOfWeek(d));
      hastaInp.value = fmt(endOfWeek(d));
    } else if (period === "month") {
      desdeInp.value = fmt(startOfMonth(d));
      hastaInp.value = fmt(endOfMonth(d));
    }
  });

  tipoSel.addEventListener("change", refreshUI);
  periodoSel.addEventListener("change", refreshUI);
  refreshUI();

  // ===== URL builder =====
  function buildUrl(kind, d1, d2) {
    if (kind === "operadores")  return `${API}/reportes/operadores/pdf`;
    if (kind === "empresas")    return `${API}/reportes/empresas/pdf`;
    if (kind === "empresas_viajes") {
      const p = new URLSearchParams();
      p.set("period", "custom");
      p.set("from", d1);
      p.set("to", d2);
      return `${API}/reportes/empresas/viajes/pdf?${p.toString()}`;
    }
    // cargas/descargas
    const p = new URLSearchParams();
    p.set("period", "custom"); p.set("from", d1); p.set("to", d2);
    return `${API}/reportes/${kind}/pdf?${p.toString()}`;
  }

  // ===== Acción =====
  genBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    const kind = tipoSel.value;

    if (kind === "operadores" || kind === "empresas") {
      await fetchPdfAndOpen(buildUrl(kind, "", ""));
      return;
    }

    let from = toYMD(desdeInp.value);
    let to   = (hastaInp.style.display === "none") ? from : toYMD(hastaInp.value);
    if (!from) { alert("Selecciona la fecha (Desde)."); return; }
    if (!to) to = from;

    const period = periodoSel.value;
    if (period === "week")  { const d = parseDate(from)||new Date(); from = fmt(startOfWeek(d));  to = fmt(endOfWeek(d)); }
    if (period === "month") { const d = parseDate(from)||new Date(); from = fmt(startOfMonth(d)); to = fmt(endOfMonth(d)); }

    await fetchPdfAndOpen(buildUrl(kind, from, to));
  });
})();
