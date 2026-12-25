// Half a Horse: every drawing in the game. A Victorian toy theatre in cut paper.
// Each export returns an SVG element with its own viewBox. See ART.md for the list and the options.
// Light always falls from the upper left: highlight on the top left, hatched shade and shadow to the lower right.
import { h } from '/public/client.js';

// ---------------------------------------------------------------- palette
export const C = {
  oxblood: '#7A1E2B', oxbloodDeep: '#4A101B', oxbloodLight: '#A23340', ink: '#1D1A26', paper: '#F6E9CF', paperShade: '#DCC69C', paperEdge: '#9C8258',
  gold: '#F4C95D', goldDeep: '#B9832B', brass: '#D9A23C', teal: '#1F5C5A', tealDeep: '#123B3E', tealLight: '#4F938A', tomato: '#D8402F', leaf: '#4B7A3A',
  wood: '#8A5A34', woodDeep: '#54331F', woodLight: '#B98250', skin: '#F0CFA6', rouge: '#E08873', night: '#1B2A3C', cloud: '#E9DDC4',
};
export const TITLE_FONT = "Rockwell,'American Typewriter','Rockwell Nova',Rokkitt,Georgia,serif";
export const HAND_FONT = "'Snell Roundhand','Savoye LET','Segoe Script',Georgia,cursive";
// Hats belong to seats; colours are the shell's own seat colours, dyed for paper, so the header, the tokens and the boots agree.
export const SEATS = [
  { hat: 'top hat', color: '#E4604F', shape: 'circle' }, { hat: 'bonnet', color: '#3F97D8', shape: 'square' },
  { hat: 'bowler', color: '#F2BE32', shape: 'triangle' }, { hat: 'beret', color: '#4FB368', shape: 'diamond' },
];
export const BEASTS = {
  horse: { name: 'Horse', color: '#A65A2E' }, camel: { name: 'Camel', color: '#D9A441' }, cow: { name: 'Cow', color: '#F3EFE6' },
  ostrich: { name: 'Ostrich', color: '#C7517A' }, crocodile: { name: 'Crocodile', color: '#4F8A4B' }, moose: { name: 'Moose', color: '#4A6FA5' },
};
export const BEAST_KEYS = Object.keys(BEASTS);
const beastKey = (k) => { const s = String(k || 'horse').toLowerCase(); return BEASTS[s] ? s : 'horse'; };
const seatOf = (o) => { const s = typeof o === 'number' ? o : o && Number.isInteger(o.seat) ? o.seat : 0; return ((s % 4) + 4) % 4; };

