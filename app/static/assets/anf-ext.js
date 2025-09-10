// ANFEXT — Add-on NO invasivo: autorrelleno de Descargas + pistola HID.
// No modifica tu app existente, ni estilos. Si no encuentra campos, no hace nada.

(function () {
  // ====== Config mínima (ajusta si tus IDs/names son otros) ======
  const SEL = {
    idCarga: [
      "#alta-descarga-idcarga",
      'input[name="id_carga"]',
      "#idCarga",
      'input[name="idCarga"]',
    ],
    fechaDescarga: [
      "#alta-descarga-fecha",
      'input[name="fecha_descarga"]',
      "#fechaDescarga",
      'input[name="fecha"]',
    ],
    ticketG1: [
      "#alta-descarga-ticket1",
      'input[name="ticket_g1"]',
      "#ticketG1",
      'input[name="ticket1"]',
    ],
    ticketG2: [
      "#alta-descarga-ticket2",
      'input[name="ticket_g2"]',
      "#ticketG2",
      'input[name="ticket2"]',
    ],
    // Opcional: algún span/div donde quieras mostrar un hint del folio:
    folioHint: ["#folioDescargaHint", ".folio-descarga-hint"],
  };

  // Si tu API requiere token en Authorization, ANFEXT lo intenta leer de localStorage:
  const TOKEN_KEYS = ["anf_token", "token", "access_token"]; // no intrusivo
  function getToken() {
    try {
      for (const k of TOKEN_KEYS) {
        const v = localStorage.getItem(k);
        if (v) return v;
      }
    } catch {}
    return "";
  }

  // ====== Helpers ======
  const $ = (s, r = document) => r.querySelector(s);
  function first(selList) {
    for (const s of selList) {
      const el = $(s);
      if (el) return el;
    }
    return null;
  }
  // Usa tu toast si existe; si no, solo log.
  function toast(msg) {
    if (typeof window.toast === "function") {
      try { window.toast(msg, "info", 1500); } catch {}
    } else {
      console.log("[ANFEXT]", msg);
    }
  }

  // ====== 1) Autorrelleno por ID de Carga ======
  async function autorrellenoPorIdCarga() {
    const idEl = first(SEL.idCarga);
    if (!idEl) return;
    const idVal = String(idEl.value || "").trim();
    if (!/^\d+$/.test(idVal)) return;

    const headers = { "Accept": "application/json" };
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      const res = await fetch(`/api/cargas/${encodeURIComponent(idVal)}`, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const r = await res.json();

      const fechaEl = first(SEL.fechaDescarga);
      if (fechaEl && r.fecha) fechaEl.value = String(r.fecha).slice(0, 10);

      const t1 = first(SEL.ticketG1);
      const t2 = first(SEL.ticketG2);
      if (t1) t1.placeholder = `Folio ${r.folio || ""} • ${r.operador || ""}`;
      if (t2) t2.placeholder = `Destino ${r.destino || ""}`;

      const hint = first(SEL.folioHint);
      if (hint) hint.textContent = `Folio ${r.folio || "-"}` + (r.operador ? ` — ${r.operador}` : "");

      toast("Autorrelleno listo");
    } catch (e) {
      console.warn("[ANFEXT] autorrelleno error:", e);
      // Silencioso para no romper tu UX.
    }
  }

  function bindAutorrelleno() {
    const idEl = first(SEL.idCarga);
    if (!idEl) return;
    idEl.addEventListener("change", autorrellenoPorIdCarga);
    idEl.addEventListener("blur", autorrellenoPorIdCarga);
  }

  // ====== 2) Pistola láser (HID) para Tickets ======
  // F9 → foco Ticket G1; F10 → foco Ticket G2; Enter → limpia a dígitos.
  let scanTarget = "g1";
  function setScanTarget(t) {
    scanTarget = t;
    const t1 = first(SEL.ticketG1);
    const t2 = first(SEL.ticketG2);
    if (t === "g1" && t1) t1.focus();
    if (t === "g2" && t2) t2.focus();
    toast(`Escáner → Ticket ${t.toUpperCase()}`);
  }

  function attachScanFilter(input) {
    if (!input) return;
    let last = 0, buf = "";
    input.addEventListener("keydown", (e) => {
      const now = performance.now();
      const isFast = now - last < 12; // burst típico de escáner
      last = now;

      if (isFast && e.key.length === 1) { // carácter imprimible
        buf += e.key;
        e.preventDefault();
        return;
      }
      if (e.key === "Enter") {
        const raw = (buf || e.target.value || "").toString();
        e.target.value = raw.replace(/\D+/g, ""); // deja solo dígitos
        buf = "";
        toast("Código capturado");
      }
    });
  }

  function bindScanner() {
    const t1 = first(SEL.ticketG1);
    const t2 = first(SEL.ticketG2);
    attachScanFilter(t1);
    attachScanFilter(t2);

    document.addEventListener("keydown", (ev) => {
      if (ev.key === "F9")  { ev.preventDefault(); setScanTarget("g1"); }
      if (ev.key === "F10") { ev.preventDefault(); setScanTarget("g2"); }
    });

    // Arranque por defecto (si existe G1, apunta ahí)
    setTimeout(() => setScanTarget(t1 ? "g1" : "g2"), 250);
  }

  // ====== INIT ======
  function init() {
    bindAutorrelleno();
    bindScanner();
  }
  document.addEventListener("DOMContentLoaded", init);
})();
