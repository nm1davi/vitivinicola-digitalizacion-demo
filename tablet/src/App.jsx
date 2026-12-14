import { useCallback, useEffect, useState } from "react";
import { api, store } from "./api.js";
import { PASOS } from "./catalog.js";
import { Errs, I, D, Block } from "./ui.jsx";
import { Steps, Resumen, validar, derivar, MENSAJES, blank } from "./steps.jsx";

const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const fmtF = (f) => new Date(f + "T12:00").toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" });
const fmt = (n) => new Intl.NumberFormat("es-AR").format(n);
const nuevo = (s, op, bodega) => ({
  idLocal: crypto.randomUUID(), fecha: hoy(), operario: op.nombre,
  encabezado: { cliente: bodega.nombre, lugar: bodega.lugar, horarioLlegada: "", horarioSalida: "", responsable: "", movil: s.movil },
  produccion: { filas: [blank.prod()] }, controlProduccionDiaria: { filas: [] }, filtrado: { placas: [blank.placa()], cartucho: { tipo: "", cantidad: "" } },
  desinfeccion: { empleado: "", procesos: ["DESINCRUSTANTE", "NEUTRALIZANTE", "QUÍMICA", "TÉRMICA"].map((key) => ({ key, inicio: "", fin: "" })) },
  controlEnologico: { pcc1: [], pcc2: [] }, insumos: { items: {}, observaciones: "" }, traslado: { conductor: "", km: "", personas: "" },
  personalContratado: { filas: [] }, horasExtras: { filas: [] }, personalDec: { filas: [] }, tiemposMuertos: { filas: [] },
  firma: { servicio: { encargado: "", aclaracion: "", imagen: null }, bodega: null },
});

