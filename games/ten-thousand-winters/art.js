// Ten Thousand Winters: every drawing in the game. ART.md lists each export and its options.
// Key light comes from the upper left (the wall torch); the village fire adds an orange rim from below.
import { h } from '/public/client.js';

// ---------- tools ----------
export const PAL = {
  black: '#14100E', shadow: '#2A1D17', umber: '#4A2E20', rust: '#8C4526', ember: '#D9481C', flame: '#F28C28', yellow: '#FFD166', white: '#FFF1C9',
  stone: '#B89B78', stoneLight: '#D8C19C', stoneDark: '#8A6D50', stoneDeep: '#5E4532', groove: '#4A3626', grooveLight: '#EBD9B8',
  gold: '#FFC83D', cloth: '#7A2E2B', clothLight: '#A4443A', clothDark: '#4C1917', ochre: '#C8702B', bone: '#F0DFC0', ink: '#24160E',
  night: '#1B3350', ice: '#BFD9E0', iceDeep: '#5F8CA0', water: '#54788A', waterDark: '#2C4A5C', sand: '#D9A85B', moss: '#6E7A45',
};
export const FONT = {
  display: 'Herculanum,Copperplate,"Copperplate Gothic Bold",Optima,"Palatino Linotype",serif',
  text: '"Avenir Next",Avenir,"Segoe UI",Roboto,system-ui,sans-serif',
};
let count = 0;
const uid = (p) => `ttw-${p}-${++count}`;
const f1 = (n) => Math.round(n * 10) / 10;
export function rng(seed = 1) { let a = (seed * 2654435761) >>> 0 || 7; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join(''); };
const P = (d, fill = 'none', o) => h('path', { d, fill, ...o });
const L = (d, stroke, w = 2, o) => h('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o });
const C = (cx, cy, r, fill, o) => h('circle', { cx, cy, r, fill, ...o });
const E = (cx, cy, rx, ry, fill, o) => h('ellipse', { cx, cy, rx, ry, fill, ...o });
const G = (o, ...k) => h('g', o || {}, ...k);
const at = (x, y, s, r, ...k) => G({ transform: `translate(${f1(x)} ${f1(y)})${r ? ` rotate(${r})` : ''}${s !== 1 ? ` scale(${s})` : ''}` }, ...k);
const svg = (cls, vb, size, o, ...k) => {
  const [, , w, ht] = vb.split(' ').map(Number);
  return h('svg', { class: `ttw ${cls}`, viewBox: vb, 'aria-hidden': 'true', ...(size ? { width: size, height: f1(size * ht / w) } : { width: '100%', height: '100%' }), ...o }, ...k);
};
const grad = (id, stops, o = {}) => h('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1, ...o }, stops.map(([a, c, p]) => h('stop', { offset: a, 'stop-color': c, 'stop-opacity': p })));
const rad = (id, stops, o = {}) => h('radialGradient', { id, ...o }, stops.map(([a, c, p]) => h('stop', { offset: a, 'stop-color': c, 'stop-opacity': p })));
const T = (x, y, s, size, fill, o = {}) => h('text', { x, y, fill, 'font-size': size, 'font-family': o.font || FONT.text, 'font-weight': o.weight || 600, 'text-anchor': o.anchor || 'middle', 'letter-spacing': o.spacing, transform: o.transform, opacity: o.opacity }, s);
const wrap = (s, n) => { const out = ['']; for (const w of s.split(' ')) { const l = out[out.length - 1]; if (l && (l + ' ' + w).length > n) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w; } return out; };
const who = (p) => (typeof p === 'number' ? { seat: p } : p || {});
const COLORS = ['#E0A030', '#D9573F', '#3FA7A0', '#9A7BD1'], SHAPE = ['circle', 'square', 'triangle', 'diamond'];
const pcol = (p) => p.color || COLORS[(p.seat || 0) % 4];
const MARK = { circle: 'M0 -10A10 10 0 1 1 -.01 -10Z', square: 'M-9 -9H9V9H-9Z', triangle: 'M0 -10.5L11.5 9.5H-11.5Z', diamond: 'M0 -12L12 0L0 12L-12 0Z' };
const mark = (p, x, y, s, o = {}) => h('path', { d: MARK[p.shape || SHAPE[(p.seat || 0) % 4]], fill: o.fill || pcol(p), transform: `translate(${x} ${y}) scale(${s})`, stroke: o.stroke || PAL.ink, 'stroke-width': o.sw ?? 1.6, 'stroke-linejoin': 'round' });

// Smooth closed or open path through points, by quadratic midpoints
const smooth = (p, close = true) => {
  const n = p.length, m = (a, b) => [f1((a[0] + b[0]) / 2), f1((a[1] + b[1]) / 2)];
  if (!close) { let d = `M${f1(p[0][0])} ${f1(p[0][1])}`; for (let i = 1; i < n - 1; i++) d += `Q${f1(p[i][0])} ${f1(p[i][1])} ${m(p[i], p[i + 1]).join(' ')}`; return d + `L${f1(p[n - 1][0])} ${f1(p[n - 1][1])}`; }
  let d = `M${m(p[n - 1], p[0]).join(' ')}`; for (let i = 0; i < n; i++) d += `Q${f1(p[i][0])} ${f1(p[i][1])} ${m(p[i], p[(i + 1) % n]).join(' ')}`; return d + 'Z';
};
const move = (p, x, y) => p.map(([a, b]) => [a + x, b + y]);
// Points round a rectangle with four different corner radii and a hand-cut wobble
function boulder(x, y, w, ht, radii, seed, jitter, step) {
  const r = rng(seed), out = [], [a, b, c, d] = radii;
  const push = (px, py, nx, ny) => { const j = (r() - 0.5) * 2 * jitter; out.push([px + nx * j, py + ny * j]); };
  const line = (x1, y1, x2, y2, nx, ny) => { const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(len / step)); for (let i = 0; i < n; i++) push(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, nx, ny); };
  const arc = (cx, cy, rad0, from) => { const n = Math.max(2, Math.round(rad0 * 1.57 / step)); for (let i = 0; i < n; i++) { const t = (from + 90 * i / n) * Math.PI / 180; push(cx + Math.cos(t) * rad0, cy + Math.sin(t) * rad0, Math.cos(t), Math.sin(t)); } };
  line(x + a, y, x + w - b, y, 0, -1); arc(x + w - b, y + b, b, -90); line(x + w, y + b, x + w, y + ht - c, 1, 0); arc(x + w - c, y + ht - c, c, 0);
  line(x + w - c, y + ht, x + d, y + ht, 0, 1); arc(x + d, y + ht - d, d, 90); line(x, y + ht - d, x, y + a, -1, 0); arc(x + a, y + a, a, 180);
  return out;
}
// A block of stone from a list of points: thickness, face, bevel, speckle. Everything carved in the game is made of this.
const TONES = {
  sand: ['#D8C19C', '#B89B78', '#987A59', '#F0DFBE', '#6B4F39', '#4C3527'],
  warm: ['#E6B878', '#C08A52', '#94613A', '#FFDFA4', '#69402A', '#45281B'],
  dark: ['#5A4435', '#46342A', '#33251E', '#80634C', '#221712', '#17100D'],
  cold: ['#8E8A86', '#73706E', '#585555', '#B0ABA6', '#3A3837', '#282626'],
  gold: ['#FFE49A', '#F4B93C', '#C98322', '#FFF6D0', '#83480F', '#57300C'],
};
function block(pts, box, { tone = 'sand', thick = 8, bevel = 4, seed = 1, speck = 60, size = 3, cracks = 0 } = {}) {
  const t = TONES[tone] || TONES.sand, id = uid('f'), cl = uid('c'), r = rng(seed + 99), [x, y, w, ht] = box, d = smooth(pts);
  const dots = (n) => { let s = ''; for (let i = 0; i < n; i++) s += `M${f1(x + r() * w)} ${f1(y + r() * ht)}h.1`; return s; };
  const crack = () => { let a = x + r() * w, b = r() < 0.5 ? y : y + ht * 0.95, s = `M${f1(a)} ${f1(b)}`; const up = b > y ? -1 : 1; for (let i = 0; i < 5; i++) { a += (r() - 0.5) * w * 0.09; b += up * ht * (0.03 + r() * 0.05); s += `L${f1(a)} ${f1(b)}`; } return s; };
  return [
    h('defs', {}, grad(id, [[0, t[0]], [0.5, t[1]], [1, t[2]]], { x2: 0.45 }), h('clipPath', { id: cl }, P(d))),
    P(smooth(move(pts, thick * 0.25, thick)) , t[5]), P(smooth(move(pts, thick * 0.1, thick * 0.55)), t[4]), P(d, `url(#${id})`),
    G({ 'clip-path': `url(#${cl})` },
      P(smooth([[x + w * 0.05, y + ht * 0.3], [x + w * 0.3, y + ht * 0.12], [x + w * 0.62, y + ht * 0.2], [x + w * 0.5, y + ht * 0.42], [x + w * 0.2, y + ht * 0.55]]), t[3], { opacity: 0.1 }),
      P(smooth([[x + w * 0.5, y + ht * 0.75], [x + w * 0.8, y + ht * 0.55], [x + w * 1.02, y + ht * 0.7], [x + w, y + ht * 1.05], [x + w * 0.6, y + ht]]), t[4], { opacity: 0.09 }),
      speck ? [L(dots(speck), t[4], size, { opacity: 0.32 }), L(dots(speck * 0.7), t[3], size * 0.8, { opacity: 0.45 }), L(dots(speck * 0.25), t[4], size * 1.9, { opacity: 0.18 })] : null,
      Array.from({ length: cracks }, () => L(crack(), t[4], size * 0.55, { opacity: 0.35 })),
      P(d + smooth(move(pts, bevel, bevel * 1.2)), t[3], { 'fill-rule': 'evenodd', opacity: 0.85 }),
      P(d + smooth(move(pts, -bevel, -bevel * 1.2)), t[4], { 'fill-rule': 'evenodd', opacity: 0.6 })),
  ];
}

// ---------- lettering: a rustic alphabet cut with a chisel ----------
const O = (w) => [[w / 2, 0], [w * 0.86, 1.4], [w, 5], [w * 0.86, 8.6], [w / 2, 10], [w * 0.14, 8.6], [0, 5], [w * 0.14, 1.4], [w / 2, 0]];
const GLYPH = {
  A: [7.6, [[0, 10], [3.9, 0], [7.6, 10]], [[1.6, 6.9], [6.2, 6.5]]], B: [5.8, [[0, 0], [0, 10]], [[0, 0.2], [4, 0.6], [4.9, 2.5], [3.8, 4.3], [0, 4.9]], [[0, 4.9], [4.6, 5.6], [5.8, 7.6], [4.6, 9.6], [0, 9.9]]],
  C: [6.4, [[6.4, 1.6], [4.4, 0], [1.8, 0.8], [0, 3.6], [0.1, 6.8], [1.9, 9.4], [4.4, 10], [6.4, 8.4]]], D: [6.6, [[0, 0], [0, 10]], [[0, 0.2], [4.2, 0.9], [6.5, 3.6], [6.4, 6.6], [4.2, 9.2], [0, 9.9]]],
  E: [5, [[0, 0], [0, 10]], [[0, 0.5], [4.8, 0.1]], [[0, 5.1], [4.2, 4.7]], [[0, 9.6], [5, 9.9]]], F: [4.8, [[0, 0], [0, 10]], [[0, 0.5], [4.8, 0.1]], [[0, 5.1], [4.2, 4.7]]],
  G: [6.8, [[6.4, 1.6], [4.4, 0], [1.8, 0.8], [0, 3.6], [0.1, 6.8], [1.9, 9.4], [4.4, 10], [6.6, 8.6]], [[4, 5.8], [6.7, 5.6], [6.6, 10]]], H: [6.4, [[0, 0], [0, 10]], [[6.4, 0], [6.4, 10]], [[0, 5.3], [6.4, 4.7]]],
  I: [0, [[0, 0], [0, 10]]], J: [4, [[4, 0], [4, 7.6], [2.6, 9.8], [0, 9.2]]], K: [6, [[0, 0], [0, 10]], [[5.6, 0], [0.3, 5.6]], [[2, 4], [6, 10]]], L: [4.8, [[0, 0], [0, 10]], [[0, 9.6], [4.8, 9.9]]],
  M: [8.4, [[0, 10], [1, 0]], [[1, 0.2], [4.2, 7.4]], [[4.2, 7.4], [7.4, 0.2]], [[7.4, 0], [8.4, 10]]], N: [6.6, [[0, 10], [0, 0]], [[0, 0.3], [6.6, 9.7]], [[6.6, 10], [6.6, 0]]], O: [7.4, O(7.4)],
  P: [5.6, [[0, 0], [0, 10]], [[0, 0.2], [4.4, 0.8], [5.6, 3], [4.4, 5.2], [0, 5.8]]], Q: [7.4, O(7.4), [[4.6, 7], [7.8, 11]]], R: [6, [[0, 0], [0, 10]], [[0, 0.2], [4.2, 0.7], [5.4, 2.7], [4.2, 4.7], [0, 5.3]], [[2.4, 5.1], [6, 10]]],
  S: [5.4, [[5.1, 1.5], [3.4, 0], [1.2, 0.5], [0.3, 2.4], [1.4, 4.3], [4.2, 5.7], [5.4, 7.6], [4.2, 9.6], [2, 10], [0, 8.6]]], T: [6.6, [[0, 0.5], [6.6, 0.1]], [[3.3, 0.3], [3.3, 10]]], U: [6.6, [[0, 0], [0, 6.4], [1.2, 9.2], [3.3, 10], [5.4, 9.2], [6.6, 6.4], [6.6, 0]]],
  V: [7, [[0, 0], [3.5, 10]], [[3.5, 10], [7, 0]]], W: [9.8, [[0, 0], [2.5, 10]], [[2.5, 10], [4.9, 2.2]], [[4.9, 2.2], [7.3, 10]], [[7.3, 10], [9.8, 0]]], X: [6.6, [[0, 0], [6.6, 10]], [[6.4, 0], [0.2, 10]]], Y: [6.6, [[0, 0], [3.3, 5]], [[6.6, 0], [3.3, 5], [3.3, 10]]], Z: [6, [[0.2, 0.4], [5.8, 0.2]], [[5.8, 0.2], [0, 9.8]], [[0, 9.8], [6, 9.7]]],
  0: [5.8, O(5.8)], 1: [2, [[0, 1.9], [2, 0], [2, 10]]], 2: [5.4, [[0.2, 2], [1.8, 0.1], [4.2, 0.5], [5, 2.6], [3.8, 5.2], [0, 9.7]], [[0, 9.7], [5.4, 9.7]]], 3: [5.2, [[0.3, 1], [3, 0], [4.8, 1.8], [3.8, 4], [1.6, 4.7]], [[1.6, 4.7], [4.6, 5.6], [5.2, 7.8], [3.4, 9.9], [0, 9]]], 4: [5.8, [[4, 10], [4, 0]], [[4, 0], [0, 6.7]], [[0, 6.7], [5.8, 6.5]]],
  5: [5.2, [[4.8, 0.3], [0.9, 0.4]], [[0.9, 0.4], [0.5, 4.6]], [[0.5, 4.6], [3.6, 4.4], [5.2, 6.8], [3.8, 9.6], [0, 9.6]]], 6: [5.6, [[4.8, 0], [1.6, 2.6], [0, 6.4], [1.2, 9.4], [3.4, 10], [5.4, 8.4], [5, 5.8], [2.8, 4.8], [0.4, 6.4]]], 7: [5.2, [[0, 0.4], [5.2, 0.2]], [[5.2, 0.2], [1.6, 10]]],
  8: [5.4, [[2.7, 0], [4.8, 1.2], [4.6, 3.4], [0.9, 6], [0.2, 8.4], [2.7, 10], [5.2, 8.4], [4.5, 6], [0.8, 3.4], [0.6, 1.2], [2.7, 0]]], 9: [5.4, [[5, 3.8], [2.6, 5.2], [0.4, 4], [0.1, 1.8], [2.2, 0], [4.4, 0.6], [5.4, 3.4], [4, 7.4], [0.8, 10]]],
  '+': [4.4, [[2.2, 3], [2.2, 7.6]], [[0, 5.3], [4.4, 5.3]]], '-': [3.6, [[0, 5.4], [3.6, 5.2]]], '=': [4.4, [[0, 4], [4.4, 3.8]], [[0, 6.8], [4.4, 6.6]]], '.': [0.6, [[0, 9.3], [0.5, 9.9]]], ',': [0.8, [[0.7, 9], [0, 11.2]]], "'": [0.6, [[0.6, 0], [0, 2.4]]], '!': [0.4, [[0.2, 0], [0.2, 6.6]], [[0, 9.3], [0.4, 9.9]]],
  '?': [4.6, [[0, 1.6], [2, 0], [4.4, 1], [4.4, 3.2], [2.2, 5], [2.1, 6.8]], [[1.9, 9.3], [2.3, 9.9]]], ':': [0.5, [[0, 3.4], [0.5, 4]], [[0, 9], [0.5, 9.6]]], '/': [4, [[4, 0], [0, 10]]],
};
const INK = { groove: ['#2A1A11', '#5C3E28', '#F3E3C2'], bone: ['#C9A777', '#FFF0CF', '#1A0E08'], flame: ['#F07A1E', '#FFDB73', '#2B0D04'], gold: ['#E39A1C', '#FFE79A', '#3A1C04'], ash: ['#77716D', '#C2BBB4', '#151212'], blood: ['#6B1E18', '#C04A34', '#EBD9B8'] };
const chaikin = (p) => { if (p.length < 4) return p; const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]]; if (i) o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]); if (i < p.length - 2) o.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(p[p.length - 1]); return o; };
// Each cut is a V: the wall facing the light is bright, the other dark
function cuts(line, ox, oy, s, wd, out) {
  const closed = line.length > 4 && line[0][0] === line[line.length - 1][0] && line[0][1] === line[line.length - 1][1];
  let p = chaikin(line).map(([x, y]) => [ox + x * s, oy + y * s]);
  const tiny = line.length === 2 && Math.hypot(line[1][0] - line[0][0], line[1][1] - line[0][1]) < 3;
  if (p.length === 2 && !tiny) { const [a, b] = p, l = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; p = [a, l(0.2), l(0.5), l(0.8), b]; }
  const n = p.length, nor = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], q = Math.hypot(x, y) || 1; return [-y / q, x / q]; }, left = [], right = [];
  p.forEach((q, i) => {
    let a = i ? nor(p[i - 1], q) : closed ? nor(p[n - 2], q) : null, b = i < n - 1 ? nor(q, p[i + 1]) : closed ? nor(q, p[1]) : null; a = a || b; b = b || a;
    let x = a[0] + b[0], y = a[1] + b[1]; const k = Math.hypot(x, y) || 1, cos = Math.max(0.55, k / 2); x /= k; y /= k;
    const w = wd * (closed || tiny ? 1.05 : i === 0 || i === n - 1 ? 1.32 : 0.94) / 2 / cos; left.push([q[0] + x * w, q[1] + y * w]); right.push([q[0] - x * w, q[1] - y * w]);
  });
  const quad = (a, b, c, d) => `M${[a, b, c, d].map((v) => v.map(f1).join(' ')).join('L')}Z`;
  for (let i = 0; i < n - 1; i++) { const m = nor(p[i], p[i + 1]), lit = m[0] * 0.6 + m[1] * 0.8 > 0; out[lit ? 1 : 0].push(quad(left[i], left[i + 1], p[i + 1], p[i])); out[lit ? 0 : 1].push(quad(right[i], right[i + 1], p[i + 1], p[i])); }
  out[2].push(`M${left.concat(closed ? [] : right.slice().reverse()).map((v) => v.map(f1).join(' ')).join('L')}Z` + (closed ? `M${right.slice().reverse().map((v) => v.map(f1).join(' ')).join('L')}Z` : ''));
}
function letters(text, { size = 40, max = 0, weight = 1, spacing = 1, tone = 'groove', x = 0, y = 0, anchor = 'start', rim = true } = {}) {
  const s = size / 10, wd = size * 0.17 * weight, out = [[], [], []], r = rng(text.length + 3), str = String(text).toUpperCase(); let cx = 0; const plan = [];
  for (const ch of str) { const g = GLYPH[ch]; if (!g) { cx += 4 * s; continue; } plan.push([g, cx]); cx += (g[0] + 2.75 * spacing) * s; }
  const width = Math.max(0, cx - 2.75 * spacing * s); if (max && width > max) return letters(text, { size: size * max / width, weight, spacing, tone, x, y: y + size * (1 - max / width) / 2, anchor, rim });
  const ox = x - (anchor === 'middle' ? width / 2 : anchor === 'end' ? width : 0);
  for (const [g, gx] of plan) { const dy = (r() - 0.5) * size * 0.035; for (const l of g.slice(1)) cuts(l, ox + gx, y + dy, s, wd, out); }
  const c = INK[tone] || INK.groove, full = out[2].join(''), carved = tone === 'groove' || tone === 'blood';
  return { width, el: G({ class: 'ttw-letters' },
    rim && (carved ? P(full, c[2], { transform: `translate(${f1(wd * 0.14)} ${f1(wd * 0.18)})`, stroke: c[2], 'stroke-width': f1(wd * 0.1), opacity: 0.8 }) : P(full, c[2], { stroke: c[2], 'stroke-width': f1(wd * 0.62), 'stroke-linejoin': 'round' })),
    P(full, c[0]), P(out[0].join(''), c[0]), P(out[1].join(''), c[1], { stroke: c[1], 'stroke-width': 0.3 })) };
}
export function carvedText(text, { size = 48, tone = 'bone', weight = 1, spacing = 1, cls = '' } = {}) {
  const pad = size * 0.2, t = letters(text, { size, tone, weight, spacing, x: pad, y: pad });
  const w = f1(t.width + pad * 2), ht = f1(size * 1.12 + pad * 2);
  const el = h('svg', { class: `ttw ttw-text ${cls}`, viewBox: `0 0 ${w} ${ht}`, width: w, height: ht, role: 'img', 'aria-label': String(text) }, t.el); el.style.maxWidth = '100%'; return el;
}
export function titleArt({ size = 620, tone = 'flame' } = {}) {
  const a = letters('Ten Thousand', { size: 84, tone, weight: 1.12, x: 400, y: 18, anchor: 'middle', max: 770 }), b = letters('Winters', { size: 108, tone, weight: 1.12, x: 400, y: 122, anchor: 'middle' }), g = b.width / 2;
  return svg('ttw-title', '0 0 800 254', size, {}, a.el, b.el, tally(400 - g - 74, 152, 3, PAL.ochre), tally(400 + g + 26, 152, 3, PAL.ochre));
}
const tally = (x, y, n, c) => G({ opacity: 0.9 }, Array.from({ length: n }, (_, i) => L(`M${x + i * 20} ${y + (i % 2) * 4}l${i % 2 ? 2 : -2} 58`, c, 7)), L(`M${x - 10} ${y + 46}L${x + n * 20 - 4} ${y + 12}`, c, 7));

