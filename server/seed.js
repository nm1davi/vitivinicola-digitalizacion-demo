// Datos ficticios y reproducibles. Ningún nombre corresponde a empresas ni personas reales.
const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const EMPRESA = { nombre: "Altos del Sur", detalle: "Servicio de embotellado móvil" };
export const BODEGAS = [
  { id: 1, nombre: "Bodega Piedra Azul", lugar: "Planta Ruta 60, km 14" },
  { id: 2, nombre: "Finca Las Tres Acequias", lugar: "Finca, camino a la sierra" },
  { id: 3, nombre: "Viñedos del Altillo", lugar: "Planta principal" },
  { id: 4, nombre: "Bodega Aguas Claras", lugar: "Planta de fraccionamiento" },
  { id: 5, nombre: "Finca El Sauzal", lugar: "Sala de embotellado" },
  { id: 6, nombre: "Bodega Cumbres del Este", lugar: "Nave 2" },
];
export const MODULOS = [1, 2, 3, 4, 5].map((n) => ({ n, nombre: `Módulo ${n}`, usuario: `modulo${n}`, movil: n }));
export const MOVILES = ["1", "2", "3", "4", "5", "6"];
export const ENCARGADOS = ["Rodrigo Salvatierra", "Marcela Ortuño", "Hernán Quiroga"];
export const OPERARIOS = [
  ["Facundo Argañaraz", 101], ["Silvana Peralta", 102], ["Cristian Moyano", 103], ["Lucía Barrionuevo", 104],
  ["Matías Echegaray", 105], ["Noelia Videla", 106], ["Damián Cuello", 107], ["Gabriela Tapia", 108],
  ["Ezequiel Pizarro", 109], ["Romina Leiva", 110], ["Sergio Alcaraz", 111], ["Paula Maturano", 112],
].map(([nombre, n], i) => ({ id: i + 1, nombre, nEmpleado: String(n) }));
export const VARIETALES = ["Malbec", "Cabernet Sauvignon", "Chardonnay", "Syrah", "Bonarda", "Torrontés", "Blend tinto", "Sauvignon Blanc"];
export const SERVICIOS = ["Ll - Tap - Cap", "Ll y Tap", "Vestido", "Full"];
export const TIPOS_BOTELLA = ["Bordelesa 750 cc", "Borgoña 750 cc", "Bordelesa liviana 750 cc", "Bordelesa 375 cc"];
export const PROCESOS_DESINFECCION = ["DESINCRUSTANTE", "NEUTRALIZANTE", "QUÍMICA", "TÉRMICA"];
export const CAJAS = [6, 12, 16, 24];
export const INSUMOS = [
  ["acidoCitrico", "Ácido cítrico", "kg"], ["alcalino", "Alcalino", "kg"], ["bobinaPapel", "Bobina de papel", "u"],
  ["carbonico", "Carbónico", "kg"], ["mantenimiento", "Mantenimiento", "u"], ["nitrogeno", "Nitrógeno", "m³"],
  ["otros", "Otros", "u"], ["peracetico", "Peracético", "l"], ["rolloCinta", "Rollo de cinta", "u"], ["tubos", "Tubo/s", "u"],
].map(([key, nombre, unidad]) => ({ key, nombre, unidad }));

