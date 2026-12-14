const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const fmt = (n) => new Intl.NumberFormat("es-AR").format(Math.round(n));
const nice = (max) => { const p = 10 ** Math.floor(Math.log10(max || 1)); for (const k of [1, 2, 2.5, 5, 10]) if (k * p >= max) return k * p; return max; };

// Barras verticales por día de producción (botellas). SVG responsivo, sin dependencias.
export function barrasDiarias(serie) {
  const W = 760, H = 250, L = 52, R = 8, T = 10, B = 34;
  const max = nice(Math.max(...serie.map((s) => s.total), 1));
  const iw = W - L - R, ih = H - T - B, bw = iw / serie.length;
  const y = (v) => T + ih - (v / max) * ih;
  let g = "";
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i, yy = y(v);
    g += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" stroke="${i ? "#e8dfe3" : "#cbbcc3"}"/><text x="${L - 8}" y="${yy + 4}" text-anchor="end" class="ax">${fmt(v)}</text>`;
  }
  const step = Math.ceil(serie.length / 8);
  const bars = serie.map((s, i) => {
    const x = L + i * bw + bw * 0.16, w = bw * 0.68, h = Math.max(ih - (y(s.total) - T), s.total ? 2 : 0);
    const [, m, d] = s.fecha.split("-");
    const lab = i % step === 0 || i === serie.length - 1 ? `<text x="${x + w / 2}" y="${H - 12}" text-anchor="middle" class="ax">${d}/${m}</text>` : "";
    return `<rect x="${x.toFixed(1)}" y="${(T + ih - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="#7f2447"><title>${d}/${m}: ${fmt(s.total)} botellas</title></rect>${lab}`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Botellas producidas por día, últimos 30 días" class="chart">${g}${bars}</svg>`;
}

// Barras horizontales (HTML accesible) para módulos y bodegas.
export function barrasH(items, unidad = "botellas") {
  const max = Math.max(...items.map((i) => i.total), 1);
  return `<ul class="hbars">${items.map((i) => `<li><span class="hbars__name">${esc(i.nombre)}</span><span class="hbars__track"><i style="width:${((i.total / max) * 100).toFixed(1)}%"></i></span><span class="hbars__val num">${fmt(i.total)}</span></li>`).join("")}</ul><p class="sr">Unidad: ${unidad}</p>`;
}