// ---------------------------------------------------------------- paper and scissors
let serial = 0;
const uid = (p) => `hh${p}${++serial}`;
const rnd = (seed) => { let a = 7; for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dk = (c, t = 0.3) => mix(c, C.ink, t), lt = (c, t = 0.3) => mix(c, '#fff3d8', t);
const n1 = (v) => Math.round(v * 10) / 10;
const f = (d, fill, more) => h('path', { d, fill, ...more });
const ln = (d, stroke = C.ink, w = 2, more) => h('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more });
const g = (at, ...kids) => h('g', typeof at === 'string' ? { transform: at } : at, ...kids);
const dot = (cx, cy, r, fill, more) => h('circle', { cx, cy, r, fill, ...more });
const oval = (cx, cy, rx, ry, fill, more) => h('ellipse', { cx, cy, rx, ry, fill, ...more });
const box = (x, y, w, hh, fill, more) => h('rect', { x, y, width: w, height: hh, fill, ...more });
const svg = (w, hh, o, ...kids) => { const [x, y] = o.origin || [0, 0]; const scale = o.size ? o.size / w : 1; return h('svg', { viewBox: `${x} ${y} ${w} ${hh}`, width: n1(w * scale), height: n1(hh * scale), class: 'hh ' + (o.cls || ''), role: o.label ? 'img' : null, 'aria-label': o.label, 'aria-hidden': o.label ? null : 'true', style: { overflow: o.clip ? 'hidden' : 'visible', display: 'block' }, preserveAspectRatio: o.fill ? (o.fill === 'top' ? 'xMidYMin slice' : 'xMidYMid slice') : null }, ...kids); };

// Closed outline through points, cut with slightly clumsy scissors. A third value of 1 marks a sharp corner.
function S(pts, { seed = pts.length, rough = 0.7, step = 13, sharp = false, open = false } = {}) {
  const r = rnd(seed + ':' + pts[0]), N = pts.length, out = [];
  const tan = (i) => { if (sharp || pts[i][2] || (open && (i === 0 || i === N - 1))) return [0, 0]; const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N]; return [(b[0] - a[0]) * 0.46, (b[1] - a[1]) * 0.46]; };
  for (let i = 0; i < (open ? N - 1 : N); i++) {
    const p = pts[i], q = pts[(i + 1) % N], a = tan(i), b = tan((i + 1) % N), k = Math.max(1, Math.min(40, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)));
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, w = j ? rough : 0; const at = (m) => (2 * t3 - 3 * t2 + 1) * p[m] + (t3 - 2 * t2 + t) * a[m] + (3 * t2 - 2 * t3) * q[m] + (t3 - t2) * b[m] + (r() - 0.5) * 2 * w; out.push([n1(at(0)), n1(at(1))]); }
  }
  if (open) out.push(pts[N - 1].slice(0, 2));
  const xs = out.map((p) => p[0]), ys = out.map((p) => p[1]);
  return { d: 'M' + out.map((p) => p.join(' ')).join('L') + (open ? '' : 'Z'), x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
const ell = (cx, cy, rx, ry = rx, n = 10, o) => S(Array.from({ length: n }, (_, i) => [cx + rx * Math.cos(i / n * 6.2832), cy + ry * Math.sin(i / n * 6.2832)]), o);
const rect = (x, y, w, hh, o) => S([[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]], { sharp: true, step: 34, rough: 0.9, ...o });
const raw = (d, x0, y0, x1, y1) => ({ d, x0, y0, x1, y1 });
function hatchD(x0, y0, x1, y1, gap = 5, slope = 0.6) { let d = ''; const w = x1 - x0; for (let y = y0 - w * slope; y < y1; y += gap) d += `M${n1(x0)} ${n1(y + w * slope)}L${n1(x1)} ${n1(y)}`; return d; }
// One printed, cut-out piece of paper: shadow, cream margin, ink outline, hatched shade on the lower right.
function cut(s, fill, { edge = 4, lift = 5, shade, dx = 5, dy = 6, hatch = 5, ink = 1.7, inner, cls, light = 0.4, margin = C.paper, over, line = C.ink, soft = 0.3 } = {}) {
  const id = uid('c'), dark = shade || dk(fill, 0.32);
  return h('g', { class: cls },
    lift ? f(s.d, C.ink, { opacity: soft, stroke: C.ink, 'stroke-width': edge * 2, 'stroke-linejoin': 'round', transform: `translate(${n1(lift * 0.7)} ${lift})` }) : null,
    edge ? f(s.d, margin, { stroke: C.paperEdge, 'stroke-width': edge * 2 + 1.4, 'stroke-linejoin': 'round' }) : null,
    edge ? f(s.d, margin, { stroke: margin, 'stroke-width': edge * 2, 'stroke-linejoin': 'round' }) : null,
    h('defs', h('clipPath', { id }, h('path', { d: s.d }))),
    h('g', { 'clip-path': `url(#${id})` },
      f(s.d, dark), hatch && dx ? ln(hatchD(s.x0, s.y0, s.x1, s.y1, hatch), dk(dark, 0.45), 1, { opacity: 0.55 }) : null,
      f(s.d, fill, { transform: `translate(${-dx} ${-dy})` }),
      light ? f(s.d, 'none', { stroke: lt(fill, 0.75), 'stroke-width': 3, opacity: light, transform: 'translate(2.6 3)' }) : null,
      inner),
    ink ? f(s.d, 'none', { stroke: line, 'stroke-width': ink, 'stroke-linejoin': 'round' }) : null, over);
}
let pen; const widths = new Map();
function measure(t, size, weight = 700, font = TITLE_FONT) { // real width in the browser, a cautious guess elsewhere
  const key = weight + font + t; if (widths.has(key)) return widths.get(key) * size;
  let w = [...t].reduce((n, c) => n + (/[A-Z&@mwMW]/.test(c) ? 0.84 : /[il.,'’!:| ]/.test(c) ? 0.34 : 0.62), 0);
  try { pen = pen || document.createElement('canvas').getContext('2d'); if (pen) { pen.font = `${weight} 100px ${font}`; w = pen.measureText(t).width / 100; } } catch { /* no canvas here */ }
  if (widths.size > 800) widths.clear(); w += 0.07 * (t.split(' ').length - 1); widths.set(key, w); return w * size;
}
const T = (x, y, text, { size = 24, fill = C.ink, anchor = 'middle', weight = 700, font = TITLE_FONT, spacing, fit, italic, cls, ...more } = {}) => {
  const s = String(text), wide = fit ? measure(s, size, weight, font) + (spacing || 0) * s.length : 0; const fs = fit && wide > fit ? Math.max(8, size * fit / wide) : size;
  return h('text', { x, y, 'text-anchor': anchor, fill, class: cls, style: { fontFamily: font, fontSize: n1(fs) + 'px', fontWeight: weight, letterSpacing: spacing ? spacing + 'px' : null, wordSpacing: s.includes(' ') ? '.07em' : null, fontStyle: italic ? 'italic' : null }, ...more }, s);
};
const wrap = (text, max, size, weight = 500) => { let best = wrapTo(text, max, size, weight); if (size) for (let m = max * 0.94; m > max * 0.55; m *= 0.94) { const t = wrapTo(text, m, size, weight); if (t.length > best.length || t.some((l) => measure(l, size, weight) > m)) break; best = t; } return best; };
const wrapTo = (text, max, size = 0, weight = 500) => { const lines = ['']; for (const w of String(text).split(' ')) { const l = lines[lines.length - 1], next = (l + ' ' + w).trim(); if ((size ? measure(next, size, weight) : next.length) > max && l) lines.push(w); else lines[lines.length - 1] = (l + ' ' + w).trim(); } return lines; };
const TT = (x, y, text, max, { lead = 1.18, size = 24, ...o } = {}) => wrap(text, max, size, o.weight || 700).map((l, i) => T(x, y + i * size * lead, l, { size, ...o }));
const string = (x1, y1, x2, y2, w = 1.6) => [ln(`M${x1 + 1.5} ${y1}L${x2 + 1.5} ${y2}`, C.ink, w, { opacity: 0.35 }), ln(`M${x1} ${y1}L${x2} ${y2}`, '#E8D9B5', w)];
const rope = (x1, y1, x2, y2, w = 6) => { const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 57.2958; let d = ''; for (let i = 3; i < L; i += w * 1.1) d += `M${n1(i)} ${-w / 2}L${n1(i + w * 0.6)} ${w / 2}`; return g(`translate(${x1} ${y1}) rotate(${n1(a)})`, box(2, -w / 2 + 3, L, w, C.ink, { opacity: 0.28 }), box(0, -w / 2, L, w, '#C9A66B', { stroke: C.ink, 'stroke-width': 1 }), ln(d, C.woodDeep, 1.2)); };
const flecks = (x, y, w, hh, n, seed, color = C.ink, opacity = 0.12, size = 1.6) => { const r = rnd(seed); let d = ''; for (let i = 0; i < n; i++) d += `M${n1(x + r() * w)} ${n1(y + r() * hh)}h${n1(0.1 + r() * 2.4)}`; return ln(d, color, size, { opacity }); };
const zig = (pts, depth, n) => { // pinked, frayed edge between two points
  const [[x1, y1], [x2, y2]] = pts, L = Math.hypot(x2 - x1, y2 - y1), nx = (y2 - y1) / L, ny = -(x2 - x1) / L, out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, k = i % 2 ? depth : 0; out.push([x1 + (x2 - x1) * t + nx * k, y1 + (y2 - y1) * t + ny * k, 1]); } return out;
};
const SHAPE = { circle: 'M0-7a7 7 0 1 0 .01 0z', square: 'M-6.2-6.2h12.4v12.4h-12.4z', triangle: 'M0-7.5 7.8 6.4h-15.6z', diamond: 'M0-8.6 8.2 0 0 8.6-8.2 0z' };
const badge = (seat, x, y, k = 1, fill = C.paper, stroke = C.ink) => f(SHAPE[SEATS[seat].shape], fill, { transform: `translate(${x} ${y}) scale(${k})`, stroke, 'stroke-width': 1.5 / k, 'stroke-linejoin': 'round' });

// ---------------------------------------------------------------- the four actors
// Local space 160 x 180. Moods: idle, sly, happy, startled, glum, whistle
function actorG(seat, mood = 'idle', { bust = true, edge = 4, lift = 5 } = {}) {
  const col = SEATS[seat].color, o = { edge, lift };
  const face = [
    () => S([[80, 58], [108, 66], [120, 94], [114, 124], [96, 142], [80, 146], [62, 141], [46, 122], [41, 94], [52, 66]]),
    () => S([[80, 48], [102, 58], [110, 90], [106, 122], [94, 144], [80, 151], [66, 144], [54, 122], [50, 90], [58, 58]]),
    () => S([[80, 56], [112, 62], [120, 92], [120, 124], [108, 142], [80, 147], [52, 142], [40, 124], [40, 92], [48, 62]]),
    () => S([[80, 52], [108, 60], [116, 90], [106, 118], [90, 142], [81, 154], [70, 142], [54, 118], [44, 90], [52, 60]]),
  ][seat]();
  const eyeY = [96, 98, 94, 94][seat], wide = mood === 'startled';
  const eye = (x, side) => {
    if (mood === 'happy') return ln(`M${x - 8} ${eyeY + 1}q8-9 16 0`, C.ink, 3.2);
    const look = mood === 'sly' ? 3.4 : mood === 'whistle' ? 3 : 0, up = mood === 'whistle' ? -3 : 0;
    return [oval(x, eyeY, wide ? 9.5 : 7.6, wide ? 11 : 7, '#fffdf4', { stroke: C.ink, 'stroke-width': 1.6 }), dot(x + look, eyeY + up + (mood === 'glum' ? 2 : 0), wide ? 2.6 : 3.6, C.ink),
      mood === 'sly' ? f(`M${x - 9} ${eyeY - 8}h18v7q-9-3-18 0z`, dk(C.skin, 0.12), { stroke: C.ink, 'stroke-width': 1.6 }) : null, seat === 1 && !wide ? ln(`M${x + side * 7} ${eyeY - 4}l${side * 5}-4M${x + side * 4} ${eyeY - 7}l${side * 3}-5`, C.ink, 1.8) : null];
  };
  const browY = eyeY - (wide ? 20 : 14), bw = seat === 2 ? 5.5 : 3.2, hair = ['#3A2A25', '#8A4526', '#2B2B3A', '#5C2E22'][seat];
  const tilt = { sly: 4, glum: -6, startled: -3 }[mood] || 0;
  const brow = (x, s) => ln(`M${x - 9} ${browY + (s < 0 ? -tilt : tilt)}Q${x} ${browY - 6} ${x + 9} ${browY + (s < 0 ? tilt : -tilt)}`, hair, bw);
  const my = seat === 3 ? 126 : 128;
  const mouth = { idle: ln(`M70 ${my}q10 5 20 0`, C.ink, 2.6), sly: ln(`M68 ${my + 1}q12 6 24-6`, C.ink, 2.8), happy: f(`M66 ${my - 5}q14 4 28 0q-3 15-14 15t-14-15z`, '#7A2430', { stroke: C.ink, 'stroke-width': 1.8 }), startled: oval(80, my + 2, 7, 10, '#5A1A26', { stroke: C.ink, 'stroke-width': 2 }), glum: ln(`M69 ${my + 4}q11-9 22 0`, C.ink, 2.8), whistle: [oval(84, my, 4, 4.5, '#5A1A26', { stroke: C.ink, 'stroke-width': 2 })] }[mood];
  const inner = [oval(56, 114, 10, 7, C.rouge, { opacity: 0.75 }), oval(104, 114, 10, 7, C.rouge, { opacity: 0.75 })];
  const nose = [ln('M80 98q9 11 2 15q-5 2-8-1', C.ink, 2.2), ln('M80 98q6 13 1 16l-6-1', C.ink, 2.2), ln('M78 96q14 11 5 18q-7 2-10-2', C.ink, 2.4), ln('M80 95q12 13 4 17l-7-1', C.ink, 2.2)][seat];
  const band = (d) => f(d, dk(col, 0.45), { stroke: C.ink, 'stroke-width': 1.4 });
  const behind = seat === 1 ? [cut(S([[80, 14], [122, 24], [138, 66], [130, 112], [108, 132], [52, 132], [30, 112], [22, 66], [38, 24]]), dk(col, 0.25), { ...o })] : seat === 2 ? [cut(S([[36, 84], [46, 76], [46, 126], [34, 118]]), hair, { edge: 2, lift: 2 }), cut(S([[124, 84], [114, 76], [114, 126], [126, 118]]), hair, { edge: 2, lift: 2 })] : seat === 3 ? [cut(S([[44, 60], [116, 56], [126, 100], [120, 122], [104, 120], [56, 120], [38, 122], [34, 96]]), hair, o)] : [cut(S([[42, 74], [118, 74], [124, 104], [112, 106], [48, 106], [36, 104]]), hair, o)];
  const hat = [
    () => [cut(S([[50, 52, 1], [44, 6, 1], [62, 1], [98, 1], [117, 6, 1], [110, 52, 1]]), col, { ...o, inner: [band('M44 38h72v14h-72z'), ln('M58 8l2 26', lt(col, 0.6), 4, { opacity: 0.7 })] }), cut(S([[28, 54], [44, 46], [80, 52], [116, 46], [132, 54], [126, 64], [80, 69], [34, 64]]), col, o), badge(0, 80, 43, 0.95)],
    () => [cut(S([[24, 78], [20, 44], [40, 14], [80, 2], [120, 14], [140, 44], [136, 78], [120, 62], [104, 44], [80, 38], [56, 44], [40, 62]]), col, { ...o, inner: [ln('M30 66Q28 26 80 12Q132 26 130 66', lt(col, 0.55), 2, { 'stroke-dasharray': '7 5' }), ln('M24 74l14-10M22 54l18 0M28 34l16 10M46 16l10 16M80 4v20M114 16l-10 16M132 34l-16 10M138 54h-18M136 74l-14-10', dk(col, 0.4), 1.8, { opacity: 0.7 })] }), badge(1, 80, 25, 1)],
    () => [cut(S([[42, 56, 1], [42, 30], [56, 12], [80, 6], [104, 12], [118, 30], [118, 56, 1]]), col, { ...o, inner: [band('M40 42h80v13h-80z'), ln('M54 34q4-14 16-19', lt(col, 0.7), 4, { opacity: 0.8 })] }), cut(S([[26, 52], [36, 60], [80, 55], [124, 60], [134, 52], [130, 66], [112, 70], [80, 66], [48, 70], [30, 66]]), col, o), badge(2, 80, 48, 0.85)],
    () => [cut(S([[36, 64], [22, 50], [22, 32], [42, 16], [84, 8], [126, 14], [146, 34], [140, 54], [118, 62], [80, 58]]), col, { ...o, inner: [ln('M34 44q40-26 98-14', lt(col, 0.6), 3, { opacity: 0.6 }), ln('M40 58q40-18 88-4', dk(col, 0.4), 2)] }), cut(S([[40, 62], [80, 56], [120, 60], [118, 70], [80, 66], [42, 73]]), dk(col, 0.4), { ...o, lift: 2 }), ln('M86 9q2-8 8-9', C.ink, 5), ln('M86 9q2-8 8-9', col, 2.6), badge(3, 118, 40, 1)],
  ][seat]();
  const extras = [
    [ln('M44 118Q58 122 66 119M116 118Q102 122 94 119', '#8a7a62', 1.4), mood === 'startled' ? g('translate(4 13) rotate(16 80 118)', f('M80 116q-10-8-20 0q-6 5-14 1q4 12 16 11q12 0 18-7q6 7 18 7q12 1 16-11q-8 4-14-1q-10-8-20 0z', hair, { stroke: C.ink, 'stroke-width': 1.5 })) : f('M80 116q-10-8-20 0q-6 5-14 1q4 12 16 11q12 0 18-7q6 7 18 7q12 1 16-11q-8 4-14-1q-10-8-20 0z', hair, { stroke: C.ink, 'stroke-width': 1.5 })],
    [ln('M40 78q-9 10 0 17q8 7-1 16q-7 7 1 15', hair, 8), ln('M120 78q9 10 0 17q-8 7 1 16q7 7-1 15', hair, 8), ln('M40 78q-9 10 0 17q8 7-1 16q-7 7 1 15M120 78q9 10 0 17q-8 7 1 16q7 7-1 15', lt(hair, 0.45), 2), bust ? [f('M80 154q-22-15-27-3t27 6q22 6 27-3t-27-3z', col, { stroke: C.ink, 'stroke-width': 1.8 }), dot(80, 154, 4.5, dk(col, 0.3), { stroke: C.ink, 'stroke-width': 1.5 })] : null],
    [mood === 'startled' ? [ln('M112 104q14 14 8 36', C.brass, 1.8), g('translate(12 36)', dot(108, 104, 11, 'rgba(255,255,255,.35)', { stroke: C.brass, 'stroke-width': 3.4 }))] : [dot(98, 94, 13, 'rgba(255,255,255,.22)', { stroke: C.ink, 'stroke-width': 5 }), dot(98, 94, 13, 'none', { stroke: C.brass, 'stroke-width': 3 }), ln('M110 100q10 18 4 40', C.brass, 1.8)], ln('M62 140q18 8 36 0', hair, 4)],
    [ln('M58 70q14 2 10 14q-4 8-10 3', hair, 4.5), dot(98, 118, 2.6, C.ink)],
  ][seat];
  const body = bust ? cut(S([[80, 142], [104, 148], [138, 158], [150, 182, 1], [10, 182, 1], [22, 158], [56, 148]]), dk(col, 0.12), { ...o, inner: [ln('M80 150v32', C.ink, 2), dot(80, 170, 3.4, C.gold, { stroke: C.ink, 'stroke-width': 1.2 }), f('M50 150q30 16 60 0l-6 16q-24 10-48 0z', C.paper, { stroke: C.ink, 'stroke-width': 1.6 }), ln('M60 156l3 10M71 160l2 9M89 160l-2 9M100 156l-3 10', C.ink, 1.4)] }) : null;
  return h('g', { class: 'hh-actor' }, behind, body, cut(face, C.skin, { ...o, lift: bust ? 3 : lift, inner, dx: 4, dy: 4, hatch: 4, shade: '#D3A37B' }), nose, eye(63, -1), eye(98, 1), brow(63, -1), brow(98, 1), seat === 0 && mood !== 'startled' ? [extras, g('translate(0 5)', mouth)] : [mouth, extras], h('g', { class: 'hh-hat' }, hat));
}
export function actor(o = {}) { const s = seatOf(o); return svg(160, 182, { ...o, cls: 'hh-actor-svg', label: o.label || `${SEATS[s].hat}` }, actorG(s, o.mood)); }
export function hat(o = {}) { // the hat alone, for buttons and labels
  const s = seatOf(o), top = actorG(s, 'idle', { bust: false }).lastChild, c = SEATS[s].color;
  const lining = s === 1 ? [cut(S([[38, 74], [40, 44], [58, 28], [80, 24], [102, 28], [120, 44], [122, 74], [104, 84], [80, 86], [56, 84]]), dk(c, 0.4), { edge: 0, lift: 0 }), ln('M30 78Q26 96 40 104M130 78Q134 96 120 104', dk(c, 0.25), 6), ln('M30 78Q26 96 40 104M130 78Q134 96 120 104', lt(c, 0.2), 3)] : null;
  return svg([112, 132, 116, 132][s], [74, 114, 74, 78][s], { origin: [[24, 14, 22, 18][s], -6], ...o }, lining, top);
}

// ---------------------------------------------------------------- the six beasts
// Shared space 480 x 404, facing right, ground at y 392. Rear half x < 218, seam panel 218 to 262, front half x > 262.
const REAR = { x: 218, hips: [136, 186] }, FRONT = { x: 262, hips: [294, 344] };
const eyeBtn = (x, y, r = 9, lid) => [dot(x, y, r + 2, C.paper, { stroke: C.ink, 'stroke-width': 1.6 }), dot(x + r * 0.2, y, r * 0.62, C.ink), dot(x - r * 0.05, y - r * 0.28, r * 0.2, '#fff'), lid ? f(`M${x - r - 3} ${y}a${r + 3} ${r + 3} 0 0 1 ${2 * r + 6} 0z`, lid, { stroke: C.ink, 'stroke-width': 1.6 }) : null];
const darn = (x, y, w, hh, col, rot = 0) => g(`translate(${x} ${y}) rotate(${rot})`, box(0, 0, w, hh, col, { stroke: C.ink, 'stroke-width': 1.1 }), ln(`M${w * .25} -3v6M${w * .6} -3v6M${w * .3} ${hh - 3}v6M${w * .7} ${hh - 3}v6M-3 ${hh * .3}h6M-3 ${hh * .7}h6M${w - 3} ${hh * .35}h6M${w - 3} ${hh * .75}h6`, C.ink, 1.3));
const COW_SPOTS = (pts) => pts.map(([x, y, r, s]) => f(ell(x, y, r, r * 0.78, 7, { seed: s, rough: 3, step: 10 }).d, '#33303C'));
const PARTS = {
  horse: {
    cloth: '#A65A2E', dark: '#6E3418',
    rear: [[218, 172, 1], [218, 300, 1], [188, 306], [146, 303], [108, 290], [94, 250], [102, 206], [136, 178], [180, 171]],
    front: [[262, 172, 1], [304, 170], [346, 178], [374, 206], [378, 250], [360, 290], [318, 305], [262, 300, 1]],
    rearIn: () => [darn(128, 222, 30, 24, '#D8A35C', -8), ln('M206 178v120', C.ink, 1.4, { 'stroke-dasharray': '6 5', opacity: 0.6 })],
    frontIn: () => [ln('M274 178v120', C.ink, 1.4, { 'stroke-dasharray': '6 5', opacity: 0.6 })],
    tail: () => [ln('M102 204Q58 206 62 262', C.ink, 13), ln('M102 204Q58 206 62 262', '#D9BE8A', 9.5), ln('M98 200l-6 9M86 201l-3 10M74 207l5 8M64 218l9 4M59 232l10 1M58 247l10-1', C.woodDeep, 1.6), cut(S([[55, 262], [70, 262], [80, 300], [76, 332], [68, 318], [60, 340], [54, 318], [44, 326], [46, 294]]), '#4E2A1C', { edge: 3, lift: 3 }), f('M50 262l-13-9v18zM74 262l13-9v18z', C.oxblood, { stroke: C.ink, 'stroke-width': 1.4 }), dot(62, 262, 5, C.oxbloodLight, { stroke: C.ink, 'stroke-width': 1.4 })],
    head: () => [
      cut(S([[296, 190], [316, 142], [338, 96], [366, 62], [396, 76], [400, 116], [392, 160], [386, 214], [350, 236], [308, 226]]), '#A65A2E', { inner: [darn(330, 168, 24, 20, '#C98B4E', 14)] }),
      cut(S([[392, 40, 1], [374, 34], [352, 44, 1], [346, 60], [326, 72, 1], [330, 88], [306, 100, 1], [314, 118], [290, 132, 1], [302, 148], [280, 164, 1], [296, 178], [284, 194, 1], [312, 192], [330, 150], [350, 106], [376, 66]]), '#4E2A1C', { edge: 3, inner: ln('M370 44Q330 92 298 176M352 62Q326 104 302 150', '#8A5A3C', 1.8) }),
      cut(S([[372, 54, 1], [362, 18, 1], [390, 42, 1]], { rough: 0.5 }), '#8B4722', { edge: 3, lift: 3 }),
      cut(S([[360, 58], [384, 40], [410, 48], [434, 82], [458, 112], [472, 136], [466, 160], [442, 170], [418, 160], [396, 138], [370, 120], [356, 90]]), '#B4673A', { inner: [f('M392 40Q430 74 462 124L474 114L420 34z', C.paper), f(S([[424, 128], [450, 118], [476, 134], [470, 172], [438, 176], [416, 160]]).d, '#E2B48F', { stroke: C.ink, 'stroke-width': 1.3 })] }),
      cut(S([[384, 50, 1], [386, 12, 1], [408, 44, 1]], { rough: 0.5 }), '#B4673A', { edge: 3, lift: 3, inner: f('M389 46l0-22 11 20z', '#E2B48F') }),
      f('M424 154Q446 168 466 150Q464 166 444 168Q430 166 424 154z', '#5A1A26', { stroke: C.ink, 'stroke-width': 1.6 }), f('M433 157l3 7 7-1v-4zM445 160v6l8-2v-6zM455 157l1 6 6-4 1-6z', '#fffdf0', { stroke: C.ink, 'stroke-width': 1 }),
      oval(456, 134, 3.6, 5.4, C.ink, { transform: 'rotate(-24 456 134)' }), eyeBtn(402, 82, 9.5), ln('M388 72q11-10 24-2', C.ink, 3), ln('M389 71l-6-3M394 67l-4-5', C.ink, 2),
      ln('M376 62Q396 96 384 128M384 128Q410 132 424 126', C.ink, 6.5), ln('M376 62Q396 96 384 128M384 128Q410 132 424 126', C.gold, 4), dot(385, 127, 6, C.gold, { stroke: C.ink, 'stroke-width': 1.6 })],
  },
  camel: {
    cloth: '#D9A441', dark: '#9A6A22', top: 116,
    rear: [[218, 118, 1], [218, 300, 1], [186, 306], [144, 303], [108, 288], [96, 250], [104, 210], [134, 186], [164, 174], [186, 134], [204, 119]],
    front: [[262, 118, 1], [278, 122], [296, 140], [314, 176], [346, 186], [370, 212], [374, 250], [358, 290], [318, 304], [262, 300, 1]],
    rearIn: () => [darn(130, 232, 28, 24, '#F0D08A', 9), ln('M180 160q14-26 30-32M190 172q8-18 22-26', '#9A6A22', 1.8)],
    frontIn: () => [ln('M270 132q16 8 24 28M268 150q10 5 16 20', '#9A6A22', 1.8)],
    tail: () => [ln('M104 212Q66 214 64 264', C.ink, 9), ln('M104 212Q66 214 64 264', '#D9A441', 6), cut(S([[58, 262], [70, 262], [78, 286], [70, 306], [63, 296], [56, 308], [48, 286]]), '#7A4A20', { edge: 3, lift: 3, inner: ln('M60 268l-2 30M66 268l3 28', '#B9833B', 1.5) })],
    head: () => [
      cut(S([[306, 198], [338, 234], [384, 232], [414, 190], [426, 130], [418, 78], [388, 80], [386, 128], [370, 172], [336, 184]]), '#D9A441', { inner: [ln('M392 100l22-4M392 118l26-2M388 138l28 2M380 158l28 6', '#9A6A22', 1.6), f('M330 236Q392 240 418 186l10 40-40 30z', '#B9812F', { opacity: 0.8 })] }),
      ln('M362 236l-4 16M376 236l0 18M390 230l5 16M402 218l9 13', '#7A4A20', 4),
      cut(S([[384, 58, 1], [374, 38, 1], [398, 48, 1]], { rough: 0.4 }), '#B9812F', { edge: 3, lift: 3 }),
      cut(S([[382, 72], [398, 50], [426, 46], [452, 58], [472, 70], [478, 86], [470, 100], [474, 118], [464, 132], [450, 126], [440, 110], [412, 110], [388, 98]]), '#E2B257', { inner: [f(S([[446, 68], [482, 68], [484, 140], [444, 134], [448, 100]]).d, '#F0CF93', { stroke: C.ink, 'stroke-width': 1.2 })] }),
      cut(S([[396, 52], [402, 26, 1], [410, 40], [418, 22, 1], [422, 40], [434, 30, 1], [430, 52], [412, 56]]), '#7A4A20', { edge: 3, lift: 3 }),
      ln('M444 102Q458 106 472 98', C.ink, 2.6), ln('M462 78l8 4', C.ink, 3), ln('M456 118l1 6M464 118l0 6', '#7A4A20', 1.6),
      eyeBtn(424, 74, 10, '#C08F38'), ln('M412 78l-6 4M417 83l-4 6M424 86l0 6M431 84l3 6', C.ink, 2)],
  },
  cow: {
    cloth: '#F3EFE6', dark: '#B9AF9C',
    rear: [[218, 176, 1], [218, 302, 1], [186, 308], [142, 304], [106, 288], [96, 248], [98, 200], [112, 178], [150, 180], [186, 176]],
    front: [[262, 176, 1], [306, 170], [344, 180], [370, 206], [374, 250], [358, 292], [318, 306], [262, 302, 1]],
    rearIn: () => COW_SPOTS([[122, 206, 30, 3], [196, 268, 30, 4], [186, 180, 18, 8]]),
    frontIn: () => COW_SPOTS([[300, 186, 30, 5], [344, 268, 24, 6], [276, 286, 16, 9]]),
    under: () => cut(S([[150, 296], [204, 298], [202, 318], [198, 334, 1], [190, 334, 1], [187, 322], [182, 340, 1], [174, 340, 1], [172, 322], [166, 336, 1], [158, 334, 1], [156, 318], [148, 308]]), '#EFA9A0', { edge: 3, lift: 3, inner: ln('M156 304h42', '#B9635E', 2) }),
    tail: () => [ln('M100 188Q58 180 60 236T50 300', C.ink, 9), ln('M100 188Q58 180 60 236T50 300', '#F3EFE6', 6), cut(S([[46, 298], [56, 298], [64, 322], [56, 340], [50, 330], [42, 342], [36, 322]]), '#33303C', { edge: 3, lift: 3 })],
    head: () => [
      cut(S([[312, 196], [340, 152], [372, 130], [398, 160], [396, 214], [380, 246], [340, 248], [310, 230]]), '#F3EFE6', { inner: COW_SPOTS([[344, 196, 22, 12]]) }),
      cut(S([[352, 98], [336, 80], [338, 52], [352, 36, 1], [352, 58], [362, 76], [380, 84], [374, 100]]), '#D9BE8A', { edge: 3, inner: f('M330 30h30v26h-30z', '#6E5433') }),
      cut(S([[404, 86], [424, 74], [430, 50], [420, 32, 1], [444, 48], [446, 76], [430, 98], [410, 104]]), '#D9BE8A', { edge: 3, inner: f('M412 26h40v26h-40z', '#6E5433') }),
      cut(S([[362, 116], [336, 104], [312, 112], [308, 128], [330, 140], [360, 138]]), '#33303C', { edge: 3, inner: f('M352 122q-20-10-36-2q14 14 36 8z', '#EFA9A0') }),
      cut(S([[358, 104], [386, 86], [418, 94], [440, 122], [462, 150], [468, 178], [450, 198], [420, 196], [394, 178], [368, 152]]), '#F3EFE6', { inner: [COW_SPOTS([[384, 102, 32, 2]]), f(S([[424, 142], [456, 134], [480, 160], [474, 204], [430, 206], [406, 186]]).d, '#EFA9A0', { stroke: C.ink, 'stroke-width': 1.4 })] }),
      cut(S([[430, 188], [452, 188], [456, 212], [446, 224], [434, 216]]), '#D9727A', { edge: 2, lift: 3, inner: ln('M442 190l2 22', '#8d3540', 1.8) }), ln('M412 180Q436 196 464 182', C.ink, 2.6),
      oval(438, 160, 4.4, 5.6, C.ink), oval(458, 158, 3.6, 5, C.ink), eyeBtn(396, 122, 10), eyeBtn(424, 116, 7.5), ln('M384 108q10-9 22-2', '#F3EFE6', 3),
      f(S([[330, 224], [364, 240], [396, 226], [398, 236], [364, 252], [328, 236]]).d, C.oxblood, { stroke: C.ink, 'stroke-width': 1.6 }), cut(S([[354, 246], [376, 246], [386, 276], [392, 282, 1], [340, 282, 1], [346, 276]]), C.gold, { edge: 3, lift: 3 }), dot(366, 286, 6, C.goldDeep, { stroke: C.ink, 'stroke-width': 1.6 })],
  },
  ostrich: {
    cloth: '#C7517A', dark: '#86304F',
    rear: [[218, 176, 1], [218, 304, 1], [184, 312], [146, 306], [114, 284], [98, 246], [106, 204], [134, 178], [178, 170]],
    front: [[262, 176, 1], [304, 172], [342, 184], [366, 212], [368, 250], [350, 288], [314, 308], [262, 304, 1]],
    rearIn: () => ln('M120 210q12 12 24 0q12 12 24 0q12 12 24 0q12 12 24 0M108 236q12 12 24 0q12 12 24 0q12 12 24 0q12 12 24 0M118 262q12 12 24 0q12 12 24 0q12 12 24 0q12 12 24 0M138 286q12 12 24 0q12 12 24 0q12 12 24 0', '#F0A9BC', 2.6),
    frontIn: () => ln('M266 210q12 12 24 0q12 12 24 0q12 12 24 0M266 236q12 12 24 0q12 12 24 0q12 12 24 0q12 12 24 0M266 262q12 12 24 0q12 12 24 0q12 12 24 0M266 286q12 12 24 0q12 12 24 0', '#F0A9BC', 2.6),
    tail: () => [[-52, '#F3C6D0'], [38, '#F3C6D0'], [-26, '#E88FA9'], [14, '#E88FA9'], [-6, '#F7DCE0']].map(([a, c], i) => g(`rotate(${a} 108 214)`, cut(S([[108, 208], [84, 190], [52, 188], [24, 200], [14, 216], [26, 232], [54, 240], [86, 234], [110, 224]], { seed: i, rough: 2.4, step: 9 }), c, { edge: 3, lift: 3, inner: ln('M106 215H26M84 214l-14-14M84 215l-14 14M64 214l-14-14M64 215l-14 14M44 214l-10-10M44 215l-10 10', '#86304F', 1.5) }))).concat(cut(S([[96, 204], [128, 206], [128, 224], [96, 226]]), C.wood, { edge: 2, lift: 2, inner: ln('M104 204v22M112 204v22', C.gold, 3) })),
    head: () => [
      cut(S([[320, 200], [350, 158], [364, 110], [366, 56], [390, 52], [394, 108], [388, 164], [380, 224], [344, 236]]), '#EBC0B4', { inner: [f('M340 176L400 184V206L330 200zM356 134l44 6v20l-50-8zM362 96h40v18h-42z', '#C7517A', { opacity: 0.9 })] }),
      cut(S([[312, 206], [322, 186], [336, 196], [346, 182], [358, 196], [370, 184], [380, 198], [396, 194], [398, 214], [390, 226], [374, 220], [362, 236], [348, 222], [334, 234], [324, 218]]), '#F7DCE0', { edge: 3 }),
      ln('M368 26l-9-20M377 22l-2-22M386 23l8-19', C.ink, 4), dot(358, 5, 4.5, '#C7517A', { stroke: C.ink, 'stroke-width': 1.5 }), dot(375, -1, 4.5, '#C7517A', { stroke: C.ink, 'stroke-width': 1.5 }), dot(395, 3, 4.5, '#C7517A', { stroke: C.ink, 'stroke-width': 1.5 }),
      cut(S([[352, 44], [358, 24], [380, 16], [402, 24], [410, 42], [402, 60], [380, 68], [358, 60]]), '#EBC0B4', {}),
      cut(S([[398, 34], [424, 32], [454, 42], [464, 50], [440, 54], [404, 52]]), C.brass, { edge: 3, lift: 3 }), cut(S([[400, 56], [436, 57], [452, 60], [430, 70], [402, 66]]), C.goldDeep, { edge: 3, lift: 3 }), ln('M426 40l8 2', C.ink, 2.4),
      eyeBtn(390, 36, 12, '#C7517A'), eyeBtn(367, 38, 9, '#C7517A'), ln('M402 34l8-5M400 28l6-7M357 36l-6-4M359 31l-5-6', C.ink, 2.4)],
  },
  crocodile: {
    cloth: '#4F8A4B', dark: '#2C5531', top: 186,
    rear: [[218, 190, 1], [218, 304, 1], [186, 308], [140, 304], [104, 288], [92, 250], [102, 214], [136, 194], [180, 188]],
    front: [[262, 190, 1], [306, 186], [344, 194], [368, 216], [372, 252], [356, 290], [316, 306], [262, 304, 1]],
    rearIn: () => [f('M92 276Q150 292 220 282V320H90z', '#D8D79A'), ln('M110 290h108M128 299h90', '#2C5531', 1.4), ln('M130 222l8 6 8-6M160 216l8 6 8-6M188 224l8 6 8-6M146 246l8 6 8-6M176 250l8 6 8-6M120 256l8 6 8-6', '#2C5531', 2.2)],
    frontIn: () => [f('M260 282Q320 290 376 268V320H260z', '#D8D79A'), ln('M264 292h86M264 300h70', '#2C5531', 1.4), ln('M276 220l8 6 8-6M304 214l8 6 8-6M290 246l8 6 8-6M320 244l8 6 8-6', '#2C5531', 2.2)],
    crestR: () => cut(S([[112, 214, 1], [116, 180, 1], [140, 198, 1], [148, 166, 1], [172, 192, 1], [184, 160, 1], [206, 190, 1], [212, 172, 1], [218, 194, 1], [180, 206, 1]], { rough: 0.5 }), '#E0B04A', { edge: 3, lift: 3 }),
    crestF: () => cut(S([[262, 194, 1], [270, 162, 1], [290, 190, 1], [304, 158, 1], [324, 190, 1], [340, 166, 1], [352, 202, 1], [310, 206, 1]], { rough: 0.5 }), '#E0B04A', { edge: 3, lift: 3 }),
    tail: () => [cut(S([[112, 206, 1], [92, 194, 1], [88, 220, 1], [68, 210, 1], [66, 238, 1], [44, 232, 1], [46, 260, 1], [24, 258, 1], [40, 290, 1], [110, 270, 1]], { rough: 0.5 }), '#E0B04A', { edge: 3, lift: 3 }), cut(S([[116, 206], [84, 218], [54, 246], [30, 288], [8, 330, 1], [44, 326], [78, 306], [120, 294]]), '#4F8A4B', { inner: [f('M4 336Q60 316 124 286V340H0z', '#D8D79A'), ln('M92 230l6 8 8-5M68 256l6 8 8-5M48 284l6 8 8-5M96 262l6 8 8-5', '#2C5531', 2.2)] })],
    head: () => [
      cut(S([[330, 236], [362, 238], [402, 240], [446, 238], [470, 244], [468, 258], [436, 268], [380, 274], [336, 266]]), '#3F7440', { inner: f('M330 256Q400 262 476 250V280H330z', '#D8D79A') }),
      f('M346 214h116v32h-112z', '#7A2430', { stroke: C.ink, 'stroke-width': 1.5 }), f('M384 242l7-16 7 16zM406 243l7-16 7 16zM428 242l7-15 7 15zM448 243l5-12 6 11z', '#fffdf0', { stroke: C.ink, 'stroke-width': 1.4 }), f('M394 208l7 18 8-18zM416 208l7 18 8-18zM454 210l5 17 8-18z', '#fffdf0', { stroke: C.ink, 'stroke-width': 1.4 }), f('M435 208l7 18 8-18z', C.gold, { stroke: C.ink, 'stroke-width': 1.4 }),
      cut(S([[322, 214], [334, 182], [356, 160], [384, 162], [398, 180], [430, 186], [456, 180], [474, 188], [478, 206], [462, 214], [400, 214], [366, 220], [340, 246], [318, 240]]), '#5B9A55', { inner: [ln('M404 194l7 5 7-5M426 196l6 5 7-5', '#2C5531', 2), f('M318 230q30 16 48-14l-20 34h-30z', '#3F7440')] }),
      cut(S([[352, 166], [354, 146], [370, 136], [386, 144], [390, 164], [372, 174]]), '#5B9A55', { edge: 3, lift: 3 }), eyeBtn(372, 154, 10, '#3F7440'), oval(462, 190, 4.4, 3.2, C.ink), ln('M366 218Q376 226 384 216', C.ink, 2.4)],
  },
  moose: {
    cloth: '#4A6FA5', dark: '#2C446B',
    rear: [[218, 172, 1], [218, 300, 1], [186, 306], [146, 303], [112, 288], [102, 250], [108, 212], [138, 190], [182, 178]],
    front: [[262, 172, 1], [288, 156], [320, 150], [350, 168], [374, 206], [376, 250], [358, 290], [318, 305], [262, 300, 1]],
    rearIn: () => [darn(136, 216, 32, 26, '#8FB0D6', 7), ln('M112 270l10 8 10-8 10 8 10-8 10 8 10-8 10 8 10-8 10 8 10-8', '#B9CDE6', 2.6)],
    frontIn: () => [ln('M264 270l10 8 10-8 10 8 10-8 10 8 10-8 10 8 10-8 10 8', '#B9CDE6', 2.6)],
    tail: () => cut(S([[114, 196], [94, 184], [76, 190], [72, 208], [84, 222], [108, 222]], { rough: 2.2, step: 8 }), '#E4DCC6', { edge: 3, lift: 3 }),
    head: () => [
      cut(S([[302, 190], [324, 146], [356, 120], [390, 146], [392, 210], [366, 240], [324, 236]]), '#4A6FA5', { inner: ln('M326 220l8 8M338 226l8 8M352 226l6 9M320 200l8 8', '#B9CDE6', 2.4) }),
      cut(S([[374, 106], [352, 108], [324, 98], [298, 72], [286, 40, 1], [304, 52], [306, 22, 1], [322, 46], [330, 10, 1], [342, 42], [354, 12, 1], [362, 48], [372, 74], [388, 92]]), '#E5CFA0', { shade: '#A98B54', inner: ln('M372 98Q334 84 304 50M350 88Q336 66 330 34M362 88Q358 60 354 32', '#A98B54', 1.8) }),
      cut(S([[396, 98], [404, 74], [410, 46], [414, 10, 1], [428, 40], [440, 6, 1], [446, 40], [464, 16, 1], [462, 48], [480, 38, 1], [470, 72], [448, 96], [418, 106]]), '#E5CFA0', { shade: '#A98B54', inner: ln('M402 98Q440 84 464 48M420 90Q434 66 440 30M410 88Q416 60 418 32', '#A98B54', 1.8) }),
      cut(S([[360, 116], [338, 116], [326, 128], [346, 140], [366, 134]]), '#3B5A88', { edge: 3, lift: 3 }),
      cut(S([[388, 184], [414, 194], [416, 222], [408, 248, 1], [398, 230], [388, 206]]), '#3B5A88', { edge: 3, lift: 3, inner: ln('M400 200l4 34M408 202l1 30', '#8FB0D6', 1.8) }),
      cut(S([[358, 114], [380, 98], [404, 104], [426, 130], [452, 146], [474, 164], [476, 190], [454, 204], [424, 198], [396, 178], [368, 150]]), '#5B80B5', { inner: [f(S([[432, 146], [462, 144], [484, 168], [480, 208], [438, 208], [418, 180]]).d, '#8FB0D6', { stroke: C.ink, 'stroke-width': 1.3 })] }),
      oval(458, 168, 5.4, 4, C.ink, { transform: 'rotate(30 458 168)' }), ln('M424 184Q446 198 470 188', C.ink, 2.6), eyeBtn(396, 130, 10, '#3B5A88'), ln('M452 60l10 18', C.woodDeep, 1.4), g('translate(456 76) rotate(12)', box(0, 0, 24, 15, C.paper, { stroke: C.ink, 'stroke-width': 1.2 }), T(12, 11, 'PROP', { size: 7.5 }))],
  },
};
const POSES = { stand: [[-3, 2, 0], [5, -2, 0]], 1: [[-3, 5, 42], [12, -12, 40]], 2: [[-15, -6, 10], [13, 4, 0]], 3: [[-24, -30, 26], [25, 8, -8]], 4: [[-34, -52, 34], [36, 14, -16]], 5: [[-46, -96, 34], [58, 34, -26]], sad: [[8, -8, 0], [-6, 10, 0]], air: [[-50, -110, 20], [40, 90, 0]] };
function boot(seat) {
  const col = SEATS[seat].color;
  return [cut(S([[-15, -14, 1], [14, -14, 1], [15, 2], [26, 7], [35, 16], [35, 25, 1], [-15, 25, 1], [-14, 6]], { rough: 0.4 }), col, { edge: 3, lift: 3, dx: 3, dy: 4, inner: [ln('M-18-8h36', dk(col, 0.5), 4)] }), f('M-16 20h52v8h-52z', C.ink), box(-16, 23, 15, 8, C.ink), ln('M7 0l9 4M5 6l9 5', C.paper, 2), badge(seat, -4, 5, 0.72)];
}
function leg(hx, hy, [th, sh, ft], cloth, seat, name) {
  const o = { edge: 3, lift: 3, dx: 5, dy: 1 }, limp = seat == null;
  if (limp) return h('g', { class: 'hh-leg hh-leg-' + name, transform: `rotate(${-th} ${hx} ${hy})` }, cut(S([[hx - 17, hy - 12], [hx + 17, hy - 12], [hx + 14, hy + 34], [hx + 18, hy + 78, 1], [hx - 16, hy + 80, 1], [hx - 13, hy + 34]]), cloth, { ...o, inner: [ln(`M${hx - 18} ${hy + 70}h40`, dk(cloth, 0.45), 4), ln(`M${hx - 8} ${hy + 20}l8 7M${hx + 6} ${hy + 40}l-9 8`, dk(cloth, 0.5), 1.8)] }), oval(hx + 1, hy + 80, 14, 4, C.ink));
  return h('g', { class: 'hh-leg hh-leg-' + name, transform: `rotate(${-th} ${hx} ${hy})` },
    h('g', { transform: `translate(${hx} ${hy + 42}) rotate(${th - sh})` }, h('g', { transform: `translate(0 44) rotate(${sh * 0.55 + ft})` }, boot(seat)), cut(S([[-15, -8], [15, -8], [13, 22], [15, 38, 1], [-15, 38, 1], [-13, 20]]), cloth, { ...o, inner: ln('M-17 32h36', dk(cloth, 0.4), 3) })),
    cut(S([[hx - 20, hy - 14], [hx + 20, hy - 14], [hx + 18, hy + 26], [hx + 13, hy + 50], [hx - 13, hy + 50], [hx - 18, hy + 26]]), cloth, { ...o, inner: ln(`M${hx - 9} ${hy + 36}q8 7 17 1M${hx - 6} ${hy + 43}q6 4 12 0`, dk(cloth, 0.5), 1.8) }));
}
// Frayed cloth hanging from an open seam: 'loose' trails after a lone half, 'torn' is what a rip leaves
function frayed(kind, part, how) {
  const p = PARTS[kind], top = p.top || 174, x = part === 'rear' ? REAR.x : FRONT.x, s = part === 'rear' ? 1 : -1, c = dk(p.cloth, 0.22);
  if (how === 'loose') return [cut(S([[x - s * 6, top, 1], [x + s * 22, top + 16], [x + s * 30, 250], [x + s * 52, 306], [x + s * 74, 356], [x + s * 92, 384, 1], [x + s * 66, 378, 1], [x + s * 52, 390, 1], [x + s * 34, 372, 1], [x + s * 20, 384, 1], [x + s * 6, 330], [x - s * 6, 302, 1]]), c, { inner: [ln(`M${x + s * 6} ${top + 20}Q${x + s * 12} 290 ${x + s * 46} 370M${x + s * 16} ${top + 40}Q${x + s * 24} 290 ${x + s * 62} 364`, dk(c, 0.4), 2.4), darn(x + s * 24 - 10, 300, 20, 17, C.oxbloodLight, 14)] }), ln(`M${x + s * 24} 196q${s * 14} 6 ${s * 10} 18M${x + s * 32} 240q${s * 16} 2 ${s * 20} 14`, C.paper, 2.4)];
  const e = zig([[x + s * 4, top - 2], [x + s * 4, 302]], s * 17, 10); return [cut(S([[x - s * 12, top - 2, 1], ...e, [x - s * 12, 302, 1]], { sharp: true, step: 60 }), c, { edge: 3, lift: 3 }), ln(`M${x + s * 20} ${top + 14}q${s * 16} 4 ${s * 12} 20M${x + s * 20} 232q${s * 20} 0 ${s * 18} 18M${x + s * 18} 284q${s * 14} 6 ${s * 8} 22`, C.paper, 2.4)];
}
function halfG(kind, part, { seat = null, pose = 'stand', open = null, mood = 'startled', showActor } = {}) {
  const p = PARTS[kind], R = part === 'rear', side = R ? REAR : FRONT, legs = POSES[pose] || POSES.stand, look = { shade: p.dark };
  const far = seat == null ? dk(p.cloth, 0.3) : dk(p.cloth, 0.25);
  return h('g', { class: `hh-half hh-${part}` },
    R ? h('g', { class: 'hh-tail', style: { transformBox: 'view-box', transformOrigin: '108px 210px' } }, p.tail()) : null,
    leg(side.hips[1], 290, legs[1], far, seat, 'far'),
    showActor && seat != null ? g(`translate(${R ? 206 : 142} ${Math.max(p.top || 174, 150) - 40}) scale(.8) rotate(${R ? 26 : -26} 80 110)`, h('g', { class: 'hh-popout' }, actorG(seat, mood, { edge: 4 }))) : null,
    open ? frayed(kind, part, open) : null,
    R && p.under ? p.under() : null, R && p.crestR ? p.crestR() : null, !R && p.crestF ? p.crestF() : null,
    leg(side.hips[0], 292, legs[0], p.cloth, seat, 'near'),
    cut(S(p[part]), p.cloth, { ...look, dx: 8, dy: 12, inner: [R ? p.rearIn() : p.frontIn(), flecks(90, 110, 290, 200, 60, kind + part)] }),
    R ? null : h('g', { class: 'hh-head', style: { transformBox: 'view-box', transformOrigin: '345px 215px' } }, p.head()));
}
// The stretchy panel and tonight's stitches. seam = lasting stitches, tonight = after twists, popped = lost to tomatoes, strained = struts counted so far
function seamG(kind, { seam = 5, tonight = seam, popped = 0, strained = 0 } = {}) {
  const p = PARTS[kind], top = p.top || 174, c = dk(p.cloth, 0.2), all = Math.max(seam, tonight), y0 = Math.max(top + 14, 188), gap = Math.min(20, (296 - y0) / Math.max(1, all - 1)), start = (y0 + 296) / 2 - gap * (all - 1) / 2;
  const row = Array.from({ length: all }, (_, i) => {
    const y = start + i * gap, gone = i >= tonight, pop = !gone && i >= tonight - popped, hot = !gone && !pop && i < strained, extra = i >= seam && !gone;
    const d = hot ? `M221 ${y - 1}L259 ${y - 1}` : `M225 ${y - 2.5}L255 ${y + 2.5}`;
    return h('g', { class: 'hh-stitch' + (hot ? ' is-strained' : '') + (pop ? ' is-popped' : '') + (gone ? ' is-damp' : ''), 'data-i': i }, dot(223, y - 2, 2.4, C.ink), dot(257, y + 2, 2.4, C.ink),
      gone ? ln(d, C.paper, 2, { 'stroke-dasharray': '2 6', opacity: 0.7 }) : pop ? ln(`M225 ${y - 2}q8 1 7 9q-5 4-6-1M255 ${y + 2}q-8-2-8 5`, C.paper, 2.6) : [ln(d, C.ink, 7.5), ln(d, hot ? C.tomato : extra ? C.gold : C.paper, 4.6), ln(d, '#fff', 1.2, { opacity: 0.6 })]);
  });
  return h('g', { class: 'hh-seam', style: { transformBox: 'view-box', transformOrigin: '240px 240px' } }, cut(S([[212, top, 1], [268, top, 1], [268, 302, 1], [212, 302, 1]], { step: 26 }), c, { edge: 0, lift: 0, dx: 4, dy: 0, inner: ln(`M240 ${top}V304`, C.ink, 3) }), row);
}
function beastG(kind, { rear = null, front = null, poses = [], state = 'whole', ...o } = {}) {
  const s = (v) => (v == null ? null : seatOf(v)), torn = state === 'ripped';
  return h('g', { class: 'hh-beast is-' + state }, h('g', { class: 'hh-move-rear', transform: torn ? 'translate(-88 6) rotate(-9 150 390)' : null }, halfG(kind, 'rear', { seat: s(rear), pose: poses[0] || (torn ? 'sad' : 'stand'), open: torn ? 'torn' : null, showActor: torn })),
    torn ? null : seamG(kind, o), h('g', { class: 'hh-move-front', transform: torn ? 'translate(88 6) rotate(9 330 390)' : null }, halfG(kind, 'front', { seat: s(front), pose: poses[1] || (torn ? 'sad' : 'stand'), open: torn ? 'torn' : null, showActor: torn })));
}
const shadowG = (cx, w, y = 392) => oval(cx, y, w, 11, C.ink, { opacity: 0.3 });
export function beast(o = {}) { const k = beastKey(o.kind), torn = o.state === 'ripped'; return svg(torn ? 736 : 496, 420, { origin: [torn ? -122 : -4, -10], cls: 'hh-beast-svg', label: BEASTS[k].name, ...o }, o.ground === false ? null : shadowG(236, torn ? 230 : 160), beastG(k, { ...o, poses: o.struts || o.poses || [] })); }
export function half(o = {}) { const k = beastKey(o.kind), R = o.part !== 'front'; return svg(R ? 320 : 330, 420, { origin: [R ? 0 : 160, -10], cls: 'hh-half-svg', label: 'Half a ' + BEASTS[k].name, ...o }, o.ground === false ? null : shadowG(R ? 170 : 320, 100), halfG(k, R ? 'rear' : 'front', { seat: o.player == null && o.seat == null ? null : seatOf(o.player ?? o.seat), pose: o.strut || 'stand', open: o.open === undefined ? 'loose' : o.open, showActor: o.showActor, mood: o.mood })); }
export function seamPanel(o = {}) { const k = beastKey(o.kind); return svg(60, 210, { origin: [210, 106], ...o }, seamG(k, o)); }
const HEADBOX = { horse: [276, 4, 210], camel: [294, 16, 210], cow: [296, 28, 206], ostrich: [298, -10, 190], crocodile: [308, 108, 178], moose: [280, 2, 210] };
export function beastHead(o = {}) { const k = beastKey(o.kind), [x, y, w] = HEADBOX[k]; return svg(w, w, { origin: [x, y], label: BEASTS[k].name, ...o }, PARTS[k].head()); }
// A cameo for lists and buttons: the head on a round paper medallion
function cameoG(k, { ring = C.gold, back = C.teal } = {}) { const [x, y, w] = HEADBOX[k], id = uid('m'), s = (k === 'moose' || k === 'crocodile' ? 150 : 166) / w; return [cut(ell(100, 100, 92, 92, 18), ring, { edge: 4 }), dot(100, 100, 80, back, { stroke: C.ink, 'stroke-width': 2 }), h('defs', h('clipPath', { id }, dot(100, 100, 79)), null), g({ 'clip-path': `url(#${id})` }, ln(hatchD(20, 20, 180, 180, 9), '#fff', 1, { opacity: 0.13 }), g(`translate(${100 - (x + w / 2) * s} ${106 - (y + w / 2) * s}) scale(${n1(s * 100) / 100})`, PARTS[k].head()))]; }
export function beastCameo(o = {}) { const k = beastKey(o.kind); return svg(204, 208, { origin: [-2, -2], label: BEASTS[k].name, ...o }, cameoG(k, { ring: o.picked ? C.gold : '#D8BE86', back: o.back || (k === 'crocodile' ? C.oxblood : C.teal) })); }

// ---------------------------------------------------------------- lettering: hand-cut slab capitals, 100 units tall
const GLYPH = {
  H: [96, 'M0 0H46V16H37V41H59V16H50V0H96V16H87V84H96V100H50V84H59V59H37V84H46V100H0V84H9V16H0Z'],
  A: [100, 'M27 0H67L91 84H100V100H56V84H64L60 72H38L34 84H43V100H0V84H9L33 16H27ZM49 30L43 55H55Z'],
  L: [80, 'M0 0H48V16H38V82H62V62H80V100H0V84H10V16H0Z'],
  F: [82, 'M0 0H80V36H64V18H38V41H60V59H38V84H50V100H0V84H10V16H0Z'],
  E: [84, 'M0 0H80V32H64V18H38V41H58V58H38V82H66V66H84V100H0V84H10V16H0Z'],
  O: [100, 'M50-2C80-2 100 20 100 50S80 102 50 102S0 80 0 50S20-2 50-2ZM50 17C36 17 30 30 30 50S36 83 50 83S70 70 70 50S64 17 50 17Z'],
  R: [102, 'M0 0H58C83 0 94 12 94 29C94 44 86 52 73 56L87 84H102V100H67L46 60H38V84H48V100H0V84H10V16H0ZM38 17V43H54C62 43 65 38 65 30S62 17 54 17Z'],
  S: [86, 'M80 0V34H64C62 22 54 16 43 16C34 16 29 20 29 26C29 34 39 36 53 40C74 45 86 52 86 71C86 90 70 102 47 102C35 102 25 98 19 91L18 100H0V64H18C21 78 31 86 44 86C54 86 58 82 58 76C58 68 48 66 35 62C14 57 2 48 2 30C2 12 17-2 39-2C50-2 58 2 64 9L65 0Z'],
};
const wordW = (word, gap = 7) => [...word].reduce((w, c) => w + (c === ' ' ? 34 : GLYPH[c][0] + gap), -gap);
// Letters as thick card: extruded side, cream margin, gold face with an engraved lower half, each a little crooked and hung from string
function wordG(word, { x = 0, y = 0, scale = 1, face = C.gold, side = C.oxbloodDeep, gap = 7, hang = 0, wobble = 1, seed = 'w' } = {}) {
  const r = rnd(word + seed); let cx = 0;
  return g(`translate(${x} ${y}) scale(${scale})`, [...word].map((c) => {
    if (c === ' ') { cx += 34; return null; }
    const [w, d] = GLYPH[c], at = cx, id = uid('l'); cx += w + gap; const rot = (r() - 0.5) * 5 * wobble, up = (r() - 0.5) * 7 * wobble;
    return h('g', { class: 'hh-letter', transform: `translate(${n1(at)} ${n1(up)}) rotate(${n1(rot)} ${w / 2} 50)` },
      hang ? [w * 0.22, w * 0.78].map((sx) => string(sx, -hang, sx, 4, 2.2 / Math.max(0.5, scale))) : null,
      f(d, C.ink, { opacity: 0.35, stroke: C.ink, 'stroke-width': 14, 'stroke-linejoin': 'round', transform: 'translate(9 13)' }),
      [8, 6, 4, 2].map((k) => f(d, side, { stroke: side, 'stroke-width': 12, 'stroke-linejoin': 'round', transform: `translate(${k * 0.7} ${k})` })),
      f(d, C.paper, { stroke: C.paperEdge, 'stroke-width': 11.5, 'stroke-linejoin': 'round' }), f(d, C.paper, { stroke: C.paper, 'stroke-width': 10, 'stroke-linejoin': 'round' }),
      h('defs', h('clipPath', { id }, h('path', { d, 'clip-rule': 'evenodd' }))),
      h('g', { 'clip-path': `url(#${id})` }, box(-4, -6, w + 8, 112, face), box(-4, 50, w + 8, 60, mix(face, C.goldDeep, 0.35)), ln(hatchD(-4, 52, w + 4, 106, 6, 0.3), mix(face, C.woodDeep, 0.55), 1.8), f(d, 'none', { stroke: '#fff6da', 'stroke-width': 6, transform: 'translate(3 4)', opacity: 0.75 })),
      f(d, 'none', { stroke: C.ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  }));
}
export function title(o = {}) { // variant: 'stack' (two lines) or 'line'
  if (o.variant === 'line') { const W = wordW('HALF A HORSE') + 40; return svg(W, 150, { origin: [-18, -18], label: 'Half a Horse', ...o }, wordG('HALF A HORSE', { hang: o.hang || 0 })); }
  return svg(560, 260, { origin: [-20, -20], label: 'Half a Horse', ...o }, wordG('HALF A', { x: (520 - wordW('HALF A') * 0.92) / 2, scale: 0.92, hang: o.hang || 0 }), wordG('HORSE', { x: (520 - wordW('HORSE') * 1.06) / 2, y: 118, scale: 1.06 }));
}

// ---------------------------------------------------------------- scenery
const W = 1440, H = 848;
function floorG(y0, tone = C.wood, y1 = H, w = W) {
  const cx = w / 2, id = uid('f'); let d = '', k = '';
  for (let i = -16; i <= 16; i++) d += `M${n1(cx + i * w * 0.056)} ${y0}L${n1(cx + i * w * 0.105)} ${y1}`;
  const r = rnd('floor' + y0); for (let i = 0; i < 40; i++) { const t = r(), y = y0 + (y1 - y0) * (0.1 + 0.9 * r()), s = 0.056 + 0.049 * (y - y0) / (y1 - y0), x = cx + (Math.floor(t * 32) - 16) * w * s; k += `M${n1(x)} ${n1(y)}h${n1(w * s)}`; }
  return h('g', { class: 'hh-floor' }, h('defs', h('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, h('stop', { offset: 0, 'stop-color': dk(tone, 0.5) }), h('stop', { offset: 0.35, 'stop-color': dk(tone, 0.12) }), h('stop', { offset: 1, 'stop-color': tone }))),
    box(0, y0, w, y1 - y0, `url(#${id})`), ln(d, dk(tone, 0.65), 2, { opacity: 0.8 }), ln(k, dk(tone, 0.65), 2, { opacity: 0.55 }), flecks(0, y0, w, y1 - y0, 260, 'boards', C.woodDeep, 0.35, 1.5), box(0, y0, w, 7, C.ink, { opacity: 0.45 }));
}
const cloud = (x, y, k = 1, fill = C.cloud, up = y) => g(`translate(${x} ${y}) scale(${k})`, h('g', { class: 'hh-sway' }, string(-50, -up / k, -50, -20, 1.6 / k), string(50, -up / k, 50, -24, 1.6 / k), cut(S([[-110, 20], [-116, -6], [-92, -24], [-70, -20], [-58, -46], [-26, -54], [0, -38], [18, -60], [54, -56], [70, -30], [98, -30], [118, -6], [108, 22], [60, 26], [0, 22], [-60, 27]]), fill, { lift: 8, inner: ln('M-92 4q14-16 30-4q12-26 38-10M10-14q18-22 42-4q16-12 34 2M-60 14h50M30 12h44', C.paperEdge, 2) })));
const hill = (pts, fill, inner) => cut(S(pts, { step: 26, rough: 1.4 }), fill, { lift: -7, dx: 10, dy: -16, hatch: 8, inner, edge: 5, shade: dk(fill, 0.25) });
const faceMoon = (x, y, r, fill = C.gold, rays) => g(`translate(${x} ${y})`, h('g', { class: 'hh-sway' }, string(0, -y, 0, -r, 2), rays ? cut(S(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 6.2832, q = i % 2 ? r * 1.12 : r * (i % 4 ? 1.36 : 1.56); return [Math.cos(a) * q, Math.sin(a) * q, 1]; }), { sharp: true, step: 60 }), C.brass, { lift: 8 }) : null, cut(ell(0, 0, r, r, 18), fill, { lift: 8, dx: r * 0.12, dy: r * 0.1, hatch: 6 }),
  oval(-r * 0.34, -r * 0.1, r * 0.13, r * 0.09, C.ink), oval(r * 0.3, -r * 0.1, r * 0.13, r * 0.09, C.ink), ln(`M${-r * .52} ${-r * .3}q${r * .18} ${-r * .14} ${r * .36} 0M${r * .14} ${-r * .3}q${r * .18} ${-r * .14} ${r * .36} 0M0 ${-r * .08}q${r * .16} ${r * .26} ${-r * .04} ${r * .3}M${-r * .3} ${r * .42}q${r * .3} ${r * .2} ${r * .56} ${-r * .06}`, C.ink, r * 0.045), oval(-r * 0.52, r * 0.2, r * 0.15, r * 0.1, C.rouge, { opacity: 0.6 }), oval(r * 0.5, r * 0.18, r * 0.15, r * 0.1, C.rouge, { opacity: 0.6 })));
const sky = (top, bottom, y1 = 620) => { const n = 8; return h('g', Array.from({ length: n }, (_, i) => box(0, y1 / n * i, W, y1 / n + 1, mix(top, bottom, i / (n - 1)))), ln(Array.from({ length: 78 }, (_, i) => `M0 ${i * 8}H${W}`).join(''), C.ink, 1, { opacity: 0.13 }), flecks(0, 0, W, y1, 300, 'sky', '#fff', 0.1)); };
const tree = (x, y, k = 1, fill = C.teal, flip) => g(`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`, cut(S([[-22, 0, 1], [-14, -120], [-52, -190], [-40, -196], [-10, -150], [-4, -230], [8, -230], [10, -160], [46, -210], [56, -202], [20, -120], [26, 0, 1]]), C.woodDeep, { lift: 7, inner: ln('M-6 0Q-2-90 0-160M8 0Q8-70 8-130', C.woodLight, 2) }),
  [[-60, -220, 74, 54], [50, -240, 80, 58], [-8, -290, 88, 64]].map(([a, b, rx, ry], i) => cut(ell(a, b, rx, ry, 11, { rough: 6, step: 12, seed: i + x }), mix(fill, C.tealLight, i * 0.25), { lift: 7, dx: 9, dy: 10, hatch: 6, inner: ln(`M${a - 40} ${b}q8-10 16 0q8-10 16 0M${a} ${b - 20}q8-10 16 0q8-10 16 0M${a + 4} ${b + 18}q8-10 16 0q8-10 16 0`, C.paper, 2, { opacity: 0.45 }) })));
const waves = (y, fill, amp = 26, off = 0, cls = '') => { let d = `M-90 ${y + 260}V${y}`; for (let x = -90 + off; x < W + 120; x += 92) d += `C${x + 24} ${y - amp} ${x + 62} ${y - amp * 1.3} ${x + 76} ${y - 6}C${x + 60} ${y - 14} ${x + 56} ${y + 8} ${x + 92} ${y}`; d += `V${y + 260}Z`; return h('g', { class: 'hh-wave ' + cls }, cut(raw(d, -90, y - amp, W + 120, y + 260), fill, { lift: -6, dx: 6, dy: -12, hatch: 9, edge: 5, shade: dk(fill, 0.25) })); };
const SCENES = {
  heath: () => [sky('#2C6C72', '#F0C989'), faceMoon(1080, 190, 72), cloud(330, 200, 1.1), cloud(760, 150, 0.8, '#D8CDB4'), cloud(1300, 290, 0.75),
    hill([[-40, 700, 1], [-40, 470, 1], [180, 420], [400, 480], [640, 430], [900, 490], [1160, 430], [1480, 480, 1], [1480, 700, 1]], '#5E9E93'),
    g('translate(660 306)', cut(S([[0, 150, 1], [0, 40, 1], [14, 40, 1], [14, 50, 1], [28, 50, 1], [28, 40, 1], [44, 40, 1], [44, 80, 1], [80, 76, 1], [80, 0, 1], [94, 0, 1], [94, 12, 1], [108, 12, 1], [108, 0, 1], [124, 0, 1], [118, 40, 1], [130, 60, 1], [122, 150, 1]], { sharp: true, step: 40 }), '#3F7F7A', { inner: [f('M14 70h12v24h-12zM94 34h12v26h-12zM56 150v-34q14-18 28 0v34z', C.gold)] })),
    hill([[-40, 720, 1], [-40, 540, 1], [240, 500], [520, 560], [820, 500], [1120, 550], [1480, 500, 1], [1480, 720, 1]], '#3C7F78', ln('M80 560l8-14M96 562l4-16M420 566l8-14M436 568l4-16M900 536l8-14M916 538l4-16M1240 548l8-14M1256 548l4-16', C.paper, 2.4, { opacity: 0.6 })),
    tree(190, 610, 1.15), tree(1290, 616, 1.25, '#2A6B66', true), g('translate(930 540)', cut(S([[-6, 74, 1], [-6, 0, 1], [6, 0, 1], [6, 74, 1]], { sharp: true }), C.woodLight, { lift: 4 }), cut(S([[-70, 4, 1], [50, 0, 1], [76, 18, 1], [52, 36, 1], [-70, 34, 1]], { sharp: true }), C.woodLight, { lift: 4 }), T(-4, 26, 'DOOM', { size: 21 }))],
  castle: () => [sky('#3A1622', '#7C4A3A'), box(0, 0, W, 620, C.oxbloodDeep, { opacity: 0.35 }), ln(Array.from({ length: 15 }, (_, r) => Array.from({ length: 16 }, (_, i) => `M${i * 96 + (r % 2) * 48} ${r * 42}v42`).join('') + `M0 ${r * 42}H${W}`).join(''), '#000', 2, { opacity: 0.18 }),
    [250, 720, 1190].map((x, i) => g(`translate(${x} 0)`, cut(S([[-104, 610, 1], [-104, 260], [-70, 160], [0, 90, 1], [70, 160], [104, 260], [104, 610, 1]]), i === 1 ? '#2C6C72' : C.tealDeep, { lift: -6, inner: [i === 1 ? [dot(26, 250, 44, C.gold), dot(6, 240, 40, '#2C6C72')] : null, ln('M0 90V610M-104 280H104M-104 430H104', C.paper, 5, { opacity: 0.55 }), ln('M-60 200l3 0M-30 330l3 0M50 180l3 0M66 340l3 0M-70 380l3 0', C.paper, 5)] }))),
    [485, 955].map((x) => [cut(S([[x - 44, 620, 1], [x - 36, 580, 1], [x - 30, 130, 1], [x - 48, 96, 1], [x + 48, 96, 1], [x + 30, 130, 1], [x + 36, 580, 1], [x + 44, 620, 1]], { step: 40 }), '#8C7B63', { lift: 9, dx: 14, dy: 0, inner: ln(`M${x - 12} 130V580M${x + 8} 130V580`, C.woodDeep, 2) }), g(`translate(${x} 170)`, cut(S([[-34, 0, 1], [34, 0, 1], [34, 170, 1], [0, 140, 1], [-34, 170, 1]], { step: 30 }), C.oxbloodLight, { lift: 6, inner: [ln('M-26 6V152M26 6V152', C.gold, 3)] }), g('translate(-17 50) scale(.17)', cameoG('horse', { ring: C.gold, back: C.oxblood })))]),
    g('translate(720 470)', cut(S([[-70, 150, 1], [-62, -60, 1], [-76, -96, 1], [-40, -80, 1], [0, -124, 1], [40, -80, 1], [76, -96, 1], [62, -60, 1], [70, 150, 1]], { step: 30 }), C.brass, { lift: 8, inner: f('M-46-40H46V60H-46z', C.oxblood, { stroke: C.ink, 'stroke-width': 2 }) }), cut(S([[-84, 60, 1], [84, 60, 1], [84, 88, 1], [-84, 88, 1]]), C.goldDeep, { lift: 5 }))],
  sea: () => [sky('#1B3A4C', '#8FB5A2'), faceMoon(300, 180, 58, '#F2E3BC'), cloud(640, 170, 1.25, '#7F98A0'), cloud(1130, 220, 1.2, '#B9C2B4'), ln('M690 214l-26 50h26l-30 60', C.ink, 12), ln('M690 214l-26 50h26l-30 60', C.gold, 7), waves(440, '#4F938A', 30, 0, 'hh-wave-1'),
    g('translate(900 330)', h('g', { class: 'hh-bob' }, ln('M0 120V-150', C.ink, 12), ln('M0 120V-150', C.woodLight, 7), cut(S([[-12, -130, 1], [-120, -20], [-104, 40, 1], [-12, 46, 1]]), C.paper, { lift: 6, inner: ln('M-100 0Q-60 10-12-4', C.oxblood, 8) }), cut(S([[12, -140, 1], [96, -30], [84, 40, 1], [12, 46, 1]]), C.paper, { lift: 6, inner: ln('M10-20Q50-4 94-16', C.oxblood, 8) }), cut(S([[0, -150, 1], [54, -168, 1], [40, -150, 1], [54, -132, 1], [0, -134, 1]]), C.oxbloodLight, { lift: 3, edge: 3 }), cut(S([[-160, 60, 1], [150, 60, 1], [178, 40, 1], [130, 130], [-110, 134]]), C.wood, { lift: 6, inner: [ln('M-150 84H160', C.gold, 5), dot(-70, 104, 9, C.ink), dot(-10, 104, 9, C.ink), dot(50, 104, 9, C.ink)] }))),
    waves(510, '#2F7672', 34, -40, 'hh-wave-2'), g('translate(170 540)', cut(S([[-34, 90, 1], [-24, -150, 1], [24, -150, 1], [34, 90, 1]], { step: 30 }), C.paper, { lift: 8, dx: 12, dy: 0, inner: f('M-40-90H40V-40H-40zM-40 20H40V70H-40z', C.oxbloodLight) }), cut(S([[-30, -150, 1], [-20, -196, 1], [0, -214, 1], [20, -196, 1], [30, -150, 1]]), C.gold, { lift: 5 })), waves(590, C.teal, 34, 0, 'hh-wave-3')],
  forest: () => [sky('#123B3E', '#6FA08A'), faceMoon(730, 170, 60, '#F2E3BC'), [120, 330, 520, 900, 1100, 1330].map((x, i) => g(`translate(${x} 600)`, cut(S([[-26, 0, 1], [-16, -300], [-24, -620, 1], [24, -620, 1], [16, -300], [28, 0, 1]], { step: 40 }), '#2D6A66', { lift: 7, dx: 9, dy: 0, inner: ln('M-4 0Q2-200-4-600', C.tealDeep, 3) }))),
    hill([[-40, 720, 1], [-40, 540, 1], [300, 520], [700, 556], [1100, 516], [1480, 546, 1], [1480, 720, 1]], '#2F7672'), tree(60, 640, 1.7, C.teal), tree(1390, 646, 1.75, C.teal, true), tree(330, 610, 1.05, '#2A6B66'), tree(1120, 612, 1.1, '#2A6B66', true),
    g('translate(1048 336)', cut(S([[-26, 40], [-30, -6], [-24, -36, 1], [-10, -28], [10, -28], [24, -36, 1], [30, -6], [26, 40], [0, 52]]), C.woodLight, { lift: 4, inner: ln('M-10 16q10 8 20 0M-10 28q10 8 20 0', C.woodDeep, 2) }), eyeBtn(-11, -8, 9), eyeBtn(11, -8, 9), f('M-4 2h8l-4 9z', C.gold, { stroke: C.ink, 'stroke-width': 1.3 })),
    g('translate(620 576)', cut(S([[-20, 40, 1], [-12, 0], [12, 0], [20, 40, 1]]), C.paper, { lift: 4 }), cut(S([[-42, 4], [-30, -24], [0, -36], [30, -24], [42, 4], [0, 10]]), C.oxbloodLight, { lift: 4, inner: [dot(-16, -10, 6, C.paper), dot(8, -20, 7, C.paper), dot(24, -4, 5, C.paper)] }))],
  finale: ({ focus = 0, X = focus > 0 ? focus : 720, Y = focus > 0 ? 326 : 400 } = {}) => [box(0, 0, W, 640, '#E3A948'), h('g', { class: 'hh-rays', style: { transformBox: 'view-box', transformOrigin: `${X}px ${Y}px` } }, Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.2832, b = a + 0.131; return f(`M${X} ${Y}L${n1(X + 1500 * Math.cos(a))} ${n1(Y + 1500 * Math.sin(a))}L${n1(X + 1500 * Math.cos(b))} ${n1(Y + 1500 * Math.sin(b))}Z`, i % 2 ? '#F4D98F' : C.oxbloodLight, { stroke: C.paper, 'stroke-width': 4 }); })), ln(Array.from({ length: 78 }, (_, i) => `M0 ${i * 8}H${W}`).join(''), C.ink, 1, { opacity: 0.1 }),
    focus < 0 ? null : faceMoon(X, Y, 92, C.gold, true), X === 720 ? [cloud(230, 330, 1), cloud(1230, 320, 1)] : null, hill([[-40, 760, 1], [-40, 560], [60, 510], [170, 545], [270, 490], [400, 540], [520, 480], [640, 530], [760, 474], [900, 530], [1010, 484], [1130, 540], [1250, 494], [1370, 540], [1480, 510, 1], [1480, 760, 1]], C.cloud)],
  wardrobe: () => { const r = rnd('brick'); let mortar = '', bricks = [];
    for (let y = 0; y < 17; y++) { mortar += `M0 ${y * 38}H${W}`; for (let x = 0; x < 17; x++) { const bx = x * 88 - (y % 2) * 44; mortar += `M${bx} ${y * 38}v38`; if (r() < 0.2) bricks.push(box(bx + 2, y * 38 + 2, 84, 34, r() < 0.5 ? '#1C4F50' : '#0F3438')); } }
    const flat = (x, y, w, hh, rot) => g(`translate(${x} ${y}) rotate(${rot})`, cut(rect(0, 0, w, hh), '#A88E63', { lift: 9, dx: 0, dy: 0, inner: [ln(`M8 8H${w - 8}V${hh - 8}H8ZM8 ${hh / 2}H${w - 8}M12 ${hh - 12}L${w - 12} ${hh / 2 + 4}`, C.woodDeep, 15), ln(`M8 8H${w - 8}V${hh - 8}H8ZM8 ${hh / 2}H${w - 8}M12 ${hh - 12}L${w - 12} ${hh / 2 + 4}`, C.woodLight, 11)] }));
    const bill = (x, y, rot, lines) => g(`translate(${x} ${y}) rotate(${rot})`, cut(rect(0, 0, 124, 158), '#D9C79D', { lift: 4, edge: 2, dx: 0, dy: 0, inner: [box(7, 7, 110, 144, 'none', { stroke: C.oxblood, 'stroke-width': 2 }), lines.map((l, i) => T(62, 38 + i * 30, l, { size: i === 1 ? 28 : 18, fit: 100, fill: i === 1 ? C.oxblood : C.ink }))] }), dot(62, 5, 4, C.brass, { stroke: C.ink, 'stroke-width': 1 }));
    const glow = uid('g');
    return [h('defs', h('radialGradient', { id: glow, cx: '14%', cy: '10%', r: '85%' }, h('stop', { offset: 0, 'stop-color': C.gold, 'stop-opacity': 0.62 }), h('stop', { offset: 0.35, 'stop-color': '#D9A23C', 'stop-opacity': 0.2 }), h('stop', { offset: 1, 'stop-color': '#050F14', 'stop-opacity': 0.5 }))), box(0, 0, W, 660, '#164347'), bricks, ln(mortar, '#0A272B', 3), ln(mortar, '#3D7774', 1, { opacity: 0.4, transform: 'translate(1 2)' }),
      flat(-50, 330, 190, 330, 4), flat(1296, 330, 190, 330, -4), bill(2, 4, -2, ['NO LIVE', 'ANIMALS', 'since the', 'incident']), bill(1314, 0, 2, ['WANTED', 'REAR END', 'no talent', 'needed']),
      box(0, 0, W, 660, `url(#${glow})`)]; },
};
export const SCENE_NAMES = ['heath', 'castle', 'sea', 'forest'];
// The painted world behind everything. scene: heath castle sea forest finale wardrobe
export function backdrop(o = {}) {
  const s = SCENES[o.scene] ? o.scene : 'heath', id = uid('v'), y0 = s === 'wardrobe' ? 640 : 600;
  return svg(W, H, { fill: true, cls: 'hh-backdrop', clip: true, ...o }, h('g', { class: 'hh-scenery' }, SCENES[s](o)), floorG(y0, s === 'wardrobe' ? '#6B4630' : C.wood), s === 'wardrobe' ? railG() : null,
    h('defs', h('radialGradient', { id, cx: '46%', cy: '52%', r: '72%' }, h('stop', { offset: 0.45, 'stop-color': C.ink, 'stop-opacity': 0 }), h('stop', { offset: 1, 'stop-color': '#0B0710', 'stop-opacity': 0.55 }))), box(0, 0, W, H, `url(#${id})`), o.sepia ? [box(0, 0, W, H, '#8A7658', { style: { mixBlendMode: 'color' } }), box(0, 0, W, H, '#E8C88C', { opacity: 0.12 })] : null);
}
function railG() { return h('g', rope(150, 0, 150, 166), rope(1290, 0, 1290, 166), box(34, 178, 1380, 10, C.ink, { opacity: 0.35 }), box(28, 164, 1384, 14, C.brass, { stroke: C.ink, 'stroke-width': 2, rx: 7 }), box(36, 167, 1368, 3.5, '#FFE9AE'), [28, 1412].map((x) => [cut(ell(x, 171, 15, 15, 10), C.gold, { edge: 0, lift: 4 })]), [150, 1290].map((x) => ln(`M${x - 5} 160v22M${x + 1} 160v22M${x + 7} 160v22`, '#C9A66B', 5))); }
const bulbG = (x, y, r = 8, lit = true) => h('g', { class: 'hh-bulb' + (lit ? ' is-lit' : '') }, lit ? dot(x, y, r * 1.9, C.gold, { opacity: 0.28, class: 'hh-glow' }) : null, dot(x, y, r, lit ? '#FFE9A6' : '#6B5140', { stroke: C.ink, 'stroke-width': 1.6 }), lit ? dot(x - r * 0.3, y - r * 0.3, r * 0.36, '#fff') : ln(`M${x - r * .4} ${y + r * .2}l${r * .4} ${-r * .5}l${r * .4} ${r * .5}`, '#3a2b24', 1.4));
function pillar(x, flip) { return g(`translate(${x} 0) scale(${flip ? -1 : 1} 1)`, cut(rect(-6, -10, 76, 800, { step: 60 }), C.oxblood, { lift: 0, dx: 10, dy: 0, inner: [box(12, 0, 6, 800, C.gold), box(54, 0, 5, 800, C.goldDeep), Array.from({ length: 9 }, (_, i) => [f(`M35 ${120 + i * 74}q17 16 0 36q-17-20 0-36z`, C.gold, { stroke: C.ink, 'stroke-width': 1.5 }), ln(`M35 ${160 + i * 74}q-14 6-8 20M35 ${160 + i * 74}q14 6 8 20`, C.goldDeep, 3)])] }), g('translate(33 716)', cut(S([[-46, 80, 1], [-46, 50, 1], [-36, 44], [-36, 0, 1], [40, 0, 1], [40, 44], [50, 50, 1], [50, 80, 1]]), C.goldDeep, { lift: 5, inner: g('translate(-30 -2) scale(.3)', cameoG(flip ? 'cow' : 'horse', { back: C.oxblood })) })), box(72, 0, 16, 800, C.ink, { opacity: 0.2 })); }
// Foreground frame: pillars, valance with fringe, apron and shell footlights. Beasts enter from behind the pillars.
export function proscenium(o = {}) {
  const scal = (y, dep, n, fill, off, fringe) => { const w = W / n; let d = `M-20-20H${W + 20}V${y}`; let fr = ''; for (let i = n; i > 0; i--) { d += `Q${n1(w * (i - 0.5) + off)} ${y + dep} ${n1(w * (i - 1) + off)} ${y}`; } d += `H-20Z`; if (fringe) for (let i = 0; i < n * 12; i++) { const t = (i % 12 + 0.5) / 12, x = w * (Math.floor(i / 12) + t) + off, yy = y + dep * 2 * t * (1 - t); fr += `M${n1(x)} ${n1(yy)}v13`; } return [cut(raw(d, -20, -20, W + 20, y + dep), fill, { lift: 9, dx: 0, dy: 10, hatch: 6, inner: ln(Array.from({ length: n * 3 }, (_, i) => `M${n1(i * w / 3 + off)}-20Q${n1(i * w / 3 + off + 10)} ${y * 0.5} ${n1((Math.floor(i / 3) + 0.5) * w + off)} ${y + dep}`).join(''), dk(fill, 0.4), 3, { opacity: 0.6 }) }), fringe ? [ln(fr, C.ink, 7), ln(fr, C.gold, 4.6)] : null]; };
  const foot = Array.from({ length: 13 }, (_, i) => { const x = 120 + i * 100; return g(`translate(${x} 772)`, dot(0, -6, 30, C.gold, { opacity: 0.22, class: 'hh-glow' }), cut(S([[-24, 14, 1], [-28, -2], [-16, -18], [0, -24], [16, -18], [28, -2], [24, 14, 1]]), C.brass, { edge: 2, lift: 3, inner: ln('M0 14V-24M0 14L-16-18M0 14L16-18M0 14L-28-2M0 14L28-2', C.goldDeep, 2.5) })); });
  return svg(W, H, { fill: true, cls: 'hh-proscenium', ...o }, o.apron === false ? null : [cut(rect(-20, 776, W + 40, 100, { step: 60 }), C.woodDeep, { lift: -8, dx: 0, dy: -10, inner: [box(-20, 782, W + 40, 8, C.goldDeep), ln(Array.from({ length: 48 }, (_, i) => `M${i * 31} 794l14 24 14-24`).join(''), C.goldDeep, 2, { opacity: 0.6 })] }), o.lights === false ? null : foot], pillar(0), pillar(W, true), scal(46, 58, 8, C.oxblood, 0, true), scal(26, 36, 9, C.oxbloodLight, 0, false),
    o.crest === false ? null : g('translate(720 40)', cut(S([[-170, -60, 1], [170, -60, 1], [186, 0], [150, 26], [90, 30], [0, 52], [-90, 30], [-150, 26], [-186, 0]]), C.goldDeep, { lift: 8, inner: f(S([[-156, -60, 1], [156, -60, 1], [168, -2], [138, 16], [84, 20], [0, 40], [-84, 20], [-138, 16], [-168, -2]]).d, C.oxbloodDeep, { stroke: C.ink, 'stroke-width': 1.5 }) }), typeof o.crest === 'string' ? T(0, 14, o.crest, { size: 34, fill: C.gold, fit: 270 }) : g('translate(-118 -20) scale(.232)', wordG('HALF A HORSE', { wobble: 0.6 }))));
}
function curtainG(flip) {
  const w = 780, n = 9, id = uid('q'), folds = Array.from({ length: n }, (_, i) => { const x = i * w / n; return [f(`M${x} -10H${x + w / n + 1}Q${x + w / n - 6} 420 ${x + w / n + 1} 850H${x}Q${x + 8} 420 ${x}-10z`, i % 2 ? '#7A1E2B' : '#8B2734'), f(`M${x + w / n * .62} -10H${x + w / n + 1}V850H${x + w / n * .7}Q${x + w / n * .5} 420 ${x + w / n * .62}-10z`, C.oxbloodDeep, { opacity: 0.72 }), ln(`M${x + w / n * .24}-10Q${x + w / n * .32} 420 ${x + w / n * .22} 850`, '#C4515B', 5, { opacity: 0.55 })]; });
  let fr = ''; for (let x = 4; x < w; x += 11) fr += `M${x} 758v24`;
  return h('g', { transform: flip ? 'translate(1440 0) scale(-1 1)' : null }, h('defs', h('clipPath', { id }, box(0, -10, w, 860))), box(w - 2, -10, 16, 860, C.ink, { opacity: 0.3 }), h('g', { 'clip-path': `url(#${id})` }, box(0, -10, w, 860, '#6A1826'), folds, ln(hatchD(0, 0, w, 848, 9, 0.12), C.ink, 1, { opacity: 0.16 }), box(0, 730, w, 28, C.goldDeep, { stroke: C.ink, 'stroke-width': 2 }), ln(Array.from({ length: 27 }, (_, i) => `M${i * 30} 752l15-16 15 16`).join(''), C.gold, 4), ln(fr, C.ink, 8), ln(fr, C.gold, 5.5)), ln(`M${w - 3}-10V850`, C.paper, 4));
}
// Both halves of the house curtain. Add or remove the class is-open to part them (see artCSS), or pass open: true.
export function curtains(o = {}) { return svg(W, H, { fill: true, clip: true, cls: 'hh-curtains' + (o.open ? ' is-open' : ''), ...o }, h('g', { class: 'hh-curtain hh-curtain-left' }, curtainG()), h('g', { class: 'hh-curtain hh-curtain-right' }, curtainG(true))); }
export function spotlight(o = {}) { const id = uid('s'), w = o.width || 420; return svg(w, H, { cls: 'hh-spot', ...o }, h('defs', h('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, h('stop', { offset: 0, 'stop-color': '#FFF0BF', 'stop-opacity': 0.55 }), h('stop', { offset: 1, 'stop-color': '#FFF0BF', 'stop-opacity': 0.14 }))), f(`M${w / 2 - 20} 0H${w / 2 + 20}L${w - 10} 700H10z`, `url(#${id})`), oval(w / 2, 700, w / 2 - 10, 34, '#FFF0BF', { opacity: 0.34 })); }

// ---------------------------------------------------------------- small pieces
function tomatoG(state = 'fresh') {
  if (state === 'splat') { const r = rnd('splat'); const pts = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.2832, q = i % 2 ? 24 + r() * 8 : 38 + r() * 20; return [Math.cos(a) * q, Math.sin(a) * q * 0.92]; });
    return [cut(S(pts, { rough: 0.6, step: 8 }), C.tomato, { edge: 3, lift: 4, inner: [f(S(pts.map(([x, y]) => [x * 0.5 - 2, y * 0.5 - 2])).d, '#F07A5A'), [[-9, -6], [8, -9], [2, 9], [-14, 8], [15, 6]].map(([x, y]) => oval(x, y, 2.4, 4, '#FCE3A0', { transform: `rotate(${x * 9} ${x} ${y})` }))] }), dot(52, -34, 6, C.tomato, { stroke: C.ink, 'stroke-width': 1.5 }), dot(-54, 26, 5, C.tomato, { stroke: C.ink, 'stroke-width': 1.5 }), ln('M12 38q4 20 0 26M-18 36q-2 12-4 16', C.tomato, 7)]; }
  const old = state === 'overripe';
  return [cut(S(old ? [[0, -26], [24, -32], [42, -10], [44, 16], [30, 34], [0, 36], [-32, 34], [-45, 14], [-40, -14], [-22, -32]] : [[0, -28], [22, -36], [42, -18], [44, 10], [28, 34], [0, 40], [-28, 34], [-44, 10], [-42, -18], [-22, -36]]), old ? '#B23A2B' : C.tomato, { edge: 4, lift: 5, dx: 7, dy: 7, inner: [oval(-20, -14, 9, 13, '#F59A7C', { transform: 'rotate(28 -20 -14)', opacity: old ? 0.45 : 0.9 }), old ? [oval(16, 12, 12, 8, '#7C2A22', { opacity: 0.8 }), oval(-14, 22, 7, 5, '#7C2A22', { opacity: 0.8 })] : null] }),
    cut(S([[0, -24, 1], [-10, -30], [-28, -24, 1], [-16, -36], [-22, -48, 1], [-6, -42], [2, -56, 1], [8, -42], [24, -46, 1], [15, -34], [28, -22, 1], [10, -30]], { rough: 0.3 }), C.leaf, { edge: 2, lift: 2, dx: 2, dy: 2 }), old ? ln('M-52-44q6-8 12 0M-46-44v5M44-56q6-8 12 0M50-56v5M58-20q5-6 10 0', C.ink, 2.6) : null];
}
export function tomato(o = {}) { const sp = o.state === 'splat'; return svg(sp ? 136 : 108, sp ? 140 : 108, { origin: sp ? [-68, -66] : [-54, -62], cls: 'hh-tomato', label: 'Tomato', ...o }, o.state === 'empty' ? h('g', ln('M0-28C10-42 38-36 42-18S46 20 28 34 0 40 0 40-14 42-28 34-46 6-42-18-10-42 0-28z', o.ink || C.paperEdge, 3.5, { 'stroke-dasharray': '7 8' })) : tomatoG(o.state)); }
function envelopeG(open) { return [open ? cut(S([[-78, -44, 1], [0, -108, 1], [78, -44, 1]], { step: 30 }), '#D9C08C', { dx: 0, dy: 0 }) : null, open ? cut(rect(-62, -92, 124, 100), '#FFF9EA', { edge: 2, lift: 3, dx: 0, dy: 0, inner: ln('M-46-74H40M-46-58H46M-46-42H22', '#8d8398', 3.5) }) : null, cut(rect(-80, -46, 160, 98), '#EAD6A6', { lift: 6, inner: [ln('M-80 52L-14 0M80 52L14 0', C.paperEdge, 2.4), open ? null : f('M-84-50L0 18L84-50z', '#F3E3BC', { stroke: C.ink, 'stroke-width': 2 })] }), open ? null : [cut(ell(0, 8, 19, 18, 9, { rough: 2.4, step: 6 }), C.oxblood, { edge: 0, lift: 3, dx: 3, dy: 4 }), T(0, 15, '½', { size: 21, fill: '#E9A7A0' })]]; }
export function envelope(o = {}) { return svg(180, o.open ? 176 : 116, { origin: [-90, o.open ? -116 : -56], cls: 'hh-envelope', label: 'Secret note', ...o }, envelopeG(o.open)); }
export function moth(o = {}) { return svg(90, 70, { origin: [-45, -35], cls: 'hh-moth', label: 'Moth', ...o }, cut(S([[0, -4], [-18, -28], [-40, -22], [-38, 0], [-22, 6], [-26, 22], [-8, 20], [0, 8], [8, 20], [26, 22], [22, 6], [38, 0], [40, -22], [18, -28]]), '#B7A78C', { edge: 3, lift: 4, inner: [dot(-24, -10, 6, C.woodDeep), dot(24, -10, 6, C.woodDeep), dot(-24, -10, 2, C.gold), dot(24, -10, 2, C.gold)] }), oval(0, 2, 5, 16, C.woodDeep, { stroke: C.ink, 'stroke-width': 1.4 }), ln('M-2-13q-4-10-10-12M2-13q4-10 10-12', C.ink, 2)); }
const starD = (r, q = 0.45, n = 5) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, k = i % 2 ? r * q : r; return `${n1(Math.cos(a) * k)} ${n1(Math.sin(a) * k)}`; }).join('L') + 'Z';
const starG = (r, fill = C.gold, o) => cut(raw(starD(r), -r, -r, r, r), fill, { edge: 3, lift: 4, dx: 3, dy: 4, ...o });
export function star(o = {}) { return svg(100, 100, { origin: [-50, -50], ...o }, starG(38, o.color)); }
export function bulb(o = {}) { return svg(40, 40, { origin: [-20, -20], ...o }, bulbG(0, 0, 10, o.lit !== false)); }
// Two legs and a gait: 1 tiptoe, 2 stroll, 3 walk, 4 swagger, 5 gallop
export function strutIcon(o = {}) {
  const n = Math.max(1, Math.min(5, o.n || 3)), s = o.seat == null && !o.player ? 0 : seatOf(o.player ?? o.seat), c = o.cloth || '#E6D3A8', P = POSES[n], y = n === 5 ? 6 : n === 4 ? 14 : 4;
  return svg(240, 160, { cls: 'hh-strut', label: 'Strut ' + n, ...o }, o.ground === false ? null : oval(118, 150, 26 + n * 12, 7, C.ink, { opacity: 0.28 }), n > 2 ? ln(['M22 62h22M14 82h26', 'M16 52h30M6 74h34M18 96h20', 'M12 40h40M0 62h44M10 84h30M4 106h22'][n - 3], C.paperEdge, 5) : null, n === 1 ? ln('M150 128q8-5 6-13M162 134q14-9 10-24', C.paperEdge, 4) : null,
    g(`translate(${n === 5 ? 118 : 118} ${y})`, leg(12, 10, P[1], dk(c, 0.18), s, 'far'), leg(-12, 10, P[0], c, s, 'near'), cut(S([[-34, -8, 1], [36, -8, 1], [32, 18], [0, 26], [-32, 18]]), c, { edge: 3, lift: 3, inner: ln('M-34 0h70', C.oxblood, 5) })));
}
const handG = (fill) => [cut(S([[-17, 34, 1], [-19, 4], [-17, -34], [-8, -46], [8, -46], [17, -34], [18, -10], [32, -22], [38, -12], [24, 14], [16, 34, 1]]), fill, { edge: 3, lift: 4, dx: 4, dy: 5, inner: ln('M-8-46V-12M0-48V-12M8-46V-12', C.ink, 1.8) }), cut(S([[-22, 30, 1], [21, 30, 1], [24, 48, 1], [-25, 48, 1]]), C.oxblood, { edge: 3, lift: 3 })];
const ICONS = {
  applause: () => [g('translate(15 4) rotate(28) scale(-1 1)', handG('#E4D3AE')), g('translate(-12 8) rotate(-20)', handG('#FFF6E0')), ln('M-50-34l-9-7M-12-56l-3-11M22-54l5-10', C.gold, 5.5)],
  fame: () => [dot(0, -10, 44, C.gold, { opacity: 0.3 }), cut(S([[0, -44], [26, -34], [34, -10], [22, 12], [14, 24, 1], [-14, 24, 1], [-22, 12], [-34, -10], [-26, -34]]), '#FFE39A', { edge: 3, inner: ln('M-10 22L-12-4L-4 6L0-6L4 6L12-4L10 22', C.goldDeep, 3) }), cut(rect(-13, 26, 26, 22), C.goldDeep, { edge: 2, lift: 3, inner: ln('M-14 33h28M-14 41h28', C.ink, 2) })],
  seam: () => [ln('M-46 22Q-20-30 4 4T48-14', C.ink, 8), ln('M-46 22Q-20-30 4 4T48-14', C.oxbloodLight, 5), g('rotate(-38)', cut(S([[-6, -44], [0, -50], [6, -44], [4, 30], [0, 50, 1], [-4, 30]], { rough: 0.2 }), '#D8DDE0', { edge: 2, lift: 4, dx: 2 }), oval(0, -36, 2.2, 7, C.ink))],
  eye: () => [cut(S([[-48, 0, 1], [-24, -24], [0, -30], [24, -24], [48, 0, 1], [24, 22], [0, 27], [-24, 22]]), C.paper, { edge: 3 }), dot(0, -2, 17, C.teal, { stroke: C.ink, 'stroke-width': 2 }), dot(0, -2, 8, C.ink), dot(-5, -7, 3.4, '#fff'), ln('M-34-24l-7-9M-14-32l-3-11M14-32l3-11M34-24l7-9', C.ink, 4)],
  lock: () => [ln('M-20-6V-22Q-20-44 0-44T20-22V-6', C.ink, 14), ln('M-20-6V-22Q-20-44 0-44T20-22V-6', '#D8DDE0', 9), cut(S([[-34, -8, 1], [34, -8, 1], [36, 34], [30, 44], [-30, 44], [-36, 34]]), C.brass, { edge: 3 }), dot(0, 12, 7, C.ink), f('M-4 14h8l4 18h-16z', C.ink)],
  check: () => cut(S([[-42, 4], [-28, -10], [-10, 10], [28, -38], [44, -24], [-8, 40]], { sharp: true, rough: 1 }), C.leaf, { edge: 4 }),
  barred: () => [cut(ell(0, 0, 42, 42, 14), C.tomato, { edge: 4 }), box(-28, -8, 56, 16, C.paper, { stroke: C.ink, 'stroke-width': 2 })],
  candle: () => g('translate(0 50) scale(.42)', candleG(0.7)),
  talk: () => [cut(S([[-46, -20], [-34, -42], [0, -46], [36, -40], [46, -16], [36, 10], [4, 18], [-10, 40, 1], [-12, 18], [-36, 10]]), C.paper, { edge: 3 }), ln('M-26-24h50M-28-10h54M-20 3h34', C.ink, 4)],
  rear: () => [cut(ell(0, 4, 42, 38, 12), '#A65A2E', { edge: 3, inner: ln('M0-30V44', C.woodDeep, 3) }), ln('M0-10Q-4 10 6 24', C.ink, 12), ln('M0-10Q-4 10 6 24', '#4E2A1C', 8), f('M0 20l-10 26 10-6 8 8 6-24z', '#4E2A1C', { stroke: C.ink, 'stroke-width': 1.5 }), f('M0-12l-15-10v20zM0-12l15-10v20z', C.oxblood, { stroke: C.ink, 'stroke-width': 2 })],
  up: () => cut(S([[0, -46, 1], [40, -4, 1], [16, -4, 1], [16, 42, 1], [-16, 42, 1], [-16, -4, 1], [-40, -4, 1]], { rough: 0.6 }), C.gold, { edge: 4 }),
};
// icon names: applause fame seam eye lock check barred candle talk rear up
export function icon(o = {}) { const n = typeof o === 'string' ? o : o.name; const p = typeof o === 'string' ? {} : o; return svg(130, 130, { origin: [-65, -68], cls: 'hh-icon', ...p }, (ICONS[n] || ICONS.applause)()); }

// ---------------------------------------------------------------- props for the middle of the table
function candleG(left = 1, lit = true) { // foot of the candle at 0,0; full height 190
  const t = Math.max(0, Math.min(1, left)), hh = 20 + t * 120, y = -34 - hh;
  return [cut(S([[-62, -8], [-50, -22], [50, -22], [62, -8], [46, 2], [-46, 2]]), C.brass, { edge: 3 }), ln('M58-14q30-6 26 12q-4 14-30 6', C.ink, 9), ln('M58-14q30-6 26 12q-4 14-30 6', C.brass, 5.5), cut(rect(-26, -40, 52, 22), C.goldDeep, { edge: 3, lift: 3 }),
    cut(S([[-20, -34, 1], [-20, y + 6, 1], [-10, y - 2], [12, y + 1], [20, y + 8, 1], [20, -34, 1]], { step: 18 }), '#FBF1D8', { edge: 3, dx: 8, dy: 0, inner: null }), f(`M-22 ${y + 6}q8-8 22-7t22 8q2 ${Math.min(34, hh * .5)}-3 ${Math.min(38, hh * .55)}q-6 0-6-14q-4-12-9 0q-2 ${Math.min(24, hh * .3)}-7 ${Math.min(22, hh * .28)}q-6-2-5-16q-6-8-8 4q-4 6-6-3z`, '#FFFBEF', { stroke: C.ink, 'stroke-width': 1.5 }), ln(`M0 ${y}v-13`, C.ink, 3.4),
    lit ? h('g', { class: 'hh-flame', style: { transformBox: 'fill-box', transformOrigin: '50% 100%' } }, dot(0, y - 34, 62, C.gold, { opacity: 0.16 }), dot(0, y - 32, 38, C.gold, { opacity: 0.24 }), f(`M0 ${y - 74}C20 ${y - 44} 20 ${y - 30} 14 ${y - 18}Q0 ${y - 6}-14 ${y - 18}C-22 ${y - 32}-8 ${y - 48} 0 ${y - 74}z`, '#F39A2F', { stroke: C.ink, 'stroke-width': 1.8 }), f(`M1 ${y - 52}C10 ${y - 36} 10 ${y - 26} 7 ${y - 18}Q0 ${y - 11}-7 ${y - 18}C-11 ${y - 27}-3 ${y - 36} 1 ${y - 52}z`, '#FFF0B0')) : ln(`M0 ${y - 16}q-10-12 0-22t2-24`, '#D8D2C4', 4, { opacity: 0.7 })];
}
// left: 1 full to 0 burnt down. done: how many of the four have finished talking (little snuffers)
export function candle(o = {}) { return svg(200, 260, { origin: [-100, -246], cls: 'hh-candle', label: 'Candle', ...o }, candleG(o.left ?? 1, o.lit !== false)); }
const pips = (x, y, n, gap, drawOn) => Array.from({ length: 4 }, (_, i) => g(`translate(${x + (i - 1.5) * gap} ${y})`, i < n ? drawOn(i) : dot(0, 0, 9, 'none', { stroke: C.paperEdge, 'stroke-width': 3, 'stroke-dasharray': '5 5' })));
function doorG(color, w = 176, hh = 244, knob = 1) { return [cut(rect(-w / 2 - 14, -hh - 14, w + 28, hh + 14), C.woodDeep, { dx: 6, dy: 0, inner: null }), cut(rect(-w / 2, -hh, w, hh), color, { edge: 0, lift: 0, dx: 5, dy: 5, inner: ln(`M${-w / 2 + 14} ${-hh + 14}H${w / 2 - 14}V${-hh + 104}H${-w / 2 + 14}zM${-w / 2 + 14} ${-104}H${w / 2 - 14}V-14H${-w / 2 + 14}z`, dk(color, 0.5), 3) }), dot(knob * (w / 2 - 14), -hh / 2 + 6 + (knob < 0 ? -76 : 0), 7, C.gold, { stroke: C.ink, 'stroke-width': 2 })]; }
// Stage door with a letterbox: notes slide in, identical. posted 0 to 4
export function stageDoor(o = {}) { const n = o.posted || 0; return svg(220, 280, { origin: [-110, -268], cls: 'hh-door', label: `${n} of 4 notes posted`, ...o }, doorG('#2C6C72'), cut(rect(-62, -232, 124, 44), C.paper, { edge: 2, lift: 3, dx: 0, dy: 0 }), T(0, -211, 'STAGE', { size: 18 }), T(0, -194, 'DOOR', { size: 18 }),
  cut(S([[-66, -146], [66, -146], [70, -128], [66, -110], [-66, -110], [-70, -128]]), C.brass, { edge: 2, lift: 4 }), box(-52, -134, 104, 12, C.ink), h('g', { class: 'hh-slot', transform: 'translate(0 -128)' }), pips(0, -58, n, 38, (i) => g(`rotate(${[-8, 5, -4, 9][i]}) scale(.2)`, envelopeG(false)))); }
// Dressing-room door with a star. locked 0 to 4: one bolt slides home per order
export function dressingDoor(o = {}) { const n = o.locked || 0; return svg(220, 280, { origin: [-110, -268], cls: 'hh-door', label: `Locked in: ${n} of 4`, ...o }, doorG(C.oxblood, 176, 244, -1), g('translate(0 -190)', starG(36)), Array.from({ length: 4 }, (_, i) => g(`translate(0 ${-124 + i * 28})`, box(-64, -9, 100, 18, dk(C.oxblood, 0.35), { rx: 3 }), box(44, -11, 22, 22, C.goldDeep, { stroke: C.ink, 'stroke-width': 1.6 }), h('g', { class: 'hh-bolt', transform: `translate(${i < n ? 24 : -14} 0)` }, box(-46, -6.5, 74, 13, i < n ? C.gold : '#A98B54', { stroke: C.ink, 'stroke-width': 1.8, rx: 2 }), dot(-22, -8, 5.5, i < n ? '#FFE9A6' : '#C9B38A', { stroke: C.ink, 'stroke-width': 1.8 }))))); }

// ---------------------------------------------------------------- twist cards
const crownG = (k = 1) => g(`scale(${k})`, cut(S([[-52, 34, 1], [-60, -22, 1], [-30, 2, 1], [0, -44, 1], [30, 2, 1], [60, -22, 1], [52, 34, 1]], { rough: 0.6 }), C.gold, { inner: [box(-60, 18, 120, 20, C.goldDeep), dot(-28, 27, 5, C.oxbloodLight), dot(0, 27, 6, C.tealLight), dot(28, 27, 5, C.oxbloodLight)] }), dot(-60, -24, 7, C.paper, { stroke: C.ink, 'stroke-width': 1.6 }), dot(0, -47, 8, C.paper, { stroke: C.ink, 'stroke-width': 1.6 }), dot(60, -24, 7, C.paper, { stroke: C.ink, 'stroke-width': 1.6 }));
const placard = (y, l, w = 190, hh = 100, fill = C.paper) => [cut(rect(-6, y, 12, 190), C.woodLight, { edge: 2 }), cut(rect(-w / 2, y - 10, w, hh), fill, { dx: 0, dy: 0 }), l];
const VIG = { // 280 x 220, centre 0,0
  royal: () => [f('M-140-110H140V110H-140z', C.oxblood), Array.from({ length: 7 }, (_, i) => ln(`M${-120 + i * 40}-110V110`, C.oxbloodDeep, 10, { opacity: 0.5 })), cut(S([[-90, 110, 1], [-78, 56], [-30, 34], [30, 34], [78, 56], [90, 110, 1]]), '#4E3A66', { inner: ln('M-60 60Q0 96 60 60', C.gold, 6) }), cut(ell(0, 4, 38, 42, 12), C.skin, { inner: [oval(-22, 18, 9, 6, C.rouge), oval(22, 18, 9, 6, C.rouge)] }), ln('M-10 28q10-7 20 0', C.ink, 3), cut(S([[-44, -8], [-44, -32], [-20, -44], [20, -44], [44, -32], [44, -8], [30, -24], [-30, -24]]), '#E7E1D6', { edge: 3 }), g('translate(0 -58)', crownG(0.62)), [-17, 17].map((x) => [cut(ell(x, 4, 14, 14, 10), C.brass, { edge: 2, lift: 2 }), dot(x, 4, 8, '#23303c'), dot(x - 3, 1, 2.6, '#fff')]), box(-6, 0, 12, 7, C.brass, { stroke: C.ink, 'stroke-width': 1.4 }), ln('M30 8L66 62', C.ink, 8), ln('M30 8L66 62', C.brass, 5), cut(ell(68, 66, 14, 12, 8), C.paper, { edge: 2, lift: 2 })],
  damp: () => [f('M-140-110H140V110H-140z', '#4A6C7C'), cloud(-78, -72, 0.62, '#A9B8BB', 60), cloud(66, -78, 0.6, '#C6CEC9', 60), ln('M-90-14l-8 24M-60-10l-8 24M-30-16l-8 24M20-20l-8 24M52-14l-8 24M84-20l-8 24M-104 24l-6 18M104 16l-6 18', '#DCEBEC', 4), ln('M-150-34Q0-14 150-38', C.ink, 6), ln('M-150-34Q0-14 150-38', '#D9BE8A', 3), g('translate(-92 -78) scale(.385)', beastG('horse', { seam: 4 })), [[-50, -28], [6, -26]].map(([x, y]) => box(x, y, 7, 20, C.woodLight, { stroke: C.ink, 'stroke-width': 1.5 })), ln('M-46 74v8M-30 72v10M-6 76v8M22 74v8M40 72v9M62 6v9M74 20v8', '#DDF2F6', 5), cut(S([[-90, 98], [-30, 88], [40, 90], [96, 98], [50, 108], [-40, 108]]), '#8FC1CF', { edge: 3, lift: 0 })],
  love: () => [f('M-140-110H140V110H-140z', '#8C3450'), flecks(-140, -110, 280, 220, 60, 'love', '#fff', 0.4, 3), cut(S([[-4, -40, 1], [-26, -70], [-62, -66], [-80, -32], [-66, 8], [-34, 46], [-4, 78, 1]]), C.oxbloodLight, { dx: 7, dy: 9, inner: g('translate(-126 -44) scale(.34)', PARTS.cow.head().slice(0, 0)) }), cut(S([[4, -40, 1], [26, -70], [62, -66], [80, -32], [66, 8], [34, 46], [4, 78, 1]]), '#D2607A', { dx: 7, dy: 9 }), Array.from({ length: 6 }, (_, i) => [ln(`M-13 ${-28 + i * 18}L13 ${-24 + i * 18}`, C.ink, 8), ln(`M-13 ${-28 + i * 18}L13 ${-24 + i * 18}`, C.paper, 5)]), T(-40, 10, '3', { size: 48, fill: C.paper }), T(40, 10, '3', { size: 48, fill: C.paper }), ln('M-118 60L-84 40M84-44L122-66', C.ink, 9), ln('M-118 60L-84 40M84-44L122-66', C.gold, 5.5), f('M112-78l26 4-14 22z', C.gold, { stroke: C.ink, 'stroke-width': 2 }), ln('M-118 60l-14-4M-118 60l-2 14M-108 54l-14-4M-108 54l-2 14', C.paper, 4)],
  union: () => [f('M-140-110H140V110H-140z', '#6E8A5A'), hill([[-160, 130, 1], [-160, 70], [0, 56], [160, 74], [160, 130, 1]], '#4F6B44'), g('translate(-66 -30) rotate(-8)', placard(-40, [T(0, -12, 'MENDERS', { size: 24, fill: C.oxblood, fit: 116 }), T(0, 16, 'ON STRIKE', { size: 20, fit: 116 })], 130, 80)), g('translate(62 -46) rotate(7)', placard(-30, [T(0, 6, 'NO', { size: 24, fill: C.oxblood }), T(0, 32, 'SEWING', { size: 24, fit: 104 })], 120, 82)), g('translate(-104 44) scale(.42)', actorG(2, 'glum')), g('translate(26 44) scale(.42)', actorG(1, 'sly'))],
  silent: () => [f('M-140-110H140V110H-140z', '#4A3B2C'), dot(0, 0, 96, '#B9976A'), dot(0, 0, 96, 'none', { stroke: C.paper, 'stroke-width': 3, 'stroke-dasharray': '3 9' }), g('translate(-82 -92) scale(1.02)', actorG(0, 'sly', { bust: true })), g('translate(8 54) rotate(-6)', cut(S([[-8, 40, 1], [-10, -14], [0, -30], [10, -14], [10, 10], [26, 8], [34, 22], [32, 60, 1], [-10, 60, 1]]), C.skin, { edge: 3, inner: ln('M10 12v16M22 12v14', C.ink, 2) })), T(-104, -66, 'S', { size: 40, fill: C.paper }), T(104, -66, 'H', { size: 40, fill: C.paper }), T(112, 50, 'H', { size: 32, fill: C.paper })],
  star: () => [f('M-140-110H140V110H-140z', C.night), Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.28; return f(`M0 0L${n1(200 * Math.cos(a))} ${n1(200 * Math.sin(a))}L${n1(200 * Math.cos(a + 0.24))} ${n1(200 * Math.sin(a + 0.24))}z`, C.goldDeep, { opacity: 0.45 }); }), starG(88, C.gold, { edge: 5, dx: 7, dy: 9 }), T(0, 16, '+4', { size: 40, fill: C.oxblood }), Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? 39 : 80; return bulbG(Math.cos(a) * k, Math.sin(a) * k, 5); })],
  critics: () => [f('M-140-110H140V110H-140z', '#5B5468'), g('translate(-30 6) rotate(-7)', cut(rect(-84, -84, 168, 180), '#EFE6D0', { dx: 0, dy: 0, inner: [T(0, -54, 'THE GRUMBLER', { size: 22, fit: 146 }), ln('M-74-44H74M-74-40H74', C.ink, 1.6), T(0, -16, '"IT HAD LEGS"', { size: 19, fill: C.oxblood, fit: 146 }), ln('M-72 0H-6M-72 12H-10M-72 24H-6M-72 36H-14M-72 48H-6M-72 60H-20', '#8b8078', 3), box(8, 0, 64, 62, '#C9B994', { stroke: C.ink, 'stroke-width': 1.4 }), g('translate(6 4) scale(.24)', g('translate(-250 0)', PARTS.horse.head()))] })), g('translate(78 -10) rotate(24)', cut(S([[-6, 84, 1], [-12, 50], [-26, -20], [-14, -70], [8, -92, 1], [22, -40], [16, 10], [6, 52]]), C.oxbloodLight, { inner: ln('M6-84Q-4 0-6 70M-22-24l18 12M-18-50l18 14M18-50l-16 22M18-20l-18 20', C.paper, 2) }), f('M-9 66h9l-5 34z', C.ink)), f('M44 92q10-12 20 0q-4 14-12 12q-10 0-8-12z', C.ink)],
  starch: () => [f('M-140-110H140V110H-140z', '#D8B65C'), ln(hatchD(-140, -110, 140, 110, 16), '#fff', 3, { opacity: 0.3 }), g('translate(-46 6)', cut(rect(-52, -78, 104, 160), '#2C6C72', { lift: 7, inner: [box(-52, -50, 104, 52, C.paper), T(0, -28, 'STARCH', { size: 23, fit: 92, fill: C.oxblood }), T(0, -8, 'by the ton', { size: 15 }), g('translate(-20 12) scale(.2)', g('translate(-276 0)', PARTS.moose.head()))] })), g('translate(66 6)', cut(S([[-46, -58, 1], [-18, -72, 1], [0, -54, 1], [18, -72, 1], [46, -58, 1], [74, -84, 1], [80, -66, 1], [44, -20, 1], [44, 78, 1], [-44, 78, 1], [-44, -20, 1], [-70, -62, 1], [-62, -78, 1]], { sharp: true, step: 40 }), '#FFFDF4', { shade: '#C9C2B2', inner: ln('M0-54V78M-22-40V70M22-40V70', '#B5AC98', 2) }), dot(0, -20, 4, C.ink), dot(0, 10, 4, C.ink), dot(0, 40, 4, C.ink))],
  overripe: () => [f('M-140-110H140V110H-140z', '#8FA05A'), dot(0, 6, 90, '#A9B76E'), g('translate(0 14) scale(1.7)', tomatoG('overripe')), cut(S([[-60, 74], [0, 66], [66, 76], [30, 92], [-36, 90]]), '#B23A2B', { edge: 3, lift: 0 }), T(104, 78, '-3', { size: 44, fill: C.oxbloodDeep }), ln('M-104 10q-10-12 0-24t0-24M-84 20q-8-10 0-20t0-20', C.ink, 4, { opacity: 0.55 })],
  fruit: () => [f('M-140-110H140V110H-140z', '#3C7F78'), [[-54, -6], [0, -22], [54, -8], [-28, -44], [28, -46], [0, -72]].map(([x, y]) => g(`translate(${x} ${y}) scale(.72)`, tomatoG())), cut(S([[-100, 14, 1], [100, 14, 1], [88, 88, 1], [-88, 88, 1]], { step: 30 }), C.woodLight, { lift: 6, inner: [ln('M-110 38H110M-110 63H110', C.woodDeep, 4), box(-56, 28, 112, 44, C.paper, { stroke: C.ink, 'stroke-width': 2 })] }), T(0, 60, 'FREE', { size: 32, fill: C.oxblood })],
  pity: () => [f('M-140-110H140V110H-140z', C.night), f('M-16-110H16L74 84H-74z', '#FFF0BF', { opacity: 0.5 }), oval(0, 84, 80, 14, '#FFF0BF', { opacity: 0.6 }), g('translate(-92 -84) scale(.42)', halfG('horse', 'rear', { seat: 0, open: 'loose', pose: 'sad' })), g('translate(76 58)', cut(S([[-30, 0], [-24, 28], [24, 28], [30, 0]]), '#4E3A66', { edge: 3 }), dot(-8, -2, 9, C.gold, { stroke: C.ink, 'stroke-width': 1.6 }), dot(10, -5, 9, C.gold, { stroke: C.ink, 'stroke-width': 1.6 })), g('translate(76 14)', dot(0, 0, 10, C.gold, { stroke: C.ink, 'stroke-width': 2 }), T(0, 6, '2', { size: 15 }))],
  benefit: () => [f('M-140-110H140V110H-140z', C.teal), g('translate(0 32) scale(1.15)', cut(S([[-66, -8], [0, -20], [66, -8], [0, 4]]), dk(C.oxblood, 0.3), { edge: 3 }), [[-24, -26], [4, -34], [28, -24], [-6, -18], [16, -14]].map(([x, y], i) => [dot(x, y, 13, i % 2 ? C.gold : C.brass, { stroke: C.ink, 'stroke-width': 2 }), T(x, y + 6, '1', { size: 16 })]), cut(S([[-54, -8, 1], [-46, 50], [0, 58], [46, 50], [54, -8, 1], [0, 6]]), C.oxblood, { inner: box(-60, 4, 120, 16, C.gold) })), [[-60, -62, 15], [30, -80, 15], [76, -46, 13]].map(([x, y, r]) => [dot(x, y, r, C.gold, { stroke: C.ink, 'stroke-width': 2 }), T(x, y + 6, '1', { size: 18 }), ln(`M${x - 8} ${y - r - 14}v-10M${x + 8} ${y - r - 14}v-10`, C.paper, 3)]), T(-92, 86, '+2', { size: 38, fill: C.gold })],
  mumbling: () => [f('M-140-110H140V110H-140z', '#C9764A'), ln('M48-62l54-32M62-36l66-14M66-8h70M60 20l62 18', C.paper, 9), g('rotate(-8)', cut(S([[-64, -14, 1], [44, -66, 1], [56, -8], [44, 58, 1], [-64, 18, 1]]), C.brass, { lift: 7, dx: 6, dy: 12, inner: ln('M-20-46L-14 50', C.goldDeep, 6) }), cut(rect(-88, -14, 28, 32), C.oxblood, { edge: 3 })), g('translate(-70 62)', dot(0, 0, 27, C.paper, { stroke: C.ink, 'stroke-width': 2.4 }), T(0, 12, '1', { size: 36 }), ln('M-22 20L22-20', C.tomato, 8))],
  pet: (k) => [f('M-140-110H140V110H-140z', '#4E3A66'), ln(hatchD(-140, -110, 140, 110, 20, 0.3), C.gold, 2, { opacity: 0.4 }), k ? g('translate(-82 -88) scale(.82)', cameoG(k)) : g('translate(-4 -6)', cut(ell(0, 0, 74, 74, 16), C.gold), dot(0, 0, 60, C.teal, { stroke: C.ink, 'stroke-width': 2 }), T(0, 28, '?', { size: 84, fill: C.paper })), g('translate(82 54)', cut(S([[0, 34, 1], [-34, 0], [-28, -24], [-8, -26], [0, -12, 1], [8, -26], [28, -24], [34, 0]]), C.oxbloodLight, { edge: 3 }), T(0, 9, '+3', { size: 24, fill: C.paper }))],
  opening: () => [f('M-140-110H140V110H-140z', C.night), g('translate(-140 -110) scale(.1944 .26)', SCENES.heath()), g('translate(-92 -68) scale(.38)', beastG('horse', { rear: 0, front: 1, poses: [3, 4], seam: 5 })), g('translate(-140 -110)', f('M0 0H54Q46 110 20 220H0z', C.oxblood, { stroke: C.paper, 'stroke-width': 3 }), f('M280 0H226Q234 110 260 220H280z', C.oxblood, { stroke: C.paper, 'stroke-width': 3 }))],
  finale: () => [f('M-140-110H140V110H-140z', '#E3A948'), Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.28; return f(`M0 70L${n1(300 * Math.cos(a))} ${n1(70 + 300 * Math.sin(a))}L${n1(300 * Math.cos(a + 0.2))} ${n1(70 + 300 * Math.sin(a + 0.2))}z`, i % 2 ? '#F6DD98' : C.oxbloodLight); }), g('translate(0 -8) scale(1.1)', crownG(1)), cut(S([[-120, 60, 1], [120, 60, 1], [106, 80, 1], [120, 102, 1], [-120, 102, 1], [-106, 80, 1]], { step: 40 }), C.oxblood, { inner: null }), T(0, 90, 'THE END', { size: 26, fill: C.gold })],
};
export const TWISTS = {
  royal: ['Royal Visit', 'The Queen is watching. Strut applause is doubled.'], damp: ['Damp Costumes', 'It rained in the wardrobe. Every seam is 1 weaker tonight.'], love: ['Love Scene', 'If both halves strut the same number, their strut applause is doubled.'],
  union: ['Union Rules', "The menders are on strike. Even last scene's costumes can be used again."], silent: ['Silent Film', 'No talking until the curtain rises. Gestures only. Notes still go out.'], star: ['Star Vehicle', 'Top Billing pays 4 instead of 2.'],
  critics: ["Critics' Night", 'Beasts that hold gain double fame.'], starch: ['Extra Starch', 'Every seam is 2 stronger tonight.'], overripe: ['Overripe Tomatoes', 'Each tomato weakens a seam by 3 instead of 2.'],
  fruit: ['Free Fruit', 'Everyone gets a tomato now.'], pity: ['Pity the Fool', 'Half an animal, alone on stage, scores 2. You still get your tomato.'], benefit: ['Benefit Night', 'Whoever has the least applause now scores 2 extra if their beast holds.'],
  mumbling: ['No Mumbling', 'No struts of 1 this scene. No seam goes below 4.'], pet: ["Director's Pet", 'The director adores the beast. If it holds, each half scores 3 extra.'], opening: ['Opening Night', 'No surprises yet. Those are up to you.'], finale: ['Curtain Call', 'The most famous beasts pay their halves.'],
};
export const twistKey = (name) => { const s = String(name || '').toLowerCase().replace(/[^a-z]/g, ''); if (s === 'call') return 'finale'; return TWISTS[name] ? name : Object.keys(TWISTS).find((k) => TWISTS[k][0].toLowerCase().replace(/[^a-z]/g, '') === s || s.includes(k)) || 'opening'; };
function vigG(k, kind) { const id = uid('n'); return h('g', h('defs', h('clipPath', { id }, box(-140, -110, 280, 220))), h('g', { 'clip-path': `url(#${id})` }, VIG[k](kind && beastKey(kind)), ln(Array.from({ length: 28 }, (_, i) => `M-140 ${-110 + i * 8}H140`).join(''), C.ink, 1, { opacity: 0.07 })), box(-140, -110, 280, 220, 'none', { stroke: C.ink, 'stroke-width': 3 })); }
export function vignette(o = {}) { return svg(284, 224, { origin: [-142, -112], ...o }, vigG(twistKey(o.id), o.kind)); }
const cardText = (t) => { let size = 26; while (size > 21 && (wrap(t, 282, size, 500).length * size * 1.17 > 112)) size--; const n = wrap(t, 282, size, 500).length; return TT(170, 387 - (n - 1) * size * 0.585 + size * 0.34, t, 282, { size, weight: 500, lead: 1.17 }); };
export function twistCard(o = {}) { // back: true shows the card back; ropes: true hangs it
  const k = twistKey(o.id), [name, line] = TWISTS[k]; const body = o.back ? [cut(rect(0, 0, 340, 470), C.oxblood, { edge: 7, lift: 9, dx: 0, dy: 0, inner: [ln(hatchD(0, 0, 340, 470, 26, 1) + Array.from({ length: 36 }, (_, i) => `M0 ${i * 26 - 340}L340 ${i * 26}`).join(''), C.oxbloodLight, 4), box(18, 18, 304, 434, 'none', { stroke: C.gold, 'stroke-width': 4 })] }), g('translate(66 130) scale(1.02)', cameoG('horse', { back: C.oxbloodDeep }))]
    : [cut(rect(0, 0, 340, 470), C.paper, { edge: 7, lift: 9, dx: 0, dy: 0, shade: C.paper, inner: [box(10, 10, 320, 450, 'none', { stroke: C.oxblood, 'stroke-width': 3 }), box(16, 16, 308, 438, 'none', { stroke: C.oxblood, 'stroke-width': 1.2 }), flecks(0, 0, 340, 470, 90, k)] }), g('translate(170 142)', vigG(k, o.kind)), T(170, 302, name, { size: 38, fill: C.oxblood, fit: 272 }), ln('M60 320H280', C.ink, 1.6), f(starD(8), C.oxblood, { transform: 'translate(170 320)' }), cardText(o.text || (k === 'pet' && o.kind ? `The director adores the ${BEASTS[beastKey(o.kind)].name}. If it holds, each half scores 3 extra.` : line))];
  return svg(372, 500 + (o.ropes ? 120 : 0), { origin: [-16, o.ropes ? -134 : -14], cls: 'hh-card', label: o.back ? 'Twist card' : `${name}. ${o.text || line}`, ...o }, o.ropes ? [rope(70, -160, 70, 6), rope(270, -160, 270, 6)] : null, body);
}

