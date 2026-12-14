import { createContext, useContext } from "react";

export const Errs = createContext({ show: false, set: new Set() });
export const useErr = (k) => { const e = useContext(Errs); return e.show && e.set.has(k); };

export const I = ({ d, s = 24 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="icon"><path d={d} /></svg>;
export const D = {
  plus: "M12 5v14M5 12h14", minus: "M5 12h14", x: "m6 6 12 12M18 6 6 18", right: "m9 6 6 6-6 6", left: "m15 6-6 6 6 6", check: "m5 13 4 4L19 7",
  sync: "M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4m2 3v-4h-4", doc: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M8 13h8M8 17h6",
  hist: "M12 7v5l3 2M21 12a9 9 0 1 1-3-6.7M21 4v5h-5", out: "M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4M16 17l5-5-5-5M21 12H9", user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0",
  home: "M4 11 12 4l8 7v9H4zM10 20v-6h4v6", bodega: "M4 21V9l8-5 8 5v12M9 21v-7h6v7", rot: "M4 12a8 8 0 0 1 14-5l2-2v6h-6l2.3-2.3A5.5 5.5 0 0 0 6.5 12M20 12a8 8 0 0 1-14 5l-2 2v-6h6l-2.3 2.3A5.5 5.5 0 0 0 17.5 12",
  wifi: "M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01", warn: "M12 3 2 20h20zM12 10v4m0 3h.01", pen: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14m9 2-3.5-3.5",
};

export function Field({ label, k, hint, children, wide }) {
  const bad = useErr(k);
  return <div className={`tf${wide ? " tf--wide" : ""}${bad ? " tf--bad" : ""}`}><span className="tf__l">{label}</span>{children}{bad && <span className="tf__e">Completá este dato</span>}{hint && !bad && <span className="tf__h">{hint}</span>}</div>;
}
export const Txt = ({ value, onChange, k, ...p }) => <input className={`ti${useErr(k) ? " is-invalid" : ""}`} type="text" value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...p} />;
export const Time = ({ value, onChange, k }) => <input className={`ti ti--time${useErr(k) ? " is-invalid" : ""}`} type="time" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
export const Sel = ({ value, onChange, options, placeholder = "Seleccionar", k }) => (
  <select className={`ti${useErr(k) ? " is-invalid" : ""}`} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
    <option value="">{placeholder}</option>{options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
  </select>
);
export function Num({ value, onChange, min = 0, max = 99999, step = 1, unit, k, dec }) {
  const v = value === "" || value == null ? "" : value;
  const set = (n) => onChange(Math.min(max, Math.max(min, +(+n).toFixed(dec ?? 2))));
  return <div className={`tn${unit ? " tn--u" : ""}${useErr(k) ? " is-invalid" : ""}`}>
    <button type="button" className="tn__b" aria-label="Restar" onClick={() => set((+v || 0) - step)}><I d={D.minus} /></button>
    <input className="tn__i" inputMode="decimal" value={v} onChange={(e) => { const t = e.target.value.replace(",", "."); onChange(t === "" ? "" : isNaN(+t) ? v : Math.min(max, +t)); }} />
    {unit && <span className="tn__u">{unit}</span>}
    <button type="button" className="tn__b" aria-label="Sumar" onClick={() => set((+v || 0) + step)}><I d={D.plus} /></button>
  </div>;
}
export const Seg = ({ value, onChange, options, k }) => (
  <div className={`seg${useErr(k) ? " is-invalid" : ""}`} role="radiogroup">{options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <button type="button" key={v} role="radio" aria-checked={value === v} className={value === v ? "on" : ""} onClick={() => onChange(v)}>{l}</button>; })}</div>
);
export function Block({ title, children, aside }) { return <section className="tb"><header className="tb__h"><h3>{title}</h3>{aside}</header>{children}</section>; }
export function Rows({ rows, onChange, blank, render, add = "Agregar fila", min = 0, titulo = "Fila" }) {
  const set = (i, patch) => onChange(rows.map((r, x) => (x === i ? { ...r, ...patch } : r)));
  return <div className="rows">
    {rows.map((r, i) => <div className="row" key={i}><div className="row__h"><strong>{titulo} {i + 1}</strong>{rows.length > min && <button type="button" className="tbtn tbtn--q" onClick={() => onChange(rows.filter((_, x) => x !== i))}><I d={D.x} s={20} /> Quitar</button>}</div><div className="row__g">{render(r, (p) => set(i, p), i)}</div></div>)}
    <button type="button" className="tbtn tbtn--ghost" onClick={() => onChange([...rows, blank()])}><I d={D.plus} s={22} /> {add}</button>
  </div>;
}
export const Total = ({ children }) => <p className="total">{children}</p>;
export function ErrBox({ k, className = "", children }) { const bad = useErr(k); return <div className={`${className}${bad ? " is-invalid" : ""}`}>{children}{bad && <span className="tf__e">Elegí al menos una persona</span>}</div>; }
