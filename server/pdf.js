import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

const CANDIDATAS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
export const navegador = () => CANDIDATAS.find((p) => existsSync(p));

export async function htmlAPdf(url, cookie) {
  const executablePath = navegador();
  if (!executablePath) throw new Error("No hay un navegador Chromium disponible para generar el PDF. Definí CHROME_PATH.");
  const browser = await puppeteer.launch({ executablePath, headless: true, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    if (cookie) await page.setExtraHTTPHeaders({ cookie });
    await page.goto(url, { waitUntil: "networkidle0" });
    return Buffer.from(await page.pdf({ format: "A4", printBackground: true, margin: { top: "14mm", bottom: "14mm", left: "12mm", right: "12mm" } }));
  } finally { await browser.close(); }
}
