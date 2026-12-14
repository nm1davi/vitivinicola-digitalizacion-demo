import { useEffect, useRef, useState } from "react";
import { I, D } from "./ui.jsx";

// Firma manuscrita con mouse o touch. Solo guarda la imagen cuando se confirma.
export default function Signature({ value, onChange, label, invalid }) {
  const cv = useRef(null), box = useRef(null), drawing = useRef(false), last = useRef(null);
  const [ink, setInk] = useState(false);

  useEffect(() => {
    if (value) return;
    const c = cv.current, b = box.current; if (!c) return;
    const fit = () => { const r = b.getBoundingClientRect(); const dpr = Math.max(1, window.devicePixelRatio || 1); const w = b.clientWidth, h = b.clientHeight;
      c.width = w * dpr; c.height = h * dpr; c.style.width = w + "px"; c.style.height = h + "px";
      const x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineWidth = 2.6; x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = "#1d2b5c"; setInk(false); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(b); return () => ro.disconnect();
  }, [value]);

  const pt = (e) => { const r = cv.current.getBoundingClientRect(); const s = r.width / cv.current.clientWidth || 1; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; };
  const down = (e) => { e.preventDefault(); cv.current.setPointerCapture(e.pointerId); drawing.current = true; last.current = pt(e);
    const x = cv.current.getContext("2d"); x.beginPath(); x.arc(last.current.x, last.current.y, 1.2, 0, 7); x.fillStyle = "#1d2b5c"; x.fill(); setInk(true); };
  const move = (e) => { if (!drawing.current) return; const p = pt(e), x = cv.current.getContext("2d"); x.beginPath(); x.moveTo(last.current.x, last.current.y); x.lineTo(p.x, p.y); x.stroke(); last.current = p; };
  const up = () => { drawing.current = false; };
  const clear = () => { const c = cv.current, x = c.getContext("2d"); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.restore(); setInk(false); };
  const confirm = () => onChange(cv.current.toDataURL("image/png"));

  if (value) return <div className="sig sig--done"><div className="sig__box"><img src={value} alt={`${label}: firma confirmada`} /></div><div className="sig__act"><span className="chip chip--ok">Firma confirmada</span><button type="button" className="tbtn tbtn--ghost" onClick={() => onChange(null)}><I d={D.pen} s={22} /> Volver a firmar</button></div></div>;
  return <div className={`sig${invalid ? " is-invalid" : ""}`}>
    <div className="sig__box" ref={box}><canvas ref={cv} aria-label={`Espacio para firmar: ${label}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />{!ink && <span className="sig__ph"><I d={D.pen} s={22} /> Firmá acá con el dedo o el mouse</span>}<i className="sig__line" /></div>
    <div className="sig__act"><button type="button" className="tbtn tbtn--ghost" onClick={clear} disabled={!ink}><I d={D.x} s={22} /> Borrar</button><button type="button" className="tbtn" onClick={confirm} disabled={!ink}><I d={D.check} s={22} /> Confirmar firma</button></div>
  </div>;
}
