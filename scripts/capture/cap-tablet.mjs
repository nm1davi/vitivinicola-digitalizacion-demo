import { launch, BASE, F } from "./lib.mjs";
import { mkdirSync } from "node:fs";
const OUT = `${import.meta.dirname}/../../portfolio-assets/screenshots/tablet`;
const mode = process.argv[2]; // framed | bare | portrait
const send = process.argv[3] !== "nosend";
const dir = { framed: "con-marco", bare: "sin-marco", portrait: "vertical" }[mode]; mkdirSync(`${OUT}/${dir}`, { recursive: true });
const vp = { framed: { width: 1440, height: 1000 }, bare: { width: 1280, height: 800 }, portrait: { width: 940, height: 1450 } }[mode];
const url = mode === "bare" ? "/app/?frame=0" : mode === "portrait" ? "/app/?o=p" : "/app/";
const b = await launch(); const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2 }); const page = await ctx.newPage();
const errs = []; page.on("console", (m) => m.type() === "error" && errs.push(m.text())); page.on("pageerror", (e) => errs.push(e.message));
const stage = () => page.locator(mode === "bare" ? ".bare-screen" : ".device");
const snap = async (n, keep) => { if (!keep) await page.evaluate(() => document.querySelector(".wiz__scroll")?.scrollTo(0, 0)); await page.waitForTimeout(250); await page.evaluate(() => document.activeElement?.blur()); await stage().screenshot({ path: `${OUT}/${dir}/${n}.png` }); };
const next = (n) => page.getByRole("button", { name: /Siguiente|Revisar y enviar/ }).click().then(() => page.waitForTimeout(200));
const scrollTo = (loc) => loc.evaluate((e) => e.scrollIntoView({ block: "start" }));
async function sign(canvasIdx = 0, seed = 1) {
  const c = page.locator(".sig__box canvas").nth(0); await c.scrollIntoViewIfNeeded(); const bb = await c.boundingBox();
  const pts = []; for (let i = 0; i <= 90; i++) { const t = i / 90; pts.push([0.12 + t * 0.7, 0.55 + Math.sin(t * 17 + seed) * 0.22 * (1 - t * 0.6) + Math.cos(t * 5) * 0.08]); }
  await page.mouse.move(bb.x + bb.width * pts[0][0], bb.y + bb.height * pts[0][1]); await page.mouse.down();
  for (const [x, y] of pts) await page.mouse.move(bb.x + bb.width * x, bb.y + bb.height * y, { steps: 2 }); await page.mouse.up();
  const tail = [[0.86, 0.62], [0.95, 0.56]]; await page.mouse.move(bb.x + bb.width * 0.5, bb.y + bb.height * 0.8); await page.mouse.down(); for (const [x, y] of [[0.2, 0.82], [0.8, 0.78]]) await page.mouse.move(bb.x + bb.width * x, bb.y + bb.height * y, { steps: 8 }); await page.mouse.up();
}
const sel = (scope, label, v) => scope.locator(".tf", { hasText: label }).first().locator("select").selectOption(v);
const inp = (scope, label, v) => scope.locator(".tf", { hasText: label }).first().locator("input").first().fill(String(v));
await page.goto(BASE + url); await page.evaluate(() => localStorage.clear()); await page.reload();
await snap("01-ingreso");
await page.getByRole("button", { name: "Iniciar sesión" }).click(); await page.getByRole("button", { name: /Facundo Argañaraz/ }).click(); await snap("02-operario");
await page.getByRole("button", { name: /Continuar/ }).click(); await snap("03-inicio");
await page.getByRole("button", { name: /Nueva planilla/ }).click(); await snap("04-seleccion-bodega");
await page.getByRole("button", { name: /Bodega Piedra Azul/ }).click();
await page.getByRole("button", { name: "Siguiente" }).click(); await snap("05-validacion");
await inp(page, "Lugar de embotellado", "Planta Ruta 60, km 14"); await inp(page, "Responsable de maquinaria", "Andrea Funes"); await inp(page, "Horario de ingreso", "07:30"); await inp(page, "Horario de salida", "15:45");
await sel(page, "Unidad móvil", "1"); await snap("06-servicio"); await next();
let r = page.locator(".row").nth(0); await sel(r, "Servicio", "Ll - Tap - Cap"); await sel(r, "Varietal", "Malbec"); await sel(r, "Tipo de botella", "Bordelesa 750 cc"); await inp(r, "Tanque", "T-14"); await inp(r, "Cantidad de botellas", 9600);
await page.getByRole("button", { name: /Agregar producción/ }).click(); r = page.locator(".row").nth(1); await sel(r, "Servicio", "Full"); await sel(r, "Varietal", "Chardonnay"); await sel(r, "Tipo de botella", "Borgoña 750 cc"); await inp(r, "Tanque", "T-07"); await inp(r, "Cantidad de botellas", 4800); await inp(r, "bag in box", 40);
await snap("07-produccion"); await next();
await page.getByRole("radio", { name: "x 12" }).nth(0).click(); await page.getByRole("radio", { name: "Palet" }).nth(0).click(); await page.getByRole("radio", { name: "x 6" }).nth(1).click(); await page.getByRole("radio", { name: "Canasto" }).nth(1).click(); await snap("08-control-diario"); await next();
r = page.locator(".row").nth(0); await sel(r, "Tipo de placas", "K 150"); await inp(r, "Cantidad", 60); await page.getByRole("button", { name: /Agregar armado/ }).click(); r = page.locator(".row").nth(1); await page.getByRole("radio", { name: "2°" }).last().click(); await sel(r, "Tipo de placas", "K 100"); await inp(r, "Cantidad", 40);
await page.locator(".tb").nth(1).locator("select").selectOption("Cartucho 0,45 µm"); await page.locator(".tb").nth(1).locator("input").first().fill("2"); await snap("09-filtracion"); await next();
await page.locator(".tf", { hasText: "Empleado responsable" }).locator("select").selectOption({ index: 3 });
const ti = page.locator("input[type=time]"); const tv = ["08:00", "08:25", "08:30", "08:50", "09:00", "09:25", "09:30", "10:10"]; for (let i = 0; i < 8; i++) await ti.nth(i).fill(tv[i]);
await snap("10-desinfeccion"); await next();
r = page.locator(".tb").nth(0).locator(".row"); for (let i = 0; i < 2; i++) { await r.nth(i).locator("input").first().fill(`L261214-${i + 1}`); await r.nth(i).getByRole("radio", { name: "Sí" }).click(); }
const r2 = page.locator(".tb").nth(1).locator(".row"); const vals = [["16", "0.52", "0.62", "11", "Corcho", "16", "752"], ["14", "0.48", "0.58", "12", "Rosca", "15", "750"]];
for (let i = 0; i < 2; i++) { const ins = r2.nth(i).locator("input"); for (let k = 0; k < 2; k++) await ins.nth(k).fill(vals[i][k]); await ins.nth(2).fill(vals[i][2]); await ins.nth(3).fill(vals[i][3]); await r2.nth(i).locator("select").selectOption(vals[i][4]); await ins.nth(4).fill(vals[i][5]); await ins.nth(5).fill(vals[i][6]); }
await snap("11-controles-pcc"); await next();
const iv = { "Ácido cítrico": 4, "Nitrógeno": 6, "Peracético": 3, "Rollo de cinta": 5 }; for (const [k, v] of Object.entries(iv)) await inp(page, k, v);
await page.locator("textarea").fill("Sin novedades. Se repuso nitrógeno a media jornada."); await sel(page, "Quién traslada", { index: 2 }); await inp(page, "Kilómetros realizados", 42); await inp(page, "Cantidad de personas", 4); await snap("12-insumos-traslado"); await next();
for (const n of ["Facundo Argañaraz", "Silvana Peralta", "Cristian Moyano", "Lucía Barrionuevo"]) await page.getByRole("button", { name: n }).click();
await page.getByRole("button", { name: /Agregar personal/ }).click(); r = page.locator(".row").filter({ hasText: "Personal 1" }); await sel(r, "Proveedor", "Bodega"); await sel(r, "Cargo", "Operario de línea"); await inp(r, "Cantidad", 2); await inp(r, "Horario de ingreso", "07:30"); await inp(r, "Horario de salida", "15:30");
await page.getByRole("button", { name: /Agregar personal/ }).click(); r = page.locator(".row").filter({ hasText: "Personal 2" }); await page.getByRole("radio", { name: "2°" }).first().click(); await sel(r, "Proveedor", "Altos del Sur"); await sel(r, "Cargo", "Palletizador"); await inp(r, "Horario de ingreso", "11:30"); await inp(r, "Horario de salida", "15:45");
await page.getByRole("button", { name: /Agregar horas extras/ }).click(); r = page.locator(".row").filter({ hasText: "Empleado 1" }); await sel(r, "Empleado", "Cristian Moyano"); await inp(r, "Hs 50%", 2);
await snap("13-personal-horas"); await scrollTo(page.locator(".tb").nth(1)); await snap("13b-personal-contratado", true); await next();
await page.getByRole("button", { name: /Agregar tiempo muerto/ }).click(); r = page.locator(".row").nth(0); await sel(r, "Motivo", "Bodega"); await inp(r, "Detalle", "Espera de vino"); await inp(r, "Desde", "10:30"); await inp(r, "Hasta", "11:15"); await snap("14-tiempos-muertos"); await next();
await sel(page, "Encargado", "Rodrigo Salvatierra"); await sign(0, 1); await snap("15-firma-trazo"); await page.getByRole("button", { name: "Confirmar firma" }).first().click();
await page.locator(".tb").nth(1).locator("input").first().fill("Jefe de planta"); await page.waitForTimeout(150); await sign(0, 2); await page.getByRole("button", { name: "Confirmar firma" }).first().click(); await scrollTo(page.locator(".tb").nth(0)); await snap("16-firmas-confirmadas", true);
await next(); await snap("17-resumen");
if (send) { await page.getByRole("button", { name: /Confirmar y enviar/ }).click(); await page.waitForSelector("text=Planilla enviada"); await snap("18-confirmacion"); console.log(await page.locator(".page--center p").innerText());
  await page.getByRole("button", { name: "Ver historial" }).click(); await page.waitForTimeout(500); await snap("19-historial");
  await page.locator(".t-brand").click(); await page.getByRole("button", { name: /Sincronización|Sincronizado/ }).first().click(); await snap("20-sincronizacion"); }
console.log(mode, "errores:", errs.length ? errs : "ninguno"); await b.close();