// ---------- stone signs, buttons, tablets ----------
// The plain stone surface for signs, lintels and phone buttons. Give it the real pixel size of the thing it sits behind.
export function plaque({ w = 300, h: ht = 90, tone = 'sand', seed = 1, chipped = true, stretch = false, thick } = {}) {
  const m = Math.min(w, ht), th = thick ?? Math.max(4, Math.min(12, m * 0.09)), r = rng(seed), c = () => m * (0.1 + r() * (chipped ? 0.2 : 0.06));
  const pts = boulder(4, 4, w - 8, ht - 8 - th, [c(), c(), c(), c()], seed, chipped ? Math.min(4, m * 0.03) : 1, Math.max(14, m * 0.25));
  return svg('ttw-plaque', `0 0 ${w} ${ht}`, null, { preserveAspectRatio: stretch ? 'none' : null, width: w, height: ht }, block(pts, [4, 4, w - 8, ht - 8], { tone, thick: th, bevel: Math.max(1.6, m * 0.028), seed, speck: Math.min(170, w * ht / 260), size: 2.2, cracks: ht > 60 ? 2 : 1 }));
}
export function wordTablet(word, { w = 228, h: ht = 82, state = 'open', seed, size = 30 } = {}) {
  const s = seed ?? [...word].reduce((a, c) => a + c.charCodeAt(0), 7), tone = { crossed: 'dark', picked: 'warm', answer: 'gold', mine: 'dark' }[state] || 'sand', th = 7;
  const lines = word.length * size * 0.54 > w - 26 && word.includes(' ') ? word.split(/ (?=[^ ]+$)/) : [word], fs = lines.length > 1 ? Math.min(size, ht * 0.34) : Math.min(size, (w - 26) / word.length / 0.52), ink = state === 'crossed' || state === 'mine' ? '#B39A80' : PAL.ink, mid = (ht - th) / 2 + 2;
  const pts = boulder(3, 3, w - 6, ht - 6 - th, [16, 22, 12, 18], s, 2.4, 24);
  return svg(`ttw-word is-${state}`, `0 0 ${w} ${ht}`, w, { role: 'img', 'aria-label': word }, block(pts, [3, 3, w - 6, ht - 6], { tone, thick: th, bevel: 2.4, seed: s, speck: 70, size: 2.2, cracks: 1 }),
    lines.map((l, i) => { const y = mid + fs * 0.35 + (i - (lines.length - 1) / 2) * fs * 1.02; return [state !== 'crossed' && T(w / 2 + 1.2, y + 1.6, l, fs, '#F6E6C6', { weight: 700, opacity: 0.75 }), T(w / 2, y, l, fs, ink, { weight: 700 })]; }),
    state === 'crossed' && G({ class: 'ttw-cross' }, L(`M18 ${mid + 8}C${w * 0.3} ${mid - 12} ${w * 0.6} ${mid + 14} ${w - 18} ${mid - 8}`, '#120B08', 6), L(`M18 ${mid + 6}C${w * 0.3} ${mid - 14} ${w * 0.6} ${mid + 12} ${w - 18} ${mid - 10}`, '#D9713A', 4)));
}

// ---------- the four stones and what is carved on them. Everything here shares the carving space, 0 to 1000 ----------
const STONEBOX = '-90 -90 1180 1230';
const CUT = [[400, 330, 90, 110], [150, 250, 120, 170], [270, 160, 180, 110], [210, 400, 130, 140]];
const slabPts = (i) => boulder(-44, -44, 1088, 1088, CUT[i % 4], 11 + i * 7, 13, 118);
export function slab({ variant = 0, size, tone = 'sand', strokes, wet, shadow = true, children } = {}) {
  const i = variant % 4;
  return svg(`ttw-slab ttw-slab-${i}`, STONEBOX, size, {}, shadow && E(520, 1085, 520, 42, '#0B0705', { opacity: 0.55 }),
    block(slabPts(i), [-44, -44, 1088, 1088], { tone, thick: 46, bevel: 13, seed: 5 + i, speck: 330, size: 7, cracks: 4 }), chips(i), strokes && carving(strokes), wet, children);
}
const chips = (i) => { const r = rng(40 + i); return Array.from({ length: 5 }, (_, k) => { const x = 130 + k * 170 + r() * 90, y = 1014, s = 16 + r() * 20; return G({ opacity: 0.8 }, P(`M${f1(x - s)} ${f1(y + 8)}L${f1(x - s * 0.3)} ${f1(y - s * 0.9)}L${f1(x + s)} ${f1(y - s * 0.2)}L${f1(x + s * 0.6)} ${f1(y + 14)}Z`, '#6B4F39'), P(`M${f1(x - s)} ${f1(y + 8)}L${f1(x - s * 0.3)} ${f1(y - s * 0.9)}L${f1(x + s * 0.1)} ${f1(y + 2)}Z`, '#E8D2AC')); }); };
// A stroke may be the server's {kind, xy:[x,y,...], f:'11300'}, the pad's flat [x,y,x,y,...], or a list of [x,y,alive,breakBefore] or {x,y,alive,breakBefore}
const pointsOf = (s) => {
  if (s.xy) return Array.from({ length: s.xy.length >> 1 }, (_, i) => { const v = s.f ? +s.f[i] : 1; return { x: s.xy[2 * i], y: s.xy[2 * i + 1], alive: !!(v & 1), brk: !!(v & 2) }; });
  const p = s.points || s; return typeof p[0] === 'number' ? Array.from({ length: p.length >> 1 }, (_, i) => ({ x: p[2 * i], y: p[2 * i + 1], alive: true, brk: false })) : p.map(pt);
};
const pt = (q) => (Array.isArray(q) ? { x: q[0], y: q[1], alive: q[2] !== false && q[2] !== 0, brk: !!q[3] } : { x: q.x, y: q.y, alive: q.alive !== false && q.alive !== 0, brk: !!(q.breakBefore || q.brk) });
export function strokePath(points, { all = false } = {}) {
  let d = ''; const p = pointsOf(points);
  p.forEach((q, i) => {
    if (!all && !q.alive) return; const joined = i > 0 && (all || (p[i - 1].alive && !q.brk)), x = f1(q.x + Math.sin(i * 1.7) * 0.7), y = f1(q.y + Math.cos(i * 1.3) * 0.7);
    d += joined ? `L${x} ${y}` : `M${x} ${y}h.1`;
  }); return d;
}
const CARVED = { groove: ['#EBD9B8', '#2E1F15', '#4A3626'], gold: ['#FFF3BE', '#8A4A08', '#FFC83D'], chalk: ['none', 'none', '#F0DFC0'] };
const groove = (d, tone, width, o) => { const k = CARVED[tone] || CARVED.groove, set = [[k[0], width, 'translate(4 4)'], [k[1], width, 'translate(-2.5 -2.5)'], [k[2], width - 1, null]].map(([c, w, transform]) => L(d, c, w, { transform })), g = G(o, set); g.setPath = (v) => set.forEach((e) => e.setAttribute('d', v)); return g; };
// One step of the rewind: slides `from` (more ruined) into `to` (less ruined) as el.setProgress(0..1) runs. Put it in the slab in place of carving().
export function rewind(from, to, { width = 16 } = {}) {
  const parts = from.map((a, i) => {
    const b = to[i] && to[i].kind === a.kind ? to[i] : null, A = pointsOf(a), B = b ? pointsOf(b) : null, glow = b && L('', PAL.gold, width * 2.4, { opacity: 0 }), lost = b && groove('', 'gold', width, { opacity: 0 }), kept = groove(strokePath(a), 'groove', width);
    return { a, b, A, B, glow, lost, kept, el: G({ class: 'ttw-stroke' }, glow, lost, kept) };
  }), g = G({ class: 'ttw-carving' }, parts.map((p) => p.el));
  g.setProgress = (t) => { for (const p of parts) {
    if (!p.b) { p.kept.setAttribute('opacity', 1 - t); continue; }
    const at2 = p.A.map((q, i) => ({ x: q.x + (p.B[i].x - q.x) * t, y: q.y + (p.B[i].y - q.y) * t, alive: q.alive, brk: q.brk, back: p.B[i].alive, bb: p.B[i].brk })), now = strokePath(at2), then = strokePath(at2.map((q) => ({ x: q.x, y: q.y, alive: q.back, brk: q.bb })));
    p.kept.setPath(now); if (now !== then) { p.lost.setPath(then); p.glow.setAttribute('d', then); p.lost.setAttribute('opacity', Math.min(1, t * 1.6)); p.glow.setAttribute('opacity', 0.45 * Math.sin(Math.PI * Math.min(1, t))); }
  } };
  g.setProgress(0); return g;
}
export function carving(strokes, { gold = [], highlight = null, width = 16, tone = 'groove', ghost = false } = {}) {
  const draw = (d, t) => groove(d, t, width);
  return G({ class: 'ttw-carving', opacity: ghost ? 0.35 : null }, (strokes || []).map((s, i) => {
    const on = gold.includes(i) || highlight === i || s.kind === 'gold', d = s.kind === 'gold' ? '' : strokePath(s), whole = on ? strokePath(s, { all: s.kind !== 'gold' }) : null;
    return G({ class: `ttw-stroke${s.kind === 'graffiti' ? ' is-graffiti' : ''}`, 'data-stroke': i }, on && G({ class: 'ttw-memory-line' }, L(whole, PAL.gold, width * 3.2, { opacity: 0.22 }), L(whole, PAL.gold, width * 1.9, { opacity: 0.35 }), draw(whole, 'gold')), d && draw(d, tone));
  }));
}
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
const seg = (x1, y1, x2, y2) => range(Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 8)), (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
const curve = (...p) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let t = 0; t < 1; t += 0.05) o.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } o.push(p[p.length - 1]); return o; };
// The family horse: seven strokes, used by the tutorial, the box and the jokes
export const SAMPLE_HORSE = [
  curve([190, 470], [330, 440], [500, 470], [640, 430], [720, 300], [760, 190]), curve([760, 190], [800, 150], [840, 210], [910, 290], [880, 340], [790, 320], [750, 420], [720, 560]), curve([190, 470], [170, 560], [230, 640], [420, 630], [600, 640], [720, 560]),
  seg(240, 640, 215, 860), seg(330, 645, 350, 860), seg(610, 640, 590, 860), seg(700, 600, 735, 860),
];
export const smileStrokes = (cx = 500, cy = 500) => [seg(cx - 50, cy - 70, cx - 50, cy - 30), seg(cx + 50, cy - 70, cx + 50, cy - 30), curve([cx - 90, cy + 20], [cx - 50, cy + 66], [cx, cy + 76], [cx + 50, cy + 66], [cx + 90, cy + 20])];

const MOTIF = [ // woven borders: sun, mountain, wave, moon
  (x, y, c) => G({}, C(x, y, 17, c), L(range(8, (t) => { const a = t * 5.5; return `M${f1(x + Math.cos(a) * 25)} ${f1(y + Math.sin(a) * 25)}L${f1(x + Math.cos(a) * 35)} ${f1(y + Math.sin(a) * 35)}`; }).join(''), c, 8)),
  (x, y, c) => P(`M${x - 38} ${y + 28}L${x - 6} ${y - 32}L${x + 10} ${y - 4}L${x + 20} ${y - 18}L${x + 40} ${y + 28}Z`, c),
  (x, y, c) => L(`M${x - 40} ${y + 20}C${x - 30} ${y - 34} ${x + 14} ${y - 38} ${x + 16} ${y - 4}C${x + 16} ${y + 12} ${x - 4} ${y + 10} ${x - 2} ${y - 4}M${x + 4} ${y + 22}C${x + 20} ${y + 22} ${x + 30} ${y + 14} ${x + 38} ${y}`, c, 11),
  (x, y, c) => P(`M${x + 14} ${y - 34}A34 34 0 1 0 ${x + 30} ${y + 18}A28 28 0 1 1 ${x + 14} ${y - 34}Z`, c),
];
export const emblem = (seat, { size = 48, color = PAL.bone } = {}) => svg('ttw-emblem', '-48 -48 96 96', size, {}, MOTIF[seat % 4](0, 0, color));
export function cloth(player, { size, state = 'on' } = {}) {
  const p = who(player), s = (p.seat || 0) % 4, id = uid('cl'), cp = uid('cp');
  if (state === 'heap') return svg('ttw-cloth is-heap', '0 0 1000 420', size, {}, h('defs', {}, grad(id, [[0, PAL.clothLight], [0.6, PAL.cloth], [1, PAL.clothDark]])), E(500, 380, 480, 34, '#0B0705', { opacity: 0.5 }),
    P('M40 380C20 290 130 270 190 210C240 130 340 190 400 120C470 40 580 90 610 170C700 130 780 210 800 270C900 270 980 320 960 385C760 400 260 402 40 380Z', `url(#${id})`),
    L('M190 212C250 250 230 320 170 372M400 124C380 220 460 270 420 378M610 172C560 250 660 300 640 382M800 272C760 300 790 340 770 384', PAL.clothDark, 16, { opacity: 0.8 }), L('M214 210C280 250 262 320 206 372M424 118C410 210 492 270 456 378M634 180C592 250 690 300 676 382', '#C9614E', 8, { opacity: 0.8 }), mark(p, 520, 230, 5, { sw: 1 }));
  // the cloth takes the shape of its stone at the top and hangs free below
  const wide = slabPts(s).map(([x, y]) => [500 + (x - 500) * 1.045, 500 + (y - 500) * 1.05]), cutAt = wide.findIndex(([, y]) => y > 430), back = wide.length - [...wide].reverse().findIndex(([, y]) => y > 430);
  const hem = [[1072, 640], [1084, 860], [1108, 1050], [1064, 1096], ...Array.from({ length: 12 }, (_, i) => [1000 - i * 91, i % 2 ? 1068 : 1010]), [-64, 1096], [-108, 1050], [-84, 860], [-72, 640]], pts = [...wide.slice(back), ...wide.slice(0, cutAt), ...hem], d = smooth(pts);
  const fold = (x0, y0, x1, wd, c, o) => P(`M${x0} ${y0}C${x0 + (x1 - x0) * 0.25} ${y0 + 330} ${x1 + (x0 - x1) * 0.12} ${y0 + 560} ${x1} 1120H${x1 + wd}C${x1 + wd + (x0 - x1) * 0.1} ${y0 + 540} ${x0 + (x1 - x0) * 0.3 + 26} ${y0 + 320} ${x0 + 12} ${y0}Z`, c, { opacity: o });
  const band = 'M-90 846C100 892 300 860 500 884C700 906 900 866 1092 850L1092 960C900 976 700 1012 500 990C300 968 100 1000 -90 956Z';
  return svg('ttw-cloth is-on', STONEBOX, size, {}, h('defs', {}, grad(id, [[0, '#B04C3F'], [0.35, '#8B3530'], [1, '#54201D']], { x2: 0.35 }), h('clipPath', { id: cp }, P(d))),
    P(d, '#2A0C0B', { transform: 'translate(8 22)' }), P(d, `url(#${id})`),
    G({ 'clip-path': `url(#${cp})` },
      P(band, pcol(p)), P(band, '#000', { opacity: 0.14 }), L('M-90 846C100 892 300 860 500 884C700 906 900 866 1092 850M-90 956C100 1000 300 968 500 990C700 1012 900 976 1092 960', PAL.bone, 10),
      [90, 260, 430, 600, 770, 940].map((x, i) => MOTIF[s](x, 922 + Math.sin(i * 1.4) * 10, PAL.bone)),
      [[150, 40, -70, 80], [190, 20, 90, 70], [270, 0, 230, 64], [850, 40, 1000, 90], [800, 20, 850, 70], [720, 0, 700, 60]].map(([x, y, e, wd]) => [fold(x, y, e, wd, '#2A0C0B', 0.42), fold(x - 16, y, e - wd * 0.62, wd * 0.5, '#F08D78', 0.26)]), fold(470, 640, 380, 60, '#2A0C0B', 0.28), fold(540, 640, 560, 56, '#2A0C0B', 0.28),
      P('M150 40C300 190 700 190 850 40C700 120 300 120 150 40Z', '#2A0C0B', { opacity: 0.22 }), P('M150 30C300 130 700 130 850 30C700 92 300 92 150 30Z', '#F08D78', { opacity: 0.2 }),
      P(d + smooth(move(pts, 15, 17)), '#F5AE98', { 'fill-rule': 'evenodd', opacity: 0.7 })),
    G({ class: 'ttw-patch' }, C(500, 450, 166, '#3A1211', { opacity: 0.55, transform: 'translate(8 12)' }), C(500, 450, 164, PAL.bone), C(500, 450, 164, 'none', { stroke: '#8A6D50', 'stroke-width': 9, 'stroke-dasharray': '26 18' }), mark(p, 500, 450, 9.8, { sw: 0.9 })),
    L('M1078 1086l4 40M1098 1078l10 40M-78 1086l-4 40M-98 1078l-10 40', PAL.clothLight, 12));
}
// Slab with its cloth, the hits it has taken, and perhaps a cloak
export function coveredStone(player, { size, hits = [], cloaked = false, state = 'covered', strokes } = {}) {
  const p = who(player), s = (p.seat || 0) % 4, inner = (el) => { el.setAttribute('x', -90); el.setAttribute('y', -90); el.setAttribute('width', 1180); el.setAttribute('height', 1230); return el; };
  return svg(`ttw-stone is-${state}`, STONEBOX, size, {}, inner(slab({ variant: s, strokes })), state === 'covered' && G({ class: 'ttw-cloth-wrap' }, inner(cloth(p))), cloaked && G({ class: 'ttw-cloak-wrap' }, inner(cloakDrape())),
    hits.map((d, i) => G({ class: 'ttw-hit', transform: `translate(${125 + i * 250} 742) scale(.88)` }, P(smooth(boulder(-100, -96, 200, 192, [60, 80, 50, 70], 3 + i, 8, 50)), '#1C120D', { opacity: 0.92 }), at(0, 0, 3.3, 0, d === 'cloak' || d.blocked ? P(ICONS.cloak, PAL.gold, { transform: 'translate(-24 -24)' }) : G({ transform: 'translate(-24 -24)' }, glyph(key(d), PAL.bone))))));
}
export function cloakDrape({ size } = {}) {
  const tuft = (y, n, a, seed) => { const r = rng(seed); let d = `M-112 ${y}`; const st = 1224 / n; for (let i = 0; i < n; i++) { const x = -112 + i * st, q = a * (0.6 + r() * 0.7), k = (r() - 0.5) * 30; d += `C${f1(x + st * 0.1)} ${f1(y + q * 0.6)} ${f1(x + st * 0.35 + k)} ${f1(y + q * 0.9)} ${f1(x + st * 0.5 + k)} ${f1(y + q)}C${f1(x + st * 0.7 + k)} ${f1(y + q * 0.6)} ${f1(x + st * 0.8)} ${f1(y + q * 0.4)} ${f1(x + st)} ${y}`; } return d; };
  return svg('ttw-cloak-drape', STONEBOX, size, {}, P(tuft(232, 13, 120, 3) + 'L1120 60C1080 -60 960 -104 800 -104L200 -104C40 -104 -80 -60 -120 60Z', '#3E2A1E'), P(tuft(150, 12, 110, 5) + 'L1120 60C1080 -60 960 -110 800 -110L200 -110C40 -110 -80 -60 -120 60Z', '#6A4A33'),
    P(tuft(66, 11, 96, 8) + 'L1100 30C1060 -70 960 -116 800 -116L200 -116C40 -116 -60 -70 -100 30Z', '#93694A'), L('M-20 20l30 60M120 -30l24 80M300 -50l10 90M480 -56l0 96M660 -50l-10 90M840 -30l-20 80M980 10l-26 70', '#C39770', 12, { opacity: 0.8 }),
    C(500, 60, 62, PAL.gold, { stroke: '#7A4508', 'stroke-width': 12 }), P('M470 44A34 34 0 0 1 512 26L500 60Z', '#FFF6D0'), L('M480 118l-34 90M520 118l40 86', '#2A1D17', 15));
}

