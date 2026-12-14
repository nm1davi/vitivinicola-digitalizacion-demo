import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.DEMO_DATA_FILE = join(tmpdir(), `vd-test-${process.pid}.json`);
const { createApp } = await import("../server/index.js");
const { buildDemoData } = await import("../server/seed.js");
const { validarPlanilla, totales } = await import("../server/domain.js");

let srv, base;
before(async () => { srv = createApp().listen(0, "127.0.0.1"); await new Promise((r) => srv.once("listening", r)); base = `http://127.0.0.1:${srv.address().port}`; });
after(() => srv.close());

const planilla = (o = {}) => ({
  idLocal: "t-1", fecha: "2026-12-14", operario: "Operario Demo",
  encabezado: { cliente: "Bodega Piedra Azul", lugar: "Planta", horarioLlegada: "07:30", horarioSalida: "15:30", responsable: "Resp", movil: "1" },
  produccion: { filas: [{ servicio: "Full", varietal: "Malbec", tipoBotella: "Bordelesa 750 cc", tanque: "T-1", botellas: 3000, bib: 0 }] },
  controlProduccionDiaria: { filas: [{ varietal: "Malbec", servicio: "Full", botellas: 3000, porCaja: 12, cajas: 250, bib: 0, almacenamiento: "Palet" }] },
  firma: { servicio: { encargado: "Enc", aclaracion: "Enc", imagen: "data:image/png;base64,AAAA" }, bodega: null }, ...o,
});

test("los datos de demostración son coherentes", () => {
  const d = buildDemoData({ hoy: new Date(2026, 11, 14) });
  assert.ok(d.planillas.length > 100);
  for (const p of d.planillas) { assert.ok(totales(p).botellas > 0); assert.ok(p.encabezado.horarioSalida > p.encabezado.horarioLlegada); }
  assert.equal(new Set(d.planillas.map((p) => p.id)).size, d.planillas.length);
});
test("valida planillas incompletas", () => {
  assert.ok(validarPlanilla({}).length >= 5);
  assert.deepEqual(validarPlanilla(planilla()), []);
  assert.ok(validarPlanilla(planilla({ encabezado: { ...planilla().encabezado, horarioSalida: "06:00" } })).some((e) => /posterior/.test(e)));
});
test("la administración exige sesión", async () => {
  const r = await fetch(`${base}/panel`, { redirect: "manual" }); assert.equal(r.status, 302);
});
test("login de la tablet rechaza credenciales inválidas", async () => {
  const r = await fetch(`${base}/api/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ usuario: "modulo1", password: "x" }) });
  assert.equal(r.status, 401);
});
test("planilla cargada en la tablet aparece en administración y no se duplica", async () => {
  const post = () => fetch(`${base}/api/modulo/2/planillas`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(planilla()) });
  const r1 = await post(); assert.equal(r1.status, 201); const { id } = await r1.json();
  const r2 = await post(); assert.equal((await r2.json()).duplicada, true);
  const login = await fetch(`${base}/login`, { method: "POST", redirect: "manual", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "usuario=admin&password=demo1234" });
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const html = await (await fetch(`${base}/planillas/${id}`, { headers: { cookie } })).text();
  assert.match(html, /Bodega Piedra Azul/); assert.match(html, /Falta conformidad/);
  const lista = await (await fetch(`${base}/planillas?q=${id}`, { headers: { cookie } })).text(); assert.match(lista, new RegExp(id));
  const mod = await (await fetch(`${base}/api/modulo/2/planillas`)).json(); assert.ok(mod.some((p) => p.id === id));
});
test("rechaza una planilla inválida con 422", async () => {
  const r = await fetch(`${base}/api/modulo/1/planillas`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ encabezado: {} }) });
  assert.equal(r.status, 422);
});
