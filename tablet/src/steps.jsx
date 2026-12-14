import { Field, Txt, Time, Sel, Num, Seg, Block, Rows, Total, ErrBox, I, D } from "./ui.jsx";
import Signature from "./Signature.jsx";
import * as C from "./catalog.js";

const mins = (s) => (s ? +s.slice(0, 2) * 60 + +s.slice(3) : 0);
const horas = (a, b) => (a && b && mins(b) > mins(a) ? +((mins(b) - mins(a)) / 60).toFixed(2) : 0);
const sum = (a, f) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
const fmt = (n) => new Intl.NumberFormat("es-AR").format(n);

export const blank = {
  prod: () => ({ servicio: "", varietal: "", tanque: "", terceros: "No", tipoBotella: "", botellas: "", bib: 0 }),
  placa: () => ({ armado: "1°", tipo: "", estado: "Nuevo", cantidad: "" }),
  contratado: () => ({ turno: "1°", proveedor: "", cargo: "", cantidad: 1, ingreso: "", salida: "", horas: 0 }),
  extra: () => ({ empleado: "", nEmpleado: "", hs50: 0, hs100: 0, sabados: 0, sabados4: 0 }),
  muerto: () => ({ motivo: "", detalle: "", desde: "", hasta: "", horas: 0 }),
};

// Sincroniza las secciones derivadas de la producción (control diario y PCC) sin perder lo ya cargado.
export function derivar(d) {
  const f = d.produccion.filas;
  const diaria = f.map((p, i) => { const o = d.controlProduccionDiaria.filas[i] ?? {}; const porCaja = o.porCaja || 12; const bot = Number(p.botellas) || 0;
    return { varietal: p.varietal, servicio: p.servicio, botellas: bot, porCaja, cajas: Math.floor(bot / porCaja), bib: Number(p.bib) || 0, almacenamiento: o.almacenamiento ?? "" }; });
  const pcc1 = f.map((p, i) => ({ trazabilidad: "", vidrioOk: "", ...(d.controlEnologico.pcc1[i] ?? {}), tipoVino: p.varietal, botellas: Number(p.botellas) || 0 }));
  const pcc2 = f.map((p, i) => ({ temp: "", o2: "", vacio: "", torque: "", tapon: "", espacio: "", vol: "", ...(d.controlEnologico.pcc2[i] ?? {}), tipoVino: p.varietal }));
  return { ...d, controlProduccionDiaria: { filas: diaria }, controlEnologico: { pcc1, pcc2 } };
}