// ---------- fire ----------
const tongue = (W, H, l = 0) => `M0 0C${f1(-W)} ${f1(-0.05 * H)} ${f1(-W * 0.86)} ${f1(-0.42 * H)} ${f1(-0.22 * W)} ${f1(-0.6 * H)}C${f1(0.06 * W)} ${f1(-0.7 * H)} ${f1(-0.05 * W)} ${f1(-0.86 * H)} ${f1(l)} ${f1(-H)}C${f1(0.34 * W + l)} ${f1(-0.8 * H)} ${f1(W)} ${f1(-0.55 * H)} ${f1(0.86 * W)} ${f1(-0.24 * H)}C${f1(0.76 * W)} ${f1(-0.05 * H)} ${f1(0.35 * W)} 0 0 0Z`;
const flameShape = (W, H, l, delay = 0, cls = '') => G({ class: `ttw-tongue ${cls}`, style: { animationDelay: `${-delay}s` } }, P(tongue(W, H, l), PAL.ember), at(0, -H * 0.015, 1, 0, P(tongue(W * 0.8, H * 0.82, l * 0.8), PAL.flame)), at(0, -H * 0.03, 1, 0, P(tongue(W * 0.56, H * 0.6, l * 0.5), PAL.yellow)), at(0, -H * 0.04, 1, 0, P(tongue(W * 0.3, H * 0.34, 0), PAL.white)));
export function fire({ flames = 4, size, number = true, glow = true, state = '', seed = 3 } = {}) {
  const n = Math.max(0, Math.min(8, Math.round(flames))), r = rng(seed), id = uid('g'), stone = (x, y, w, ht, s, t) => at(x, y, 1, 0, block(boulder(-w / 2, -ht / 2, w, ht, [ht * 0.45, ht * 0.4, ht * 0.35, ht * 0.4], s, 2.5, 16), [-w / 2, -ht / 2, w, ht], { tone: t || (n ? 'warm' : 'cold'), thick: 5, bevel: 2.6, seed: s, speck: 12, size: 1.8 }));
  const tongues = Array.from({ length: n }, (_, i) => { const k = i ? Math.ceil(i / 2) * (i % 2 ? -1 : 1) : 0, a = Math.abs(k), H = (92 + n * 13) * (1 - a * 0.13) * (0.94 + r() * 0.12), W = 25 + (n < 3 ? 6 : 0) - a; return { k, a, el: at(k * (n > 5 ? 27 : 31), 6 - a * 4, 1, k * 6, flameShape(W, H, k * 4 + (i ? 0 : 6), r() * 2)) }; }).sort((x, y) => y.a - x.a);
  const log = (x, y, a, l) => at(x, y, 1, a, h('rect', { x: -l / 2, y: -13, width: l, height: 26, rx: 11, fill: n ? '#3C2217' : '#33302E' }), h('rect', { x: -l / 2 + 4, y: -11, width: l - 14, height: 6, rx: 3, fill: n ? '#8C4A28' : '#5B5653' }), L(`M${-l / 2 + 26} 4h${l * 0.3}M${l * 0.06} 6h${l * 0.22}`, n ? '#E2571E' : '#6B6562', 3), E(l / 2 - 4, 0, 7, 12, n ? '#B5794A' : '#77706B'), E(l / 2 - 4, 0, 3.5, 6.5, 'none', { stroke: '#5C3520', 'stroke-width': 1.6 }));
  return svg(`ttw-fire is-${n ? 'lit' : 'cold'} ${state && 'is-' + state}`, '-200 -240 400 350', size, { overflow: 'visible' }, h('defs', {}, rad(id, [[0, PAL.yellow, 0.75], [0.35, PAL.flame, 0.36], [1, PAL.ember, 0]])),
    glow && n > 0 && E(0, -50, 90 + n * 16, 90 + n * 16, `url(#${id})`, { class: 'ttw-glow' }), E(0, 62, 178, 32, '#0B0705', { opacity: 0.6 }),
    [[-148, 26, 52, 36, 21], [-104, 6, 50, 32, 22], [-52, -4, 48, 30, 23], [0, -7, 46, 28, 24], [52, -4, 50, 30, 25], [104, 6, 48, 32, 26], [148, 26, 52, 36, 27]].map((a) => stone(...a)), E(0, 32, 132, 30, n ? '#5C1F0C' : '#2B2928'), n > 0 && E(0, 32, 104, 20, '#E2571E', { class: 'ttw-ember' }), n > 0 && E(0, 32, 66, 11, PAL.yellow, { class: 'ttw-ember' }),
    log(-34, 26, 16, 158), log(36, 28, -14, 152), log(0, 34, 2, 132), G({ class: 'ttw-tongues' }, tongues.map((t) => t.el)),
    !n && G({ class: 'ttw-smoke' }, P('M-92 40C-60 6 -30 14 0 -2C30 12 66 8 96 40Z', '#8B8580'), P('M-60 38C-36 16 -10 20 8 8C30 18 44 20 60 38Z', '#B0A9A2'), L('M4 -8C-26 -50 34 -78 6 -122C-16 -160 22 -184 10 -222', '#9A948E', 9, { opacity: 0.55 }), L('M26 0C46 -34 10 -60 32 -96', '#9A948E', 6, { opacity: 0.4 })),
    n > 0 && G({ class: 'ttw-sparks' }, Array.from({ length: 5 + n * 2 }, (_, i) => { const x = (r() - 0.5) * (90 + n * 18), y = -70 - r() * (70 + n * 11); return C(f1(x), f1(y), f1(1.4 + r() * 2.2), i % 3 ? PAL.yellow : PAL.flame, { class: 'ttw-spark', style: { animationDelay: `${-f1(r() * 4)}s`, animationDuration: `${f1(2.2 + r() * 2.4)}s` } }); })),
    [[-172, 52, 54, 40, 31], [-124, 72, 56, 42, 32], [124, 72, 56, 42, 34], [172, 52, 52, 40, 35]].map((a) => stone(...a)), stone(0, 76, number ? 116 : 60, number ? 70 : 42, 33), !number && [stone(-62, 80, 54, 42, 36), stone(62, 80, 54, 42, 37)],
    number && [stone(-82, 82, 42, 36, 38), stone(82, 82, 42, 36, 39), letters(String(n), { size: 46, weight: 1.25, x: 0, y: 52, anchor: 'middle', tone: n ? 'groove' : 'ash' }).el],
    // somebody always brings a sausage
    G({ class: 'ttw-sausage' }, L('M190 30L92 -22', '#7A5233', 5), at(98, -20, 1, 28, h('rect', { x: -25, y: -9, width: 44, height: 17, rx: 8.5, fill: n > 6 ? '#2E1A12' : n ? '#A84A2C' : '#B98A78' }), L('M-16 -4.5h24', n > 6 ? '#5A3A2A' : '#E89568', 3))));
}
export const flameToken = ({ size = 40, state = 'lit' } = {}) => svg(`ttw-flame-token is-${state}`, '-22 -52 44 56', size, {}, state === 'lit' ? flameShape(19, 48, 3, 0) : G({}, P(tongue(19, 48, 3), '#3A2C24', { stroke: '#79604C', 'stroke-width': 2, 'stroke-dasharray': '5 4' })));
export function torch({ size = 80, lit = true } = {}) {
  return svg('ttw-torch', '-40 -100 80 210', size, {}, P('M-8 0L-5 104L6 104L9 0Z', '#5E3A22'), P('M-8 0L-5 104L-1 104L-2 0Z', '#A36B3E'), P('M-17 -8L17 -8L12 26L-12 26Z', '#8A6D50'), P('M-17 -8L-4 -8L-5 26L-12 26Z', '#D8C19C'), L('M-15 4H15M-13 15H13', '#4A3626', 3), lit ? flameShape(24, 82, 5, 0.4) : E(0, -8, 16, 5, '#2A2522'));
}
// The slow-burning stick. el.setProgress(0..1) burns it from the right; 1 is used up.
export function burnStick({ w = 600, h: ht = 60, progress = 0 } = {}) {
  const y = ht * 0.62, len = w - 40, id = uid('b'), stick = h('rect', { x: 10, y: y - 8, width: len, height: 15, rx: 7, fill: `url(#${id})` }), bark = h('g', {}, range(Math.round(w / 60), (t) => L(`M${f1(24 + t * (len - 40))} ${y - 3}l12 -1m-5 6l14 0`, '#3B2314', 2))), ash = G({}, L('', '#120A07', 11, { 'stroke-dasharray': '15 9', opacity: 0.85 }), L('', '#3B3029', 7, { 'stroke-dasharray': '15 9' }), L('', '#8C8078', 1.8, { 'stroke-dasharray': '9 15', opacity: 0.8 })), tip = h('g', { class: 'ttw-tip' }, C(0, 0, 11, '#E2571E'), C(0, 0, 6, PAL.yellow), at(0, 4, 1, 0, flameShape(9, 25, 3, 0)));
  const el = svg('ttw-stick', `0 0 ${w} ${ht}`, w, { overflow: 'visible' }, h('defs', {}, grad(id, [[0, '#B27B4A'], [0.4, '#7A4C2A'], [1, '#40250F']])), ash, stick, bark, tip);
  el.setProgress = (p) => { const x = 10 + len * (1 - Math.max(0, Math.min(1, p))); stick.setAttribute('width', f1(Math.max(1, x - 10))); [...ash.children].forEach((a, i) => a.setAttribute('d', x + 18 < w - 24 ? `M${w - 26 - (i > 1 ? 3 : 0)} ${y + 2 - (i > 1 ? 3 : 0)}H${f1(x + 16)}` : 'M0 0')); tip.setAttribute('transform', `translate(${f1(x)} ${y})`); [...(bark.children || [])].forEach((b, i, a) => b.setAttribute('opacity', 30 + (i / (a.length - 1)) * (len - 40) + 24 < x ? 1 : 0)); };
  el.setProgress(progress); return el;
}

