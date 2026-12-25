// A Terrible Accident: every drawing in the game. A moonlit engraving of a harbour.
// Each export returns an <svg> with its own viewBox. ART.md lists them all with their options.
// The moon is always upper left: pale edge on the left, ink hatching and shadow on the lower right.
// Only fire is allowed to be hot orange.
import { h } from '/public/client.js';

// ---------------------------------------------------------------- palette, lettering, layout
export const C = {
  night: '#131A33', deep: '#0C1126', water: '#1F2D52', waterLine: '#4A5F96', moon: '#E9E4CF', moonShade: '#BDB9AC', paper: '#EFE6CB', paperShade: '#D6C7A0', paperEdge: '#8F7D56',
  ink: '#0B1022', inkSoft: '#3B3A4A', brick: '#8C4A3C', brickDark: '#5C2E2B', brickLight: '#B0674F', slate: '#46517A', slateDark: '#2B3356', slateLight: '#7583AE',
  stone: '#6F7690', stoneDark: '#3D4460', wood: '#6B4A35', woodDark: '#3E2A24', woodLight: '#A67B52', keg: '#CF9257', kegDark: '#85522F', kegLight: '#F0C48A', iron: '#2A3048',
  lantern: '#F4B65F', fire: '#FF6B35', fireDeep: '#C9301F', fireLight: '#FFC555', fireCore: '#FFF3C9', ash: '#3A3A44', ashLight: '#777785', gold: '#D9A441', goldLight: '#F6DA8B', goldDark: '#8E6420',
  green: '#3E7A5C', red: '#A8272B', skin: '#E7C6A2', skinShade: '#B98C6E', leather: '#5A3527',
};
export const TITLE_FONT = "Superclarendon,'Clarendon Text Pro',Rockwell,'Roboto Slab',Georgia,'Noto Serif',serif";
export const ENGRAVED_FONT = "'Academy Engraved LET','Bodoni 72','Playfair Display',Georgia,'Noto Serif',serif";
export const BODY_FONT = "Georgia,'Hoefler Text','Noto Serif',serif";
export const HAND_FONT = "'Snell Roundhand','Savoye LET','Dancing Script',Georgia,cursive";
// Trades belong to seats 0 to 3. Colour and shape are the shell's own; these are only defaults for a drawing without a player.
export const TRADES = [
  { key: 'tea', name: 'Tea', color: '#E4604F', shape: 'circle' }, { key: 'rope', name: 'Rope', color: '#3F97D8', shape: 'square' },
  { key: 'candles', name: 'Candles', color: '#F2BE32', shape: 'triangle' }, { key: 'pickles', name: 'Pickles', color: '#4FB368', shape: 'diamond' },
];
// Where things stand in harbourScene, in its own 1440x848 units.
export const MAP = { x: 96, y: 150, cw: 132, ch: 112, cols: 6, rows: 6, artW: 132, artH: 128, lift: 16 };
export const cellAt = (col, row) => ({ x: MAP.x + col * MAP.cw, y: MAP.y + row * MAP.ch, cx: MAP.x + (col + 0.5) * MAP.cw, cy: MAP.y + (row + 0.5) * MAP.ch });
export const LAYOUT = {
  stage: { w: 1440, h: 848 }, moon: { cx: 236, cy: 150, r: 158 }, banner: { x: 372, y: 14, w: 446, h: 78 }, lantern: { x: 826, y: 0, w: 74, h: 112 },
  ledger: { x: 924, y: 14, w: 500, h: 820 }, quayY: 640,
};

