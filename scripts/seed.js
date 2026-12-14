import { resetDemoData, DATA_FILE } from "../server/store.js";
const db = resetDemoData();
const c = db.planillas.filter((p) => p.estado === "completada").length;
console.log(`Datos de demostración en ${DATA_FILE}: ${db.planillas.length} planillas (${c} completadas, ${db.planillas.length - c} pendientes de conformidad).`);