export default function App() {
  const [s, setS] = useState(() => store.get("sesion"));
  const [op, setOp] = useState(() => store.get("operario"));
  const [view, setView] = useState(() => (store.get("sesion") ? (store.get("operario") ? "home" : "operario") : "login"));
  const [d, setD] = useState(() => store.get("borrador"));
  const [paso, setPaso] = useState(() => store.get("paso", 0));
  const [show, setShow] = useState(false);
  const [cola, setCola] = useState(() => store.get("cola", []));
  const [offline, setOffline] = useState(() => store.get("offline", false));
  const [ultimo, setUltimo] = useState(() => store.get("ultimoSync"));
  const [hist, setHist] = useState([]);
  const [aviso, setAviso] = useState(null);
  const [enviado, setEnviado] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { d ? store.set("borrador", d) : store.del("borrador"); }, [d]);
  useEffect(() => store.set("paso", paso), [paso]);
  useEffect(() => store.set("cola", cola), [cola]);
  useEffect(() => store.set("offline", offline), [offline]);
  useEffect(() => { if (aviso) { const t = setTimeout(() => setAviso(null), 5000); return () => clearTimeout(t); } }, [aviso]);
  const cargarHist = useCallback(() => s && api.historial(s.modulo).then(setHist).catch(() => setHist([])), [s]);
  useEffect(() => { if (s && ["home", "historial", "sync"].includes(view)) cargarHist(); }, [view, s, cargarHist]);

  const set = (f) => { setAviso((v) => (v?.e ? null : v)); setD((x) => f(x)); };
  const ir = (v) => { setShow(false); setView(v); };
  const salir = () => { ["sesion", "operario"].forEach(store.del); setS(null); setOp(null); setView("login"); };

  const sincronizar = async () => {
    if (offline) return setAviso({ t: "No hay conexión. Desactivá el modo sin conexión para sincronizar.", e: true });
    setBusy(true); let ok = 0, rest = [];
    for (const p of cola) { try { await api.enviar(s.modulo, p); ok++; } catch (e) { rest.push(p); } }
    setCola(rest); setBusy(false);
    if (ok) { const t = new Date().toISOString(); setUltimo(t); store.set("ultimoSync", t); }
    setAviso({ t: ok ? `Se sincronizaron ${ok} planilla${ok > 1 ? "s" : ""}.` : rest.length ? "No se pudo conectar con el servidor." : "No hay planillas pendientes.", e: !ok && rest.length > 0 });
    cargarHist();
  };

  const enviar = async () => {
    setBusy(true);
    const p = { ...d, fecha: d.fecha };
    const guardarEnCola = () => { setCola((c) => [...c, p]); setEnviado({ id: null, local: true, bodega: p.encabezado.cliente }); };
    try {
      if (offline) guardarEnCola(); else { const r = await api.enviar(s.modulo, p); setEnviado({ id: r.id, bodega: p.encabezado.cliente }); const t = new Date().toISOString(); setUltimo(t); store.set("ultimoSync", t); }
      setD(null); setPaso(0); setView("enviado");
    } catch (e) {
      if (e.status === 422) setAviso({ t: e.data.errores.join(" "), e: true }); else { guardarEnCola(); setD(null); setPaso(0); setView("enviado"); }
    } finally { setBusy(false); }
  };

  if (view === "login") return <Login onOk={(r) => { setS(r); store.set("sesion", r); setView("operario"); }} />;
  if (!s) return null;
  const pasoId = PASOS[paso]?.id;
  const set_e = d && view === "wizard" ? validar(pasoId, d) : new Set();

  const siguiente = () => {
    const e = validar(pasoId, d);
    if (e.size) { setShow(true); return setAviso({ t: MENSAJES[pasoId], e: true }); }
    setShow(false); setAviso(null);
    if (paso === PASOS.length - 1) return setView("resumen");
    setD((x) => (["diaria", "pcc"].includes(PASOS[paso + 1].id) || PASOS[paso + 1].id === "diaria" ? derivar(x) : x)); setPaso(paso + 1);
  };
  const saltar = (i) => { if (i <= paso) { setShow(false); setPaso(i); } };

  return <div className="t">
    <header className="t-top">
      <button className="t-brand" onClick={() => view !== "wizard" && ir("home")} aria-label="Inicio"><span className="t-mark">A</span><span><b>Altos del Sur</b><small>{s.nombre} · Móvil {s.movil}</small></span></button>
      <div className="t-top__r">
        {op && <span className="t-user"><I d={D.user} s={20} />{op.nombre}</span>}
        <button className={`t-sync${offline ? " off" : cola.length ? " warn" : ""}`} onClick={() => view !== "wizard" && ir("sync")} aria-label="Estado de sincronización"><I d={offline ? D.warn : D.wifi} s={20} />{offline ? "Sin conexión" : cola.length ? `${cola.length} pendiente${cola.length > 1 ? "s" : ""}` : "Sincronizado"}</button>
        <button className="t-icon" onClick={salir} aria-label="Cerrar sesión"><I d={D.out} s={22} /></button>
      </div>
    </header>
    {aviso && <div className={`toast${aviso.e ? " toast--error" : ""}`} role="status">{aviso.t}</div>}
    <main className="t-main">
      {view === "operario" && <Operario s={s} onOk={(o) => { setOp(o); store.set("operario", o); ir("home"); }} />}
      {view === "home" && <Home s={s} op={op} d={d} hist={hist} cola={cola} onNew={() => ir("bodega")} onCont={() => ir("wizard")} onDescartar={() => { setD(null); setPaso(0); }} ir={ir} />}
      {view === "bodega" && <Bodega s={s} onBack={() => ir("home")} onPick={(b) => { setD(nuevo(s, op, b)); setPaso(0); ir("wizard"); }} />}
      {view === "wizard" && d && <Errs.Provider value={{ show, set: set_e }}><Wizard d={d} set={set} s={s} paso={paso} saltar={saltar} atras={() => (paso ? (setShow(false), setPaso(paso - 1)) : ir("home"))} siguiente={siguiente} /></Errs.Provider>}
      {view === "resumen" && d && <Resumen_ d={d} busy={busy} atras={() => setView("wizard")} enviar={enviar} />}
      {view === "enviado" && <Enviado e={enviado} ir={ir} />}
      {view === "historial" && <Historial hist={hist} cola={cola} ir={ir} />}
      {view === "sync" && <Sync cola={cola} offline={offline} setOffline={setOffline} ultimo={ultimo} sincronizar={sincronizar} busy={busy} hist={hist} ir={ir} />}
    </main>
  </div>;
}

