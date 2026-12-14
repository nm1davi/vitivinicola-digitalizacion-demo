import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { I, D } from "./ui.jsx";
import "./tablet.css";

const q = new URLSearchParams(location.search);
const framed = q.get("frame") !== "0";
const SIZES = { l: [1280, 800], p: [800, 1280] };
const BEZEL = 30;

function Device() {
  const [o, setO] = useState(q.get("o") === "p" ? "p" : "l");
  const [vp, setVp] = useState([innerWidth, innerHeight]);
  useEffect(() => { const f = () => setVp([innerWidth, innerHeight]); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  const [w, h] = SIZES[o], ow = w + BEZEL * 2, oh = h + BEZEL * 2;
  const scale = Math.min(1, (vp[0] - 32) / ow, (vp[1] - 92) / oh);
  return <div className="stage">
    <div className="stage__bar"><span>Simulador de tablet <small>Versión web de demostración</small></span>
      <div className="stage__r"><button className="tbtn tbtn--ghost tbtn--sm" onClick={() => setO(o === "l" ? "p" : "l")} aria-label="Cambiar orientación"><I d={D.rot} s={20} /> {o === "l" ? "Horizontal 1280 × 800" : "Vertical 800 × 1280"}</button><a className="tbtn tbtn--ghost tbtn--sm" href="/panel" target="_blank" rel="noopener">Abrir administración</a></div></div>
    <div className="stage__fit" style={{ width: ow * scale, height: oh * scale }}>
      <div className={`device device--${o}`} style={{ width: ow, height: oh, transform: `scale(${scale})`, padding: BEZEL }}>
        <i className="device__cam" aria-hidden /><div className="device__screen" style={{ width: w, height: h }}><App /></div>
      </div></div></div>;
}
createRoot(document.getElementById("root")).render(<StrictMode>{framed ? <Device /> : <div className="bare-screen"><App /></div>}</StrictMode>);
