import { chromium } from "playwright-core";
export const BASE = process.env.BASE || "http://localhost:3200";
export const launch = () => chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
export const F = (page, label) => page.locator(".tf", { hasText: label }).first();
export async function fillServicio(page) {
  await F(page, "Lugar de embotellado").locator("input").fill("Planta Ruta 60, km 14");
  await F(page, "Responsable de maquinaria").locator("input").fill("Andrea Funes");
  await F(page, "Horario de ingreso").locator("input").fill("07:30");
  await F(page, "Horario de salida").locator("input").fill("15:45");
  await F(page, "Unidad móvil").locator("select").selectOption({ label: "Móvil 2" });
}
export async function fillProduccion(page) {
  await F(page, "Servicio").locator("select").first().selectOption("Ll - Tap - Cap");
  await F(page, "Varietal").locator("select").selectOption("Malbec");
  await F(page, "Tipo de botella").locator("select").selectOption("Bordelesa 750 cc");
  await F(page, "Tanque").locator("input").fill("T-14");
  await F(page, "Cantidad de botellas").locator("input").fill("12000");
}
export async function draw(page, sel, nth = 0) {
  const c = page.locator(sel).nth(nth); await c.scrollIntoViewIfNeeded();
  const b = await c.boundingBox();
  const pts = [[.12,.6],[.2,.3],[.28,.7],[.36,.35],[.44,.65],[.52,.3],[.6,.7],[.7,.4],[.8,.6],[.9,.45]];
  await page.mouse.move(b.x + b.width * pts[0][0], b.y + b.height * pts[0][1]); await page.mouse.down();
  for (const [x, y] of pts) await page.mouse.move(b.x + b.width * x, b.y + b.height * y, { steps: 6 });
  await page.mouse.up();
}