// ---------------------------------------------------------------- engraver's tools
let serial = 0;
const uid = (p) => `ata-${p}-${++serial}`;
const rng = (seed = 1) => { let a = (Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const n = (v) => Math.round(v * 10) / 10;
const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = hx(a), y = hx(b); return '#' + x.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (y[i] - v) * t))).toString(16).padStart(2, '0')).join(''); };
const dk = (c, t = 0.4) => mix(c, C.ink, t), lt = (c, t = 0.35) => mix(c, '#FFF6DC', t);
const F = (d, fill, more) => h('path', { d, fill, ...more });
const L = (d, stroke = C.ink, w = 1.4, more) => h('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more });
const G = (at, ...k) => h('g', typeof at === 'string' ? { transform: at } : at, ...k);
const O = (cx, cy, r, fill, more) => h('circle', { cx: n(cx), cy: n(cy), r, fill, ...more });
const E = (cx, cy, rx, ry, fill, more) => h('ellipse', { cx, cy, rx, ry, fill, ...more });
const R = (x, y, w, hh, fill, more) => h('rect', { x: n(x), y: n(y), width: n(w), height: n(hh), fill, ...more });
const T = (x, y, s, size, fill = C.ink, more) => h('text', { x, y, 'font-size': size, fill, 'font-family': TITLE_FONT, 'font-weight': 700, 'text-anchor': 'middle', ...more }, s);
// Common options: x, y (place inside another svg), size or w (width in pixels), cls, title
const svg = (name, w, hh, o = {}, ...k) => {
  const W = o.w || o.size || w;
  return h('svg', { viewBox: `0 0 ${w} ${hh}`, width: n(W), height: n(W * hh / w), x: o.x, y: o.y, class: `ata ata-${name} ${o.cls || ''}`, overflow: 'visible', role: o.title ? 'img' : null, 'aria-label': o.title, 'aria-hidden': o.title ? null : 'true' }, ...k);
};
const poly = (p, close = true) => 'M' + p.map((q) => n(q[0]) + ' ' + n(q[1])).join('L') + (close ? 'Z' : '');
const ell = (cx, cy, rx, ry = rx, m = 28, from = 0, to = 6.2832) => Array.from({ length: m }, (_, i) => { const a = from + (to - from) * i / (to - from > 6.28 ? m : m - 1); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
// Smooth closed outline through points, returned as points so it can also be hatched. A third value of 1 is a sharp corner.
function sm(p, k = 7, closed = true) {
  const m = p.length, out = [], at = (i) => closed ? p[(i + m) % m] : p[Math.max(0, Math.min(m - 1, i))];
  const tan = (i) => at(i)[2] ? [0, 0] : [(at(i + 1)[0] - at(i - 1)[0]) / 2, (at(i + 1)[1] - at(i - 1)[1]) / 2];
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const a = at(i), b = at(i + 1), u = tan(i), v = tan(i + 1);
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, q = (c) => (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * u[c] + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * v[c]; out.push([q(0), q(1)]); }
  }
  if (!closed) out.push(p[m - 1]);
  return out;
}
// One swelling burin stroke: thin at both ends, w thick in the middle, bent by b.
const cutLine = (x1, y1, x2, y2, w, b = 0) => { const len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len, ny = (x2 - x1) / len, mx = (x1 + x2) / 2, my = (y1 + y2) / 2; return `M${n(x1)} ${n(y1)}Q${n(mx + nx * (b + w))} ${n(my + ny * (b + w))} ${n(x2)} ${n(y2)}Q${n(mx + nx * (b - w))} ${n(my + ny * (b - w))} ${n(x1)} ${n(y1)}Z`; };
// Engraved hatching inside any outline. a angle in degrees, gap between lines, w thickness, fade 0..1 trims lines at the start side.
function hatchD(p, { a = 45, gap = 4, w = 0.6, seed = 1, fade = 0, bend = 0 } = {}) {
  const r = rng(seed + p.length), c = Math.cos(-a * Math.PI / 180), s = Math.sin(-a * Math.PI / 180), q = p.map(([x, y]) => [x * c - y * s, x * s + y * c]);
  const ys = q.map((v) => v[1]), lo = Math.min(...ys), hi = Math.max(...ys); let d = '';
  for (let y = lo + gap * 0.5; y < hi; y += gap) {
    const xs = [];
    for (let i = 0; i < q.length; i++) { const u = q[i], v = q[(i + 1) % q.length]; if ((u[1] <= y) !== (v[1] <= y)) xs.push(u[0] + (y - u[1]) / (v[1] - u[1]) * (v[0] - u[0])); }
    xs.sort((m1, m2) => m1 - m2);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      let x1 = xs[i] + r() * gap * 0.35, x2 = xs[i + 1] - r() * gap * 0.35; x1 += (x2 - x1) * fade * (0.6 + r() * 0.4); if (x2 - x1 < 1) continue;
      const u = [x1 * c + y * s, -x1 * s + y * c], v = [x2 * c + y * s, -x2 * s + y * c]; d += cutLine(u[0], u[1], v[0], v[1], w, bend);
    }
  }
  return d;
}
const H = (p, o = {}) => F(hatchD(p, o), o.c || C.ink, { opacity: o.o == null ? 0.75 : o.o });
const box = (x, y, w, hh) => [[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]];
// Filled outline with ink line and optional hatching
const S = (p, fill, { ink = C.ink, lw = 1.6, hatch } = {}) => G(null, F(poly(p), fill, { stroke: ink, 'stroke-width': lw, 'stroke-linejoin': 'round' }), hatch && H(p, hatch === true ? {} : hatch));
const glow = (cx, cy, r, color = C.lantern, o = 0.6) => { const i = uid('glow'); return G(null, h('radialGradient', { id: i }, h('stop', { offset: 0, 'stop-color': color, 'stop-opacity': o }), h('stop', { offset: 0.45, 'stop-color': color, 'stop-opacity': o * 0.35 }), h('stop', { offset: 1, 'stop-color': color, 'stop-opacity': 0 })), O(cx, cy, r, `url(#${i})`)); };
const grad = (id, stops, dir = {}) => h('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1, ...dir }, stops.map(([o, c, a]) => h('stop', { offset: o, 'stop-color': c, 'stop-opacity': a == null ? 1 : a })));
const seatOf = (o) => (((typeof o === 'number' ? o : o && Number.isInteger(o.seat) ? o.seat : 0) % 4) + 4) % 4;
const colorOf = (o) => o.color || TRADES[seatOf(o)].color;
const SHAPES = { circle: 'M12 2a10 10 0 1 0 .01 0z', square: 'M3 3h18v18H3z', triangle: 'M12 2 23 21H1z', diamond: 'M12 1 23 12 12 23 1 12z' };
const badge = (x, y, s, color, shape) => G(`translate(${x - s / 2} ${y - s / 2}) scale(${s / 24})`, F(SHAPES[shape] || SHAPES.circle, color, { stroke: C.ink, 'stroke-width': 2 }));

// ---------------------------------------------------------------- sky, moon, water
function moonG(cx, cy, r, { halo = true, seed = 3 } = {}) {
  const k = rng(seed); let lines = '';
  for (let y = -r + 3; y < r; y += Math.max(2.6, r / 42)) { const half = Math.sqrt(r * r - y * y), from = half * (-0.25 + 0.55 * (y / r) ** 2 + k() * 0.16); if (half - from > 3) lines += cutLine(cx + from, cy + y, cx + half - 1, cy + y, 0.5 + 0.5 * (y + r) / (2 * r)); }
  const crater = (x, y, a, b, rot) => { const p = ell(0, 0, a * r, b * r, 22).map(([u, v]) => [cx + x * r + u * Math.cos(rot) - v * Math.sin(rot), cy + y * r + u * Math.sin(rot) + v * Math.cos(rot)]); return G(null, F(poly(p), C.moonShade, { opacity: 0.65 }), H(p, { a: 28, gap: r / 36, w: r / 260, c: '#6E6C70', o: 0.7 }), L(poly(p.slice(8, 20), false), '#F8F4E3', r / 90)); };
  return G({ class: 'ata-moon-disc' }, halo && glow(cx, cy, r * 2.3, '#A9B4DA', 0.42), halo && [1.16, 1.34, 1.56].map((m, i) => O(cx, cy, n(r * m), 'none', { stroke: C.moon, 'stroke-width': 0.9, opacity: 0.3 - i * 0.08, 'stroke-dasharray': `${r / 6} ${r / 24} ${r / 14} ${r / 20}` })),
    O(cx, cy, r, C.moon), F(lines, '#8E8C8A', { opacity: 0.75 }), crater(-0.28, -0.22, 0.24, 0.17, 0.4), crater(0.2, -0.42, 0.15, 0.1, -0.3), crater(-0.08, 0.3, 0.27, 0.16, 0.1), crater(-0.56, 0.22, 0.1, 0.13, 0.2), crater(0.42, 0.08, 0.15, 0.2, 0.3), crater(-0.1, -0.68, 0.13, 0.07, -0.1), crater(0.5, -0.5, 0.08, 0.06, 0.5), crater(0.03, -0.12, 0.06, 0.05, 0), crater(-0.5, -0.5, 0.07, 0.05, -0.7), O(cx, cy, r, 'none', { stroke: '#FFFBEA', 'stroke-width': r / 60 }));
}
export const moon = (o = {}) => svg('moon', 200, 200, o, moonG(100, 100, 92, { halo: o.halo !== false }));

const MOODS = {
  dusk: { top: '#1A2145', low: '#4A4B78', water: '#22315B', line: '#5468A2' }, night: { top: C.deep, low: '#26315C', water: C.water, line: C.waterLine }, hush: { top: '#070A18', low: '#141B38', water: '#141D3A', line: '#2D3B66' },
  blaze: { top: '#17152F', low: '#6A3340', water: '#262A4E', line: '#6B5B80' }, dawn: { top: '#33406F', low: '#C7A79A', water: '#3A4D7C', line: '#8093BD' }, confession: { top: '#161A2C', low: '#46506B', water: '#262F47', line: '#66718F' },
};
function skyG(mood, x0, x1, y0, y1, seed = 5, stars = true) {
  const m = MOODS[mood] || MOODS.night, i = uid('sky'), r = rng(seed); let a = '', st = '';
  for (let y = y0 + 3; y < y1; y += 5) { let x = x0 - r() * 80; const k = 1 - (y - y0) / (y1 - y0); while (x < x1) { const l = 40 + r() * 170; if (r() < 0.35 + k * 0.55) a += cutLine(x, y, x + l, y + (r() - 0.5), 0.35 + k * 0.65); x += l + 6 + r() * 34; } }
  if (stars) for (let q = 0; q < (x1 - x0) * (y1 - y0) / 4200; q++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0) * 0.75, s = 0.8 + r() * r() * 4; st += `M${n(x - s)} ${n(y)}L${n(x)} ${n(y - s / 5)}L${n(x + s)} ${n(y)}L${n(x)} ${n(y + s / 5)}ZM${n(x)} ${n(y - s)}L${n(x + s / 5)} ${n(y)}L${n(x)} ${n(y + s)}L${n(x - s / 5)} ${n(y)}Z`; }
  return G({ class: 'ata-sky' }, grad(i, [[0, m.top], [1, m.low]]), R(x0, y0, x1 - x0, y1 - y0 + 2, `url(#${i})`), F(a, C.ink, { opacity: 0.55 }), F(st, C.moon, { class: 'ata-stars', opacity: mood === 'dawn' ? 0.25 : 0.95 }));
}
function cloud(x, y, w, seed = 1, fill = '#2A3468', edge = '#C9CCE0') {
  const r = rng(seed), puffs = Array.from({ length: 6 }, (_, i) => { const t = (i + 0.5 + (r() - 0.5) * 0.5) / 6; return [x + w * t, w * (0.055 + Math.sin(t * Math.PI) * 0.075 * (0.7 + r() * 0.6))]; }), top = [];
  for (let i = 0; i <= 60; i++) { const px = x + w * i / 60; let hh = 0; for (const [cx, q] of puffs) { const d = Math.abs(px - cx); if (d < q * 1.35) hh = Math.max(hh, Math.sqrt(1 - (d / (q * 1.35)) ** 2) * q); } top.push([px, y - hh]); }
  const p = [...top, [x + w * 1.05, y + w * 0.012], [x + w * 0.8, y + w * 0.03], [x + w * 0.45, y + w * 0.022], [x + w * 0.2, y + w * 0.034], [x - w * 0.05, y + w * 0.01]]; let curls = '';
  for (const [cx, q] of puffs) for (let k = 1; k < 4; k++) curls += poly(ell(cx + q * 0.12 * k, y, q * (1.3 - k * 0.24), q * (1 - k * 0.2), 9, 3.5, 5.4), false);
  return G({ class: 'ata-cloud' }, F(poly(p), fill), H(p, { a: 0, gap: 3, w: 0.8, seed, fade: 0.35, c: C.ink, o: 0.7 }), L(curls, edge, 0.9, { opacity: 0.4 }), L(poly(top, false), edge, 1.5, { opacity: 0.85 }), L(`M${n(x - w * 0.14)} ${n(y + w * 0.04)}h${n(w * 0.7)}M${n(x + w * 0.5)} ${n(y + w * 0.055)}h${n(w * 0.55)}`, edge, 0.9, { opacity: 0.35 }));
}
function waterG(mood, x0, x1, y0, y1, { cx = 236, spread = 150, seed = 9, gap = 6.4 } = {}) {
  const m = MOODS[mood] || MOODS.night, i = uid('sea'), r = rng(seed); let dim = '', dark = '', lit = '', lit2 = '';
  for (let y = y0 + 4; y < y1; y += gap) {
    const t = (y - y0) / (y1 - y0), wide = spread * (0.75 + t * 0.9); let x = x0 - r() * 60;
    while (x < x1) { const l = 18 + r() * (46 + 70 * t), q = r(); if (q < 0.66) dim += cutLine(x, y, x + l, y, 0.45 + r() * 0.75, (r() - 0.5) * 2.4); else if (q < 0.85) dark += cutLine(x, y + 1.5, x + l * 1.2, y + 1.5, 1.7); x += l + 4 + r() * 20; }
    for (let q = 0; q < 5; q++) { const u = (r() + r() - 1) * wide, l = (16 + r() * 60) * (1 - Math.abs(u) / wide * 0.6), s = cutLine(cx + u - l / 2, y + r() * 2, cx + u + l / 2, y + r() * 2, 0.8 + r() * 1.5); if (r() < 0.55) lit += s; else lit2 += s; }
  }
  return G({ class: 'ata-water' }, grad(i, [[0, mix(m.water, m.low, 0.35)], [0.35, m.water], [1, dk(m.water, 0.45)]]), R(x0, y0, x1 - x0, y1 - y0, `url(#${i})`), F(dark, C.ink, { opacity: 0.5 }), F(dim, m.line, { opacity: 0.85 }), F(lit, C.moon, { class: 'ata-glint', opacity: 0.8 }), F(lit2, C.moon, { class: 'ata-glint ata-glint-b', opacity: 0.6 }));
}
// A far town: gables, a spire, a crane and masts, with a few windows still awake
function townG(x0, x1, base, { seed = 4, color = '#1A2246', height = 34, windows = true } = {}) {
  const r = rng(seed), p = [[x0, base]]; let x = x0, w = '', masts = '';
  while (x < x1) {
    const bw = 16 + r() * 34, bh = height * (0.3 + r() * 0.6), k = r();
    if (k < 0.55) p.push([x, base - bh], [x + bw / 2, base - bh - bw * 0.3], [x + bw, base - bh]);
    else if (k < 0.85) p.push([x, base - bh], [x + bw * 0.6, base - bh], [x + bw * 0.6, base - bh - 8], [x + bw * 0.8, base - bh - 8], [x + bw * 0.8, base - bh], [x + bw, base - bh]);
    else p.push([x, base - bh], [x + bw * 0.3, base - bh], [x + bw * 0.5, base - bh - height * 0.95], [x + bw * 0.7, base - bh], [x + bw, base - bh]);
    if (windows && r() < 0.7) w += `M${n(x + bw * 0.35)} ${n(base - bh * 0.6)}h3.4v4.6h-3.4z`;
    if (r() < 0.2) { const mx = x + bw * 0.5, mh = height * (1.2 + r() * 0.6); masts += `M${n(mx)} ${base}V${n(base - mh)}M${n(mx - 9)} ${n(base - mh * 0.72)}H${n(mx + 9)}M${n(mx)} ${n(base - mh)}L${n(mx - 16)} ${base}M${n(mx)} ${n(base - mh)}L${n(mx + 16)} ${base}`; }
    x += bw;
  }
  p.push([x1, base]);
  return G({ class: 'ata-town' }, L(masts, color, 1.3), F(poly(p), color), H(p, { a: 70, gap: 5, w: 0.5, c: C.moon, o: 0.16 }), F(w, C.lantern, { opacity: 0.9 }));
}

// ---------------------------------------------------------------- kegs
// cx is the middle, y the ground, s the width
function kegG(cx, y, s = 26, { ghost, fuse, mark = true } = {}) {
  const w = s / 2, hh = s * 1.12, top = y - hh, b = w * 1.0, e = w * 0.78, eh = s * 0.13;
  const p = [...sm([[cx - e, top + eh, 1], [cx - b, top + hh * 0.5], [cx - e, y - eh, 1]], 6, false), ...ell(cx, y - eh, e, eh, 9, 3.14, 0).map((q) => [q[0], y - eh + Math.abs(q[1] - (y - eh))]), ...sm([[cx + e, y - eh, 1], [cx + b, top + hh * 0.5], [cx + e, top + eh, 1]], 6, false)];
  const band = (t, k) => { const yy = top + hh * t, ww = e + (b - e) * k; return `M${n(cx - ww)} ${n(yy)}Q${n(cx)} ${n(yy + eh * 2.1)} ${n(cx + ww)} ${n(yy)}`; };
  const right = p.filter((q) => q[0] > cx + w * 0.22).concat([[cx + w * 0.22, top + eh * 1.7]]);
  return G({ class: 'ata-keg', opacity: ghost ? 0.45 : null }, F(poly(p), C.keg, { stroke: C.ink, 'stroke-width': s * 0.075, 'stroke-linejoin': 'round' }), F(poly(right), C.kegDark, { opacity: 0.6 }), s > 18 && H(right, { a: 90, gap: s * 0.1, w: s * 0.018, o: 0.8 }),
    F(`M${n(cx - w * 0.72)} ${n(top + hh * 0.24)}Q${n(cx - w * 0.95)} ${n(top + hh * 0.55)} ${n(cx - w * 0.7)} ${n(y - hh * 0.2)}L${n(cx - w * 0.42)} ${n(y - hh * 0.17)}Q${n(cx - w * 0.55)} ${n(top + hh * 0.5)} ${n(cx - w * 0.42)} ${n(top + hh * 0.27)}Z`, C.kegLight),
    L(band(0.3, 0.72) + band(0.68, 0.72), C.iron, s * 0.11), L(band(0.27, 0.72), C.slateLight, s * 0.03),
    E(cx, n(top + eh), n(e), n(eh * 1.15), C.kegLight, { stroke: C.ink, 'stroke-width': s * 0.06 }), mark && s > 34 && T(cx, y - hh * 0.36, 'XXX', s * 0.2, C.ink), fuse && G(null, L(`M${n(cx)} ${n(top + eh)}q${n(s * 0.05)} ${n(-s * 0.3)} ${n(s * 0.24)} ${n(-s * 0.3)}`, C.moon, s * 0.06)));
}
// 1, 2 or 3 kegs in their fixed pattern; w is the width of the two-keg row, x its middle, y the ground
const kegStack = (k, x, y, s) => G({ class: 'ata-kegs' }, k === 1 ? kegG(x, y, s) : k >= 2 ? [k >= 3 && kegG(x, y - s * 0.86, s), kegG(x - s * 0.53, y, s), kegG(x + s * 0.53, y, s)] : null);
export const keg = (o = {}) => svg('keg-art', 60, 70, o, !o.flat && E(33, 64, 25, 5, C.ink, { opacity: 0.45 }), kegG(30, 65, 48, o));
export const kegPile = (o = {}) => svg('keg-pile', 90, 90, o, E(48, 83, 40, 5, C.ink, { opacity: 0.4 }), kegStack(Math.max(0, Math.min(3, o.kegs == null ? 3 : o.kegs)), 45, 84, 40));

// ---------------------------------------------------------------- warehouses
const SIGNS = ['HATS', 'NOT POWDER', 'EELS', 'DRY GOODS', 'SAFE', 'LAMP OIL', 'NO SMOKING', 'WIGS', 'FEATHERS', 'FIREWORK?', 'SOUP', 'MORE EELS', 'ANVILS', 'PIANO (1)', 'DAMP TEA', 'EX-ROPE', 'GRAVY', 'TO LET'];
const SLATES = ['#4A567F', '#544F7A', '#43607A', '#3F4768'];
const TOPS = [ // little things on the ridge, y 0 is the ridge line
  () => G(null, S(box(20, -13, 9, 15), C.brick, { hatch: { a: 90, gap: 2.4, w: 0.4 } }), R(18, -15, 13, 4, C.stone, { stroke: C.ink, 'stroke-width': 1 }), L('M24 -17q-4 -5 1 -9q4 -4 0 -8', C.moon, 1.3, { opacity: 0.55, class: 'ata-chimney-smoke' })),
  () => G(null, F('M22 1q-1 -9 4 -10l0 -4l3 3l4 0l3 -3l0 5q0 3 -3 4l5 5z', C.ink), F('M29 -8h1.6v1.4h-1.6zM33 -8h1.6v1.4h-1.6z', C.lantern), L('M38 -1q7 1 6 -7', C.ink, 2)),
  () => G(null, L('M26 0V-15M19 -11H33', C.moonShade, 1.4), F('M20 -18l7 -2l7 3l-7 1l-3 3z', C.moonShade)),
  () => S([[18, 0], [22, -8], [40, -8], [44, 0]], C.lantern, { hatch: { a: 90, gap: 6, w: 0.8 } }),
  () => G(null, S([[18, 0], [18, -11], [33, -11], [33, 0]], C.woodLight, { hatch: { a: 90, gap: 3, w: 0.4 } }), S([[16, -11], [25.5, -17], [35, -11]], C.wood)),
  () => G(null, L('M20 0V-9M48 0V-9M20 -8Q34 -3 48 -8', C.moonShade, 1), F('M24 -7l6 1.4l-1 7l-5 -1zM33 -5.5h4l1 6h-2l-1 -3l-1 3h-2zM41 -6l4 -1l1 6l-4 1z', C.moon)),
  () => G(null, F('M24 0q0 -7 6 -7q1 -3 4 -2l4 2l-4 1q0 6 -6 6z', C.moon, { stroke: C.ink, 'stroke-width': 1 }), L('M28 0v2M31 0v2', C.gold, 1)),
  () => null,
];
function wallG(v) {
  const door = (x, w, open) => G(null, R(x, 80, w, 22, open ? C.ink : C.woodDark, { stroke: C.ink, 'stroke-width': 1.2 }), !open && L(`M${x + w / 2} 80V102M${x + 2} 83L${x + w / 2 - 1} 99M${x + w - 2} 83L${x + w / 2 + 1} 99`, C.woodLight, 0.9), open && F(`M${x + w * 0.4} 102v-7q0 -3 3 -3t3 3v7z`, C.lantern, { opacity: 0.8 }));
  const win = (x, on) => G(null, R(x, 79, 9, 12, on ? C.lantern : C.ink, { stroke: C.moonShade, 'stroke-width': 1 }), L(`M${x + 4.5} 79V91M${x} 85H${x + 9}`, C.ink, 0.9));
  const sign = (x, w) => { const s = SIGNS[v % SIGNS.length]; return G(null, R(x, 77, w, 10, C.paper, { stroke: C.ink, 'stroke-width': 1 }), T(x + w / 2, 84.8, s, Math.min(7.6, w / s.length * 1.12), C.ink)); };
  return [() => [door(20, 18), sign(44, 38), win(92, 1)], () => [win(16, 0), win(30, 1), door(46, 20, 1), sign(70, 34)], () => [sign(14, 40), door(60, 20), win(88, 0)], () => [win(16, 1), sign(31, 40), door(78, 22)],
    () => [door(14, 15), door(33, 15, v % 3 === 0), sign(54, 38), win(96, 0)], () => [win(14, 0), win(27, 0), win(40, 1), sign(56, 48), L('M60 102v-9h38v9', C.woodLight, 2)]][v % 6]();
}
// options: kegs 0..3, label 'C2', variant 0..35, state 'standing'|'rubble'|'hot' (burnt tonight), guarded, origin (flag number), glow, wobble, blank (no label)
export function warehouse(o = {}) {
  const v = o.variant || 0, k = Math.max(0, Math.min(3, o.kegs || 0)), label = o.label || '', r = rng(v + 11), dy = 16;
  if (o.state === 'rubble' || o.state === 'hot') return rubble(o);
  const slate = SLATES[(v * 3 + (v >> 2)) % 4], roof = [[5, 70], [109, 70], [113, 18], [16, 18]], gable = [[109, 70], [113, 18], [127, 58]], side = [[109, 70], [127, 58], [127, 91], [109, 103]], wall = box(9, 70, 100, 33);
  let bricks = '', slates = ''; for (let y = 73; y < 102; y += 4) for (let x = 11 + (y % 8 ? 0 : 5); x < 106; x += 10) if (r() < 0.6) bricks += `M${n(x)} ${y}h${n(5 + r() * 4)}`;
  for (let i = 0; i < 6; i++) { const y = 26 + i * 8, t = (y - 18) / 52, a = 16 - 11 * t + 1, b = 113 - 4 * t - 1; slates += cutLine(a, y, b, y, 0.6); for (let x = a + 5 + (i % 2) * 5; x < b; x += 10) if (r() < 0.8) slates += cutLine(x, y, x - 1, y + 7.4, 0.4); }
  return svg('warehouse', 132, 128, { cls: `kegs-${k}`, ...o }, G(`translate(0 ${dy})`,
    k === 3 && o.glow !== false && G({ class: 'ata-glow' }, glow(64, 60, 84, C.lantern, 0.55)),
    F('M10 104L128 92L132 100L118 112L12 112Z', C.ink, { opacity: 0.55 }), S([[4, 102], [109, 102], [130, 90], [130, 97], [110, 111], [4, 111]], C.stoneDark, { lw: 1.4 }), F('M5 102.6H109L129 91', 'none', { stroke: C.stone, 'stroke-width': 1.6 }), H(box(5, 104, 104, 7), { a: 90, gap: 9, w: 0.6 }),
    S(wall, C.brick), L(bricks, C.brickDark, 1.2), F(hatchD(box(9, 70, 100, 6), { a: 0, gap: 1.6, w: 0.6 }), C.ink, { opacity: 0.85 }), wallG(v),
    H([[70, 72], [109, 72], [109, 103], [84, 103]], { a: 55, gap: 3.2, w: 0.5, o: 0.6 }), S(side, C.brickDark), H(side, { a: 90, gap: 2.6, w: 0.6, o: 0.8 }), H(side, { a: 40, gap: 4, w: 0.6, o: 0.7 }), S(gable, mix(C.brickDark, C.ink, 0.25), { hatch: { a: 90, gap: 2.6, w: 0.55 } }), O(117, 50, 3.2, k === 3 ? C.lantern : C.ink, { stroke: C.moonShade, 'stroke-width': 0.8 }),
    G('translate(0 18)', TOPS[(v * 5 + (v >> 3)) % TOPS.length]()), S(roof, slate), F(poly([[16, 18], [62, 18], [50, 70], [5, 70]]), C.slateLight, { opacity: 0.24 }), F(slates, C.ink, { opacity: 0.62 }), H([[70, 18], [113, 18], [109, 70], [58, 70]], { a: 118, gap: 3.2, w: 0.55, o: 0.55 }), H([[98, 18], [113, 18], [109, 70], [84, 70]], { a: 48, gap: 3.4, w: 0.5, o: 0.55 }), F(hatchD([[17, 19], [50, 19], [40, 32], [14, 32]], { a: 0, gap: 3, w: 0.6 }), C.moon, { opacity: 0.35 }),
    L('M5 70L16 18H113', C.moon, 1.8, { opacity: 0.9 }), L('M4 71H109', C.ink, 2.6),
    label && !o.blank && h('text', { x: 11, y: 59, 'font-size': 33, 'font-family': TITLE_FONT, 'font-weight': 900, fill: C.moon, stroke: C.ink, 'stroke-width': 5, 'stroke-linejoin': 'round', 'paint-order': 'stroke', textLength: 45, lengthAdjust: 'spacingAndGlyphs', class: 'ata-label' }, label),
    k > 0 && E(86, 66, k > 1 ? 27 : 15, 3.4, C.ink, { opacity: 0.5 }), G({ class: 'ata-kegs-wrap' }, kegStack(k, 85, 68, 25))), o.guarded && saved({ x: 92, y: 62, w: 40 }), o.origin && originFlag({ x: 2, y: -8, w: 46, n: o.origin }));
}
export function rubble(o = {}) {
  const v = o.variant || 0, r = rng(v + 40), hot = o.state === 'hot' || o.hot, dy = 16, wall = [[9, 103], [9, 74 + r() * 8]];
  for (let x = 18; x < 106; x += 7 + r() * 7) wall.push([x, 80 + r() * 15], [x + 4, 78 + r() * 18]); wall.push([109, 76 + r() * 8], [109, 103]);
  const back = [[14, 88], [16, 46 + r() * 10]]; for (let x = 24; x < 108; x += 9 + r() * 9) back.push([x, 56 + r() * 18]); back.push([116, 40 + r() * 14], [120, 86]);
  const puff = (x, y, s, i) => { const p = sm([[0, 0], [-7, -8], [-3, -18], [-10, -28], [-2, -40], [6, -30], [3, -19], [9, -9]].map(([a, b]) => [x + a * s, y + b * s])); return G({ class: 'ata-smoke', style: `--i:${i}` }, F(poly(p), hot ? '#5A5262' : '#4A4D63', { opacity: 0.8 }), H(p, { a: 15, gap: 3, w: 0.5, c: C.moon, o: 0.35 })); };
  let em = ''; for (let i = 0; i < 22; i++) { const x = 16 + r() * 92, y = 74 + r() * 26, s = 1 + r() * 2.2; em += `M${n(x - s)} ${n(y)}L${n(x)} ${n(y - s)}L${n(x + s)} ${n(y)}L${n(x)} ${n(y + s)}Z`; }
  return svg('rubble', 132, 128, { ...o, cls: `${hot ? 'is-hot ' : ''}${o.cls || ''}` }, G(`translate(0 ${dy})`, hot && G({ class: 'ata-glow' }, glow(62, 78, 74, C.fire, 0.75)), S([[4, 100], [109, 102], [130, 90], [130, 97], [110, 111], [4, 111]], '#262B42', { lw: 1.4 }), H(box(5, 104, 104, 7), { a: 90, gap: 9, w: 0.6 }),
    S(back, C.ash, { hatch: { a: 60, gap: 3.4, w: 0.7 } }), L(poly(back.slice(1, -1), false), hot ? C.fire : C.ashLight, 1.6), F(poly([[14, 88], [120, 84], [109, 103], [9, 103]]), hot ? '#4A1D1C' : '#17192A'),
    L('M22 96L58 72M50 100L92 66M70 98L108 82M30 74L66 98', '#1B1A24', 5), L('M22 95L57 71M50 99L91 65M70 97L107 81', hot ? C.fire : '#5A5A6A', 1.3), hot && F(em, C.fireLight, { class: 'ata-embers' }), S(wall, '#2B2B38', { hatch: { a: 90, gap: 3.4, w: 0.7 } }), L(poly(wall.slice(1, -1), false), hot ? C.fireLight : C.ashLight, 1.6),
    puff(40, 74, 0.75, 0), puff(90, 66, 1, 1), o.label && !o.blank && h('text', { x: 62, y: 70, 'font-size': 32, 'text-anchor': 'middle', 'font-family': TITLE_FONT, 'font-weight': 900, fill: hot ? C.fireLight : '#A9ACC0', stroke: C.ink, 'stroke-width': 6, 'stroke-linejoin': 'round', 'paint-order': 'stroke', class: 'ata-label' }, o.label)), o.origin && originFlag({ x: 2, y: -8, w: 46, n: o.origin }));
}

// ---------------------------------------------------------------- fire
const star = (cx, cy, r1, r2, m, seed, squash = 1) => { const r = rng(seed), p = []; for (let i = 0; i < m * 2; i++) { const a = i / (m * 2) * 6.2832 + (r() - 0.5) * 0.12, q = i % 2 ? r2 * (0.82 + r() * 0.3) : r1 * (0.72 + r() * 0.4); p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q * squash]); } return p; };
function smokeRing(cx, cy, R0, m, seed) {
  const r = rng(seed); return Array.from({ length: m }, (_, i) => { const a = i / m * 6.2832 + r() * 0.4, d = R0 * (0.75 + r() * 0.2), s = R0 * (0.3 + r() * 0.14), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.92 - R0 * 0.06; const p = ell(x, y, s, s * 0.9, 20); return G(null, F(poly(p), i % 2 ? '#2A2C44' : '#393B55', { stroke: C.ink, 'stroke-width': 1.6 }), H(p, { a: 40, gap: 4.4, w: 0.8, seed: i, fade: 0.2 }), L(poly(ell(x, y, s * 0.93, s * 0.83, 10, 3.3, 5), false), '#A7A9C4', 1.6), L(poly(ell(x + s * 0.1, y + s * 0.1, s * 0.5, s * 0.42, 9, 3.2, 5.6), false), '#777A9A', 1.3)); });
}
// options: seed, wave (1..; later waves are redder and rounder), label. Layers have classes boom-smoke, boom-3, boom-2, boom-1, boom-bits to be scaled in turn.
export function explosion(o = {}) {
  const s = (o.seed || 1) * 7, r = rng(s), c = 130; let bits = '', rays = '';
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832 + r() * 0.1; rays += cutLine(c + Math.cos(a) * 34, c + Math.sin(a) * 34, c + Math.cos(a) * (62 + r() * 34), c + Math.sin(a) * (62 + r() * 34), 1.3); }
  for (let i = 0; i < 13; i++) { const a = r() * 6.2832, d = 92 + r() * 34, x = c + Math.cos(a) * d, y = c + Math.sin(a) * d, q = 2.5 + r() * 4; bits += poly([[x - q, y], [x, y - q * 0.6], [x + q * 1.1, y + q * 0.2], [x + q * 0.2, y + q * 0.8]]); }
  const layer = (cls, p, fill, edge) => G({ class: cls }, F(poly(p.map(([x, y]) => [x + 3, y + 4])), C.ink, { opacity: 0.5 }), F(poly(p), fill, { stroke: edge, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  const hat = o.hat === false ? null : G({ class: 'boom-hat', transform: `translate(${n(c + 62)} 26) rotate(28)` }, F('M-9 0V-15H9V0ZM-15 0H15V3H-15Z', C.ink, { stroke: C.moon, 'stroke-width': 1.2 }), L('M-8 -3H8', C.fire, 2));
  return svg('explosion', 260, 260, o, G({ class: 'boom-smoke' }, smokeRing(c, c, 100, 9, s)), layer('boom-3', star(c, c, 122, 62, 13, s + 1), C.fireDeep, '#5E1414'), layer('boom-2', star(c, c, 98, 48, 12, s + 2), C.fire, C.fireDeep), G({ class: 'boom-1' }, F(rays, C.fireDeep, { opacity: 0.65 }), F(poly(star(c, c, 66, 32, 11, s + 3)), C.fireLight, { stroke: C.fire, 'stroke-width': 1.5 }), F(poly(star(c, c, 36, 19, 9, s + 4)), C.fireCore)), G({ class: 'boom-bits' }, F(bits, C.brick, { stroke: C.ink, 'stroke-width': 1.2 }), hat), o.label && T(c, c + 13, o.label, 38, C.ink, { 'font-weight': 900, stroke: C.fireCore, 'stroke-width': 6, 'paint-order': 'stroke' }));
}
export function smoke(o = {}) { return svg('smoke-art', 160, 160, o, G({ class: 'boom-smoke' }, smokeRing(80, 84, 58, 8, (o.seed || 2) * 5))); }
export function ember(o = {}) { return svg('ember', 20, 20, o, glow(10, 10, 10, C.fire, 0.9), F('M10 4L14 10L10 17L6 10Z', C.fireLight)); }
// The first fires get this ring round them during the hush and the hearing
export const originRing = (o = {}) => svg('origin-ring', 132, 128, o, E(62, 70, 66, 56, 'none', { stroke: C.ink, 'stroke-width': 9, opacity: 0.6 }), E(62, 70, 66, 56, 'none', { stroke: '#FFFDF2', 'stroke-width': 5 }), E(62, 70, 59, 49, 'none', { stroke: C.moon, 'stroke-width': 1.4, 'stroke-dasharray': '10 5' }));
export const originFlag = (o = {}) => svg('origin-flag', 60, 74, o, E(16, 71, 9, 2.6, C.ink, { opacity: 0.5 }), L('M14 70V6', C.ink, 6), L('M14 70V6', C.moon, 3), S(sm([[15, 6, 1], [34, 9], [57, 4, 1], [50, 21, 1], [57, 39, 1], [35, 42], [15, 38, 1]]), C.moon, { lw: 2, hatch: { a: 90, gap: 4, w: 0.4, o: 0.25 } }), T(33, 32, o.n || 1, 25, C.red, { 'font-weight': 900 }));
// The lantern left behind when a guard saved a warehouse
export function saved(o = {}) { return svg('saved', 60, 80, o, lampG(30, 78, 1, true)); }
function lampG(x, y, s = 1, lit = true, level = 1) {
  const fl = 5 + 13 * level;
  return G(`translate(${x} ${y}) scale(${s})`, lit && G({ class: 'ata-glow' }, glow(0, -30, 46, C.lantern, 0.3 + 0.55 * level)), L('M-13 -54Q0 -82 13 -54', C.ink, 6), L('M-13 -54Q0 -82 13 -54', C.gold, 2.6), S([[-11, -58], [-5, -67], [5, -67], [11, -58]], C.gold), S([[-17, -52], [-12, -59], [12, -59], [17, -52]], C.goldDark), S([[-15, -52], [15, -52], [18, -10], [-18, -10]], lit ? '#6B4A2C' : '#232A45'), lit && F('M-13 -50H13L16 -12H-16Z', C.lantern, { opacity: 0.18 + 0.42 * level }),
    lit ? G({ class: 'ata-flame' }, F(`M0 ${-14 - fl * 1.7}Q${fl * 0.62} ${-14 - fl * 0.6} 0 -13Q${-fl * 0.62} ${-14 - fl * 0.6} 0 ${-14 - fl * 1.7}Z`, C.fireLight, { stroke: C.fire, 'stroke-width': 1.2 }), F(`M0 ${-14 - fl * 0.8}Q${fl * 0.28} -17 0 -13Q${-fl * 0.28} -17 0 ${-14 - fl * 0.8}Z`, C.fireCore)) : L('M0 -14q3 -8 -1 -12q-4 -5 1 -10', C.moonShade, 1.6, { opacity: 0.7 }), R(-4, -14, 8, 4, C.moon, { stroke: C.ink, 'stroke-width': 1 }), L('M-8 -52L-9 -10M8 -52L9 -10', C.goldDark, 2), L('M-12 -47L-14 -16', C.moon, 2, { opacity: 0.8 }), S([[-21, -10], [21, -10], [18, 0], [-18, 0]], C.gold, { hatch: { a: 90, gap: 4, w: 0.7, fade: 0.2 } }));
}
// options: level 1..0 (how much oil is left), out
export const lantern = (o = {}) => svg('lantern', 100, 150, o, L('M50 0V38', C.ink, 5), L('M50 0V38', C.moonShade, 2, { 'stroke-dasharray': '5 3' }), lampG(50, 146, 1.42, !o.out, o.level == null ? 1 : Math.max(0, Math.min(1, o.level))));

// ---------------------------------------------------------------- the harbour
const post = (x, y, hh, w = 9) => G(null, R(x - w / 2, y - hh, w, hh, C.wood, { stroke: C.ink, 'stroke-width': 1.3 }), H(box(x, y - hh, w / 2, hh), { a: 90, gap: 2, w: 0.5 }), E(x, y - hh, w / 2, 2, C.woodLight, { stroke: C.ink, 'stroke-width': 1 }), L(`M${x - w} ${y}h${w * 2}M${x - w * 0.7} ${y + 4}h${w * 1.5}`, C.moon, 1.1, { opacity: 0.5 }));
// The whole table background. options: mood 'dusk'|'night'|'hush'|'blaze'|'dawn'|'confession', edges (letters and numbers, default true), town, prop
// It is painted 170 units wider and 70 taller than 1440x848 on every side, so use preserveAspectRatio meet with overflow visible.
export function harbourScene(o = {}) {
  const mood = o.mood || 'night', m = LAYOUT.moon, hor = 112, right = MAP.x + 6 * MAP.cw, bottom = MAP.y + 6 * MAP.ch, r = rng(21), planks = [], edges = [];
  for (let c = 0; c < 6; c++) for (let q = 0; q < 6; q++) {
    const { x, y } = cellAt(c, q);
    if (c < 5) planks.push(G(null, F(poly([[x + 122, y + 88], [x + 144, y + 88], [x + 144, y + 99], [x + 122, y + 99]]), C.wood, { stroke: C.ink, 'stroke-width': 1.3 }), L(`M${x + 123} ${y + 89}h20`, C.woodLight, 1.4), H(box(x + 122, y + 89, 22, 10), { a: 90, gap: 4, w: 0.7 })));
    if (q < 5) planks.push(G(null, F(poly([[x + 48, y + 106], [x + 68, y + 106], [x + 68, y + 128], [x + 48, y + 128]]), C.wood, { stroke: C.ink, 'stroke-width': 1.3 }), H(box(x + 48, y + 106, 20, 22), { a: 0, gap: 4, w: 0.7 }), L(`M${x + 49} ${y + 107}v20`, C.woodLight, 1.4)));
  }
  if (o.edges !== false) for (let i = 0; i < 6; i++) {
    const { cx } = cellAt(i, 0), { cy } = cellAt(0, i), a = sm([[cx - 28, 103, 1], [cx - 6, 101 + r() * 2], [cx + 24, 102, 1], [cx + 25, 146, 1], [cx, 148], [cx - 27, 146, 1]]), b = sm([[22, cy - 23, 1], [48, cy - 25], [74, cy - 22, 1], [75, cy + 23, 1], [50, cy + 25], [21, cy + 23, 1]]);
    edges.push(G(null, S(a, C.woodDark, { lw: 2, hatch: { a: 0, gap: 6, w: 0.6 } }), L(`M${cx - 27} 104L${cx + 23} 103`, C.woodLight, 1.6), T(cx - 2, 141, 'ABCDEF'[i], 42, C.moon, { 'font-weight': 900 })), G(null, post(30, cy + 44, 30), post(66, cy + 44, 30), S(b, C.woodDark, { lw: 2, hatch: { a: 0, gap: 6, w: 0.6 } }), L(`M23 ${cy - 22}L73 ${cy - 21}`, C.woodLight, 1.6), T(48, cy + 15, i + 1, 42, C.moon, { 'font-weight': 900 })));
  }
  let cob = '', cobLit = ''; for (let y = 0; y < 27; y++) for (let x = 0; x < 15; x++) { const w = 44 + r() * 7, X = 918 + x * 50 + (y % 2) * 25, Y = 128 + y * 30, p = sm([[X, Y + 13], [X + 7, Y + 2], [X + w - 7, Y + 1], [X + w, Y + 13], [X + w - 6, Y + 26], [X + 6, Y + 26]], 3); cob += poly(p); cobLit += `M${n(X + 5)} ${n(Y + 14)}Q${n(X + 5)} ${Y + 5} ${n(X + 20 + r() * 8)} ${Y + 5}`; }
  return svg('harbour', 1440, 848, o, skyG(mood, -170, 1610, -70, hor + 6), m && moonG(m.cx, m.cy, m.r), cloud(-150, 74, 230, 2), cloud(330, 60, 250, 7), cloud(640, 40, 300, 12), cloud(1000, 70, 260, 5), cloud(1240, 34, 330, 9), townG(-170, 1610, hor + 4, { seed: 8 }),
    waterG(mood, -170, 1610, hor + 2, 918, { cx: m.cx + 90, spread: 230 }),
    // the back pier that carries the letters
    G(null, F(poly([[84, 126], [right + 6, 126], [right + 6, 138], [84, 138]]), C.wood, { stroke: C.ink, 'stroke-width': 1.6 }), L(`M84 127H${right + 6}`, C.woodLight, 1.6), H(box(84, 126, right - 78, 12), { a: 90, gap: 13, w: 0.8 })), planks, edges,
    // the stone quay under the ledger
    G(null, F(poly([[right + 22, 122], [1610, 122], [1610, 918], [right + 12, 918]]), '#2A3152', { stroke: C.ink, 'stroke-width': 2 }), F(cob, '#2C3458', { stroke: '#161C38', 'stroke-width': 1.6 }), L(cobLit, C.slateLight, 1.1, { opacity: 0.4 }), F(hatchD([[right + 22, 380], [1610, 130], [1610, 918], [right + 22, 918]], { a: 58, gap: 7, w: 0.8 }), C.ink, { opacity: 0.45 }), F(poly([[right + 10, 122], [right + 24, 122], [right + 18, 918], [right + 2, 918]]), C.stone, { stroke: C.ink, 'stroke-width': 1.6 }), H(box(right + 6, 124, 14, 794), { a: 0, gap: 24, w: 1 })),
    o.prop !== false && G(null, rowboatG(40, 838, 0.72)));
}
function rowboatG(x, y, s) { return G({ transform: `translate(${x} ${y}) scale(${s})`, class: 'ata-boat' }, F('M-60 -8Q0 26 66 -10L58 12Q0 34 -50 12Z', C.ink, { opacity: 0.5 }), S(sm([[-62, -22, 1], [-30, -12], [0, -10], [34, -13], [68, -26, 1], [54, 4], [0, 14], [-50, 4]]), C.wood, { lw: 2, hatch: { a: 0, gap: 4, w: 0.7 } }), L('M-61 -21Q0 2 67 -25', C.moon, 1.8), F('M-22 -13q-2 -20 14 -22q18 1 20 20q-16 6 -34 2z', C.slateDark, { stroke: C.ink, 'stroke-width': 1.6 }), O(-22, -30, 9, C.skin, { stroke: C.ink, 'stroke-width': 1.5 }), F('M-34 -32Q-30 -46 -16 -40L-12 -33Z', C.ink, { stroke: C.moonShade, 'stroke-width': 1 }), T(-2, -46, 'z', 15, C.moon), T(10, -56, 'z', 20, C.moon), L('M18 -14L58 -44', C.woodLight, 3)); }

// ---------------------------------------------------------------- paper goods
let paperN = 0;
// A sheet of cream print with foxing, a deckled edge and a shadow. Corners are never quite square.
function sheet(x, y, w, hh, { fill = C.paper, seed = ++paperN, rule = true, lift = 5, deckle = 1.2, lw = 1.6, inset = 9 } = {}) {
  const r = rng(seed), p = [], e = (x1, y1, x2, y2) => { const m = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 22)); for (let i = 0; i < m; i++) p.push([x1 + (x2 - x1) * i / m + (i ? (r() - 0.5) * deckle : 0), y1 + (y2 - y1) * i / m + (i ? (r() - 0.5) * deckle : 0)]); };
  e(x, y, x + w, y); e(x + w, y, x + w, y + hh); e(x + w, y + hh, x, y + hh); e(x, y + hh, x, y); let fox = ''; for (let i = 0; i < w * hh / 2600; i++) { const s = 0.5 + r() * r() * 2; fox += `M${n(x + r() * w)} ${n(y + r() * hh)}m${n(-s)} 0a${n(s)} ${n(s)} 0 1 0 ${n(2 * s)} 0a${n(s)} ${n(s)} 0 1 0 ${n(-2 * s)} 0`; }
  return G(null, lift && F(poly(p), C.ink, { opacity: 0.45, transform: `translate(${lift} ${lift * 1.3})` }), F(poly(p), fill, { stroke: C.ink, 'stroke-width': lw }), F(hatchD([[x + w * 0.55, y + hh], [x + w, y + hh * 0.4], [x + w, y + hh]], { a: -45, gap: 5, w: 0.5 }), C.paperEdge, { opacity: 0.28 }), F(fox, C.paperEdge, { opacity: 0.35 }), L(`M${x + 1.5} ${y + hh - 2}V${y + 1.5}H${x + w - 2}`, '#FFFDF2', 1.6), rule && L(`M${x + inset} ${y + inset}H${x + w - inset}V${y + hh - inset}H${x + inset}Z`, C.inkSoft, 1.6), rule && L(`M${x + inset + 4} ${y + inset + 4}H${x + w - inset - 4}V${y + hh - inset - 4}H${x + inset + 4}Z`, C.inkSoft, 0.6));
}
const curl = (x, y, s, fx = 1, fy = 1, c = C.inkSoft) => G(`translate(${x} ${y}) scale(${s * fx} ${s * fy})`, L('M0 26V6Q0 0 6 0H26M4 20Q4 4 20 4M8 14q0 -6 6 -6q5 1 4 5q-3 4 -5 0', c, 1.6), F('M22 6q6 -1 9 3q-6 2 -9 -3zM6 22q-1 6 3 9q2 -6 -3 -9z', c));
const divider = (x, y, w, c = C.inkSoft) => G(null, F(cutLine(x, y, x + w / 2 - 12, y, 1.1) + cutLine(x + w / 2 + 12, y, x + w, y, 1.1), c), F(`M${x + w / 2} ${y - 5}l6 5l-6 5l-6 -5zM${x + w / 2 - 12} ${y - 2}l3 2l-3 2l-3 -2zM${x + w / 2 + 12} ${y - 2}l3 2l-3 2l-3 -2z`, c));
// options: w, h (its own units), rule, fill, corners, seed. A plain sheet for any text the screens want to print.
export function paper(o = {}) { const w = o.vw || 400, hh = o.vh || 260; return svg('paper', w, hh, o, sheet(2, 2, w - 10, hh - 12, { fill: o.fill || C.paper, rule: o.rule !== false, seed: o.seed || 3 }), o.corners && [curl(14, 14, 1), curl(w - 20, 14, 1, -1), curl(14, hh - 22, 1, 1, -1), curl(w - 20, hh - 22, 1, -1, -1)]); }
// The harbour office ledger on the right of the table. LEDGER gives the clear spaces inside it, in its own 500x820 units.
export const LEDGER = { w: 500, h: 820, head: { x: 34, y: 28, w: 432, h: 82 }, plates: [0, 1, 2, 3].map((i) => ({ x: 26, y: 118 + i * 88, w: 448, h: 84 })), matches: { x: 34, y: 474, w: 432, h: 30 }, evidence: { x: 34, y: 516, w: 432, h: 276 } };
export function ledger(o = {}) {
  const night = o.night || 0;
  return svg('ledger', 500, 820, o, F('M16 20L500 14L508 822L10 828Z', C.ink, { opacity: 0.5 }), S(box(2, 4, 494, 814), C.leather, { lw: 2.4, hatch: { a: 45, gap: 5, w: 0.5, o: 0.4 } }), L('M6 814V8H492', '#A06A4E', 2), [0, 1, 2].map((i) => S(box(12 + i * 2, 12 + i * 2, 476, 796 - i * 2), i === 2 ? C.paper : C.paperShade, { lw: 1 })), sheet(16, 16, 470, 788, { lift: 0, inset: 8, seed: 5 }), curl(28, 28, 0.9), curl(474, 28, 0.9, -1), curl(28, 792, 0.9, 1, -1), curl(474, 792, 0.9, -1, -1),
    [[4, 6, 1, 1], [494, 6, -1, 1], [4, 816, 1, -1], [494, 816, -1, -1]].map(([x, y, a, b]) => G(`translate(${x} ${y}) scale(${a} ${b})`, F('M0 0H34Q30 8 20 10Q12 12 10 20Q8 30 0 34Z', C.gold, { stroke: C.ink, 'stroke-width': 1.4 }), O(10, 10, 2.4, C.goldDark))),
    night > 0 && [T(250, 58, `NIGHT ${night}`, 34, C.ink, { 'font-weight': 900, 'letter-spacing': 3 }), nightsG(250, 88, night, o.nights || 5, 13, C.inkSoft)], divider(40, 112, 420), divider(40, 510, 420));
}
// Five small moons: spent nights are burnt down to a sliver, tonight is full and lit
function nightsG(cx, y, night, m, r, line) {
  return G(null, Array.from({ length: m }, (_, i) => { const x = cx + (i - (m - 1) / 2) * r * 3.2, past = i + 1 < night, now = i + 1 === night; return G(null, now && O(x, y, r + 4, C.lantern, { opacity: 0.55 }), O(x, y, r, now ? '#FFF9DF' : past ? C.inkSoft : 'none', { stroke: line, 'stroke-width': 2, 'stroke-dasharray': past || now ? null : '4 3' }), now && F(hatchD(ell(x, y, r - 1), { a: 45, gap: 3, w: 0.4, fade: 0.55 }), C.inkSoft), past && F(`M${x - r * 0.2} ${y - r * 0.8}A${r * 0.85} ${r * 0.85} 0 1 0 ${x - r * 0.2} ${y + r * 0.8}A${r * 1.1} ${r * 1.1} 0 0 1 ${x - r * 0.2} ${y - r * 0.8}Z`, C.paper)); }));
}
export const nightMoons = (o = {}) => svg('nights', 220, 44, o, nightsG(110, 22, o.night || 1, o.nights || 5, 13, o.dark ? C.ink : C.moon));
// A cloth banner for the prompt in the sky. options: vw (length in its own units), text, sub
export function banner(o = {}) {
  const w = o.vw || 446, s = [[18, 12], [w * 0.3, 7], [w * 0.7, 12], [w - 18, 8]], b = [[w - 18, 62], [w * 0.7, 67], [w * 0.3, 62], [18, 66]], p = [...sm(s, 8, false), ...sm(b, 8, false)];
  const tail = (x, d) => S([[x, 20], [x - 20 * d, 22], [x - 9 * d, 46], [x - 22 * d, 72], [x + 16 * d, 74], [x + 16 * d, 26]], C.paperShade, { lw: 2, hatch: { a: 90, gap: 3, w: 0.6, o: 0.7 } });
  return svg('banner', w, 80, o, tail(22, 1), tail(w - 22, -1), F(poly(p), C.ink, { opacity: 0.4, transform: 'translate(3 6)' }), S(p, C.paper, { lw: 2 }), L(poly(sm(s.map(([x, y]) => [x + (x < w / 2 ? 7 : -7), y + (o.sub ? 3 : 5)]), 8, false), false), C.inkSoft, 1.2), L(poly(sm(b.map(([x, y]) => [x + (x < w / 2 ? 7 : -7), y - (o.sub ? 3 : 5)]), 8, false), false), C.inkSoft, 1.2),
    o.text && T(w / 2, o.sub ? 35 : 45, o.text, o.fs || n(Math.min(o.sub ? 26 : 30, (w - 74) / (String(o.text).length * 0.66))), C.ink, { 'font-weight': 900 }), o.sub && T(w / 2, 57, o.sub, 20, C.red, { 'font-family': BODY_FONT, 'font-style': 'italic' }));
}
// A rubber stamp. options: text, tone 'red'|'green'|'ink', sub, tilt (degrees)
export function stamp(o = {}) {
  const s = String(o.text || 'PAID'), w = Math.max(130, s.length * 34 + 46), c = o.tone === 'green' ? '#2F6B4A' : o.tone === 'ink' ? C.ink : C.red, r = rng(s.length + 3), hh = o.sub ? 104 : 82; let wear = '';
  for (let i = 0; i < w / 5; i++) { const q = 0.6 + r() * 1.8; wear += `M${n(r() * w)} ${n(r() * hh)}l${n(q * 3)} ${n(q)}l${n(-q)} ${n(q)}z`; }
  return svg('stamp', w + 20, hh + 20, o, G(`rotate(${o.tilt == null ? -5 : o.tilt} ${w / 2 + 10} ${hh / 2 + 10}) translate(10 10)`, o.solid !== false && R(0, 0, w, hh, C.paper, { rx: 8, opacity: 0.94 }), R(3, 3, w - 6, hh - 6, 'none', { rx: 7, stroke: c, 'stroke-width': 6 }), R(11, 11, w - 22, hh - 22, 'none', { rx: 3, stroke: c, 'stroke-width': 1.8 }), T(w / 2, 58, s, 46, c, { 'font-weight': 900, 'letter-spacing': 2, textLength: w - 44, lengthAdjust: 'spacingAndGlyphs' }), o.sub && T(w / 2, 86, o.sub, 20, c), F(wear, C.paper, { opacity: 0.9 })));
}
// The two halves of a claim. options: text, value, half 'left'|'right'|'both'
export function tornClaim(o = {}) {
  const rip = [[118, 4], [110, 18], [122, 30], [108, 44], [120, 58], [110, 72], [119, 88], [112, 98]], half = (left) => { const p = left ? [[6, 6], ...rip, [8, 96]] : [...rip, [226, 96], [224, 6]]; return G({ class: `torn-${left ? 'left' : 'right'}`, transform: left ? 'rotate(-5 60 50)' : 'translate(12 6) rotate(6 170 50)' }, F(poly(p), C.ink, { opacity: 0.4, transform: 'translate(3 5)' }), S(p, C.paper), H(left ? box(14, 70, 90, 18) : box(126, 70, 90, 18), { a: 0, gap: 5, w: 0.5, o: 0.4 }), T(left ? 58 : 172, 52, left ? o.text || 'C1' : o.value == null ? 8 : o.value, 34, left ? C.ink : C.red, { 'font-weight': 900 })); };
  return svg('torn', 244, 116, o, o.half !== 'right' && half(true), o.half !== 'left' && half(false));
}
// options: state 'open'|'sealed'|'plain', color (wax), seat, slip (true shows a paper coming out)
export function envelope(o = {}) {
  const open = o.state === 'open', c = o.color || C.red, W = box(10, 60, 240, 140);
  return svg('envelope', 260, 212, o, F(poly(W), C.ink, { opacity: 0.45, transform: 'translate(5 7)' }), open && S([[10, 62], [128, 4], [250, 62]], C.paperShade, { hatch: { a: 0, gap: 4, w: 0.5, o: 0.5 } }), S(W, open ? '#B9A778' : C.paper, { lw: 2 }), open && o.slip !== false && G({ class: 'ata-slip' }, S(box(30, 22, 200, 120), '#FBF6E3'), L('M46 44H214M46 60H190M46 76H206', C.inkSoft, 1.4, { opacity: 0.6 })),
    S([[10, 60], [122, 136], [10, 200]], mix(C.paper, C.paperShade, 0.25)), S([[250, 60], [138, 136], [250, 200]], C.paperShade, { hatch: { a: 60, gap: 4.5, w: 0.5, o: 0.4 } }), S([[10, 200], [118, 122], [130, 116], [142, 122], [250, 200]], C.paper, { lw: 1.8 }), !open && [S(sm([[10, 60, 1], [118, 142], [130, 148], [142, 142], [250, 60, 1]], 5), C.paper, { lw: 2 }), F(hatchD([[130, 146], [142, 142], [250, 60], [200, 62]], { a: 38, gap: 4, w: 0.5 }), C.paperEdge, { opacity: 0.7 }), L('M14 61H246', '#FFFDF2', 1.6)], (o.state === 'sealed') && sealG(130, 142, 25, c, o));
}
function sealG(x, y, r, c, o = {}) { const p = ell(x, y, r, r, 26).map(([a, b], i) => [a + Math.sin(i * 2.7) * r * 0.08, b + Math.cos(i * 3.1) * r * 0.08]); return G({ class: 'ata-seal' }, F(poly(p), C.ink, { opacity: 0.45, transform: `translate(${r * 0.1} ${r * 0.16})` }), S(p, c, { lw: r * 0.07 }), O(x, y, r * 0.7, dk(c, 0.18), { stroke: dk(c, 0.5), 'stroke-width': r * 0.07 }), L(poly(ell(x, y, r * 0.84, r * 0.84, 9, 3.2, 4.9), false), lt(c, 0.55), r * 0.1), o.value != null ? T(x, y + r * 0.36, o.value, r * 1.02, C.goldLight, { 'font-weight': 900, stroke: C.ink, 'stroke-width': r * 0.1, 'paint-order': 'stroke' }) : Number.isInteger(o.seat) ? G(`translate(${x - r * 0.52} ${y - r * 0.52}) scale(${r * 1.04 / 60})`, emblemG(seatOf(o), dk(c, 0.9))) : F(`M${x} ${y - r * 0.4}l${r * 0.12} ${r * 0.28}h${r * 0.28}l${-r * 0.22} ${r * 0.2}l${r * 0.1} ${r * 0.3}l${-r * 0.28} ${-r * 0.18}l${-r * 0.28} ${r * 0.18}l${r * 0.1} ${-r * 0.3}l${-r * 0.22} ${-r * 0.2}h${r * 0.28}z`, dk(c, 0.6))); }
export const waxSeal = (o = {}) => svg('wax', 60, 60, o, sealG(30, 29, 26, o.color || C.red, o));
// A pin for filed claims on the map: a coloured drop with the shell's shape and the coins. options: color, shape, seat, value
export function claimPin(o = {}) { const c = colorOf(o), p = sm([[30, 76, 1], [10, 42], [6, 24], [16, 7], [30, 3], [44, 7], [54, 24], [50, 42]]); return svg('pin', 60, 80, o, E(33, 76, 12, 3.4, C.ink, { opacity: 0.5 }), S(p, c, { lw: 2.6 }), H(p.filter((q) => q[0] > 34), { a: 60, gap: 3, w: 0.5, o: 0.6 }), L('M12 30Q10 14 24 8', lt(c, 0.7), 2.6), O(30, 26, 17, C.paper, { stroke: C.ink, 'stroke-width': 2 }), o.value != null ? T(30, 35, o.value, 25, C.ink, { 'font-weight': 900 }) : badge(30, 26, 20, c, o.shape || TRADES[seatOf(o)].shape)); }
export function newspaper(o = {}) {
  const [head, sub] = [o.headline || 'NOTHING HAPPENS.', o.sub || ''], pic = o.picture || 'cat', clip = uid('news'), col = (x, y, w, m, seed) => { const r = rng(seed); let d = ''; for (let i = 0; i < m; i++) d += `M${x} ${y + i * 8}h${n(w * (i % 7 === 6 ? 0.5 : 0.94 + r() * 0.06))}`; return L(d, C.inkSoft, 2.2, { opacity: 0.55 }); };
  const len = String(head).length, lines = wrap(head, Math.max(12, Math.ceil(len / Math.ceil(len / 20)) + 2));
  const fs = Math.min(lines.length > 2 ? 44 : 54, 600 / (Math.max(...lines.map((q) => q.length)) * 0.81)), top = 172, end = top + (lines.length - 1) * fs * 1.02;
  return svg('newspaper', 720, 620, o, sheet(26, 14, 676, 590, { fill: C.paperShade, rule: false, seed: 8 }), sheet(14, 8, 676, 590, { rule: false, seed: 9, lift: 3 }), L('M36 24H668M36 30H668', C.ink, 1.6), h('text', { x: 352, y: 74, 'font-size': 46, 'font-family': ENGRAVED_FONT, 'text-anchor': 'middle', fill: C.ink, stroke: C.ink, 'stroke-width': 0.8, textLength: 520 }, 'The Harbour Lamp'), L('M36 90H668M36 116H668', C.ink, 1.6), T(352, 110, `${o.edition || 'NIGHT EDITION'} \u2022 ONE PENNY \u2022 DAMP IN PLACES`, 17, C.ink, { 'letter-spacing': 1 }),
    lines.map((s, i) => T(352, top + i * fs * 1.02, s, fs, C.ink, { 'font-weight': 900 })), sub && T(352, end + 38, sub, 27, C.red, { 'font-family': BODY_FONT, 'font-style': 'italic' }), divider(60, end + 58, 584),
    G(`translate(190 ${end + 74})`, R(0, 0, 324, 494 - end, '#D9D3C0', { stroke: C.ink, 'stroke-width': 2.4 }), G({ 'clip-path': `url(#${clip})`, style: 'filter:grayscale(.85)' }, G(`translate(162 ${(494 - end) / 2}) scale(${n((494 - end) / 21) / 10})`, newsPic(pic)))), h('defs', null, h('clipPath', { id: clip }, R(2, 2, 320, 490 - end, C.ink))), col(40, end + 82, 134, Math.floor((488 - end) / 8), 3), col(532, end + 82, 134, Math.floor((488 - end) / 8), 4));
}
// Newspaper engravings, 0,0 is the middle, about 250x210
function newsPic(k) {
  const sky = F(hatchD(box(-150, -100, 300, 200), { a: 0, gap: 5, w: 1 }), C.ink, { opacity: 0.4 }), full = O(-60, -44, 40, '#F4EFDC', { stroke: C.ink, 'stroke-width': 2 });
  if (k === 'keg') return G(null, sky, full, E(20, 86, 96, 12, C.ink, { opacity: 0.6 }), G('translate(24 86)', kegStack(3, 0, 0, 74)));
  if (k === 'match') return G(null, sky, G('translate(-8 6) rotate(28) scale(1.5)', matchG('spent')), F(poly(sm([[40, -30], [56, -50], [48, -72], [62, -92], [74, -70], [66, -50], [60, -32]])), '#F4EFDC', { stroke: C.ink, 'stroke-width': 2 }), T(-60, 74, 'fsss.', 32, C.ink, { 'font-style': 'italic' }));
  if (k === 'watchman') return G(null, sky, full, G('translate(-90 -106) scale(.95)', bust(1, 'smug', '#8A8574', 'square', false)), S([[-52, 52], [2, 62], [2, 100], [-52, 92]], '#F4EFDC'), S([[56, 52], [2, 62], [2, 100], [56, 92]], '#F4EFDC', { hatch: { a: 10, gap: 5, w: 0.7, fade: 0.2 } }), T(-25, 82, 'THE', 13), T(29, 82, 'BUTLER', 11));
  if (k === 'bang') return G(null, sky, G('translate(-100 -100) scale(.77)', explosion({ seed: 4 })));
  return G(null, sky, full, S([[-150, 103], [-150, 72], [10, 30], [150, 68], [150, 103]], '#7F7A6C', { hatch: { a: 0, gap: 7, w: 1 } }), S(box(66, 0, 30, 56), '#8D8676', { hatch: { a: 0, gap: 6, w: 0.8 } }), F(poly(sm([[-18, 42, 1], [-26, 10], [-14, -12], [-20, -34, 1], [-10, -30], [-4, -46, 1], [4, -30], [14, -30], [22, -46, 1], [28, -28], [30, -10], [22, 2], [34, 24], [34, 44, 1]])), C.ink), F('M2 -18a5 4 0 1 0 .1 0zM17 -18a5 4 0 1 0 .1 0z', '#F4EFDC'), F('M1 -17h2v6h-2zM16 -17h2v6h-2z', C.ink), L('M32 40Q66 40 60 14Q58 4 66 0', C.ink, 6), L('M10 -8l-3 3M10 -8l3 3M-4 -8l-16 -3M-4 -5l-16 2M24 -8l16 -3M24 -5l16 2', '#F4EFDC', 1.2));
}
export function giftRibbon(o = {}) { const w = o.vw || 640, fs = Math.min(24, (w - 150) / (String(o.text || '').length * 0.62)); return svg('gift', w, 70, o, S([[4, 16], [40, 16], [40, 62], [4, 62], [18, 39]], '#7D1E2B', { hatch: { a: 90, gap: 4, w: 0.6 } }), S([[w - 4, 16], [w - 40, 16], [w - 40, 62], [w - 4, 62], [w - 18, 39]], '#7D1E2B', { hatch: { a: 90, gap: 4, w: 0.6 } }), S(box(28, 6, w - 56, 48), C.red, { lw: 2 }), L(`M34 12H${w - 34}M34 48H${w - 34}`, C.goldLight, 1.6, { 'stroke-dasharray': '7 4' }), G('translate(36 5) scale(.8)', coinG(30, 30, 22)), o.text && T(w / 2 + 24, 38, o.text, n(fs), C.moon)); }

