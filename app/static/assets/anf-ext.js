// ANFEXT v2 — Parche no invasivo: Autorrelleno Descargas + Totales + Operador en Cargas + Fix botones.
// No cambia tu estilo ni tu flujo. Si no encuentra campos, no hace nada.

(function () {
  // ========= Selectores "tolerantes" (ajústalos si usas otros IDs/names) =========
  const SEL = {
    // ----- Descargas (form crear/editar) -----
    d_idCarga:  ["#alta-descarga-idcarga", 'input[name="id_carga"]', "#idCarga", 'input[name="idCarga"]'],
    d_folio:    ['input[name="folio"]', "#folioDescarga", "#desc-folio"],
    d_fecha:    ["#alta-descarga-fecha", 'input[name="fecha_descarga"]', "#fechaDescarga", 'input[name="fecha"]'],
    d_hora:     ['input[name="hora_descarga"]', "#horaDescarga", 'input[name="hora"]'],
    d_operador: ['input[name="operador"]', "#desc-operador", ".desc-operador"],
    d_m3mina:   ['input[name="m3_mina"]', "#m3_mina", ".m3-mina"],
    d_m3g1:     ["#alta-descarga-m3g1", 'input[name="m3_g1"]', "#m3_g1"],
    d_m3g2:     ["#alta-descarga-m3g2", 'input[name="m3_g2"]', "#m3_g2"],
    d_total:    ['input[name="total"]', "#totalDescarga", ".total-descarga"],
    d_dif:      ['input[name="dif"]', "#difDescarga", ".dif-descarga"],
    d_ticket1:  ["#alta-descarga-ticket1", 'input[name="ticket_g1"]', "#ticketG1", 'input[name="ticket1"]'],
    d_ticket2:  ["#alta-descarga-ticket2", 'input[name="ticket_g2"]', "#ticketG2", 'input[name="ticket2"]'],
    d_destino:  ['input[name="destino"]', "#desc-destino", ".desc-destino"],
    // Botón(es) de “escanear” adyacentes a tickets
    d_scanBtn1: ['[data-scan="g1"]', ".scan-g1", "#scanG1"],
    d_scanBtn2: ['[data-scan="g2"]', ".scan-g2", "#scanG2"],

    // Tabla descargas (para Editar/Eliminar)
    d_table:    ["#tabla-descargas", ".tabla-descargas", 'table[data-kind="descargas"]'],

    // ----- Cargas (form crear/editar) -----
    c_idOper:   ['#id_operador', 'input[name="id_operador"]', "#alta-carga-idoperador"],
    c_operador: ['#operador', 'input[name="operador"]', "#alta-carga-operador"],
    c_tracto:   ['#tracto', 'input[name="placas_tracto"]', 'input[name="placas_tractocamion"]'],
    c_g1:       ['#gondola1', 'input[name="gondola1"]', 'input[name="placas_gondola1"]'],
    c_g2:       ['#gondola2', 'input[name="gondola2"]', 'input[name="placas_gondola2"]'],
  };

  // ===== Helpers =====
  const $ = (s, r = document) => r.querySelector(s);
  function first(list) { for (const s of list) { const el = $(s); if (el) return el; } return null; }
  function setVal(el, v) { if (!el) return; if ("value" in el) el.value = v ?? ""; else el.textContent = v ?? ""; }
  function num(x) { const n = parseFloat(String(x).replace(",", ".")); return isNaN(n) ? 0 : n; }
  function getToken() { try { return localStorage.getItem("anf_token") || localStorage.getItem("token") || localStorage.getItem("access_token") || ""; } catch { return ""; } }
  function toast(msg) { if (typeof window.toast === "function") try { window.toast(msg, "info", 1400); } catch {} }

  // ===== 1) Autorrelleno por ID Carga (Descargas) =====
  async function fetchCarga(idCarga) {
    const headers = { "Accept": "application/json" };
    const t = getToken(); if (t) headers["Authorization"] = `Bearer ${t}`;
    const res = await fetch(`/api/cargas/${encodeURIComponent(idCarga)}`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function autorrellenoDescargas() {
    const idEl = first(SEL.d_idCarga); if (!idEl) return;
    const id = String(idEl.value || "").trim(); if (!/^\d+$/.test(id)) return;
    try {
      const r = await fetchCarga(id);
      // Mapear a tu UI
      setVal(first(SEL.d_folio), r.folio ?? "");
      setVal(first(SEL.d_fecha), (r.fecha || "").slice(0, 10));
      setVal(first(SEL.d_operador), r.operador ?? "");
      setVal(first(SEL.d_m3mina), r.m3_cargados ?? r.m3 ?? r.m3_mina ?? "");
      setVal(first(SEL.d_destino), r.destino ?? "");
      // Hora: si te llega algo tipo "HHMMSS" en r.hora/r.hora_carga, formatea HH:MM:SS
      const rawHora = r.hora || r.hora_carga || r.time || "";
      if (rawHora) {
        const s = String(rawHora).padStart(6, "0");
        setVal(first(SEL.d_hora), `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`);
      }
      toast("Autorrelleno listo");
      recomputeTotales(); // por si ya hay G1/G2 cargados
    } catch (e) {
      console.warn("[ANFEXT] autorrelleno:", e);
    }
  }

  // ===== 2) TOTAL y DIF en vivo (Descargas) =====
  function recomputeTotales() {
    const g1 = num(first(SEL.d_m3g1)?.value);
    const g2 = num(first(SEL.d_m3g2)?.value);
    const mina = num(first(SEL.d_m3mina)?.value);
    const total = +(g1 + g2).toFixed(2);
    const dif   = +(total - mina).toFixed(2);
    setVal(first(SEL.d_total), total);
    setVal(first(SEL.d_dif), dif);
    // Si tus totales son spans, ya quedan; si son inputs, también.
  }

  function bindTotales() {
    const g1 = first(SEL.d_m3g1), g2 = first(SEL.d_m3g2);
    g1 && g1.addEventListener("input", recomputeTotales);
    g2 && g2.addEventListener("input", recomputeTotales);
  }

  // ===== 3) Pistola láser (HID) en Tickets =====
  let scanTarget = "g1";
  function setScan(t) {
    scanTarget = t;
    const el = (t === "g1") ? first(SEL.d_ticket1) : first(SEL.d_ticket2);
    el && el.focus();
    toast(`Escáner → Ticket ${t.toUpperCase()}`);
  }
  function attachScanFilter(input) {
    if (!input) return;
    let last = 0, buf = "";
    input.addEventListener("keydown", (e) => {
      const now = performance.now();
      const fast = now - last < 12; last = now;
      if (fast && e.key.length === 1) { buf += e.key; e.preventDefault(); return; }
      if (e.key === "Enter") {
        const raw = (buf || e.target.value || "").toString();
        e.target.value = raw.replace(/\D+/g, "");
        buf = "";
        toast("Código capturado");
      }
    });
  }
  function bindScanner() {
    attachScanFilter(first(SEL.d_ticket1));
    attachScanFilter(first(SEL.d_ticket2));
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "F9")  { ev.preventDefault(); setScan("g1"); }
      if (ev.key === "F10") { ev.preventDefault(); setScan("g2"); }
    });
    // Cambiar texto del botón y quitar emoji “cámara” si existe:
    const b1 = first(SEL.d_scanBtn1), b2 = first(SEL.d_scanBtn2);
    [b1, b2].forEach(b => {
      if (b) {
        b.textContent = "Escanear";
        b.classList.add("anf-scan-btn");
        b.removeAttribute("aria-label");
      }
    });
  }

  // ===== 4) Operador en Cargas: autocompletar por ID o “N - Nombre” =====
  async function fetchOper(id) {
    const headers = { "Accept": "application/json" };
    const t = getToken(); if (t) headers["Authorization"] = `Bearer ${t}`;
    const res = await fetch(`/api/operadores/${encodeURIComponent(id)}`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function rellenarOperadorPorId() {
    const idEl = first(SEL.c_idOper); if (!idEl) return;
    const id = String(idEl.value || "").trim(); if (!/^\d+$/.test(id)) return;
    try {
      const r = await fetchOper(id);
      setVal(first(SEL.c_operador), r.nombre_operador || r.nombre || `${id} -`);
      setVal(first(SEL.c_tracto), r.placas_tractocamion || r.placas_tracto || "");
      setVal(first(SEL.c_g1), r.placas_gondola1 || "");
      setVal(first(SEL.c_g2), r.placas_gondola2 || "");
      toast("Operador cargado");
    } catch (e) {
      console.warn("[ANFEXT] operador:", e);
    }
  }

  function detectarIdEnCampoOperador() {
    const opEl = first(SEL.c_operador); const idEl = first(SEL.c_idOper);
    if (!opEl || !idEl) return;
    const m = String(opEl.value || "").match(/^\s*(\d+)\s*-\s*/);
    if (m && !idEl.value) { idEl.value = m[1]; rellenarOperadorPorId(); }
  }

  function bindCargasOperador() {
    const idEl = first(SEL.c_idOper); const opEl = first(SEL.c_operador);
    idEl && idEl.addEventListener("change", rellenarOperadorPorId);
    idEl && idEl.addEventListener("blur",   rellenarOperadorPorId);
    opEl && opEl.addEventListener("blur", detectarIdEnCampoOperador);
    // También intenta una vez al cargar (útil en "Editar carga")
    setTimeout(detectarIdEnCampoOperador, 300);
  }

  // ===== 5) Botones Editar/Eliminar en tabla Descargas (delegation suave) =====
  function bindTablaDescargas() {
    const table = first(SEL.d_table);
    if (!table) return;
    table.addEventListener("click", async (ev) => {
      const t = ev.target.closest("button, a");
      if (!t) return;

      // Si tu app ya define onclick/handlers, respetamos: no hacemos nada.
      if (t.hasAttribute("onclick")) return;
      if (t._anfHandled) return;

      const label = (t.textContent || "").toLowerCase().trim();
      const id = t.dataset?.id || t.getAttribute("data-id") || t.closest("[data-id]")?.getAttribute("data-id");

      if (!id) return;

      // Eliminar
      if (label.includes("eliminar") || t.className.toLowerCase().includes("eliminar")) {
        t._anfHandled = true;
        if (!confirm("¿Eliminar esta descarga?")) return;
        try {
          const headers = { "Accept": "application/json" };
          const tok = getToken(); if (tok) headers["Authorization"] = `Bearer ${tok}`;
          const res = await fetch(`/api/descargas/${encodeURIComponent(id)}`, { method: "DELETE", headers });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const row = t.closest("tr"); row && row.remove();
          toast("Descarga eliminada");
        } catch (e) {
          alert("No se pudo eliminar: " + e.message);
        }
        return;
      }

      // Editar (fallback): si no hay handler, intenta llenar el modal actual con datos de la fila
      if (label.includes("editar") || t.className.toLowerCase().includes("editar")) {
        t._anfHandled = true;
        try {
          // Busca celdas útiles en la fila para precargar form (IDs opcionales)
          const tr = t.closest("tr"); if (!tr) return;
          const idCarga = tr.querySelector('[data-col="id_carga"]')?.textContent?.trim();
          const g1 = tr.querySelector('[data-col="m3_g1"]')?.textContent?.trim();
          const g2 = tr.querySelector('[data-col="m3_g2"]')?.textContent?.trim();
          setVal(first(SEL.d_idCarga), idCarga || first(SEL.d_idCarga)?.value);
          setVal(first(SEL.d_m3g1), g1 || "");
          setVal(first(SEL.d_m3g2), g2 || "");
          autorrellenoDescargas();
          recomputeTotales();
          toast("Editando descarga (precarga rápida)");
          // Si tu app abre un modal propio, deja que su listener lo haga. Aquí no forzamos nada.
        } catch {}
      }
    }, true);
  }

  // ===== INIT =====
  function init() {
    // Descargas
    const idCE = first(SEL.d_idCarga);
    if (idCE) {
      idCE.addEventListener("change", autorrellenoDescargas);
      idCE.addEventListener("blur",   autorrellenoDescargas);
    }
    bindTotales();
    bindScanner();
    bindTablaDescargas();

    // Cargas
    bindCargasOperador();

    // Recalcula totales si ya hay valores
    setTimeout(recomputeTotales, 200);
  }
  document.addEventListener("DOMContentLoaded", init);
})();