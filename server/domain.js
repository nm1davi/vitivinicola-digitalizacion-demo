import { getDb, persist } from "./store.js";
import { ymd } from "./seed.js";

const sum = (a, f) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
export const hoyStr = () => ymd(new Date());
export function restarDias(f, n) { const [y, m, d] = f.split("-").map(Number); return ymd(new Date(y, m - 1, d - n)); }
const mins = (s) => { if (!s) return 0; const [h, m] = s.split(":").map(Number); return h * 60 + m; };

export function totales(p) {
  const botellas = sum(p.produccion?.filas ?? [], (f) => f.botellas);
  const bib = sum(p.produccion?.filas ?? [], (f) => f.bib);
  const cajas = sum(p.controlProduccionDiaria?.filas ?? [], (f) => f.cajas);
  const horas = +((mins(p.encabezado.horarioSalida) - mins(p.encabezado.horarioLlegada)) / 60).toFixed(2);
  const h = (t) => sum((p.personalContratado?.filas ?? []).filter((f) => f.turno === t), (f) => f.horas * f.cantidad);
  return { botellas, bib, cajas, horas, horasContratado1: +h("1°").toFixed(1), horasContratado2: +h("2°").toFixed(1), horasMuertas: +sum(p.tiemposMuertos?.filas ?? [], (f) => f.horas).toFixed(2), placas: sum(p.filtrado?.placas ?? [], (f) => f.cantidad) };
}
export const resumen = (p) => ({
  id: p.id, modulo: p.modulo, fecha: p.fecha, estado: p.estado, cliente: p.encabezado.cliente, lugar: p.encabezado.lugar,
  movil: p.encabezado.movil, operario: p.operario, origen: p.origen, creadoEn: p.creadoEn,
  varietales: [...new Set((p.produccion?.filas ?? []).map((f) => f.varietal))], ...totales(p),
});

export function listar({ q = "", modulo, bodega, estado, desde, hasta } = {}) {
  const t = q.trim().toLowerCase();
  let rows = getDb().planillas.map(resumen);
  if (modulo) rows = rows.filter((r) => r.modulo === Number(modulo));
  if (bodega) rows = rows.filter((r) => r.cliente === bodega);
  if (estado) rows = rows.filter((r) => r.estado === estado);
  if (desde) rows = rows.filter((r) => r.fecha >= desde);
  if (hasta) rows = rows.filter((r) => r.fecha <= hasta);
  if (t) rows = rows.filter((r) => `${r.id} ${r.cliente} ${r.operario} ${r.varietales.join(" ")}`.toLowerCase().includes(t));
  return rows.sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
}
export const obtener = (id) => getDb().planillas.find((p) => p.id === id);

export function dashboard() {
  const db = getDb(), hoy = hoyStr(), d30 = restarDias(hoy, 29), d7 = restarDias(hoy, 6), mes = hoy.slice(0, 8) + "01";
  const all = db.planillas, rows = all.map(resumen);
  const r30 = rows.filter((r) => r.fecha >= d30), rMes = rows.filter((r) => r.fecha >= mes);
  const serie = [];
  for (let i = 29; i >= 0; i--) {
    const f = restarDias(hoy, i);
    const dia = rows.filter((r) => r.fecha === f);
    if (dia.length || i === 0) serie.push({ fecha: f, total: sum(dia, (r) => r.botellas) });
  }
  const group = (arr, key) => [...arr.reduce((m, r) => m.set(key(r), [...(m.get(key(r)) || []), r]), new Map())];
  const porModulo = db.modulos.map((m) => { const rs = r30.filter((r) => r.modulo === m.n); return { nombre: m.nombre, total: sum(rs, (r) => r.botellas), cantidad: rs.length }; });
  const porBodega = group(r30, (r) => r.cliente).map(([nombre, rs]) => ({ nombre, total: sum(rs, (r) => r.botellas), cantidad: rs.length })).sort((a, b) => b.total - a.total).slice(0, 6);
  const operarios = new Set(all.filter((p) => p.fecha >= d30).flatMap((p) => [p.operario, p.desinfeccion?.empleado, ...p.personalDec.filas.map((f) => f.empleado)]));
  const actividad = [...db.planillas].sort((a, b) => b.creadoEn.localeCompare(a.creadoEn)).slice(0, 7).map((p) => ({ id: p.id, modulo: p.modulo, cliente: p.encabezado.cliente, creadoEn: p.creadoEn, estado: p.estado, botellas: totales(p).botellas, origen: p.origen }));
  return {
    registradas: all.length, mes: rMes.length, completadas: rows.filter((r) => r.estado === "completada").length,
    pendientes: rows.filter((r) => r.estado === "pendiente").length, botellas30: sum(r30, (r) => r.botellas), botellasMes: sum(rMes, (r) => r.botellas),
    modulos: new Set(r30.map((r) => r.modulo)).size, modulosTotal: db.modulos.length, bodegas: new Set(r30.map((r) => r.cliente)).size,
    operarios: operarios.size, horas30: +sum(r30, (r) => r.horas).toFixed(0), horasMuertas30: +sum(r30, (r) => r.horasMuertas).toFixed(1),
    serie, porModulo, porBodega, actividad,
  };
}