// ---------------------------------------------------------------- coins, matches, chests, court
function coinG(x, y, r, val) { return G({ class: 'ata-coin' }, O(x + r * 0.06, y + r * 0.16, r, C.goldDark, { stroke: C.ink, 'stroke-width': r * 0.09 }), O(x, y, r, C.gold, { stroke: C.ink, 'stroke-width': r * 0.09 }), O(x, y, r * 0.76, 'none', { stroke: C.goldDark, 'stroke-width': r * 0.07 }), F(hatchD(ell(x, y, r * 0.72), { a: 45, gap: r * 0.15, w: r * 0.02, fade: 0.6 }), C.ink, { opacity: 0.7 }), L(poly(ell(x, y, r * 0.87, r * 0.87, 10, 3.2, 4.9), false), C.goldLight, r * 0.11), val != null ? T(x, y + r * 0.36, val, r * 1.0, C.ink, { 'font-weight': 900 }) : F(`M${n(x - r * 0.4)} ${n(y + r * 0.38)}h${n(r * 0.8)}l${n(-r * 0.1)} ${n(-r * 0.16)}h${n(-r * 0.6)}zM${n(x - r * 0.26)} ${n(y + r * 0.14)}V${n(y - r * 0.26)}L${n(x)} ${n(y - r * 0.52)}L${n(x + r * 0.26)} ${n(y - r * 0.26)}V${n(y + r * 0.14)}z`, C.goldDark, { stroke: C.ink, 'stroke-width': r * 0.05 })); }
export const coin = (o = {}) => svg('coin-art', 60, 60, o, coinG(29, 28, 25, o.value));
// options: coins 0..60: a heap that grows with wealth; below zero shows an unpaid bill instead
export function coinHeap(o = {}) {
  const v = o.coins == null ? 12 : o.coins, r = rng(v + 2), m = Math.min(34, Math.ceil(v * 0.75)), k = [];
  if (v <= 0) return svg('coin-heap', 200, 110, o, E(102, 98, 74, 8, C.ink, { opacity: 0.4 }), G('rotate(-6 100 70)', sheet(50, 34, 100, 58, { rule: false, seed: 2 }), T(100, 72, 'I O U', 26, C.red, { 'font-weight': 900 })), F('M150 88q4 -7 9 -1q6 -3 5 4z', C.ink));
  for (let row = 0, left = m, w = Math.min(9, Math.max(2, Math.ceil(Math.sqrt(m * 1.9)))); left > 0 && w > 0; row++, w--) { const q = Math.min(w, left); left -= q; for (let i = 0; i < q; i++) { const x = 100 + (i - (q - 1) / 2) * 20 + (r() - 0.5) * 5, y = 94 - row * 11 + (r() - 0.5) * 3; k.push(G(null, F(`M${n(x - 12)} ${n(y)}v5a12 5 0 0 0 24 0v-5z`, C.goldDark, { stroke: C.ink, 'stroke-width': 1.2 }), L(`M${n(x - 6)} ${n(y + 5)}v4M${n(x)} ${n(y + 6)}v4M${n(x + 6)} ${n(y + 5)}v4`, C.ink, 0.8), E(n(x), n(y), 12, 5, C.gold, { stroke: C.ink, 'stroke-width': 1.2 }), L(`M${n(x - 8)} ${n(y - 0.6)}q3 -3 9 -2.6`, C.goldLight, 1.6))); } }
  return svg('coin-heap', 200, 110, o, E(104, 100, 40 + m * 1.6, 9, C.ink, { opacity: 0.4 }), k);
}
function matchG(state) { const lit = state === 'lit', used = state === 'spent' || state === 'fizzled'; return G(null, lit && glow(0, -44, 40, C.lantern, 0.95), S([[-3.4, -34], [3.4, -34], [3.4, 46], [-3.4, 46]], used ? '#8B7355' : '#E2C08C', { lw: 1.6 }), used && F('M-3.4 -34h6.8v26l-3 5l-2 -5l-1.8 3z', C.ash), F('M1 -32h2v76h-2z', C.ink, { opacity: 0.3 }), S(sm([[-6, -38], [-4, -48], [2, -50], [7, -42], [5, -33], [-3, -32]]), used ? C.ink : C.red), lit && G({ class: 'ata-flame' }, F('M0 -88Q18 -60 12 -46Q6 -36 0 -37Q-10 -38 -13 -50Q-12 -60 -6 -66Q-2 -74 0 -88Z', C.fire, { stroke: C.fireDeep, 'stroke-width': 1.6 }), F('M1 -72Q10 -54 6 -46Q0 -40 -5 -47Q-6 -54 1 -72Z', C.fireCore)), used && L('M0 -52q7 -8 0 -16q-7 -8 1 -18', C.moon, 2, { opacity: 0.75, class: 'ata-smoke' })); }
// options: state 'new'|'lit'|'spent'|'fizzled'
export const match = (o = {}) => svg('match', 60, 150, o, G('translate(30 98) rotate(8)', matchG(o.state)), o.state === 'fizzled' && F('M8 142q8 -9 18 -4q12 -6 24 2q-6 7 -20 6q-14 2 -22 -4z', C.waterLine, { stroke: C.ink, 'stroke-width': 1.5 }));
export const matchbox = (o = {}) => svg('matchbox', 120, 90, o, F('M12 40L104 34L112 82L18 88Z', C.ink, { opacity: 0.4 }), [0, 1, 2].slice(0, o.matches == null ? 3 : o.matches).map((i) => G(`translate(${34 + i * 24} 30) scale(.62)`, matchG('new'))), S(box(8, 34, 100, 46), C.red, { lw: 2 }), S(box(16, 40, 84, 34), C.paper, { lw: 1.2 }), T(58, 55, 'HONEST', 14, C.ink, { 'font-weight': 900 }), T(58, 69, 'MATCHES', 12), H(box(98, 36, 10, 44), { a: 60, gap: 3, w: 0.6 }));
// options: state 'closed'|'gold'|'ash', color (a painted band in the owner's colour), shape
export function chest(o = {}) {
  const st = o.state || 'closed', c = o.color || C.green, open = st !== 'closed', body = box(20, 92, 160, 70), planks = L('M20 114H180M20 138H180', C.ink, 1.4);
  const lid = open ? S(sm([[20, 86, 1], [16, 44], [30, 24], [100, 14], [170, 24], [184, 44], [180, 86, 1]]), C.woodDark, { lw: 2.4, hatch: { a: 0, gap: 6, w: 0.8 } }) : S(sm([[16, 92, 1], [18, 62], [34, 44], [100, 38], [166, 44], [182, 62], [184, 92, 1]]), C.wood, { lw: 2.4, hatch: { a: 0, gap: 7, w: 0.7 } });
  return svg('chest', 200, 176, { ...o, cls: `is-${st} ${o.cls || ''}` }, E(106, 164, 92, 9, C.ink, { opacity: 0.45 }), st === 'gold' && glow(100, 70, 110, C.goldLight, 0.8), lid, open && F('M26 84Q24 48 38 34Q100 22 162 34Q176 48 174 84Z', C.ink, { opacity: 0.75 }),
    st === 'gold' && G(null, [[46, 86], [70, 76], [96, 70], [122, 74], [148, 82], [60, 92], [84, 88], [110, 86], [136, 92]].map(([x, y]) => coinG(x, y, 15)), F('M92 40l3 -14l3 14l14 3l-14 3l-3 14l-3 -14l-14 -3zM150 50l2 -8l2 8l8 2l-8 2l-2 8l-2 -8l-8 -2z', '#FFFBE4')), st === 'ash' && G(null, S(sm([[28, 96, 1], [52, 80], [80, 84], [102, 70], [128, 82], [154, 78], [172, 96, 1]]), C.ashLight, { hatch: { a: 20, gap: 4, w: 0.7 } }), L('M92 66q12 -12 0 -24q-10 -12 4 -26M122 74q9 -9 0 -18q-6 -9 3 -18', C.moon, 2.4, { opacity: 0.6, class: 'ata-smoke' }), F('M58 82a3 3 0 1 0 .1 0zM68 82a3 3 0 1 0 .1 0z', C.moon)),
    S(body, C.wood, { lw: 2.4 }), planks, H([[110, 92], [180, 92], [180, 162], [90, 162]], { a: 60, gap: 5, w: 0.7 }), L('M22 94H178', C.woodLight, 2), [34, 150].map((x) => S(box(x, open ? 92 : 48, 16, open ? 70 : 114), C.gold, { hatch: { a: 90, gap: 4, w: 0.6 } })), R(20, 122, 160, 13, c, { stroke: C.ink, 'stroke-width': 1.6 }), S(box(84, 84, 32, 34), C.gold, { lw: 2 }), o.shape ? badge(100, 101, 20, c, o.shape) : F('M100 92a6 6 0 0 1 3 11l3 10h-12l3 -10a6 6 0 0 1 3 -11z', C.ink));
}
export const gavel = (o = {}) => svg('gavel', 260, 200, o, E(140, 180, 104, 13, C.ink, { opacity: 0.45 }), S(sm([[70, 168, 1], [70, 152], [140, 142], [210, 152], [210, 168, 1], [140, 182]]), C.woodDark, { lw: 2.4, hatch: { a: 0, gap: 5, w: 0.7 } }), G({ class: 'ata-gavel-head', transform: 'rotate(-20 130 110)' }, S(sm([[150, 76, 1], [250, 80], [256, 88], [250, 96], [150, 98, 1]]), C.woodLight, { lw: 2.4, hatch: { a: 0, gap: 5, w: 0.6, fade: 0.2 } }), S(box(82, 36, 66, 104), C.wood, { lw: 2.6 }), H([[118, 36], [148, 36], [148, 140], [110, 140]], { a: 90, gap: 5, w: 0.8 }), L('M90 40V136', C.woodLight, 5), [30, 126].map((y) => S(sm([[74, y, 1], [115, y - 4], [156, y, 1], [156, y + 20, 1], [115, y + 24], [74, y + 20, 1]]), C.gold, { lw: 2.4, hatch: { a: 90, gap: 6, w: 0.8, fade: 0.1 } }))));
// options: sealed (a ballot is in, and the lamp above is lit), color, shape, seat
export function ballotBox(o = {}) {
  const c = colorOf(o), on = !!o.sealed;
  return svg('ballot-box', 180, 220, { ...o, cls: `${on ? 'is-sealed ' : ''}${o.cls || ''}` }, E(94, 206, 80, 10, C.ink, { opacity: 0.45 }), !on && G({ class: 'ata-ballot-in', transform: 'rotate(-4 90 50)' }, S(box(58, 14, 62, 62), C.paper), L('M68 28H110M68 38H104M68 48H110', C.inkSoft, 2, { opacity: 0.6 })), S([[24, 74], [42, 56], [146, 56], [160, 74]], C.woodLight, { lw: 2.4, hatch: { a: 0, gap: 5, w: 0.6 } }), R(56, 62, 70, 7, C.ink, { rx: 2 }), S(box(20, 74, 144, 128), C.wood, { lw: 2.6 }), H([[100, 74], [164, 74], [164, 202], [70, 202]], { a: 60, gap: 5.5, w: 0.8 }), L('M23 77H161', C.woodLight, 2.4), S(box(32, 88, 120, 100), c, { lw: 2.2 }), H([[112, 88], [152, 88], [152, 188], [72, 188]], { a: 60, gap: 5, w: 0.6, o: 0.5 }), L('M34 186V90H150', lt(c, 0.6), 2), O(92, 138, 35, C.paper, { stroke: C.ink, 'stroke-width': 2.4 }), o.shape ? badge(92, 138, 42, c, o.shape) : G('translate(65 111) scale(.9)', emblemG(seatOf(o), C.ink)),
    on && [S([[70, 60], [112, 60], [106, 80], [91, 92], [76, 80]], C.red, { lw: 2 }), sealG(91, 70, 12, C.red)]);
}
// options: face 'back'|'front', name (who was voted for), by (who voted), color/shape/seat of the accused, nobody
export function ballot(o = {}) {
  if (o.face === 'back') return svg('ballot', 200, 280, o, sheet(4, 4, 186, 264, { fill: '#2A3767', rule: false, seed: 6 }), L('M16 16H178V256H16Z', C.moon, 1.6), H(box(22, 22, 150, 228), { a: 45, gap: 9, w: 0.6, c: C.moon, o: 0.35 }), H(box(22, 22, 150, 228), { a: -45, gap: 9, w: 0.6, c: C.moon, o: 0.35 }), G('translate(47 86) scale(.5)', moonG(100, 100, 84, { halo: false })), T(97, 216, 'IN SECRET', 18, C.moon, { 'letter-spacing': 2 }));
  return svg('ballot', 200, 280, o, sheet(4, 4, 186, 264, { seed: 6 }), T(97, 40, o.by ? `${o.by} says` : 'I ACCUSE', 19, C.inkSoft, { 'font-family': BODY_FONT, 'font-style': 'italic' }), G('translate(33 64) scale(.64)', o.nobody ? nobodyG() : bust(seatOf(o), o.mood || 'shocked', colorOf(o), o.shape)), L('M28 208H168', C.inkSoft, 1.4), T(97, 246, o.nobody ? 'NOBODY' : o.name || '', 30, o.nobody ? C.inkSoft : C.red, { 'font-weight': 900, textLength: String(o.name || '').length > 8 && !o.nobody ? 150 : null, lengthAdjust: 'spacingAndGlyphs' }));
}
// The dock. It is drawn in front of a merchant: place merchant() first, then dock() over the lower half.
export const dock = (o = {}) => svg('dock', 360, 220, o, S([[0, 26], [360, 26], [352, 220], [8, 220]], C.woodDark, { lw: 3 }), [24, 104, 184, 264].map((x) => G(null, S(box(x, 62, 70, 140), C.wood, { lw: 2.2, hatch: { a: 90, gap: 6, w: 0.7, o: 0.5 } }), L(`M${x + 3} 199V65H${x + 67}`, C.woodLight, 2), S([[x + 35, 82], [x + 58, 132], [x + 35, 182], [x + 12, 132]], C.woodDark, { lw: 1.6 }))), S(box(-12, 8, 384, 26), C.woodLight, { lw: 3, hatch: { a: 0, gap: 6, w: 0.7 } }), L('M-10 11H370', '#E2B98A', 2.4), [0, 1, 2, 3, 4, 5, 6, 7].map((i) => O(10 + i * 48.5, 46, 4, C.gold, { stroke: C.ink, 'stroke-width': 1.4 })));
// options: state 'closed'|'open'
export const drawer = (o = {}) => svg('drawer', 640, 260, o, S(box(6, 6, 628, 248), C.woodDark, { lw: 3, hatch: { a: 0, gap: 7, w: 0.7 } }), o.state === 'open' ? [F('M40 40H600V150H40Z', C.ink), [0, 1, 2, 3, 4, 5].map((i) => G(`rotate(${[-7, 4, -3, 6, -5, 3][i]} ${100 + i * 88} 90)`, S(box(58 + i * 88, 52 + (i % 3) * 8, 84, 104), i % 2 ? C.paper : C.paperShade), L(`M${68 + i * 88} 76h60M${68 + i * 88} 90h48M${68 + i * 88} 104h56`, C.inkSoft, 2, { opacity: 0.6 }))), L('M160 40q-20 14 4 34q18 16 -6 40', C.moon, 1, { opacity: 0.7 })] : null, S(o.state === 'open' ? [[14, 136], [626, 136], [634, 254], [6, 254]] : box(34, 34, 572, 190), C.wood, { lw: 3 }), H(o.state === 'open' ? [[340, 136], [626, 136], [634, 254], [280, 254]] : [[340, 34], [606, 34], [606, 224], [260, 224]], { a: 30, gap: 8, w: 0.8, o: 0.5 }), S(box(196, 152, 248, 38), C.gold, { lw: 2 }), S(box(204, 158, 232, 26), C.paper, { lw: 1.2 }), T(320, 177.5, 'FORGOTTEN CLAIMS', 16.5, C.ink, { 'font-weight': 900 }), L('M284 206Q320 236 356 206', C.ink, 12), L('M284 206Q320 234 356 206', C.gold, 7));

