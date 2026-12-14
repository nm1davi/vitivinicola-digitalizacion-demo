import express from "express";
import session from "express-session";
import { engine } from "express-handlebars";
import Handlebars from "handlebars";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { getDb, resetDemoData } from "./store.js";
import * as dom from "./domain.js";
import { barrasDiarias, barrasH } from "./charts.js";
import { icon } from "./icons.js";
import { htmlAPdf, navegador } from "./pdf.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const nf = new Intl.NumberFormat("es-AR");
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESL = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fecha = (f) => { if (!f) return "—"; const [y, m, d] = String(f).slice(0, 10).split("-").map(Number); return `${d} ${MES[m - 1]} ${y}`; };

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.engine("hbs", engine({
    extname: ".hbs", defaultLayout: "main", layoutsDir: resolve(here, "views/layouts"), partialsDir: resolve(here, "views/partials"),
    helpers: {
      icon: (n, s) => new Handlebars.SafeString(icon(n, typeof s === "number" ? s : 20)),
      num: (n) => nf.format(n ?? 0),
      fecha, mes: (m) => { const [y, mm] = m.split("-"); return `${MESL[mm - 1]} ${y}`; },
      hora: (iso) => new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }),
      fechaHora: (iso) => `${fecha(iso)} · ${new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}`,
      eq: (a, b) => a === b, or: (a, b) => a || b, not: (a) => !a,
      json: (o) => JSON.stringify(o),
      chipClase: (e) => (e === "completada" ? "ok" : "warn"),
      estadoTxt: (e) => (e === "completada" ? "Completada" : "Falta conformidad"),
      origen: (o) => (o === "tablet" ? "Cargada en la tablet" : "Datos de demostración"),
      dash: (v) => (v === undefined || v === null || v === "" ? "—" : v),
      si: (v) => (v ? "Sí" : "No"),
      sel: (a, b) => (String(a) === String(b) ? "selected" : ""),
    },
  }));
  app.set("view engine", "hbs");
  app.set("views", resolve(here, "views"));
  app.use(express.json({ limit: "4mb" }));
  app.use(express.urlencoded({ extended: false }));
  app.use(session({ name: "vd.sid", secret: "demo-local-sin-valor", resave: false, saveUninitialized: false, cookie: { httpOnly: true, sameSite: "lax" } }));
  app.get("/favicon.ico", (req, res) => res.status(204).end());
  app.use("/fonts", express.static(resolve(root, "node_modules/@fontsource/barlow/files")), express.static(resolve(root, "node_modules/@fontsource/barlow-semi-condensed/files")));
  app.use("/shared", express.static(resolve(root, "shared")));
  app.use(express.static(resolve(here, "public")));

  const db = () => getDb();
  const auth = (req, res, next) => (req.session.admin ? next() : res.redirect("/login"));
  const nav = (activo) => ({ navActivo: activo });

  // ---- Acceso ----
  app.get("/", (req, res) => res.redirect(req.session.admin ? "/panel" : "/login"));
  app.get("/login", (req, res) => res.render("login", { layout: "bare", titulo: "Ingreso", error: req.query.error, tablet: process.env.TABLET_URL || "/app/" }));
  app.post("/login", (req, res) => {
    const ok = req.body.usuario === "admin" && req.body.password === db().password;
    if (!ok) return res.redirect("/login?error=1");
    req.session.admin = true; res.redirect("/panel");
  });
  app.post("/salir", (req, res) => req.session.destroy(() => res.redirect("/login")));

  // ---- Panel ----
  app.get("/panel", auth, (req, res) => {
    const d = dom.dashboard();
    res.render("panel", { ...nav("panel"), titulo: "Panel", d, grafico: barrasDiarias(d.serie), porModulo: barrasH(d.porModulo), porBodega: barrasH(d.porBodega), pendientesLista: dom.listar({ estado: "pendiente" }).slice(0, 5) });
  });

  // ---- Módulos ----
  app.get("/modulos", auth, (req, res) => res.render("modulos", { ...nav("modulos"), titulo: "Módulos de producción", modulos: dom.modulosResumen() }));

  // ---- Planillas ----
  app.get("/planillas", auth, (req, res) => {
    const f = { q: req.query.q ?? "", modulo: req.query.modulo ?? "", bodega: req.query.bodega ?? "", estado: req.query.estado ?? "", desde: req.query.desde ?? "", hasta: req.query.hasta ?? "" };
    const todas = dom.listar(f), pagina = Math.max(1, Number(req.query.p) || 1), por = 12;
    const paginas = Math.max(1, Math.ceil(todas.length / por));
    const qs = (p) => new URLSearchParams({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), p }).toString();
    res.render("planillas", {
      ...nav("planillas"), titulo: "Planillas", f, total: todas.length, filas: todas.slice((pagina - 1) * por, pagina * por), pagina, paginas,
      prev: pagina > 1 ? qs(pagina - 1) : null, sig: pagina < paginas ? qs(pagina + 1) : null, hayFiltros: Object.values(f).some(Boolean),
      modulos: db().modulos, bodegas: db().bodegas, totalBotellas: todas.reduce((s, r) => s + r.botellas, 0),
    });
  });

  const detalle = (id) => {
    const p = dom.obtener(id); if (!p) return null;
    const t = dom.totales(p);
    const horasPorTurno = (t1) => (p.personalContratado.filas ?? []).filter((f) => f.turno === t1);
    return { p, t, t1: horasPorTurno("1°"), t2: horasPorTurno("2°"), insumos: db().insumos ?? null };
  };
  const insumosFilas = (p) => {
    const cat = [["acidoCitrico", "Ácido cítrico", "kg"], ["alcalino", "Alcalino", "kg"], ["bobinaPapel", "Bobina de papel", "u"], ["carbonico", "Carbónico", "kg"], ["mantenimiento", "Mantenimiento", "u"], ["nitrogeno", "Nitrógeno", "m³"], ["otros", "Otros", "u"], ["peracetico", "Peracético", "l"], ["rolloCinta", "Rollo de cinta", "u"], ["tubos", "Tubo/s", "u"]];
    return cat.map(([k, n, u]) => ({ nombre: n, unidad: u, cantidad: p.insumos.items?.[k] ?? 0 }));
  };
  app.get("/planillas/:id", auth, (req, res) => {
    const x = detalle(req.params.id); if (!x) return res.status(404).render("404", { ...nav("planillas"), titulo: "No encontrada" });
    res.render("planilla", { ...nav("planillas"), titulo: `Planilla ${x.p.id}`, ...x, insumosFilas: insumosFilas(x.p), vecinas: dom.listar({ bodega: x.p.encabezado.cliente }).filter((r) => r.id !== x.p.id).slice(0, 5) });
  });
  app.get("/planillas/:id/documento", auth, (req, res) => {
    const x = detalle(req.params.id); if (!x) return res.status(404).send("No encontrada");
    res.render("documento", { layout: "doc", titulo: `Planilla ${x.p.id}`, ...x, insumosFilas: insumosFilas(x.p), imprimir: req.query.imprimir === "1" });
  });
  app.get("/planillas/:id/pdf", auth, async (req, res) => {
    const p = dom.obtener(req.params.id); if (!p) return res.status(404).send("No encontrada");
    if (!navegador()) return res.status(501).send("No hay un navegador Chromium para generar el PDF. Definí CHROME_PATH.");
    try {
      const url = `http://127.0.0.1:${req.socket.localPort}/planillas/${p.id}/documento?pdf=1`;
      const buf = await htmlAPdf(url, req.headers.cookie);
      const nombre = `planilla-${p.id}-${p.encabezado.cliente.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${p.fecha}.pdf`;
      res.set({ "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${nombre}"` }).send(buf);
    } catch (e) { res.status(500).send(String(e.message)); }
  });
  app.post("/planillas/:id/conformidad", auth, (req, res) => {
    const { aclaracion, imagen } = req.body;
    if (!aclaracion || !imagen) return res.status(400).json({ error: "Faltan la aclaración o la firma." });
    const p = dom.registrarConformidad(req.params.id, { aclaracion, imagen });
    p ? res.json({ ok: true }) : res.status(404).json({ error: "No encontrada" });
  });

  // ---- Historial ----
  app.get("/historial", auth, (req, res) => res.render("historial", { ...nav("historial"), titulo: "Historial", h: dom.historial(), eventos: [...db().eventos].reverse().slice(0, 14) }));

  // ---- API del simulador de tablet ----
  const api = express.Router();
  api.post("/login", (req, res) => {
    const { usuario, password } = req.body ?? {};
    const c = db().cuentas.find((x) => x.usuario === usuario && x.rol === "modulo");
    if (!c || password !== db().password) return res.status(401).json({ error: "Usuario o contraseña incorrectos." });
    const m = db().modulos.find((x) => x.n === c.modulo);
    res.json({ modulo: m.n, nombre: m.nombre, movil: String(m.movil), bodegas: db().bodegas, operarios: db().operarios, moviles: db().moviles, encargados: db().encargados, varietales: ["Malbec", "Cabernet Sauvignon", "Chardonnay", "Syrah", "Bonarda", "Torrontés", "Blend tinto", "Sauvignon Blanc"] });
  });
  api.get("/modulo/:n/planillas", (req, res) => res.json(dom.listar({ modulo: req.params.n }).slice(0, 40)));
  api.get("/planillas/:id", (req, res) => { const p = dom.obtener(req.params.id); p ? res.json(p) : res.status(404).json({ error: "No encontrada" }); });
  api.post("/modulo/:n/planillas", (req, res) => {
    const errs = dom.validarPlanilla(req.body ?? {});
    if (errs.length) return res.status(422).json({ errores: errs });
    const r = dom.crearPlanilla(req.params.n, req.body);
    res.status(r.duplicada ? 200 : 201).json({ id: (r.planilla ?? r.duplicada).id, duplicada: !!r.duplicada });
  });
  api.post("/demo/reiniciar", (req, res) => { resetDemoData(); res.json({ ok: true }); });
  app.use("/api", api);

  // Tablet web (build de Vite)
  app.get(["/app", "/app/*"], (req, res, next) => (req.path.includes(".") ? next() : res.sendFile(resolve(here, "public/app/index.html"), (e) => e && res.status(404).send("Ejecutá npm run build para generar el simulador de tablet."))));
  app.use((req, res) => res.status(404).render("404", { layout: req.session.admin ? "main" : "bare", ...nav(""), titulo: "No encontrada" }));
  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3200;
  createServer(createApp()).listen(port, "127.0.0.1", () => console.log(`Administración:   http://localhost:${port}\nSimulador tablet: http://localhost:${port}/app/`));
}
