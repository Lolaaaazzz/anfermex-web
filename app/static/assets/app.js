(() => {
  const API = (window.API_BASE || "/api").replace(/\/+$/, "");
  (function hardenFetch() {
    const apiAbs = new URL(API, location.href);
    const apiHost = apiAbs.host;
    const fixUrl = (u) => {
      try {
        const url = new URL(u, location.href);
        if (location.protocol === "https:" && url.protocol === "http:" && url.host === apiHost) {
          url.protocol = "https:";
        }
        if (url.origin === location.origin && url.pathname.startsWith("/api")) {
          const tail = url.pathname.replace(/^\/api/, "");
          const out  = new URL(apiAbs.pathname + tail + url.search + url.hash, apiAbs.origin);
          return out.toString();
        }
        return url.toString();
      } catch { return u; }
    };
    const _fetch = window.fetch;
    window.fetch = function(input, init){
      const fixed = typeof input === "string" ? fixUrl(input)
                    : fixUrl(input?.url || String(input));
      return _fetch(fixed, init);
    };
    const _open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(m, u, ...r){ return _open.call(this, m, fixUrl(u), ...r); };
    console.log("[API Harden] activo. API_BASE =", API);
  })();

  // ====== Helpers ======
  const $ = (s, r=document) => r.querySelector(s);
  const on = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };
  const authHeaders = () => {
    const t = localStorage.getItem("token") || localStorage.getItem("anf_token") || "";
    return t ? { Authorization: "Bearer " + t } : {};
  };
  async function fetchJSON(url, opts={}){
    const res = await fetch(url, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        ...(opts.headers||{}),
        ...authHeaders(),
      },
    });
    const ct = res.headers.get("content-type") || "";
    const body = ct.includes("application/json") ? await res.json().catch(()=>null) : await res.text().catch(()=>null);
    if (!res.ok) {
      const msg = (body && (body.detail || body.message)) || `${res.status} ${res.statusText}`;
      throw new Error(msg);
    }
    return body;
  }

  // ====== Login page ======
  function parseJwt(token){
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch { return null; }
  }

  (function loginBoot() {
    if (document.body.dataset.page !== "login") return;
    const form = $("#loginForm");
    on(form, "submit", async (e) => {
      e.preventDefault();
      const username = $("#user")?.value.trim();
      const password = $("#pass")?.value;
      if (!username || !password) return alert("Escribe usuario y contraseña");
      try {
        const data = await fetchJSON(`${API}/auth/login`, {
          method: "POST",
          body: JSON.stringify({ username, password })
        });
        // token + role (si el backend no manda role, lo leemos del JWT)
        const token = data.access_token;
        localStorage.setItem("token", token);
        const roleFromApi = (data.role || "").toLowerCase();
        if (roleFromApi) {
          localStorage.setItem("role", roleFromApi);
        } else {
          const payload = parseJwt(token) || {};
          const role = (payload.role || "operador").toLowerCase();
          localStorage.setItem("role", role);
        }
        location.href = "/app/static/dashboardCargas.html";
      } catch (err) {
        alert("Login inválido: " + err.message);
      }
    });
  })();

})();
