// Reportes UI - ANFERMEX v1.2 (admin)
// - Pasa Authorization con fetch -> Blob para abrir PDF
// - Filtro "Operadores por empresa"
// - Períodos para Cargas/Descargas y sin fechas para catálogos

(() => {
  // ===== API base (segura) =====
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

  // ===== Helpers =====
  const $ = (s, r = document) => r.querySelector(s);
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
      // Limpieza después de un tiempo
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (e) {
      alert("Error de red al generar el PDF: " + (e?.message || e));
    }
  }

  // ===== Controles del panel =====
  const tipoSel    = $("#tipoReporte");
  const periodoSel = $("#periodoReporte");
  const desdeInp   = $("#desdeReporte");
  const hastaInp   = $("#hastaReporte");
  const genBtn     = $("#btnGenerarReporte");

  if (!tipoSel || !periodoSel || !desdeInp || !hastaInp || !genBtn) return;

  // Insertar dinámicamente el selector de empresa (solo para Operadores)
  let empresaWrap = null;
  let empresaSel  = null;

  function ensureEmpresaSelect() {
    if (empresaWrap) return;
    const filters = tipoSel.closest(".filters") || $("#tipoReporte").parentElement;
    empresaWrap = document.createElement("span");
    empresaWrap.style.display = "none";
    empresaWrap.style.alignItems = "center";
    empresaWrap.style.gap = "6px";
    empresaWrap.innerHTML = `
      <label for="repEmpresaSel" style="opacity:.8">Empresa:</label>
      <select id="repEmpresaSel" style="padding:8px 10px;border-radius:10px;border:1px solid #26344a;background:#0f1928;color:#e8f0ff;min-width:220px"></select>
    `;
    filters.insertBefore(empresaWrap, genBtn);
    empresaSel = $("#repEmpresaSel");
  }

  async function loadEmpresasIntoSelect() {
    ensureEmpresaSelect();
    if (!empresaSel) return;
    empresaSel.innerHTML = `<option value="">Todas</option>`;
    try {
      const res = await fetch(`${API}/empresas`, { headers: { ...authHeaders() } });
      const data = await res.json().catch(() => ({}));
      const items = Array.isArray(data?.items) ? data.items : [];
      for (const e of items) {
        const id = e.id ?? e.id_empresa;
        const name = e.nombre ?? e.empresa ?? e.razon_social ?? String(id);
        if (id != null) {
          const opt = document.createElement("option");
          opt.value = String(id);
          opt.textContent = name;
          empresaSel.appendChild(opt);
        }
      }
    } catch {
      // Si falla, dejamos solo "Todas"
    }
  }

  // ===== Fecha helpers =====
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

  // Forzar calendario
  desdeInp.type = "date";
  hastaInp.type = "date";

  function refreshUI() {
    const kind = tipoSel.value;
    const period = periodoSel.value;

    // Mostrar/ocultar fechas
    const isCatalog = (kind === "operadores" || kind === "empresas");
    desdeInp.style.display = isCatalog ? "none" : "";
    hastaInp.style.display = isCatalog ? "none" : "";

    // Mostrar/ocultar selector de empresa (solo Operadores)
    ensureEmpresaSelect();
    if (empresaWrap) empresaWrap.style.display = (kind === "operadores") ? "inline-flex" : "none";
    if (kind === "operadores") loadEmpresasIntoSelect();

    if (isCatalog) return; // catálogos no usan fechas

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
    } else if (period === "month") {
      const d = parseDate(desdeInp.value) || new Date();
      desdeInp.value = fmt(startOfMonth(d));
      hastaInp.value = fmt(endOfMonth(d));
    }
  });

  tipoSel.addEventListener("change", refreshUI);
  periodoSel.addEventListener("change", refreshUI);
  refreshUI();

  // ===== URL builders =====
  function buildUrl(kind, d1, d2) {
    if (kind === "operadores") {
      // Catálogo de operadores (opcional empresa_id)
      const p = new URLSearchParams();
      if (empresaSel && empresaSel.value) p.set("empresa_id", empresaSel.value);
      const qs = p.toString();
      return `${API}/reportes/operadores/pdf` + (qs ? `?${qs}` : "");
    }
    if (kind === "empresas") {
      return `${API}/reportes/empresas/pdf`;
    }
    // Cargas / Descargas con periodo custom
    const p = new URLSearchParams();
    p.set("period", "custom");
    p.set("from", d1);
    p.set("to", d2);
    return `${API}/reportes/${kind}/pdf?${p.toString()}`;
  }

  // ===== Generar PDF =====
  genBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    const kind = tipoSel.value;
    const period = periodoSel.value;

    if (kind === "operadores" || kind === "empresas") {
      const url = buildUrl(kind, "", "");
      await fetchPdfAndOpen(url);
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
    await fetchPdfAndOpen(url);
  });
})();