// ---------------------------------------------------------------- trades and merchants
// Emblems in one colour, about 60x60
function emblemG(seat, c = C.ink) {
  return [
    () => G(null, F('M14 26Q8 50 20 54H40Q52 50 46 26Z', c), F('M20 24Q22 16 30 16Q38 16 40 24Z', c), O(30, 13, 3.4, c), L('M15 32Q4 30 4 22M45 30Q58 28 55 38Q53 45 45 46', c, 4.4)),
    () => G(null, O(30, 28, 20, 'none', { stroke: c, 'stroke-width': 5.4 }), O(30, 28, 11.6, 'none', { stroke: c, 'stroke-width': 5 }), F('M23 34h14l3 17h-20z', c), L('M24 52q-8 5 -16 3M36 52q8 5 16 3', c, 5), L('M23 40h14M22 46h16', C.paper, 1.8)),
    () => G(null, F('M22 24H38V48H22Z', c), F('M30 2Q40 14 30 21Q20 14 30 2Z', c), F('M12 48H48Q48 57 30 57Q12 57 12 48Z', c), L('M46 50Q58 46 54 38Q50 34 46 40', c, 3.4), F('M36 24h6v9q-3 3 -5 0z', c)),
    () => G(null, F('M18 5H42V13H18ZM14 16H46Q50 22 49 32V50Q49 56 43 56H17Q11 56 11 50V32Q10 22 14 16Z', c), L('M22 30Q20 40 24 48M31 26Q30 38 32 50M40 30Q42 40 38 48', C.paper, 4)),
  ][seat]();
}
export const emblem = (o = {}) => svg('emblem', 60, 60, o, emblemG(seatOf(o), o.ink || C.ink));
// Faces. mood: 'calm' | 'shifty' | 'shocked' | 'guilty' | 'smug' | 'sad'
function eyes(x1, x2, y, r, mood, brow = '#3A2A28') {
  const wide = mood === 'shocked' || mood === 'guilty' ? 1.3 : 1, look = { calm: [-0.1, 0.05], shifty: [0.62, 0.1], shocked: [0, 0], guilty: [-0.45, -0.35], sad: [0, 0.45] }[mood] || [0, 0], eye = (x, s) => {
    if (mood === 'smug') return L(`M${n(x - r)} ${y + 1}Q${x} ${n(y - r * 1.1)} ${n(x + r)} ${y + 1}`, C.ink, 2.8);
    const rr = r * wide; return G(null, E(x, y, n(rr), n(rr * 1.05), '#FFFCF0', { stroke: C.ink, 'stroke-width': 1.7 }), O(x + look[0] * rr * 0.7, y + look[1] * rr * 0.7, n(rr * (wide > 1 ? 0.3 : 0.48)), C.ink), O(x + look[0] * rr * 0.7 - 1.3, y + look[1] * rr * 0.7 - 1.6, 1, '#fff'), (mood === 'shifty' || mood === 'calm') && F(`M${n(x - rr - 0.8)} ${n(y - rr * (mood === 'shifty' ? 0.05 : 0.35))}A${n(rr + 0.8)} ${n(rr + 1)} 0 0 1 ${n(x + rr + 0.8)} ${n(y - rr * (mood === 'shifty' ? 0.05 : 0.35))}Z`, C.skinShade, { stroke: C.ink, 'stroke-width': 1.5 }));
  };
  const b = { calm: [0, 0], shifty: [-3, 4], shocked: [-9, -8], smug: [-7, -6], sad: [5, -5], guilty: null }[mood];
  return G({ class: 'ata-eyes' }, eye(x1, 1), eye(x2, -1), b && L(`M${x1 - r - 2} ${n(y - r - 5 + b[0])}Q${x1} ${n(y - r - 9 + (b[0] + b[1]) / 2)} ${x1 + r + 1} ${n(y - r - 5 + b[1])}M${x2 + r + 2} ${n(y - r - 5 + b[0] * (mood === 'shifty' ? -0.6 : 1))}Q${x2} ${n(y - r - 9 + (b[0] + b[1]) / 2)} ${x2 - r - 1} ${n(y - r - 5 + b[1])}`, brow, 4));
}
const mouth = (x, y, mood, w = 12) => mood === 'shocked' ? E(x, y + 3, w * 0.45, w * 0.65, C.ink) : mood === 'guilty' ? G(null, F(`M${x - w} ${y - 2}H${x + w}V${y + 6}H${x - w}Z`, '#FFFCF0', { stroke: C.ink, 'stroke-width': 1.7 }), L(`M${x - w / 2} ${y - 2}v8M${x} ${y - 2}v8M${x + w / 2} ${y - 2}v8`, C.ink, 1.1)) : L({ calm: `M${x - w * 0.7} ${y}Q${x} ${y + 3} ${x + w * 0.7} ${y - 1}`, shifty: `M${x - w * 0.8} ${y + 2}Q${x} ${y - 1} ${x + w * 0.9} ${y - 5}`, smug: `M${x - w} ${y - 3}Q${x} ${y + 9} ${x + w} ${y - 4}`, sad: `M${x - w} ${y + 5}Q${x} ${y - 6} ${x + w} ${y + 5}` }[mood] || '', C.ink, 2.6);
const cheek = (x, y) => F(hatchD(ell(x, y, 8, 5), { a: 35, gap: 2.6, w: 0.5 }), '#B0553F', { opacity: 0.8 });
const soot = () => G(null, F(poly(sm([[66, 100], [74, 94], [86, 104], [80, 114], [68, 112]])) + poly(sm([[112, 78], [126, 74], [130, 88], [118, 92]])) + poly(sm([[92, 124], [108, 122], [110, 132], [96, 134]])), C.ink, { opacity: 0.45 }), L('M70 40q-8 -9 0 -18q7 -9 -2 -18M128 38q8 -9 0 -18q-6 -8 3 -17', C.ashLight, 3, { class: 'ata-smoke' }));
const halo = () => G({ class: 'ata-halo', transform: 'rotate(-7 100 12)' }, E(100, 12, 34, 8, 'none', { stroke: C.ink, 'stroke-width': 7 }), E(100, 12, 34, 8, 'none', { stroke: C.goldLight, 'stroke-width': 4 }));
function face(p, skin = C.skin, seam = 104) { return G(null, S(p, skin, { lw: 2 }), F(poly(p.filter((q) => q[0] > seam + 14).concat([[seam + 16, 128], [seam + 24, 80]])), C.skinShade, { opacity: 0.45 }), H(p.filter((q) => q[0] > seam + 16).concat([[seam + 20, 120], [seam + 26, 84]]), { a: 55, gap: 3.2, w: 0.5, o: 0.55 })); }
let standing = false;
function coatG(c, wide, shape, neck = 146) {
  c = mix(c, C.ink, 0.1); const w = (k) => 100 + wide * k, hem = standing ? 326 : 224;
  const p = sm([[78, neck, 1], [w(-0.62), 158], [w(-0.94), 178], ...(standing ? [[w(-1), 214], [w(-0.86), 262], [w(-0.8), 322, 1], [100, 330], [w(0.8), 322, 1], [w(0.86), 262], [w(1), 214]] : [[w(-1), 224, 1], [w(1), 224, 1]]), [w(0.94), 178], [w(0.62), 158], [122, neck, 1]]);
  const right = p.filter((q) => q[0] > 121 && q[1] > 148).sort((a, b) => a[1] - b[1]);
  return G(null, S(p, c, { lw: 2.2 }), F(poly([[124, 150], ...right, [112, hem]]), dk(c, 0.45), { opacity: 0.55 }), H([[118, 160], ...right, [104, hem]], { a: 60, gap: 4, w: 0.7 }), H([[w(0.4), 158], ...right.filter((q) => q[0] > w(0.4)), [w(0.45), hem]], { a: -30, gap: 5, w: 0.6 }), L(`M${n(w(-0.92))} 184Q${n(w(-0.85))} 166 ${n(w(-0.58))} 160`, lt(c, 0.6), 2.4), shape && badge(w(0.5), 196, 24, lt(c, 0.15), shape));
}
const lapels = (c, shirt = C.paper) => G(null, S([[80, 146], [120, 146], [101, 222], [99, 222]], shirt, { lw: 1.6 }), S([[80, 144], [62, 170], [79, 177], [72, 188], [99, 224], [90, 164]], dk(c, 0.3), { lw: 2 }), S([[120, 144], [138, 170], [121, 177], [128, 188], [101, 224], [110, 164]], dk(c, 0.42), { lw: 2 }));
// One merchant from the chest up in a 200x224 frame. Each has a silhouette taken from the trade.
function bust(seat, mood = 'calm', c = TRADES[seat].color, shape = TRADES[seat].shape, hat = true) {
  const m = mood;
  return G({ class: `ata-face mood-${m}` }, [
    // Tea: hair done up as a teapot, with spout and handle
    () => { const hair = m === 'guilty' ? '#4C4650' : '#B9502F'; return G(null, L('M146 62Q182 48 176 82Q170 106 142 100', C.ink, 15), L('M146 62Q182 48 176 82Q170 106 142 100', hair, 10), S(sm([[58, 90], [40, 84], [30, 62], [16, 52, 1], [32, 46, 1], [44, 56], [58, 62]]), hair, { lw: 2.2 }), S(sm([[100, 26], [66, 34], [48, 62], [48, 104], [66, 134], [134, 134], [152, 104], [152, 62], [134, 34]]), hair, { lw: 2.2 }), S(sm([[70, 34, 1], [84, 20], [100, 18], [116, 20], [130, 34, 1], [100, 40]]), lt(hair, 0.12), { lw: 2 }), O(100, 12, 8, hair, { stroke: C.ink, 'stroke-width': 2 }), coatG(c, 92, shape, 148), S(sm([[54, 160], [66, 146], [84, 142], [100, 146], [116, 142], [134, 146], [146, 160], [132, 172], [116, 166], [100, 174], [84, 166], [68, 172]]), C.paper, { lw: 1.8, hatch: { a: 90, gap: 6, w: 0.5 } }), face(sm([[100, 50], [70, 58], [58, 86], [62, 118], [80, 142], [100, 148], [120, 142], [138, 118], [142, 86], [130, 58]])), L('M80 136Q100 148 120 136', C.skinShade, 2.2), F(poly(sm([[58, 84, 1], [60, 58], [84, 44], [112, 44], [140, 58], [142, 84, 1], [128, 66], [100, 58], [76, 66]])), hair, { stroke: C.ink, 'stroke-width': 2 }), H(sm([[104, 50], [130, 56], [141, 82], [128, 66]]), { a: 30, gap: 3, w: 0.6 }), L('M64 74Q74 54 96 51M70 60Q82 50 96 48', lt(hair, 0.5), 1.8), eyes(82, 118, 90, 8.5, m, dk(hair, 0.45)), L('M98 94Q91 108 101 109', C.ink, 2), cheek(72, 112), cheek(128, 112), mouth(100, 124, m, 11), F('M96 119Q100 116 104 119L100 121Z', C.red),
      [58, 142].map((x) => G(null, L(`M${x} 112v8`, C.ink, 1.4), S(box(x - 5, 120, 10, 12), C.paper, { lw: 1.4 })))); },
    // Rope: long as a mast, with a moustache of twisted rope and a coil over the shoulder
    () => { const rope = '#D9B77C', hair = '#4A3A34', tw = (d, w) => [L(d, C.ink, w + 3), L(d, rope, w), L(d, '#8A6434', w * 0.7, { 'stroke-dasharray': '1.6 5' })]; return G(null, S(box(86, 118, 28, 40), C.skinShade, { lw: 2, hatch: { a: 0, gap: 4, w: 0.6 } }), coatG(c, 74, shape, 150), lapels(c), tw('M46 166Q30 196 52 222M62 160Q44 192 68 222', 9), F('M90 150l10 8l10 -8v16l-10 -6l-10 6z', C.ink), face(sm([[100, 34], [80, 42], [74, 70], [76, 104], [86, 130], [100, 138], [114, 130], [124, 104], [126, 70], [120, 42]]), '#E3BE97', 98), S(sm([[74, 74], [66, 70], [66, 86], [75, 92]]), '#E3BE97'), S(sm([[126, 74], [134, 70], [134, 86], [125, 92]]), C.skinShade), eyes(88, 112, 74, 7.5, m, hair), S(sm([[99, 76], [92, 98], [95, 106], [108, 105], [106, 92]]), '#D69B78', { lw: 1.8 }), mouth(100, 125, m, 8), tw('M100 111Q86 106 74 116Q60 126 54 112M100 111Q114 106 126 116Q140 126 146 112', 6.4), O(53, 110, 4.4, rope, { stroke: C.ink, 'stroke-width': 1.6 }), O(147, 110, 4.4, rope, { stroke: C.ink, 'stroke-width': 1.6 }),
      hat && G({ class: 'ata-hat', transform: m === 'guilty' ? 'translate(4 -10) rotate(12 100 40)' : m === 'shocked' ? 'translate(0 -10)' : null }, S(sm([[70, 48, 1], [70, 18], [86, 3], [114, 3], [130, 18], [130, 48, 1]]), '#2E3350', { lw: 2.2 }), H(sm([[106, 4], [128, 18], [130, 46], [112, 46]]), { a: 60, gap: 3.4, w: 0.7 }), F('M69 36H131V47H69Z', c, { stroke: C.ink, 'stroke-width': 1.6 }), S(sm([[52, 46], [100, 41], [148, 46], [144, 54], [100, 51], [56, 54]]), '#2E3350', { lw: 2.2 }), L('M75 30Q76 14 90 9', C.moon, 2.6))); },
    // Candles: a stovepipe hat with lit candles on the brim, dripping, and enormous whiskers
    () => { const hair = m === 'guilty' ? '#5A5560' : '#E8E1D2', cn = (x, y, hh) => G(null, S(box(x - 4, y - hh, 8, hh), C.paper, { lw: 1.5 }), F(`M${x - 4} ${y - hh + 2}v7q2 3 3 -1v-5z`, C.moonShade), m !== 'guilty' ? G({ class: 'ata-flame' }, F(`M${x} ${y - hh - 15}Q${x + 7} ${y - hh - 5} ${x} ${y - hh - 1}Q${x - 7} ${y - hh - 5} ${x} ${y - hh - 15}Z`, C.lantern, { stroke: C.fire, 'stroke-width': 1.3 })) : L(`M${x} ${y - hh}q4 -6 0 -11`, C.ashLight, 1.8)); return G(null, coatG(c, 82, shape, 150), lapels(c, '#7A4A3A'), F('M74 152L100 164L126 152L130 172L100 166L70 172Z', C.paper, { stroke: C.ink, 'stroke-width': 1.8 }), face(sm([[100, 56], [72, 62], [62, 88], [66, 122], [84, 144], [100, 148], [116, 144], [134, 122], [138, 88], [128, 62]]), '#E9BF9C'), S(sm([[60, 72, 1], [70, 82], [74, 108], [90, 122], [84, 140], [68, 146], [50, 132], [46, 108], [50, 86]]), hair, { lw: 2, hatch: { a: 70, gap: 5, w: 0.5, o: 0.5 } }), S(sm([[140, 72, 1], [130, 82], [126, 108], [110, 122], [116, 140], [132, 146], [150, 132], [154, 108], [150, 86]]), dk(hair, 0.18), { lw: 2, hatch: { a: 70, gap: 3.6, w: 0.7 } }), eyes(86, 114, 88, 8, m, dk(hair, 0.15)), S(sm([[100, 92], [89, 102], [92, 114], [108, 114], [111, 102]]), '#D9785E', { lw: 1.8 }), O(95, 101, 2.4, '#F6C8AE'), mouth(100, 129, m, 10),
      hat && G({ class: 'ata-hat' }, S([[66, 62], [70, 6], [130, 6], [134, 62]], '#3B2F4A', { lw: 2.2 }), H([[104, 6], [130, 6], [134, 62], [108, 62]], { a: 70, gap: 3.4, w: 0.7 }), L('M75 54L78 12', '#8D7BA6', 3), E(100, 6, 30, 4, '#5A4A6E', { stroke: C.ink, 'stroke-width': 1.8 }), F('M66 48H134L135 60H65Z', c, { stroke: C.ink, 'stroke-width': 1.6 }), cn(56, 62, 22), cn(144, 62, 17), S(sm([[40, 62], [100, 57], [160, 62], [156, 71], [100, 67], [44, 71]]), '#3B2F4A', { lw: 2.2 }), F('M47 70h7v11q-3 4 -6 0zM144 70h6v7q-3 4 -5 0z', C.paper, { stroke: C.ink, 'stroke-width': 1.2 }), cn(100, 5, 18))); },
    // Pickles: severe bob, spectacles like jar bottoms, a gherkin on a fork as a hat pin
    () => { const hair = '#23233A', g1 = '#8FBF6A'; return G(null, S(sm([[100, 34], [62, 44], [50, 80], [42, 132, 1], [74, 140], [126, 140], [158, 132, 1], [150, 80], [138, 44]]), hair, { lw: 2.2 }), L('M60 60Q50 90 52 126M68 56Q58 88 62 130', '#6C6F9C', 2), S(box(86, 124, 28, 32), C.skinShade, { lw: 2 }), coatG(c, 78, shape, 150), S([[74, 152], [82, 132], [118, 132], [126, 152], [100, 164]], C.paper, { lw: 2, hatch: { a: 90, gap: 5, w: 0.5 } }), O(100, 154, 7, g1, { stroke: C.ink, 'stroke-width': 1.8 }), face(sm([[100, 46], [74, 54], [68, 82], [74, 112], [100, 140, 1], [126, 112], [132, 82], [126, 54]]), '#D9A77E', 100), F(poly(sm([[66, 88, 1], [64, 56], [84, 42], [116, 42], [136, 56], [134, 88, 1], [130, 64, 1], [70, 64, 1]])), hair, { stroke: C.ink, 'stroke-width': 2 }), L('M76 60V48M88 60V45M100 60V44', '#6C6F9C', 1.6), eyes(84, 116, 86, 7.4, m, hair), [84, 116].map((x) => G(null, O(x, 86, 14, g1, { opacity: 0.22 }), O(x, 86, 14, 'none', { stroke: C.ink, 'stroke-width': 5.4 }), O(x, 86, 14, 'none', { stroke: C.gold, 'stroke-width': 2.6 }), L(`M${x - 8} 80q3 -5 8 -5`, '#fff', 2.2))), L('M98 85h4', C.gold, 3), L('M100 94L95 110L103 111', C.ink, 2), mouth(100, 123, m, 9), F('M97 119l3 -1.6l3 1.6l-3 1.4z', '#8E2F3C'),
      hat && G({ class: 'ata-hat', transform: m === 'guilty' ? 'rotate(-9 100 40)' : null }, L('M112 40L166 4', C.ink, 6), L('M112 40L166 4', C.moonShade, 3), S(sm([[134, 34], [128, 22], [140, 8], [156, 2], [164, 10], [154, 24], [144, 34]]), '#6E9E43', { lw: 2.2, hatch: { a: 50, gap: 4, w: 0.7 } }), F('M138 20a2 2 0 1 0 .1 0zM148 12a2 2 0 1 0 .1 0zM146 24a2 2 0 1 0 .1 0z', '#C9E09A'), S(sm([[58, 44, 1], [66, 22], [100, 14], [134, 24], [140, 44, 1], [100, 38]]), dk(c, 0.35), { lw: 2.2, hatch: { a: 30, gap: 4, w: 0.7, fade: 0.3 } }), L('M64 38Q70 26 88 21', lt(c, 0.5), 2.4))); },
  ][seat](), m === 'guilty' && soot(), m === 'smug' && halo());
}
// options: seat 0..3, mood, color, shape (false hides the brooch), size
export const merchant = (o = {}) => svg('merchant', 200, 224, o, bust(seatOf(o), o.mood, colorOf(o), o.shape));
// Head in an oval, for plates and vote buttons
export function portrait(o = {}) {
  const i = uid('oval'), c = colorOf(o); return svg('portrait', 120, 120, o, h('defs', null, h('clipPath', { id: i }, O(60, 60, 50))), O(62, 63, 56, C.ink, { opacity: 0.4 }), O(60, 60, 56, C.gold, { stroke: C.ink, 'stroke-width': 2 }), O(60, 60, 50, mix(c, C.moon, 0.62), { stroke: C.ink, 'stroke-width': 2 }), G({ 'clip-path': `url(#${i})` }, F(hatchD(box(8, 8, 104, 104), { a: 0, gap: 4.4, w: 0.55 }), dk(c, 0.4), { opacity: 0.5 }), G('translate(-6 2) scale(.66)', bust(seatOf(o), o.mood, c, false))), L(poly(ell(60, 60, 53, 53, 14, 3.2, 4.9), false), C.goldLight, 2.6));
}
// Standing figure with a prop from the trade, 220x420. options as merchant()
export function merchantFull(o = {}) {
  const s = seatOf(o), c = colorOf(o), wide = [92, 74, 82, 78][s], trouser = '#2E3350', props = [
    () => G('translate(4 262)', S(sm([[6, 8, 1], [48, 8, 1], [42, 34], [27, 40], [12, 34]]), C.paper, { lw: 2.2, hatch: { a: 60, gap: 5, w: 0.5, fade: 0.4 } }), L('M46 14q14 0 8 10q-4 6 -10 4', C.ink, 3), E(27, 42, 26, 5, C.paper, { stroke: C.ink, 'stroke-width': 2 }), L('M22 2q-5 -8 0 -14M33 2q5 -8 0 -14', C.moon, 2.4, { opacity: 0.8 })),
    () => G('translate(30 292)', [22, 15, 8].map((r) => [O(0, 0, r, 'none', { stroke: C.ink, 'stroke-width': 9 }), O(0, 0, r, 'none', { stroke: '#D9B77C', 'stroke-width': 6 }), O(0, 0, r, 'none', { stroke: '#8A6434', 'stroke-width': 3.6, 'stroke-dasharray': '1.6 5' })])),
    () => G('translate(26 292)', S(sm([[-24, 4, 1], [24, 4, 1], [16, 16], [-16, 16]]), C.gold, { lw: 2 }), S(box(-7, -34, 14, 38), C.paper, { lw: 2, hatch: { a: 90, gap: 4, w: 0.5, fade: 0.4 } }), glow(0, -48, 30, C.lantern, 0.8), F('M0 -64Q13 -46 0 -36Q-13 -46 0 -64Z', C.fireLight, { stroke: C.fire, 'stroke-width': 1.8 })),
    () => G('translate(2 246)', S(sm([[8, 10, 1], [44, 10, 1], [50, 22], [50, 58], [40, 64], [12, 64], [2, 58], [2, 22]]), '#A9C7A0', { lw: 2.4 }), [13, 25, 37].map((x, i) => S(sm([[x, 22 + i % 2 * 5], [x + 6, 38], [x + 1, 56], [x - 6, 40]]), '#5E8C3A', { lw: 1.5 })), S(box(8, 0, 36, 11), C.gold, { lw: 2 }), L('M8 26V50', '#fff', 3, { opacity: 0.8 })),
  ][s];
  standing = true; const body = bust(s, o.mood, c, o.shape); standing = false;
  return svg('merchant-full', 220, 430, { ...o, cls: `mood-${o.mood || 'calm'} ${o.cls || ''}` }, E(112, 416, 84, 10, C.ink, { opacity: 0.5 }), G('translate(8 0)',
    s === 0 || s === 3 ? [S(sm([[100 - wide * 0.7, 250, 1], [100 - wide * 0.9, 330], [100 - wide * 1.02, 402, 1], [100, 412], [100 + wide * 1.02, 402, 1], [100 + wide * 0.9, 330], [100 + wide * 0.7, 250, 1]]), dk(c, 0.42), { lw: 2.4 }), H([[110, 260], [100 + wide * 0.7, 260], [100 + wide, 402], [104, 408]], { a: 82, gap: 6, w: 0.9 }), L(`M${n(100 - wide * 0.7)} 300Q${n(100 - wide * 0.8)} 350 ${n(100 - wide * 0.86)} 396M78 300Q72 350 68 402`, lt(c, 0.25), 1.8, { opacity: 0.8 })]
      : [S([[62, 300], [98, 300], [94, 400], [66, 400]], trouser, { lw: 2.2 }), S([[102, 300], [138, 300], [134, 400], [106, 400]], trouser, { lw: 2.2, hatch: { a: 90, gap: 4, w: 0.7 } }), L('M68 310V394', '#6C76A8', 2), S(sm([[94, 396, 1], [94, 414, 1], [44, 414], [48, 402], [66, 396, 1]]), C.ink, { ink: C.moonShade }), S(sm([[106, 396, 1], [106, 414, 1], [156, 414], [152, 402], [134, 396, 1]]), C.ink, { ink: C.moonShade })],
    body, L(`M100 ${s === 1 || s === 2 ? 226 : 176}V327`, C.ink, 1.8), [244, 268, 292].map((y) => O(91, y, 4.4, C.gold, { stroke: C.ink, 'stroke-width': 1.4 })), L(`M${n(100 - wide * 0.62)} 292h${n(wide * 0.3)}M${n(100 + wide * 0.34)} 292h${n(wide * 0.3)}`, C.ink, 2.6),
    [[-1, 0], [1, 0]].map(([d]) => { const x = 100 + d * wide; return G(null, S(sm([[x - d * 6, 178], [x + d * 6, 200], [x + d * 8, 246], [x - d * 14, 282], [x - d * 28, 268], [x - d * 14, 236], [x - d * 18, 196]]), d < 0 ? c : dk(c, 0.28), { lw: 2.2, hatch: d > 0 ? { a: 60, gap: 4, w: 0.7 } : null }), O(x - d * 23, 280, 10, C.skin, { stroke: C.ink, 'stroke-width': 2 })); }), props()));
}
function nobodyG() { return G({ class: 'ata-nobody' }, S(sm([[72, 150, 1], [38, 164], [22, 186], [18, 224, 1], [182, 224, 1], [178, 186], [162, 164], [128, 150, 1], [100, 162]]), '#6C6A78', { lw: 2.2 }), H([[110, 164], [162, 164], [178, 186], [182, 224], [104, 224]], { a: 60, gap: 4, w: 0.7 }), S([[76, 146], [124, 146], [134, 164], [100, 182], [66, 164]], C.ink), L('M76 150L98 178M124 150L102 178', C.moonShade, 4), h('path', { d: poly(sm([[100, 62], [70, 74], [66, 108], [80, 138], [100, 144], [120, 138], [134, 108], [130, 74]])), fill: 'none', stroke: C.inkSoft, 'stroke-width': 2.2, 'stroke-dasharray': '6 6' }), T(100, 122, '?', 44, C.inkSoft, { 'font-weight': 900 }), S([[68, 60], [72, 10], [128, 10], [132, 60]], '#3B3F58', { lw: 2.2 }), H([[104, 10], [128, 10], [132, 60], [106, 60]], { a: 70, gap: 3.4, w: 0.7 }), L('M76 52L79 16', C.moonShade, 3), S(sm([[42, 60], [100, 55], [158, 60], [154, 69], [100, 65], [46, 69]]), '#3B3F58', { lw: 2.2 })); }
export const nobody = (o = {}) => svg('nobody', 200, 224, o, nobodyG());
// The inspector: a moustache, a cape and one very large eye behind a glass
export function inspector(o = {}) {
  const coat = '#5E5747'; return svg('inspector', 240, 240, o, G('translate(4 14)', S(sm([[72, 146, 1], [30, 162], [8, 190], [2, 228, 1], [198, 228, 1], [192, 190], [170, 162], [128, 146, 1]]), coat, { lw: 2.2 }), H([[110, 160], [170, 162], [192, 190], [198, 228], [104, 228]], { a: 60, gap: 4, w: 0.8 }), L('M40 170L52 226M76 160L80 226M124 160L120 226', '#8C8268', 1.4, { 'stroke-dasharray': '6 4' }), S([[78, 144], [122, 144], [112, 176], [100, 184], [88, 176]], C.paper), F('M92 158l8 6l8 -6v14l-8 -5l-8 5z', C.red, { stroke: C.ink, 'stroke-width': 1.4 }), face(sm([[100, 48], [72, 56], [62, 86], [66, 120], [82, 142], [100, 148], [118, 142], [134, 120], [138, 86], [128, 56]])), eyes(82, 118, 86, 8, 'shifty', '#7A4A2A'), S(sm([[100, 88], [88, 104], [94, 114], [108, 114], [112, 104]]), '#D88F6C', { lw: 1.8 }),
    S(sm([[100, 114, 1], [80, 108], [58, 118], [40, 108, 1], [48, 130], [74, 138], [100, 126, 1], [126, 138], [152, 130], [160, 108, 1], [142, 118], [120, 108]]), '#A5613A', { lw: 2.2, hatch: { a: 20, gap: 4, w: 0.7, fade: 0.2 } }), S(sm([[62, 58, 1], [66, 26], [100, 8], [134, 26], [138, 58, 1], [100, 50]]), '#7A705A', { lw: 2.2 }), L('M80 16L72 54M100 8V50M120 16L128 54M66 34Q100 22 134 34', C.ink, 1.3), S(sm([[42, 68], [62, 54], [100, 50], [138, 54], [158, 68], [128, 64], [100, 62], [72, 64]]), '#7A705A', { lw: 2.2, hatch: { a: 0, gap: 4, w: 0.6 } }), F('M92 10q8 -10 16 0l-8 6z', '#7A705A', { stroke: C.ink, 'stroke-width': 1.6 }), L('M156 122L200 196', C.ink, 15), L('M156 122L200 196', C.woodLight, 9), O(130, 86, 42, C.ink), O(130, 86, 39, C.gold), O(130, 86, 34, '#DCE6E8', { stroke: C.ink, 'stroke-width': 2 }), E(128, 87, 24, 23, '#FFFCF0', { stroke: C.ink, 'stroke-width': 2.2 }), O(131, 89, 12, '#4B7F8C', { stroke: C.ink, 'stroke-width': 2 }), O(132, 89, 6, C.ink), O(127, 83, 3, '#fff'), F('M103 80Q128 48 154 80Q128 66 103 80Z', C.skin, { stroke: C.ink, 'stroke-width': 2 }), L('M102 72Q106 58 120 54', '#fff', 4, { opacity: 0.9 })));
}