// ---------------------------------------------------------------- signs, tags and ledgers (score and prompts live on these)
const boardS = (x, y, w, hh, c = 16) => S([[x + c, y, 1], [x + w - c, y, 1], [x + w - c, y + c * 0.5, 1], [x + w, y + c, 1], [x + w, y + hh - c, 1], [x + w - c, y + hh - c * 0.5, 1], [x + w - c, y + hh, 1], [x + c, y + hh, 1], [x + c, y + hh - c * 0.5, 1], [x, y + hh - c, 1], [x, y + c, 1], [x + c, y + c * 0.5, 1]], { step: 40, rough: 0.8 });
const TONES = { paper: [C.paper, C.ink, C.oxblood], oxblood: [C.oxblood, C.paper, C.gold], teal: [C.teal, C.paper, C.gold], wood: [C.woodLight, C.ink, C.oxbloodDeep], ink: [C.ink, C.paper, C.gold], gold: [C.gold, C.ink, C.oxblood] };
// A hanging board of any size. tone: paper oxblood teal wood ink gold. ropes: length above. kicker, title and text are optional lines
export function sign(o = {}) {
  const w = o.width || 420, hh = o.height || 130, up = o.ropes || 0, [bg, fg, ac] = TONES[o.tone] || TONES.paper, ts = o.titleSize || Math.min(44, hh * 0.36), tx = o.textSize || 22, lines = o.text ? wrap(o.text, w - 56, tx) : [], total = (o.kicker ? 26 : 0) + (o.title ? ts : 0) + lines.length * tx * 1.2; let y = hh / 2 - total / 2 - (o.nudge || 0);
  const out = []; if (o.kicker) { out.push(T(w / 2, y + 19, o.kicker, { size: 20, fill: ac, fit: w - 50 })); y += 26; } if (o.title) { out.push(T(w / 2, y + ts * 0.82, o.title, { size: ts, fill: o.kicker || lines.length || o.tone !== 'paper' ? (o.tone && o.tone !== 'paper' ? fg : C.oxblood) : fg, fit: w - 64 })); y += ts; } lines.forEach((l, i) => out.push(T(w / 2, y + tx * (0.95 + i * 1.2), l, { size: tx, fill: fg, weight: 500 })));
  return svg(w + 24, hh + 26 + up, { origin: [-12, -10 - up], cls: 'hh-sign', label: [o.kicker, o.title, o.text].filter(Boolean).join('. ') || null, ...o, width: null }, up ? [rope(w * 0.16, -up - 20, w * 0.16, 6), rope(w * 0.84, -up - 20, w * 0.84, 6)] : null, cut(boardS(0, 0, w, hh), bg, { edge: 6, lift: 8, dx: 4, dy: 5, inner: flecks(0, 0, w, hh, Math.round(w * hh / 900), w + '' + hh) }), f(boardS(11, 11, w - 22, hh - 22, 12).d, 'none', { stroke: ac, 'stroke-width': 2 }), out);
}
// The top bar of the main table, 1180 x 150: scene roundel, tonight's twist on a lit marquee, and the next twist as a small ticket
export function twistBar(o = {}) {
  const k = twistKey(o.twist), nk = o.next === null ? null : o.next ? twistKey(o.next) : 'finale', [name, line] = TWISTS[k], txt = o.text || (k === 'pet' && o.kind ? `The director adores the ${BEASTS[beastKey(o.kind)].name}. If it holds, each half scores 3 extra.` : line), lines = wrap(txt, 670, 22), bulbs = [];
  for (let i = 0; i < 18; i++) bulbs.push(bulbG(224 + i * 40, 12, 6), bulbG(224 + i * 40, 132, 6));
  return svg(1180, 164, { origin: [0, -10], cls: 'hh-twistbar', label: `Scene ${o.scene || 1} of 8. ${name}. ${txt}`, ...o }, [230, 880, 1000, 1130, 70].map((x) => rope(x, -40, x, 24, 5)), cut(boardS(198, 0, 732, 144, 20), C.oxblood, { edge: 6, lift: 9, dx: 0, dy: 0, inner: flecks(198, 0, 732, 144, 100, 'bar') }), box(214, 24, 700, 96, C.oxbloodDeep, { stroke: C.goldDeep, 'stroke-width': 2, rx: 4 }), bulbs, T(564, lines.length > 1 ? 57 : 66, name, { size: lines.length > 1 ? 37 : 42, fill: C.gold, fit: 660 }), lines.slice(0, 2).map((l, i) => T(564, (lines.length > 1 ? 83 : 99) + i * 25, l, { size: 22, fill: C.paper, weight: 500, fit: 680 })),
    cut(ell(84, 72, 80, 68, 18), C.paper, { edge: 5, lift: 8, dx: 5, dy: 6 }), T(84, 40, 'SCENE', { size: 20, fill: C.oxblood }), T(84, 92, o.scene || 1, { size: 58 }), T(84, 116, 'of 8', { size: 20, fill: C.oxblood }), nk ? [cut(S([[956, 26, 1], [1172, 26, 1], [1172, 62, 1], [1162, 72, 1], [1172, 82, 1], [1172, 122, 1], [956, 122, 1], [956, 82, 1], [966, 72, 1], [956, 62, 1]], { step: 40 }), C.paper, { edge: 5, lift: 7, dx: 4, dy: 5 }), T(1064, 56, 'NEXT', { size: 20, fill: C.oxblood }), wrap(TWISTS[nk][0], 12).map((l, i, a) => T(1064, (a.length > 1 ? 82 : 94) + i * 26, l, { size: 25, fit: 184 }))] : null);
}
const rowStitches = (x, y, w, n, tonight, gap = 17) => { const m = Math.max(n, tonight), q = Math.min(gap, w / m), k = Math.min(1, q / 13.5), a = 4 * k; return [ln(`M${x} ${y}H${x + w}`, C.woodDeep, 2.4, { opacity: 0.55 }), Array.from({ length: m }, (_, i) => { const cx = n1(x + q * (i + 0.5)), off = i >= tonight, extra = i >= n, d = `M${n1(cx - a)} ${y - 11}L${n1(cx + a)} ${y + 11}`; return off ? ln(d, C.paperEdge, 2.4, { 'stroke-dasharray': '3 5' }) : [ln(d, C.ink, n1(8 * k)), ln(d, extra ? C.gold : C.oxbloodLight, n1(4.8 * k))]; })]; };
export function stitchRow(o = {}) { const n = o.seam ?? 5, t = o.tonight ?? n; return svg(220, 44, { cls: 'hh-stitchrow', label: `Seam ${t}`, ...o }, rowStitches(6, 22, 208, n, t, 24)); }
// One costume on the rail with everything about it, 226 x 432. Hook at the top centre line, y 0 sits on the rail.
// owners [playerA, playerB], seam, tonight, fame, mending, pet, moth, chosen, seamDelta, fameDelta
export function wardrobeUnit(o = {}) {
  const k = beastKey(o.kind), seam = o.seam ?? 5, tonight = o.tonight ?? seam, fame = o.fame || 0, own = o.owners || [{ seat: 0, name: '' }, { seat: 1, name: '' }], lit = Math.min(8, Math.ceil(fame / 3));
  return svg(226, 436, { origin: [0, -2], cls: 'hh-unit', label: `${BEASTS[k].name}, seam ${tonight}, fame ${fame}`, ...o }, h('g', { class: 'hh-sway-costume', style: { transformBox: 'view-box', transformOrigin: '113px 0px' } },
    ln('M60-4q10 10 0 14M170-4q-10 10 0 14', C.ink, 6), ln('M60-4q10 10 0 14M170-4q-10 10 0 14', C.brass, 3.4), string(60, 10, 62, 100), string(170, 10, 168, k === 'ostrich' ? 30 : k === 'crocodile' ? 84 : 50),
    g('translate(3 14) scale(.462)', beastG(k, { seam, tonight }))),
    o.moth ? g('translate(56 116) scale(.5)', moth({}).firstChild ? [...moth({}).childNodes] : null) : null,
    string(72, 185, 44, 226), string(163, 185, 182, 226), cut(boardS(6, 216, 214, 208, 12), o.chosen ? '#FFF6DC' : C.paper, { edge: 4, lift: 7, dx: 3, dy: 4, inner: [box(0, 200, 226, 46, C.teal), flecks(6, 246, 214, 180, 60, k)] }), T(113, 240, BEASTS[k].name, { size: 27, fill: C.paper, fit: 190 }), dot(24, 231, 5, C.brass, { stroke: C.ink, 'stroke-width': 1.5 }), dot(202, 231, 5, C.brass, { stroke: C.ink, 'stroke-width': 1.5 }),
    own.slice(0, 2).map((p, i) => { const x = i ? 164 : 62, s = seatOf(p); return h('g', g(`translate(${x} 270)`, g(`translate(${[-34, -34, -34, -35][s]} ${[-22, -24, -19, -19][s]}) scale(.43)`, [...hat({ seat: s }).childNodes])), T(x, 317, p.name || '', { size: 24, fit: 94 })); }), ln('M113 252V321', C.paperEdge, 2), T(113, 292, '+', { size: 24, fill: C.oxblood, 'paint-order': 'stroke', stroke: C.paper, 'stroke-width': 7 }), o.mending ? g('translate(113 275) rotate(-5)', box(-101, -17, 202, 34, C.tomato, { stroke: C.ink, 'stroke-width': 2 }), ln('M-94-11H94M-94 11H94', C.paper, 1.6, { 'stroke-dasharray': '7 5' }), T(0, 8, 'BEING MENDED', { size: 23, fill: '#fff', fit: 184 })) : null, ln('M18 328H208', C.paperEdge, 1.6),
    T(16, 359, 'Seam', { size: 19.5, anchor: 'start', fill: C.oxblood }), T(94, 366, tonight, { size: 41, fill: tonight < seam ? C.tomato : C.ink, fit: 36 }), rowStitches(116, 352, 94, seam, tonight, 14),
    ln('M18 375H208', C.paperEdge, 1.6), T(16, 406, 'Fame', { size: 19.5, anchor: 'start', fill: C.oxblood }), T(94, 413, fame, { size: 41, fit: 36 }), Array.from({ length: 8 }, (_, i) => bulbG(122 + i * 11.8, 399, 5, i < lit)),
    tonight !== seam ? g('translate(113 191) rotate(-3)', cut(S([[-78, -15, 1], [78, -15, 1], [69, 0, 1], [78, 15, 1], [-78, 15, 1], [-69, 0, 1]], { step: 40 }), tonight < seam ? C.tomato : C.gold, { edge: 3, lift: 4, dx: 0, dy: 0 }), T(0, 7, `${tonight > seam ? '+' : ''}${tonight - seam} this scene`, { size: 20, fit: 122, fill: tonight < seam ? '#fff' : C.ink })) : null,
    o.pet ? g('translate(196 196) rotate(8)', cut(raw(starD(30, 0.8, 11), -30, -30, 30, 30), C.oxbloodLight, { edge: 3 }), T(0, 0, 'PET', { size: 15, fill: C.paper }), T(0, 17, '+3', { size: 18, fill: C.gold })) : null,
    o.seamDelta ? g('translate(204 340)', cut(ell(0, 0, 26, 19, 10), String(o.seamDelta).startsWith('-') || String(o.seamDelta).startsWith('re') ? C.tomato : C.leaf, { edge: 3, lift: 3, dx: 0, dy: 0 }), T(0, 8, o.seamDelta, { size: 24, fill: '#fff', fit: 46 })) : null, o.fameDelta ? g('translate(204 390)', cut(ell(0, 0, 26, 19, 10), C.gold, { edge: 3, lift: 3, dx: 0, dy: 0 }), T(0, 8, '+' + o.fameDelta, { size: 23, fit: 46 })) : null);
}
// A player's plaque. Full 292 x 176, compact 300 x 84. player, applause, tomatoes, leader, lowest, mood, gain
export function plaque(o = {}) {
  const p = o.player || { seat: 0, name: '' }, s = seatOf(p), col = SEATS[s].color, tom = Math.max(0, Math.min(2, o.tomatoes ?? 1)), toms = (x, y, k, gap) => [0, 1].map((i) => g(`translate(${x + i * gap} ${y}) scale(${k})`, i < tom ? tomatoG() : ln('M0-28C10-42 38-36 42-18S46 20 28 34 0 40 0 40-14 42-28 34-46 6-42-18-10-42 0-28z', C.paperEdge, 4, { 'stroke-dasharray': '8 9' })));
  const lab = `${p.name}: applause ${o.applause || 0}, tomatoes ${tom}`;
  if (o.compact) return svg(306, 92, { origin: [-3, -5], cls: 'hh-plaque', label: lab, ...o }, cut(boardS(0, 0, 300, 78, 10), C.paper, { edge: 4, lift: 6, dx: 0, dy: 0, inner: [box(0, 0, 84, 80, col), ln(hatchD(0, 0, 84, 80, 6), dk(col, 0.5), 1, { opacity: 0.4 }), ln('M84 0V80', C.ink, 2)] }), g(`translate(${[8, 9, 7, 6][s]} ${[14, 4, 16, 16][s]}) scale(.62)`, [...hat({ seat: s }).childNodes].map((n) => g(`translate(${[-24, -14, -22, -18][s]} 6)`, n))), T(98, 33, p.name || '', { size: 24, anchor: 'start', fit: 108 }), toms(112, 58, 0.31, 34), T(250, 56, o.applause || 0, { size: 46, fill: C.oxblood, fit: 76 }));
  return svg(298, 188, { origin: [-3, -8], cls: 'hh-plaque', label: lab, ...o }, cut(boardS(0, 0, 292, 168, 14), C.paper, { edge: 5, lift: 8, dx: 0, dy: 0, inner: [box(0, 0, 112, 170, col), ln(hatchD(0, 0, 112, 170, 7), dk(col, 0.5), 1, { opacity: 0.45 }), ln('M112 0V170', C.ink, 2), flecks(112, 0, 180, 170, 40, 'pl' + s)] }), g('translate(-1 40) scale(.715)', actorG(s, o.mood || 'idle')),
    o.leader ? g('translate(56 26) scale(.5)', crownG()) : null, T(202, 40, p.name || '', { size: 30, fit: 160 }), ln('M126 52H278', C.paperEdge, 2), T(170, 112, o.applause || 0, { size: 60, fill: C.oxblood }), g('translate(242 92) scale(.5)', ICONS.applause()), toms(152, 145, 0.36, 42), o.lowest ? T(246, 151, 'Benefit', { size: 20, fill: C.oxblood, fit: 70 }) : null,
    o.gain ? g('translate(20 22) rotate(-8)', cut(raw(starD(32, 0.78, 12), -32, -32, 32, 32), C.gold, { edge: 3 }), T(0, 9, '+' + o.gain, { size: 26 })) : null);
}
// Dressmaker's tape: struts climb towards the seam. total so far, seam tonight
export function tapeMeasure(o = {}) {
  const total = o.total || 0, seam = o.seam || 5, max = 11, u = 34, over = total > seam, X = (v) => 26 + v * u;
  return svg(440, 116, { origin: [-6, -46], cls: 'hh-tape', label: `Struts ${total}, seam ${seam}`, ...o }, cut(rect(0, 0, 426, 48), '#F6DE8E', { edge: 4, lift: 7, dx: 0, dy: 5, inner: [box(X(seam) + u / 2, 0, 500, 60, C.tomato, { opacity: 0.85 }), box(0, 0, X(Math.min(total, seam)), 60, C.leaf, { opacity: total ? 0.4 : 0 }), ln(Array.from({ length: max * 2 + 1 }, (_, i) => `M${X(i / 2)} 0v${i % 2 ? 8 : 14}`).join(''), C.ink, 2), Array.from({ length: max }, (_, i) => T(X(i + 1), 38, i + 1, { size: 22, fill: i + 1 > seam ? '#fff' : C.ink }))] }), g(`translate(${X(seam)} 0)`, ln('M0-2V50', C.oxblood, 4), cut(S([[-34, -36, 1], [34, -36, 1], [34, -10, 1], [8, -10, 1], [0, 0, 1], [-8, -10, 1], [-34, -10, 1]], { sharp: true, step: 60 }), C.oxblood, { edge: 2, lift: 3, dx: 0, dy: 0 }), T(0, -15, 'SEAM', { size: 18, fill: C.gold })), h('g', { class: 'hh-pin', style: { transform: `translate(${X(Math.min(total, max))}px,48px)` } }, cut(S([[0, -8, 1], [20, 10], [16, 20], [-16, 20], [-20, 10]]), over ? C.tomato : C.gold, { edge: 2, lift: 3, dx: 2, dy: 2 })));
}
// The sign that lights over the best beast. lit: false for the unlit state
export function topBilling(o = {}) { const lit = o.lit !== false, b = []; for (let i = 0; i < 11; i++) b.push(bulbG(26 + i * 36.8, 14, 7, lit), bulbG(26 + i * 36.8, 104, 7, lit)); for (let i = 1; i < 3; i++) b.push(bulbG(14, 14 + i * 30, 7, lit), bulbG(406, 14 + i * 30, 7, lit)); return svg(440, 186, { origin: [-10, -56], cls: 'hh-billing' + (lit ? ' is-lit' : ''), label: 'Top Billing', ...o }, rope(80, -80, 80, 8), rope(340, -80, 340, 8), cut(boardS(0, 0, 420, 118, 14), C.oxblood, { edge: 6, lift: 9, dx: 0, dy: 0 }), box(28, 28, 364, 62, C.oxbloodDeep, { rx: 4 }), b, T(o.points ? 180 : 210, 73, 'TOP BILLING', { size: 40, fill: lit ? '#FFE9A6' : '#9A6A5A', fit: o.points ? 290 : 340 }), o.points ? T(360, 74, '+' + o.points, { size: 42, fill: lit ? C.gold : '#9A6A5A' }) : null); }
// Title card in the manner of a silent film, for captions under the action
export function captionCard(o = {}) { const t = o.text || '', w = o.width || 640; return svg(w, 92, { cls: 'hh-caption', label: t, ...o, width: null }, cut(rect(6, 6, w - 14, 74), C.ink, { edge: 3, lift: 6, dx: 0, dy: 0, margin: '#CDBB92', inner: [box(12, 12, w - 26, 62, 'none', { stroke: '#CDBB92', 'stroke-width': 2 }), [[16, 16], [w - 24, 16], [16, 70], [w - 24, 70]].map(([x, y]) => dot(x, y, 5, '#CDBB92'))] }), T(w / 2, 54, t, { size: 30, fill: C.paper, weight: 500, italic: true, fit: w - 70 })); }
// Name ribbon that floats above a half: player, strut
export function nameRibbon(o = {}) { const p = o.player || { seat: 0, name: '' }, s = seatOf(p), col = SEATS[s].color; return svg(220, 58, { origin: [0, -4], cls: 'hh-ribbon', label: `${p.name}, strut ${o.strut ?? 'hidden'}`, ...o }, cut(S([[4, 4, 1], [150, 4, 1], [150, 46, 1], [4, 46, 1], [18, 25, 1]], { step: 40 }), C.paper, { edge: 3, lift: 5, dx: 0, dy: 0, inner: box(0, 38, 160, 10, col) }), badge(s, 36, 23, 1.05, col), T(98, 32, p.name || '', { size: 24, fit: 88 }), cut(ell(180, 25, 27, 26, 12), col, { edge: 3, lift: 5, dx: 4, dy: 4 }), T(180, 36, o.strut ?? '?', { size: 32 })); }
// Small paper label for tally rows. tone: gold, good, bad, paper, seat (with player)
export function chip(o = {}) { const t = o.text || '', w = o.width || Math.max(70, Math.round(t.length * 11.6 + 36)), bg = o.player ? SEATS[seatOf(o.player)].color : { gold: C.gold, good: '#A8C58A', bad: C.tomato, paper: '#FFF9E8' }[o.tone || 'paper']; return svg(w, 46, { cls: 'hh-chip', label: t, ...o, width: null }, cut(S([[12, 5, 1], [w - 6, 5, 1], [w - 6, 38, 1], [12, 38, 1], [4, 22, 1]], { step: 50 }), bg, { edge: 2, lift: 3, dx: 0, dy: 0 }), dot(16, 22, 3.4, C.ink), T((w + 14) / 2, 29, t, { size: 21, fill: o.tone === 'bad' ? '#fff' : C.ink, weight: 600, fit: w - 34 })); }
// Large blank sheets for the tally, the programme and phone notes. variant: ledger, playbill, note
export function sheet(o = {}) {
  const w = o.width || 1100, hh = o.height || 560, v = o.variant || 'ledger', up = o.ropes || 0; const inner = [flecks(0, 0, w, hh, Math.round(w * hh / 1800), 'sheet')];
  if (v === 'ledger') inner.push(ln(Array.from({ length: Math.floor((hh - 90) / (o.line || 44)) }, (_, i) => `M24 ${90 + i * (o.line || 44)}H${w - 24}`).join(''), '#A9B7B0', 1.6), ln(`M86 0V${hh}M92 0V${hh}`, C.tomato, 1.4, { opacity: 0.6 }));
  if (v === 'playbill') inner.push(box(14, 14, w - 28, hh - 28, 'none', { stroke: C.oxblood, 'stroke-width': 5 }), box(24, 24, w - 48, hh - 48, 'none', { stroke: C.oxblood, 'stroke-width': 1.6 }), [[14, 14], [w - 14, 14], [14, hh - 14], [w - 14, hh - 14]].map(([x, y]) => [dot(x, y, 26, C.paper, { stroke: C.oxblood, 'stroke-width': 3 }), f(starD(13), C.oxblood, { transform: `translate(${x + (x < 50 ? 6 : -6)} ${y + (y < 50 ? 6 : -6)})` })]));
  if (v === 'note') inner.push(ln(Array.from({ length: Math.floor((hh - 50) / 34) }, (_, i) => `M22 ${56 + i * 34}H${w - 22}`).join(''), '#A9B7B0', 1.4), f(`M${w} ${hh}h-44l44-44z`, C.paperShade));
  return svg(w + 28, hh + 32 + up, { origin: [-14, -12 - up], cls: 'hh-sheet', ...o, width: null }, up ? [rope(w * 0.12, -up - 20, w * 0.12, 8), rope(w * 0.88, -up - 20, w * 0.88, 8)] : null, cut(rect(0, 0, w, hh, { step: 60, rough: 1.4 }), v === 'note' ? '#FFF8E6' : C.paper, { edge: 5, lift: 10, dx: 0, dy: 0, inner }));
}
// Patron portrait in a gilt frame. covered: true drapes it. amount: 5 or 0 adds the brass plate
export function patronFrame(o = {}) {
  const k = beastKey(o.kind), good = o.amount > 0;
  return svg(280, 372, { origin: [-10, -44], cls: 'hh-patron', label: o.covered ? 'Covered portrait' : `Patron: ${BEASTS[k].name}`, ...o }, string(130, -44, 60, 4, 3), string(130, -44, 200, 4, 3), cut(boardS(0, 0, 260, 288, 22), C.goldDeep, { edge: 5, lift: 10, dx: 5, dy: 6, inner: ln('M14 14H246V274H14z', C.gold, 9) }), box(28, 28, 204, 232, o.covered ? C.oxbloodDeep : C.tealDeep, { stroke: C.ink, 'stroke-width': 3 }),
    o.covered ? [cut(S([[12, 10, 1], [70, 0], [130, 8], [190, 0], [250, 10, 1], [256, 150], [262, 268, 1], [214, 252], [176, 276], [130, 254], [84, 276], [44, 252], [0, 268, 1], [6, 150]]), C.oxbloodLight, { lift: 8, dx: 12, dy: 8, hatch: 6, inner: ln('M60 6Q40 130 46 256M130 10Q140 130 128 258M200 6Q216 130 212 256', C.oxbloodDeep, 6, { opacity: 0.55 }) }), T(130, 166, '?', { size: 96, fill: C.gold })] : [g(`translate(${130 - 88} 40) scale(${n1(176 / HEADBOX[k][2] * 100) / 100}) translate(${-HEADBOX[k][0]} ${-HEADBOX[k][1]})`, PARTS[k].head()), box(28, 28, 204, 232, 'none', { stroke: C.ink, 'stroke-width': 4 }), good ? g('translate(130 22) scale(.55)', crownG()) : null],
    o.seat != null || o.player ? g('translate(104 262) scale(.44)', g(`translate(${[-24, -14, -22, -18][seatOf(o.player ?? o.seat)]} 0)`, [...hat({ seat: seatOf(o.player ?? o.seat) }).childNodes])) : null, o.amount != null && !o.covered ? g('translate(200 266)', cut(raw(starD(40, 0.8, 12), -40, -40, 40, 40), good ? C.gold : '#B7AC98', { edge: 4 }), T(0, 13, '+' + o.amount, { size: 36 })) : null);
}
const HON = { poison: ['Poison Pen', () => g('rotate(20) scale(.5)', cut(S([[-6, 84, 1], [-12, 50], [-26, -20], [-14, -70], [8, -92, 1], [22, -40], [16, 10], [6, 52]]), '#6E8A5A', { inner: ln('M6-84Q-4 0-6 70', C.paper, 3) }), f('M-9 66h9l-5 34z', C.ink))], rear: ['Golden Rear', () => g('scale(.62)', ICONS.rear())], solo: ['Solo Artiste', () => g('translate(-33 -40) scale(.42)', actorG(3, 'happy'))], ripper: ['Seam Ripper', () => [ln('M-20 26L8-14M20 26L-8-14', C.ink, 9), ln('M-20 26L8-14M20 26L-8-14', '#D8DDE0', 5), dot(-22, 28, 8, 'none', { stroke: C.oxblood, 'stroke-width': 6 }), dot(22, 28, 8, 'none', { stroke: C.oxblood, 'stroke-width': 6 }), f('M8-14L-6-38L0-10zM-8-14L6-38L0-10z', '#D8DDE0', { stroke: C.ink, 'stroke-width': 1.6 })]], marksman: ['Fruit Marksman', () => [dot(0, 0, 32, C.paper, { stroke: C.ink, 'stroke-width': 2 }), dot(0, 0, 21, C.oxbloodLight), dot(0, 0, 11, C.paper), g('scale(.36)', tomatoG('splat'))]], showoff: ['Show-off', () => g('translate(-38 -26) scale(.33)', [...strutIcon({ n: 5, seat: 0 }).childNodes])] };
export const honourKey = (n) => { const s = String(n || '').toLowerCase(); if (s === 'strutted') return 'showoff'; if (s === 'alone') return 'solo'; return Object.keys(HON).find((k) => s.includes(k.slice(0, 4)) || HON[k][0].toLowerCase() === s) || 'solo'; };
export function honour(o = {}) { const [name, draw] = HON[honourKey(o.id)]; return svg(170, 176, { origin: [-85, -62], cls: 'hh-honour', label: name, ...o }, f('M-26 26L-40 88L-18 76L-6 92L4 34zM26 26L40 88L18 76L6 92L-4 34z', C.oxblood, { stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' }), cut(raw(starD(56, 0.86, 16), -56, -56, 56, 56), C.gold, { edge: 3, lift: 5 }), dot(0, 0, 41, C.paper, { stroke: C.ink, 'stroke-width': 2 }), draw(), o.nameplate === false ? null : [box(-82, 74, 164, 32, C.paper, { stroke: C.ink, 'stroke-width': 2 }), T(0, 97, name, { size: 20, fit: 150 })]); }
// A small curtain for the corner when a phone has dropped off. Shown for every sleeping phone, in every phase
export function asleep(o = {}) { const p = o.player || { seat: 0, name: '' }, s = seatOf(p), t = `${p.name || 'Somebody'}'s phone is asleep`; return svg(330, 112, { origin: [-8, -8], cls: 'hh-asleep', label: t, ...o }, cut(rect(0, 0, 312, 88), C.oxblood, { edge: 4, lift: 6, dx: 0, dy: 0, inner: [Array.from({ length: 10 }, (_, i) => box(i * 32 + 18, 0, 13, 88, C.oxbloodDeep, { opacity: 0.55 })), box(0, 76, 312, 12, C.goldDeep)] }), g('translate(6 12) scale(.4)', actorG(s, 'happy')), T(66, 30, 'z', { size: 22, fill: C.gold }), T(78, 20, 'z', { size: 16, fill: C.gold }), wrap(t, 210, 23, 700).map((l, i, a) => T(196, (a.length > 1 ? 34 : 47) + i * 27, l, { size: 23, fill: C.paper, fit: 214 }))); }
// Curtain Call rosette. place 1 or 2
export function prize(o = {}) { const one = o.place !== 2; return svg(150, 170, { origin: [-75, -66], cls: 'hh-prize', label: one ? 'First prize, 6 each' : 'Second prize, 3 each', ...o }, f('M-24 30L-40 96L-16 82L0 98L16 82L40 96L24 30z', one ? C.oxblood : C.teal, { stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round' }), cut(raw(starD(60, 0.84, 18), -60, -60, 60, 60), one ? C.gold : '#D5DCDD', { edge: 4 }), dot(0, 0, 42, one ? C.oxblood : C.teal, { stroke: C.ink, 'stroke-width': 2 }), T(0, 14, one ? '1st' : '2nd', { size: 38, fill: C.paper }), g('translate(44 56)', dot(0, 0, 24, C.paper, { stroke: C.ink, 'stroke-width': 2.4 }), T(0, 10, one ? '+6' : '+3', { size: 28, fill: C.oxblood }))); }

// ---------------------------------------------------------------- phones
const nest = (el, x, y, k = 1) => { const [ox, oy] = el.getAttribute('viewBox').split(' ').map(Number); return g(`translate(${n1(x - ox * k)} ${n1(y - oy * k)}) scale(${k})`, [...el.childNodes]); };
// variant: dressing (wallpaper, for choices), curtain (locked), stage (nothing to do, look up), sepia for Silent Film
export function phoneBackdrop(o = {}) {
  const w = 390, hh = 844, v = o.variant || 'dressing', id = uid('b'); let art;
  const val = (y) => { let d = `M-10-10H400V${y}`; let fr = ''; for (let i = 5; i > 0; i--) d += `Q${i * 80 - 45} ${y + 34} ${(i - 1) * 80 - 5} ${y}`; for (let i = 0; i < 60; i++) { const t = (i % 12 + 0.5) / 12; fr += `M${n1(-5 + 80 * (Math.floor(i / 12) + t))} ${n1(y + 68 * t * (1 - t))}v9`; } return [cut(raw(d + 'H-10Z', -10, -10, 400, y + 34), C.oxblood, { edge: 3, lift: 6, dx: 0, dy: 7 }), ln(fr, C.ink, 5), ln(fr, C.gold, 3.2)]; };
  if (v === 'curtain') art = [g('scale(.5 1.07)', curtainG()), val(22)];
  else if (v === 'stage') art = [box(0, 0, w, hh, C.night), Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.2832; return f(`M195 330L${n1(195 + 900 * Math.cos(a))} ${n1(330 + 900 * Math.sin(a))}L${n1(195 + 900 * Math.cos(a + 0.19))} ${n1(330 + 900 * Math.sin(a + 0.19))}z`, '#24384E'); }), flecks(0, 0, w, 640, 90, 'stars', C.paper, 0.6, 2.4), g('translate(0 0)', cloud(76, 120, 0.5), cloud(330, 170, 0.42)), g('translate(-525 34)', hill([[500, 900, 1], [500, 730], [620, 700], [740, 726], [860, 690], [960, 724], [960, 900, 1]], C.teal)), val(22)];
  else { const horseshoe = 'M-9 10Q-16-14 0-15T9 10L4 11Q9-8 0-9T-4 11Z'; art = [box(0, 0, w, hh, '#1B5250'), Array.from({ length: 5 }, (_, i) => box(i * 78 + 39, 0, 39, hh, '#1F5C5A')), Array.from({ length: 6 }, (_, c) => Array.from({ length: 13 }, (_, r) => f(horseshoe, '#2F7672', { transform: `translate(${c * 78 + (r % 2 ? 19 : -20)} ${70 + r * 66}) scale(.9)`, opacity: 0.55 }))), box(0, 0, w, hh, `url(#${id})`), val(22)]; }
  return svg(w, hh, { fill: 'top', clip: true, cls: 'hh-phonebg', ...o }, h('defs', h('radialGradient', { id, cx: '30%', cy: '12%', r: '100%' }, h('stop', { offset: 0, 'stop-color': C.gold, 'stop-opacity': 0.24 }), h('stop', { offset: 0.5, 'stop-color': C.ink, 'stop-opacity': 0 }), h('stop', { offset: 1, 'stop-color': C.ink, 'stop-opacity': 0.42 }))), art, o.sepia ? [box(0, 0, w, hh, '#8A7658', { style: { mixBlendMode: 'color' } })] : null);
}
// One of your three costumes, as a tall card to tap. kind, partner, seam, tonight, picked, mending
export function costumeCard(o = {}) {
  const k = beastKey(o.kind), t = o.tonight ?? o.seam ?? 5, p = o.partner || { seat: 1, name: '' }, s = seatOf(p);
  return svg(170, 236, { origin: [-7, -6], cls: 'hh-costumecard' + (o.picked ? ' is-picked' : ''), label: `${BEASTS[k].name} with ${p.name}, seam ${t}`, ...o }, cut(boardS(0, 0, 156, 216, 12), o.picked ? C.gold : C.paper, { edge: 5, lift: o.picked ? 10 : 6, dx: 3, dy: 4, inner: [box(0, 0, 156, 104, k === 'crocodile' || k === 'moose' ? C.oxblood : C.teal), ln(hatchD(0, 0, 156, 104, 8), '#fff', 1, { opacity: 0.12 }), g(`translate(${78 - 58} -6) scale(${n1(116 / HEADBOX[k][2] * 100) / 100}) translate(${-HEADBOX[k][0]} ${-HEADBOX[k][1]})`, PARTS[k].head()), box(0, 104, 156, 120, o.picked ? C.gold : C.paper), flecks(0, 104, 156, 112, 24, 'cc' + k)] }), ln('M4 104H152', C.ink, 2),
    T(78, 131, BEASTS[k].name, { size: 25, fit: 140, fill: C.oxblood }), nest(hat({ seat: s }), 8, 72, 0.36), T(78, 161, p.name || '', { size: 24, fit: 138 }), ln('M12 171H144', C.paperEdge, 1.6), T(28, 205, t, { size: 34, fit: 34, fill: t < (o.seam ?? t) ? C.tomato : C.ink }), rowStitches(50, 193, 96, o.seam ?? t, t, 12.5), o.mending ? g('translate(0 -24)', box(-2, 78, 160, 34, C.tomato, { transform: 'rotate(-12 78 95)', stroke: C.ink, 'stroke-width': 2 }), g('rotate(-12 78 95)', T(78, 103, 'MENDING', { size: 24, fill: '#fff' }))) : null);
}
// A note you received. from (player), kind, you, me: "You strut 4, I strut 2."
export function noteCard(o = {}) {
  const k = beastKey(o.kind), p = o.from || o.to || { seat: 0, name: '' }, s = seatOf(p), you = o.you ?? '?', me = o.me ?? '?';
  return svg(356, 132, { origin: [-8, -8], cls: 'hh-note', label: `${o.to ? 'To' : 'From'} ${p.name}: ${BEASTS[k].name}. You strut ${you}, I strut ${me}.`, ...o }, cut(rect(0, 0, 338, 112), '#FFF8E6', { edge: 4, lift: 6, dx: 0, dy: 0, inner: [box(0, 0, 9, 112, SEATS[s].color), ln('M104 46H324M104 82H324', '#A9B7B0', 1.4)] }), g('translate(14 12) scale(.42)', cameoG(k)), T(108, 36, `${o.to ? 'To' : 'From'} ${p.name}`, { size: 23, anchor: 'start', fill: C.oxblood, fit: 160 }), nest(hat({ seat: s }), 284, 8, 0.36), T(108, 72, BEASTS[k].name + '.', { size: 25, anchor: 'start' }), T(108, 101, `You strut ${you}, I strut ${me}.`, { size: 22, anchor: 'start', weight: 500, fit: 216 }));
}
// Opera glasses aimed at the big screen
export function lookUp(o = {}) {
  const barrel = (x, r) => g(`translate(${x} 0) rotate(${r})`, cut(S([[-46, -96, 1], [46, -96, 1], [40, -56, 1], [30, -46], [27, 40, 1], [34, 48, 1], [34, 78, 1], [-34, 78, 1], [-34, 48, 1], [-27, 40, 1], [-30, -46], [-40, -56, 1]], { step: 30 }), C.oxblood, { edge: 5, lift: 8, dx: 12, dy: 0, inner: [box(-60, -96, 120, 16, C.gold), box(-60, -62, 120, 9, C.goldDeep), box(-60, 48, 120, 40, C.brass), ln('M-60 58H60M-60 68H60', C.goldDeep, 3), ln('M-14-50Q-18 0-16 40', '#D0626A', 5, { opacity: 0.8 })] }), cut(ell(0, -97, 46, 17, 14), C.gold, { edge: 0, lift: 0 }), oval(0, -98, 37, 12, '#8FC1CF', { stroke: C.ink, 'stroke-width': 2 }), f('M-28-98q8-10 26-10l-14 20q-10-2-12-10z', '#EAF6F4'));
  return svg(320, 330, { origin: [-160, -186], cls: 'hh-lookup', label: 'Look up at the big screen', ...o }, [-1, 0, 1].map((i) => g(`translate(${i * 92} ${i ? -138 : -160}) rotate(${i * 14})`, starG(i ? 14 : 20))), g('rotate(28 70 70)', cut(rect(62, 40, 14, 120), C.goldDeep, { edge: 3 })), cut(rect(-26, -20, 52, 26), C.goldDeep, { edge: 3 }), cut(rect(-9, -40, 18, 60), C.brass, { edge: 3 }), barrel(-52, -5), barrel(52, 5), g('translate(-74 66) rotate(18)', cut(S([[-34, 74, 1], [-36, 20], [-26, -14], [-6, -24], [22, -26], [30, -14], [12, -6], [32, -4], [36, 8], [14, 12], [32, 16], [32, 28], [12, 32], [28, 38], [22, 48], [16, 76, 1]]), '#FFF6E0', { inner: null }), cut(rect(-40, 62, 62, 26), C.ink, { edge: 3 })), g('translate(84 74) rotate(-14) scale(-1 1)', cut(S([[-34, 74, 1], [-36, 20], [-26, -14], [-6, -24], [22, -26], [30, -14], [12, -6], [32, -4], [36, 8], [14, 12], [32, 16], [32, 28], [12, 32], [28, 38], [22, 48], [16, 76, 1]]), '#FFF6E0', { inner: null }), cut(rect(-40, 62, 62, 26), C.ink, { edge: 3 })));
}
// Posted. Look innocent.
export function innocent(o = {}) { const s = seatOf(o.player ?? o.seat); const note = (x, y, r) => g(`translate(${x} ${y}) rotate(${r})`, ln('M0 0V-34L18-40V-8', C.ink, 9), ln('M0 0V-34L18-40V-8', C.gold, 5), oval(-6, 2, 9, 7, C.gold, { stroke: C.ink, 'stroke-width': 2 }), oval(12, -6, 9, 7, C.gold, { stroke: C.ink, 'stroke-width': 2 })); return svg(300, 250, { cls: 'hh-innocent', label: 'Look innocent', ...o }, g('translate(46 176) rotate(-28) scale(.62)', envelopeG(false)), g('translate(56 18) scale(1.24)', actorG(s, 'whistle')), note(222, 104, 8), note(258, 62, -10)); }
// Box art, 400 x 400. cover.svg is this drawing, saved
export function cover(o = {}) {
  const rays = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.2832; return f(`M200 268L${n1(200 + 420 * Math.cos(a))} ${n1(268 + 420 * Math.sin(a))}L${n1(200 + 420 * Math.cos(a + 0.143))} ${n1(268 + 420 * Math.sin(a + 0.143))}z`, '#2C7470'); });
  const drape = (flip) => g(flip ? 'translate(400 0) scale(-1 1)' : 'translate(0 0)', cut(S([[-12, -12, 1], [84, -12, 1], [62, 60], [40, 130], [22, 190], [30, 214], [22, 270], [30, 340], [34, 372, 1], [-12, 372, 1]], { step: 18 }), C.oxblood, { edge: 3, lift: 6, dx: 7, dy: 3, hatch: 4, inner: [f('M20-12Q26 100 6 196L-4 196L-6-12zM62-12Q50 90 16 196L10 196Q34 90 40-12z', C.oxbloodDeep, { opacity: 0.7 }), f('M4 210Q12 290 8 372H-2zM18 210Q22 300 24 372H16z', C.oxbloodDeep, { opacity: 0.7 }), ln('M30-12Q28 100 9 192M74-12Q58 80 20 188M12 214Q18 290 13 372', '#C4515B', 2.4, { opacity: 0.7 })] }), ln('M-4 200Q12 212 28 198', C.ink, 10), ln('M-4 200Q12 212 28 198', C.gold, 7), f('M8 208l-6 30h16l-5-30z', C.gold, { stroke: C.ink, 'stroke-width': 1.6 }));
  const thread = (d) => [ln(d, C.ink, 4.6), ln(d, C.paper, 2.6)];
  return svg(400, 400, { clip: true, cls: 'hh-cover', label: 'Half a Horse', ...o }, box(0, 0, 400, 400, C.teal), rays, ln(Array.from({ length: 50 }, (_, i) => `M0 ${i * 7}H400`).join(''), C.ink, 1, { opacity: 0.12 }), dot(200, 268, 118, C.gold, { opacity: 0.16 }), dot(200, 268, 84, C.gold, { opacity: 0.2 }),
    g('translate(0 336) scale(.2778 .26)', floorG(0, C.wood, 320)), oval(200, 372, 172, 8, C.ink, { opacity: 0.35 }),
    drape(false), drape(true), g('translate(73 163) scale(.53)', beastG('horse', { rear: 0, front: 1, state: 'ripped', poses: ['stand', 5] })),
    thread('M178 252q8-10 14 0t12-2'), thread('M186 296q10 8 16-2t12 4'), thread('M206 226q-4-12 6-14'),
    wordG('HALF A', { x: 200 - wordW('HALF A') * 0.31, y: 17, scale: 0.62, hang: 60 }), wordG('HORSE', { x: 200 - wordW('HORSE') * 0.36, y: 89, scale: 0.72, seed: 'c' }),
    Array.from({ length: 9 }, (_, i) => g(`translate(${20 + i * 45} 394) scale(.62)`, dot(0, -6, 32, C.gold, { opacity: 0.22 }), cut(S([[-24, 14, 1], [-28, -2], [-16, -18], [0, -24], [16, -18], [28, -2], [24, 14, 1]]), C.brass, { edge: 3, lift: 3, inner: ln('M0 14V-24M0 14L-16-18M0 14L16-18M0 14L-28-2M0 14L28-2', C.goldDeep, 2.5) }))));
}
// The seven How to Play panels, 760 x 420. step 1 to 7
const bubble = (x, y, w, text, flip) => g(`translate(${x} ${y})`, cut(S([[0, 12], [14, 0], [w - 14, 0], [w, 12], [w, 60], [w - 14, 72], ...(flip ? [[w - 34, 72, 1], [w - 26, 100, 1], [w - 62, 72, 1]] : [[62, 72, 1], [26, 100, 1], [34, 72, 1]]), [14, 72], [0, 60]], { step: 40 }), C.paper, { lift: 6, dx: 0, dy: 0 }), T(w / 2, 45, text, { size: 26, fit: w - 26 }));
const INTRO = {
  1: () => [[1, 'horse', 20], [2, 'cow', 262], [3, 'moose', 504]].map(([s, k, x]) => g(`translate(${x} 128) scale(.5)`, shadowG(236, 160), beastG(k, { rear: s, front: 0, poses: [2, 3], seam: 5 }))),
  2: () => [g('translate(70 150) scale(1.3)', actorG(0, 'sly')), g('translate(690 150) scale(-1.3 1.3)', actorG(1, 'happy')), g('translate(380 376) scale(1.05)', candleG(0.7)), bubble(180, 44, 200, 'You 3, me 4.'), bubble(412, 92, 170, 'Naturally.', true)],
  3: () => [[70, 'note'], [250, 'costume'], [430, 'strut'], [610, 'fruit']].map(([x, k], i) => g(`translate(${x - 44} ${i % 2 ? 128 : 108})`, string(40, -140, 40, 6, 2.4), string(124, -140, 124, 6, 2.4), cut(boardS(0, 0, 164, 190, 12), C.paper, { lift: 8 }), k === 'note' ? g('translate(82 84) rotate(-6) scale(.78)', envelopeG(false)) : k === 'costume' ? g('translate(22 18) scale(.6)', cameoG('camel')) : k === 'strut' ? nest(strutIcon({ n: 4, seat: 2 }), 6, 30, 0.63) : g('translate(82 88) scale(1.15)', tomatoG()), T(82, 172, ['one note', 'one half', 'one strut', 'one tomato'][i], { size: 23, fit: 144 }))),
  4: () => [g('translate(4 110) scale(.6)', shadowG(236, 170), beastG('camel', { rear: 1, front: 0, poses: [3, 3], seam: 6, strained: 6 })), g('translate(436 146) scale(.5)', shadowG(236, 250), beastG('horse', { rear: 2, front: 3, state: 'ripped' })), g('translate(150 44)', cut(boardS(-100, -24, 200, 60, 10), C.leaf, { edge: 4 }), T(0, 17, '3 + 3 holds 6', { size: 25, fill: '#fff', fit: 180 })), g('translate(586 44)', cut(boardS(-100, -24, 200, 60, 10), C.tomato, { edge: 4 }), T(0, 17, '4 + 3 rips 6', { size: 25, fill: '#fff', fit: 180 }))],
  5: () => [f('M352-10H408L560 372H200z', '#FFF0BF', { opacity: 0.4 }), oval(380, 368, 180, 22, '#FFF0BF', { opacity: 0.6 }), g('translate(258 96) scale(.68)', halfG('cow', 'rear', { seat: 3, open: 'loose', pose: 2 })), g('translate(610 150)', tomatoG()), ln('M660 118q40-20 70-14M664 146q34-10 60-2', C.paper, 5), g('translate(60 200) scale(.85)', actorG(1, 'whistle'))],
  6: () => [g('translate(210 78) scale(.76)', shadowG(236, 170), beastG('ostrich', { rear: 0, front: 2, poses: [3, 4], seam: 6, popped: 2, strained: 4 })), g('translate(392 214) scale(.95)', tomatoG('splat')), g('translate(120 150)', tomatoG()), ln('M66 176q-30 12-44 34M74 196q-22 12-32 28', C.paper, 5), g('translate(600 250) scale(.9)', actorG(3, 'happy')), g('translate(140 290)', cut(boardS(-84, -28, 168, 60, 10), C.tomato), T(0, 12, 'Seam -2', { size: 30, fill: '#fff' }))],
  7: () => [g('translate(40 96)', nest(patronFrame({ kind: 'crocodile', amount: 5, seat: 0 }), 0, 0, 0.76)), g('translate(290 130) scale(.62)', shadowG(236, 170), beastG('crocodile', { rear: 3, front: 1, poses: [2, 3], seam: 7 })), nest(prize({ place: 1 }), 350, 40, 0.86), nest(prize({ place: 2 }), 530, 60, 0.72), Array.from({ length: 9 }, (_, i) => bulbG(300 + i * 48, 396, 10, i < 7))],
};
export function introScene(o = {}) {
  const n = Math.max(1, Math.min(7, o.step || 1)), id = uid('i'), sc = ['heath', 'castle', 'sea', 'finale', 'castle', 'forest', 'finale'][n - 1];
  return svg(784, 446, { origin: [-12, -12], cls: 'hh-intro', label: `How to play, step ${n}`, ...o }, cut(rect(0, 0, 760, 420, { step: 60 }), C.tealDeep, { edge: 7, lift: 10, dx: 0, dy: 0 }), h('defs', h('clipPath', { id }, box(0, 0, 760, 420))), h('g', { 'clip-path': `url(#${id})` }, g('translate(-60 -30) scale(.611)', SCENES[sc]()), g('translate(0 330) scale(.5278 .17)', floorG(0, C.wood, 600)), box(0, 0, 760, 420, sc === 'finale' ? C.paper : C.ink, { opacity: 0.18 }), INTRO[n]()), box(0, 0, 760, 420, 'none', { stroke: C.ink, 'stroke-width': 3 }));
}

// ---------------------------------------------------------------- shared motion. Put it in once: h('style', artCSS)
const R = '.game-half-a-horse ';
export const artCSS = `
${R}.hh-curtain{transition:transform 1.5s cubic-bezier(.6,0,.25,1)}
${R}.hh-curtains.is-open .hh-curtain-left{transform:translateX(-704px)}
${R}.hh-curtains.is-open .hh-curtain-right{transform:translateX(704px)}
${R}.hh-sway{animation:hh-sway 7s ease-in-out infinite alternate}
${R}.hh-bob{animation:hh-bob 4s ease-in-out infinite alternate}
${R}.hh-wave-1{animation:hh-tide 6s ease-in-out infinite alternate}
${R}.hh-wave-2{animation:hh-tide 5s ease-in-out infinite alternate-reverse}
${R}.hh-rays{animation:hh-turn 160s linear infinite}
${R}.is-swinging .hh-sway-costume{animation:hh-swing .9s ease-in-out both}
${R}.hh-flame{animation:hh-flame .9s ease-in-out infinite alternate}
${R}.hh-bolt{transition:transform .28s cubic-bezier(.3,1.5,.6,1)}
${R}.hh-pin{transition:transform .34s cubic-bezier(.3,1.4,.6,1)}
${R}.is-walking .hh-leg{transform-box:view-box}
${R}.is-walking .hh-half{animation:hh-lurch var(--step,.42s) ease-in-out infinite alternate}
${R}.is-walking .hh-front{animation-delay:calc(var(--step,.42s) * -.5)}
${R}.is-bowing .hh-head{animation:hh-bow 1.2s ease-in-out both}
${R}.is-straining .hh-seam{animation:hh-strain .16s linear infinite alternate}
${R}.hh-billing.is-lit .hh-bulb:nth-child(odd) .hh-glow{animation:hh-chase .5s steps(2) infinite}
@keyframes hh-sway{from{transform:translateX(-5px)}to{transform:translateX(5px)}}
@keyframes hh-swing{0%,100%{transform:rotate(0)}25%{transform:rotate(5deg)}60%{transform:rotate(-3deg)}}
@keyframes hh-bob{from{transform:translateY(-6px) rotate(-1deg)}to{transform:translateY(8px) rotate(1.4deg)}}
@keyframes hh-tide{from{transform:translateX(-22px)}to{transform:translateX(22px)}}
@keyframes hh-turn{to{transform:rotate(360deg)}}
@keyframes hh-flame{from{transform:scale(1,.94) skewX(-2deg)}to{transform:scale(.95,1.07) skewX(3deg)}}
@keyframes hh-lurch{from{transform:translateY(0)}to{transform:translateY(-9px)}}
@keyframes hh-bow{0%,100%{transform:rotate(0)}45%,65%{transform:rotate(26deg)}}
@keyframes hh-strain{from{transform:scaleX(1)}to{transform:scaleX(1.09)}}
@keyframes hh-chase{50%{opacity:0}}
@media(prefers-reduced-motion:reduce){${R}.hh *{animation:none!important}}
`;

// ---------------------------------------------------------------- added for the shared table
// The board that counts struts against the seam. pips: the seat of every point counted so far, in order. tone: null, 'good' or 'bad'
export function strainBoard(o = {}) {
  const seam = o.seam || 5, pips = o.pips || [], over = Math.max(0, pips.length - seam), slots = seam + over, w = 760, hh = 206, x0 = 184, x1 = 576, gap = Math.min(50, (x1 - x0) / slots), sx = (x0 + x1) / 2 - gap * (slots - 1) / 2;
  const bg = o.tone === 'good' ? C.leaf : o.tone === 'bad' ? C.tomato : C.paper, fg = o.tone ? '#FFF6E0' : C.ink, ac = o.tone ? '#FFF6E0' : C.oxblood;
  const row = Array.from({ length: slots }, (_, i) => { const x = sx + i * gap, k = Math.min(2.35, gap / 18), s = pips[i];
    return h('g', { class: 'hh-pip' + (s == null ? '' : ' is-on'), 'data-i': i }, s == null ? [ln(`M${x - 5} 92L${x + 5} 132`, C.ink, 9), ln(`M${x - 5} 92L${x + 5} 132`, '#C9B78E', 5.4)] : [badge(seatOf(s), x + 2, 115, k, C.ink, C.ink), badge(seatOf(s), x, 112, k, SEATS[seatOf(s)].color)]); });
  return svg(w + 24, hh + 60, { origin: [-12, -44], cls: 'hh-strainboard', label: `${pips.length} struts on a seam of ${seam}`, ...o }, rope(150, -120, 150, 6, 7), rope(w - 150, -120, w - 150, 6, 7),
    cut(boardS(0, 0, w, hh), bg, { edge: 6, lift: 9, dx: 4, dy: 5, inner: flecks(0, 0, w, hh, 150, 'strain') }), f(boardS(11, 11, w - 22, hh - 22, 12).d, 'none', { stroke: ac, 'stroke-width': 2 }),
    T(w / 2, 56, o.title || `Can a seam of ${seam} take it?`, { size: 36, fill: ac, fit: 640 }), ln(`M${x0 - 14} 112H${x1 + 14}`, o.tone ? '#fff6e0' : C.woodDeep, 3, { opacity: 0.5 }), row,
    over ? ln(`M${sx + gap * (seam - 0.5)} 76L${sx + gap * (seam - 0.5) - 9} 94L${sx + gap * (seam - 0.5) + 8} 108L${sx + gap * (seam - 0.5) - 8} 124L${sx + gap * (seam - 0.5)} 148`, '#FFF6E0', 6) : null,
    T(94, 142, pips.length, { size: 92, fill: fg }), T(94, 172, 'struts', { size: 24, fill: ac }), T(w - 94, 142, seam, { size: 92, fill: ac }), T(w - 94, 172, 'seam', { size: 24, fill: ac }), T(w / 2, 180, o.note || '', { size: 26, fill: fg, weight: 600, fit: 400 }));
}
// A ladder of marquee bulbs for the Curtain Call. shown: fame lit so far; max: the highest fame of the night, so that ladders compare fairly
export function fameLadder(o = {}) {
  const k = beastKey(o.kind), fame = Math.max(0, o.shown ?? o.fame ?? 0), max = Math.max(6, o.max || fame), n = Math.ceil(max / 2), gap = Math.min(27, 262 / n), y0 = 352, lit = Math.ceil(fame / 2), top = y0 - lit * gap - 14;
  return svg(200, 470, { origin: [0, -60], cls: 'hh-ladder', label: `${BEASTS[k].name}, fame ${fame}`, ...o }, string(90, -300, 90, y0 - n * gap - 4, 2.4), string(110, -300, 110, y0 - n * gap - 4, 2.4), cut(rect(84, y0 - n * gap - 8, 32, n * gap + 24), C.oxblood, { edge: 4, lift: 6, dx: 4, dy: 0 }), Array.from({ length: n }, (_, i) => bulbG(100, y0 - i * gap, Math.min(9, gap * 0.42), i < lit)),
    g(`translate(100 ${n1(top - 34)})`, cut(S([[-46, -30, 1], [46, -30, 1], [46, 24, 1], [12, 24, 1], [0, 38, 1], [-12, 24, 1], [-46, 24, 1]], { sharp: true, step: 60 }), fame ? C.gold : C.paperShade, { edge: 4, lift: 6, dx: 3, dy: 4 }), T(0, 14, fame, { size: 46, fit: 80 })));
}
// A jagged paper flash behind a rip. tone: any colour
export function flash(o = {}) { return svg(760, 460, { origin: [-380, -230], cls: 'hh-flash', ...o }, cut(S(Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 6.2832, q = i % 2 ? 0.7 : i % 4 ? 0.88 : 1; return [370 * q * Math.cos(a), 222 * q * Math.sin(a), 1]; }), { sharp: true, step: 90 }), o.tone || C.gold, { edge: 6, lift: 8, dx: 8, dy: 8 })); }
// Cut-paper snippets that fall at the end
export function snippet(o = {}) { const c = [C.gold, C.oxbloodLight, C.paper, C.tealLight, C.tomato][(o.i || 0) % 5]; return svg(24, 24, { origin: [-12, -12] }, f((o.i || 0) % 3 ? 'M-9-5L8-7L10 5L-7 7z' : starD(11), c, { stroke: C.ink, 'stroke-width': 1.3, 'stroke-linejoin': 'round' })); }
