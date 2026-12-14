import { launch, BASE } from "./lib.mjs";
import { mkdirSync } from "node:fs";
const OUT = `${import.meta.dirname}/../../portfolio-assets/screenshots/desktop`; mkdirSync(OUT, { recursive: true });
const ID = process.argv[2] || (await (await fetch(BASE + "/api/modulo/1/planillas")).json())[0].id; console.log("planilla", ID);
const b = await launch(); const page = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
const errs = []; page.on("console", (m) => m.type() === "error" && errs.push(m.text())); page.on("pageerror", (e) => errs.push(e.message));
const snap = async (n) => { await page.waitForTimeout(250); await page.screenshot({ path: `${OUT}/${n}.png` }); };
const go = async (u) => { await page.goto(BASE + u); await page.waitForLoadState("networkidle"); };
await go("/login"); await snap("01-ingreso");
await page.getByRole("button", { name: "Ingresar" }).click(); await page.waitForURL("**/panel"); await snap("02-panel");
await go("/modulos"); await snap("03-modulos");
await go("/planillas"); await snap("04-planillas");
await go("/planillas?modulo=1&estado=completada&desde=2026-11-20"); await snap("05-busqueda-filtros");
await go(`/planillas/${ID}`); await snap("06-planilla-informacion");
for (const [id, n] of [["produccion", "07-planilla-produccion"], ["desinfeccion", "08-planilla-desinfeccion"], ["controles", "09-planilla-controles"], ["personal", "10-planilla-personal-horas"], ["firmas", "11-planilla-firmas"]]) { await page.evaluate((i) => document.getElementById(i).scrollIntoView(), id); await snap(n); }
await go("/historial"); await snap("12-historial");
await go(`/planillas/${ID}/documento`); await snap("13-documento-descargable");
await page.evaluate(() => scrollTo(0, 1250)); await snap("14-documento-descargable-2");
console.log("errores:", errs.length ? errs : "ninguno"); await b.close();