// ---------------------------------------------------------------- the ledger's furniture
// A merchant's line in the ledger, 448x84. options: seat, color, shape, name, coins, mood, turn (still needed), sealed, accused, leader. Text nodes carry data-role name and coins.
export function plate(o = {}) {
  const c = colorOf(o), v = o.coins, debt = v < 0;
  return svg('plate', 448, 84, { ...o, cls: `${o.accused ? 'is-accused ' : ''}${o.cls || ''}` }, F('M6 80H446', 'none'), S([[40, 8], [440, 6], [432, 40], [442, 76], [40, 78]], o.accused ? '#E8B9A6' : '#FBF5E1', { lw: 1.8 }), S([[40, 8], [54, 8], [54, 78], [40, 78]], c, { lw: 1.6 }), H(box(300, 44, 134, 32), { a: -45, gap: 5, w: 0.5, o: 0.25, c: C.paperEdge }), portrait({ ...o, cls: '', title: null, x: 0, y: 0, w: 84 }),
    h('text', { x: 98, y: 40, 'font-size': 29, 'font-family': TITLE_FONT, 'font-weight': 700, fill: C.ink, 'data-role': 'name', textLength: String(o.name || '').length > 8 ? 178 : null, lengthAdjust: 'spacingAndGlyphs' }, o.name || ''), badge(108, 60, 20, c, o.shape || TRADES[seatOf(o)].shape), h('text', { x: 124, y: 67, 'font-size': 19, 'font-family': BODY_FONT, 'font-style': 'italic', fill: C.inkSoft }, o.note || TRADES[seatOf(o)].name),
    o.leader && G('translate(320 -7) rotate(-4) scale(.8)', F('M2 40L-2 10L14 24L25 4L36 24L52 10L48 40Z', C.gold, { stroke: C.ink, 'stroke-width': 2.6, 'stroke-linejoin': 'round' })), v != null && [coinG(340, 42, 19), h('text', { x: 426, y: 56, 'font-size': 40, 'text-anchor': 'end', 'font-family': TITLE_FONT, 'font-weight': 900, fill: debt ? C.red : C.ink, 'data-role': 'coins', textLength: String(v).length > 2 ? 54 : null, lengthAdjust: 'spacingAndGlyphs' }, debt ? `\u2212${-v}` : v)],
    o.sealed != null && G('translate(274 22) scale(.56)', windowG(o.sealed, c)));
}
function windowG(lit, c) { return G({ class: `ata-window${lit ? ' is-lit' : ''}` }, lit && glow(36, 44, 62, C.lantern, 0.75), S(sm([[6, 86, 1], [6, 30], [20, 8], [36, 3], [52, 8], [66, 30], [66, 86, 1]]), C.stoneDark, { lw: 2.6 }), S(sm([[13, 82, 1], [13, 32], [24, 14], [36, 10], [48, 14], [59, 32], [59, 82, 1]]), lit ? C.lantern : '#141B38', { lw: 2 }), lit ? G(null, F(poly(sm([[13, 82, 1], [13, 32], [26, 13], [24, 44], [15, 66]])) + poly(sm([[59, 82, 1], [59, 32], [46, 13], [48, 44], [57, 66]])), c, { stroke: C.ink, 'stroke-width': 1.6 }), F('M24 82q0 -16 7 -18q-5 -4 -4 -11h-3v-3h4v-9h16v9h4v3h-3q1 7 -4 11q7 2 7 18z', C.ink)) : L('M18 36L30 20M18 48L36 26', C.slateLight, 2), L('M36 10V82M13 48H59', C.ink, 3), S([[2, 84], [70, 84], [66, 94], [6, 94]], C.stone, { lw: 2 })); }
// options: lit, color. Four of these show who has sealed an order.
export const sealWindow = (o = {}) => svg('seal-window', 72, 98, o, windowG(o.lit, colorOf(o)));
export const waveBadge = (o = {}) => svg('wave', 170, 130, o, F(poly(star(88, 69, 78, 54, 15, 3, 0.76)), C.ink, { opacity: 0.5 }), S(star(85, 65, 78, 54, 15, 3, 0.76), C.fire, { lw: 2.6 }), S(star(85, 65, 62, 48, 15, 4, 0.76), C.fireLight, { lw: 1.4, ink: C.fireDeep }), T(85, 53, 'WAVE', 21, C.ink, { 'letter-spacing': 2 }), T(85, 90, o.n || 1, 42, C.ink, { 'font-weight': 900 }));
export const plusOne = (o = {}) => svg('plus', 60, 44, o, T(30, 34, o.text || '+1', 34, C.goldLight, { 'font-weight': 900, stroke: C.ink, 'stroke-width': 7, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }));
// The morning boat that brings kegs after a quiet night. options: kegs 0..3
export function boat(o = {}) {
  return svg('boat', 360, 250, o, E(180, 226, 168, 12, C.ink, { opacity: 0.5 }), G({ class: 'ata-smoke' }, L('M118 48q-22 -10 -8 -26q14 -14 -6 -30', C.moon, 5, { opacity: 0.5 })), S(box(102, 48, 32, 62), C.red, { lw: 2.6, hatch: { a: 90, gap: 5, w: 0.8, fade: 0.2 } }), S(box(98, 44, 40, 14), C.ink, { lw: 2 }), S(box(66, 98, 104, 66), C.paper, { lw: 2.6 }), H(box(126, 98, 44, 66), { a: 60, gap: 5, w: 0.7 }), S(box(56, 88, 126, 14), C.wood, { lw: 2.4 }), [82, 118].map((x) => S(box(x, 112, 26, 24), C.lantern, { lw: 2.2 })), F('M88 136v-7q0 -4 7 -4t7 4v7zM86 124h18l-4 -7h-10z', C.ink), G(null, kegStack(Math.min(3, o.kegs == null ? 3 : o.kegs), 246, 166, 42)),
    S(sm([[14, 142, 1], [40, 164], [180, 168], [318, 162], [352, 128, 1], [330, 200], [300, 224], [60, 224], [30, 200]]), C.slateDark, { lw: 3 }), H(sm([[180, 170], [318, 164], [350, 132], [330, 200], [300, 222], [140, 222]]), { a: 0, gap: 7, w: 1 }), L('M16 144Q60 168 180 171Q300 170 350 131', C.moon, 3), F('M22 184Q180 202 340 178L336 190Q180 214 28 196Z', C.red, { stroke: C.ink, 'stroke-width': 1.6 }), T(262, 196, 'PUNCTUAL', 0.1), T(84, 189, 'PROBABLY FINE', 0.1), [60, 100, 140].map((x) => O(x, 180, 7, C.lantern, { stroke: C.ink, 'stroke-width': 2.4 })), G('translate(316 128) scale(1.4)', F('M-10 0q0 -8 7 -8q1 -4 5 -3l5 3l-5 1q0 7 -7 7z', C.moon, { stroke: C.ink, 'stroke-width': 1.2 }), L('M-5 0v5M-1 0v5', C.gold, 1.4)), L('M4 226q20 -10 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0', C.moon, 2.6, { opacity: 0.8 }));
}