// ---------- the four ancestors ----------
const SKIN = [['#C98253', '#9A5533', '#EDAE78'], ['#E0A077', '#B06A45', '#F9C79C'], ['#8F5535', '#653520', '#C07F52'], ['#D8A27C', '#A56E4C', '#F3CBA4']];
const HAIR = [['#3A2118', '#6B4029'], ['#8C4526', '#C2713C'], ['#1F1714', '#4F3A30'], ['#CFC3B4', '#F4EADB']];
const BODY = [
  { d: 'M-54 2C-60 -54 -44 -112 0 -122C44 -112 60 -54 54 2Z', head: [0, -148, 26, 31], sh: 34, neck: -112 },
  { d: 'M-94 2C-102 -48 -76 -108 0 -114C76 -108 102 -48 94 2Z', head: [0, -132, 35, 31], sh: 60, neck: -92 },
  { d: 'M-74 2C-90 -50 -56 -106 0 -112C56 -106 90 -50 74 2Z', head: [0, -138, 32, 30], sh: 46, neck: -104 },
  { d: 'M-62 2C-72 -40 -50 -84 0 -90C50 -84 72 -40 62 2Z', head: [0, -110, 31, 27], sh: 42, neck: -80 },
];
const ARMS = { // left and right hand, in head-relative or ground-relative terms: [elbow dx, elbow y, hand x, hand y]
  sit: [[-16, -46, -30, -26], [16, -46, 30, -26]], beg: [[-26, -52, -6, -78], [26, -52, 6, -78]], hush: [[-16, -46, -30, -26], [30, -58, 4, 'mouth']], carve: [[-22, -50, -34, -62], [34, -74, 62, -118]], think: [[-14, -40, 10, -46], [26, -52, 16, 'chin']],
  cheer: [[-34, -130, -58, -186], [34, -130, 58, -186]], doom: [[-30, -76, -30, 'cheek'], [30, -76, 30, 'cheek']], point: [[-16, -46, -30, -26], [40, -96, 96, -122]], hold: [[-32, -120, -74, -196], [32, -120, 74, -196]],
};
export function ancestor(player, { pose = 'sit', size, era = 1, flip = false, silhouette = null, speaking = false } = {}) {
  const p = who(player), i = (p.seat || 0) % 4, b = BODY[i], S = SKIN[i], H = HAIR[i], [hx, hy, rx, ry] = b.head, col = pcol(p), arms = ARMS[pose] || ARMS.sit;
  const c = (f) => silhouette || f, K = (d, f, o) => P(d, f === 'none' ? f : c(f), o), Ln = (d, s, w, o) => L(d, c(s), w, o), detail = (...k) => (silhouette ? null : k), id = uid('b');
  const place = (y) => (y === 'mouth' ? hy + ry * 1.18 : y === 'chin' ? hy + ry * 0.92 : y === 'cheek' ? hy + ry * 0.35 : y);
  const arm = ([ex, ey, x, y0], side) => {
    const y = place(y0), sx = side * b.sh, e = side * b.sh + ex, hX = typeof y0 === 'string' ? (y0 === 'cheek' ? side * (rx - 2) : x) : Math.abs(x) < 12 ? x : side * b.sh * 0.5 + x, sy = b.neck + 26;
    const X = pose === 'beg' ? x : hX;
    return G({ class: `ttw-arm ttw-arm-${side < 0 ? 'l' : 'r'}` }, Ln(`M${sx} ${sy}Q${e} ${ey} ${X} ${y}`, S[1], 17), Ln(`M${sx} ${sy}Q${e} ${ey} ${X} ${y}`, S[0], 13), detail(L(`M${sx} ${sy}Q${e - 3} ${ey - 3} ${X - 2} ${y - 3}`, S[2], 3.5, { opacity: 0.7 })),
      Ln(`M${sx} ${sy}Q${f1(sx + (e - sx) * 0.4)} ${f1(sy + (ey - sy) * 0.4)} ${f1(sx * 0.42 + e * 0.46 + X * 0.12)} ${f1(sy * 0.42 + ey * 0.46 + y * 0.12)}`, mix(col, '#000000', 0.18), 24), C(X, y, 11, c(S[0]), { stroke: c(S[1]), 'stroke-width': 1.6 }), detail(L(`M${X - 5} ${y - 2}q4 -5 9 -2M${X - 4} ${y + 3}q4 -3 8 0`, S[1], 1.8)));
  };
  const back = [
    () => G({ class: 'ttw-hat' }, range(11, (t) => { const a = -200 + t * 220, k = Math.round(t * 10) % 2; return at(hx, hy - 4, 1, a, K(`M24 -13L${k ? 56 : 80} 0L24 13Z`, k ? '#E9C77E' : col), detail(P(`M24 -13L${k ? 56 : 80} 0H24Z`, '#fff', { opacity: 0.3 }), P(`M24 13L${k ? 56 : 80} 0H24Z`, '#1A0D0A', { opacity: 0.18 }))); }), K(`M-40 ${hy - 4}A40 40 0 1 1 40 ${hy - 4}A40 40 0 1 1 -40 ${hy - 4}Z`, '#C98A3C'), detail(C(0, hy - 4, 36, 'none', { stroke: '#FFE1A0', 'stroke-width': 3, 'stroke-dasharray': '1 8', 'stroke-linecap': 'round' }))),
    () => G({ class: 'ttw-hat' }, K('M-58 -92C-60 -160 -30 -200 4 -240C30 -200 62 -160 58 -92Z', '#5E4532'), detail(P('M-58 -92C-60 -160 -30 -200 4 -240C-4 -190 -30 -150 -34 -92Z', '#9A7653'), P('M-17 -212L4 -240L24 -212L16 -204L9 -214L2 -203L-6 -213Z', '#FFF6E2'))),
    () => G({ class: 'ttw-hat' }, K('M-44 -112C-66 -170 -34 -226 34 -226C92 -226 104 -166 66 -158C40 -154 34 -180 52 -186C30 -196 8 -178 34 -150C44 -136 46 -122 42 -110Z', H[0]), detail(L('M-34 -122C-50 -172 -20 -212 34 -214C76 -214 88 -180 68 -170M-22 -136C-32 -172 -8 -198 24 -202', H[1], 5), L('M-36 -150C-34 -190 0 -218 40 -219', col, 4))),
    () => G({ class: 'ttw-hat' }, K('M-26 -126C-76 -126 -88 -176 -66 -206C-66 -168 -40 -152 0 -152C40 -152 66 -168 66 -206C88 -176 76 -126 26 -126Z', PAL.bone), detail(P('M-26 -126C-76 -126 -88 -176 -66 -206C-74 -166 -48 -138 0 -140Z', '#fff', { opacity: 0.5 }), P('M26 -126C76 -126 88 -176 66 -206C70 -164 40 -136 6 -136Z', '#8A6D50', { opacity: 0.55 }), L('M-70 -172l12 -5M-62 -156l11 -9M70 -172l-12 -5M62 -156l-11 -9', col, 4)), K('M-30 -112C-46 -84 -42 -50 -50 -34L-34 -34C-28 -56 -30 -84 -22 -100ZM30 -112C46 -84 42 -50 50 -34L34 -34C28 -56 30 -84 22 -100Z', H[0])),
  ][i];
  const wide = pose === 'cheer' || pose === 'beg' || speaking, up = pose === 'beg' || pose === 'doom' || pose === 'cheer' ? -4 : pose === 'think' ? 1 : 0, look = pose === 'hush' ? [3, -1] : pose === 'think' || pose === 'cheer' ? [1.5, -3] : pose === 'point' ? [3, 0] : pose === 'carve' ? [-2, 3] : pose === 'beg' ? [0, -2] : [0, 0], ex = rx * 0.4, ey = hy - ry * 0.14, my = hy + ry * 0.62;
  const mouth = { cheer: P(`M-11 ${my - 5}Q0 ${my - 2} 11 ${my - 5}Q9 ${my + 10} 0 ${my + 10}Q-9 ${my + 10} -11 ${my - 5}Z`, '#4C1410'), beg: E(0, my + 1, 7, 6, '#4C1410'), doom: E(0, my + 2, 6, 9, '#4C1410'), hush: L(`M-4 ${my}h8`, '#4C1410', 3), think: L(`M-7 ${my + 1}q6 -4 12 1`, '#4C1410', 3), point: L(`M-8 ${my}q8 5 15 -2`, '#4C1410', 3), carve: G({}, L(`M-7 ${my}h14`, '#4C1410', 3), P(`M4 ${my}q6 8 8 0Z`, '#D0605A')) }[pose] || L(`M-8 ${my - 1}q8 6 16 0`, '#4C1410', 3);
  const nose = [`M-3 ${hy - 6}C-6 ${hy + 6} -12 ${hy + 12} -3 ${hy + 14}C6 ${hy + 16} 9 ${hy + 10} 3 ${hy - 6}Z`, `M-6 ${hy - 6}C-18 ${hy + 6} -12 ${hy + 13} 0 ${hy + 13}C12 ${hy + 13} 18 ${hy + 6} 6 ${hy - 6}Z`, `M-4 ${hy - 2}C-12 ${hy + 6} -8 ${hy + 11} 0 ${hy + 11}C8 ${hy + 11} 12 ${hy + 6} 4 ${hy - 2}Z`, `M-4 ${hy - 8}C-10 ${hy + 4} -16 ${hy + 9} -4 ${hy + 13}C8 ${hy + 14} 12 ${hy + 8} 4 ${hy - 8}Z`][i];
  const el = svg(`ttw-ancestor ttw-pose-${pose}${speaking ? ' is-speaking' : ''}`, '-125 -260 250 275', size, { overflow: 'visible' }, h('defs', {}, h('clipPath', { id }, P(b.d))), G({ transform: flip ? 'scale(-1 1)' : null },
    !silhouette && E(0, 4, i === 1 ? 104 : 78, 11, '#0B0705', { opacity: 0.55 }), back(),     K(b.d, col), detail(G({ 'clip-path': `url(#${id})` }, P('M10 -130C60 -110 110 -60 120 10L20 10C44 -40 40 -90 10 -130Z', '#1A0D0A', { opacity: 0.34 }), P('M-100 10C-100 -60 -60 -110 -10 -124C-44 -90 -64 -40 -62 10Z', '#FFF1C9', { opacity: 0.2 }), P('M-110 -14L110 -14L110 10L-110 10Z', '#1A0D0A', { opacity: 0.4 }), L('M-100 -16l10 -7l10 7l10 -7l10 7l10 -7l10 7l10 -7l10 7l10 -7l10 7l10 -7l10 7l10 -7l10 7l10 -7l10 7l10 -7l10 7l10 -7l10 7', PAL.bone, 3.4), P('M-110 4C-60 -8 60 -8 110 4L110 12L-110 12Z', PAL.flame, { opacity: 0.55 }), L('M-100 -34h.1' + 'm14 0h.1'.repeat(15), PAL.bone, 5, { opacity: 0.8 }))), K('M-40 6C-46 -8 -20 -12 -12 -2C-9 3 -11 7 -14 8H-36ZM40 6C46 -8 20 -12 12 -2C9 3 11 7 14 8H36Z', S[0]), detail(L('M-33 6v-4M-26 7v-4M-19 7v-4M33 6v-4M26 7v-4M19 7v-4', S[1], 2)),
    K(`M${-b.sh - 14} ${b.neck + 22}l8 -20l10 -8l14 -4l${b.sh - 18} -4l${b.sh - 18} 4l14 4l10 8l8 20l-9 -5l-5 13l-11 -10l-7 15l-11 -12l-6 14l-9 -12l-9 12l-6 -14l-11 12l-7 -15l-11 10l-5 -13Z`, i === 3 ? '#8E6B4C' : '#5E3F2B'), detail(L(`M${-b.sh - 4} ${b.neck + 12}l12 -12l16 -4`, '#C39770', 4, { opacity: 0.7 })),
    detail(L(`M${-b.sh * 0.5} ${b.neck + 12}Q0 ${b.neck + 48} ${b.sh * 0.5} ${b.neck + 12}`, '#2A1D17', 2.4), C(0, b.neck + 38, 13.5, PAL.bone, { stroke: '#5E4532', 'stroke-width': 2 }), mark(p, 0, b.neck + 38, 0.78, { sw: 1.6 })),
    K(`M${hx - rx} ${hy - 4}C${hx - rx} ${hy - ry * 1.15} ${hx + rx} ${hy - ry * 1.15} ${hx + rx} ${hy - 4}C${hx + rx} ${hy + ry * 0.7} ${hx + rx * 0.5} ${hy + ry} ${hx} ${hy + ry}C${hx - rx * 0.5} ${hy + ry} ${hx - rx} ${hy + ry * 0.7} ${hx - rx} ${hy - 4}Z`, S[0]), detail(C(-rx, hy + 4, 6.5, S[0]), C(rx, hy + 4, 6.5, S[1]), P(`M${rx * 0.35} ${hy - ry * 0.9}C${rx * 1.3} ${hy - ry * 0.5} ${rx * 1.1} ${hy + ry * 0.8} ${rx * 0.1} ${hy + ry}C${rx * 0.75} ${hy + ry * 0.4} ${rx * 0.8} ${hy - ry * 0.4} ${rx * 0.35} ${hy - ry * 0.9}Z`, S[1], { opacity: 0.6 }), P(`M${-rx * 0.8} ${hy + ry * 0.55}Q0 ${hy + ry * 1.25} ${rx * 0.8} ${hy + ry * 0.55}Q0 ${hy + ry * 0.98} ${-rx * 0.8} ${hy + ry * 0.55}Z`, PAL.flame, { opacity: 0.5 })),
    detail([-1, 1].map((s) => [E(s * ex, ey, wide || pose === 'doom' ? 8 : 7, wide || pose === 'doom' ? 8.4 : 6.4, '#FFF8E6'), C(s * ex + look[0], ey + look[1], 3.3, '#1A0F0A'), C(s * ex + look[0] - 1.1, ey + look[1] - 1.2, 1.1, '#fff'), P(`M${s * ex - 8.5} ${ey - 2}Q${s * ex} ${ey - 11} ${s * ex + 8.5} ${ey - 2}Q${s * ex} ${ey - (up ? 9 : 6)} ${s * ex - 8.5} ${ey - 2}Z`, S[1])]), pose !== 'doom' && mouth),
    // beard, hairline, brows
    i === 1 && [K(`M-37 ${hy - 2}C-52 ${hy + 34} -34 ${hy + 66} 0 ${hy + 84}C34 ${hy + 66} 52 ${hy + 34} 37 ${hy - 2}C30 ${hy + 14} 18 ${hy + 9} 0 ${hy + 11}C-18 ${hy + 9} -30 ${hy + 14} -37 ${hy - 2}Z`, H[0]), detail(L(`M-34 ${hy + 20}C-30 ${hy + 44} -16 ${hy + 58} -6 ${hy + 66}M-16 ${hy + 28}C-14 ${hy + 44} -8 ${hy + 50} -2 ${hy + 56}M18 ${hy + 28}C16 ${hy + 44} 10 ${hy + 50} 6 ${hy + 56}`, H[1], 4), pose === 'hush' ? L(`M-6 ${my + 2}h12`, '#3A0F0B', 3.4) : wide || pose === 'doom' ? E(0, my + 2, 9, pose === 'cheer' ? 7 : 8, '#3A0F0B') : L(`M-9 ${my + 1}q9 6 18 0`, '#3A0F0B', 3.4))],
    i === 0 && detail(P(`M-27 ${hy - 6}C-28 ${hy - 40} 28 ${hy - 40} 27 ${hy - 6}C20 ${hy - 22} 8 ${hy - 25} 0 ${hy - 20}C-8 ${hy - 25} -20 ${hy - 22} -27 ${hy - 6}Z`, H[0]), L(`M-26 ${hy - 20}Q0 ${hy - 34} 26 ${hy - 20}`, col, 6), C(0, hy - 27, 4.5, PAL.bone)),
    i === 1 && detail(P(`M-40 ${hy - 6}C-40 ${hy - 44} 40 ${hy - 44} 40 ${hy - 6}C34 ${hy - 20} 20 ${hy - 25} 0 ${hy - 25}C-20 ${hy - 25} -34 ${hy - 20} -40 ${hy - 6}Z`, '#E9D6B4'), L(`M-34 ${hy - 20}l6 -6M-18 ${hy - 27}l4 -7M0 ${hy - 28}v-7M18 ${hy - 27}l-4 -7M34 ${hy - 20}l-6 -6`, '#A98C68', 3)),
    i === 2 && detail(P(`M-33 ${hy}C-38 ${hy - 40} 38 ${hy - 44} 34 ${hy + 2}C28 ${hy - 14} 10 ${hy - 24} -8 ${hy - 20}C-20 ${hy - 18} -28 ${hy - 10} -33 ${hy}Z`, H[0]), L(`M-24 ${hy - 20}C-8 ${hy - 32} 16 ${hy - 28} 26 ${hy - 14}`, H[1], 3.5), C(-rx - 1, hy + 18, 6, 'none', { stroke: PAL.gold, 'stroke-width': 3 }), C(rx + 1, hy + 18, 6, 'none', { stroke: '#C98322', 'stroke-width': 3 })),
    i === 3 && detail(P(`M-31 ${hy - 4}C-32 ${hy - 36} 32 ${hy - 36} 31 ${hy - 4}C16 ${hy - 22} -16 ${hy - 22} -31 ${hy - 4}Z`, H[0]), L(`M-20 ${hy - 20}Q0 ${hy - 27} 18 ${hy - 20}`, H[1], 4), L(`M-22 ${hy + 9}q5 3 8 0M14 ${hy + 9}q5 3 8 0`, S[1], 2)),
    detail(L(i === 3 ? `M${-ex - 9} ${ey - 9 + up}Q0 ${ey - 13 - up} ${ex + 9} ${ey - 9 + up}` : pose === 'beg' || pose === 'doom' ? `M${-ex - 7} ${ey - 8}L${-ex + 6} ${ey - 15}M${ex + 7} ${ey - 8}L${ex - 6} ${ey - 15}` : pose === 'think' ? `M${-ex - 7} ${ey - 9}L${-ex + 6} ${ey - 8}M${ex - 6} ${ey - 13}L${ex + 7} ${ey - 16}` : `M${-ex - 7} ${ey - 10 + up}L${-ex + 6} ${ey - 11 + up}M${ex + 7} ${ey - 10 + up}L${ex - 6} ${ey - 11 + up}`, i === 3 ? '#F4EADB' : H[0], i === 1 ? 6.5 : 5), P(nose, S[2]), P(nose, S[1], { opacity: 0.22, transform: 'translate(2 1.5)' }), pose === 'doom' && i !== 1 && mouth),
    era > 1 && detail([ // the descendants have discovered accessories
      () => G({}, C(-ex, ey, 11, '#17100D', { 'fill-opacity': 0.82, stroke: PAL.gold, 'stroke-width': 2.4 }), C(ex, ey, 11, '#17100D', { 'fill-opacity': 0.82, stroke: PAL.gold, 'stroke-width': 2.4 }), L(`M${-ex + 11} ${ey - 2}Q0 ${ey - 6} ${ex - 11} ${ey - 2}`, PAL.gold, 2.4), L(`M${-ex - 5} ${ey - 5}l6 -2M${ex - 5} ${ey - 5}l6 -2`, '#fff', 2)),
      () => G({}, C(4, -242, 14, '#D9573F'), L('M-4 -248l5 -4', '#fff', 3), at(52, b.neck + 38, 1, 8, h('rect', { x: -14, y: -10, width: 28, height: 20, rx: 2, fill: '#FFF8E6', stroke: '#5E4532', 'stroke-width': 1.6 }), T(0, 5, 'VISITOR', 6, '#7A2E2B', { weight: 800 }))),
      () => G({}, L(`M${-rx - 3} ${hy - 2}C${-rx - 6} ${hy - ry * 1.7} ${rx + 6} ${hy - ry * 1.7} ${rx + 3} ${hy - 2}`, '#D8C19C', 5), h('rect', { x: -rx - 10, y: hy - 9, width: 12, height: 22, rx: 5, fill: PAL.gold }), h('rect', { x: rx - 2, y: hy - 9, width: 12, height: 22, rx: 5, fill: '#C98322' })),
      () => G({}, C(-ex, ey, 10, 'none', { stroke: '#F4EADB', 'stroke-width': 2.6 }), C(ex, ey, 10, 'none', { stroke: '#F4EADB', 'stroke-width': 2.6 }), L(`M${-ex + 10} ${ey}H${ex - 10}`, '#F4EADB', 2.6), L(`M${rx - 4} ${hy - 4}C${rx + 16} ${hy + 10} ${rx + 6} ${hy + 40} ${rx - 6} ${hy + 52}`, '#D8C19C', 2)),
    ][i]()),
    pose === 'carve' && detail(at(-b.sh * 0.5 - 40, -52, 1, 28, h('rect', { x: -4, y: -4, width: 8, height: 40, rx: 2, fill: '#D8D2C6' }), P('M-4 30L4 30L2 44L-2 44Z', '#8C8880'), h('rect', { x: -6, y: -26, width: 12, height: 26, rx: 4, fill: '#A36B3E' }))),
    arms.map((a, k) => arm(a, k ? 1 : -1)), pose === 'hush' && detail(L(`M2 ${my + 12}V${my - 9}`, S[1], 10.5), L(`M2 ${my + 12}V${my - 9}`, S[2], 7.5), L(`M0.5 ${my - 10}h3`, '#FFF1C9', 3)), pose === 'point' && detail(L(`M${b.sh * 0.5 + 100} -124l16 -4`, S[0], 7)),
    pose === 'carve' && detail(G({ class: 'ttw-mallet', style: { transformOrigin: `${b.sh * 0.5 + 62}px -118px` } }, at(b.sh * 0.5 + 62, -120, 1, 24, h('rect', { x: -4, y: -34, width: 8, height: 50, rx: 3, fill: '#A36B3E' }), h('rect', { x: -21, y: -56, width: 42, height: 27, rx: 6, fill: '#8A6D50' }), h('rect', { x: -19, y: -54, width: 34, height: 8, rx: 4, fill: '#D8C19C' })))),
    pose === 'beg' && detail(L(`M${-ex - 5} ${ey + 11}q-3 6 0 8q4 -2 0 -8`, '#9CD0E0', 3))));
  return el;
}
// The same person as a long shadow for the cave wall
export const ancestorShadow = (player, { pose = 'sit', size, color = '#0D0806' } = {}) => { const a = ancestor(player, { pose, size, silhouette: color }); a.classList.add('ttw-shadow'); a.style.opacity = 0.6; return a; };

// ---------- disasters ----------
export const DISASTERS = {
  flood: { name: 'Flood', kind: 'loss', effect: 'Washes away the lowest 30 percent of the lines.', short: 'Lowest 30% washed away', color: '#54788A' },
  frost: { name: 'Bitter Frost', kind: 'loss', effect: 'Flakes off the top 25 percent of the lines.', short: 'Top 25% flaked off', color: '#8FB9C6' },
  rockfall: { name: 'Rockfall', kind: 'loss', effect: 'Punches a hole in the middle.', short: 'Hole in the middle', color: '#A5623A' },
  sandstorm: { name: 'Sandstorm', kind: 'loss', effect: 'Buries every dot and the shortest line or two.', short: 'Dots and short lines gone', color: '#D9A85B' },
  earthquake: { name: 'Earthquake', kind: 'move', effect: 'Splits it down the middle and drops the right half.', short: 'Right half dropped', color: '#B5422A' },
  landslide: { name: 'Landslide', kind: 'move', effect: 'Tips it a quarter turn to the right.', short: 'A quarter turn right', color: '#7E8A4C' },
  glacier: { name: 'Glacier', kind: 'move', effect: 'Squashes it to half its height.', short: 'Squashed to half height', color: '#6FA8BC' },
  restorer: { name: 'Clumsy Restorer', kind: 'meddler', effect: 'Redraws every stroke with 3 straight lines.', short: 'Each stroke: 3 straight lines', color: '#C98A3C' },
  descendant: { name: 'Proud Descendant', kind: 'meddler', effect: 'Adds a smiling face, to help.', short: 'A smiling face added', color: '#E0A030' },
  shepherd: { name: 'Bored Shepherd', kind: 'meddler', effect: 'Adds four little legs.', short: 'Four little legs added', color: '#6E8B5A' },
};
const KEYS = Object.keys(DISASTERS);
const key = (id) => { if (typeof id === 'number') return KEYS[(id - 1 + 10) % 10]; const s = String(id && id.id ? id.id : id).toLowerCase().replace(/[^a-z]/g, ''); return KEYS.find((k) => s === k || s.includes(k)) || (s.includes('quake') ? 'earthquake' : s.includes('sand') ? 'sandstorm' : s.includes('rock') ? 'rockfall' : s.includes('restor') ? 'restorer' : 'flood'); };
export const disasterKey = key;
// Bold one-colour icons in a 48 box
const ICONS = {
  cloak: 'M24 4C18 4 15 8 15 12C8 15 5 26 4 42L12 38L17 43L24 38L31 43L36 38L44 42C43 26 40 15 33 12C33 8 30 4 24 4ZM24 9C27 9 28.5 11 28 13C26 15 22 15 20 13C19.5 11 21 9 24 9ZM22 20H26V32H22Z',
  memory: 'M24 3C33 14 38 21 38 29A14 14 0 0 1 10 29C10 21 15 14 24 3ZM16 29Q20 21 24 28T32 26L33 30Q28 36 23 31T17 33Z',
  torch: 'M24 2C32 10 33 15 30 21H18C14 15 20 12 24 2ZM16 23H32L30 30H18ZM20 32H28L26 46H22Z', flame: 'M25 2C27 12 39 18 38 31C37 40 31 46 24 46C16 46 10 40 10 32C10 25 15 22 16 14C20 17 21 20 21 23C25 18 26 10 25 2ZM24 28C20 33 18 35 18 38A6 5 0 0 0 30 38C30 35 27 32 24 28Z',
  hand: 'M12 27L9 14Q8 10 11 9.5T15 13L17 21L17.5 7Q18 3 21 3T24 7L24.5 20L28 8Q29 4 32 5T34 10L31 23L35 16Q37 13 39.5 14.5T40 19L36 31Q35 46 24 46Q15 46 12 38L5 29Q3 26 6 24T11 26Z',
  tick: 'M5 26L13 18L20 26L36 7L44 14L21 41Z', cross: 'M10 4L24 17L38 4L45 11L31 24L45 38L38 45L24 31L10 45L3 38L17 24L3 11Z', undo: 'M20 5V14C36 14 44 24 42 42C38 32 32 27 20 27V37L4 21Z', eye: 'M2 24Q24 2 46 24Q24 46 2 24ZM24 14A10 10 0 1 0 24.100 14ZM24 20A4 4 0 1 1 23.900 20Z',
};
const glyph = (k, c) => {
  const s = (d, w = 5) => L(d, c, w), f = (d) => P(d, c, { 'fill-rule': 'evenodd' });
  switch (k) {
    case 'flood': return G({}, s('M4 18q5 -7 10 0t10 0t10 0t10 0M4 30q5 -7 10 0t10 0t10 0t10 0M4 42q5 -7 10 0t10 0t10 0t10 0'), f('M24 2q6 8 0 10q-6 -2 0 -10Z'));
    case 'frost': return s('M24 4V44M7 14L41 34M41 14L7 34M18 7l6 6l6 -6M18 41l6 -6l6 6M6 21l8 -3l-2 -8M42 27l-8 3l2 8M42 21l-8 -3l2 -8M6 27l8 3l-2 8', 4);
    case 'rockfall': return G({}, f('M15 22L22 14L34 16L41 26L37 38L24 43L12 35Z'), s('M10 4V12M22 3V9M34 3V10', 4.5));
    case 'sandstorm': return s('M4 12H30Q38 12 38 7T31 3M4 22H38Q45 22 45 28T38 33M8 32H26Q33 32 33 38T26 44M4 42H15');
    case 'earthquake': return G({}, f('M4 10H22L17 19L25 25L19 40H4Z'), f('M28 14H44V46H25L31 28L23 22Z'));
    case 'landslide': return G({}, f('M2 46V22L46 46Z'), at(28, 17, 1, 28, h('rect', { x: -9, y: -9, width: 18, height: 18, rx: 3, fill: c })), s('M37 4q9 4 7 14m-5 -4l5 5l4 -6', 3.6));
    case 'glacier': return G({}, f('M3 26L12 8L20 16L28 4L37 14L45 26Z'), f('M10 36H38Q42 36 42 40T38 45H10Q6 45 6 40T10 36Z'), s('M16 29v3M32 29v3', 4));
    case 'restorer': return G({}, at(24, 24, 1, -45, P('M-24 -8H24V8H-24ZM-18 -8V-1H-15V-8ZM-9 -8V1H-6V-8ZM0 -8V-1H3V-8ZM9 -8V1H12V-8ZM18 -8V-1H21V-8Z', c, { 'fill-rule': 'evenodd' })));
    case 'descendant': return G({}, s('M24 4A20 20 0 1 1 23.900 4Z', 4.5), s('M17 16v5M31 16v5', 5.5), s('M13 28Q24 41 35 28', 5));
    case 'shepherd': return G({}, s('M12 45L20 17Q17 4 28 4T37 15Q36 21 30 20'), s('M26 45V38h4M33 45V38M40 45V38', 4), f('M23 30Q23 26 27 27Q29 23 33 26Q38 23 40 27Q45 27 44 32Q43 38 36 37H28Q23 37 23 30Z'));
    case 'hush': return G({}, s('M8 21Q16 13 24 19Q32 13 40 21Q32 31 24 30Q16 31 8 21Z', 4), P('M20 10Q24 5 28 10V34Q38 33 38 45H14Q14 37 20 34Z', c));
    case 'beg': return f('M23 4C18 14 15 22 11 28L3 36L13 46L21 38C23 34 23 20 23 4ZM25 4C30 14 33 22 37 28L45 36L35 46L27 38C25 34 25 20 25 4Z');
    case 'restart': return G({}, s('M39 14A18 18 0 1 0 42 26'), f('M44 3V20H28Z'));
    case 'chisel': return G({}, at(24, 24, 1, 45, P('M-6 -24H6V-6H-6ZM-4 -3H4V14L6 24H-6L-4 14Z', c)));
    case 'museum': return f('M24 3L45 15V19H3V15ZM8 22H14V37H8ZM21 22H27V37H21ZM34 22H40V37H34ZM3 40H45V45H3Z');
    case 'hold': return G({}, f('M20 46Q9 38 9 28Q13 26 16 30V14Q16 11 19 11T22 14V24L36 27Q40 28 39 33L36 46Z'), s('M10 14A10 10 0 0 1 28 12', 4));
    default: return P(ICONS[k] || ICONS.flame, c, { 'fill-rule': 'evenodd' });
  }
};
export const icon = (name, { size = 32, color = 'currentColor' } = {}) => svg(`ttw-icon ttw-icon-${name}`, '0 0 48 48', size, {}, glyph(DISASTERS[name] ? name : name in ICONS || ['hush', 'beg', 'restart', 'chisel', 'museum', 'hold'].includes(name) ? name : key(name), color));