export function validar(id, d) {
  const e = new Set(), need = (k, v) => { if (v === "" || v == null || v === false) e.add(k); };
  if (id === "servicio") { const h = d.encabezado; need("lugar", h.lugar?.trim()); need("ing", h.horarioLlegada); need("sal", h.horarioSalida); need("resp", h.responsable?.trim()); need("movil", h.movil);
    if (h.horarioLlegada && h.horarioSalida && mins(h.horarioSalida) <= mins(h.horarioLlegada)) e.add("sal"); }
  if (id === "produccion") { d.produccion.filas.forEach((r, i) => { need(`p.${i}.servicio`, r.servicio); need(`p.${i}.varietal`, r.varietal); need(`p.${i}.tipo`, r.tipoBotella); if (!(Number(r.botellas) > 0)) e.add(`p.${i}.bot`); }); }
  if (id === "diaria") d.controlProduccionDiaria.filas.forEach((r, i) => need(`c.${i}.alm`, r.almacenamiento));
  if (id === "desinfeccion") { need("des.emp", d.desinfeccion.empleado); d.desinfeccion.procesos.forEach((p, i) => { if ((p.inicio && !p.fin) || (!p.inicio && p.fin) || (p.inicio && p.fin && mins(p.fin) <= mins(p.inicio))) e.add(`des.${i}`); }); }
  if (id === "pcc") { d.controlEnologico.pcc1.forEach((r, i) => { need(`pcc1.${i}.tr`, r.trazabilidad?.trim()); need(`pcc1.${i}.ok`, r.vidrioOk); }); d.controlEnologico.pcc2.forEach((r, i) => need(`pcc2.${i}.t`, r.temp)); }
  if (id === "insumos") { need("tr.cond", d.traslado.conductor); need("tr.km", d.traslado.km); }
  if (id === "personal") { if (!d.personalDec.filas.length) e.add("dec"); d.personalContratado.filas.forEach((r, i) => { need(`pc.${i}.prov`, r.proveedor); need(`pc.${i}.ing`, r.ingreso); need(`pc.${i}.sal`, r.salida); if (r.ingreso && r.salida && mins(r.salida) <= mins(r.ingreso)) e.add(`pc.${i}.sal`); }); d.horasExtras.filas.forEach((r, i) => need(`he.${i}`, r.empleado)); }
  if (id === "muertos") d.tiemposMuertos.filas.forEach((r, i) => { need(`tm.${i}.m`, r.motivo); need(`tm.${i}.d`, r.desde); need(`tm.${i}.h`, r.hasta); if (r.desde && r.hasta && mins(r.hasta) <= mins(r.desde)) e.add(`tm.${i}.h`); });
  if (id === "firmas") { need("f.enc", d.firma.servicio.encargado); need("f.img", d.firma.servicio.imagen); }
  return e;
}
export const MENSAJES = { servicio: "Completá lugar, horarios (la salida debe ser posterior al ingreso), responsable y móvil.", produccion: "Cada fila necesita servicio, varietal, tipo de botella y una cantidad mayor a cero.", diaria: "Indicá el almacenamiento de cada fila.", desinfeccion: "Elegí el empleado. Cada proceso con hora necesita inicio y fin válidos.", pcc: "Completá la trazabilidad, si el vidrio es conforme y la temperatura de cada vino.", insumos: "Completá quién traslada y los kilómetros.", personal: "Marcá quién trabajó y completá proveedor y horarios del personal contratado.", muertos: "Cada tiempo muerto necesita motivo y un rango de horas válido.", firmas: "Elegí al encargado y firmá para continuar." };