// ---------------------------------------------------------------- phone pieces
// One square of the phone map, 60x60. options: label, kegs, policy (value) + isNew, stash, rubble, burn (in the match preview), selected, muted
export function mapCell(o = {}) {
  const k = o.kegs || 0, base = o.rubble ? '#23242F' : o.policy ? C.gold : o.stash ? C.green : '#4A567F', text = o.policy && !o.rubble ? C.ink : o.rubble ? '#8F91A6' : C.moon, p = box(3, 3, 54, 54);
  const jag = [[3, 57], [3, 28], [11, 18], [18, 30], [27, 20], [34, 33], [43, 22], [49, 31], [57, 17], [57, 57]];
  return svg('cell', 60, 60, { ...o, cls: `${o.burn ? 'is-burning ' : ''}${o.selected ? 'is-selected ' : ''}${o.cls || ''}` }, R(4, 5, 55, 55, C.ink, { opacity: 0.4 }),
    o.rubble ? [S(p, '#151828', { lw: 1.6 }), S(jag, base, { lw: 1.4, hatch: { a: 60, gap: 4, w: 0.6 } }), L(poly(jag.slice(1, -1), false), C.ashLight, 1.4)] : [S(p, base, { lw: 1.8 }), F(poly([[3, 3], [57, 3], [50, 11], [10, 11]]), lt(base, 0.35)), H([[34, 11], [57, 11], [57, 57], [22, 57]], { a: 118, gap: 4, w: 0.45, o: 0.45 }), L('M4 26H56M4 41H56', dk(base, 0.45), 0.9, { opacity: 0.7 }), L('M4 56V4H56', lt(base, 0.7), 1.5)],
    o.burn && G({ class: 'ata-burn' }, R(3, 3, 54, 54, 'none', { stroke: C.fireDeep, 'stroke-width': 7 }), R(3, 3, 54, 54, 'none', { stroke: C.fireLight, 'stroke-width': 3 }), F('M8 1q-3 -7 1 -10q0 4 3 5q0 -6 5 -9q-1 6 3 9q1 4 -3 6zM40 1q-3 -6 1 -9q1 3 3 4q1 -5 5 -7q-1 5 2 8q1 3 -2 5z', C.fire, { stroke: C.fireDeep, 'stroke-width': 1 })),
    T(5, o.policy && !o.rubble ? 24 : 25, o.label || '', o.policy && !o.rubble ? 17 : 19, text, { 'text-anchor': 'start', 'font-weight': 900, stroke: o.policy && !o.rubble ? C.goldLight : C.ink, 'stroke-width': 3, 'paint-order': 'stroke' }),
    !o.rubble && kegStack(k, 38, 56, 14.5), o.policy && !o.rubble && sealG(47.5, 13, 11.5, C.red, { value: o.policy }), o.policy && o.isNew && !o.rubble && G('rotate(-8 14 47)', S([[2, 41], [26, 41], [26, 53], [2, 53]], C.paper, { lw: 1.2 }), T(14, 50.6, 'NEW', 9.6, C.red, { 'font-weight': 900 })), o.stash && !o.rubble && G('translate(35 2) scale(.11)', S(sm([[16, 82, 1], [20, 44], [100, 28], [180, 44], [184, 82, 1]]), C.wood, { lw: 12 }), S(box(20, 82, 160, 80), C.woodLight, { lw: 12 }), S(box(80, 72, 40, 46), C.goldLight, { lw: 10 })),
    o.selected && [R(0, 0, 60, 60, 'none', { stroke: C.ink, 'stroke-width': 6, rx: 2 }), R(0, 0, 60, 60, 'none', { stroke: '#FFFDF2', 'stroke-width': 3.4, rx: 2 })]);
}
// Full-height paper for the phone, 390x844; use preserveAspectRatio "xMidYMax slice". options: night (indigo version for waiting)
export function phoneBack(o = {}) {
  const r = rng(12), night = !!o.night; let fox = ''; for (let i = 0; i < 150; i++) { const s = 0.5 + r() * 1.7; fox += `M${n(r() * 390)} ${n(r() * 844)}l${n(s)} ${n(s * 0.6)}l${n(-s * 0.4)} ${n(s)}z`; }
  const el = night ? svg('phone-back', 390, 844, o, skyG('night', 0, 390, 0, 700, 5), moonG(300, 120, 84), cloud(-40, 190, 230, 3), cloud(220, 226, 220, 6), townG(-10, 400, 708, { seed: 3, height: 60 }), waterG('night', 0, 390, 704, 844, { cx: 300, spread: 70 }))
    : svg('phone-back', 390, 844, o, R(0, 0, 390, 844, C.paper), F(hatchD([[250, 844], [390, 560], [390, 844]], { a: -52, gap: 6, w: 0.6 }), C.paperEdge, { opacity: 0.35 }), F(fox, C.paperEdge, { opacity: 0.45 }), G({ opacity: 0.2 }, townG(-10, 400, 820, { seed: 3, height: 56, color: C.inkSoft, windows: false }), F(hatchD(box(0, 822, 390, 22), { a: 0, gap: 4, w: 0.8 }), C.ink)));
  el.setAttribute('overflow', 'hidden'); el.setAttribute('preserveAspectRatio', 'xMidYMax slice'); return el;
}
// The leather folder, 300x380. options: seat, color, shape, open, name
export function folder(o = {}) {
  const c = mix(colorOf(o), C.ink, 0.28), p = sm([[10, 18, 1], [24, 10], [276, 10], [290, 20, 1], [290, 360, 1], [276, 370], [24, 370], [10, 360, 1]], 4);
  return svg('folder', 300, 384, o, F(poly(p), C.ink, { opacity: 0.45, transform: 'translate(6 9)' }), o.open && [S([[24, 20], [270, 4], [282, 340], [34, 356]], C.paperShade), S([[20, 26], [276, 16], [280, 350], [26, 356]], C.paper)], !o.open && G(null, S(p, c, { lw: 2.6 }), H([[150, 12], [288, 12], [288, 368], [60, 368]], { a: 55, gap: 5, w: 0.7, o: 0.5 }), L('M22 24H278V356H22Z', lt(c, 0.45), 2, { 'stroke-dasharray': '8 5' }), L('M12 360V20H280', lt(c, 0.6), 2.4), S(box(56, 48, 188, 66), C.paper, { lw: 2 }), L('M62 54H238V108H62Z', C.inkSoft, 1), T(150, 76, 'PRIVATE', 21, C.ink, { 'font-weight': 900, 'letter-spacing': 3 }), T(150, 98, o.name ? `${o.name}'s papers` : 'and very boring', 16, C.inkSoft, { 'font-family': BODY_FONT, 'font-style': 'italic' }), O(150, 220, 64, dk(c, 0.3), { stroke: C.gold, 'stroke-width': 4 }), O(150, 220, 55, 'none', { stroke: C.gold, 'stroke-width': 1.6 }), G('translate(96 166) scale(1.8)', emblemG(seatOf(o), C.goldLight)), S(box(0, 312, 300, 24), C.leather, { lw: 2.4 }), S(box(130, 304, 40, 40), C.gold, { lw: 2.2 }), badge(150, 324, 22, colorOf(o), o.shape || TRADES[seatOf(o)].shape)));
}
// An insurance policy, 220x290. options: label, value, kegs, variant, state 'live'|'new'|'burnt'|'held'|'filed'|'paid'|'torn'
export function policyCard(o = {}) {
  const st = o.state || 'live', word = { new: 'NEW', burnt: 'BURNT', held: 'HELD', filed: 'FILED', paid: 'PAID', torn: 'TORN UP' }[st], burnt = !['live', 'new'].includes(st);
  return svg('policy', 220, 290, o, sheet(4, 4, 206, 274, { seed: 14 }), T(107, 40, 'INSURED', 24, C.ink, { 'font-weight': 900, 'letter-spacing': 3 }), T(107, 59, 'against terrible accidents', 12.6, C.inkSoft, { 'font-family': BODY_FONT, 'font-style': 'italic' }), R(26, 68, 162, 122, '#2B3662', { stroke: C.ink, 'stroke-width': 2 }), F(hatchD(box(27, 69, 160, 120), { a: 0, gap: 5, w: 0.7 }), C.waterLine, { opacity: 0.7 }), O(48, 92, 15, C.moon), (burnt ? rubble : warehouse)({ state: burnt ? 'hot' : '', kegs: o.kegs, label: o.label, variant: o.variant || 3, x: 38, y: 64, w: 138 }),
    T(30, 250, o.label || '', 42, C.ink, { 'text-anchor': 'start', 'font-weight': 900 }), sealG(156, 234, 34, C.red, { value: o.value == null ? 8 : o.value }), word && G('rotate(-14 107 130)', R(44, 108, 126, 42, C.paper, { opacity: 0.93, stroke: C.red, 'stroke-width': 4, rx: 4 }), T(107, 138, word, word.length > 5 ? 22 : 27, C.red, { 'font-weight': 900 })));
}
// The paper slip on the claims screen, 330x84. Same outline for real and blank slips. options: file (true) or hold (false), blank, seed
export const claimSlip = (o = {}) => svg('slip', 330, 84, o, sheet(3, 3, 318, 72, { seed: (o.seed || 1) + 20, rule: false }), L('M16 3V75', C.red, 1.2, { opacity: 0.6 }), L('M24 62H224', C.inkSoft, 0.9, { opacity: 0.5 }), G({ transform: `rotate(-7 272 39)`, class: 'ata-slip-mark' }, R(234, 20, 76, 38, 'none', { rx: 4, stroke: o.file === false ? '#33508A' : C.red, 'stroke-width': 3.6 }), T(272, 47, o.file === false ? 'HOLD' : 'FILE', 23, o.file === false ? '#33508A' : C.red, { 'font-weight': 900 })));
const ICONS = {
  deliver: () => [kegG(32, 60, 34), L('M8 10V38M0 30L8 40L16 30', C.ink, 9), L('M8 10V38M0 30L8 40L16 30', C.goldLight, 4.6)], strike: () => G('translate(30 42) rotate(14) scale(.62)', matchG('lit')), guard: () => lampG(30, 60, 0.74), wait: () => lampG(30, 60, 0.74, true, 0.25),
  papers: () => [S([[8, 14], [26, 14], [30, 20], [52, 20], [52, 54], [8, 54]], C.leather, { lw: 2.4 }), S([[14, 10], [46, 8], [48, 46], [16, 48]], C.paper), L('M20 18L42 17M20 26L43 25M21 34L38 33', C.inkSoft, 2), S([[8, 26], [54, 26], [50, 56], [8, 56]], C.woodLight, { lw: 2.4, hatch: { a: 60, gap: 4, w: 0.6 } })],
  give: () => [coinG(24, 22, 17), L('M28 44H52M44 36L53 44L44 53', C.ink, 9), L('M28 44H52M44 36L53 44L44 53', C.goldLight, 4.6)], coin: () => coinG(30, 29, 25), ready: () => G('translate(-2 6) scale(.24)', gavel({})), vote: () => [S(box(18, 4, 26, 28), C.paper), L('M24 12l5 6l9 -11', C.red, 3), S(box(8, 26, 46, 30), C.wood, { lw: 2.4, hatch: { a: 60, gap: 5, w: 0.7 } }), R(16, 23, 30, 5, C.ink)],
  undo: () => [L('M18 18H36Q52 18 52 34Q52 50 36 50H20M26 6L13 18L26 30', C.ink, 10), L('M18 18H36Q52 18 52 34Q52 50 36 50H20M26 6L13 18L26 30', C.moon, 5)], stash: () => G('translate(1 6) scale(.29)', chest({})), policy: () => sealG(30, 29, 25, C.red), gold: () => G('translate(1 6) scale(.29)', chest({ state: 'gold' })), ash: () => G('translate(1 6) scale(.29)', chest({ state: 'ash' })),
  home: () => [S([[12, 28], [48, 28], [48, 56], [12, 56]], C.brick, { lw: 2.4, hatch: { a: 0, gap: 5, w: 0.6 } }), S([[4, 30], [30, 6], [56, 30]], C.slate, { lw: 2.4 }), S(box(24, 38, 13, 12), C.lantern)], file: () => G('rotate(-9 30 30)', R(4, 16, 52, 28, C.paper, { rx: 4, stroke: C.red, 'stroke-width': 4 }), T(30, 37, 'FILE', 17, C.red, { 'font-weight': 900 })), hold: () => [S([[14, 6], [46, 6], [33, 30], [46, 54], [14, 54], [27, 30]], '#DCE6E8', { lw: 2.6 }), F('M20 14H40L30 30ZM30 38L40 53H20Z', C.gold), S(box(9, 2, 42, 7), C.wood), S(box(9, 52, 42, 7), C.wood)],
  eye: () => [S(sm([[3, 30, 1], [16, 16], [30, 12], [44, 16], [57, 30, 1], [44, 44], [30, 48], [16, 44]]), '#FFFCF0', { lw: 3 }), O(30, 30, 12, C.slate, { stroke: C.ink, 'stroke-width': 2.4 }), O(30, 30, 6, C.ink), O(26, 26, 2.6, '#fff')], fire: () => [F('M30 2Q52 24 46 42Q42 58 29 58Q13 57 13 40Q14 30 21 24Q22 32 27 32Q24 16 30 2Z', C.fire, { stroke: C.fireDeep, 'stroke-width': 2.4 }), F('M31 26Q42 38 37 47Q32 55 25 48Q20 40 31 26Z', C.fireCore)],
};
export const ICON_KINDS = Object.keys(ICONS);
export const icon = (o = {}) => svg(`icon icon-${o.kind || 'deliver'}`, 60, 64, o, (ICONS[o.kind] || ICONS.deliver)());
// Small pleasant scenes for phones with nothing to do, 320x210. kind 'eyes'|'sealed'|'posted'|'voted'|'finale'|'home'
export function vignette(o = {}) {
  const k = o.kind || 'eyes', i = uid('vig'), s = seatOf(o), c = colorOf(o), back = (mx) => [skyG('night', 0, 320, 0, 150, 6), moonG(mx, 62, 44), townG(0, 320, 152, { seed: 5, height: 40 }), waterG('night', 0, 320, 150, 210, { cx: mx, spread: 40, gap: 5 })], pair = (x, y, a) => G({ class: 'ata-peep', style: `--i:${a}` }, E(x, y, 8, 9, '#FFFCF0', { stroke: C.ink, 'stroke-width': 1.6 }), E(x + 19, y, 8, 9, '#FFFCF0', { stroke: C.ink, 'stroke-width': 1.6 }), O(x + a * 4, y + 1, 3.6, C.ink), O(x + 19 + a * 4, y + 1, 3.6, C.ink));
  const hut = (x, y, a) => G(`translate(${x} ${y})`, S(box(8, 24, 72, 80), dk(C.brick, 0.45), { lw: 2.4, hatch: { a: 0, gap: 6, w: 0.8 } }), S([[-2, 28], [16, -8], [72, -8], [90, 28]], dk(C.slate, 0.35), { lw: 2.4, hatch: { a: 0, gap: 6, w: 0.9 } }), L('M-1 27L16 -7H71', C.moon, 1.8), S(box(18, 36, 52, 28), C.lantern, { lw: 2.6 }), pair(34, 50, a));
  const art = { eyes: () => [back(66), G('translate(84 34) scale(1.24)', warehouse({ variant: 13, kegs: 3, blank: true, cls: '' })), hut(4, 108, 1), hut(236, 116, -1)],
    sealed: () => [back(250), G('translate(20 10) scale(.98)', bust(s, 'smug', c, o.shape)), L('M206 128q14 -10 0 -22', C.moon, 0.1), T(232, 128, '\u266A', 34, C.moon), T(262, 104, '\u266B', 28, C.moon)],
    posted: () => [back(254), S(sm([[70, 214, 1], [70, 64], [92, 38], [136, 30], [180, 38], [202, 64], [202, 214, 1]]), C.red, { lw: 3 }), H([[150, 40], [180, 38], [202, 64], [202, 214], [140, 214]], { a: 60, gap: 5, w: 0.8 }), S(sm([[58, 64, 1], [90, 34], [136, 26], [182, 34], [214, 64, 1]]), dk(C.red, 0.2), { lw: 3 }), F('M92 100H180V116H92Z', C.ink), G('translate(98 62) rotate(-5) scale(.3)', envelope({ state: 'sealed' })), T(136, 154, 'POST', 25, C.paper, { 'font-weight': 900 }), T(136, 173, 'and pray', 15, C.paper, { 'font-style': 'italic' }), L('M82 196V70Q88 54 104 46', lt(C.red, 0.6), 3)],
    voted: () => [R(0, 0, 320, 210, C.woodDark), F(hatchD(box(0, 0, 320, 210), { a: 90, gap: 9, w: 0.8 }), C.ink, { opacity: 0.6 }), [0, 1, 2, 3].map((q) => G(`translate(${(q % 2 ? 92 : 4) + q * 76} ${58 + (q % 2) * 12}) scale(${q % 2 ? -0.44 : 0.44} .44)`, bust(q, 'shifty', (o.colors || TRADES.map((t) => t.color))[q], false))), G('translate(0 150)', S(box(-4, 0, 330, 64), C.wood, { lw: 3, hatch: { a: 0, gap: 7, w: 0.7 } }), L('M0 3H320', C.woodLight, 4))],
    finale: () => [skyG('blaze', 0, 320, 0, 160, 6), moonG(160, 86, 70), E(136, 74, 10, 12, C.ink), E(184, 74, 10, 12, C.ink), O(139, 70, 3, '#fff'), O(187, 70, 3, '#fff'), E(160, 114, 15, 18, C.ink), F('M148 122q12 -9 24 0q-4 10 -12 10t-12 -10z', C.fireDeep), townG(0, 320, 172, { seed: 7, height: 40 }), waterG('blaze', 0, 320, 170, 210, { cx: 160, spread: 60, gap: 5 })],
    home: () => [back(258), S(box(-10, 60, 206, 160), C.brick, { lw: 3, hatch: { a: 0, gap: 9, w: 1 } }), S([[-10, 62], [-10, 34], [176, 34], [214, 62]], C.slate, { lw: 3, hatch: { a: 0, gap: 7, w: 1 } }), L('M-8 34H175', C.moon, 2.4), G('translate(48 72) scale(1.3)', windowG(true, c)), [[216, 130, 28], [240, 98, 38], [274, 60, 50]].map(([x, y, q]) => T(x, y, 'z', q, C.moon, { stroke: C.ink, 'stroke-width': 7, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }))] }[k] || (() => back(160));
  return svg('vignette', 320, 210, o, h('defs', null, h('clipPath', { id: i }, R(4, 4, 312, 202, C.ink))), G({ 'clip-path': `url(#${i})` }, art()), R(4, 4, 312, 202, 'none', { stroke: C.ink, 'stroke-width': 4 }), R(8, 8, 304, 194, 'none', { stroke: C.moon, 'stroke-width': 1.2, opacity: 0.8 }));
}