export function modulosResumen() {
  const db = getDb(), hoy = hoyStr(), d30 = restarDias(hoy, 29);
  return db.modulos.map((m) => {
    const rs = db.planillas.filter((p) => p.modulo === m.n).map(resumen).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const r30 = rs.filter((r) => r.fecha >= d30);
    return { ...m, total: rs.length, pendientes: rs.filter((r) => r.estado === "pendiente").length, botellas30: sum(r30, (r) => r.botellas), bodegas: [...new Set(r30.map((r) => r.cliente))], ultima: rs[0]?.fecha ?? null, activo: r30.length > 0 };
  });
}

export function historial() {
  const rows = getDb().planillas.map(resumen);
  const meses = [...rows.reduce((m, r) => m.set(r.fecha.slice(0, 7), [...(m.get(r.fecha.slice(0, 7)) || []), r]), new Map())]
    .map(([mes, rs]) => ({ mes, planillas: rs.length, botellas: sum(rs, (r) => r.botellas), horas: +sum(rs, (r) => r.horas).toFixed(0) })).sort((a, b) => b.mes.localeCompare(a.mes));
  const bodegas = [...rows.reduce((m, r) => m.set(r.cliente, [...(m.get(r.cliente) || []), r]), new Map())]
    .map(([nombre, rs]) => ({ nombre, planillas: rs.length, botellas: sum(rs, (r) => r.botellas), ultima: rs.map((r) => r.fecha).sort().at(-1), varietales: [...new Set(rs.flatMap((r) => r.varietales))].slice(0, 4).join(", ") })).sort((a, b) => b.botellas - a.botellas);
  return { meses, bodegas };
}

// ---- Escritura desde la tablet ----
const req = (v) => typeof v === "string" && v.trim().length > 0;
export function validarPlanilla(b) {
  const e = b.encabezado ?? {}, err = [];
  if (!req(e.cliente)) err.push("Falta el cliente o bodega.");
  if (!req(e.lugar)) err.push("Falta el lugar de embotellado.");
  if (!/^\d{2}:\d{2}$/.test(e.horarioLlegada ?? "") || !/^\d{2}:\d{2}$/.test(e.horarioSalida ?? "")) err.push("Completá los horarios de ingreso y salida.");
  else if (mins(e.horarioSalida) <= mins(e.horarioLlegada)) err.push("El horario de salida debe ser posterior al de ingreso.");
  if (!req(e.responsable)) err.push("Falta el responsable de maquinaria.");
  if (!req(e.movil)) err.push("Falta la unidad móvil.");
  if (!(b.produccion?.filas?.length)) err.push("Cargá al menos una fila de producción.");
  if (!b.firma?.servicio?.imagen) err.push("Falta la firma del responsable.");
  return err;
}
export function crearPlanilla(modulo, b) {
  const db = getDb();
  if (b.idLocal && db.planillas.some((p) => p.idLocal === b.idLocal)) return { duplicada: db.planillas.find((p) => p.idLocal === b.idLocal) };
  const n = Math.max(0, ...db.planillas.map((p) => Number(p.id.slice(2)))) + 1;
  const ahora = new Date();
  const p = {
    id: `P-${String(n).padStart(4, "0")}`, idLocal: b.idLocal ?? null, modulo: Number(modulo), fecha: b.fecha || hoyStr(), creadoEn: ahora.toISOString(), origen: "tablet",
    operario: b.operario || "Operario", estado: b.firma?.bodega?.imagen ? "completada" : "pendiente",
    encabezado: b.encabezado, produccion: b.produccion, controlProduccionDiaria: b.controlProduccionDiaria ?? { filas: [] }, filtrado: b.filtrado ?? { placas: [], cartucho: {} },
    desinfeccion: b.desinfeccion ?? { empleado: "", procesos: [] }, controlEnologico: b.controlEnologico ?? { pcc1: [], pcc2: [] }, insumos: b.insumos ?? { items: {}, observaciones: "" },
    traslado: b.traslado ?? {}, personalContratado: b.personalContratado ?? { filas: [] }, horasExtras: b.horasExtras ?? { filas: [] }, personalDec: b.personalDec ?? { filas: [] },
    tiemposMuertos: b.tiemposMuertos ?? { filas: [] }, firma: { servicio: b.firma.servicio, bodega: b.firma.bodega ?? null },
  };
  db.planillas.push(p); db.eventos.push({ planilla: p.id, modulo: p.modulo, evento: "Sincronizada", fecha: p.creadoEn }); persist();
  return { planilla: p };
}
export function registrarConformidad(id, bodega) {
  const p = obtener(id); if (!p) return null;
  p.firma.bodega = bodega; p.estado = "completada"; persist(); return p;
}
