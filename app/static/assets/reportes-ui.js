// Reportes UI - ANFERMEX
// Activa calendarios por periodo y dispara los endpoints de PDF.

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Controles del panel "Reportes"
  const tipoSel   = $("#tipoReporte");
  const periodoSel= $("#periodoReporte");
  const desdeInp  = $("#desdeReporte");
  const hastaInp  = $("#hastaReporte");
  const genBtn    = $("#btnGenerarReporte");

  // Si el panel no está en este HTML, salimos sin romper nada
  if (!tipoSel || !periodoSel || !desdeInp || !hastaInp || !genBtn) return;

  // --- Helpers de fechas ---
  const fmt = (d) => d.toISOString().slice(0,10);
  const parseDate = (str) => {
    // str: 'YYYY-MM-DD' o 'dd/mm/aaaa'
    if (!str) return null;
    if (str.includes("-")) return new Date(str + "T00:00:00");
    const [dd, mm, aa] = str.split("/");
    if (!aa || !mm || !dd) return null;
    return new Date(`${aa}-${mm}-${dd}T00:00:00`);
  };
  const toYMD = (str) => { const d = parseDate(str); return d ? fmt(d) : ""; };

  const startOfWeek = (d) => {
    const x = new Date(d);
    const day = x.getDay(); // 0=Dom
    const diff = (day + 6) % 7; // Lunes = 0
    x.setDate(x.getDate() - diff);
    x.setHours(0,0,0,0);
    return x;
  };
  const endOfWeek = (d) => {
    const s = startOfWeek(d);
    const x = new Date(s);
    x.setDate(s.getDate() + 6);
    x.setHours(23,59,59,999);
    return x;
  };
  const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
  const endOfMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0);

  // Forzamos type="date" para que salga calendario (si el HTML tenía texto)
  desdeInp.type = "date";
  hastaInp.type = "date";

  // UI: mostrar/ocultar inputs según tipo/periodo
  function refreshUI() {
    const kind   = tipoSel.value;         // cargas | descargas | operadores | empresas
    const period = periodoSel.value;      // today | week | month | custom

    // Para Operadores/Empresas ocultamos fechas
    if (kind === "operadores" || kind === "empresas") {
      desdeInp.closest(".filters")?.classList.remove("show-dates");
      desdeInp.style.display = "none";
      hastaInp.style.display = "none";
      return;
    }

    // Para cargas/descargas mostramos fechas según periodo
    desdeInp.style.display = "";
    hastaInp.style.display = "";

    const today = new Date();

    if (period === "today") {
      // Solo 1 fecha (usamos "desde" y ocultamos "hasta")
      desdeInp.value = fmt(today);
      hastaInp.value = fmt(today);
      hastaInp.style.display = "none";
    } else if (period === "week") {
      const s = startOfWeek(today);
      const e = endOfWeek(today);
      desdeInp.value = fmt(s);
      hastaInp.value = fmt(e);
      hastaInp.style.display = "";
    } else if (period === "month") {
      const s = startOfMonth(today);
      const e = endOfMonth(today);
      desdeInp.value = fmt(s);
      hastaInp.value = fmt(e);
      hastaInp.style.display = "";
    } else {
      // custom
      desdeInp.value = fmt(today);
      hastaInp.value = fmt(today);
      hastaInp.style.display = "";
    }
  }

  // Si el usuario cambia "desde" en semanal, recalculamos el fin de semana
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

  // Eventos UI
  tipoSel.addEventListener("change", refreshUI);
  periodoSel.addEventListener("change", refreshUI);

  // Inicial
  refreshUI();

  // Construir URL de PDF
  function buildUrl(kind, period, d1, d2) {
    // Operadores/Empresas → sin fechas
    if (kind === "operadores" || kind === "empresas") {
      return `/api/reportes/${kind}/pdf`;
    }
    // Cargas/Descargas → periodo + from/to
    const p = new URLSearchParams();
    p.set("period", "custom"); // siempre enviamos custom con from/to
    p.set("from", d1);
    p.set("to", d2);
    return `/api/reportes/${kind}/pdf?${p.toString()}`;
  }

  // Acción: generar PDF
  genBtn.addEventListener("click", (e) => {
    e.preventDefault();

    const kind   = tipoSel.value;          // cargas | descargas | operadores | empresas
    const period = periodoSel.value;       // today | week | month | custom

    // Validaciones y cálculo de fechas
    if (kind === "operadores" || kind === "empresas") {
      // Catálogos: sin fechas
      const url = buildUrl(kind, period, "", "");
      window.open(url, "_blank");
      return;
    }

    // Cargas/Descargas con fechas
    let from = toYMD(desdeInp.value);
    let to   = hastaInp.style.display === "none" ? from : toYMD(hastaInp.value);

    if (!from) {
      alert("Selecciona la fecha (Desde).");
      return;
    }
    if (!to) {
      to = from;
    }

    // Normalizamos según periodo por si el usuario tocó manualmente
    if (period === "week") {
      const d = parseDate(from) || new Date();
      from = fmt(startOfWeek(d));
      to   = fmt(endOfWeek(d));
    } else if (period === "month") {
      const d = parseDate(from) || new Date();
      from = fmt(startOfMonth(d));
      to   = fmt(endOfMonth(d));
    }

    // Enviar
    const url = buildUrl(kind, period, from, to);
    window.open(url, "_blank");
  });

})();