// ---------------------------------------------------------------- how it works: four picture cards, 680x440. options: n 1..4, caption
const wrap = (s, m) => String(s).split(' ').reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length > m) a.push(w); else a[a.length - 1] = (l + ' ' + w).trim(); return a; }, ['']);
export function tutorialCard(o = {}) {
  const i = uid('tut'), k = o.n || 1, art = [
    () => [warehouse({ x: 20, y: 134, w: 156, kegs: 2, label: 'B2', variant: 1 }), warehouse({ x: 466, y: 134, w: 156, kegs: 3, label: 'D2', variant: 4 }), explosion({ x: 188, y: 56, w: 262, seed: 1 }), [[196, 78, 112, 102], [444, 78, 536, 98]].map(([a, b, x, y]) => [L(`M${a} ${b + 40}Q${(a + x) / 2} ${b - 50} ${x} ${y + 14}`, C.moon, 4, { 'stroke-dasharray': '3 10' }), G(`rotate(${a < x ? 24 : -24} ${(a + x) / 2} 74)`, kegG((a + x) / 2, 92, 42, { fuse: true }))]), plusOne({ x: 60, y: 84, w: 66 }), plusOne({ x: 520, y: 84, w: 66 })],
    () => [warehouse({ x: 330, y: 74, w: 262, state: 'hot', label: 'C4', variant: 9 }), G('rotate(-9 150 160)', policyCard({ x: 54, y: 26, w: 206, label: 'C4', value: 8, kegs: 3, variant: 9 })), [[300, 92, 24], [348, 58, 28], [408, 44, 24]].map(([x, y, r]) => coinG(x, y, r)), L('M270 120Q292 60 380 34', C.goldLight, 3, { 'stroke-dasharray': '3 10' })],
    () => [G('translate(24 24)', claimSlip({ w: 280, file: true, seed: 1 }), T(74, 42, 'C4', 32, C.ink, { 'font-weight': 900 }), coinG(140, 32, 19, 8)), inspector({ x: 78, y: 98, w: 196 }), L('M322 26V276', C.moon, 2.4, { 'stroke-dasharray': '8 8' }), G('translate(344 24)', claimSlip({ w: 280, file: false, seed: 2 }), T(74, 42, 'C4', 32, C.ink, { 'font-weight': 900 }), coinG(140, 32, 19, 6)), G('translate(366 104) scale(2.7)', ICONS.hold()), T(566, 214, '\u22122', 84, C.fireLight, { 'font-weight': 900, stroke: C.ink, 'stroke-width': 10, 'paint-order': 'stroke' })],
    () => [merchant({ x: 224, y: 34, w: 208, seat: 1, mood: 'guilty' }), dock({ x: 190, y: 196, w: 272 }), G('rotate(-10 100 150)', ballot({ x: 24, y: 58, w: 124, seat: 1, name: 'HIM', by: 'She' })), G('rotate(9 550 150)', ballot({ x: 498, y: 58, w: 124, seat: 0, name: 'HER', by: 'He' })), gavel({ x: 466, y: 208, w: 140 })],
  ][k - 1]();
  return svg('tutorial', 680, 440, o, sheet(6, 6, 658, 418, { seed: 30 + k, inset: 8 }), h('defs', null, h('clipPath', { id: i }, R(28, 28, 614, 300, C.ink))), G({ 'clip-path': `url(#${i})` }, skyG(k === 4 ? 'hush' : 'night', 20, 650, 20, 190, 6 + k), moonG(k === 3 ? 324 : 560, 76, 50, { halo: false }), townG(20, 650, 192, { seed: 4 + k }), waterG('night', 20, 650, 190, 330, { cx: 560, spread: 60 }), G('translate(12 28)', art)), R(28, 28, 614, 300, 'none', { stroke: C.ink, 'stroke-width': 3 }), O(52, 52, 26, C.red, { stroke: C.ink, 'stroke-width': 2.6 }), T(52, 63, k, 32, C.paper, { 'font-weight': 900 }), o.caption && wrap(o.caption, 36).map((s, q, a) => T(335, (a.length > 1 ? 364 : 382) + q * 36, s, 29, C.ink)));
}

