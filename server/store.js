import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDemoData } from "./seed.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const DATA_FILE = process.env.DEMO_DATA_FILE || resolve(root, "data", "demo.json");
let db = null;

export function persist() {
  mkdirSync(dirname(DATA_FILE), { recursive: true });
  writeFileSync(`${DATA_FILE}.tmp`, JSON.stringify(db));
  renameSync(`${DATA_FILE}.tmp`, DATA_FILE);
}
export function resetDemoData() { db = buildDemoData(); persist(); return db; }
export function getDb() {
  if (db) return db;
  if (existsSync(DATA_FILE)) db = JSON.parse(readFileSync(DATA_FILE, "utf8"));
  else resetDemoData();
  return db;
}