export function firmaSvg(rnd) {
  const w = 300, h = 110;
  let x = 18 + rnd() * 20, y = 60 + rnd() * 20;
  let d = `M${x.toFixed(1)},${y.toFixed(1)}`;
  const n = 5 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const cx = x + 18 + rnd() * 26, cy = 20 + rnd() * 70;
    x = Math.min(w - 20, x + 28 + rnd() * 30); y = 30 + rnd() * 55;
    d += ` Q${cx.toFixed(1)},${cy.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
  }
  d += ` l${(20 + rnd() * 30).toFixed(1)},${(rnd() * 8 - 4).toFixed(1)}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="#1d2b5c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const hm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };

export function buildDemoData({ hoy = new Date(), seed = 71, dias = 90 } = {}) {
  const rnd = prng(seed);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const int = (a, b) => Math.floor(a + rnd() * (b - a + 1));
  const planillas = [];
  let id = 1;
  const modOps = Object.fromEntries(MODULOS.map((m) => [m.n, OPERARIOS.filter((_, i) => i % 5 === (m.n - 1) % 5 || i % 7 === m.n % 7).slice(0, 5)]));

  for (let d = dias; d >= 0; d--) {
    const f = new Date(hoy); f.setDate(hoy.getDate() - d);
    if (f.getDay() === 0 || f.getDay() === 6 && rnd() < 0.6) continue;
    for (const m of MODULOS) {
      if (rnd() > 0.55) continue;
      const bodega = BODEGAS[(m.n + Math.floor(d / 4)) % BODEGAS.length];
      const llegada = 7 * 60 + int(0, 4) * 15, horas = 8 + int(0, 3), salida = llegada + horas * 60;
      const ops = modOps[m.n].length ? modOps[m.n] : OPERARIOS.slice(0, 5);
      const encargado = pick(ENCARGADOS);
      const tasa = int(1500, 2100);
      const total = Math.round((horas - 1.2) * tasa / 100) * 100;
      const n = int(1, 3);
      const partes = Array.from({ length: n }, () => ({ v: pick(VARIETALES), s: pick(SERVICIOS), t: pick(TIPOS_BOTELLA), w: 0.4 + rnd() }));
      const sw = partes.reduce((a, p) => a + p.w, 0);
      const filas = partes.map((p, i) => ({
        servicio: p.s, varietal: p.v, tanque: `T-${int(1, 24)}`, terceros: rnd() < 0.15 ? "Sí" : "No", tipoBotella: p.t,
        botellas: Math.round((total * p.w) / sw / 50) * 50, bib: rnd() < 0.2 ? int(20, 120) : 0,
      }));
      const ctrlDiaria = filas.map((p) => {
        const porCaja = pick(CAJAS);
        return { varietal: p.varietal, servicio: p.servicio, botellas: p.botellas, porCaja, cajas: Math.floor(p.botellas / porCaja), bib: p.bib, almacenamiento: pick(["Palet", "Canasto"]) };
      });
      const pcc = (k) => filas.map((p, i) => k === 1
        ? { tipoVino: p.varietal, trazabilidad: `L${f.getFullYear() % 100}${pad(f.getMonth() + 1)}${pad(f.getDate())}-${m.n}${i + 1}`, botellas: p.botellas, vidrioOk: rnd() < 0.95 ? "SI" : "NO" }
        : { tipoVino: p.varietal, temp: int(14, 19), o2: (0.3 + rnd() * 0.9).toFixed(2), vacio: (0.4 + rnd() * 0.5).toFixed(2), torque: int(8, 14), tapon: pick(["Corcho", "Rosca", "Sintético"]), espacio: int(14, 19), vol: int(748, 756) });
      const placas = ["1°", "2°", "3°"].slice(0, int(1, 3)).map((a) => ({ armado: a, tipo: pick(["K 100", "K 150", "EK 1"]), estado: pick(["Nuevo", "Regenerado"]), cantidad: int(20, 80) }));
      const insumos = Object.fromEntries(INSUMOS.map((i) => [i.key, rnd() < 0.6 ? int(1, 12) : 0]));
      const proceso = []; let t0 = llegada + 20;
      for (const k of PROCESOS_DESINFECCION) { const dur = k === "TÉRMICA" ? int(30, 50) : int(15, 30); proceso.push({ key: k, inicio: hm(t0), fin: hm(t0 + dur) }); t0 += dur + 5; }
      const personalFilas = [];
      const nCont = int(2, 4);
      for (let i = 0; i < nCont; i++) {
        const turno = i % 2 ? "2°" : "1°";
        const ing = turno === "1°" ? llegada : llegada + 4 * 60, sal = turno === "1°" ? Math.min(salida, ing + 8 * 60) : salida;
        personalFilas.push({ turno, proveedor: pick(["Bodega", "Altos del Sur"]), cargo: pick(["Operario de línea", "Palletizador", "Etiquetado", "Auxiliar"]), cantidad: int(1, 3), ingreso: hm(ing), salida: hm(sal), horas: +((sal - ing) / 60).toFixed(1) });
      }
      const hs = ops.slice(0, int(1, 3)).map((o) => ({ empleado: o.nombre, nEmpleado: o.nEmpleado, hs50: int(0, 3), hs100: rnd() < 0.2 ? int(1, 4) : 0, sabados: f.getDay() === 6 ? 1 : 0, sabados4: 0 }));
      const muertos = rnd() < 0.55 ? [{ motivo: pick(["Bodega", "Altos del Sur", "Otros"]), detalle: pick(["Espera de vino", "Cambio de formato", "Falta de insumos", "Ajuste de llenadora"]), desde: hm(llegada + 180), hasta: hm(llegada + 180 + int(1, 4) * 15), horas: 0 }] : [];
      muertos.forEach((r) => (r.horas = +((toMin(r.hasta) - toMin(r.desde)) / 60).toFixed(2)));
      const firmaServicio = { encargado, aclaracion: encargado, imagen: firmaSvg(rnd) };
      const pendiente = d <= 3 && rnd() < 0.5;
      let creado = new Date(f); creado.setHours(Math.floor(salida / 60), salida % 60 + 12);
      if (creado > hoy) creado = new Date(hoy.getTime() - Math.floor(rnd() * 150 + 20) * 60000);
      planillas.push({
        id: `P-${String(id++).padStart(4, "0")}`, modulo: m.n, fecha: ymd(f), creadoEn: creado.toISOString(), origen: "demo",
        operario: ops[0].nombre, estado: pendiente ? "pendiente" : "completada",
        encabezado: { cliente: bodega.nombre, lugar: bodega.lugar, horarioLlegada: hm(llegada), horarioSalida: hm(salida), responsable: pick(["Andrea Funes", "Julián Carrizo", "Mariana Oviedo", "Esteban Lorca"]), movil: String(m.movil) },
        produccion: { filas }, controlProduccionDiaria: { filas: ctrlDiaria },
        filtrado: { placas, cartucho: { tipo: pick(["Cartucho 0,45 µm", "Cartucho 0,65 µm"]), cantidad: int(1, 4) } },
        desinfeccion: { empleado: ops[1 % ops.length].nombre, procesos: proceso },
        controlEnologico: { pcc1: pcc(1), pcc2: pcc(2) }, insumos: { items: insumos, observaciones: rnd() < 0.4 ? pick(["Sin novedades.", "Se repuso nitrógeno a media jornada.", "Limpieza adicional de llenadora."]) : "" },
        traslado: { conductor: ops[2 % ops.length].nombre, km: int(8, 140), personas: int(2, 5) },
        personalContratado: { filas: personalFilas }, horasExtras: { filas: hs },
        personalDec: { filas: ops.slice(0, int(3, 5)).map((o) => ({ empleado: o.nombre, trabajo: true })) },
        tiemposMuertos: { filas: muertos },
        firma: { servicio: firmaServicio, bodega: pendiente ? null : { aclaracion: pick(["Responsable de bodega", "Jefe de planta", "Enólogo"]), imagen: firmaSvg(rnd) } },
      });
    }
  }
  const sync = planillas.slice(-12).map((p) => ({ planilla: p.id, modulo: p.modulo, evento: "Sincronizada", fecha: p.creadoEn }));
  return {
    empresa: EMPRESA, bodegas: BODEGAS, modulos: MODULOS, moviles: MOVILES, encargados: ENCARGADOS, operarios: OPERARIOS,
    cuentas: [
      { usuario: "admin", nombre: "Administración", rol: "admin" },
      ...MODULOS.map((m) => ({ usuario: m.usuario, nombre: m.nombre, rol: "modulo", modulo: m.n })),
    ],
    password: "demo1234", planillas, eventos: sync, generado: ymd(hoy),
  };
}