// Little stone used inside pictures: x,y is the middle of its foot
const horseD = (dead = 0) => SAMPLE_HORSE.slice(0, 7 - dead).map((s) => strokePath(s)).join('');
const mini = (x, y, s, rot = 0, { squash = 1, art = horseD(), extra, tone = ['#D8C19C', '#8A6D50', '#F3E3C2'] } = {}) => G({ transform: `translate(${x} ${y}) rotate(${rot}) scale(${s} ${s * squash})` }, P('M-50 0C-54 -40 -52 -84 -34 -98C-10 -110 24 -108 38 -98C54 -84 54 -36 50 0Z', tone[1], { transform: 'translate(5 3)' }), P('M-50 0C-54 -40 -52 -84 -34 -98C-10 -110 24 -108 38 -98C54 -84 54 -36 50 0Z', tone[0]), L('M-48 -20C-50 -60 -46 -86 -32 -94C-14 -103 16 -103 30 -97', tone[2], 4), G({ transform: 'translate(-41 -95) scale(.082)' }, L(art, '#4A3626', 62)), extra);
const sheep = (x, y, s, legs = 4) => at(x, y, s, 0, L([-18, -8, 8, 18].slice(0, legs).map((a) => `M${a} -8V13`).join(''), '#4A3626', 5.5), P('M-28 -20C-34 -34 -18 -42 -10 -36C-4 -46 12 -44 14 -36C26 -40 34 -28 27 -19C32 -8 20 -2 12 -6C4 1 -8 1 -13 -5C-24 0 -34 -8 -28 -20Z', '#F4EADB'), P('M-20 -8C-8 0 14 0 26 -14C30 -4 18 -1 12 -6C4 1 -8 1 -13 -5Z', '#B7A488'), L('M-14 -26q5 -6 9 0M4 -28q5 -6 9 0M-4 -16q5 -6 9 0', '#CDBB9E', 2.6), P('M-40 -28C-44 -20 -40 -8 -33 -9C-25 -9 -23 -22 -26 -30Z', '#2A1D17'), P('M-28 -30l9 -3l-4 8Z', '#2A1D17'), C(-35, -22, 3, '#fff'), C(-35.5, -21.5, 1.4, '#000'), L('M-39 -13l5 1', '#F4EADB', 1.6));
const duck = (x, y, s) => at(x, y, s, 0, P('M-22 -4C-20 10 18 12 24 -8C16 -4 10 -8 6 -8C10 -20 2 -30 -8 -28C-18 -26 -20 -14 -14 -8C-18 -8 -22 -8 -22 -4Z', PAL.yellow), P('M-20 0C-10 10 18 10 24 -8C22 14 -16 16 -20 0Z', '#D98A22'), P('M-17 -20L-28 -16L-16 -13Z', PAL.ember), C(-9, -20, 2.4, '#1A0F0A'));
const mammoth = (x, y, s, c = ['#7C5138', '#54331F', '#A87650']) => at(x, y, s, 0, P('M-60 0C-66 -40 -58 -72 -20 -78C0 -96 34 -92 44 -70C60 -60 62 -30 58 0L42 0L40 -22L18 -20L16 0L-14 0L-16 -20L-38 -22L-40 0Z', c[0]), P('M44 -70C60 -60 62 -30 58 0L42 0L40 -22L18 -20C34 -34 44 -46 44 -70Z', c[1]), L('M-34 -66C-10 -82 20 -84 34 -76', c[2], 6), P('M-52 -52C-76 -50 -80 -20 -72 4C-70 12 -84 14 -86 6L-92 8C-90 24 -64 24 -62 8C-62 -10 -60 -20 -48 -24Z', c[0]), L('M-58 -22C-72 -10 -92 -14 -98 -34', '#FFF6E2', 7), C(-44, -52, 4, '#fff'), C(-45, -51, 2, '#000'), L('M-50 -62l12 -2', c[1], 5), P('M-34 -64C-14 -60 -12 -34 -28 -28C-38 -36 -40 -52 -34 -64Z', c[1]));
const wave = (y, a, n, w, fill, ht = 300) => { let d = `M0 ${y}`; const s = w / n; for (let i = 0; i < n; i++) d += `c${f1(s * 0.3)} ${-a} ${f1(s * 0.6)} ${-a} ${f1(s * 0.62)} ${f1(-a * 0.2)}c${f1(-s * 0.06)} ${f1(a * 0.5)} ${f1(s * 0.2)} ${f1(a * 0.3)} ${f1(s * 0.38)} ${f1(a * 0.2)}`; return P(d + `V${y + ht}H0Z`, fill); };
const child = (x, y, s) => at(x, y, s, 0, L('M-9 -14L-11 0M8 -14L10 0', '#C98253', 8), P('M-20 -12C-22 -40 -14 -54 0 -56C14 -54 22 -40 20 -12Z', '#D9573F'), P('M4 -54C16 -50 22 -36 20 -12L6 -12Z', '#7A2E2B', { opacity: 0.6 }), C(0, -72, 20, '#E0A077'), P('M-20 -74C-22 -98 20 -100 20 -72C10 -84 -6 -86 -20 -74Z', '#6B4029'), L('M0 -92q4 -12 10 -8', '#6B4029', 4), C(5, -72, 2.6, '#1A0F0A'), C(-7, -72, 2.6, '#1A0F0A'), P('M-8 -64Q0 -54 9 -64Z', '#4C1410'), C(-12, -64, 3.5, '#D9573F', { opacity: 0.45 }), L('M14 -44L34 -66', '#E0A077', 7), at(38, -70, 1, 45, h('rect', { x: -3, y: -22, width: 6, height: 26, fill: '#E9E4DA' }), h('rect', { x: -4, y: 0, width: 8, height: 13, rx: 2, fill: '#A36B3E' })), C(-6, -36, 7, PAL.gold, { stroke: '#7A4508', 'stroke-width': 1.6 }), T(-6, -33, '1', 9, '#7A4508', { weight: 900 }));
// Ten little pictures, 260 by 200
const SCENE = {
  flood: () => [P('M0 0H260V200H0Z', '#22384A'), P('M0 0H260V60C200 90 60 30 0 74Z', '#17283A'), L('M30 8l-10 26M74 0l-12 34M120 12l-10 26M166 2l-12 32M210 14l-10 28M244 0l-10 28M50 50l-7 20M186 48l-8 22', '#8FB3C2', 3, { opacity: 0.6 }), wave(112, 20, 4, 260, '#3C5E70', 120), mini(124, 176, 1.24, -7), wave(140, 24, 3, 260, '#54788A', 100), L('M8 138c14 -18 38 -20 48 -6M94 138c14 -18 38 -20 48 -6M182 138c14 -18 38 -20 48 -6', '#DCEBEA', 4), duck(208, 138, 1.05), wave(170, 16, 5, 260, '#2C4A5C', 60), L('M20 184h40M130 188h60', '#7FA3B2', 4)],
  frost: () => [P('M0 0H260V200H0Z', '#5F8CA0'), P('M0 110C60 80 120 130 180 96C220 80 240 96 260 90V200H0Z', '#8FB9C6'), P('M0 160C70 140 180 170 260 150V200H0Z', '#EAF4F2'), mini(132, 172, 1.24, 0, { tone: ['#C8C6BC', '#7F8788', '#F4F6F0'], extra: G({}, P('M-47 -62C-52 -84 -44 -100 -20 -104C10 -110 46 -104 50 -72L42 -58L36 -76L27 -54L18 -78L8 -60L-2 -80L-12 -56L-22 -78L-32 -58L-38 -72Z', '#F2FAF8')) }), P('M0 0H260V22L248 60L238 24L222 88L208 26L192 52L178 22L160 74L146 24L128 44L114 22L98 82L84 24L66 56L52 22L34 96L20 26L8 54L0 28Z', '#DCEFF2'), P('M0 0H260V12L238 20L222 60L212 16L160 54L146 12L98 60L86 14L34 70L22 14L0 20Z', '#fff', { opacity: 0.75 }), at(40, 174, 0.9, 0, E(0, -24, 20, 27, '#1E2A33'), E(2, -20, 13, 21, '#F4F6F0'), P('M-20 -30L-30 -8L-18 -14ZM20 -30L30 -8L18 -14Z', '#1E2A33'), C(-6, -40, 3, '#fff'), C(6, -40, 3, '#fff'), C(-5, -40, 1.5, '#000'), C(7, -40, 1.5, '#000'), P('M-4 -36H6L1 -29Z', PAL.flame), P('M-18 -30H20V-22H-18Z', '#D9573F'), P('M10 -24H19V-6H10Z', '#B5422A'), P('M-14 2H-2V6H-16ZM4 2H16V6H4Z', PAL.flame)), L('M196 118l0 20M187 123l18 10M205 123l-18 10', '#fff', 3)],
  rockfall: () => [P('M0 0H260V200H0Z', '#7A3E24'), P('M0 200V0H110L92 40L118 78L84 120L100 160L70 200Z', '#4A2416'), L('M108 2L90 40L116 78L82 120', '#C8702B', 5), C(200, 50, 30, '#F0A34A', { opacity: 0.6 }), P('M0 176C80 162 180 168 260 172V200H0Z', '#3A1C12'), mini(172, 182, 1, 9, { art: horseD(4) }), P('M130 60L160 42L196 54L208 88L186 116L148 112L128 92Z', '#5E4532'), P('M130 60L160 42L168 72L128 92Z', '#B89B78'), P('M160 42L196 54L168 72Z', '#8A6D50'), P('M168 72L186 116L148 112L128 92Z', '#4A3626'), L('M142 30V8M168 28V2M192 38V14', PAL.bone, 5), P('M108 180C100 164 118 150 130 158C132 144 152 144 154 156C150 172 130 184 108 180ZM240 182C250 166 236 150 222 160C216 150 202 156 206 168C212 182 228 186 240 182Z', '#D9B48C'), at(52, 62, 1, 0, P('M-24 4C-26 -14 -10 -20 8 -18L16 -32L20 -20L30 -14L22 -8L18 4L16 24L10 24L8 8L-12 8L-14 24L-20 24Z', '#F4EADB'), L('M16 -30C10 -42 2 -42 0 -38M20 -28C18 -40 10 -46 6 -44', '#8A6D50', 4), C(19, -19, 2.2, '#000'), L('M26 -9l2 9', '#F4EADB', 4))],
  sandstorm: () => [P('M0 0H260V200H0Z', '#B9772F'), C(196, 52, 26, '#FFE1A0', { opacity: 0.75 }), P('M0 50C70 20 150 70 260 30V80C160 120 70 60 0 100Z', '#D9A85B'), P('M0 96C80 70 170 130 260 84V120C180 160 80 110 0 140Z', '#C98A3C'), mini(136, 196, 1.2, -10), L('M-4 34C60 10 110 54 170 30S238 40 230 54S204 58 208 46M0 84C70 60 130 110 210 80S262 96 246 106M10 124C60 104 110 146 170 122', '#FFE9BE', 6, { opacity: 0.9 }), P('M0 162C50 122 100 170 150 152C200 134 230 160 260 146V200H0Z', '#E8BE74'), P('M0 184C60 160 120 192 180 172C220 162 240 172 260 170V200H0Z', '#C98A3C'), at(44, 160, 1, -14, h('rect', { x: -3, y: -58, width: 6, height: 58, fill: '#6B4029' }), P('M-12 -10H12V8Q0 24 -12 8Z', '#6A6660'), L('M-9 -58H9', '#6B4029', 6)), L('M208 62q8 -8 14 0M222 62q7 -8 14 0', '#5A3417', 3)],
  earthquake: () => [P('M0 0H260V200H0Z', '#6E2A1A'), P('M0 40L60 20L120 46L190 16L260 44V200H0Z', '#8C3A22'), P('M0 150L118 146L104 166L126 178L112 200H0Z', '#C0673A'), P('M140 160L260 164V200H128L144 182L126 170Z', '#94482A'), P('M118 146L104 166L126 178L112 200H130L146 182L128 168L142 158Z', '#1A0806'), G({ transform: 'translate(0 -4)' }, P('M62 152C58 108 62 62 80 50C96 42 116 42 128 44L116 74L136 98L118 124L126 152Z', '#D8C19C'), L('M64 140C62 100 66 66 82 54', '#F3E3C2', 5), L('M82 104C94 98 106 102 118 100M82 104C80 118 90 124 116 122', '#4A3626', 6)), at(12, 24, 1, 5, P('M134 44C160 42 182 46 190 58C202 84 198 120 196 152L130 152L122 124L142 98L120 74Z', '#B89B78'), L('M144 98C160 94 164 76 170 66C180 74 184 80 178 86C168 88 166 104 160 118', '#4A3626', 6), L('M136 48L124 74', '#F3E3C2', 4)), L('M20 120l-10 14M34 112l-4 18M236 118l12 14M224 108l4 18', PAL.bone, 5), at(222, 60, 0.9, -12, E(0, 0, 18, 14, '#F4EADB'), C(-18, -14, 8, '#F4EADB'), P('M-27 -14L-36 -11L-26 -8Z', PAL.flame), P('M-22 -22q3 -8 7 -1q5 -5 5 3Z', '#D9573F'), C(-20, -16, 1.8, '#000'), P('M10 -8L34 -18L22 6Z', '#D8C19C'), L('M-6 14l-8 14M6 14l10 13', PAL.flame, 3.5), P('M-6 -6Q8 -18 12 0Z', '#CDBB9E'))],
  landslide: () => [P('M0 0H260V200H0Z', '#8A8452'), C(56, 46, 20, '#F0CF86', { opacity: 0.8 }), P('M0 30L40 44L96 80L170 130L260 168V200H0Z', '#4F5B2F'), P('M0 30L40 44L96 80L170 130L260 168L250 172L160 142L88 96L36 60L0 48Z', '#93A05A'), at(132, 98, 1, 24, G({}, mini(0, 0, 1.08, 90))), P('M20 86L40 66L62 78L58 100L34 106ZM84 122L98 108L116 116L112 134L92 138ZM138 170L148 158L166 162L166 178L146 182ZM54 146L64 136L78 144L74 156L60 158Z', '#5E4532'), P('M20 86L40 66L44 84L34 106ZM84 122L98 108L100 122L92 138ZM54 146L64 136L66 146L60 158Z', '#B89B78'), at(196, 184, 1, 38, h('rect', { x: -4, y: -30, width: 8, height: 32, fill: '#5E3A22' }), P('M0 -76L22 -26H-22Z', '#33421F'), P('M0 -76L-22 -26H-6Z', '#6E7A45')), L('M128 26C158 6 196 14 206 48M193 40L207 52L217 37', PAL.bone, 7)],
  glacier: () => [P('M0 0H260V200H0Z', '#274A60'), P('M0 78L40 48L70 66L112 34L150 60L190 30L232 58L260 46V120H0Z', '#4F7F95'), P('M0 200V164H260V200Z', '#1E3444'), mini(130, 176, 1.3, 0, { squash: 0.42 }), P('M10 128L30 24L78 40L120 12L176 34L214 14L250 128L236 122L222 134L204 124L184 134L160 122L132 134L104 122L78 134L54 122L32 134Z', '#A9D3DE', { opacity: 0.94 }), P('M30 24L78 40L66 122L54 122L32 134L10 128Z', '#E4F4F4', { opacity: 0.9 }), P('M176 34L214 14L250 128L236 122L222 134L200 124Z', '#6FA8BC'), at(142, 112, 0.68, 0, mammoth(0, 0, 1, ['#587A88', '#40616F', '#86AAB6'])), L('M96 40l10 24M112 34l4 12M200 50l8 26', '#fff', 4), L('M18 148l-8 14M242 148l8 14', PAL.bone, 4)],
  restorer: () => [P('M0 0H260V200H0Z', '#7F5A3A'), P('M0 0H260V46H0Z', '#5E3F28'), P('M0 168H260V200H0Z', '#3E281B'), mini(182, 176, 1.24, 0, { art: 'M190 470L640 430L760 190L910 290L750 420L420 640L190 470M240 640L215 860M330 640L350 860M600 640L590 860M700 640L735 860' }), at(70, 182, 1, 0, L('M-12 -20L-14 0M12 -20L14 0', '#3A2A3A', 12), P('M-32 -16C-34 -66 -22 -88 0 -90C22 -88 34 -66 32 -16Z', '#E9DDC4'), P('M8 -88C28 -82 34 -60 32 -16H12Z', '#A98F70'), C(-10, -40, 5, '#54788A'), C(6, -28, 4, '#D9573F'), C(12, -52, 4, PAL.yellow), C(0, -112, 24, '#E0A077'), P('M-24 -114C-28 -146 26 -146 24 -112L14 -122H-14Z', '#5A5450'), P('M-28 -130C-20 -152 22 -156 32 -134C16 -128 -10 -126 -28 -130Z', '#7A2E2B'), C(-7, -110, 8, '#fff', { stroke: '#2A1D17', 'stroke-width': 2.6 }), C(13, -110, 8, '#fff', { stroke: '#2A1D17', 'stroke-width': 2.6 }), C(-5, -109, 2.4, '#000'), C(11, -111, 2.4, '#000'), P('M0 -106Q12 -98 4 -94Q-4 -94 0 -106Z', '#F9C79C'), L('M-2 -88Q6 -90 10 -86', '#4C1410', 2.6), L('M24 -66L62 -78', '#E9DDC4', 13), C(66, -80, 8, '#E0A077')), at(150, 98, 1, -28, h('rect', { x: -56, y: -9, width: 112, height: 18, rx: 2, fill: PAL.yellow, stroke: '#7A4508', 'stroke-width': 2 }), L('M-46 -9v8M-34 -9v12M-22 -9v8M-10 -9v12M2 -9v8M14 -9v12M26 -9v8M38 -9v12', '#7A4508', 2.6)), at(20, 186, 1, 0, P('M-14 -22H14L10 0H-10Z', '#77706A'), E(0, -22, 14, 4, '#F4EADB'), L('M6 -22L12 -46', '#A36B3E', 4))],
  descendant: () => [P('M0 0H260V200H0Z', '#C0762C'), P('M0 0H260V70C180 100 80 60 0 90Z', '#D9953F'), P('M0 170H260V200H0Z', '#5E3118'), mini(172, 178, 1.4, 0, { extra: G({}, L('M-12 -68v8M4 -68v8M-19 -47Q-4 -30 11 -47', '#8A2A14', 5)) }), child(72, 182, 1.28), L('M116 60l-8 -10M128 52l-2 -13M140 56l7 -10', '#FFF1C9', 4), L('M20 26l0 0M40 40l0 0M226 24l0 0M240 46l0 0M206 30l0 0', '#FFF1C9', 7), T(30, 152, '', 10, '#000')],
  shepherd: () => [P('M0 0H260V200H0Z', '#5E7A66'), C(206, 42, 20, '#F0CF86'), P('M0 104C60 70 130 110 260 80V200H0Z', '#7E9558'), P('M0 158C80 136 180 160 260 146V200H0Z', '#556A3C'), mini(132, 158, 1.12, 0, { art: horseD(4), extra: G({}, L('M-28 -10V14h8M-8 -10V14h8M12 -10V14h8M32 -10V14h8', '#2E1D13', 6.5)) }), at(48, 182, 1.1, 0, P('M-22 0C-26 -50 -16 -72 0 -74C16 -72 26 -50 22 0Z', '#8A5A38'), P('M4 -73C18 -68 26 -46 22 0H8Z', '#4E301D'), C(0, -88, 17, '#C98253'), P('M-34 -94C-20 -104 20 -104 34 -94C20 -90 -20 -90 -34 -94Z', '#D9A85B'), P('M-16 -98C-14 -118 14 -118 16 -98Z', '#B9772F'), L('M-10 -86h6M4 -86h6', '#1A0F0A', 2.6), E(1, -77, 4, 3, '#4C1410'), L('M30 0V-98Q30 -118 42 -118T52 -102', '#E2C08A', 5.5), L('M14 -50L30 -46', '#C98253', 8)), sheep(212, 180, 0.98)],
};
export function disasterPicture(id, { size } = {}) { const c = uid('sc'); return svg('ttw-picture', '0 0 260 200', size, {}, h('defs', {}, h('clipPath', { id: c }, h('rect', { width: 260, height: 200, rx: 10 }))), G({ 'clip-path': `url(#${c})` }, SCENE[key(id)]())); }
const KIND = { loss: ['Loss', '#7A2E2B'], move: ['Shift', '#2C4A5C'], meddler: ['Meddler', '#8A5A12'] };
// A tall tablet, 300 by 440. state: up, down, spent; slot is the number on the back
export function disasterTablet(id, { size, state = 'up', slot = 1 } = {}) {
  const seed = 60 + slot, pts = boulder(6, 6, 288, 416, [46, 30, 24, 38], seed, 4, 40), body = (tone) => block(pts, [6, 6, 288, 416], { tone, thick: 13, bevel: 5, seed, speck: 150, size: 2.6, cracks: 3 });
  if (state === 'down' || id == null) return svg('ttw-tablet is-down', '0 0 300 440', size, {}, body('dark'), L(smooth(boulder(26, 26, 248, 374, [36, 24, 18, 30], seed, 3, 50)), '#8A5A34', 4, { opacity: 0.8 }), G({ opacity: 0.9 }, L('M150 96C214 96 236 150 222 200C208 252 150 262 118 232C92 204 104 160 142 158C176 156 186 192 164 206', PAL.ochre, 13)), L('M70 74l12 16M230 74l-12 16M58 330l16 -10M242 330l-16 -10M150 56v14', PAL.ochre, 7), letters(String(slot), { size: 66, tone: 'bone', weight: 1.1, x: 150, y: 306, anchor: 'middle' }).el);
  const k = key(id), d = DISASTERS[k], lines = wrap(d.effect, 20), name = d.name, two = name.split(' '), c = uid('tp'), frame = smooth(boulder(22, 22, 256, 198, [34, 22, 12, 16], seed + 1, 2.5, 44));
  return svg(`ttw-tablet is-${state} is-${d.kind}`, '0 0 300 440', size, { role: 'img', 'aria-label': `${name}. ${d.effect}` }, body(state === 'spent' ? 'cold' : 'sand'), h('defs', {}, h('clipPath', { id: c }, P(frame))), P(frame, '#F3E3C2', { transform: 'translate(3 4)' }), G({ 'clip-path': `url(#${c})` }, at(20, 20, 1, 0, SCENE[k]()), L(frame, '#24160E', 9, { opacity: 0.55 })), L(frame, '#4A3626', 3.5),
    two.length > 1 ? [letters(two[0], { size: 29, max: 244, x: 150, y: 233, anchor: 'middle', weight: 1.12 }).el, letters(two[1], { size: 29, max: 244, x: 150, y: 269, anchor: 'middle', weight: 1.12 }).el] : letters(name, { size: 38, max: 246, x: 150, y: 240, anchor: 'middle', weight: 1.12 }).el,
    lines.map((l, i) => T(150, (two.length > 1 ? 334 : 318) + (3 - lines.length) * 10 + i * 32, l, 27, PAL.ink, { weight: 700 })), at(258, 44, 1, 0, C(2, 3, 21, '#1A0D0A', { opacity: 0.5 }), C(0, 0, 21, KIND[d.kind][1], { stroke: PAL.bone, 'stroke-width': 3 }), G({ transform: 'translate(-13 -13) scale(.54)' }, glyph(k, PAL.bone))));
}
// Small hanging tablet for the strip and the list of suffered damage: icon only, or icon with a few words
export function disasterChip(id, { size = 96, state = 'up', slot = 1 } = {}) {
  const seed = 80 + slot, down = state === 'down' || id == null, pts = boulder(4, 14, 92, 80, [22, 16, 14, 20], seed, 2, 22);
  return svg(`ttw-chip is-${state}`, '0 0 100 104', size, {}, L('M34 18V0M66 18V0', '#A98860', 4), block(pts, [4, 14, 92, 80], { tone: down ? 'dark' : state === 'spent' ? 'cold' : state === 'now' ? 'warm' : 'sand', thick: 6, bevel: 2.4, seed, speck: 34, size: 1.8 }), down ? letters(String(slot), { size: 36, tone: 'bone', x: 50, y: 36, anchor: 'middle' }).el : G({ transform: 'translate(20 24) scale(1.25)' }, G({ transform: 'translate(1.2 1.4)', opacity: 0.8 }, glyph(key(id), '#F3E3C2')), glyph(key(id), state === 'spent' ? '#33302E' : '#3A2417')));
}
const bigHand = (skin, sleeve, tool) => G({}, P('M-30 10C-30 90 -44 160 -60 260L80 260C74 160 66 90 62 10Z', sleeve), P('M36 10H62C66 90 74 160 80 260H52C50 160 46 90 36 10Z', '#000', { opacity: 0.25 }), P('M-46 -70C-56 -20 -46 34 -24 46H58C80 26 84 -30 72 -72Z', skin[0]), P('M40 -74L72 -72C84 -30 80 26 58 46H30C56 20 58 -30 40 -74Z', skin[1], { opacity: 0.7 }), tool, [-46, -14, 18, 48].map((x, i) => G({}, h('rect', { x: x - 4, y: -92 + (i === 3 ? 10 : 0), width: 32, height: 66, rx: 15, fill: skin[0], stroke: skin[1], 'stroke-width': 3 }), L(`M${x + 6} ${-76 + (i === 3 ? 10 : 0)}h10`, skin[2], 5))), P('M-44 -20C-70 -34 -80 -4 -58 10C-36 26 0 26 14 8C24 -8 0 -16 -12 -8C-24 -2 -34 -8 -44 -20Z', skin[0], { stroke: skin[1], 'stroke-width': 3 }));
const rock = (x, y, s, r = 0) => at(x, y, s, r, P('M-60 -14L-34 -52L14 -60L54 -34L62 10L32 48L-22 54L-56 28Z', '#5E4532'), P('M-60 -14L-34 -52L14 -60L0 -20L-26 6Z', '#C9A983'), P('M14 -60L54 -34L62 10L0 -20Z', '#8A6D50'), P('M0 -20L62 10L32 48L-22 54L-26 6Z', '#4A3626'), P('M-26 6L-22 54L-56 28L-60 -14Z', '#74573F'));
const puff = (x, y, s, c = '#D9B48C', o = 0.85) => at(x, y, s, 0, P('M-70 20C-92 -10 -60 -36 -40 -26C-34 -56 10 -58 20 -30C44 -46 80 -22 66 4C90 20 60 40 40 30C20 46 -20 44 -34 30C-48 38 -62 34 -70 20Z', c, { opacity: o }), P('M-44 -8C-34 -30 0 -36 14 -18', 'none', { stroke: '#FFF1C9', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.5 }));
// The strike itself: a see-through layer to lay over the row of stones or over the open stone
export function disasterFx(id, { w = 1440, h: ht = 848, seed = 4, stone = null } = {}) {
  if (stone != null) { w = 1180; ht = 1230; }
  const full = [w, ht], unit = w / (stone != null ? 600 : 800); w /= unit; ht /= unit; // drawn small, then enlarged
  const k = key(id), r = rng(seed), many = (n, f) => Array.from({ length: n }, (_, i) => f(i / n, i)), kid = (...a) => a;
  const parts = {
    flood: () => kid(G({ class: 'ttw-fx-a' }, G({ opacity: 0.82 }, wave(ht * 0.4, 46, 5, w, '#6E93A3', ht)), duck(w * 0.72, ht * 0.44, 2.2), G({ opacity: 0.88 }, wave(ht * 0.54, 52, 4, w, '#54788A', ht)), L(many(4, (t) => `M${f1(w * t + 14)} ${f1(ht * 0.52)}c${w * 0.05} -34 ${w * 0.11} -36 ${w * 0.14} -14`).join(''), '#E4F0EE', 8), G({ opacity: 0.94 }, wave(ht * 0.74, 40, 6, w, '#2C4A5C', ht)), many(16, () => C(f1(r() * w), f1(ht * (0.6 + r() * 0.36)), f1(4 + r() * 8), 'none', { stroke: '#A9C8D2', 'stroke-width': 3 })))),
    frost: () => kid(G({ class: 'ttw-fx-a' }, P(`M0 0H${w}V${ht * 0.24}` + many(14, (t, i) => `L${f1(w - w * (t + 0.035))} ${f1(ht * (0.4 + r() * 0.34))}L${f1(w - w * (t + 0.0714))} ${f1(ht * (0.2 + r() * 0.07))}`).join('') + 'Z', '#BFD9E0', { opacity: 0.88 }), P(`M0 0H${w}V${ht * 0.1}` + many(14, (t) => `L${f1(w - w * (t + 0.03))} ${f1(ht * (0.2 + r() * 0.24))}L${f1(w - w * (t + 0.0714))} ${f1(ht * 0.12)}`).join('') + 'Z', '#fff', { opacity: 0.8 })), many(9, () => at(r() * w, ht * (0.45 + r() * 0.5), 0.7 + r() * 0.8, r() * 60, L('M0 -24V24M-21 -12L21 12M21 -12L-21 12M-7 -20l7 7l7 -7M-7 20l7 -7l7 7', '#F2FAF8', 4)))),
    rockfall: () => kid(G({ class: 'ttw-fx-a' }, [[0.12, 0.42, 1], [0.37, 0.24, 1.5], [0.62, 0.5, 1.15], [0.87, 0.3, 1.35], [0.5, 0.74, 0.6], [0.25, 0.8, 0.5]].map(([x, y, s], i) => G({}, L(`M${f1(w * x - 26 * s)} ${f1(ht * y - 74 * s)}v${-60 * s}M${f1(w * x + 22 * s)} ${f1(ht * y - 74 * s)}v${-90 * s}`, PAL.bone, 7, { opacity: 0.55 }), rock(w * x, ht * y, s, i * 40)))), G({ class: 'ttw-fx-b' }, many(7, (t) => puff(w * (t + 0.07), ht * (0.92 + r() * 0.05), 1 + r() * 0.7)))),
    sandstorm: () => kid(h('rect', { width: w, height: ht, fill: '#D9A85B', opacity: 0.34 }), G({ class: 'ttw-fx-a' }, many(7, (t, i) => { const y = ht * (0.08 + t * 0.92); const a = w * (0.28 + (i * 37 % 5) * 0.09), b = w * (1.3 + (i * 23 % 5) * 0.09); return P(`M${f1(-a)} ${f1(y + 18)}C${w * 0.1} ${f1(y - 70)} ${w * 0.4} ${f1(y + 60)} ${w * 0.7} ${f1(y - 14)}S${w * 1.1} ${f1(y - 20)} ${f1(b)} ${f1(y + 2)}C${w * 0.95} ${f1(y + 20)} ${w * 0.5} ${f1(y + 98)} ${w * 0.25} ${f1(y + 24)}S${w * -0.1} ${f1(y + 44)} ${f1(-a)} ${f1(y + 18)}Z`, i % 2 ? '#F0CF86' : '#C98A3C', { opacity: 0.68 }); }), L(many(5, (t) => `M${f1(w * (0.1 + t * 0.8))} ${f1(ht * (0.16 + r() * 0.6))}c60 -40 130 -10 110 24c-14 24 -50 12 -40 -8`).join(''), '#FFF1C9', 8, { opacity: 0.9 })), G({ class: 'ttw-fx-b' }, P(`M0 ${ht}V${ht * 0.84}C${w * 0.2} ${ht * 0.7} ${w * 0.4} ${ht * 0.96} ${w * 0.6} ${ht * 0.82}S${w * 0.9} ${ht * 0.76} ${w} ${ht * 0.86}V${ht}Z`, '#E8BE74'))),
    earthquake: () => kid(G({ class: 'ttw-fx-a' }, P(`M${w * 0.48} 0L${w * 0.52} ${ht * 0.16}L${w * 0.46} ${ht * 0.3}L${w * 0.54} ${ht * 0.46}L${w * 0.45} ${ht * 0.62}L${w * 0.53} ${ht * 0.78}L${w * 0.43} ${ht}H${w * 0.55}L${w * 0.6} ${ht * 0.8}L${w * 0.51} ${ht * 0.63}L${w * 0.59} ${ht * 0.45}L${w * 0.5} ${ht * 0.3}L${w * 0.555} ${ht * 0.15}L${w * 0.53} 0Z`, '#0B0504'), L(`M${w * 0.48} 0L${w * 0.52} ${ht * 0.16}L${w * 0.46} ${ht * 0.3}L${w * 0.54} ${ht * 0.46}L${w * 0.45} ${ht * 0.62}L${w * 0.53} ${ht * 0.78}L${w * 0.43} ${ht}`, PAL.flame, 7), L(`M${w * 0.46} ${ht * 0.3}L${w * 0.3} ${ht * 0.38}L${w * 0.22} ${ht * 0.33}L${w * 0.08} ${ht * 0.44}M${w * 0.59} ${ht * 0.45}L${w * 0.72} ${ht * 0.4}L${w * 0.8} ${ht * 0.5}L${w * 0.95} ${ht * 0.44}M${w * 0.45} ${ht * 0.62}L${w * 0.32} ${ht * 0.72}L${w * 0.2} ${ht * 0.7}M${w * 0.53} ${ht * 0.78}L${w * 0.7} ${ht * 0.86}`, '#0B0504', 11)), G({ class: 'ttw-fx-b' }, many(9, () => rock(r() * w, ht * (0.1 + r() * 0.8), 0.24 + r() * 0.26, r() * 90)), puff(w * 0.4, ht * 0.94, 1.3), puff(w * 0.62, ht * 0.95, 1.5))),
    landslide: () => kid(G({ class: 'ttw-fx-a' }, P(`M0 ${ht * 0.2}C${w * 0.2} ${ht * 0.3} ${w * 0.3} ${ht * 0.5} ${w * 0.55} ${ht * 0.62}S${w * 0.9} ${ht * 0.86} ${w} ${ht * 0.88}V${ht}H0Z`, '#5A4128', { opacity: 0.93 }), P(`M0 ${ht * 0.2}C${w * 0.2} ${ht * 0.3} ${w * 0.3} ${ht * 0.5} ${w * 0.55} ${ht * 0.62}S${w * 0.9} ${ht * 0.86} ${w} ${ht * 0.88}L${w} ${ht * 0.92}C${w * 0.8} ${ht * 0.9} ${w * 0.6} ${ht * 0.74} ${w * 0.5} ${ht * 0.7}S${w * 0.2} ${ht * 0.46} 0 ${ht * 0.34}Z`, '#8B9A55'), [[0.1, 0.5, 0.8], [0.26, 0.62, 1], [0.44, 0.76, 0.7], [0.62, 0.84, 0.9], [0.14, 0.84, 0.7], [0.8, 0.92, 0.5], [0.34, 0.9, 0.5]].map(([x, y, s], i) => rock(w * x, ht * y, s, i * 33)), [[0.3, 0.42, 42], [0.7, 0.68, 60]].map(([x, y, a]) => at(w * x, ht * y, 1.5, a, h('rect', { x: -5, y: -34, width: 10, height: 40, fill: '#5E3A22' }), P('M0 -96L28 -30H-28Z', '#33421F'), P('M0 -96L-28 -30H-8Z', '#6E7A45')))), G({ class: 'ttw-fx-b' }, puff(w * 0.55, ht * 0.56, 1.2), puff(w * 0.86, ht * 0.8, 1.4))),
    glacier: () => kid(G({ class: 'ttw-fx-a' }, P(`M0 0H${w}V${ht * 0.5}` + many(12, (t) => `L${f1(w - w * (t + 0.04))} ${f1(ht * (0.56 + r() * 0.07))}L${f1(w - w * (t + 0.0833))} ${f1(ht * 0.5)}`).join('') + 'Z', '#8FC3D2', { opacity: 0.86 }), P(`M0 0H${w * 0.3}L${w * 0.22} ${ht * 0.5}L0 ${ht * 0.52}ZM${w * 0.46} 0H${w * 0.6}L${w * 0.68} ${ht * 0.53}L${w * 0.5} ${ht * 0.5}Z`, '#E4F4F4', { opacity: 0.62 }), P(`M${w * 0.8} 0H${w}V${ht * 0.5}L${w * 0.74} ${ht * 0.54}Z`, '#4F8CA4', { opacity: 0.6 }), mammoth(w * 0.4, ht * 0.44, Math.min(1.9, ht / 250), ['#4C7384', '#365A6A', '#7FA8B6']), L(`M${w * 0.7} ${ht * 0.08}l${w * 0.05} ${ht * 0.12}M${w * 0.76} ${ht * 0.06}l${w * 0.03} ${ht * 0.07}M${w * 0.1} ${ht * 0.1}l${w * 0.05} ${ht * 0.14}`, '#fff', 8)), G({ class: 'ttw-fx-b' }, many(8, (t) => puff(w * (t + 0.06), ht * (0.6 + r() * 0.05), w / 760, '#EAF4F2', 0.9)))),
    restorer: () => kid(G({ class: 'ttw-fx-a' }, at(w * 0.55, ht * 0.62, ht / 420, -14, bigHand(SKIN[1], '#E9DDC4', at(0, -60, 1, 0, h('rect', { x: -290, y: -30, width: 560, height: 56, rx: 4, fill: '#E8B64A', stroke: '#6A3C0C', 'stroke-width': 5 }), h('rect', { x: -286, y: -26, width: 552, height: 12, fill: '#FFE9A8' }), L(range(19, (t) => `M${f1(-268 + t * 520)} -28v${Math.round(t * 18) % 2 ? 16 : 28}`).join(''), '#6A3C0C', 5))))), G({ class: 'ttw-fx-b' }, L(`M${w * 0.08} ${ht * 0.3}L${w * 0.2} ${ht * 0.14}L${w * 0.32} ${ht * 0.32}M${w * 0.7} ${ht * 0.16}L${w * 0.84} ${ht * 0.12}L${w * 0.92} ${ht * 0.34}`, PAL.bone, 10, { 'stroke-dasharray': '26 16' }))),
    descendant: () => kid(G({ class: 'ttw-fx-a' }, at(w * 0.68, ht * 0.64, ht / 470, -30, bigHand(['#F0B78C', '#BE7850', '#FFDCBC'], '#D9573F', at(-6, -56, 1, 0, h('rect', { x: -15, y: -230, width: 30, height: 190, fill: '#DAD4C8' }), h('rect', { x: -15, y: -230, width: 10, height: 190, fill: '#fff' }), P('M-15 -230L15 -230L0 -262Z', '#A8A298'), h('rect', { x: -20, y: -40, width: 40, height: 130, rx: 10, fill: '#A36B3E' }))))), G({ class: 'ttw-fx-b' }, L(`M${w * 0.24} ${ht * 0.24}v${ht * 0.12}M${w * 0.38} ${ht * 0.24}v${ht * 0.12}M${w * 0.18} ${ht * 0.5}Q${w * 0.31} ${ht * 0.74} ${w * 0.44} ${ht * 0.5}`, '#3A1A08', 26), L(`M${w * 0.24} ${ht * 0.24}v${ht * 0.12}M${w * 0.38} ${ht * 0.24}v${ht * 0.12}M${w * 0.18} ${ht * 0.5}Q${w * 0.31} ${ht * 0.74} ${w * 0.44} ${ht * 0.5}`, PAL.yellow, 16))),
    shepherd: () => kid(G({ class: 'ttw-fx-a' }, L(`M${w * 0.5} ${ht * 1.05}L${w * 0.56} ${ht * 0.3}C${w * 0.55} ${ht * 0.02} ${w * 0.74} ${ht * 0.02} ${w * 0.72} ${ht * 0.24}C${w * 0.71} ${ht * 0.34} ${w * 0.65} ${ht * 0.32} ${w * 0.655} ${ht * 0.26}`, '#4E2F18', 38), L(`M${w * 0.5} ${ht * 1.05}L${w * 0.56} ${ht * 0.3}C${w * 0.55} ${ht * 0.02} ${w * 0.74} ${ht * 0.02} ${w * 0.72} ${ht * 0.24}C${w * 0.71} ${ht * 0.34} ${w * 0.65} ${ht * 0.32} ${w * 0.655} ${ht * 0.26}`, '#D9A85B', 27), L(`M${w * 0.494} ${ht * 1.05}L${w * 0.553} ${ht * 0.3}C${w * 0.55} ${ht * 0.06} ${w * 0.68} ${ht * 0.02} ${w * 0.705} ${ht * 0.14}`, '#FFE9BE', 7)), G({ class: 'ttw-fx-b' }, sheep(w * 0.16, ht * 0.92, 2.5), sheep(w * 0.38, ht * 0.86, 1.8), sheep(w * 0.84, ht * 0.95, 2.9))),
  };
  if (stone != null) { const c = uid('fx'); return svg(`ttw-fx ttw-fx-${k}`, STONEBOX, null, {}, h('defs', {}, h('clipPath', { id: c }, P(smooth(slabPts(stone))))), G({ 'clip-path': `url(#${c})` }, G({ transform: `translate(-90 -90) scale(${unit})` }, parts[k]()))); }
  return svg(`ttw-fx ttw-fx-${k}`, `0 0 ${f1(full[0] / unit)} ${f1(full[1] / unit)}`, null, { preserveAspectRatio: 'xMidYMid slice' }, parts[k]());
}