// ---------------------------------------------------------------- full scenes, 1440x848, painted 170 wider and 70 taller all round
export const DESK = { envelopes: [0, 1, 2, 3].map((i) => ({ x: 150 + i * 292, y: 372 + (i % 2) * 26, w: 264, tilt: [-5, 3, -2, 5][i] })), prompt: { x: 330, y: 120, w: 780, h: 150 } };
// The claims desk seen from above. A lamp upper left stands in for the moon.
export function deskScene(o = {}) {
  const r = rng(31); let grain = ''; for (let i = 0; i < 260; i++) { const y = -70 + r() * 990, x = -170 + r() * 1500, l = 120 + r() * 420; grain += cutLine(x, y, x + l, y + (r() - 0.5) * 6, 0.7 + r() * 1.1, (r() - 0.5) * 7); }
  const lampId = uid('desk');
  return svg('desk', 1440, 848, o, h('radialGradient', { id: lampId, cx: 0.3, cy: 0.2, r: 0.95 }, h('stop', { offset: 0, 'stop-color': '#9A6A48' }), h('stop', { offset: 0.5, 'stop-color': '#5E3F31' }), h('stop', { offset: 1, 'stop-color': '#1E1724' })), R(-170, -70, 1780, 990, `url(#${lampId})`), F(grain, C.ink, { opacity: 0.55 }), [150, 420, 690].map((y) => L(`M-170 ${y}H1610`, C.ink, 3)), F(hatchD([[900, 918], [1610, 100], [1610, 918]], { a: 50, gap: 8, w: 1.1 }), C.ink, { opacity: 0.55 }),
    G(null, S([[96, 316], [1350, 306], [1364, 700], [84, 706]], '#27503F', { lw: 3 }), H([[700, 312], [1350, 306], [1364, 700], [500, 704]], { a: 45, gap: 7, w: 0.7, o: 0.45 }), L('M112 332L1334 322L1346 684L100 690Z', C.gold, 2.4, { opacity: 0.8 }), [[96, 316, 0], [1350, 306, 90], [1364, 700, 180], [84, 706, 270]].map(([x, y, a]) => G(`translate(${x} ${y}) rotate(${a})`, S([[-5, -5], [78, -5], [-5, 78]], C.leather, { lw: 2.4 })))),
    G('translate(1196 60)', E(66, 132, 74, 20, C.ink, { opacity: 0.45 }), S(sm([[6, 130, 1], [10, 72], [44, 56], [84, 56], [118, 72], [122, 130, 1], [64, 142]]), '#2C3A6A', { lw: 3, hatch: { a: 90, gap: 7, w: 1, fade: 0.2 } }), E(64, 58, 28, 9, C.ink, { stroke: C.moonShade, 'stroke-width': 3 }), S(sm([[60, 56, 1], [72, -8], [130, -66], [176, -84, 1], [150, -30], [96, 8], [70, 56, 1]]), C.moon, { lw: 2.6, hatch: { a: 128, gap: 5, w: 0.7 } }), L('M64 56Q96 -20 172 -82', C.ink, 2), T(64, 116, 'INK', 24, C.moon)),
    G('translate(70 70)', E(110, 116, 96, 84, C.ink, { opacity: 0.4 }), glow(100, 100, 230, C.lantern, 0.4), E(100, 104, 92, 82, C.paper, { stroke: C.ink, 'stroke-width': 3 }), E(100, 104, 62, 54, C.paperShade, { stroke: C.ink, 'stroke-width': 2 }), E(100, 98, 46, 40, C.paper, { stroke: C.ink, 'stroke-width': 3 }), E(100, 98, 38, 32, '#7A3E22', { stroke: C.ink, 'stroke-width': 2 }), L('M78 86Q92 72 110 74', '#D99A63', 4), L('M144 84Q178 76 172 108Q164 124 142 114', C.ink, 13), L('M144 84Q178 76 172 108Q164 124 142 114', C.paper, 7)), L(poly(ell(1140, 246, 46, 40, 30, 0.4, 5.9), false), '#2A1A16', 6, { opacity: 0.55 }),
    G('translate(610 754) rotate(-84)', match({ w: 44, state: 'spent' })), h('text', { x: 744, y: 748, 'font-size': 26, 'font-family': HAND_FONT, fill: C.moonShade }, 'not mine'), G('translate(1140 692) rotate(3)', S(box(0, 0, 200, 76), C.paper, { hatch: { a: 0, gap: 11, w: 0.5, o: 0.4 } }), T(100, 34, 'FORM 12B', 22, C.ink, { 'font-weight': 900 }), T(100, 58, 'in triplicate', 18, C.inkSoft, { 'font-family': BODY_FONT, 'font-style': 'italic' })));
}
export const COURT = { boxes: [0, 1, 2, 3].map((i) => ({ x: 418 + i * 172, y: 546, w: 152 })), dock: { x: 60, y: 520, w: 330 }, accused: { x: 104, y: 262, w: 246 }, ballots: [0, 1, 2, 3].map((i) => ({ x: 420 + i * 178, y: 214, w: 160 })), verdict: { x: 420, y: 90, w: 690, h: 110 }, stamp: { x: 470, y: 520, w: 560 }, gavel: { x: 1140, y: 560, w: 250 } };
// The courtroom by night: panelling, a tall window with the moon, a bench along the front.
export function courtScene(o = {}) {
  const i = uid('court'), w = uid('pane'), pan = []; for (let x = -160; x < 1610; x += 148) pan.push(G(null, S(box(x, 236, 132, 330), '#4A3129', { lw: 2.4 }), S(box(x + 16, 254, 100, 290), '#583A2E', { lw: 1.6 }), H([[x + 66, 254], [x + 116, 254], [x + 116, 544], [x + 40, 544]], { a: 70, gap: 6, w: 0.8, o: 0.55 }), L(`M${x + 18} 542V256H${x + 114}`, '#8A5F49', 1.8)));
  const pane = sm([[74, 470, 1], [74, 110], [110, 30], [196, -8], [282, 30], [318, 110], [318, 470, 1]]);
  return svg('court', 1440, 848, o, h('defs', null, h('clipPath', { id: w }, F(poly(pane)))), h('linearGradient', { id: i, x1: 0, y1: 0, x2: 1, y2: 1 }, h('stop', { offset: 0, 'stop-color': '#3A4470' }), h('stop', { offset: 0.5, 'stop-color': '#232844' }), h('stop', { offset: 1, 'stop-color': '#12142A' })), R(-170, -70, 1780, 990, `url(#${i})`), F(hatchD(box(-170, -70, 1780, 306), { a: 90, gap: 12, w: 1 }), C.ink, { opacity: 0.4 }), pan, S(box(-170, 222, 1780, 20), C.wood, { lw: 2.6 }), L('M-170 225H1610', C.woodLight, 2.4),
    S(sm([[52, 486, 1], [52, 106], [94, 14], [196, -34], [298, 14], [340, 106], [340, 486, 1]]), C.stoneDark, { lw: 3, hatch: { a: 0, gap: 18, w: 1 } }), G({ 'clip-path': `url(#${w})` }, skyG('night', 60, 330, -20, 420, 5), moonG(214, 150, 84), cloud(60, 262, 190, 3), townG(60, 330, 430, { height: 70, seed: 6 }), waterG('night', 60, 330, 428, 480, { cx: 214, spread: 30 })), L(poly(pane), C.ink, 5), L('M196 -8V470M74 170H318M74 320H318', C.ink, 9), L('M193 -4V470M74 167H318M74 317H318', C.stone, 2), S(box(40, 482, 312, 20), C.stone, { lw: 2.6 }),
    F(poly([[76, 502], [318, 502], [900, 918], [420, 918]]), C.moon, { opacity: 0.09 }), G('translate(1212 24)', S(sm([[14, 176, 1], [14, 40], [40, 8], [92, 0], [144, 8], [170, 40], [170, 176, 1]]), C.wood, { lw: 3, hatch: { a: 90, gap: 7, w: 0.8, o: 0.5 } }), O(92, 78, 54, C.gold, { stroke: C.ink, 'stroke-width': 3 }), O(92, 78, 46, C.paper, { stroke: C.ink, 'stroke-width': 2 }), Array.from({ length: 12 }, (_, q) => { const a = q * 0.5236; return L(`M${n(92 + Math.cos(a) * 38)} ${n(78 + Math.sin(a) * 38)}L${n(92 + Math.cos(a) * 43)} ${n(78 + Math.sin(a) * 43)}`, C.ink, 3); }), L('M92 78L92 46M92 78L112 90', C.ink, 5), T(92, 164, 'LATE', 22, C.goldLight)),
    F(poly([[-170, 566], [1610, 566], [1610, 918], [-170, 918]]), '#2A2238'), F(hatchD(box(-170, 566, 1780, 352), { a: 0, gap: 10, w: 1.4 }), C.ink, { opacity: 0.6 }), G(null, S([[350, 716], [1130, 716], [1170, 772], [320, 772]], C.woodLight, { lw: 3, hatch: { a: 0, gap: 8, w: 0.8, o: 0.5 } }), S(box(320, 772, 850, 150), C.wood, { lw: 3, hatch: { a: 90, gap: 12, w: 1, o: 0.55 } }), L('M352 718H1128', '#E2B98A', 2.6)), S([[1120, 716], [1400, 716], [1436, 772], [1110, 772]], C.woodLight, { lw: 3, hatch: { a: 0, gap: 8, w: 0.8, o: 0.5 } }), S(box(1110, 772, 330, 150), C.woodDark, { lw: 3, hatch: { a: 90, gap: 12, w: 1, o: 0.55 } }));
}
export const QUAY = { spots: [0, 1, 2, 3].map((i) => ({ x: 214 + i * 270, y: 268 + (i ? 0 : 0), w: 216 })), names: { y: 716 }, title: { x: 470, y: 40, w: 760, h: 110 } };
// The last quay: what is left of the harbour smoulders behind the four merchants. options: mood (default 'dawn')
export function quayScene(o = {}) {
  const mood = o.mood || 'dawn', r = rng(5); let slabs = ''; for (let y = 0; y < 5; y++) for (let x = -1; x < 12; x++) slabs += `M${n(-170 + (x + (y % 2) / 2) * 150 + r() * 10)} ${n(640 + y * y * 13)}L${n(-190 + (x + (y % 2) / 2) * 158)} ${n(640 + (y + 1) * (y + 1) * 13)}`;
  const ruin = (x, y, s, v, hot) => G(`translate(${x} ${y}) scale(${s})`, rubble({ variant: v, state: hot ? 'hot' : '' }));
  return svg('quay', 1440, 848, o, skyG(mood, -170, 1610, -70, 420, 5), moonG(190, 190, 150), cloud(-120, 330, 330, 2, '#52608F'), cloud(420, 150, 330, 4, '#52608F'), cloud(900, 90, 380, 8, '#52608F'), cloud(1180, 250, 330, 9, '#52608F'), townG(-170, 1610, 424, { seed: 12, height: 74, color: '#2C3866' }), waterG(mood, -170, 1610, 420, 660, { cx: 230, spread: 170 }), ruin(20, 408, 1.5, 3, 1), ruin(270, 430, 1.2, 9), warehouse({ x: 470, y: 410, w: 160, variant: 7, kegs: 1, blank: true }), ruin(690, 420, 1.35, 5, 1), ruin(920, 432, 1.2, 14), warehouse({ x: 1090, y: 402, w: 176, variant: 2, kegs: 0, blank: true }), ruin(1290, 418, 1.4, 22, 1),
    F(poly([[-170, 628], [1610, 628], [1610, 918], [-170, 918]]), '#59627F', { stroke: C.ink, 'stroke-width': 3 }), L('M-170 631H1610', C.moon, 2.6), L([1, 4, 9, 16].map((q) => `M-170 ${640 + q * 13}H1610`).join(''), C.ink, 2.2, { opacity: 0.75 }), L(slabs, C.ink, 2, { opacity: 0.75 }), F(hatchD([[500, 918], [1610, 632], [1610, 918]], { a: 0, gap: 7, w: 1 }), C.ink, { opacity: 0.55 }), [30, 1400].map((x) => G(null, E(x + 6, 742, 46, 10, C.ink, { opacity: 0.5 }), S(sm([[x - 26, 738, 1], [x - 20, 680], [x - 34, 662], [x, 650], [x + 34, 662], [x + 20, 680], [x + 26, 738, 1]]), '#2A3048', { lw: 3, hatch: { a: 90, gap: 5, w: 1, fade: 0.2 } }), L(`M${x - 14} 730V684`, C.moon, 3))));
}
export const logo = (o = {}) => svg('logo', 620, 190, o, [['A TERRIBLE', 76, 64], ['ACCIDENT', 170, 92]].map(([s, y, z]) => [T(312, y + 5, s, z, C.fireDeep, { 'font-weight': 900, textLength: 560, lengthAdjust: 'spacingAndGlyphs', stroke: C.ink, 'stroke-width': 14, 'stroke-linejoin': 'round', 'paint-order': 'stroke' }), T(310, y, s, z, o.color || C.moon, { 'font-weight': 900, textLength: 560, lengthAdjust: 'spacingAndGlyphs' })]));
// The sleeping boatman on his own, so that the table can let him bob
export const rowboat = (o = {}) => svg('rowboat', 150, 90, o, rowboatG(68, 66, 1));
