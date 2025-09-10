// ANFEXT — Add-on NO invasivo para autorrelleno y pistola HID.
// No modifica tu app.js, no cambia estilos, no altera tu login.

(function () {
  const ANFEXT = (window.ANFEXT = window.ANFEXT || {});
  const $  = (s, r = document) => r.querySelector(s);

  // --------- Selectores flexibles (no requieren cambios en tu HTML) ---------
  const SEL = {
    // Descargas
    idCarga: [
      "#alta-descarga-idcarga",
      "#idCarga",
      'input[name="id_carga"]',
      'input[name="idCarga"]'
    ],
    fechaDescarga: [
      "#alta-descarga-fecha",
      "#fechaDescarga",
      'input[name="fecha_descarga"]',
      'input[name="fecha"]'
    ],
    ticketG1: [
      "#alta-descarga-ticket1",
      "#ticketG1",
      'input[name="ticket_g1"]',
      'input[name="ticket1"]'
    ],
    ticketG2: [
      "#alta-descarga-ticket2",
      "#ticketG2",
      'input[name="ticket_g2"]',
      'input[name="ticket2"]'
    ],
    // (Opcional) si quieres mostrar algo del folio/destino como hint:
    folioHint: [
      "#folioDescargaHint",
      ".folio-descarga-hint"
    ]
  };

  function first(selList) {
    for (const s of selList) {
      const el = $(s);
      if (el) return el;
    }
    return null;
  }

  // --------- Toast mínimo no intrusivo (solo si no tienes uno) ---------
  function toast(msg) {
    // Si tu app ya tiene toast(), úsalo.
    if (typeof window.toast === "function") { window.toast(msg, "info", 1800); return; }
    // Fallback ligero: title+console, cero estilos.
    document.title = "✔ " + msg;
    console.log("[ANFEXT]", msg);
  }

  // ==================== 1) AUTORRELLENO POR ID CARGA ====================
  async function autorrellenoPorIdCarga() {
    const idCargaEl = first(SEL.idCarga);
    if (!idCargaEl) return;

    const idVal = String(idCargaEl.value || "").trim();
    if (!/^\d+$/.test(idVal)) return;

    try {
      const res = await fetch(`/api/cargas/${encodeURIComponent(idVal)}`, { headers: { "Accept": "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const r = await res.json();

      const fechaEl = first(SEL.fechaDescarga);
      if (fechaEl && r.fecha) {
        // Normaliza a YYYY-MM-DD si viene con tiempo
        const ymd = String(r.fecha).slice(0, 10);
        fechaEl.value = ymd;
      }

      const t1 = first(SEL.ticketG1);
      const t2 = first(SEL.ticketG2);
      if (t1) t1.placeholder = `Folio ${r.folio || ""} • ${r.operador || ""}`;
      if (t2) t2.placeholder = `Destino ${r.destino || ""}`;

      const hint = first(SEL.folioHint);
      if (hint) hint.textContent = `Folio ${r.folio || "-"} (${r.operador || "-"})`;

      toast("Autorrelleno listo");
    } catch (e) {
      console.warn("[ANFEXT] autorrelleno error:", e);
      // No mostramos error intrusivo; dejamos que tu app maneje lo suyo.
    }
  }

  function bindAutorrelleno() {
    const idCargaEl = first(SEL.idCarga);
    if (!idCargaEl) return;
    idCargaEl.addEventListener("change", autorrellenoPorIdCarga);
    idCargaEl.addEventListener("blur", autorrellenoPorIdCarga);
  }

  // ==================== 2) PISTOLA LÁSER (HID) ====================
  // F9 → enfoca Ticket G1, F10 → enfoca Ticket G2
  let scanTarget = "g1";

  function setScanTarget(t) {
    scanTarget = t;
    const t1 = first(SEL.ticketG1);
    const t2 = first(SEL.ticketG2);
    if (t === "g1" && t1) t1.focus();
    if (t === "g2" && t2) t2.focus();
    toast(`Escáner → Ticket ${t.toUpperCase()}`);
  }

  // Captura bursts de teclas muy rápidos (típicos de escáner) y limpia a dígitos al presionar Enter
  function attachScanFilter(input) {
    if (!input) return;
    let last = 0, buf = "";
    input.addEventListener("keydown", (e) => {
      const now = performance.now();
      const fast = now - last < 12; // ~ <12ms → escáner
      last = now;

      if (fast && e.key.length === 1) { // caracteres imprimibles
        buf += e.key;
        e.preventDefault();
        return;
      }
      if (e.key === "Enter") {
        const raw = (buf || e.target.value || "").toString();
        const onlyDigits = raw.replace(/\D+/g, "");
        e.target.value = onlyDigits;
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

    // Hotkeys globales (no consumen si no estás en estos campos)
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "F9")  { ev.preventDefault(); setScanTarget("g1"); }
      if (ev.key === "F10") { ev.preventDefault(); setScanTarget("g2"); }
    });

    // Por defecto apunta a G1 si existe
    setTimeout(() => setScanTarget(t1 ? "g1" : "g2"), 300);
  }

  // ==================== INIT ====================
  function init() {
    bindAutorrelleno();
    bindScanner();
  }
  document.addEventListener("DOMContentLoaded", init);
})();