// ---------- small pieces ----------
export const handprint = (player, { size = 64, state = 'locked' } = {}) => { const p = who(player), c = pcol(p); return svg(`ttw-hand is-${state}`, '0 0 48 48', size, {}, state === 'locked' ? G({ class: 'ttw-stamp' }, C(24, 26, 23, c, { opacity: 0.2 }), P(ICONS.hand, c, { stroke: PAL.ink, 'stroke-width': 0.8 }), L('M16 34q6 -6 14 -4M18 39q6 -4 12 -3', PAL.ink, 1.4, { opacity: 0.35 }), mark(p, 23, 33, 0.52, { fill: PAL.bone, sw: 2 })) : G({ transform: 'rotate(-6 24 24)' }, P(ICONS.hand, '#1C120D', { stroke: '#1C120D', 'stroke-width': 6, opacity: 0.6, 'stroke-linejoin': 'round' }), P(ICONS.hand, c, { opacity: 0.16 }), P(ICONS.hand, 'none', { stroke: '#F0DFC0', 'stroke-width': 2.2, 'stroke-dasharray': '4 2.6', 'stroke-linejoin': 'round' }))); };
// A painted pebble in the player's own shape: votes, guesses
export function pebble(player, { size = 56 } = {}) { const p = who(player), d = MARK[p.shape || SHAPE[(p.seat || 0) % 4]], o = (dx, dy, f, w) => P(d, f, { transform: `translate(${dx} ${dy}) scale(1.5)`, stroke: f, 'stroke-width': w, 'stroke-linejoin': 'round' }); return svg('ttw-pebble', '-26 -26 52 56', size, {}, E(1, 20, 19, 6, '#0B0705', { opacity: 0.5 }), o(0, 5, '#2A1710', 6), o(0, 3, mix(pcol(p), '#000000', 0.45), 5), o(0, 0, mix(pcol(p), '#ffffff', 0.28), 5), o(0.6, 1, pcol(p), 3.4), L('M-10 -7q5 -6 11 -6', '#fff', 3, { opacity: 0.7 })); }
export function cloakToken({ size = 72, state = 'ready' } = {}) {
  const off = state === 'spent', c = off ? ['#4A423D', '#36302C', '#625852'] : ['#8C6244', '#5A3B27', '#C39770'];
  return svg(`ttw-cloak is-${state}`, '0 0 100 100', size, {}, E(50, 92, 36, 6, '#0B0705', { opacity: 0.5 }), P('M50 8C36 8 32 20 34 28C16 36 10 62 8 88L20 82L28 92L38 83L50 93L62 83L72 92L80 82L92 88C90 62 84 36 66 28C68 20 64 8 50 8Z', c[0]), P('M56 30C70 40 74 64 70 90L72 92L80 82L92 88C90 62 84 36 66 28Z', c[1]), P('M50 30C44 50 44 76 50 93L56 82C54 64 54 46 56 30Z', c[1]), P('M50 14C42 14 40 22 42 28C48 34 54 34 58 28C60 22 58 14 50 14Z', '#1C120D'), P('M28 36l5 12l6 -9l5 12l6 -9l6 9l5 -12l6 9l5 -12C64 26 60 34 50 34C40 34 36 26 28 36Z', c[2]), L('M22 58l-4 18M30 66l-3 16M78 60l3 16', c[2], 3), C(50, 40, 7, off ? '#6B6562' : PAL.gold, { stroke: '#3A1C04', 'stroke-width': 2 }), !off && L('M47 38q2 -3 5 -2', '#fff', 2), off && L('M14 20L86 84', '#D9713A', 7));
}
export function memoryToken({ size = 72, state = 'ready' } = {}) {
  const off = state === 'spent', id = uid('am'), d = 'M50 6C70 28 84 44 84 62A34 32 0 0 1 16 62C16 44 30 28 50 6Z';
  return svg(`ttw-memory is-${state}`, '0 0 100 100', size, {}, h('defs', {}, rad(id, off ? [[0, '#6E655E'], [1, '#3A332F']] : [[0, '#FFF3BE'], [0.45, PAL.gold], [1, '#B4600F']], { cx: 0.38, cy: 0.62, r: 0.66 })), E(50, 95, 28, 4, '#0B0705', { opacity: 0.5 }), P(d, '#4C2407', { transform: 'translate(2 3)' }), P(d, `url(#${id})`), L('M32 66C36 50 46 46 50 58C54 72 64 72 68 56', off ? '#24201E' : '#7A3A06', 6.5), P('M42 22C32 34 24 46 24 58C28 46 38 34 50 24Z', '#fff', { opacity: off ? 0.14 : 0.65 }), !off && L('M8 30l-6 -4M92 30l6 -4M50 -2v-1', PAL.gold, 4), off && L('M14 20L86 84', '#D9713A', 7));
}
export function chisel({ size = 90 } = {}) { return svg('ttw-chisel', '0 0 120 100', size, {}, at(44, 56, 1, -52, h('rect', { x: -7, y: -44, width: 14, height: 40, rx: 5, fill: '#A36B3E' }), h('rect', { x: -5, y: -42, width: 4, height: 36, rx: 2, fill: '#D99B62' }), P('M-6 -4H6V34L8 46H-8L-6 34Z', '#B8B2A6'), P('M-6 -4H-1V46H-8L-6 34Z', '#F1ECE0')), at(82, 54, 1, 30, h('rect', { x: -4, y: -20, width: 9, height: 62, rx: 4, fill: '#8A5530' }), h('rect', { x: -24, y: -38, width: 48, height: 28, rx: 7, fill: '#6B5340' }), h('rect', { x: -22, y: -36, width: 40, height: 9, rx: 4, fill: '#C9A983' }))); }
// Vote tablet. face: back, right, wrong, plain
export function voteTablet(player, { w = 220, h: ht = 150, face = 'back', word = '' } = {}) {
  const p = who(player), seed = 90 + (p.seat || 0), pts = boulder(4, 4, w - 8, ht - 18, [26, 18, 22, 16], seed, 2.6, 28), rows = word.length > 10 && word.includes(' ') ? word.split(/ (?=[^ ]+$)/) : [word], size = Math.min(32, (w - 34) / Math.max(1, ...rows.map((q) => q.length)) / 0.6);
  return svg(`ttw-vote is-${face}`, `0 0 ${w} ${ht}`, w, {}, block(pts, [4, 4, w - 8, ht - 18], { tone: face === 'back' ? 'dark' : face === 'right' ? 'gold' : face === 'wrong' ? 'cold' : 'sand', thick: 10, bevel: 3.5, seed, speck: 60, size: 2.2, cracks: 1 }),
    face === 'back' ? [C(w / 2, ht / 2 - 5, ht * 0.31, PAL.bone, { opacity: 0.12 }), mark(p, w / 2, ht / 2 - 5, ht / 38)] : [mark(p, 30, 32, 1.300), face !== 'plain' && at(w - 52, 14, 0.75, 0, glyph(face === 'right' ? 'tick' : 'cross', face === 'right' ? '#5E3206' : '#5A1713')), rows.map((q, i) => { const y = ht * (rows.length > 1 ? 0.57 : 0.67) + i * size * 1.02; return [T(w / 2 + 1, y + 1.5, q, size, '#fff', { weight: 700, opacity: 0.5 }), T(w / 2, y, q, size, PAL.ink, { weight: 700 })]; })]);
}