export function Steps({ id, d, set, put, s }) {
  const up = (key) => (patch) => set((x) => ({ ...x, [key]: { ...x[key], ...patch } }));
  if (id === "servicio") { const h = d.encabezado, u = up("encabezado"); return <>
    <Block title="Datos del servicio">
      <div className="g2"><Field label="Cliente / bodega"><div className="fixed"><I d={D.bodega} s={22} /> {h.cliente}</div></Field><Field label="Fecha"><div className="fixed">{new Date(d.fecha + "T12:00").toLocaleDateString("es-AR", { day: "2-digit", month: "long", year: "numeric" })}</div></Field>
      <Field label="Lugar de embotellado" k="lugar"><Txt k="lugar" value={h.lugar} onChange={(v) => u({ lugar: v })} placeholder="Ingresar lugar" /></Field>
      <Field label="Responsable de maquinaria" k="resp"><Txt k="resp" value={h.responsable} onChange={(v) => u({ responsable: v })} placeholder="Ingresar responsable" /></Field></div>
    </Block>
    <Block title="Horarios y unidad móvil"><div className="g3">
      <Field label="Horario de ingreso" k="ing"><Time k="ing" value={h.horarioLlegada} onChange={(v) => u({ horarioLlegada: v })} /></Field>
      <Field label="Horario de salida" k="sal" hint="Debe ser posterior al ingreso"><Time k="sal" value={h.horarioSalida} onChange={(v) => u({ horarioSalida: v })} /></Field>
      <Field label="Unidad móvil" k="movil"><Sel k="movil" value={h.movil} onChange={(v) => u({ movil: v })} options={s.moviles.map((m) => [m, `Móvil ${m}`])} placeholder="Seleccionar móvil" /></Field></div>
      {h.horarioLlegada && h.horarioSalida && horas(h.horarioLlegada, h.horarioSalida) > 0 && <Total>Duración del servicio: <b>{horas(h.horarioLlegada, h.horarioSalida)} h</b></Total>}</Block></>; }

  if (id === "produccion") { const f = d.produccion.filas, tb = sum(f, (r) => r.botellas), bb = sum(f, (r) => r.bib); return <Block title="Producción">
    <Rows rows={f} onChange={(r) => set((x) => ({ ...x, produccion: { filas: r } }))} blank={blank.prod} min={1} add="Agregar producción" titulo="Producción" render={(r, p, i) => <>
      <Field label="Servicio" k={`p.${i}.servicio`}><Sel k={`p.${i}.servicio`} value={r.servicio} onChange={(v) => p({ servicio: v })} options={C.SERVICIOS} /></Field>
      <Field label="Varietal" k={`p.${i}.varietal`}><Sel k={`p.${i}.varietal`} value={r.varietal} onChange={(v) => p({ varietal: v })} options={s.varietales} /></Field>
      <Field label="Tipo de botella" k={`p.${i}.tipo`}><Sel k={`p.${i}.tipo`} value={r.tipoBotella} onChange={(v) => p({ tipoBotella: v })} options={C.TIPOS_BOTELLA} /></Field>
      <Field label="Tanque"><Txt value={r.tanque} onChange={(v) => p({ tanque: v })} placeholder="T-12" /></Field>
      <Field label="Cantidad de botellas" k={`p.${i}.bot`}><Num k={`p.${i}.bot`} value={r.botellas} onChange={(v) => p({ botellas: v })} step={50} /></Field>
      <Field label="Cantidad de bag in box"><Num value={r.bib} onChange={(v) => p({ bib: v })} step={10} /></Field>
      <Field label="Terceros"><Seg value={r.terceros} onChange={(v) => p({ terceros: v })} options={["No", "Sí"]} /></Field></>} />
    <Total>Total de botellas: <b>{fmt(tb)}</b> · Total de bag in box: <b>{fmt(bb)}</b></Total></Block>; }

  if (id === "diaria") { const f = d.controlProduccionDiaria.filas; return <Block title="Control de producción diaria">
    <p className="hint">Se completa con lo cargado en producción. Elegí cuántas botellas van por caja y dónde se almacenan.</p>
    <div className="rows">{f.map((r, i) => <div className="row" key={i}><div className="row__h"><strong>{r.varietal} · {r.servicio}</strong><span className="muted">{fmt(r.botellas)} botellas</span></div><div className="row__g">
      <Field label="Botellas por caja"><Seg value={r.porCaja} onChange={(v) => set((x) => { const a = [...x.controlProduccionDiaria.filas]; a[i] = { ...a[i], porCaja: v, cajas: Math.floor(a[i].botellas / v) }; return { ...x, controlProduccionDiaria: { filas: a } }; })} options={C.CAJAS.map((c) => [c, `x ${c}`])} /></Field>
      <Field label="Almacenamiento" k={`c.${i}.alm`}><Seg k={`c.${i}.alm`} value={r.almacenamiento} onChange={(v) => set((x) => { const a = [...x.controlProduccionDiaria.filas]; a[i] = { ...a[i], almacenamiento: v }; return { ...x, controlProduccionDiaria: { filas: a } }; })} options={C.ALMACENAMIENTO} /></Field>
      <Field label="Cajas resultantes"><div className="fixed fixed--num">{fmt(r.cajas)}</div></Field></div></div>)}</div>
    <Total>Total de cajas: <b>{fmt(sum(f, (r) => r.cajas))}</b></Total></Block>; }

  if (id === "filtrado") { const f = d.filtrado.placas, u = (p) => set((x) => ({ ...x, filtrado: { ...x.filtrado, ...p } })); return <><Block title="Filtración · placas">
    <Rows rows={f} onChange={(r) => u({ placas: r })} blank={blank.placa} add="Agregar armado" titulo="Armado" render={(r, p) => <>
      <Field label="Armado"><Seg value={r.armado} onChange={(v) => p({ armado: v })} options={["1°", "2°", "3°"]} /></Field>
      <Field label="Tipo de placas"><Sel value={r.tipo} onChange={(v) => p({ tipo: v })} options={C.TIPOS_PLACA} /></Field>
      <Field label="Estado"><Seg value={r.estado} onChange={(v) => p({ estado: v })} options={["Nuevo", "Regenerado"]} /></Field>
      <Field label="Cantidad"><Num value={r.cantidad} onChange={(v) => p({ cantidad: v })} /></Field></>} />
    <Total>Total de placas: <b>{sum(f, (r) => r.cantidad)}</b></Total></Block>
    <Block title="Cartucho"><div className="g2"><Field label="Tipo de cartucho"><Sel value={d.filtrado.cartucho.tipo} onChange={(v) => u({ cartucho: { ...d.filtrado.cartucho, tipo: v } })} options={C.TIPOS_CARTUCHO} /></Field><Field label="Cantidad"><Num value={d.filtrado.cartucho.cantidad} onChange={(v) => u({ cartucho: { ...d.filtrado.cartucho, cantidad: v } })} /></Field></div></Block></>; }

  if (id === "desinfeccion") { const x = d.desinfeccion, setP = (i, p) => set((y) => ({ ...y, desinfeccion: { ...y.desinfeccion, procesos: y.desinfeccion.procesos.map((q, n) => (n === i ? { ...q, ...p } : q)) } })); return <Block title="Desinfección">
    <Field label="Empleado responsable" k="des.emp"><Sel k="des.emp" value={x.empleado} onChange={(v) => set((y) => ({ ...y, desinfeccion: { ...y.desinfeccion, empleado: v } }))} options={s.operarios.map((o) => o.nombre)} placeholder="Seleccionar empleado" /></Field>
    <div className="rows">{x.procesos.map((p, i) => <div className="row" key={p.key}><div className="row__h"><strong>{p.key}</strong>{p.inicio && p.fin && horas(p.inicio, p.fin) > 0 && <span className="muted">{Math.round(horas(p.inicio, p.fin) * 60)} min</span>}</div>
      <div className="row__g"><Field label="Hora de inicio" k={`des.${i}`}><Time k={`des.${i}`} value={p.inicio} onChange={(v) => setP(i, { inicio: v })} /></Field><Field label="Hora de finalizado" k={`des.${i}`}><Time k={`des.${i}`} value={p.fin} onChange={(v) => setP(i, { fin: v })} /></Field></div></div>)}</div></Block>; }

  if (id === "pcc") { const { pcc1, pcc2 } = d.controlEnologico, u = (k, i, p) => set((y) => ({ ...y, controlEnologico: { ...y.controlEnologico, [k]: y.controlEnologico[k].map((r, n) => (n === i ? { ...r, ...p } : r)) } })); return <>
    <Block title="Control de vidrio · PCC1">{pcc1.map((r, i) => <div className="row" key={i}><div className="row__h"><strong>{r.tipoVino}</strong><span className="muted">{fmt(r.botellas)} botellas</span></div><div className="row__g">
      <Field label="Trazabilidad" k={`pcc1.${i}.tr`}><Txt k={`pcc1.${i}.tr`} value={r.trazabilidad} onChange={(v) => u("pcc1", i, { trazabilidad: v })} placeholder="Lote" /></Field>
      <Field label="Vidrio conforme" k={`pcc1.${i}.ok`}><Seg k={`pcc1.${i}.ok`} value={r.vidrioOk} onChange={(v) => u("pcc1", i, { vidrioOk: v })} options={[["SI", "Sí"], ["NO", "No"]]} /></Field></div></div>)}</Block>
    <Block title="Control de presión · PCC2">{pcc2.map((r, i) => <div className="row" key={i}><div className="row__h"><strong>{r.tipoVino}</strong></div><div className="row__g row__g--4">
      <Field label="Temperatura" k={`pcc2.${i}.t`}><Num k={`pcc2.${i}.t`} value={r.temp} onChange={(v) => u("pcc2", i, { temp: v })} unit="°C" /></Field>
      <Field label="O₂"><Num value={r.o2} onChange={(v) => u("pcc2", i, { o2: v })} step={0.1} unit="ppm" /></Field>
      <Field label="Vacío"><Num value={r.vacio} onChange={(v) => u("pcc2", i, { vacio: v })} step={0.1} unit="kg/cm²" /></Field>
      <Field label="Torque"><Num value={r.torque} onChange={(v) => u("pcc2", i, { torque: v })} /></Field>
      <Field label="Tapón"><Sel value={r.tapon} onChange={(v) => u("pcc2", i, { tapon: v })} options={C.TAPONES} /></Field>
      <Field label="Espacio"><Num value={r.espacio} onChange={(v) => u("pcc2", i, { espacio: v })} unit="mm" /></Field>
      <Field label="Volumen"><Num value={r.vol} onChange={(v) => u("pcc2", i, { vol: v })} unit="cm³" /></Field></div></div>)}</Block></>; }

  if (id === "insumos") { const ins = d.insumos, t = d.traslado; return <>
    <Block title="Gastos de insumos"><div className="g3 g3--ins">{C.INSUMOS.map(([k, n, un]) => <Field label={n} key={k}><Num value={ins.items[k] ?? 0} unit={un} onChange={(v) => set((x) => ({ ...x, insumos: { ...x.insumos, items: { ...x.insumos.items, [k]: v } } }))} /></Field>)}</div>
      <Field label="Observaciones" wide><textarea className="ti ti--area" rows={3} value={ins.observaciones} onChange={(e) => set((x) => ({ ...x, insumos: { ...x.insumos, observaciones: e.target.value } }))} placeholder="Novedades del servicio" /></Field></Block>
    <Block title="Traslado"><div className="g3"><Field label="Quién traslada" k="tr.cond"><Sel k="tr.cond" value={t.conductor} onChange={(v) => up("traslado")({ conductor: v })} options={s.operarios.map((o) => o.nombre)} /></Field>
      <Field label="Kilómetros realizados" k="tr.km"><Num k="tr.km" value={t.km} onChange={(v) => up("traslado")({ km: v })} unit="km" step={5} /></Field>
      <Field label="Cantidad de personas"><Num value={t.personas} onChange={(v) => up("traslado")({ personas: v })} /></Field></div></Block></>; }

  if (id === "personal") { const pc = d.personalContratado.filas, he = d.horasExtras.filas, dec = d.personalDec.filas.map((x) => x.empleado);
    const calc = (r) => ({ ...r, horas: horas(r.ingreso, r.salida) });
    return <>
    <Block title="Personal que trabajó" aside={dec.length ? <span className="muted">{dec.length} seleccionados</span> : null}>
      <ErrBox k="dec" className="chips">{s.operarios.map((o) => { const on = dec.includes(o.nombre); return <button type="button" key={o.id} className={`pill${on ? " on" : ""}`} aria-pressed={on} onClick={() => set((x) => ({ ...x, personalDec: { filas: on ? x.personalDec.filas.filter((f) => f.empleado !== o.nombre) : [...x.personalDec.filas, { empleado: o.nombre, trabajo: true }] } }))}>{on && <I d={D.check} s={20} />}{o.nombre}</button>; })}</ErrBox></Block>
    <Block title="Personal contratado"><Rows rows={pc} onChange={(r) => set((x) => ({ ...x, personalContratado: { filas: r } }))} blank={blank.contratado} add="Agregar personal" titulo="Personal" render={(r, p, i) => <>
      <Field label="Turno"><Seg value={r.turno} onChange={(v) => p({ turno: v })} options={["1°", "2°"]} /></Field>
      <Field label="Proveedor" k={`pc.${i}.prov`}><Sel k={`pc.${i}.prov`} value={r.proveedor} onChange={(v) => p({ proveedor: v })} options={C.PROVEEDORES} /></Field>
      <Field label="Cargo"><Sel value={r.cargo} onChange={(v) => p({ cargo: v })} options={C.CARGOS} /></Field>
      <Field label="Cantidad"><Num value={r.cantidad} min={1} onChange={(v) => p({ cantidad: v })} /></Field>
      <Field label="Horario de ingreso" k={`pc.${i}.ing`}><Time k={`pc.${i}.ing`} value={r.ingreso} onChange={(v) => p(calc({ ...r, ingreso: v }))} /></Field>
      <Field label="Horario de salida" k={`pc.${i}.sal`}><Time k={`pc.${i}.sal`} value={r.salida} onChange={(v) => p(calc({ ...r, salida: v }))} /></Field>
      <Field label="Horas"><div className="fixed fixed--num">{r.horas || 0}</div></Field></>} />
      <Total>Total de horas 1° turno: <b>{sum(pc.filter((r) => r.turno === "1°"), (r) => r.horas * r.cantidad)}</b> · 2° turno: <b>{sum(pc.filter((r) => r.turno === "2°"), (r) => r.horas * r.cantidad)}</b></Total></Block>
    <Block title="Horas extras del personal"><Rows rows={he} onChange={(r) => set((x) => ({ ...x, horasExtras: { filas: r } }))} blank={blank.extra} add="Agregar horas extras" titulo="Empleado" render={(r, p, i) => <>
      <Field label="Empleado" k={`he.${i}`}><Sel k={`he.${i}`} value={r.empleado} onChange={(v) => p({ empleado: v, nEmpleado: s.operarios.find((o) => o.nombre === v)?.nEmpleado ?? "" })} options={s.operarios.map((o) => o.nombre)} /></Field>
      <Field label="N° de empleado"><div className="fixed fixed--num">{r.nEmpleado || "—"}</div></Field>
      <Field label="Hs 50%"><Num value={r.hs50} onChange={(v) => p({ hs50: v })} /></Field><Field label="Hs 100%"><Num value={r.hs100} onChange={(v) => p({ hs100: v })} /></Field>
      <Field label="Sábados"><Num value={r.sabados} onChange={(v) => p({ sabados: v })} /></Field><Field label="Sábados + 4 hs"><Num value={r.sabados4} onChange={(v) => p({ sabados4: v })} /></Field></>} /></Block></>; }

  if (id === "muertos") { const f = d.tiemposMuertos.filas; return <Block title="Medición de tiempos muertos"><Rows rows={f} onChange={(r) => set((x) => ({ ...x, tiemposMuertos: { filas: r } }))} blank={blank.muerto} add="Agregar tiempo muerto" titulo="Tiempo muerto" render={(r, p, i) => <>
    <Field label="Motivo" k={`tm.${i}.m`}><Sel k={`tm.${i}.m`} value={r.motivo} onChange={(v) => p({ motivo: v })} options={C.MOTIVOS} /></Field>
    <Field label="Detalle"><Txt value={r.detalle} onChange={(v) => p({ detalle: v })} placeholder="Qué ocurrió" /></Field>
    <Field label="Desde" k={`tm.${i}.d`}><Time k={`tm.${i}.d`} value={r.desde} onChange={(v) => p({ desde: v, horas: horas(v, r.hasta) })} /></Field>
    <Field label="Hasta" k={`tm.${i}.h`}><Time k={`tm.${i}.h`} value={r.hasta} onChange={(v) => p({ hasta: v, horas: horas(r.desde, v) })} /></Field>
    <Field label="Cantidad de horas"><div className="fixed fixed--num">{r.horas || 0}</div></Field></>} />
    {!f.length && <p className="hint">Si no hubo tiempos muertos, continuá con el siguiente paso.</p>}<Total>Total de horas: <b>{+sum(f, (r) => r.horas).toFixed(2)}</b></Total></Block>; }

  if (id === "firmas") { const f = d.firma, u = (k, p) => set((x) => ({ ...x, firma: { ...x.firma, [k]: { ...(x.firma[k] ?? {}), ...p } } })); return <>
    <Block title="Responsable de Altos del Sur"><div className="g2"><Field label="Encargado" k="f.enc"><Sel k="f.enc" value={f.servicio.encargado} onChange={(v) => u("servicio", { encargado: v, aclaracion: v })} options={s.encargados} placeholder="Seleccionar encargado" /></Field>
      <Field label="Aclaración"><Txt value={f.servicio.aclaracion} onChange={(v) => u("servicio", { aclaracion: v })} placeholder="Escribí tu aclaración" /></Field></div>
      <Field label="Firma digital" k="f.img" wide><Signature label="Responsable" invalid={false} value={f.servicio.imagen} onChange={(v) => u("servicio", { imagen: v })} /></Field></Block>
    <Block title="Firma y conformidad por bodega" aside={<span className="muted">Se puede completar después</span>}><Field label="Aclaración"><Txt value={f.bodega?.aclaracion ?? ""} onChange={(v) => u("bodega", { aclaracion: v })} placeholder="Nombre y cargo del responsable de bodega" /></Field>
      <Field label="Firma digital" wide><Signature label="Bodega" value={f.bodega?.imagen ?? null} onChange={(v) => u("bodega", { imagen: v })} /></Field></Block></>; }
  return null;
}

