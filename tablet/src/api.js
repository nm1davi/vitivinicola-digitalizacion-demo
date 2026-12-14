const j = async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || "Error"), { data: d, status: r.status }); return d; };
const post = (u, b) => fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(j);
export const api = {
  login: (usuario, password) => post("/api/login", { usuario, password }),
  historial: (n) => fetch(`/api/modulo/${n}/planillas`).then(j),
  planilla: (id) => fetch(`/api/planillas/${id}`).then(j),
  enviar: (n, planilla) => post(`/api/modulo/${n}/planillas`, planilla),
};
const K = (s) => `vd.${s}`;
export const store = {
  get: (k, d = null) => { try { return JSON.parse(localStorage.getItem(K(k))) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem(K(k), JSON.stringify(v)),
  del: (k) => localStorage.removeItem(K(k)),
};