// ---------- places ----------
const arch = (cx, by, rx, ry, seed, amp) => { const r = rng(seed), a = r() * 6, b = r() * 6, o = [[cx - rx * 1.05, by]]; for (let i = 0; i <= 26; i++) { const t = Math.PI + Math.PI * i / 26, k = 1 + amp * (Math.sin(t * 5 + a) * 0.5 + Math.sin(t * 9 + b) * 0.32 + Math.sin(t * 2.3 + b) * 0.4); o.push([cx + Math.cos(t) * rx * k, by - 40 + Math.sin(t) * ry * k]); } o.push([cx + rx * 1.05, by]); return o; };
const crescent = (x, y, r) => `M${x} ${y - r}A${r} ${r} 0 1 0 ${x + r} ${y + r * 0.35}A${f1(r * 0.86)} ${f1(r * 0.86)} 0 0 1 ${x} ${y - r}Z`;
const bison = (x, y, s, c = PAL.ochre) => at(x, y, s, 0, P('M-60 10C-66 -14 -40 -30 -10 -30C6 -52 40 -50 52 -26C66 -24 70 -8 62 4C54 12 46 6 42 0C40 14 34 18 32 34L25 34L22 14L-28 14L-34 34L-41 34L-42 12C-50 16 -56 18 -60 10Z', c), L('M58 -24C70 -34 68 -44 60 -46M-60 6C-74 10 -76 22 -72 30', c, 4), L('M2 -34C10 -22 10 -8 4 4M16 -40C24 -28 26 -12 22 -2M-40 -16l8 8M-24 -20l8 8M48 -14h.1', '#2A150D', 3.5, { opacity: 0.6 }));
const hunter = (x, y, s, c = PAL.ochre) => at(x, y, s, 0, C(0, -30, 6, c), L('M0 -24V-4M0 -4L-9 14M0 -4L10 12M-14 -12L0 -18L14 -22M20 -46L8 6', c, 4.5));
const blown = (x, y, s, r, c) => at(x, y, s, r, C(0, 0, 30, c, { opacity: 0.34 }), C(4, -5, 20, c, { opacity: 0.4 }), G({ transform: 'translate(-24 -26)' }, P(ICONS.hand, '#2A1811')));
const OUTSIDE = [ // what the centuries put outside the cave mouth
  () => [P('M-170 40C-120 -6 -80 20 -40 -16C0 -44 40 10 90 -10C130 -20 150 10 180 20V90H-180Z', '#7FA0B4'), P('M-180 60C-90 24 40 60 180 30V100H-180Z', '#DCE9EA'), mammoth(64, 52, 0.62, ['#1C2C3C', '#142230', '#33506A']), mammoth(8, 56, 0.34, ['#1C2C3C', '#142230', '#33506A'])],
  () => [P('M-170 44L-104 -26L-40 44ZM-70 44L-24 -8L30 44Z', '#6F8FA3'), P('M-104 -26L-84 44H-40Z', '#4F6E84'), P('M34 48V-20H44V-32H52V-20H62V-44H70V-54L82 -72L94 -54V-44H100V-20H112V-32H120V-20H130V48Z', '#1C2C3C'), P('M54 0h8v12h-8ZM78 -36h8v12h-8ZM98 4h8v12h-8Z', PAL.yellow), L('M118 -34l14 -12M126 -50a12 12 0 0 1 12 14', '#1C2C3C', 4), P('M-180 60C-90 34 40 60 180 40V100H-180Z', '#DCE9EA')],
  () => [P('M-160 50V-10H-134V-40H-112V20H-94V-60H-70V0H-52V-26H-30V50ZM60 50V-34H84V-70H104V-16H122V-46H146V50Z', '#2A4560'), P('M-128 -30h6v8h-6ZM-128 -12h6v8h-6ZM-88 -48h6v8h-6ZM-80 -30h6v8h-6ZM-88 -12h6v8h-6ZM90 -56h6v8h-6ZM90 -36h6v8h-6ZM128 -34h6v8h-6ZM134 -14h6v8h-6ZM70 -20h6v8h-6Z', PAL.yellow), P('M-180 58C-90 36 40 58 180 42V100H-180Z', '#F3EFE6'), at(18, 46, 0.7, 0, P('M-34 0V-44H34V0Z', '#7A2E2B'), P('M-42 -44L0 -66L42 -44Z', '#A4443A'), T(0, -18, 'MUSEUM', 15, PAL.bone, { weight: 800 }))],
];
// The table's world. mode: night, final, cold, dawn, gallery. fireAt is where the light comes from. Draw the fire itself on top with fire().
export function cave({ w = 1440, h: ht = 848, flames = 4, era = 1, mode = 'night', fireAt = [475, 700], mouth = [475, 300] } = {}) {
  const n = mode === 'cold' ? 0 : mode === 'dawn' ? 8 : mode === 'gallery' ? 5 : Math.max(0, Math.min(8, flames)), k = n / 8, [fx, fy] = fireAt, [mx, my] = mouth, ids = ['sky', 'glow', 'vig', 'floor', 'cp', 'spot'].map(uid), [sky, glow, vig, floor, cp, spot] = ids, r = rng(17);
  const warm = mode === 'cold' ? ['#1B1A1C', '#4E4A4A'] : mode === 'dawn' ? ['#4A2A1C', '#E39A5C'] : mode === 'final' ? ['#0E0908', '#7A3A1E'] : [mix('#100B09', '#2E1B13', k), mix('#6A3520', '#C8702B', k)], N = 9;
  const ring = (i) => { const t = i / (N - 1); const by = ht * 0.95 - t * (ht * 0.95 - my - 60), a = arch(mx + (1 - t) * (w * 0.5 - mx) * 0.9, by, 150 + (1 - t) ** 1.25 * w * 0.68, 128 + (1 - t) ** 1.2 * ht * 0.86, 30 + Math.floor(i / 2), 0.035 + (1 - t) * 0.03); return [[a[0][0] - 60, ht], ...a, [a[a.length - 1][0] + 60, ht]]; };
  const inner = arch(mx, my + 62, 146, 150, 34, 0.05), innerD = smooth(inner);
  const paint = mix(PAL.ochre, '#3A1C10', mode === 'cold' ? 0.75 : 0.42 - k * 0.3), day = mode === 'dawn';
  return svg(`ttw-cave is-${mode}`, `0 0 ${w} ${ht}`, null, { preserveAspectRatio: 'xMidYMid slice' },
    h('defs', {}, grad(sky, day ? [[0, '#5B86A8'], [0.55, '#F3B77A'], [1, '#FFE3A8']] : [[0, '#0E1D33'], [1, '#3C6484']]), rad(glow, [[0, '#FFB24D', 0.5 + k * 0.3], [0.4, PAL.flame, 0.2 + k * 0.18], [1, '#8C2E10', 0]]), rad(vig, [[0, '#000', 0], [0.55 + k * 0.2, '#000', 0.1], [1, '#050302', 0.94 - k * 0.34]], { gradientUnits: 'userSpaceOnUse', cx: fx, cy: fy - 170, r: w * (0.5 + k * 0.34) }), grad(floor, [[0, mix(warm[1], '#2A1610', 0.2)], [0.4, mix(warm[1], '#1A0E0A', 0.62)], [1, '#100A08']]), h('clipPath', { id: cp }, P(innerD)), rad(spot, [[0, '#FFE0A0', 0.45], [1, '#FFB24D', 0]])),
    h('rect', { width: w, height: ht, fill: warm[0] }),
    // sandstone in layers, one for each stretch of history
    Array.from({ length: N - 1 }, (_, i) => { const p = ring(i), t = i / (N - 2), c = mix(warm[0], warm[1], t ** 1.15 * 0.92); return G({}, P(smooth(p), mix(c, '#000000', 0.42), { transform: 'translate(-4 -9)' }), P(smooth(p), c), P(smooth(p) + smooth(move(p, 5, 9)), mix(c, '#FFCB85', 0.34), { 'fill-rule': 'evenodd', opacity: 0.75, 'clip-path': null })); }),
    L(Array.from({ length: 210 }, () => `M${f1(r() * w)} ${f1(r() * ht * 0.75)}h${f1(1 + r() * 9)}`).join(''), '#0E0806', 2, { opacity: 0.3 }), L(Array.from({ length: 120 }, () => `M${f1(r() * w)} ${f1(r() * ht * 0.75)}h.1`).join(''), '#FFCB85', 2.6, { opacity: 0.22 }),
    // earlier light falls on the wall before the window, so the snow stays blue
    mode !== 'cold' && E(fx, fy, w * (0.2 + k * 0.32), ht * (0.32 + k * 0.42), `url(#${glow})`),
    mode === 'final' && P(`M${mx - 60} 0H${mx + 60}L${mx + 340} ${ht * 0.8}H${mx - 340}Z`, `url(#${spot})`), mode === 'gallery' && [0.14, 0.38, 0.62, 0.86].map((x) => P(`M${w * x - 26} 0H${w * x + 26}L${w * x + 190} ${ht * 0.7}H${w * x - 190}Z`, `url(#${spot})`, { opacity: 0.7 })),
    // the way out, and the weather
    P(innerD, '#050302', { transform: 'translate(-7 -8)' }), G({ 'clip-path': `url(#${cp})` }, h('rect', { x: mx - 220, y: my - 160, width: 440, height: 300, fill: `url(#${sky})` }), day ? C(mx + 34, my + 10, 34, '#FFF6DC') : G({}, C(mx - 66, my - 32, 44, '#8FB0C8', { opacity: 0.14 }), P(crescent(mx - 62, my - 32, 22), '#FFF6DC'), L('M-20 -60h.1M30 -76h.1M70 -40h.1M96 -66h.1M10 -24h.1M-100 -10h.1M50 -10h.1M-30 -86h.1'.replace(/M(-?\d+) (-?\d+)/g, (_, a, b) => `M${mx + +a} ${my + +b}`), '#fff', 3.4)), at(mx, my + 26, 1, 0, OUTSIDE[day || mode === 'gallery' ? 2 : Math.max(0, Math.min(2, era - 1))]()), G({ class: 'ttw-snow' }, L(Array.from({ length: 34 }, () => `M${f1(mx - 150 + r() * 300)} ${f1(my - 110 + r() * 190)}h.1`).join(''), '#fff', 4.4, { opacity: 0.85 }))), L(smooth(inner.slice(0, 15), false), '#FFCB85', 4, { opacity: 0.18 + k * 0.4 }), P(`M${mx - 172} ${my + 74}C${mx - 150} ${my + 48} ${mx - 110} ${my + 56} ${mx - 70} ${my + 52}C${mx - 20} ${my + 44} ${mx + 40} ${my + 58} ${mx + 90} ${my + 50}C${mx + 130} ${my + 46} ${mx + 164} ${my + 56} ${mx + 178} ${my + 76}C${mx + 120} ${my + 90} ${mx + 90} ${my + 72} ${mx + 40} ${my + 84}C${mx - 10} ${my + 94} ${mx - 60} ${my + 74} ${mx - 100} ${my + 86}C${mx - 130} ${my + 92} ${mx - 160} ${my + 88} ${mx - 172} ${my + 74}Z`, day ? '#FFE9C8' : '#B9CDD6'), P(`M${mx - 160} ${my + 80}C${mx - 100} ${my + 92} ${mx - 60} ${my + 72} ${mx - 10} ${my + 88}C${mx + 40} ${my + 84} ${mx + 90} ${my + 70} ${mx + 170} ${my + 80}C${mx + 120} ${my + 90} ${mx + 90} ${my + 72} ${mx + 40} ${my + 84}C${mx - 10} ${my + 94} ${mx - 60} ${my + 74} ${mx - 100} ${my + 86}Z`, '#6F8FA3'),
    // earlier artists
    G({ opacity: mode === 'cold' ? 0.5 : 0.9 }, bison(w * 0.09, ht * 0.32, 0.95, paint), hunter(w * 0.032, ht * 0.27, 1.1, paint), hunter(w * 0.165, ht * 0.285, 0.95, paint), blown(w * 0.052, ht * 0.47, 0.9, -14, paint), blown(w * 0.6, ht * 0.2, 1, 10, paint), blown(w * 0.655, ht * 0.27, 0.8, -8, paint), blown(w * 0.94, ht * 0.44, 1.1, 14, paint), bison(w * 0.82, ht * 0.24, 1.1, paint), hunter(w * 0.735, ht * 0.25, 1, paint), G({ opacity: 0.85 }, tally(w * 0.88, ht * 0.3, 5, paint), era > 1 && tally(w * 0.7, ht * 0.38, 5, paint))),
    // ledge the stones stand on, then the floor
    P(`M0 ${ht * 0.615}C${w * 0.1} ${ht * 0.585} ${w * 0.3} ${ht * 0.6} ${w * 0.5} ${ht * 0.59}S${w * 0.85} ${ht * 0.61} ${w} ${ht * 0.585}V${ht}H0Z`, mix(warm[1], '#120A07', 0.55)), P(`M0 ${ht * 0.558}C${w * 0.12} ${ht * 0.54} ${w * 0.3} ${ht * 0.552} ${w * 0.5} ${ht * 0.545}S${w * 0.86} ${ht * 0.56} ${w} ${ht * 0.54}V${ht * 0.592}C${w * 0.8} ${ht * 0.612} ${w * 0.66} ${ht * 0.59} ${w * 0.5} ${ht * 0.598}S${w * 0.14} ${ht * 0.594} 0 ${ht * 0.618}Z`, mix(warm[1], '#FFCB85', 0.12)), L(`M0 ${ht * 0.558}C${w * 0.12} ${ht * 0.54} ${w * 0.3} ${ht * 0.552} ${w * 0.5} ${ht * 0.545}S${w * 0.86} ${ht * 0.56} ${w} ${ht * 0.54}`, '#FFDDA6', 3, { opacity: 0.25 + k * 0.4 }),
    L(Array.from({ length: 96 }, (_, i) => (i % 6 === 5 ? '' : `M${f1(i * w / 95 + 6)} ${f1(ht * (0.638 + (i % 5) * 0.001))}l${f1(r() * 4 - 2)} ${f1(26 + r() * 6)}`) + (i % 6 === 4 ? `M${f1((i - 4.6) * w / 95 + 6)} ${f1(ht * 0.664)}L${f1((i + 0.5) * w / 95 + 6)} ${f1(ht * 0.644)}` : '')).join(''), '#0E0806', 3.4, { opacity: 0.22 }),
    P(`M0 ${ht * 0.735}C${w * 0.2} ${ht * 0.69} ${w * 0.4} ${ht * 0.71} ${w * 0.6} ${ht * 0.7}S${w * 0.9} ${ht * 0.72} ${w} ${ht * 0.7}V${ht}H0Z`, `url(#${floor})`), Array.from({ length: 34 }, () => { const x = r() * w, y = ht * (0.75 + r() * 0.24), s = 3 + r() * 9; return G({}, E(f1(x + 2), f1(y + 2), f1(s * 1.4), f1(s * 0.6), '#080504', { opacity: 0.7 }), E(f1(x), f1(y), f1(s * 1.3), f1(s * 0.6), mix(warm[1], '#5E4532', 0.5)), E(f1(x - s * 0.3), f1(y - s * 0.2), f1(s * 0.6), f1(s * 0.22), '#FFDDA6', { opacity: 0.4 })); }),
    mode !== 'cold' && E(fx, fy + ht * 0.04, w * (0.16 + k * 0.26), ht * (0.15 + k * 0.1), `url(#${glow})`),
    
    // roof teeth
    P(`M0 0H${w}V${ht * 0.1}` + Array.from({ length: 18 }, (_, i) => { const x = w - (i + 0.5) * w / 18, mid = Math.abs(x - mx) < 380; return `L${f1(x + 14)} ${f1(ht * (0.04 + r() * 0.03))}L${f1(x)} ${f1(ht * (mid ? 0.05 + r() * 0.05 : 0.1 + r() * 0.15))}L${f1(x - 14)} ${f1(ht * (0.045 + r() * 0.02))}`; }).join('') + `L0 ${ht * 0.12}Z`, '#0B0706'),
    era > 1 && mode !== 'cold' && museumBits(mx, my), h('rect', { width: w, height: ht, fill: `url(#${vig})`, class: 'ttw-vignette' }));
}
// Signs from the age of tourism. They hang where no stone, name or word ever stands in front of them by half.
const museumBits = (mx, my) => G({ class: 'ttw-era2' }, at(mx > 600 ? 44 : mx - 436, my - 152, 1, -2, L('M16 0L20 -70M106 0L102 -70', '#8A6D50', 3), h('rect', { x: 2, y: 4, width: 124, height: 38, rx: 3, fill: '#0E0806', opacity: 0.5 }), h('rect', { x: 0, y: 0, width: 124, height: 36, rx: 3, fill: '#E9DDC4', stroke: '#5E3A22', 'stroke-width': 3 }), T(56, 25, 'GIFT SHOP', 17, '#7A2E2B', { weight: 800 }), L('M108 11l7 7l-7 7', '#7A2E2B', 3)), mx < 600 && G({ class: 'ttw-exit' }, at(mx, my - 132, 1, 0, L('M-28 -18V-34M28 -18V-34', '#5E4532', 4), h('rect', { x: -42, y: -19, width: 84, height: 34, rx: 4, fill: '#2C4A3C', stroke: '#120A07', 'stroke-width': 3 }), T(0, 6, 'EXIT', 20, '#E4F0EE', { weight: 800, spacing: 3 }))));
const rope = (x, y, d) => G({}, [x, x + d].map((a) => G({}, E(a, y, 17, 5, '#1A0D0A'), h('rect', { x: a - 4, y: y - 82, width: 8, height: 82, fill: '#C98322' }), h('rect', { x: a - 4, y: y - 82, width: 3, height: 82, fill: '#FFE79A' }), C(a, y - 86, 9, PAL.gold), C(a - 3, y - 89, 3, '#fff'))), L(`M${x} ${y - 74}Q${x + d / 2} ${y - 26} ${x + d} ${y - 74}`, '#4C1917', 13), L(`M${x} ${y - 76}Q${x + d / 2} ${y - 28} ${x + d} ${y - 76}`, '#A4443A', 7));
export const museumRope = ({ size = 220 } = {}) => svg('ttw-rope', '0 0 200 110', size, {}, rope(24, 104, 152));
// Two frames cut in the wall for the gallery: the original and the ruin
export function galleryPair({ variant = 0, original, ruin, size, never = false } = {}) {
  const put = (s, x) => { const el = slab({ variant, strokes: s }); el.setAttribute('x', x); el.setAttribute('y', 10); el.setAttribute('width', 280); el.setAttribute('height', 292); return el; };
  return svg(`ttw-pair${never ? ' is-never' : ''}`, '0 0 620 330', size, {}, P(smooth(boulder(4, 4, 612, 312, [70, 60, 20, 24], 8, 5, 60)), '#0E0806', { opacity: 0.55 }), h('rect', { x: 10, y: 298, width: 600, height: 18, rx: 5, fill: '#6B4F39' }), h('rect', { x: 10, y: 298, width: 600, height: 5, rx: 2, fill: '#E6C48E' }), put(original, 18), put(ruin, 322), at(310, 160, 1, 0, P('M-13 -16L10 0L-13 16Z', PAL.flame)));
}
export function phoneCave({ w = 430, h: ht = 932, variant = 'idle', player } = {}) {
  const id = uid('pg'), v = uid('pv'), dim = variant === 'dim' ? 0.4 : 1, col = player ? pcol(who(player)) : PAL.ochre, r = rng(9), band = (y, s, c) => { const p = [[-20, y]]; for (let i = 0; i <= 8; i++) p.push([i * w / 8, y + Math.sin(i * 1.1 + s) * 16 + Math.sin(i * 2.3 + s * 2) * 7]); p.push([w + 20, y]); return [P(smooth(p, false) + `V${ht + 20}H-20Z`, c), L(smooth(p, false), '#E39A5C', 1.6, { opacity: 0.22 })]; };
  return svg('ttw-phone-cave', `0 0 ${w} ${ht}`, null, { preserveAspectRatio: 'xMidYMid slice' }, h('defs', {}, rad(id, [[0, PAL.flame, 0.5 * dim], [0.5, '#A63E14', 0.24 * dim], [1, '#A63E14', 0]]), grad(v, [[0, '#050302', 0.55], [0.3, '#050302', 0], [1, '#050302', 0.2]])), h('rect', { width: w, height: ht, fill: '#17100D' }),
    ['#1D1410', '#231812', '#2A1C15', '#312018', '#38241A', '#3F281C'].map((c, i) => band(60 + i * ht * 0.155, i * 1.7, c)), L(Array.from({ length: 80 }, () => `M${f1(r() * w)} ${f1(r() * ht)}h${f1(1 + r() * 6)}`).join(''), '#0B0705', 2, { opacity: 0.45 }), variant === 'idle' && G({ opacity: 0.3 }, blown(w * 0.88, ht * 0.16, 0.9, 16, col), hunter(w * 0.1, ht * 0.2, 1, PAL.ochre), bison(w * 0.2, ht * 0.9, 0.7, PAL.ochre)), E(w / 2, ht + 30, w * 0.95, ht * 0.42, `url(#${id})`), h('rect', { width: w, height: ht, fill: `url(#${v})` }));
}
const nest = (el, x, y, w, ht) => { el.setAttribute('x', x); el.setAttribute('y', y); el.setAttribute('width', w); el.setAttribute('height', ht); return el; };
// Small pictures for quiet phone screens, 320 by 230: look, hush, beg, museum, carved, sealed, cloak
export function vignette(kind, player, { size, era = 1 } = {}) {
  const p = who(player), s = (p.seat || 0) % 4, person = (pose, x, w, o) => nest(ancestor(p, { pose, era, ...o }), x, 226 - w * 1.04, w, w * 1.1), id = uid('vg');
  const kinds = {
    look: () => [person('point', 6, 190), nest(fire({ flames: 4, number: false }), 172, 84, 154, 135)], hush: () => [person('hush', 56, 206)], beg: () => [person('beg', 56, 206)], sealed: () => [person('sit', 0, 190), nest(slab({ variant: s }), 178, 78, 138, 144), nest(handprint(p), 208, 108, 78, 78)],
    museum: () => [nest(slab({ variant: s, strokes: SAMPLE_HORSE.slice(0, 5) }), 82, 26, 156, 163), P('M66 180H254L262 218H58Z', '#5E4532'), P('M66 180H254L255 187H65Z', '#D8C19C'), nest(museumRope(), 40, 104, 240, 132)], carved: () => [nest(slab({ variant: s }), 76, 14, 190, 198), nest(cloth(p), 76, 14, 190, 198), nest(chisel(), 206, 132, 112, 94)],
    cloak: () => [nest(slab({ variant: s }), 82, 30, 176, 184), nest(cloakDrape(), 82, 30, 176, 184)],
  };
  return svg(`ttw-vignette ttw-vig-${kind}`, '0 0 320 230', size, { overflow: 'visible' }, h('defs', {}, rad(id, [[0, PAL.flame, 0.5], [1, PAL.flame, 0]])), E(160, 150, 170, 104, `url(#${id})`), E(160, 218, 140, 13, '#0B0705', { opacity: 0.6 }), (kinds[kind] || kinds.look)());
}

