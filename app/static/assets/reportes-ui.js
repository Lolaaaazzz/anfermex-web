// /assets/reportes-ui.js
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const dlg = $("#dlgReportes");
  const btn = $("#btn-reportes");

  if (!btn || !dlg) return;

  // Helpers de fechas
  const fmt = (d) => d.toISOString().slice(0, 10);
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
  const startOfMonth = (y, m) => new Date(y, m, 1);
  const endOfMonth = (y, m) => new Date(y, m + 1, 0);

  // Controles
  const radios = $$('input[name="repTipo"]', dlg);
  const rowDia = $(".rep-row-dia", dlg);
  const rowSemana = $(".rep-row-semana", dlg);
  const rowMes = $(".rep-row-mes", dlg);
  const rowCustom = $(".rep-row-custom", dlg);

  const inDia = $("#repFechaDia", dlg);
  const inSemD = $("#repSemanaDesde", dlg);
  const inSemH = $("#repSemanaHasta", dlg);
  const inMes = $("#repMesCtrl", dlg);
  const inCusD = $("#repDesde", dlg);
  const inCusH = $("#repHasta", dlg);

  // Inicializa valores por defecto “hoy / semana actual / mes actual”
  const today = new Date();
  inDia.value = fmt(today);
  const sd = startOfWeek(today), sh = endOfWeek(today);
  inSemD.value = fmt(sd);
  inSemH.value = fmt(sh);
  inMes.value = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}`;
  inCusD.value = fmt(today);
  inCusH.value = fmt(today);

  function setMode(mode) {
    rowDia.classList.toggle("hide", mode !== "today");
    rowSemana.classList.toggle("hide", mode !== "week");
    rowMes.classList.toggle("hide", mode !== "month");
    rowCustom.classList.toggle("hide", mode !== "custom");
  }

  radios.forEach(r => {
    r.addEventListener("change", () => setMode(r.value));
  });
  setMode("today");

  function activeKind() {
    const current = $(".tabs .tab.active");
    const target = current?.dataset?.panelTarget || "cargas";
    return target; // "cargas" | "descargas" | "operadores" | "empresas"
  }

  function buildUrl(kind, mode, preview = false) {
    // Operadores / Empresas → sin fechas (catálogos)
    if (kind === "operadores" || kind === "empresas") {
      const base = `/api/reportes/${kind}/pdf`;
      return preview ? `${base}?debug=2` : base;
    }

    // Cargas / Descargas → con periodo
    let params = new URLSearchParams();
    let base = `/api/reportes/${kind}/pdf`;

    if (mode === "today") {
      params.set("period", "custom");
      const d = new Date(inDia.value);
      params.set("from", fmt(d));
      params.set("to", fmt(d));
    } else if (mode === "week") {
      params.set("period", "custom");
      params.set("from", inSemD.value);
      params.set("to", inSemH.value);
    } else if (mode === "month") {
      const [y, m] = inMes.value.split("-").map(Number);
      const d1 = startOfMonth(y, m-1);
      const d2 = endOfMonth(y, m-1);
      params.set("period", "custom");
      params.set("from", fmt(d1));
      params.set("to", fmt(d2));
    } else {
      params.set("period", "custom");
      params.set("from", inCusD.value);
      params.set("to", inCusH.value);
    }

    if (preview) params.set("debug", "2");
    return `${base}?${params.toString()}`;
  }

  // Abrir modal
  btn.addEventListener("click", () => {
    dlg.showModal();
  });

  // Botones del modal
  $("#repPreview", dlg)?.addEventListener("click", (e) => {
    e.preventDefault();
    const mode = radios.find(r => r.checked)?.value || "today";
    const url = buildUrl(activeKind(), mode, true);
    window.open(url, "_blank");
  });

  $("#repOk", dlg)?.addEventListener("click", (e) => {
    e.preventDefault();
    const mode = radios.find(r => r.checked)?.value || "today";
    const url = buildUrl(activeKind(), mode, false);
    window.open(url, "_blank");
    dlg.close();
  });
})();
