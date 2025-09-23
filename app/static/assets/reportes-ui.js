// Reportes UI - ANFERMEX v1.2 (operadores por empresa)
(() => {
  // API base segura (igual que en app.js / dashboard)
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

  // nuevo: selector de empresa (si no existe, lo creamos en caliente)
  let empresaWrap = document.getElementById("repEmpWrap");
  if (!empresaWrap && $("#periodoReporte")?.parentElement) {
    empresaWrap = document.createElement("span");
    empresaWrap.id = "repEmpWrap";
    empresaWrap.style.display = "none";
    empresaWrap.style.gap = "8px";
    empresaWrap.style.alignItems = "center";
    empresaWrap.innerHTML = `
      <label style="opacity:.8">Empresa:</label>
      <select id="repEmpresa">
        <option value="">— Todas —</option>
      </select>
    `;
    $("#periodoReporte").parentElement.appendChild(empresaWrap);
  }
  const empresaSel = $("#repEmpresa");

  if (!tipoSel || !periodoSel || !desdeInp || !hastaInp || !genBtn) return;

  // ------- Helpers fechas -------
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

  // Forzar calendario
  desdeInp.type = "date";
  hastaInp.type = "date";

  // ------- Cargar empresas para el combo -------
  async function loadEmpresas() {
    try {
      const res = await fetch(`${API}/empresas`, {
        headers: { "Content-Type": "application/json",
                   "Authorization": localStorage.getItem("token") ? `Bearer ${localStorage.getItem("token")}` : "" }
      });
      const data = await res.json();
      const items = Array.isArray(data?.items) ? data.items : [];
      empresaSel.innerHTML = `<option value="">— Todas —</option>` +
        items.map(e => `<option value="${e.id||e.id_empresa}">${e.nombre||e.empresa||e.razon_social}</option>`).join("");
    } catch {
      // en error, dejamos solo "todas"
      empresaSel.innerHTML = `<option value="">— Todas —</option>`;
    }
  }

  function showEmpresaSelector(show) {
    if (!empresaWrap) return;
    empresaWrap.style.display = show ? "inline-flex" : "none";
    if (show && empresaSel && empresaSel.options.length <= 1) {
      loadEmpresas();
    }
  }

  function refreshUI() {
    const kind   = tipoSel.value;
    const period = periodoSel.value;

    // operadores / empresas NO usan fechas
    if (kind === "operadores" || kind === "empresas") {
      desdeInp.style.display = "none";
      hastaInp.style.display = "none";
    } else {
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
      } else { // custom
        desdeInp.value = fmt(today);
        hastaInp.value = fmt(today);
        hastaInp.style.display = "";
      }
    }

    // mostrar selector de empresa SOLO si es operadores
    showEmpresaSelector(kind === "operadores");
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

  function buildUrl(kind, d1, d2, empresaId) {
    if (kind === "operadores") {
      const p = new URLSearchParams();
      if (empresaId) p.set("empresa_id", String(empresaId));
      return `${API}/reportes/operadores/pdf?${p.toString()}`;
    }
    if (kind === "empresas") {
      return `${API}/reportes/empresas/pdf`;
    }
    const p = new URLSearchParams();
    p.set("period", "custom");
    p.set("from", d1);
    p.set("to", d2);
    return `${API}/reportes/${kind}/pdf?${p.toString()}`;
  }

  genBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const kind   = tipoSel.value;
    const period = periodoSel.value;

    if (kind === "operadores") {
      const empresaId = empresaSel?.value || "";
      const url = buildUrl(kind, "", "", empresaId);
      window.open(url, "_blank");
      return;
    }

    if (kind === "empresas") {
      const url = buildUrl(kind, "", "", "");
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

    const url = buildUrl(kind, from, to, "");
    window.open(url, "_blank");
  });
})();