// ---------- honours ----------
export const AWARDS = { sturdiest: 'Sturdiest Carver', clearest: 'Clearest Carver', reader: 'Best Reader', cloak: 'Most Cloak-Worthy', trusted: 'Should Have Trusted Yourself', excuse: 'Keeper of the Good Excuse', grand: 'Grand Ancestor' };
export function award(id, { size = 180 } = {}) {
  if (id === 'cloaked') id = 'cloak'; const s = { sturdiest: () => [L('M-30 6C-58 4 -62 -22 -48 -34M30 6C58 4 62 -22 48 -34', '#8A6D50', 15), C(-46, -36, 10, '#D8C19C'), C(46, -36, 10, '#D8C19C'), mini(0, 48, 0.76, 0, { art: '', extra: G({}, L('M-22 -70h12M12 -70h12', '#2E1D13', 6), C(-15, -58, 4.5, '#2E1D13'), C(18, -58, 4.5, '#2E1D13'), L('M-14 -36Q2 -26 18 -36', '#2E1D13', 6)) })],
    clearest: () => [L('M0 -52v-10M-34 -42l-6 -9M34 -42l6 -9M-54 -20l-9 -5M54 -20l9 -5', PAL.gold, 7), P('M-58 6Q0 -56 58 6Q0 62 -58 6Z', '#FFF8E6', { stroke: '#2E1D13', 'stroke-width': 6 }), C(0, 4, 23, '#3FA7A0'), C(0, 4, 12, '#1A0F0A'), C(-7, -4, 6, '#fff')],
    reader: () => [P('M-38 40C-54 -6 -46 -44 -40 -60L-16 -44H16L40 -60C46 -44 54 -6 38 40Z', '#8C6244'), P('M10 -44H16L40 -60C46 -44 54 -6 38 40H14C32 10 30 -20 10 -44Z', '#5A3B27'), C(-18, -20, 17, '#FFF8E6'), C(18, -20, 17, '#FFF8E6'), C(-15, -18, 8, '#1A0F0A'), C(15, -18, 8, '#1A0F0A'), C(-18, -21, 3, '#fff'), C(12, -21, 3, '#fff'), P('M-7 -8H7L0 8Z', PAL.flame), P('M-46 20L0 30L46 20V52L0 62L-46 52Z', '#D8C19C', { stroke: '#4A3626', 'stroke-width': 4 }), L('M0 30V62M-34 34l22 5M-34 43l22 5M12 39l22 -5M12 48l22 -5', '#4A3626', 3.5)],
    cloak: () => [L('M0 -62q12 0 8 10q-8 5 -8 12L-40 -22H40L0 -40', PAL.bone, 5), nest(cloakToken(), -52, -42, 104, 104)], trusted: () => [C(0, 6, 44, '#C98253', { stroke: '#9A5533', 'stroke-width': 4 }), P('M-44 0C-48 -52 48 -52 44 0C24 -22 -24 -22 -44 0Z', '#3A2118'), L('M-24 8q6 7 13 0', '#1A0F0A', 5), L('M-14 32Q0 22 16 32', '#4C1410', 5), at(14, -2, 1.25, 34, G({ transform: 'translate(-22 -26)' }, P(ICONS.hand, '#EDAE78', { stroke: '#9A5533', 'stroke-width': 2 })))],
    excuse: () => [mini(-24, 46, 0.58, -24, { art: horseD(3) }), at(20, 30, 1, 0, P('M-14 22C-20 -14 -6 -24 -18 -40C-20 -62 14 -70 26 -52L42 -44C46 -36 36 -30 24 -32C22 -8 34 4 32 24Z', '#F4EADB'), P('M24 -32C22 -8 34 4 32 24H12C18 4 4 -10 14 -30Z', '#CDBB9E'), P('M-16 -56C-30 -52 -32 -30 -22 -24C-14 -32 -10 -44 -8 -54Z', '#8A5530'), C(10, -50, 4, '#1A0F0A'), E(42, -42, 6, 5, '#1A0F0A'), L('M24 -33q8 2 12 -2', '#1A0F0A', 3), L('M-14 14C-32 14 -34 -2 -28 -10', '#F4EADB', 8))],
    grand: () => [P('M-44 26L-54 -30L-26 -6L0 -52L26 -6L54 -30L44 26Z', PAL.gold, { stroke: '#7A4508', 'stroke-width': 5, 'stroke-linejoin': 'round' }), P('M-44 26L-54 -30L-26 -6L0 -52V26Z', '#FFE79A', { opacity: 0.7 }), h('rect', { x: -46, y: 26, width: 92, height: 18, rx: 5, fill: '#C98322', stroke: '#7A4508', 'stroke-width': 4 }), C(-54, -32, 7, PAL.ember), C(0, -54, 8, PAL.ember), C(54, -32, 7, PAL.ember), C(0, 35, 6, '#3FA7A0'), C(-26, 35, 5, PAL.bone), C(26, 35, 5, PAL.bone)] };
  const c = uid('aw'), r = rng(70 + Object.keys(AWARDS).indexOf(id)), pts = Array.from({ length: 22 }, (_, i) => { const t = i * Math.PI / 11, q = 92 + (r() - 0.5) * 5; return [Math.cos(t) * q, Math.sin(t) * q]; });
  return svg(`ttw-award ttw-award-${id}`, '-100 -100 200 212', size, {}, E(2, 98, 74, 9, '#0B0705', { opacity: 0.5 }), block(pts, [-92, -92, 184, 184], { tone: id === 'grand' ? 'gold' : 'sand', thick: 11, bevel: 4.5, seed: 7, speck: 60, size: 2.4 }), h('defs', {}, rad(c, [[0, '#8C4526'], [1, '#3A1C12']])), C(1.5, 2, 71, '#F3E3C2'), C(0, 0, 70, `url(#${c})`), (s[id] || s.excuse)(), C(0, 0, 80, 'none', { stroke: '#4A3626', 'stroke-width': 4, 'stroke-dasharray': '3 11', 'stroke-linecap': 'round' }));
}
export const RANKS = ['Cold Ash', 'Ember', 'Kindling', 'Kindling', 'Hearth', 'Hearth', 'Bonfire', 'Bonfire', 'Eternal Fire'];

// ---------- motion ----------
const S = '.game-ten-thousand-winters';
export const motionCSS = `
${S} .ttw{display:block;overflow:visible}
${S} .ttw-cave,${S} .ttw-phone-cave,${S} .ttw-fx,${S} .ttw-plaque{overflow:hidden}
${S} .ttw-tongue{transform-box:fill-box;transform-origin:50% 100%;animation:ttw-flick .9s ease-in-out infinite alternate}
${S} .ttw-tongues>g:nth-child(2n) .ttw-tongue{animation-duration:1.15s}${S} .ttw-tongues>g:nth-child(3n) .ttw-tongue{animation-duration:.74s}
${S} .ttw-ember,${S} .ttw-glow{animation:ttw-breathe 2.3s ease-in-out infinite alternate}
${S} .ttw-spark{animation:ttw-spark 3s linear infinite}
${S} .ttw-shadow{transform-origin:50% 100%;animation:ttw-sway 1.7s ease-in-out infinite alternate}
${S} .ttw-smoke path:nth-child(n+3){animation:ttw-breathe 3s ease-in-out infinite alternate}
${S} .is-leap .ttw-tongues{transform-origin:0 0;animation:ttw-leap .9s cubic-bezier(.2,1.5,.4,1)}
${S} .is-shrink .ttw-tongues{transform-origin:0 0;animation:ttw-shrink .8s ease-in}
${S} .ttw-mallet{animation:ttw-knock .62s ease-in infinite}
${S} .is-speaking{animation:ttw-plead 1.1s ease-in-out infinite alternate;transform-origin:50% 100%}
${S} .ttw-memory-line{animation:ttw-breathe 1.2s ease-in-out infinite alternate}
${S} .is-hit .ttw-cloth-wrap{transform-box:fill-box;transform-origin:50% 0;animation:ttw-shake .16s linear 10 alternate}
${S} .is-uncovering .ttw-cloth-wrap{transform-box:fill-box;transform-origin:50% 0;animation:ttw-pull .95s cubic-bezier(.6,-.2,.7,1) forwards}
${S} .ttw-stamp{transform-box:fill-box;transform-origin:50% 50%;animation:ttw-stamp .28s cubic-bezier(.3,1.5,.5,1)}
${S} .ttw-fx-a{animation:ttw-in-up var(--fx,4s) cubic-bezier(.4,0,.3,1) both}${S} .ttw-fx-b{animation:ttw-in-fade var(--fx,4s) ease both}
${S} .ttw-fx-frost .ttw-fx-a,${S} .ttw-fx-rockfall .ttw-fx-a,${S} .ttw-fx-glacier .ttw-fx-a{animation-name:ttw-in-down}
${S} .ttw-fx-rockfall .ttw-fx-a{animation-timing-function:cubic-bezier(.6,0,1,1)}
${S} .ttw-fx-sandstorm .ttw-fx-a,${S} .ttw-fx-landslide .ttw-fx-a,${S} .ttw-fx-shepherd .ttw-fx-b{animation-name:ttw-in-side}
${S} .ttw-fx-earthquake .ttw-fx-a{animation-name:ttw-quake}
@keyframes ttw-flick{0%{transform:scale(1,1) skewX(0)}45%{transform:scale(.95,1.07) skewX(-3deg)}100%{transform:scale(1.05,.94) skewX(4deg)}}
@keyframes ttw-breathe{from{opacity:1}to{opacity:.76}}
@keyframes ttw-spark{0%{transform:translate(0,40px);opacity:0}15%{opacity:1}100%{transform:translate(18px,-130px);opacity:0}}
@keyframes ttw-sway{from{transform:skewX(-2deg) scaleY(1)}to{transform:skewX(3deg) scaleY(1.05)}}
@keyframes ttw-leap{0%{transform:scale(1,.7)}50%{transform:scale(1.12,1.5)}100%{transform:none}}
@keyframes ttw-shrink{0%{transform:scale(1.1,1.35)}60%{transform:scale(.8,.35)}100%{transform:none}}
@keyframes ttw-knock{0%,100%{transform:rotate(12deg)}70%{transform:rotate(-20deg)}}
@keyframes ttw-plead{from{transform:none}to{transform:translateY(-5px) scale(1.02)}}
@keyframes ttw-shake{from{transform:skewX(-1.6deg)}to{transform:skewX(1.8deg)}}
@keyframes ttw-pull{0%{transform:none}22%{transform:translateY(3%) scale(1.02,.97)}100%{transform:translate(70%,115%) rotate(24deg) scale(.8,.4);opacity:0}}
@keyframes ttw-stamp{from{transform:scale(1.9);opacity:0}to{transform:none;opacity:1}}
@keyframes ttw-in-up{0%{transform:translateY(100%)}35%,72%{transform:none}100%{transform:translateY(100%)}}
@keyframes ttw-in-down{0%{transform:translateY(-100%)}30%,75%{transform:none}100%{transform:translateY(-100%)}}
@keyframes ttw-in-side{0%{transform:translateX(-105%)}35%,65%{transform:none}100%{transform:translateX(105%)}}
@keyframes ttw-in-fade{0%,25%{opacity:0}40%,72%{opacity:1}100%{opacity:0}}
@keyframes ttw-quake{0%{opacity:0;transform:translateY(-30px)}12%{opacity:1;transform:translate(8px,0)}18%{transform:translate(-9px,3px)}24%{transform:translate(8px,-3px)}30%{transform:translate(-7px,2px)}38%,75%{opacity:1;transform:none}100%{opacity:0}}
@media(prefers-reduced-motion:reduce){${S} .ttw-fx-a,${S} .ttw-fx-b{animation-name:ttw-in-fade!important;animation-duration:var(--fx,4s)!important}${S} .ttw-tongue,${S} .ttw-shadow,${S} .ttw-spark,${S} .ttw-glow,${S} .ttw-ember,${S} .ttw-mallet,${S} .is-speaking{animation:none!important}${S} .ttw-spark{opacity:.8}}`;
export const artStyles = () => h('style', {}, motionCSS);

// ---------- accents for names in carved letters, built from the plain alphabet (added for the table) ----------
{
  const MARKS = { '\u0300': (c) => [[[c - 1.5, -3.6], [c + 0.6, -1.7]]], '\u0301': (c) => [[[c - 0.6, -1.7], [c + 1.5, -3.6]]], '\u0302': (c) => [[[c - 1.8, -1.6], [c, -3.4]], [[c, -3.4], [c + 1.8, -1.6]]], '\u0303': (c) => [[[c - 2, -1.8], [c - 0.7, -2.9], [c + 0.7, -1.9], [c + 2, -3]]], '\u0308': (c) => [[[c - 1.7, -2.7], [c - 1.4, -2]], [[c + 1.4, -2.7], [c + 1.7, -2]]], '\u030A': (c) => [[[c, -3.7], [c + 1, -2.7], [c, -1.7], [c - 1, -2.7], [c, -3.7]]], '\u030C': (c) => [[[c - 1.8, -3.4], [c, -1.6]], [[c, -1.6], [c + 1.8, -3.4]]], '\u0327': (c) => [[[c, 10.4], [c + 0.9, 11.6], [c - 0.8, 12.6]]] };
  for (const ch of 'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜÝČŠŽŘĚÇ') { const [base, m] = ch.normalize('NFD'); if (GLYPH[base] && MARKS[m]) GLYPH[ch] = [...GLYPH[base], ...MARKS[m](GLYPH[base][0] / 2)]; }
}
export const canCarve = (text) => [...String(text).toUpperCase()].every((c) => c === ' ' || !!GLYPH[c]);
