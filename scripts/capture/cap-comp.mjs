import { launch } from "./lib.mjs";
const R = `${import.meta.dirname}/../../portfolio-assets`;
const b = await launch(); const page = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
for (const [f, out] of [["cover", `${R}/project-cover.png`], ["integracion-1", `${R}/screenshots/integracion/01-tablet-a-administracion.png`], ["integracion-2", `${R}/screenshots/integracion/02-firmas.png`], ["integracion-3", `${R}/screenshots/integracion/03-sincronizacion-historial.png`]]) {
  await page.goto(`file:///${R}/composicion/${f}.html`); await page.waitForLoadState("networkidle"); await page.waitForTimeout(300); await page.screenshot({ path: out });
}
await b.close();
