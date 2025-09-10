// ANFEXT v3 — Add-on NO invasivo para tu dashboard.
// - Descargas: autorrelleno por ID de Carga (folio, fecha, operador, m3 mina, destino, hora*)
// - Descargas: TOTAL (=G1+G2) y DIF (=TOTAL - m3 mina) en vivo
// - Descargas: pistola HID (F9->G1, F10->G2; Enter limpia a dígitos)
// - Cargas: al poner ID Operador o escribir "N - Nombre", autocompleta datos del operador
// * La hora se llena si el backend la expone en: hora | hora_carga | time (HHMMSS/HHMM/segundos)
// No modifica estilos ni estructura, solo “escucha” tus inputs.

(function () {
  // ========= Selectores tolerantes (ajusta si tus campos tienen nombres distintos) =========
  const SEL = {
    // ----- Descargas (crear/editar) -----
    d_idCarga : ["#alta-descarga-idcarga", 'input[name="id_carga"]'],
    d_folio   : ['#desc-folio', 'input[name="folio"]'],
    d_fecha   : ["#alta-descarga-fecha", 'input[name="fecha_descarga"]'],
    d_hora    : ['#horaDescarga','input[name="hora_descarga"]','input[name="hora"]'],
    d_operador: ['#desc-operador','input[name="operador"]','.desc-operador'],
    d_m3mina  : ['#m3_mina','input[name="m3_mina"]', '.m3-mina'],
    d_m3g1    : ["#alta-descarga-m3g1", 'input[name="m3_g1"]', '#m3_g1'],
    d_m3g2    : ["#alta-descarga-m3g2", 'input[name="m3_g2"]', '#m3_g2'],
    d_total   : ['#totalDescarga','input[name="total"]','.total-descarga'],
    d_dif     : ['#difDescarga','input[name="dif"]','.dif-descarga'],
    d_ticket1 : ["#alta-descarga-ticket1", 'input[name="ticket_g1"]', '#ticketG1'],
    d_ticket2 : ["#alta-descarga-ticket2", 'input[name="ticket_g2"]', '#ticketG2'],
    d_destino : ['#desc-destino','input[name="destino"]','.desc-destino'],
    // Botón textual “Escanear” (si lo tienes, lo dejamos; si no, no pasa nada)
    d_scanBtn1: ['[data-scan="g1"]', '.scan-g1', '#scanG1'],
    d_scanBtn2: ['[data-scan="g2"]', '.scan-g2', '#scanG2'],

    // ----- Cargas (crear/editar) -----
    c_idOper  : ['#id_operador','input[name="id_operador"]'],
    c_operador: ['#operador','input[name="operador"]'],
    c_tracto  : ['#tracto','input[name="placas_tracto"]','input[name="placas_tractocamion"]'],
    c_g1      : ['#gondola1','input[name="placas_gondola1"]'],
    c_g2      : ['#gondola2','input[name="placas_gondola2"]'],
  };

  // ========= Helpers =========
  const $ = (s, r=document) => r.querySelector(s);
  function first(list){ for (const s of list){ const el=$(s); if (el) return el; } return null; }
  function setVal(el, v){
    if (!el) return;
    // Si el control es input/select/textarea => value; de lo contrario => textContent
    if ("value" in el) el.value = (v ?? "");
    else el.textContent = (v ?? "");
  }
  function getVal(el){ return el ? (("value" in el) ? el.value : el.textContent) : ""; }
  function num(x){ const n = parseFloat(String(x ?? "").replace(",", ".")); return isNaN(n) ? 0 : n; }
  function getToken(){
    try {
      return localStorage.getItem("anf_token")
          || localStorage.getItem("token")
          || localStorage.getItem("access_token")
          || "";
    } catch { return ""; }
  }
  function toast(msg){
    if (typeof window.toast === "function") {
      try { window.toast(msg, "info", 1200); } catch {}
    }
  }

  // ========= Descargas: autorrelleno por ID Carga =========
  async function fetchCarga(id){
    const headers = {"Accept":"application/json"};
    const t = getToken(); if (t) headers["Authorization"] = `Bearer ${t}`;
    const res = await fetch(`/api/cargas/${encodeURIComponent(id)}`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  function formatHora(raw){
    if (!raw && raw !== 0) return "";
    const s = String(raw).replace(/\D/g, "");
    if (s.length >= 6) return `${s.slice(0,2)}:${s.slice(2,4)}:${s.slice(4,6)}`;
    if (s.length === 4) return `${s.slice(0,2)}:${s.slice(2,4)}:00`;
    if (s.length <= 2) return `00:00:${s.padStart(2,"0")}`;
    return s;
  }

  async function autorrellenoDesc(){
    const idEl = first(SEL.d_idCarga); if (!idEl) return;
    const id = String(getVal(idEl)).trim(); if (!/^\d+$/.test(id)) return;

    try {
      const r = await fetchCarga(id);
      setVal(first(SEL.d_folio), r.folio ?? "");
      setVal(first(SEL.d_fecha), (r.fecha || "").slice(0,10));
      setVal(first(SEL.d_operador), r.operador ?? "");
      setVal(first(SEL.d_m3mina), r.m3_cargados ?? r.m3 ?? r.m3_mina ?? "");
      setVal(first(SEL.d_destino), r.destino ?? "");
      const h = r.hora ?? r.hora_carga ?? r.time ?? "";
      if (h) setVal(first(SEL.d_hora), formatHora(h));

      toast("Autorrelleno listo");
      recomputeTotales();
    } catch (e) {
      console.warn("[ANFEXT] autorrelleno error:", e);
    }
  }

  // ========= Descargas: TOTAL y DIF en vivo =========
  function recomputeTotales(){
    const m3g1 = num(first(SEL.d_m3g1)?.value);
    const m3g2 = num(first(SEL.d_m3g2)?.value);
    const mina = num(first(SEL.d_m3mina)?.value);
    const total = +(m3g1 + m3g2).toFixed(2);
    const dif   = +(total - mina).toFixed(2);

    const totEl = first(SEL.d_total);
    const difEl = first(SEL.d_dif);
    setVal(totEl, total);
    setVal(difEl,  dif);

    // Si son inputs readonly, algunos navegadores no refrescan “en vivo”
    // Forzamos un input event leve (no crítico)
    try { totEl && totEl.dispatchEvent(new Event("input")); } catch {}
    try { difEl && difEl.dispatchEvent(new Event("input")); } catch {}
  }

  function bindTotales(){
    const g1 = first(SEL.d_m3g1), g2 = first(SEL.d_m3g2);
    g1 && g1.addEventListener("input", recomputeTotales);
    g2 && g2.addEventListener("input", recomputeTotales);
  }

  // ========= Descargas: pistola HID =========
  let scanTarget = "g1";
  function setScan(t){
    scanTarget = t;
    const el = (t === "g1") ? first(SEL.d_ticket1) : first(SEL.d_ticket2);
    el && el.focus();
    toast(`Escáner → Ticket ${t.toUpperCase()}`);
  }

  function attachScanFilter(input){
    if (!input) return;
    let last = 0, buf = "";
    input.addEventListener("keydown", (e) => {
      const now = performance.now();
      const fast = (now - last) < 12; // burst típico de escáner
      last = now;

      if (fast && e.key.length === 1) { // printable
        buf += e.key;
        e.preventDefault();
        return;
      }
      if (e.key === "Enter") {
        const raw = (buf || input.value || "").toString();
        input.value = raw.replace(/\D+/g, ""); // sólo dígitos
        buf = "";
        toast("Código capturado");
      }
    });
  }

  function bindScanner(){
    // Entradas
    attachScanFilter(first(SEL.d_ticket1));
    attachScanFilter(first(SEL.d_ticket2));
    // Hotkeys
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "F9")  { ev.preventDefault(); setScan("g1"); }
      if (ev.key === "F10") { ev.preventDefault(); setScan("g2"); }
    });
    // Botones “Escanear” (si existen)
    const b1 = first(SEL.d_scanBtn1), b2 = first(SEL.d_scanBtn2);
    [b1, b2].forEach(btn => {
      if (!btn) return;
      btn.textContent = "Escanear";
      btn.addEventListener("click", () => setScan(btn === b1 ? "g1" : "g2"));
    });
    // Default
    setTimeout(() => setScan(first(SEL.d_ticket1) ? "g1" : "g2"), 250);
  }

  // ========= Cargas: autocompletar operador por ID o “N - Nombre” =========
  async function fetchOper(id){
    const headers = {"Accept":"application/json"};
    const t = getToken(); if (t) headers["Authorization"] = `Bearer ${t}`;
    const res = await fetch(`/api/operadores/${encodeURIComponent(id)}`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function rellenarOperPorId(){
    const idEl = first(SEL.c_idOper); if (!idEl) return;
    const id = String(getVal(idEl)).trim(); if (!/^\d+$/.test(id)) return;
    try {
      const r = await fetchOper(id);
      setVal(first(SEL.c_operador), r.nombre_operador || r.nombre || `${id} -`);
      setVal(first(SEL.c_tracto),   r.placas_tractocamion || r.placas_tracto || "");
      setVal(first(SEL.c_g1),       r.placas_gondola1 || "");
      setVal(first(SEL.c_g2),       r.placas_gondola2 || "");
      toast("Operador cargado");
    } catch (e) {
      console.warn("[ANFEXT] operador error:", e);
    }
  }

  function detectarIdEnOperador(){
    const opEl = first(SEL.c_operador); const idEl = first(SEL.c_idOper);
    if (!opEl || !idEl) return;
    const m = String(getVal(opEl)).match(/^\s*(\d+)\s*-\s*/);
    if (m && !getVal(idEl)) { setVal(idEl, m[1]); rellenarOperPorId(); }
  }

  function bindCargas(){
    const idEl = first(SEL.c_idOper), opEl = first(SEL.c_operador);
    idEl && idEl.addEventListener("change", rellenarOperPorId);
    idEl && idEl.addEventListener("blur",   rellenarOperPorId);
    opEl && opEl.addEventListener("blur", detectarIdEnOperador);
    // Útil cuando abres “Editar carga” y ya hay texto en Operador
    setTimeout(detectarIdEnOperador, 300);
  }

  // ========= INIT =========
  function init(){
    // Descargas
    const idCE = first(SEL.d_idCarga);
    if (idCE) {
      idCE.addEventListener("change", autorrellenoDesc);
      idCE.addEventListener("blur",   autorrellenoDesc);
    }
    bindTotales();
    bindScanner();

    // Cargas
    bindCargas();

    // Recalcula totales si ya hay valores en los inputs
    setTimeout(recomputeTotales, 200);
  }
  document.addEventListener("DOMContentLoaded", init);
})();