export function Resumen({ d }) {
  const t = { b: sum(d.produccion.filas, (r) => r.botellas), c: sum(d.controlProduccionDiaria.filas, (r) => r.cajas), h: horas(d.encabezado.horarioLlegada, d.encabezado.horarioSalida), m: +sum(d.tiemposMuertos.filas, (r) => r.horas).toFixed(2) };
  const bodegaFirma = d.firma.bodega?.imagen;
  return <><Block title="Revisá antes de enviar"><dl className="sum">
    <div><dt>Bodega</dt><dd>{d.encabezado.cliente}</dd></div><div><dt>Lugar</dt><dd>{d.encabezado.lugar}</dd></div><div><dt>Horario</dt><dd>{d.encabezado.horarioLlegada} a {d.encabezado.horarioSalida} · {t.h} h</dd></div><div><dt>Móvil</dt><dd>Móvil {d.encabezado.movil}</dd></div>
    <div><dt>Botellas</dt><dd>{fmt(t.b)}</dd></div><div><dt>Cajas</dt><dd>{fmt(t.c)}</dd></div><div><dt>Varietales</dt><dd>{[...new Set(d.produccion.filas.map((r) => r.varietal))].join(", ")}</dd></div><div><dt>Tiempos muertos</dt><dd>{t.m} h</dd></div>
    <div><dt>Personal que trabajó</dt><dd>{d.personalDec.filas.length} personas</dd></div><div><dt>Desinfección</dt><dd>{d.desinfeccion.empleado}</dd></div></dl></Block>
    <Block title="Firmas"><div className="g2"><div><span className="tf__l">Responsable de Altos del Sur</span><div className="sig__box sig__box--sm"><img src={d.firma.servicio.imagen} alt="Firma del responsable" /></div><p>{d.firma.servicio.aclaracion}</p></div>
      <div><span className="tf__l">Conformidad de bodega</span>{bodegaFirma ? <div className="sig__box sig__box--sm"><img src={bodegaFirma} alt="Firma de bodega" /></div> : <div className="sig__box sig__box--sm sig__box--empty">Pendiente de conformidad</div>}<p>{bodegaFirma ? d.firma.bodega.aclaracion : "Se podrá firmar después"}</p></div></div></Block></>;
}