function Login({ onOk }) {
  const [u, setU] = useState("modulo1"), [p, setP] = useState("demo1234"), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const go = async (e) => { e.preventDefault(); setBusy(true); setErr(""); try { onOk(await api.login(u.trim(), p)); } catch (x) { setErr(x.status ? x.message : "No se pudo conectar con el servidor de demostración."); } setBusy(false); };
  return <div className="t t--login"><form className="login" onSubmit={go} noValidate>
    <span className="t-mark t-mark--lg">A</span><h1>Planilla de producción</h1><p className="muted">Ingresá con la cuenta del módulo para cargar las planillas del servicio.</p>
    {err && <p className="alert" role="alert">{err}</p>}
    <label className="tf"><span className="tf__l">Usuario del módulo</span><input className="ti" value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" autoCapitalize="none" /></label>
    <label className="tf"><span className="tf__l">Contraseña</span><input className="ti" type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" /></label>
    <button className="tbtn tbtn--lg" disabled={busy}>{busy ? "Ingresando..." : "Iniciar sesión"}</button>
    <p className="hint">Demostración: usuarios modulo1 a modulo5, contraseña demo1234.</p>
  </form></div>;
}

function Operario({ s, onOk }) {
  const [sel, setSel] = useState(null);
  return <div className="page"><div className="page__h"><h1>¿Quién está operando?</h1><p className="muted">Elegí tu nombre para que quede registrado en las planillas.</p></div>
    <div className="cards cards--ops">{s.operarios.map((o) => <button key={o.id} className={`card-b${sel?.id === o.id ? " on" : ""}`} aria-pressed={sel?.id === o.id} onClick={() => setSel(o)}><span className="avatar">{o.nombre.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span><b>{o.nombre}</b><small>Legajo {o.nroEmpleado ?? o.nEmpleado}</small></button>)}</div>
    <footer className="foot"><span className="muted">{sel ? `Ingresarás como ${sel.nombre}` : "Seleccioná un operario"}</span><button className="tbtn tbtn--lg" disabled={!sel} onClick={() => onOk(sel)}>Continuar <I d={D.right} /></button></footer></div>;
}

function Home({ s, op, d, hist, cola, onNew, onCont, onDescartar, ir }) {
  const ult = hist.slice(0, 3);
  return <div className="page"><div className="page__h"><h1>Hola, {op?.nombre.split(" ")[0]}</h1><p className="muted">{s.nombre} · Móvil {s.movil}</p></div>
    <div className="home">
      {d ? <section className="hero hero--draft"><span className="chip chip--warn">Borrador sin enviar</span><h2>{d.encabezado.cliente}</h2><p className="muted">Paso {Math.min(store.get("paso", 0) + 1, PASOS.length)} de {PASOS.length} · guardado automáticamente</p><div className="hero__a"><button className="tbtn tbtn--lg" onClick={onCont}>Continuar planilla <I d={D.right} /></button><button className="tbtn tbtn--ghost" onClick={onDescartar}>Descartar</button></div></section>
        : <section className="hero"><h2>Nueva planilla de producción</h2><p className="muted">Registrá el servicio de embotellado del día, desde los datos de producción hasta las firmas.</p><button className="tbtn tbtn--lg" onClick={onNew}><I d={D.plus} /> Nueva planilla</button></section>}
      <div className="home__side">
        <button className="card-b card-b--row" onClick={() => ir("historial")}><I d={D.hist} s={28} /><span><b>Historial</b><small>{hist.length} planillas de este módulo</small></span><I d={D.right} /></button>
        <button className="card-b card-b--row" onClick={() => ir("sync")}><I d={D.sync} s={28} /><span><b>Sincronización</b><small>{cola.length ? `${cola.length} planilla${cola.length > 1 ? "s" : ""} por enviar` : "Todo enviado"}</small></span><I d={D.right} /></button>
      </div>
      <section className="tb home__last"><header className="tb__h"><h3>Últimas planillas del módulo</h3></header>{ult.length ? <ul className="plist">{ult.map((r) => <li key={r.id}><div><b>{r.cliente}</b><small>{r.id} · {fmtF(r.fecha)}</small></div><span className="num">{fmt(r.botellas)} bot.</span><span className={`chip chip--${r.estado === "completada" ? "ok" : "warn"}`}>{r.estado === "completada" ? "Completada" : "Falta conformidad"}</span></li>)}</ul> : <p className="empty">Todavía no hay planillas en este módulo.</p>}</section>
    </div></div>;
}

function Bodega({ s, onBack, onPick }) {
  const [q, setQ] = useState("");
  const f = s.bodegas.filter((b) => b.nombre.toLowerCase().includes(q.toLowerCase()));
  return <div className="page"><div className="page__h"><h1>¿Para qué bodega es el servicio?</h1><p className="muted">Elegí el cliente. Podés corregir el lugar en el primer paso.</p></div>
    <div className="scrollbox"><label className="search"><I d={D.search} s={22} /><input className="ti" type="search" placeholder="Buscar cliente" value={q} onChange={(e) => setQ(e.target.value)} /></label>
    <div className="cards cards--bod">{f.map((b) => <button key={b.id} className="card-b" onClick={() => onPick(b)}><span className="avatar avatar--sq"><I d={D.bodega} s={26} /></span><b>{b.nombre}</b><small>{b.lugar}</small></button>)}{!f.length && <p className="empty">No hay clientes con ese nombre.</p>}</div></div>
    <footer className="foot"><button className="tbtn tbtn--ghost" onClick={onBack}><I d={D.left} /> Volver</button></footer></div>;
}

function Wizard({ d, set, s, paso, saltar, atras, siguiente }) {
  const id = PASOS[paso].id;
  return <div className="wiz"><nav className="rail" aria-label="Pasos de la planilla"><div className="rail__t"><b>{d.encabezado.cliente}</b><small>Paso {paso + 1} de {PASOS.length}</small></div><ol>{PASOS.map((p, i) => <li key={p.id}><button className={`${i === paso ? "cur" : ""}${i < paso ? " done" : ""}`} aria-current={i === paso ? "step" : undefined} disabled={i > paso} onClick={() => saltar(i)}><span className="rail__n">{i < paso ? <I d={D.check} s={16} /> : i + 1}</span>{p.n}</button></li>)}</ol><div className="rail__bar" aria-hidden><i style={{ width: `${((paso + 1) / PASOS.length) * 100}%` }} /></div></nav>
    <section className="wiz__body"><h1 className="wiz__t">{PASOS[paso].n}</h1><div className="wiz__scroll" key={id}><Steps id={id} d={d} set={set} s={s} /></div>
      <footer className="foot"><button className="tbtn tbtn--ghost" onClick={atras}><I d={D.left} /> {paso ? "Anterior" : "Salir"}</button><span className="saved"><I d={D.check} s={18} /> Borrador guardado</span><button className="tbtn tbtn--lg" onClick={siguiente}>{paso === PASOS.length - 1 ? "Revisar y enviar" : "Siguiente"} <I d={D.right} /></button></footer></section></div>;
}

function Resumen_({ d, busy, atras, enviar }) {
  return <div className="page"><div className="page__h"><h1>Revisar y enviar</h1><p className="muted">Controlá los datos. Al enviar, la planilla queda disponible en administración.</p></div><div className="scrollbox"><Resumen d={d} /></div>
    <footer className="foot"><button className="tbtn tbtn--ghost" onClick={atras}><I d={D.left} /> Volver a editar</button><button className="tbtn tbtn--lg" disabled={busy} onClick={enviar}><I d={D.check} /> {busy ? "Enviando..." : "Confirmar y enviar"}</button></footer></div>;
}

function Enviado({ e, ir }) {
  return <div className="page page--center"><span className={`okmark ${e?.local ? "okmark--warn" : ""}`}><I d={e?.local ? D.sync : D.check} s={44} /></span>
    <h1>{e?.local ? "Planilla guardada en la tablet" : "Planilla enviada"}</h1>
    <p className="muted">{e?.local ? `La planilla de ${e.bodega} quedó en la cola y se enviará cuando haya conexión.` : `La planilla ${e?.id} de ${e?.bodega} ya está disponible en administración.`}</p>
    <div className="hero__a"><button className="tbtn tbtn--lg" onClick={() => ir("bodega")}><I d={D.plus} /> Nueva planilla</button><button className="tbtn tbtn--ghost" onClick={() => ir("historial")}>Ver historial</button><button className="tbtn tbtn--ghost" onClick={() => ir("home")}>Inicio</button></div></div>;
}

function Historial({ hist, cola, ir }) {
  const [det, setDet] = useState(null);
  const open = (id) => api.planilla(id).then(setDet);
  return <div className="page"><div className="page__h"><h1>Historial</h1><p className="muted">Planillas cargadas desde este módulo.</p></div>
    <div className="scrollbox"><ul className="plist plist--big">
      {cola.map((p, i) => <li key={`c${i}`}><div><b>{p.encabezado.cliente}</b><small>{fmtF(p.fecha)} · en la tablet</small></div><span className="num">—</span><span className="chip chip--warn">Por enviar</span></li>)}
      {hist.map((r) => <li key={r.id}><button onClick={() => open(r.id)}><div><b>{r.cliente}</b><small>{r.id} · {fmtF(r.fecha)} · {r.varietales.join(", ")}</small></div><span className="num">{fmt(r.botellas)} bot.</span><span className={`chip chip--${r.estado === "completada" ? "ok" : "warn"}`}>{r.estado === "completada" ? "Completada" : "Falta conformidad"}</span></button></li>)}
      {!hist.length && !cola.length && <p className="empty">Todavía no hay planillas.</p>}</ul></div>
    <footer className="foot"><button className="tbtn tbtn--ghost" onClick={() => ir("home")}><I d={D.left} /> Inicio</button></footer>
    {det && <dialog className="sheet-d" open><div className="sheet-d__c"><header><h2>Planilla {det.id}</h2><button className="t-icon" onClick={() => setDet(null)} aria-label="Cerrar"><I d={D.x} /></button></header><Resumen d={{ ...det, personalDec: det.personalDec, firma: det.firma, produccion: det.produccion, controlProduccionDiaria: det.controlProduccionDiaria, tiemposMuertos: det.tiemposMuertos, desinfeccion: det.desinfeccion, encabezado: det.encabezado }} /></div></dialog>}
  </div>;
}

function Sync({ cola, offline, setOffline, ultimo, sincronizar, busy, hist, ir }) {
  return <div className="page"><div className="page__h"><h1>Sincronización</h1><p className="muted">Estado del envío de planillas al servidor de demostración.</p></div>
    <div className="syncgrid"><section className="tb"><header className="tb__h"><h3>Conexión</h3></header>
      <p className={`status ${offline ? "status--off" : "status--on"}`}><I d={offline ? D.warn : D.wifi} s={26} />{offline ? "Sin conexión (simulada)" : "Conectado al servidor de demostración"}</p>
      <label className="switch"><input type="checkbox" checked={offline} onChange={(e) => setOffline(e.target.checked)} /><span className="switch__t" aria-hidden /><span><b>Simular sin conexión</b><small>Las planillas se guardan en la tablet y se envían al volver la conexión.</small></span></label>
      <dl className="sum sum--1"><div><dt>Última sincronización</dt><dd>{ultimo ? new Date(ultimo).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" }) : "Todavía no hubo envíos desde esta tablet"}</dd></div><div><dt>Planillas del módulo en el servidor</dt><dd>{hist.length}</dd></div></dl></section>
      <section className="tb"><header className="tb__h"><h3>Cola de envío</h3></header>
        {cola.length ? <ul className="plist">{cola.map((p, i) => <li key={i}><div><b>{p.encabezado.cliente}</b><small>{fmtF(p.fecha)}</small></div><span className="chip chip--warn">Por enviar</span></li>)}</ul> : <p className="empty">No hay planillas pendientes de envío.</p>}
        <button className="tbtn tbtn--lg" disabled={busy || !cola.length} onClick={sincronizar}><I d={D.sync} /> {busy ? "Sincronizando..." : "Sincronizar ahora"}</button></section></div>
    <footer className="foot"><button className="tbtn tbtn--ghost" onClick={() => ir("home")}><I d={D.left} /> Inicio</button></footer></div>;
}
