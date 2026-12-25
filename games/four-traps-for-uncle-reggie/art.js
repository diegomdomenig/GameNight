// Four Traps for Uncle Reggie: every drawing in the game, made in code with a small pen-and-ink engine.
// Public functions return an <svg> with a viewBox. See ART.md for the list and the options.
import { h } from '/public/client.js';

export const PAL = {
  night: '#14121F', plum: '#2A2140', aubergine: '#43305C', gold: '#F6C45A', parchment: '#F3E6C8', ink: '#2B2230',
  red: '#D6363E', mint: '#BFF3DF', moon: '#8FA8E0', page: '#E6D3A6', card: '#FFF8E6', brass: '#C9973F', brassDark: '#7A5420',
  wood: '#5A3626', woodDark: '#33201C', skin: '#EBC7A2', bone: '#FBF1D9', smoke: '#8C8199', wax: '#8E2F4C',
};
const INK = '#1C1524';

// ---------- the pen ----------
let uid = 0;
const nid = (p) => 'ftur-' + p + '-' + (++uid);
const n1 = (v) => Math.round(v * 10) / 10;
const hash = (s) => { let a = 2166136261; for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 16777619); return a >>> 0; };
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
let TINT = null, FINE = 1; // TINT recolours a whole drawing (ghosts, moonlight); FINE 0 leaves out hatching for small sizes
const C = (c) => (TINT && c && c[0] === '#' ? TINT(c) : c);
const withTint = (t, fn) => { const old = TINT; TINT = t; try { return fn(); } finally { TINT = old; } };
const withFine = (f, fn) => { const old = FINE; FINE = f; try { return fn(); } finally { FINE = old; } };
const rgb = (c) => { let s = c.slice(1); if (s.length === 3) s = [...s].map((x) => x + x).join(''); const v = parseInt(s, 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
const hex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = (c) => { const [r, g, b] = rgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const GHOST = (c) => { const l = lum(c); return l < 0.16 ? mix('#1F6E66', '#2F8578', l * 6) : mix('#5FBFA9', '#EFFFF8', Math.min(1, l * 1.05)); };
const MOONLIT = (c) => { const [r, g, b] = rgb(c); return hex([r * 0.36 + 10, g * 0.44 + 14, b * 0.62 + 34]); };

// d strings may use M L H V C S Q Z, capital or small. Returns sampled outlines.
function sample(d, fine = 1) {
  const t = d.match(/[a-zA-Z]|-?\d*\.?\d+/g) || [], subs = [];
  let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, cur = null;
  const num = () => Number(t[i++]);
  const line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(a - x, b - y) / (8 * fine))); for (let k = 1; k <= n; k++) cur.p.push([x + (a - x) * k / n, y + (b - y) * k / n]); x = a; y = b; px = x; py = y; };
  const cubic = (a, b, e, f, u, v) => {
    const L = Math.hypot(a - x, b - y) + Math.hypot(e - a, f - b) + Math.hypot(u - e, v - f), n = Math.max(4, Math.min(60, Math.ceil(L / (5 * fine))));
    for (let k = 1; k <= n; k++) { const s = k / n, r = 1 - s; cur.p.push([r * r * r * x + 3 * r * r * s * a + 3 * r * s * s * e + s * s * s * u, r * r * r * y + 3 * r * r * s * b + 3 * r * s * s * f + s * s * s * v]); }
    x = u; y = v; px = e; py = f;
  };
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) c = t[i++];
    const up = c.toUpperCase(), r = c !== up, ox = r ? x : 0, oy = r ? y : 0;
    if (up === 'Z') { cur.z = true; x = sx; y = sy; }
    else if (up === 'M') { x = ox + num(); y = oy + num(); sx = x; sy = y; px = x; py = y; cur = { p: [[x, y]], z: false }; subs.push(cur); c = r ? 'l' : 'L'; }
    else if (up === 'L') line(ox + num(), oy + num());
    else if (up === 'H') line(ox + num(), y);
    else if (up === 'V') line(x, oy + num());
    else if (up === 'C') cubic(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num());
    else if (up === 'S') cubic(2 * x - px, 2 * y - py, ox + num(), oy + num(), ox + num(), oy + num());
    else if (up === 'Q') { const a = ox + num(), b = oy + num(), u = ox + num(), v = oy + num(); cubic(x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, u + (a - u) * 2 / 3, v + (b - v) * 2 / 3, u, v); }
    else throw new Error('path ' + c);
  }
  for (const s of subs) {
    const a = s.p[0], b = s.p[s.p.length - 1];
    if (s.z) { const q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (q < 0.6) s.p.pop(); else { const n = Math.ceil(q / (8 * fine)); for (let k = 1; k < n; k++) s.p.push([b[0] + (a[0] - b[0]) * k / n, b[1] + (a[1] - b[1]) * k / n]); } }
  }
  return subs;
}
// A human hand: the outline drifts a little, and closes where it began
function wobble(subs, amp, seed) {
  const r = rnd(seed);
  return subs.map((s) => {
    let L = 0; const at = s.p.map((q, i) => { if (i) L += Math.hypot(q[0] - s.p[i - 1][0], q[1] - s.p[i - 1][1]); return L; });
    if (s.z) L += Math.hypot(s.p[0][0] - s.p[s.p.length - 1][0], s.p[0][1] - s.p[s.p.length - 1][1]);
    L = L || 1; const a = amp == null ? Math.min(1.1, L / 110) : amp, w1 = Math.max(1, Math.round(L / 60)) * 2 * Math.PI / L, w2 = Math.max(2, Math.round(L / 21)) * 2 * Math.PI / L;
    const f = [r(), r(), r(), r()].map((v) => v * 6.283);
    return { z: s.z, p: s.p.map((q, i) => [q[0] + a * (Math.sin(at[i] * w1 + f[0]) * 0.7 + Math.sin(at[i] * w2 + f[1]) * 0.35), q[1] + a * (Math.sin(at[i] * w1 + f[2]) * 0.7 + Math.sin(at[i] * w2 + f[3]) * 0.35)]) };
  });
}
const plainD = (subs) => subs.map((s) => 'M' + s.p.map((q) => n1(q[0]) + ' ' + n1(q[1])).join('L') + (s.z ? 'Z' : '')).join('');
// One pen stroke as a filled shape: swells and thins, heavier on the side away from the light
function strokeD(s, w, { taper = 1, nib = null, thin = 0.3, heavy = 0.5, r = Math.random } = {}) {
  const p = s.p, n = p.length; if (n < 2) return '';
  let area = 0; if (s.z) for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area > 0 ? -1 : 1, f = r() * 6.283, f2 = r() * 6.283, A = [], B = [];
  for (let i = 0; i < n; i++) {
    const a = p[s.z ? (i + n - 1) % n : Math.max(0, i - 1)], b = p[s.z ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const nx = -ty, ny = tx, u = i / (n - 1 || 1); let k;
    if (nib != null) k = thin + (1 - thin) * Math.abs(Math.sin(Math.atan2(ty, tx) - nib));
    else {
      k = 0.82 + 0.16 * Math.sin(u * 9 + f) + 0.1 * Math.sin(u * 23 + f2);
      if (s.z) k += heavy * Math.max(0, (nx * 0.6 + ny * 0.8) * sg); else k *= 1 - taper * 0.75 * Math.pow(Math.abs(2 * u - 1), 3);
    }
    const hw = w * k / 2; A.push([p[i][0] + nx * hw, p[i][1] + ny * hw]); B.push([p[i][0] - nx * hw, p[i][1] - ny * hw]);
  }
  const j = (q) => q.map((v) => n1(v[0]) + ' ' + n1(v[1])).join('L');
  return s.z ? 'M' + j(A) + 'ZM' + j(B.reverse()) + 'Z' : 'M' + j(A) + 'L' + j(B.reverse()) + 'Z';
}
function spans(subs, y) {
  const xs = [];
  for (const s of subs) for (let i = 0, n = s.p.length; i < n; i++) { const a = s.p[i], b = s.p[(i + 1) % n]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
  xs.sort((a, b) => a - b); const o = []; for (let i = 0; i + 1 < xs.length; i += 2) o.push([xs[i], xs[i + 1]]); return o;
}
const minus = (a, b) => { let o = a; for (const [p, q] of b) o = o.flatMap(([x, y]) => (q <= x || p >= y ? [[x, y]] : [[x, p], [q, y]].filter((v) => v[1] - v[0] > 0.5))); return o; };
// Pen hatching that really follows the shape. dx,dy: leave out the part lit from the upper left.
function hatchD(subs, { a = 50, g = 5, w = 1, dx = 0, dy = 0, loose = 1, seed = 7 }) {
  const r = rnd(seed), t = -a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), rot = ([x, y]) => [x * c - y * s, x * s + y * c], back = (x, y) => n1(x * c + y * s) + ' ' + n1(-x * s + y * c);
  const A = subs.map((q) => ({ p: q.p.map(rot) })), lit = dx || dy ? subs.map((q) => ({ p: q.p.map(([x, y]) => rot([x - dx, y - dy])) })) : null;
  let lo = 1e9, hi = -1e9; for (const q of A) for (const v of q.p) { lo = Math.min(lo, v[1]); hi = Math.max(hi, v[1]); }
  let d = '';
  for (let y = lo + g / 2; y < hi; y += g * (0.85 + r() * 0.3)) {
    let v = spans(A, y); if (lit) v = minus(v, spans(lit, y));
    for (let [x1, x2] of v) {
      const L = x2 - x1; if (L < 2) continue; x1 += r() * Math.min(4, L * 0.15) * loose; x2 -= r() * Math.min(6, L * 0.2) * loose;
      const m = (x1 + x2) / 2, e = (r() - 0.5) * Math.min(2.4, L * 0.05) * loose, q = w * (0.7 + r() * 0.5) / 2;
      d += 'M' + back(x1, y) + 'Q' + back(m, y + e - q * 2) + ' ' + back(x2, y + e) + 'Q' + back(m, y + e + q * 2) + ' ' + back(x1, y) + 'Z';
    }
  }
  return d;
}
const el = (tag, a, ...k) => h(tag, a, ...k);
const G = (a, ...k) => (a instanceof Node || Array.isArray(a) || typeof a !== 'object' || !a ? h('g', {}, a, ...k) : h('g', a, ...k));
const at = (x, y, s, ...k) => h('g', { transform: `translate(${n1(x)} ${n1(y)})` + (s === 1 ? '' : ` scale(${typeof s === 'number' ? s : s.join(' ')})`) }, ...k);
const rotG = (a, x, y, ...k) => h('g', { transform: `rotate(${n1(a)} ${n1(x)} ${n1(y)})` }, ...k);
const fillP = (d, f, o = 1) => h('path', { d, fill: C(f), opacity: o === 1 ? null : o });

// S: a drawn shape. The light always comes from the upper left, so shadows and heavy ink fall to the lower right.
// f fill, w ink width, c ink colour, sh [dx,dy,colour,opacity] shadow wash, hi [dx,dy,colour,opacity] highlight wash,
// ht {a,g,w,dx,dy,o,c} hatching (or a list of them), in: drawings kept inside the shape, amp wobble
function S(d, o = {}) {
  const seed = o.seed || hash(d), subs = wobble(sample(d, FINE ? 1 : 1.8), o.amp, seed), D = plainD(subs), out = [], r = rnd(seed + 5);
  if (o.f) out.push(h('path', { d: D, fill: C(o.f), 'fill-rule': 'evenodd', opacity: o.fo }));
  const clipped = [];
  const crescent = (q0, dir) => { const s = [Math.abs(q0[0]), Math.abs(q0[1]), q0[2], q0[3]]; const m = plainD(subs.map((q) => ({ z: true, p: q.p.map(([x, y]) => [x - s[0] * dir, y - s[1] * dir]) }))); clipped.push(h('path', { d: 'M-3000-3000H6000V6000H-3000Z' + m, 'fill-rule': 'evenodd', fill: C(s[2] || '#2A1B40'), opacity: s[3] || 0.35 })); };
  if (o.sh) crescent(o.sh, 1); if (o.in) clipped.push(o.in); if (o.hi) crescent(o.hi, -1);
  if (clipped.length) { const k = nid('c'); out.push(h('clipPath', { id: k }, h('path', { d: D, 'clip-rule': 'evenodd' })), h('g', { 'clip-path': `url(#${k})` }, ...clipped)); }
  if (o.ht && FINE) for (const t of [].concat(o.ht)) out.push(h('path', { d: hatchD(subs, { seed, ...t, dx: Math.abs(t.dx || 0), dy: Math.abs(t.dy || 0) }), fill: C(t.c || INK), opacity: t.o || 0.75 }));
  if (o.w !== 0) out.push(h('path', { d: subs.map((q) => strokeD(q, o.w || 2.4, { r, taper: o.taper == null ? 1 : o.taper, heavy: o.heavy == null ? 0.5 : o.heavy })).join(''), fill: C(o.c || INK), 'fill-rule': 'evenodd' }));
  return h('g', { class: o.cls || null, opacity: o.o }, ...out);
}
const L = (d, w = 2, c = INK, o = {}) => { const seed = hash(d + w), r = rnd(seed); return h('path', { d: wobble(sample(d), o.amp, seed).map((q) => strokeD(q, w, { r, taper: o.taper == null ? 1 : o.taper, heavy: 0.2 })).join(''), fill: C(c), 'fill-rule': 'evenodd', opacity: o.o, class: o.cls || null }); };
const EL = (cx, cy, rx, ry = rx) => { const k = 0.5523; return `M${cx - rx} ${cy}C${cx - rx} ${cy - ry * k} ${cx - rx * k} ${cy - ry} ${cx} ${cy - ry}C${cx + rx * k} ${cy - ry} ${cx + rx} ${cy - ry * k} ${cx + rx} ${cy}C${cx + rx} ${cy + ry * k} ${cx + rx * k} ${cy + ry} ${cx} ${cy + ry}C${cx - rx * k} ${cy + ry} ${cx - rx} ${cy + ry * k} ${cx - rx} ${cy}Z`; };
const RC = (x, y, w, hh) => `M${x} ${y}h${w}v${hh}h${-w}Z`;
const RR = (x, y, w, hh, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + hh - r}Q${x + w} ${y + hh} ${x + w - r} ${y + hh}H${x + r}Q${x} ${y + hh} ${x} ${y + hh - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const dot = (x, y, r, c = INK) => h('circle', { cx: n1(x), cy: n1(y), r, fill: C(c) });
// Finishes a drawing. w or h sets the size, x and y place it inside another svg, as:'g' gives the bare group
function out(vw, vh, kids, o = {}, cls = '') {
  if (o.as === 'g') return h('g', { class: cls || null }, kids);
  const w = o.w || (o.h ? n1(o.h * vw / vh) : vw), hh = o.h || n1(w * vh / vw);
  return h('svg', { viewBox: `0 0 ${vw} ${vh}`, width: w, height: hh, x: o.x, y: o.y, class: ('ft-art ' + cls + ' ' + (o.cls || '')).trim(), style: (o.clip ? 'overflow:hidden' : 'overflow:visible') + ';display:block', 'aria-hidden': 'true', preserveAspectRatio: o.fit || null }, kids);
}
const glow = (x, y, r, c = '#FFC862', o = 0.6, ry = r, cls = null) => { const k = nid('g'); return [h('radialGradient', { id: k }, h('stop', { offset: 0, 'stop-color': c, 'stop-opacity': o }), h('stop', { offset: 0.45, 'stop-color': c, 'stop-opacity': o * 0.42 }), h('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 })), h('ellipse', { cx: x, cy: y, rx: r, ry, fill: `url(#${k})`, class: cls })]; };

// ---------- lettering: an alphabet written with a broad nib, so it looks the same on every phone ----------
// t thin stroke, s serif, otherwise the full nib. Capitals are 100 high.
const ABC = {
  A: [86, 'M43 1L75 98', 't M43 1L12 98', 't M22 64H64', 's M-1 99H25', 's M60 99H90', 's M34 1H46'], B: [76, 'M18 2V98', 'M18 2H36C68 2 68 46 38 48H18', 'M38 48C80 48 80 98 40 98H18', 's M4 1H20', 's M4 99H20'],
  C: [80, 'M72 24C62-6 8-10 8 50C8 110 64 106 75 76', 's M74 4V30'], D: [86, 'M18 2V98', 'M18 2H36C94 2 94 98 36 98H18', 's M4 1H20', 's M4 99H20'],
  E: [70, 'M18 2V98', 't M4 2H60', 't M18 48H48', 't M4 98H64', 's M61 1V21', 's M48 38V58', 's M65 78V99'], F: [66, 'M18 2V98', 't M4 2H60', 't M18 50H46', 's M61 1V23', 's M47 40V60', 's M3 99H34'],
  G: [88, 'M74 24C64-6 8-10 8 50C8 110 66 106 74 80', 'M74 56V96', 's M76 4V30', 's M56 56H88'], H: [92, 'M18 2V98', 'M74 2V98', 't M18 49H74', 's M3 1H33', 's M3 99H33', 's M59 1H89', 's M59 99H89'],
  I: [36, 'M18 2V98', 's M3 1H33', 's M3 99H33'], J: [52, 'M34 2V72C34 108 4 106 6 80', 's M18 1H50', 's M5 76H16'], K: [84, 'M18 2V98', 't M70 2L20 58', 'M36 42L74 98', 's M3 1H33', 's M3 99H33', 's M58 1H82', 's M60 99H88'],
  L: [66, 'M18 2V98', 't M4 98H62', 's M63 76V99', 's M3 1H33'], M: [110, 't M20 2V98', 'M20 2L55 84', 't M90 2L55 84', 'M90 2V98', 's M4 1H24', 's M6 99H34', 's M86 1H106', 's M75 99H106'],
  N: [92, 't M18 2V98', 'M18 2L74 98', 't M74 2V98', 's M2 1H22', 's M4 99H32', 's M60 1H88'], O: [90, 'M45 0C-8 0-8 100 45 100C98 100 98 0 45 0Z'], P: [72, 'M18 2V98', 'M18 2H36C76 2 76 56 36 56H18', 's M4 1H20', 's M3 99H34'],
  Q: [92, 'M45 0C-8 0-8 100 45 100C98 100 98 0 45 0Z', 'M46 78C58 88 68 116 94 104'], R: [84, 'M18 2V98', 'M18 2H38C74 2 74 52 38 52H18', 'M42 52L74 98', 's M4 1H20', 's M3 99H33', 's M66 99H90'],
  S: [68, 'M58 24C54-8 8-8 9 26C10 56 60 44 60 74C60 110 10 108 7 74', 's M60 3V28', 's M6 72V98'], T: [80, 'M40 2V98', 't M4 2H76', 's M4 1V25', 's M76 1V25', 's M25 99H55'],
  U: [88, 'M18 2V64C18 110 72 110 72 64', 't M72 2V66', 's M3 1H33', 's M59 1H86'], V: [84, 'M12 2L43 98', 't M74 2L43 98', 's M0 1H27', 's M61 1H86'],
  W: [122, 'M12 2L40 98', 't M62 18L40 98', 'M58 2L86 98', 't M112 2L86 98', 's M0 1H26', 's M46 1H72', 's M100 1H122'], X: [82, 'M12 2L70 98', 't M70 2L12 98', 's M0 1H26', 's M58 1H82', 's M0 99H24', 's M56 99H82'],
  Y: [82, 'M12 2L42 52V98', 't M72 2L42 52', 's M0 1H26', 's M60 1H84', 's M27 99H57'], Z: [74, 'M66 2L8 98', 't M8 2H66', 't M8 98H68', 's M8 1V22', 's M68 78V99'],
  0: [74, 'M37 0C-6 0-6 100 37 100C80 100 80 0 37 0Z'], 1: [44, 'M24 2V98', 't M24 2L6 18', 's M8 99H40'], 2: [70, 'M8 26C8-8 62-8 60 28C58 56 20 70 8 97', 't M8 97H62', 's M64 78V99'], 3: [68, 'M10 18C20-6 58-4 56 24C55 46 36 48 26 48', 'M26 48C44 48 62 54 60 76C56 108 10 106 6 80'],
  4: [74, 'M50 2V98', 't M50 2L4 68', 't M4 68H70', 's M36 99H64'], 5: [68, 't M16 2H56', 't M16 2L12 46', 'M12 46C30 34 62 42 60 70C58 108 10 106 6 82'], 6: [72, 'M56 6C20 14 4 50 10 74C18 110 66 104 64 68C62 38 16 40 10 72'], 7: [68, 't M8 2H62', 'M62 2C40 36 28 66 26 98', 's M8 1V22'],
  8: [70, 'M35 48C2 40 6 0 35 0C64 0 68 40 35 48C-6 58-2 100 35 100C72 100 76 58 35 48Z'], 9: [72, 'M16 94C52 86 68 50 62 26C54-10 6-4 8 32C10 62 56 60 62 28'],
  ' ': [34], '.': [28, 'M10 91H17V98H10Z'], ',': [28, 'M10 91H17V98H10Z', 't M17 94C18 104 14 110 8 114'], '!': [32, 'M16 0L16 66', 'M12 91H19V98H12Z'], '?': [62, 'M8 24C8-8 56-6 54 24C52 46 30 44 30 68', 'M27 91H34V98H27Z'], "'": [22, 'M12 0L8 24'], '-': [44, 'M6 56L38 54'],
  '£': [70, 'M58 22C52-6 22-6 22 24C22 50 34 70 12 97', 't M8 97H62', 't M8 52H46', 's M63 80V99'],
  '+': [66, 'M33 24V84', 'M6 54H60'], '×': [60, 'M10 30L50 80', 't M50 30L10 80'], '&': [92, 'M84 96C60 90 24 50 26 22C28-6 62-4 58 20C54 44 8 46 8 74C8 108 62 108 76 56', 's M66 56H88'], ':': [28, 'M10 40H17V47H10Z', 'M10 91H17V98H10Z'], '…': [84, 'M10 91H17V98H10Z', 'M38 91H45V98H38Z', 'M66 91H73V98H66Z'],
};
function letterD(text, { weight = 17, spacing = 6, jitter = 1, seed = 0 } = {}) {
  let x = 0, d = ''; const r = rnd(hash(text) + seed), T = text.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/[–—]/g, '-');
  for (const ch of T) {
    const g = ABC[ch] || ABC['?'], a = (r() - 0.5) * 0.05 * jitter, dy = (r() - 0.5) * 5 * jitter, k = 1 + (r() - 0.5) * 0.05 * jitter, ox = x;
    for (const q of g.slice(1)) {
      const kind = q[1] === ' ' && 'ts'.includes(q[0]) ? q[0] : '', src = kind ? q.slice(2) : q;
      const w = kind === 's' ? Math.max(4.5, weight * 0.36) : kind === 't' ? Math.max(5, weight * 0.5) : weight;
      for (const s of wobble(sample(src, 1.3), 0.7 * jitter, (r() * 1e9) | 0)) {
        const c = Math.cos(a), n = Math.sin(a), m = g[0] / 2;
        s.p = s.p.map(([u, v]) => [ox + m + ((u - m) * c - (v - 50) * n) * k, 50 + dy + ((u - m) * n + (v - 50) * c) * k]);
        d += strokeD(s, w, kind ? { nib: null, taper: kind === 's' ? 0.35 : 0, heavy: 0, r } : { nib: -0.12, thin: 0.32, r });
      }
    }
    x += g[0] + spacing;
  }
  return { d, w: Math.max(1, x - spacing) };
}
// Hand lettering. size is the height of a capital. shade: colour of a drop behind it. align: start, middle, end when used as:'g'
export function lettering(text, o = {}) {
  const size = o.size || 40, k = size / 100, { d, w } = letterD(String(text), o), pad = 14, wide = w * k;
  const fit = o.maxW && wide > o.maxW ? o.maxW / wide : 1;
  const body = [];
  if (o.shade) body.push(h('path', { d, fill: o.shade, transform: `translate(${o.depth || 5} ${o.depth || 5})` }));
  if (o.edge) body.push(h('path', { d, fill: o.edge, stroke: o.edge, 'stroke-width': o.edgeW || 14, 'stroke-linejoin': 'round' }));
  body.push(h('path', { d, fill: C(o.color || PAL.ink) }));
  if (o.as === 'g') { const s = k * fit, dx = o.align === 'middle' ? -w * s / 2 : o.align === 'end' ? -w * s : 0; return h('g', { transform: `translate(${n1((o.x || 0) + dx)} ${n1(o.y || 0)}) scale(${s.toFixed(4)})` }, body); }
  const W = w + pad * 2, H = 128;
  return h('svg', { viewBox: `${-pad} -12 ${n1(W)} ${H}`, width: n1(W * k * fit), height: n1(H * k * fit), x: o.x, y: o.y, class: 'ft-lettering ' + (o.cls || ''), role: 'img', 'aria-label': String(text), style: 'overflow:visible;display:block' }, body);
}
let MIRROR = false; // words stay readable when a drawing is turned round
const T = (text, x, y, size, color, o = {}) => { const g = lettering(text, { as: 'g', align: 'middle', x, y, size, color, ...o }); return MIRROR ? h('g', { transform: `translate(${n1(2 * x)} 0) scale(-1 1)` }, g) : g; };
const mirrored = (yes, fn) => { const old = MIRROR; MIRROR = !!yes; try { return fn(); } finally { MIRROR = old; } };

// ---------- people ----------
const SH = (x = 5, y = 4, c = '#2A1B40', o = 0.35) => [x, y, c, o];
// Eyes: pupils carry class a-pupil and data-r (how far they may travel); move them with lookAt()
function eye(x, y, r, { lid = 0.35, look = [0, 0], white = '#FFFBEA', iris = INK, tilt = 0, pr = 0.42, c = PAL.skin } = {}) {
  const k = nid('e'), t = r * 0.45;
  return h('g', { transform: tilt ? `rotate(${tilt} ${x} ${y})` : null },
    h('circle', { cx: x, cy: y, r, fill: C(white) }), h('clipPath', { id: k }, h('circle', { cx: x, cy: y, r })),
    h('g', { 'clip-path': `url(#${k})` }, h('g', { class: 'a-pupil', 'data-r': t, transform: `translate(${n1(look[0] * t)} ${n1(look[1] * t)})` }, dot(x, y, n1(r * pr), iris), dot(x - r * 0.15, y - r * 0.16, n1(r * 0.13), '#FFFFFF')),
      h('rect', { class: 'a-lid', x: x - r - 1, y: y - r - 2, width: r * 2 + 2, height: n1(r * 2 * lid + 2), fill: C(c) }), lid ? h('path', { d: `M${x - r} ${n1(y - r + r * 2 * lid)}H${x + r}`, stroke: C(INK), 'stroke-width': n1(Math.max(1.4, r * 0.24)) }) : null),
    h('circle', { cx: x, cy: y, r, fill: 'none', stroke: C(INK), 'stroke-width': n1(Math.max(1.3, r * 0.17)) }));
}
// Turns every painted eye inside a drawing. dx, dy from -1 to 1
export function lookAt(node, dx, dy) { for (const p of node.querySelectorAll('.a-pupil')) { const r = Number(p.getAttribute('data-r')); p.setAttribute('transform', `translate(${n1(dx * r)} ${n1(dy * r)})`); } }
const shoe = (x, y, c = '#2B2230') => S(`M${x - 8} ${y}C${x - 9} ${y - 12} ${x + 3} ${y - 13} ${x + 6} ${y - 8}C${x + 12} ${y - 6} ${x + 20} ${y - 6} ${x + 21} ${y}Z`, { f: c, w: 2 });
// Two drawn steps. Both are in the drawing (a-step0, a-step1); only one shows
function legs(x1, x2, top, o, { c = '#3B3148', shoes = '#2B2230', w = 11, stripe = false } = {}) {
  const leg = (x, b, y) => [S(`M${x - w / 2} ${top}H${x + w / 2}L${b + w / 2 - 1} ${y - 7}H${b - w / 2 + 1}Z`, { f: c, w: 2, sh: SH(-3, 0) }), stripe ? L(`M${x} ${top}L${b} ${y - 8}`, 1.4, '#8C8199') : null, shoe(b, y, shoes)];
  const f = o.frame || 0;
  return [h('g', { class: 'a-step0', style: f ? 'display:none' : null }, leg(x1, x1 - 9, 332), leg(x2, x2 + 10, 332)), h('g', { class: 'a-step1', style: f ? null : 'display:none' }, leg(x2, x2 - 3, 332), leg(x1, x1 + 5, 323))];
}
const ghostHem = (x1, x2, top) => { let d = `M${x1} ${top}C${x1 - 6} ${top + 20} ${x1 - 8} ${top + 26} ${x1 - 4} 326`; const n = 5, st = (x2 - x1 + 8) / n; for (let i = 0; i < n; i++) { const a = x1 - 4 + st * i; d += `C${n1(a + st * 0.3)} ${i % 2 ? 336 : 338} ${n1(a + st * 0.4)} 304 ${n1(a + st * 0.5)} 304C${n1(a + st * 0.6)} 304 ${n1(a + st * 0.7)} 334 ${n1(a + st)} ${i % 2 ? 328 : 322}`; } return S(d + `C${x2 + 8} ${top + 26} ${x2 + 6} ${top + 20} ${x2} ${top}Z`, { f: '#8C8199', w: 2.4 }); };
const hand = (x, y, c = PAL.skin, flip = 1) => S(`M${x - 7 * flip} ${y - 6}C${x + 2 * flip} ${y - 11} ${x + 10 * flip} ${y - 6} ${x + 10 * flip} ${y}C${x + 9 * flip} ${y + 8} ${x - 4 * flip} ${y + 9} ${x - 8 * flip} ${y + 5}Z`, { f: c, w: 1.8 });
const blush = (x, y, r = 9) => glow(x, y, r, '#D9604F', 0.6);
const arm = (d, f, w = 20) => { const p = sample(d)[0], r = rnd(hash(d)); return S(plainD([{ p: sample(strokeD(p, w, { taper: 0, r, heavy: 0 }))[0].p, z: true }]), { f, w: 2.2, amp: 0.3, sh: SH(3, 4) }); };
// Straight ghost arm: pointing at somebody
const pointArm = (x, y, dir, c) => [arm(`M${x} ${y}C${x + 20 * dir} ${y - 4} ${x + 36 * dir} ${y - 8} ${x + 58 * dir} ${y - 12}`, c, 19), S(`M${x + 56 * dir} ${y - 22}C${x + 68 * dir} ${y - 24} ${x + 72 * dir} ${y - 20} ${x + 72 * dir} ${y - 17}L${x + 96 * dir} ${y - 19}C${x + 100 * dir} ${y - 17} ${x + 100 * dir} ${y - 13} ${x + 96 * dir} ${y - 12}L${x + 74 * dir} ${y - 9}C${x + 72 * dir} ${y - 3} ${x + 60 * dir} ${y - 1} ${x + 55 * dir} ${y - 5}Z`, { f: PAL.skin, w: 2 })];

const face = {
  smile: (x, y, w, up = 1) => [L(`M${x - w} ${y - 2}C${x - w * 0.4} ${y + 6} ${x + w * 0.5} ${y + 6} ${x + w} ${y - 6 * up}`, 2.6), L(`M${x + w - 4} ${y - 9 * up}C${x + w + 2} ${y - 8 * up} ${x + w + 4} ${y - 4 * up} ${x + w + 3} ${y}`, 1.6)],
  frown: (x, y, w) => [L(`M${x - w} ${y + 3}C${x - w * 0.4} ${y - 4} ${x + w * 0.5} ${y - 4} ${x + w} ${y + 4}`, 2.6)],
  bags: (x, y, r) => L(`M${x - r} ${y}C${x - r * 0.4} ${y + r * 0.5} ${x + r * 0.5} ${y + r * 0.5} ${x + r} ${y - 1}`, 1.3, INK, { o: 0.7 }),
};
const skin = (d, o = {}) => S(d, { f: PAL.skin, sh: [-9, -5, '#B8755F', 0.45], hi: [6, 5, '#FFF0CF', 0.5], ht: { a: 60, g: 4, w: 0.9, dx: -7, dy: -5, o: 0.5 }, w: 2.8, ...o });

// Every relative is drawn on 240 x 340, feet on y 332, turned a little to the right. crop: [x, y, width] of the portrait
const REL = {
  prudence: { crop: [58, 8, 140], hat: null, draw(o) {
    const lace = []; for (let i = 0; i < 9; i++) lace.push(L(`M${84 + i * 9} 318C${88 + i * 9} 326 ${91 + i * 9} 326 ${93 + i * 9} 318`, 1.4, '#B9AECB'));
    for (let y = 190; y < 310; y += 13) lace.push(L(`M100 ${y}l6 5 6 -5 6 5 6 -5 6 5 6 -5 6 5`, 1.1, '#8C80A0'));
    return [o.ghost ? null : legs(112, 134, 300, o, { c: '#1C1524' }),
      S('M96 176C90 220 84 280 74 320C104 330 144 330 172 318C160 280 152 220 148 176Z', { f: '#2E2440', sh: SH(-10, 0, '#0E0A18', 0.6), in: lace, w: 3, ht: { a: 80, g: 6, dx: -14, dy: 0, c: '#0E0A18' } }),
      S('M108 128L104 180H142L138 128Z', { f: '#F0E6D2', w: 2.4, ht: { a: 0, g: 5, w: 1, o: 0.55 } }), S('M94 178C96 158 106 164 122 172C138 162 150 158 152 180C136 188 110 188 94 178Z', { f: '#3A2E50', w: 2.6 }), S(EL(122, 172, 7, 8), { f: '#BFF3DF', w: 2.4, hi: [3, 3, '#fff', 0.7] }),
      arm('M98 184C82 206 88 226 112 232', '#2E2440', 17), arm('M150 186C166 206 158 226 130 234', '#2E2440', 17), hand(116, 232), hand(128, 236, PAL.skin, -1),
      // The receipt, naturally
      rotG(-8, 126, 250, S('M116 236H138V282L134 278 130 282 126 278 122 282 116 278Z', { f: '#FFF8E6', w: 1.8 }), L('M120 244H134', 1.4), L('M120 250H132', 1.4), L('M120 256H134', 1.4), T('£2', 127, 261, 11, INK)),
      S('M84 60C66 28 92 4 122 6C154 8 172 34 156 62C146 76 96 78 84 60Z', { f: '#8C8199', sh: SH(-10, -7, '#2A1B40', 0.45), hi: [7, 6, '#D9D0E4', 0.55], w: 3, ht: { a: 20, g: 5, dx: -10, dy: -8 } }), L('M92 58C88 36 104 18 124 16', 1.6), L('M104 64C98 42 114 26 134 26', 1.6), L('M122 66C116 48 130 36 148 40', 1.6),
      S('M150 14L196 -2 198 3 152 20Z', { f: PAL.gold, w: 1.8 }),
      skin('M92 84C90 62 104 54 122 54C144 54 152 70 150 92C150 116 140 142 124 146C106 142 92 112 92 84Z'), S('M90 84C90 62 106 50 124 52C146 52 154 68 152 84C146 72 134 68 122 68C108 68 96 72 90 84Z', { f: '#8C8199', w: 2.4, ht: { a: 80, g: 4, w: 0.9 } }),
      eye(112, 92, 7, { lid: 0.45, look: o.look }), eye(136, 91, 7, { lid: 0.45, look: o.look }), S(EL(112, 95, 9, 6) + EL(136, 94, 9, 6), { w: 1.8, c: PAL.brassDark, fo: 0.3 }), L('M121 94L127 93', 2, PAL.brassDark), L('M102 78L118 83', 2.8), L('M130 83L146 76', 2.8),
      L('M124 92C128 106 134 112 130 116C126 119 121 117 119 114', 2.2), face.frown(124, 128, 10), L('M118 136C122 138 128 138 131 135', 1.3)];
  } },
  barnaby: { crop: [48, 40, 150], hat: 'M88 68C84 40 98 28 122 30C146 28 158 42 154 66C136 60 106 60 88 68Z', draw(o) {
    return [o.ghost ? null : legs(104, 138, 286, o, { c: '#4A3A34' }),
      S('M120 162C66 160 44 206 50 246C56 288 92 300 122 300C158 300 192 284 194 242C196 200 170 162 120 162Z', { f: '#7A2F4F', sh: SH(-14, -10, '#2A0E28', 0.5), hi: [8, 8, '#C86A86', 0.4], w: 3.2, ht: { a: 50, g: 6, dx: -20, dy: -14 } }),
      S('M100 166C96 200 104 262 120 298C140 262 146 200 142 166Z', { f: '#F3E6C8', w: 2.4, sh: SH(-7, 0) }), dot(121, 216, 3), dot(121, 236, 3), dot(121, 256, 3), S('M98 166C84 190 92 222 114 262C104 226 104 196 108 168ZM144 166C158 190 152 222 128 262C138 226 138 196 134 168Z', { f: '#5C1F3C', w: 2.2 }),
      S('M121 172L98 160V186ZM121 172L146 160V186Z', { f: '#2FB7A6', w: 2.2 }), S(EL(121, 172, 5), { f: '#2FB7A6', w: 2 }),
      arm('M58 210C40 232 52 256 78 258', '#7A2F4F', 24), hand(84, 258),
      skin('M78 104C76 76 96 60 122 60C150 60 168 78 166 108C166 144 146 164 122 164C96 164 78 142 78 104Z'), L('M96 156C110 164 136 164 150 154', 1.8),
      S('M76 112C66 104 66 124 78 126Z', { f: PAL.skin, w: 2.2 }), blush(94, 126, 13), blush(154, 124, 12),
      h('g', { class: 'a-hat' }, S(REL.barnaby.hat, { f: '#4B2B5E', w: 2.8, sh: SH(-8, 0, '#1a0a22', 0.5) }), L('M122 30C130 18 146 24 150 44', 2.4, PAL.gold), S('M146 42L156 40 158 62 154 56 151 63 148 56Z', { f: PAL.gold, w: 1.6 })),
      eye(108, 102, 9, { lid: 0.52, look: o.look }), eye(140, 101, 9, { lid: 0.52, look: o.look }), L('M94 86C102 78 112 80 118 86', 3.4), L('M132 84C140 76 150 78 156 86', 3.4), face.bags(108, 113, 8), face.bags(141, 112, 8),
      S('M118 104C114 118 110 128 122 131C136 133 142 126 138 118C134 110 130 106 130 102', { f: '#D98A72', w: 2.4, hi: [3, 3, '#fff', 0.4] }), S('M96 138C108 128 118 132 122 136C128 130 142 128 152 136C142 140 130 142 122 141C114 143 104 142 96 138Z', { f: '#4A3226', w: 1.8, ht: { a: 80, g: 3 } }), face.smile(126, 148, 12),
      arm('M184 208C206 200 208 176 200 156', '#7A2F4F', 24), hand(200, 150),
      rotG(12, 202, 130, L('M202 154V126', 3), S('M182 88C180 116 190 128 202 128C214 128 224 116 222 88Z', { f: '#F6EEDC', fo: 0.55, w: 2.2 }), S('M183 100C184 118 192 126 202 126C212 126 220 118 221 100C210 106 194 96 183 100Z', { f: '#A3243F', w: 1.6 }), L('M190 156H214', 3), L('M188 94L190 106', 2, '#fff'))];
  } },
  hortensia: { crop: [38, 14, 168], hat: 'M88 58C82 26 104 12 124 14C148 14 160 32 152 58C134 48 106 48 88 58Z', draw(o) {
    let fur = '', r = rnd(8); const N = 26; for (let i = 0; i < N; i++) { const a = i / N * 6.283, b = (i + 0.5) / N * 6.283, q = 74 + r() * 9, x1 = 120 + Math.cos(a) * 62, y1 = 158 + Math.sin(a) * 36, x2 = 120 + Math.cos(b) * q, y2 = 158 + Math.sin(b) * (q * 0.64); fur += (i ? 'L' : 'M') + n1(x1) + ' ' + n1(y1) + 'L' + n1(x2) + ' ' + n1(y2); }
    let fur2 = '', r2 = rnd(4); for (let i = 0; i < 46; i++) { const a = r2() * 6.283, q = 30 + r2() * 30, x = 120 + Math.cos(a) * q, y = 158 + Math.sin(a) * q * 0.6; fur2 += `M${n1(x)} ${n1(y)}L${n1(x + Math.cos(a) * 10)} ${n1(y + Math.sin(a) * 8)}`; }
    return [o.ghost ? null : legs(108, 134, 298, o, { c: '#2B2230' }),
      S('M86 180C74 230 66 280 62 312C96 324 150 324 178 310C174 280 166 230 156 180Z', { f: '#2F5D5A', sh: SH(-12, 0, '#10242A', 0.55), w: 3.2, ht: { a: 82, g: 7, dx: -18, dy: 0 } }), L('M104 200C98 240 96 280 92 314', 1.6), L('M130 204C132 240 134 280 138 314', 1.6),
      L('M200 330L190 214', 6, '#5A3626'), L('M200 330L190 214', 1.6), S(EL(189, 210, 9), { f: PAL.gold, w: 2.2, hi: [3, 3, '#fff', 0.7] }), arm('M152 196C168 204 176 212 184 218', '#2F5D5A', 20), hand(188, 220),
      S(fur + 'Z', { f: '#C98B4E', sh: SH(-10, -8, '#4A2210', 0.5), hi: [8, 7, '#F6D9A0', 0.5], w: 2.6 }), L(fur2, 1.8, '#4A2B1A', { taper: 1 }),
      // The fur still has an opinion
      S('M50 178L46 162 58 172C64 170 70 170 74 172L86 164 82 182C82 194 70 200 64 212C56 202 46 194 50 178Z', { f: '#D9803C', w: 2.4, sh: SH(4, 4, '#4A2210') }), S('M54 194C60 192 70 192 76 192C70 200 66 204 64 212C60 204 56 200 54 194Z', { f: '#FFF8E6', w: 1.4 }), dot(64, 211, 3), L('M55 184l6 2M71 185l6 -2', 2.6),
      skin('M88 86C86 60 102 48 122 48C146 48 156 64 154 88C154 118 142 144 122 144C102 144 90 118 88 86Z'), L('M104 136C114 142 130 142 140 135', 1.5), L('M100 126C104 132 108 134 112 134', 1.2),
      h('g', { class: 'a-hat' }, S(REL.hortensia.hat, { f: '#8E2F4C', w: 2.8, sh: SH(-8, -3, '#2A0E28', 0.5), ht: { a: 10, g: 5, dx: -8, dy: -4 } }), L('M90 50C106 38 138 36 152 50', 2), S('M120 40C108 18 116 -8 128 -16C136 0 136 22 128 40Z', { f: '#F3E6C8', w: 2, ht: { a: 70, g: 4, w: 0.8 } }), S(EL(124, 38, 8, 9), { f: '#2FB7A6', w: 2.4, hi: [3, 3, '#fff', 0.8] })),
      eye(108, 90, 8, { lid: 0.5, look: o.look }), eye(137, 89, 8, { lid: 0.34, look: o.look }), L('M94 76C102 68 112 70 118 76', 2.2), L('M128 74C136 64 148 66 152 74', 2.2),
      S('M120 90C122 104 134 110 128 116C122 119 114 116 114 112', { f: '#DDA487', w: 2.2 }), S('M112 126C118 121 122 124 125 125C129 122 134 124 137 127C130 134 118 134 112 126Z', { f: '#B8324F', w: 1.8 }), dot(145, 116, 2),
      arm('M88 196C72 186 76 164 92 150', '#2F5D5A', 20), L('M90 148L126 104', 3.4, PAL.brassDark), S(EL(137, 89, 14, 13), { w: 3, c: PAL.brass }), S(EL(108, 91, 14, 13), { w: 3, c: PAL.brass }), hand(92, 146)];
  } },
  crispin: { crop: [30, 6, 184], hat: 'M88 60C86 36 100 26 122 26C146 26 158 38 156 60Z', draw(o) {
    return [o.ghost ? null : legs(106, 136, 280, o, { c: '#F3E6C8', shoes: '#1C1524', w: 15 }),
      S('M84 172C74 210 78 262 86 292C108 300 138 300 158 292C166 260 168 210 158 172C136 160 106 160 84 172Z', { f: '#B8443A', sh: SH(-12, -4, '#4A1020', 0.5), hi: [7, 5, '#F0957A', 0.4], w: 3.2, ht: { a: 60, g: 6, dx: -15, dy: -6 } }), S('M84 262H160V276H84Z', { f: '#2B2230', w: 2.2 }), S(RC(112, 259, 20, 20), { f: PAL.gold, w: 2 }), L('M122 172V260', 2), [190, 208, 226, 244].map((y) => S(EL(116, y, 3.4), { f: PAL.gold, w: 1.4 })),
      S('M74 176C78 158 98 158 104 172L98 184C90 180 82 180 74 184ZM138 172C146 158 166 160 170 178L170 184C160 180 152 182 146 184Z', { f: PAL.gold, w: 2.2 }), L('M76 182V194M82 180V194M88 180V194M94 181V194M150 182V194M156 181V194M162 181V194M168 182V194', 2.2, PAL.brassDark),
      [0, 1, 2].map((i) => [S(`M${130 + i * 11} 198h8v10l-4 4 -4 -4Z`, { f: ['#2FB7A6', '#F3E6C8', '#7A5AC0'][i], w: 1.4 }), S(EL(134 + i * 11, 218, 5), { f: PAL.gold, w: 1.6 })]), S(EL(139, 236, 6), { f: '#C9C2D6', w: 1.6 }), T('4TH', 139, 233, 5, INK),
      arm('M80 188C56 208 62 236 84 246', '#B8443A', 22), hand(88, 248), arm('M162 188C188 202 192 226 180 244', '#B8443A', 22), hand(178, 250),
      L('M180 246L202 326', 5, '#5A3626'),
      skin('M84 100C82 72 98 56 122 56C148 56 162 72 160 102C160 138 146 162 122 162C98 162 84 138 84 100Z', { f: '#E5A98A' }), S('M82 108C72 100 72 122 84 124Z', { f: '#E5A98A', w: 2 }), blush(100, 124, 12), blush(148, 122, 11),
      h('g', { class: 'a-hat' }, S(REL.crispin.hat, { f: '#F3E6C8', w: 2.8, sh: SH(-8, -2), ht: { a: 88, g: 7, dx: -10, dy: 0 } }), S('M70 62C90 50 154 50 176 62C170 72 154 66 122 66C92 66 78 72 70 62Z', { f: '#E0CDA0', w: 2.6 }), S('M88 58C100 50 146 50 156 58L156 50C140 44 104 44 88 50Z', { f: '#B8443A', w: 1.8 }), S('M118 26L122 12 127 26Z', { f: PAL.gold, w: 1.8 })),
      eye(107, 98, 8, { lid: 0.3, look: o.look, c: '#E5A98A' }), eye(139, 97, 8, { lid: 0.3, look: o.look, c: '#E5A98A' }), S('M92 86C98 76 114 78 120 88C110 86 102 88 92 86ZM128 87C134 76 150 76 156 84C146 86 138 84 128 87Z', { f: '#FFF8E6', w: 1.8 }),
      S('M114 100C110 118 112 126 124 127C136 127 138 118 132 100', { f: '#D9806A', w: 2.4 }),
      S('M124 132C108 118 86 126 70 122C46 118 34 132 40 142C44 150 54 146 52 138C62 152 92 154 122 140C152 154 184 150 196 136C194 146 204 150 208 140C212 128 198 116 176 121C160 125 140 118 124 132Z', { f: '#FFF8E6', w: 2.8, sh: SH(-3, -6, '#8C8199', 0.55), ht: { a: 10, g: 5, w: 1, dx: -3, dy: -7 } }), L('M116 152C122 156 128 155 132 151', 2)];
  } },
  wilhelmina: { crop: [44, 6, 150], hat: 'M92 66C90 44 104 36 122 38C142 38 152 48 150 66Z', draw(o) {
    return [o.ghost ? null : legs(114, 132, 296, o, { c: '#2B2230', w: 8 }),
      S('M108 168C104 200 104 214 100 230C92 262 86 290 80 314C108 322 142 322 164 312C156 286 150 258 144 230C140 212 140 196 138 168Z', { f: '#6F8F4E', sh: SH(-8, 0, '#1E2A1A', 0.5), w: 3, ht: { a: 84, g: 6, dx: -11, dy: 0 } }), S('M100 230C112 236 134 236 144 230L143 222C132 227 114 227 102 222Z', { f: '#2B2230', w: 1.8 }), L('M112 238C106 266 104 290 100 316', 1.5), L('M130 238C136 266 140 290 144 316', 1.5),
      S('M114 138L110 176H138L134 138Z', { f: PAL.skin, w: 2.2, sh: SH(-6, 0, '#B8755F', 0.4) }), S('M100 176C108 164 116 170 124 178C132 170 142 164 146 176C136 186 112 186 100 176Z', { f: '#F3E6C8', w: 2 }),
      skin('M94 92C92 70 106 60 122 60C142 60 152 74 150 96C150 122 140 150 124 156C108 150 94 124 94 92Z'), S('M92 98C86 74 98 60 122 60C112 72 100 78 98 104ZM152 98C158 76 146 62 124 60C134 72 146 78 148 104Z', { f: '#C9652E', w: 2.2, ht: { a: 70, g: 4 } }),
      h('g', { class: 'a-hat' }, S('M130 40C150 0 196 -14 214 10C222 24 206 34 192 26C198 44 172 48 160 42C152 50 138 52 130 40Z', { f: '#2FB7A6', w: 2.6, sh: SH(-5, -5, '#0E3A3A', 0.45), ht: { a: 130, g: 5, w: 0.9 } }), L('M132 42C156 26 180 12 206 14', 2), S(REL.wilhelmina.hat, { f: '#43305C', w: 2.6, sh: SH(-7, 0, '#120A20', 0.5) }), S('M64 68C90 56 156 54 182 64C176 78 150 72 122 73C94 74 72 80 64 68Z', { f: '#43305C', w: 2.8 }), S('M92 62C106 56 138 56 150 61V53C138 49 106 49 92 54Z', { f: PAL.gold, w: 1.8 })),
      eye(111, 100, 7.5, { lid: 0.4, look: o.look }), eye(136, 99, 7.5, { lid: 0.55, look: o.look }), L('M100 86C106 80 114 82 118 88', 2.2), L('M130 88C136 78 144 78 148 84', 2.2), L('M124 100C128 116 136 120 131 125C127 128 121 126 120 123', 2.3), S('M114 138C120 133 124 136 126 136C130 134 134 135 137 138C130 142 120 142 114 138Z', { f: '#B8324F', w: 1.6 }),
      arm('M106 184C84 198 88 220 108 226', '#6F8F4E', 14), rotG(-10, 124, 220, S(RC(104, 204, 38, 48), { f: '#8E2F4C', w: 2.4 }), S(RC(108, 200, 38, 48), { f: '#FFF8E6', w: 2 }), T('1', 118, 206, 14, INK), S('M132 206l2.6 5 5.6.6 -4 4 1 5.6 -5 -2.6 -5 2.6 1 -5.6 -4 -4 5.6 -.6Z', { f: PAL.gold, w: 1.3 }), L('M113 226H140M113 232H138M113 238H140', 1.2)), hand(108, 228), arm('M142 184C166 192 170 210 152 218', '#6F8F4E', 14), L('M136 226L166 196', 3.2, PAL.brassDark), hand(152, 214, PAL.skin, -1)];
  } },
  mortimer: { crop: [58, 50, 146], hat: 'M100 86C94 64 108 48 132 50C154 50 164 66 160 86Z', draw(o) {
    return [o.ghost ? null : legs(94, 122, 288, o, { c: '#5A4A3A' }),
      S('M124 168C92 158 66 184 62 224C58 262 64 288 70 298C98 306 128 304 148 296C154 262 156 220 150 184Z', { f: '#6B6A4A', sh: SH(-11, -5, '#22240E', 0.5), hi: [7, 6, '#B9B684', 0.4], w: 3.2, ht: [{ a: 55, g: 6, dx: -16, dy: -8 }, { a: -40, g: 9, dx: -9, dy: -5, o: 0.5 }] }), L('M130 180C134 220 132 260 128 300', 2), L('M88 188l10 8M86 196l10 -6', 2, '#C9973F'),
      // A ladder. In his pocket. Which does not exist.
      rotG(-16, 92, 220, S('M82 156h5v92h-5ZM100 156h5v92h-5ZM86 166h15v5h-15ZM86 182h15v5h-15ZM86 198h15v5h-15ZM86 214h15v5h-15Z', { f: '#C98B4E', w: 1.8 })), S('M66 226C72 220 104 220 112 226C116 246 112 262 104 264C90 268 74 266 68 262C62 250 62 238 66 226Z', { f: '#7E7C58', w: 2.6, sh: SH(-6, -5, '#22240E', 0.4) }), S('M66 226C80 232 100 232 112 226L112 236C98 241 78 241 65 236Z', { f: '#6B6A4A', w: 2 }),
      S('M132 232C140 228 156 228 162 234C168 250 162 262 154 264C144 266 136 262 134 258Z', { f: '#7E7C58', w: 2.4 }), S('M144 232L152 214 158 218 154 236Z', { f: '#C9C2D6', w: 1.8 }),
      skin('M104 104C102 80 116 68 136 70C158 72 168 88 166 110C164 142 152 168 134 168C114 164 104 136 104 104Z'), S('M102 112C92 104 92 128 105 129Z', { f: PAL.skin, w: 2.2 }), S('M102 104C96 90 100 82 108 82L110 104ZM166 104C172 92 170 84 162 82Z', { f: '#B9AECB', w: 1.8, ht: { a: 80, g: 3 } }),
      h('g', { class: 'a-hat' }, S(REL.mortimer.hat, { f: '#5C4A6E', w: 2.6, sh: SH(-8, -2, '#1a0f28', 0.5), ht: { a: 70, g: 6, dx: -8, dy: 0 } }), S('M100 88C112 80 150 78 176 90C168 98 130 92 100 94Z', { f: '#43305C', w: 2.4 }), L('M112 62l12 4', 2, '#C98B4E')),
      eye(124, 110, 8, { lid: 0.42, look: o.look }), eye(151, 110, 7.5, { lid: 0.42, look: o.look }), L('M112 100C118 94 128 96 132 102', 3), L('M144 102C150 94 158 96 163 101', 3), face.bags(124, 120, 7), S('M138 110C146 126 160 134 156 142C150 148 136 146 132 140', { f: '#DDA487', w: 2.4, hi: [3, 3, '#fff', 0.35] }), L('M124 154C130 151 140 152 146 157', 2.4),
      S('M98 160C120 150 156 156 164 172C164 186 140 194 118 190C100 188 90 176 98 160Z', { f: '#C9652E', w: 2.8, in: [L('M106 154V194M120 152V194M134 152V194M148 154V194', 5, '#F3E6C8', { taper: 0 })], sh: SH(-5, -6, '#4A1A10', 0.4) }), S('M108 184C98 214 40 224 22 262C18 274 28 282 38 280C52 244 112 236 126 188Z', { f: '#C9652E', w: 2.8, in: [L('M94 206L104 226M76 216L88 238M58 226L70 246M40 240L54 258M28 254L42 270', 5, '#F3E6C8', { taper: 0 })], sh: SH(-3, -7, '#4A1A10', 0.4) }), L('M22 264l-7 10M26 270l-5 12M32 276l-1 12M38 278l4 10', 2.2, '#C9652E'),
      arm('M146 200C164 210 172 226 166 242', '#6B6A4A', 20), hand(166, 246)];
  } },
  philippa: { crop: [40, 24, 160], hat: null, draw(o) {
    let curls = ''; [[82, 76, 20], [92, 52, 20], [118, 40, 21], [146, 50, 20], [160, 74, 19], [80, 102, 17], [162, 100, 17], [84, 126, 14], [160, 124, 14]].forEach(([x, y, r]) => { curls += EL(x, y, r); });
    return [o.ghost ? null : legs(106, 136, 296, o, { c: '#EBC7A2', shoes: '#8E2F4C' }),
      S('M92 170C82 200 92 214 84 236C68 262 62 290 62 312C96 324 150 324 182 310C180 284 172 260 158 236C150 214 160 200 150 170Z', { f: '#C96A86', sh: SH(-11, 0, '#4A1636', 0.45), hi: [7, 5, '#F6B9C4', 0.4], w: 3.2, ht: { a: 78, g: 7, dx: -16, dy: 0 } }), S('M84 236C104 246 140 246 158 236L160 246C140 256 102 256 80 246Z', { f: '#8E2F4C', w: 2 }), L('M70 300C76 308 84 308 90 300C96 308 106 308 112 300C118 308 128 308 134 300C140 308 150 308 156 300C162 308 170 306 176 299', 2, '#F3E6C8'),
      [[82, 76, 20], [92, 52, 20], [118, 40, 21], [146, 50, 20], [160, 74, 19], [80, 102, 17], [162, 100, 17], [84, 126, 14], [160, 124, 14]].map(([x, y, r]) => [S(EL(x, y, r), { f: '#E8B04A', w: 2.4, sh: SH(-4, -4, '#7A3E10', 0.45) }), L(`M${x + r * 0.5} ${y}C${x + r * 0.5} ${y + r * 0.6} ${x - r * 0.5} ${y + r * 0.6} ${x - r * 0.4} ${y - r * 0.1}C${x - r * 0.3} ${y - r * 0.5} ${x + r * 0.2} ${y - r * 0.4} ${x + r * 0.1} ${y}`, 1.6)]),
      skin('M86 98C84 72 100 60 122 60C146 60 160 74 158 100C158 134 144 158 122 158C100 158 86 132 86 98Z'), S('M88 86C92 66 108 58 122 66C136 56 154 66 156 86C146 76 134 74 122 76C108 74 96 76 88 86Z', { f: '#E8B04A', w: 2.4, sh: SH(0, -4, '#7A3E10', 0.4) }), blush(100, 124, 12), blush(146, 123, 12),
      eye(108, 104, 9, { lid: 0.2, look: o.look || [0.5, 0.8] }), eye(138, 103, 9, { lid: 0.2, look: o.look || [0.5, 0.8] }), L('M98 96l-6 -5M101 92l-4 -6M146 91l4 -6M149 95l6 -4', 1.8), L('M98 86C104 80 112 82 116 86', 2), L('M130 85C136 79 144 80 150 85', 2), L('M122 106C126 114 130 118 124 120C120 121 118 119 117 117', 2), S('M108 132C116 128 130 128 140 130C138 146 130 150 122 150C114 148 109 142 108 132Z', { f: '#7A1F38', w: 2, in: [S('M112 146C118 138 128 138 134 146L122 152Z', { f: '#E5736A', w: 0 })] }), dot(144, 144, 2, '#7A3E10'), dot(149, 139, 1.6, '#7A3E10'), dot(140, 151, 1.6, '#7A3E10'),
      S('M96 166L122 160 150 166 142 206 122 224 104 206Z', { f: '#FFF8E6', w: 2.4, sh: SH(-6, -4, '#8C8199', 0.4) }), S('M118 190c4 -5 10 -2 8 3c4 2 1 8 -4 6c-4 3 -9 -3 -4 -9Z', { f: '#7A3E10', w: 1.2 }), [92, 101, 111, 122, 133, 143, 152].map((x, i) => S(EL(x, 166 + [0, 5, 8, 9, 8, 5, 0][i], 5.4), { f: '#FBF1D9', w: 1.7, hi: [2, 2, '#fff', 0.9] })),
      arm('M94 186C70 200 74 222 98 230', '#C96A86', 20), hand(100, 232),
      S('M150 232C164 242 200 242 214 230L210 238C196 248 166 248 154 240Z', { f: '#FFF8E6', w: 2.2 }), S('M158 232L162 198C176 190 196 190 206 198L208 230C194 238 170 238 158 232Z', { f: '#7A3E26', w: 2.4, sh: SH(-7, -2, '#2A0E08', 0.4) }), S('M160 202C160 188 204 184 207 202C204 214 198 204 194 210C190 218 184 204 180 210C174 218 170 206 166 210C162 212 160 208 160 202Z', { f: '#FBF1D9', w: 2.2 }), S(EL(184, 184, 6), { f: '#D6363E', w: 1.8, hi: [2, 2, '#fff', 0.7] }), L('M163 222C176 228 194 228 207 220', 2.4, '#FBF1D9'), arm('M150 188C164 206 160 230 168 240', '#C96A86', 18), hand(176, 242)];
  } },
  ignatius: { crop: [46, 34, 152], hat: 'M86 82C84 52 102 34 128 38C160 40 196 62 206 104C196 100 188 92 178 88C172 80 164 78 158 84C140 74 104 74 86 82Z', draw(o) {
    return [o.ghost ? null : legs(108, 134, 296, o, { c: '#EBC7A2', shoes: '#7A5AC0', w: 9 }),
      S('M94 170C82 214 78 270 72 308C104 320 146 320 172 306C166 268 160 214 150 170Z', { f: '#DCE3EE', sh: SH(-11, 0, '#4A4A78', 0.45), w: 3, in: [L('M104 176L90 316M118 176L112 318M132 176L136 318M144 176L158 314', 2.2, '#8FA8E0', { taper: 0 })], ht: { a: 80, g: 7, dx: -15, dy: 0 } }), L('M86 312C92 304 98 304 104 314C110 306 118 306 124 316C130 306 138 306 144 314C150 304 158 304 164 308', 1.8),
      skin('M86 106C84 80 100 66 122 66C148 66 162 82 160 108C160 146 146 176 122 176C98 176 86 146 86 106Z'), S('M84 112C74 104 74 126 86 128Z', { f: PAL.skin, w: 2.2 }), L('M80 116l-8 -5M80 120l-9 1', 1.6, '#FFF8E6'), S('M90 148C96 160 106 160 108 166C114 160 118 170 122 178C126 170 132 160 138 166C142 160 150 158 156 146C160 168 146 200 122 206C98 200 86 168 90 148Z', { f: '#FFF8E6', w: 2.4, sh: SH(-6, -7, '#8C8199', 0.5), ht: { a: 85, g: 5, w: 0.9, dx: -6, dy: -5 } }),
      h('g', { class: 'a-hat' }, S(REL.ignatius.hat, { f: '#DCE3EE', w: 2.8, sh: SH(-7, -8, '#4A4A78', 0.45), in: [L('M104 40L98 84M124 36L122 80M146 38L144 80M168 48L160 86M186 62L176 90', 3, '#8FA8E0', { taper: 0 })] }), S('M80 86C96 72 148 70 166 84C168 94 160 96 154 94C136 86 106 88 92 96C84 98 78 94 80 86Z', { f: '#FFF8E6', w: 2.4, ht: { a: 60, g: 5, w: 0.9 } }), S(EL(208, 112, 10), { f: '#D98AA0', w: 2.2, ht: { a: 40, g: 3.4 } })),
      eye(107, 116, 8, { lid: 0.12, look: o.look, pr: 0.34 }), eye(139, 115, 8, { lid: 0.12, look: o.look, pr: 0.34 }),
      S('M122 104C112 94 96 92 90 100C84 94 70 92 62 98C72 98 74 102 78 106C70 106 66 112 66 118C78 110 98 110 118 110ZM126 104C134 92 150 90 156 98C162 90 176 88 184 94C174 95 172 99 168 102C176 102 180 108 180 114C168 107 148 108 130 110Z', { f: '#FFFFFF', w: 2.4, ht: { a: 12, g: 4, w: 0.8, o: 0.6 } }),
      S('M118 112C114 128 108 138 118 142C130 145 138 140 134 132C130 124 130 118 130 112', { f: '#DDA487', w: 2.4, hi: [3, 3, '#fff', 0.35] }), S('M108 153C116 149 128 149 136 152C132 160 114 161 108 153Z', { f: '#5A2030', w: 1.8 }), S(RC(119, 151, 6, 5), { f: '#FFFBEA', w: 1.2 }),
      arm('M96 188C76 200 76 216 90 224', '#DCE3EE', 18), arm('M148 188C176 194 184 210 176 222', '#DCE3EE', 18),
      S('M96 214H178C184 214 186 222 180 224L176 290C178 300 166 304 160 298H102C92 298 92 288 98 288Z', { f: '#F3E0B0', w: 2.4, sh: SH(-6, -4, '#7A5420', 0.35) }), S(EL(138, 219, 46, 6), { f: '#E0C890', w: 2 }), T('WILL', 137, 232, 13, INK), L('M108 252H166', 1.5), L('M104 254C120 246 150 262 168 250', 2.2, '#8E2F4C'), L('M106 264H164', 1.5), L('M104 266C124 258 146 274 166 262', 2.2, '#8E2F4C'), T('NO. 9', 136, 274, 11, '#8E2F4C'), hand(92, 220), hand(180, 220, PAL.skin, -1)];
  } },
  reggie: { crop: [42, 2, 160], hat: 'M86 72L80 8C104 0 142 0 166 8L158 72Z', draw(o) {
    return [o.ghost ? null : legs(104, 138, 288, o, { c: '#6E6480', stripe: true, w: 13 }),
      S('M84 184C66 214 62 262 74 300L92 330 104 296H140L156 328 170 298C182 258 178 212 158 184Z', { f: '#251D33', sh: SH(-9, 0, '#0C0814', 0.6), hi: [5, 5, '#5C4A78', 0.6], w: 3 }),
      S('M96 176C78 204 78 254 92 286C108 298 136 298 150 286C166 254 164 204 146 176Z', { f: '#E0A93C', sh: SH(-13, -7, '#7A3E10', 0.5), hi: [9, 7, '#FFE9A8', 0.65], w: 2.8, ht: { a: 50, g: 6, dx: -18, dy: -10 }, in: [L('M100 200l6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6M94 222l6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6M94 244l6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6M98 266l6 6 6 -6 6 6 6 -6 6 6 6 -6 6 6 6 -6', 1.3, '#A8701C')] }), L('M121 190V292', 2), [208, 228, 248, 268].map((y) => S(EL(121, y, 4), { f: '#FFF0BE', w: 1.7 })),
      L('M121 232C134 248 150 246 158 232', 2.6, PAL.brassDark), S('M104 172L121 186 140 172 136 204 121 190 106 204Z', { f: '#FFF8E6', w: 2.2 }), S('M121 182L98 172V196ZM121 182L145 172V196Z', { f: '#7A3FA0', w: 2.4, sh: SH(-3, -3) }), S(EL(121, 183, 6), { f: '#9A5AC4', w: 2 }),
      arm('M84 194C58 214 56 240 82 252', '#251D33', 23), S(EL(86, 252, 9, 8), { f: '#FFF8E6', w: 2 }), hand(94, 254),
      skin('M80 112C78 84 94 70 122 70C150 70 166 84 164 114C168 150 150 178 122 178C92 178 76 148 80 112Z'), L('M92 164C106 176 138 176 154 162', 2), L('M100 172C112 182 134 182 146 171', 1.5), S('M78 116C67 108 67 130 80 132Z', { f: PAL.skin, w: 2.2 }), blush(96, 136, 14), blush(154, 134, 12), S('M80 112C74 96 78 84 86 78L92 100ZM164 110C170 96 166 84 158 78L154 98Z', { f: '#4A3A34', w: 2, ht: { a: 80, g: 3 } }),
      h('g', { class: 'a-hat' }, S(REL.reggie.hat, { f: '#251D33', sh: SH(-12, 0, '#0C0814', 0.6), w: 3 }), S('M88 14L93 60 99 60 95 13Z', { f: '#6B5A8C', w: 0, fo: 0.8 }), S('M84 52C106 44 138 44 160 52L158 70H86Z', { f: '#7A3FA0', w: 2.2, sh: SH(-10, 0, '#1C0A30', 0.5) }), S('M56 72C64 62 84 72 122 72C160 72 178 62 188 70C186 86 156 86 122 86C88 86 60 88 56 72Z', { f: '#251D33', w: 2.8, hi: [0, 4, '#6B5A8C', 0.6] })),
      eye(106, 112, 9, { lid: 0.55, look: o.look }), eye(141, 111, 10, { lid: 0.42, look: o.look }), L('M90 98C98 90 110 92 118 99', 4), L('M128 94C136 82 150 84 156 92', 4), face.bags(106, 124, 8),
      S(EL(141, 111, 15), { w: 3.4, c: PAL.brass, f: '#DFF3FF', fo: 0.18 }), L('M133 103L139 98', 2.2, '#FFFFFF'), L('M155 116C164 140 160 170 150 200', 1.8, PAL.brassDark),
      S('M116 112C110 126 106 138 120 141C134 143 142 136 136 126C132 118 130 114 130 110', { f: '#DB9478', w: 2.5, hi: [4, 4, '#fff', 0.4] }), S('M121 146C112 140 104 142 98 146C92 148 88 144 90 139C82 144 86 156 98 154C108 154 116 152 122 149C130 153 138 152 148 151C160 150 162 138 154 135C157 141 152 144 146 143C136 140 128 141 121 146Z', { f: '#2B1E1A', w: 1.6 }), face.smile(128, 158, 16, 1.3),
      arm('M158 194C186 206 196 190 190 166', '#251D33', 23), S(EL(190, 166, 9, 8), { f: '#FFF8E6', w: 2 }), L('M148 158L206 144', 4, '#1C1524'), S('M200 141L220 136 222 143 202 149Z', { f: '#C98B4E', w: 1.8 }), hand(188, 154)];
  } },
};
export const VICTIM_IDS = Object.keys(REL);
// The ordinary spelling of a name finds the drawing: 'Uncle Reggie', 'reggie' and 'Great-Aunt Hortensia' all work
export const victimKey = (n) => VICTIM_IDS.find((k) => String(n || '').toLowerCase().includes(k)) || 'reggie';
function relative(id, o = {}) {
  const v = REL[victimKey(id)], body = () => { const p = v.draw(o); return o.pose === 'point' || o.pose === 'both' ? [p, pointArm(156, 200, 1, '#8C8199'), o.pose === 'both' ? pointArm(88, 200, -1, '#8C8199') : null] : p; };
  return withFine(o.fine == null ? 1 : o.fine, () => (o.ghost ? withTint(GHOST, () => [ghostHem(78, 164, 278), body()]) : body()));
}
// A whole relative, 240 x 340. frame 0 or 1, ghost, pose 'walk'|'point'|'both', look [dx,dy], flip, fine 0 for small sizes
export function victim(id, o = {}) {
  const g = h('g', { transform: o.flip ? 'translate(240 0) scale(-1 1)' : null, opacity: o.ghost ? 0.88 : null }, h('g', { class: 'a-bob' }, mirrored(o.flip, () => relative(id, o))));
  return out(240, 340, [o.ghost ? glow(120, 180, 170, '#BFF3DF', 0.4) : o.shadow === false ? null : h('ellipse', { cx: 122, cy: 333, rx: 66, ry: 7, fill: '#0E0A18', opacity: 0.45 }), g], o, o.ghost ? 'a-ghost' : 'a-victim');
}
// Only the hat, for flying across the room
export function victimHat(id, o = {}) {
  const box = h('g', {}, relative(id, o)), hat = box.querySelector('.a-hat');
  return out(180, 110, hat ? h('g', { transform: 'translate(-34 14)' }, hat) : at(-34, 14, 1, S('M84 60C66 28 92 4 122 6C154 8 172 34 156 62C146 76 96 78 84 60Z', { f: '#8C8199', w: 3, ht: { a: 20, g: 5 } }), L('M92 58C88 36 104 18 124 16', 1.6), L('M104 64C98 42 114 26 134 26', 1.6)), o, 'a-flyhat');
}

// ---------- the four heirs (the players) ----------
export const HEIRS = ['fox', 'raven', 'moth', 'toad']; // by seat, 0 to 3
const brow = (x, y, w, mood, side) => { const t = { shock: -7, wince: 5, smug: side > 0 ? -5 : 2, sly: 4 }[mood] || 0, up = mood === 'shock' ? -6 : 0; return L(`M${x - w} ${y + up + (side < 0 ? 0 : t)}L${x + w} ${y + up + (side < 0 ? t : 0)}`, 3); };
const lidOf = (mood) => ({ shock: 0, wince: 0.72, smug: 0.5, sly: 0.56, ready: 0.42, innocent: 0.08 }[mood] ?? 0.3);
const HEIR = {
  fox(o, c, m) {
    const F = '#D9763A', e = { lid: lidOf(m), look: o.look, c: F, iris: '#1C1524' };
    return [S('M22 180C24 146 46 134 80 132C114 134 136 146 138 180Z', { f: c, w: 3, sh: SH(12, 0), ht: { a: 60, g: 6, dx: 16, dy: 0 } }), S('M62 132L80 176 100 132Z', { f: '#FFF8E6', w: 2.2 }), S('M60 130L46 146 58 152 80 180 72 154ZM100 130L114 146 102 152 80 180 88 154Z', { f: mix(c, '#14121F', 0.3), w: 2 }), S('M80 146C62 134 58 158 78 152C70 170 92 170 84 152C102 158 98 134 80 146Z', { f: '#43305C', w: 2.2 }),
      S('M40 70L26 12 68 42Z', { f: F, w: 3, sh: SH(6, 3, '#4A1A10'), in: S('M42 60L36 28 60 46Z', { f: '#2B2230', w: 0 }) }), S('M120 70L134 12 92 42Z', { f: F, w: 3, sh: SH(6, 3, '#4A1A10'), in: S('M118 60L124 28 100 46Z', { f: '#2B2230', w: 0 }) }),
      S('M80 38C108 38 126 52 130 78C140 92 128 100 114 106C104 118 94 134 80 140C66 134 56 118 46 106C32 100 20 92 30 78C34 52 52 38 80 38Z', { f: F, w: 3.2, sh: SH(9, 5, '#6A2210', 0.45), hi: [7, 6, '#FFC98A', 0.5], ht: { a: 55, g: 5, dx: 12, dy: 7 } }),
      S('M30 88C46 84 60 96 80 98C100 96 114 84 130 88C134 96 122 102 114 106C104 118 94 134 80 140C66 134 56 118 46 106C38 102 28 98 30 88Z', { f: '#FFF3DC', w: 1.8, sh: SH(6, 5, '#8C6A5A', 0.35) }),
      eye(58, 78, 10, { ...e, tilt: 10 }), eye(102, 78, 10, { ...e, tilt: -10 }), brow(56, 62, 11, m, -1), brow(104, 62, 11, m, 1), S('M70 124C74 118 86 118 90 124C88 134 82 138 80 138C78 138 72 134 70 124Z', { f: '#2B2230', w: 2, hi: [3, 3, '#8C8199', 0.8] }),
      m === 'shock' ? S(EL(80, 150, 7, 8), { f: '#7A1F38', w: 2 }) : null, L('M44 104l-22 4M46 110l-20 10M116 104l22 4M114 110l20 10', 1.3)];
  },
  raven(o, c, m) {
    const F = '#2E2A44', e = { lid: lidOf(m), look: o.look, c: '#4A4468', white: '#FBE7A8' };
    return [S('M20 180C22 142 48 128 80 126C112 128 138 142 140 180Z', { f: c, w: 3, sh: SH(12, 0), ht: { a: 60, g: 6, dx: 16, dy: 0 } }), S('M56 128C48 108 44 98 36 90C56 98 66 112 80 126C94 112 104 98 124 90C116 98 112 108 104 128L80 148Z', { f: '#1C1524', w: 2.4 }), S('M64 136L80 172 96 136 80 148Z', { f: '#FFF8E6', w: 2 }), S('M54 128L36 140 50 150 74 180H86L110 150 124 140 106 128 80 172Z', { f: mix(c, '#14121F', 0.32), w: 2.2 }),
      S('M80 28C116 26 128 54 124 82C122 112 104 134 80 134C56 134 38 112 36 82C34 56 46 28 80 28Z', { f: F, w: 3.2, sh: SH(10, 6, '#0C0814', 0.6), hi: [7, 6, '#8C86B8', 0.55], ht: { a: 60, g: 5, dx: 13, dy: 8, c: '#0C0814' } }),
      S('M62 34C56 18 62 8 66 2C70 12 74 16 76 20C78 8 86 2 94 0C90 10 94 16 94 22C102 14 110 14 116 16C106 22 104 30 100 38Z', { f: F, w: 2.6, hi: [4, 4, '#8C86B8', 0.5] }), L('M46 108l8 6M56 118l8 6M104 118l-8 8M114 106l-8 8', 1.6, '#8C86B8'),
      eye(60, 72, 13, e), eye(104, 72, 13, e), S('M70 76C74 68 92 68 98 76C112 86 126 104 128 128C112 114 92 110 76 104C68 98 66 86 70 76Z', { f: '#E0A93C', w: 2.8, sh: SH(4, 6, '#7A3E10', 0.5), hi: [4, 4, '#FFF0BE', 0.7], ht: { a: 60, g: 4, dx: 8, dy: 8 } }), L('M74 92C92 94 108 102 122 118', 2), m === 'shock' ? S('M76 104C88 108 100 110 110 116C104 124 86 122 76 104Z', { f: '#7A1F38', w: 2.2 }) : null, dot(86, 80, 1.8),
      brow(58, 53, 12, m, -1), brow(106, 53, 12, m, 1), S(EL(104, 72, 17), { w: 2.8, c: PAL.brass }), L('M120 78C132 100 130 130 122 152', 1.7, PAL.brass)];
  },
  moth(o, c, m) {
    const F = '#C9B79A', e = { lid: lidOf(m) * 0.8, look: o.look, c: '#A8906E', white: '#FFF6D0', pr: 0.6 }; let ruff = '';
    for (let i = 0; i <= 14; i++) { const x = 22 + i * 8.3, q = i % 2 ? 122 : 140; ruff += (i ? 'L' : 'M') + n1(x) + ' ' + q; }
    const ant = (s) => { let d = '', q = []; for (let i = 0; i < 9; i++) { const u = i / 8, x = 80 + s * (14 + u * 44), y = 44 - u * 42 + u * u * 14; q.push([x, y]); d += `M${n1(x)} ${n1(y)}l${s * 3 + 4} -11M${n1(x)} ${n1(y)}l${s * 9 - 2} 6`; } return [L('M' + q.map((v) => n1(v[0]) + ' ' + n1(v[1])).join('L'), 3.2), L(d, 2.2)]; };
    return [S('M12 180C-2 160 -8 122 14 106C28 100 48 112 80 150C112 112 132 100 146 106C168 122 162 160 148 180Z', { f: '#A8906E', w: 2.8, sh: SH(6, 6, '#3A2618'), ht: { a: 70, g: 6 }, in: [S(EL(24, 144, 13, 15), { f: c, w: 2.2 }), dot(24, 144, 6), S(EL(136, 144, 13, 15), { f: c, w: 2.2 }), dot(136, 144, 6)] }),
      S('M42 180C44 152 56 138 80 138C104 138 116 152 118 180Z', { f: c, w: 3, sh: SH(9, 0), ht: { a: 60, g: 6, dx: 12, dy: 0 } }), L('M80 150V180', 1.8), dot(80, 160, 2.6), dot(80, 172, 2.6), S(ruff + 'L130 108C110 98 50 98 30 108Z', { f: '#F6E9C8', w: 2.6, sh: SH(5, 6, '#8C6A4A', 0.4), ht: { a: 88, g: 5, w: 1 } }),
      ant(-1), ant(1), S('M80 34C112 32 124 54 120 78C118 104 102 126 80 126C58 126 42 104 40 78C36 54 48 32 80 34Z', { f: F, w: 3.2, sh: SH(9, 6, '#5A3E28', 0.45), hi: [6, 6, '#FFF6E0', 0.6], ht: { a: 60, g: 5, dx: 12, dy: 8 } }), L('M66 40l-3 8M74 38l-1 9M84 38l1 9M92 40l4 8', 2),
      eye(58, 76, 17, e), eye(102, 76, 17, e), brow(56, 52, 13, m, -1), brow(104, 52, 13, m, 1), m === 'shock' ? S(EL(80, 112, 7, 8), { f: '#7A1F38', w: 2 }) : m === 'wince' ? L('M70 114l5 -4 5 4 5 -4 5 4', 2.4) : L('M68 108C74 116 86 116 94 106', 2.6), S('M76 94C78 91 82 91 84 94L80 99Z', { f: '#5A3E28', w: 1.6 }), L('M62 128C74 136 88 136 100 128', 2.4, PAL.brassDark), [62, 71, 80, 89, 99].map((x, i) => S(EL(x, [129, 133, 135, 133, 129][i], 4.4), { f: '#FFF8E6', w: 1.6 }))];
  },
  toad(o, c, m) {
    const F = '#7C9A4E', e = { lid: lidOf(m), look: o.look, c: '#64803C', white: '#FFF0B0', pr: 0.5 };
    return [S('M14 180C16 148 44 136 80 136C116 136 144 148 146 180Z', { f: c, w: 3, sh: SH(12, 0), ht: { a: 60, g: 6, dx: 16, dy: 0 } }), S('M52 136L80 178 108 136Z', { f: '#FFF8E6', w: 2.2 }), S('M80 150L58 138V164ZM80 150L102 138V164Z', { f: '#8E2F4C', w: 2.4, sh: SH(3, 3) }), S(EL(80, 151, 6), { f: '#8E2F4C', w: 2 }),
      S('M80 52C96 52 98 40 112 38C132 38 136 58 130 68C148 82 150 106 138 122C126 138 100 142 80 142C60 142 34 138 22 122C10 106 12 82 30 68C24 58 28 38 48 38C62 40 64 52 80 52Z', { f: F, w: 3.2, sh: SH(10, 7, '#2A3A1A', 0.45), hi: [7, 6, '#D9E89A', 0.5], ht: { a: 55, g: 5, dx: 13, dy: 9 } }),
      eye(50, 58, 15, e), eye(110, 58, 15, e), brow(50, 36, 12, m, -1), brow(110, 36, 12, m, 1), dot(74, 82, 1.8), dot(86, 82, 1.8), [[34, 88, 4], [44, 80, 3], [128, 90, 4], [118, 82, 3], [80, 64, 3.4], [66, 70, 2.4]].map(([x, y, r]) => S(EL(x, y, r), { f: '#9DB86A', w: 1.5 })),
      m === 'shock' ? S('M50 102C62 96 98 96 110 102C112 124 96 130 80 130C64 130 48 124 50 102Z', { f: '#7A1F38', w: 2.8, in: S('M60 124C70 112 92 112 100 124L80 134Z', { f: '#E5736A', w: 0 }) }) : m === 'wince' ? L('M30 108l12 -6 12 7 13 -7 13 7 13 -7 13 7 12 -6 12 6', 3) : [L('M26 100C44 116 114 120 136 96', 3.4), L('M134 90C140 92 142 98 139 103', 2)], L('M44 128C62 136 98 136 116 128', 1.8)];
  },
};
// A head and shoulders of an heir, 160 x 180. color: the player's colour. mood calm|smug|sly|shock|wince|innocent. look [dx,dy]
export function heir(id, o = {}) {
  const k = typeof id === 'number' ? HEIRS[id % 4] : id;
  return out(160, 180, withFine(o.fine == null ? 1 : o.fine, () => HEIR[k](o, o.color || '#8E2F4C', o.mood || 'calm')), o, 'a-heir');
}

// ---------- frames ----------
function carved(x, y, w, hh, t, o = {}) { // an ornate gilt frame with t of moulding round the opening
  const f = o.f || '#C08A34', c = [];
  c.push(S(RC(x - t, y - t, w + 2 * t, hh + 2 * t) + `M${x} ${y}v${hh}h${w}v${-hh}Z`, { f, w: Math.max(2, t / 7), sh: SH(t * 0.3, t * 0.3, '#4A2210', 0.5), hi: [t * 0.22, t * 0.22, '#FFE9A8', 0.7] }));
  c.push(L(RC(x - t * 0.62, y - t * 0.62, w + t * 1.24, hh + t * 1.24), 1.6, '#5A3010'), L(RC(x - t * 0.25, y - t * 0.25, w + t * 0.5, hh + t * 0.5), 1.4, '#5A3010'));
  const curl = (cx, cy, r) => rotG(r, cx, cy, S(`M${cx - t * 0.8} ${cy + t * 0.8}C${cx - t * 1.5} ${cy - t * 0.2} ${cx - t * 0.6} ${cy - t * 1.5} ${cx + t * 0.3} ${cy - t * 0.9}C${cx + t * 1.4} ${cy - t * 1.1} ${cx + t * 1.5} ${cy + t * 0.2} ${cx + t * 0.7} ${cy + t * 0.5}C${cx + t * 0.4} ${cy + t * 1.1} ${cx - t * 0.2} ${cy + t * 1.2} ${cx - t * 0.8} ${cy + t * 0.8}Z`, { f, w: 2, sh: SH(t * 0.25, t * 0.25, '#4A2210', 0.5), hi: [t * 0.2, t * 0.2, '#FFE9A8', 0.7] }), L(`M${cx - t * 0.3} ${cy + t * 0.4}C${cx - t * 0.8} ${cy - t * 0.4} ${cx} ${cy - t * 0.8} ${cx + t * 0.4} ${cy - t * 0.3}C${cx + t * 0.5} ${cy + t * 0.2} ${cx} ${cy + t * 0.3} ${cx} ${cy}`, 1.6, '#5A3010'));
  const q = t / 2; c.push(curl(x - q, y - q, 0), curl(x + w + q, y - q, 90), curl(x + w + q, y + hh + q, 180), curl(x - q, y + hh + q, 270));
  return c;
}
const damask = (x, y, w, hh, c, s = 34, sw = 1.6) => { let d = ''; for (let j = 0; j * s * 0.9 < hh + s; j++) for (let i = 0; i * s < w + s; i++) { const cx = x + i * s + (j % 2 ? s / 2 : 0), cy = y + j * s * 0.9, q = s * 0.3; d += `M${n1(cx)} ${n1(cy - q)}C${n1(cx + q)} ${n1(cy - q * 0.2)} ${n1(cx + q * 0.6)} ${n1(cy + q * 0.6)} ${n1(cx)} ${n1(cy + q)}C${n1(cx - q * 0.6)} ${n1(cy + q * 0.6)} ${n1(cx - q)} ${n1(cy - q * 0.2)} ${n1(cx)} ${n1(cy - q)}M${n1(cx - q * 1.2)} ${n1(cy + q * 0.9)}Q${n1(cx - q * 0.3)} ${n1(cy + q * 0.9)} ${n1(cx)} ${n1(cy + q * 1.7)}Q${n1(cx + q * 0.3)} ${n1(cy + q * 0.9)} ${n1(cx + q * 1.2)} ${n1(cy + q * 0.9)}`; } return h('path', { d, fill: 'none', stroke: C(c), 'stroke-width': sw }); };
// The painted portrait of a relative in a gilt frame, 300 x 380. state ok|dead (a black ribbon) ; wire:true draws the picture wire
export function victimPortrait(id, o = {}) {
  const k = victimKey(id), [cx, cy, cw] = REL[k].crop, s = 236 / cw, p = nid('p'), bg = { prudence: '#8E5A6A', barnaby: '#3E6B62', hortensia: '#5A4A86', crispin: '#4E6E8C', wilhelmina: '#A8703C', mortimer: '#4A5A7E', philippa: '#4E7E78', ignatius: '#8E4A4A', reggie: '#6B8F6A' }[k];
  return out(300, 380, [o.wire ? L('M70 34L150 -40L230 34', 3, '#5A3010') : null, h('rect', { x: 8, y: 14, width: 296, height: 372, fill: '#0E0A18', opacity: 0.35 }), h('clipPath', { id: p }, h('path', { d: RC(32, 32, 236, 316) })),
    h('g', { 'clip-path': `url(#${p})` }, fillP(RC(32, 32, 236, 316), bg), damask(32, 32, 236, 316, mix(bg, '#14121F', 0.28), 46, 2.4), glow(100, 110, 210, '#FFE9B0', 0.5), h('path', { d: hatchD([{ p: [[32, 200], [268, 60], [268, 348], [32, 348]] }], { a: 35, g: 8, w: 1.8, seed: 3 }), fill: INK, opacity: 0.45 }), at(32 - cx * s, 34 - cy * s, s, relative(k, { look: o.look, ghost: o.ghost }))),
    carved(32, 32, 236, 316, 24), o.state === 'dead' ? [S('M196 -6L312 104 312 146 160 -6Z', { f: '#1C1524', w: 2.4, hi: [4, 4, '#6B5A8C', 0.6], ht: { a: 0, g: 6, c: '#6B5A8C', o: 0.4 } })] : null], o, 'a-portrait');
}
// An heir in an oval frame, 150 x 170. player gives colour. state calm|need|ready|wince|shock|spot
export function heirPortrait(seat, o = {}) {
  const c = o.color || '#8E2F4C', p = nid('o'), ov = EL(75, 85, 56, 68), st = o.state || 'calm';
  return out(150, 170, [st === 'need' || st === 'spot' ? glow(75, 85, 108, '#FFD37A', st === 'spot' ? 1 : 0.75, 116, 'a-need') : null, fillP(EL(79, 91, 70, 82), '#0E0A18', 0.4), h('clipPath', { id: p }, h('path', { d: ov })),
    h('g', { 'clip-path': `url(#${p})` }, fillP(ov, mix(c, '#2A2140', 0.62)), h('path', { d: hatchD([{ p: [[10, 80], [140, 10], [140, 160], [10, 160]] }], { a: 40, g: 6, w: 1.3 }), fill: INK, opacity: 0.4 }), at(8, 23, 0.84, heir(seat, { as: 'g', color: c, look: o.look, mood: o.mood || { wince: 'wince', shock: 'shock', ready: 'smug', need: 'sly' }[st] || 'calm' }))),
    S(EL(75, 85, 69, 81) + 'M131 85C131 122 106 153 75 153C44 153 19 122 19 85C19 48 44 17 75 17C106 17 131 48 131 85Z', { f: '#C08A34', w: 2.8, sh: SH(4, 4, '#4A2210', 0.5), hi: [3, 3, '#FFE9A8', 0.8] }), L(EL(75, 85, 63, 75), 1.6, '#5A3010'), h('path', { d: Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283; return EL(n1(75 + Math.cos(a) * 64), n1(85 + Math.sin(a) * 76), 1.8); }).join(''), fill: '#FFE9A8', stroke: '#5A3010', 'stroke-width': 0.8 }),
    S('M50 8C58 -8 70 0 75 -6C80 0 92 -8 100 8C92 16 84 10 75 16C66 10 58 16 50 8Z', { f: '#D9A648', w: 2.4, sh: SH(3, 3, '#4A2210', 0.5), hi: [2, 2, '#FFF3C8', 0.8] }), S(EL(75, 4, 5), { f: c, w: 1.8 }),
    st === 'ready' ? at(104, 116, 0.62, waxG(c, 'tick')) : null], o, 'a-heirframe');
}

// ---------- small marks ----------
const SHAPE_D = { circle: EL(0, 0, 10), square: 'M-9 -9H9V9H-9Z', triangle: 'M0 -11L11 9H-11Z', diamond: 'M0 -12L11 0 0 12 -11 0Z' };
const MARK = {
  tick: () => L('M-16 2L-5 13 17 -14', 7), cross: () => [L('M-13 -13L13 13', 6), L('M13 -13L-13 13', 6)], ask: () => T('?', 0, -17, 34, INK), eye: () => [S('M-20 0C-10 -14 10 -14 20 0C10 13 -10 13 -20 0Z', { f: '#FFF8E6', w: 2.4 }), dot(0, 0, 6)],
  hat: () => S('M-12 6L-14 -16H14L12 6H22C20 14 -20 14 -22 6Z', { f: INK, w: 1 }), skull: () => [S('M-14 2C-20 -18 20 -18 14 2C16 8 10 8 9 14H-9C-10 8 -16 8 -14 2Z', { f: '#FFF8E6', w: 2.4 }), dot(-6, -1, 4), dot(6, -1, 4), L('M-3 9V13M3 9V13', 1.6)],
};
function waxG(c, mark) { // a blob of sealing wax, about 80 across, centred on 40,40
  const dark = mix(c, '#14121F', 0.55), dy = [36, 33, 37, 34, 38, 33, 36, 38, 34, 37]; let d = ''; const q = dy.map((r, i) => { const a = i / 10 * 6.283; return [40 + Math.cos(a) * r, 40 + Math.sin(a) * r]; });
  q.forEach((p, i) => { const n = q[(i + 1) % 10], m = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]; d += i ? `Q${n1(p[0])} ${n1(p[1])} ${n1(m[0])} ${n1(m[1])}` : `M${n1(m[0])} ${n1(m[1])}`; }); d += `Q${n1(q[0][0])} ${n1(q[0][1])} ${n1((q[0][0] + q[1][0]) / 2)} ${n1((q[0][1] + q[1][1]) / 2)}Z`;
  const m = typeof mark === 'function' ? mark : SHAPE_D[mark] ? () => at(0, 0, 1.45, h('path', { d: SHAPE_D[mark], fill: '#FFF8E6', stroke: INK, 'stroke-width': 1.6, 'stroke-linejoin': 'round' })) : MARK[mark];
  return h('g', {}, S(d, { f: c, w: 3, sh: SH(5, 5, dark, 0.65), hi: [4, 4, '#fff', 0.45] }), S(EL(40, 40, 25), { f: mix(c, '#14121F', 0.16), w: 2, c: dark, sh: SH(-3, -3, dark, 0.3) }), m ? at(40, 40, 0.92, m()) : null);
}
// Sealing wax, 80 x 80. color, mark circle|square|triangle|diamond|tick|cross|ask|eye|hat|skull. drip: true for the first drop only
export const waxSeal = (o = {}) => out(80, 80, o.drip ? S('M40 12C50 26 62 34 60 50C58 66 22 66 20 50C18 34 32 26 40 12Z', { f: o.color || PAL.wax, w: 3, sh: SH(5, 5), hi: [4, 4, '#fff', 0.5] }) : waxG(o.color || PAL.wax, o.mark), o, 'a-seal');
const pinG = (x, y, c = PAL.red) => [L(`M${x + 1} ${y + 2}l7 10`, 2.4, '#4A4458'), S(EL(x, y, 8.5), { f: c, w: 2, sh: SH(2, 3), hi: [2, 2, '#fff', 0.75] }), S(EL(x - 1, y - 1.5, 4.5), { f: c, w: 1.3, hi: [1.5, 1.5, '#fff', 0.7] })];
const flame = (x, y, s = 1) => h('g', { class: 'a-flame', style: `transform-box:fill-box;transform-origin:50% 100%` }, at(x, y, s, h('path', { d: 'M0 0C-10 -6 -8 -18 1 -32C3 -22 11 -14 7 -4C5 0 3 1 0 0Z', fill: '#F08A2C' }), h('path', { d: 'M0 -1C-6 -5 -4 -13 1 -22C2 -15 7 -10 4 -3C3 -1 2 0 0 -1Z', fill: '#FFE58A' }), L('M0 0C-10 -6 -8 -18 1 -32C3 -22 11 -14 7 -4C5 0 3 1 0 0Z', 1.4, '#7A3010')));
// A pin, 26 x 30
export const pushPin = (o = {}) => out(26, 30, pinG(12, 11, o.color || '#C9973F'), o, 'a-pin');
export const mark = (kind, o = {}) => out(48, 48, withTint(o.color ? (c) => (c === INK ? o.color : c) : TINT, () => at(24, 24, 1, MARK[kind] ? MARK[kind]() : MARK.ask())), o, 'a-mark');

// ---------- the eight devices, 200 x 160, floor at y 156 ----------
const rope = (d, w = 4) => [L(d, w + 2, INK, { taper: 0 }), L(d, w, '#C9A46A', { taper: 0 })];
const candleBit = (x, y, hh = 16, lit = true) => [S(RC(x - 4, y - hh, 8, hh), { f: '#FBF1D9', w: 1.6 }), lit ? at(x, y - hh, 0.5, flame(0, 0)) : L(`M${x} ${y - hh}c3 -4 -3 -8 1 -12`, 1.4, '#8C8199')];
const poof = (x, y, s = 1) => at(x, y, s, S('M-52 10C-66 -2 -52 -20 -38 -16C-36 -32 -12 -36 -4 -24C6 -38 32 -32 32 -16C48 -22 62 -4 50 8C40 18 -40 20 -52 10Z', { f: '#D9CDB8', w: 2.2, sh: SH(6, 7, '#6B5A7A', 0.4) }));
const TRAP = {
  chandelier: { name: 'The Chandelier', family: 'above', draw(s) {
    const body = [L('M100 58V86', 4), S('M84 86C84 74 116 74 116 86L108 96H92Z', { f: '#D9A648', w: 2.2, hi: [3, 3, '#FFF3C8', 0.7] }), L('M100 92C84 124 46 120 40 98M100 92C116 124 154 120 160 98M100 92C94 112 76 116 70 104M100 92C106 112 124 116 130 104', 5.5, '#8A5A20'), L('M100 92C84 124 46 120 40 98M100 92C116 124 154 120 160 98', 2.4, '#F6C45A'), [40, 70, 130, 160].map((x, i) => [S(`M${x - 9} ${i % 3 ? 104 : 98}h18l-4 7h-10Z`, { f: '#D9A648', w: 1.8 }), candleBit(x, i % 3 ? 104 : 98, 17, s !== 'sprung')]), [52, 76, 100, 124, 148].map((x, i) => S(`M${x} ${[114, 118, 122, 118, 114][i]}l5 9 -5 8 -5 -8Z`, { f: '#CFEFF5', w: 1.6, hi: [2, 2, '#fff', 0.8] }))];
    return s === 'sprung' ? [poof(100, 142, 1.35), rotG(-19, 100, 120, at(0, 22, 1, body)), L('M150 138l12 -8M40 146l-14 -6M166 150l16 2', 2.2), rope('M100 0C102 14 96 22 101 32', 4)] : [rope('M100 0V60', 4), glow(100, 90, 76, '#FFC862', 0.45), body];
  } },
  piano: { name: 'The Grand Piano', family: 'above', draw(s) {
    const body = [L('M54 122L48 138M150 122L156 138M104 122V138', 7), S('M36 96C36 72 60 66 86 68C120 70 124 86 150 86C170 86 174 98 170 108L166 124H40Z', { f: '#3A2B4E', w: 3, sh: SH(8, 7, '#0C0814', 0.55), hi: [5, 5, '#A493C8', 0.6], ht: { a: 20, g: 5, dx: 12, dy: 9 } }), S('M40 70L66 22C98 22 116 44 152 60L164 84C132 82 118 66 88 66C66 64 48 64 40 70Z', { f: '#4B3A66', w: 2.8, hi: [5, 5, '#A493C8', 0.6], sh: SH(6, 6, '#0C0814', 0.5) }), S(RC(34, 104, 80, 14), { f: '#FFF8E6', w: 2 }), L([44, 54, 64, 74, 84, 94, 104].map((x) => `M${x} 104V118`).join(''), 1.2), L([48, 58, 78, 88, 98].map((x) => `M${x} 104V112`).join(''), 4), rotG(-6, 80, 88, S(RC(66, 76, 26, 22), { f: '#FFF8E6', w: 1.6 }), L('M70 82H88M70 87H88M70 92H84', 1))];
    return s === 'sprung' ? [poof(100, 140, 1.5), rotG(13, 100, 110, at(0, 14, 1, body)), [[22, 118, -30], [182, 104, 24], [176, 134, 70], [30, 146, 10]].map(([x, y, r]) => rotG(r, x, y, S(RC(x - 4, y - 10, 8, 20), { f: '#FFF8E6', w: 1.6 }))), L('M152 60c10 -14 0 -20 12 -30M160 66c14 -8 10 -18 22 -20', 2)] : [rope('M100 0V20M100 18L52 68M100 18L152 74', 3.6), body];
  } },
  moose: { name: 'The Stuffed Moose', family: 'above', draw(s) {
    const ant = (k) => S(`M${100 + k * 14} 56C${100 + k * 28} 50 ${100 + k * 34} 44 ${100 + k * 36} 34C${100 + k * 30} 24 ${100 + k * 34} 14 ${100 + k * 40} 12L${100 + k * 48} 26 ${100 + k * 54} 8 ${100 + k * 62} 24 ${100 + k * 74} 10 ${100 + k * 76} 28 ${100 + k * 92} 24C${100 + k * 92} 48 ${100 + k * 62} 66 ${100 + k * 18} 68Z`, { f: '#D9B47A', w: 2.4, sh: SH(4, 5, '#5A3010', 0.45), hi: [3, 3, '#FFF3C8', 0.5], ht: { a: 70, g: 5, dx: 6, dy: 6 } });
    const dead = s === 'sprung', body = [ant(-1), ant(1), S('M76 56C70 48 58 50 54 58C62 66 72 66 78 64ZM124 56C130 48 142 50 146 58C138 66 128 66 122 64Z', { f: '#7A4A2A', w: 2 }), S('M100 46C120 46 128 58 124 78C122 94 134 108 130 124C124 138 76 138 70 124C66 108 78 94 76 78C72 58 80 46 100 46Z', { f: '#8E5A34', w: 3, sh: SH(8, 7, '#2A1208', 0.5), hi: [6, 6, '#D9A06A', 0.5], ht: { a: 60, g: 5, dx: 12, dy: 9 } }), S(EL(87, 122, 4, 5) + EL(113, 122, 4, 5), { f: INK, w: 1 }), L('M82 132C92 138 110 138 120 130', 2), dead ? [L('M82 68l10 10M92 68l-10 10M108 68l10 10M118 68l-10 10', 2.4)] : [eye(87, 73, 7, { lid: 0.3, c: '#8E5A34' }), eye(113, 73, 7, { lid: 0.3, c: '#8E5A34' })], S('M86 138L100 152 114 138 108 134H92Z', { f: PAL.wax, w: 2 })];
    return dead ? [poof(100, 142, 1.4), rotG(-24, 100, 100, at(0, 8, 1, body)), rope('M100 0C96 10 104 18 98 28')] : [rope('M100 0V48'), body];
  } },
  trapdoor: { name: 'The Trapdoor', family: 'below', draw(s) {
    const o = s === 'sprung';
    return [S('M34 156L54 122H146L166 156Z', { f: '#120C1C', w: 3, hi: [0, 0, '#fff', 0], ht: { a: 90, g: 7, c: '#6B5A8C', o: 0.5 } }), o ? [S('M34 156L18 118 40 90 54 122Z', { f: '#8A5A34', w: 2.8, sh: SH(5, 5), in: L('M26 104L46 140', 1.6) }), S('M166 156L184 118 160 90 146 122Z', { f: '#8A5A34', w: 2.8, sh: SH(5, 5), in: L('M174 104L154 140', 1.6) }), h('g', {}, dot(88, 140, 4, '#FFE58A'), dot(102, 140, 4, '#FFE58A'), dot(89, 140, 1.6), dot(103, 140, 1.6)), L('M80 116C76 100 88 94 82 78M100 116C96 96 108 88 102 70M120 116C116 100 128 94 122 78', 2.4)] :
      [S('M34 156L54 122H100V156Z', { f: '#8A5A34', w: 2.8, sh: SH(4, 4), in: L('M44 140H100M50 130H100M70 122L60 156M88 122L84 156', 1.5) }), S('M166 156L146 122H100V156Z', { f: '#7A4C2A', w: 2.8, sh: SH(4, 4), in: L('M156 140H100M150 130H100M130 122L140 156M112 122L116 156', 1.5) }), S(EL(92, 142, 5), { w: 2.2 }), S(EL(108, 142, 5), { w: 2.2 })],
      S(RR(166, 142, 30, 14, 4), { f: '#6E6480', w: 2.4, sh: SH(4, 4) }), L(o ? 'M181 144L196 112' : 'M181 144L170 108', 5, '#4A4458'), S(EL(o ? 196 : 170, 108, 7), { f: PAL.gold, w: 2.2, hi: [2, 2, '#fff', 0.8] }), rotG(4, 60, 98, o ? null : [S('M34 78H96L108 88 96 98H34Z', { f: '#F3E6C8', w: 2.2, sh: SH(3, 3) }), T('CAKE', 66, 81, 13, INK), L('M60 98V124', 3.4, '#5A3626')])];
  } },
  rug: { name: 'The Runaway Rug', family: 'below', draw(s) {
    const pat = [L('M20 142H180M20 152H180', 2.4, '#F6C45A', { taper: 0 }), L('M36 147l8 -5 8 5 -8 5ZM76 147l8 -5 8 5 -8 5ZM116 147l8 -5 8 5 -8 5ZM156 147l8 -5 8 5 -8 5Z', 1.6, '#FFF8E6')];
    return s === 'sprung' ? [S('M22 156C30 130 40 156 52 128C62 100 74 150 86 116C94 86 114 88 116 118C118 146 132 104 142 126C152 146 168 136 178 156Z', { f: '#A83248', w: 3, sh: SH(8, 8, '#3A0A1E', 0.5), hi: [5, 5, '#F09A8A', 0.5], in: [L('M28 152C36 134 44 160 56 134C64 110 76 158 90 122C96 96 110 96 112 122C114 152 134 112 142 134C150 150 166 142 172 154', 3, '#F6C45A', { taper: 0 })], ht: { a: 80, g: 6, dx: 9, dy: 9 } }), L('M22 154l-8 4M22 150l-9 0M178 154l8 4M179 150l9 0', 2.2, '#F6C45A'), L('M150 92l16 -10M156 104l20 -4M52 94l-14 -10', 2.6)] :
      [S('M8 150C40 134 60 150 100 142C140 134 160 146 178 138C190 140 194 146 192 154C150 158 60 158 8 158Z', { f: '#A83248', w: 2.8, sh: SH(4, 5, '#3A0A1E', 0.5), in: pat }), S(EL(180, 138, 15, 17), { f: '#8A2438', w: 2.8 }), L('M180 138c4 -6 -8 -8 -8 2c0 12 18 10 16 -4', 2.2, '#F6C45A'), L('M8 152l-8 -3M8 156l-9 1M9 148l-7 -7', 2.2, '#F6C45A'), S(EL(46, 156, 6) + EL(66, 156, 6) + EL(134, 156, 6) + EL(154, 156, 6), { f: '#C9C2D6', w: 2 }), L('M10 128H-6M20 118H-2M34 126H16', 2.4)];
  } },
  armour: { name: 'The Boxing-Glove Armour', family: 'side', draw(s) {
    const M = '#A9B0C4', q = { f: M, w: 2.6, sh: SH(6, 5, '#2A2A4A', 0.5), hi: [4, 4, '#fff', 0.7] }, out2 = s === 'sprung', gx = out2 ? 168 : 100;
    let sp = 'M58 88'; const n = 7, st = (gx - 74) / n; for (let i = 0; i < n; i++) sp += `L${n1(62 + st * (i + 0.5))} ${i % 2 ? 98 : 76}`; sp += `L${gx - 12} 88`;
    return [S('M30 120L26 152H42L44 122ZM52 122L54 152H70L62 120Z', q), S('M24 76C22 64 66 64 66 76L62 124H28Z', { ...q, ht: { a: 70, g: 5, dx: 9, dy: 5 } }), L('M45 72V122M30 104H60', 1.6), S('M28 76C14 74 12 92 18 106C24 112 32 108 32 100Z', q), S('M28 40C28 26 62 26 62 40V58C62 68 54 72 45 72C36 72 28 68 28 58Z', q), S('M32 44H60V51H32Z', { f: INK, w: 1.4 }), dot(41, 47.5, 1.8, '#FFE58A'), dot(52, 47.5, 1.8, '#FFE58A'), L('M38 58V66M45 58V68M52 58V66', 1.6), S('M44 30C40 12 62 6 74 16C62 16 58 22 50 30Z', { f: PAL.wax, w: 2.2 }), L(sp, 5, INK, { taper: 0 }), L(sp, 2.6, '#E6E2F0', { taper: 0 }),
      S(`M${gx - 14} 72H${gx - 4}V104H${gx - 14}Z`, { f: '#FFF8E6', w: 2.2 }), S(`M${gx - 6} 70C${gx + 6} 56 ${gx + 32} 62 ${gx + 32} 84C${gx + 32} 106 ${gx + 8} 114 ${gx - 6} 106Z`, { f: '#B8324F', w: 3, sh: SH(6, 6, '#4A0A1E', 0.5), hi: [4, 4, '#FFB0B0', 0.65] }), S(`M${gx + 2} 82C${gx + 2} 70 ${gx + 18} 70 ${gx + 18} 80C${gx + 18} 90 ${gx + 8} 92 ${gx + 2} 90Z`, { f: '#C94A60', w: 2.2 }), out2 ? L('M150 44l8 -16M172 40l2 -18M190 48l10 -14M150 124l6 14M176 126l2 16', 3) : null];
  } },
  bookcase: { name: 'The Swinging Bookcase', family: 'side', draw(s) {
    const books = (x, y, w, sd) => { const r = rnd(sd), k = [], cs = ['#8E2F4C', '#3E6B62', '#C98B4E', '#43305C', '#4E6E8C', '#E0C890']; let q = x; while (q < x + w - 5) { const bw = 5 + r() * 6, bh = 20 + r() * 9; if (q + bw > x + w) break; k.push(S(RC(q, y - bh, bw, bh), { f: cs[Math.floor(r() * 6)], w: 1.5, sh: SH(2, 0) })); q += bw; } return k; };
    const kase = [S(RC(56, 14, 92, 142), { f: '#6B3E24', w: 3, sh: SH(6, 4), hi: [3, 3, '#C98B4E', 0.6] }), [22, 66, 110].map((y, i) => [S(RC(64, y, 76, 36), { f: '#22120E', w: 2 }), books(66, y + 36, 72, i * 3 + 5)]), S('M50 14H154L150 4H54Z', { f: '#7E4C2C', w: 2.4 })];
    const o = s === 'sprung';
    return o ? [S(RC(20, 8, 84, 148), { f: '#120C1C', w: 3, ht: { a: 60, g: 7, c: '#6B5A8C', o: 0.5 } }), dot(52, 60, 4, '#FFE58A'), dot(68, 60, 4, '#FFE58A'), S('M104 6L160 22V160L104 154Z', { f: '#6B3E24', w: 3, sh: SH(8, 4), in: [L('M104 50L160 62M104 96L160 104', 5, '#3A1E10', { taper: 0 }), L('M114 20V48M124 26V52M136 28V54M148 30V58M112 62V92M126 66V96M140 68V98M116 106V142M130 110V146M146 112V150', 6, '#C98B4E', { taper: 0 }), L('M119 22V48M130 26V52M142 28V54M119 62V92M133 66V96M123 106V142M138 110V146', 5, '#3E6B62', { taper: 0 })] }), [[172, 148, 16], [186, 138, -24], [30, 150, 6]].map(([x, y, r]) => rotG(r, x, y, S(RC(x - 14, y - 5, 28, 10), { f: '#8E2F4C', w: 2 }), L(`M${x - 11} ${y + 2}H${x + 11}`, 2, '#FFF8E6'))), L('M170 60c14 6 18 20 12 32M176 48c20 8 26 30 18 48', 2.6)] : [kase, S('M138 118L156 106 158 112 142 124Z', { f: PAL.gold, w: 2 }), rotG(14, 146, 40, S('M142 28H162V44H142Z', { f: '#FFF8E6', w: 1.6 }), T('PULL', 152, 32, 7, INK))];
  } },
  cannon: { name: 'The Champagne Cannon', family: 'side', draw(s) {
    const o = s === 'sprung', bottle = [S('M18 84C14 100 18 122 30 126L104 120 140 106C148 104 150 92 142 92L100 84Z', { f: '#2F6B4A', w: 3, sh: SH(7, 8, '#0E2A1E', 0.55), hi: [4, 5, '#BFF3CF', 0.6] }), S('M46 84L48 124 86 121 88 84Z', { f: '#F3E6C8', w: 2.2 }), T('BANG', 67, 95, 10.5, PAL.wax), T('1897', 67, 111, 7, INK), S('M116 87L118 114 142 106C148 104 150 92 142 92Z', { f: PAL.gold, w: 2.2, hi: [3, 3, '#fff', 0.7] })];
    return [rotG(-14, 80, 110, bottle, o ? [S('M146 96C158 84 170 98 164 104C180 100 186 116 170 118C158 124 144 112 146 104Z', { f: '#FFF8E6', w: 2.2 })] : [S('M144 90H160C168 88 168 110 160 108L146 106Z', { f: '#D9B47A', w: 2.4, sh: SH(3, 4) })]), S('M34 130H112L122 146H26Z', { f: '#6B3E24', w: 2.6, sh: SH(5, 4) }), [48, 100].map((x) => [S(EL(x, 142, 14), { f: '#8A5A34', w: 3, hi: [3, 3, '#E0B47A', 0.6] }), L(`M${x - 12} 142H${x + 12}M${x} 130V154`, 2.2), dot(x, 142, 3.4)]), o ? [S('M178 34L194 26 200 40 184 48Z', { f: '#D9B47A', w: 2.4 }), L('M170 46L156 56M172 56L164 66M164 38L150 44', 2.6), [[160, 70, 5], [176, 62, 4], [150, 58, 3], [186, 76, 3.4]].map(([x, y, r]) => S(EL(x, y, r), { f: '#FFF8E6', w: 1.6 }))] : [L('M20 104C6 100 8 84 14 78', 3, '#C9A46A'), at(14, 78, 0.4, flame(0, 0))]];
  } },
};
export const TRAP_IDS = Object.keys(TRAP);
export const TRAP_INFO = Object.fromEntries(TRAP_IDS.map((k) => [k, { name: TRAP[k].name, family: TRAP[k].family }]));
export const trapKey = (n) => TRAP_IDS.find((k) => String(n || '').toLowerCase().includes(k)) || TRAP_IDS.find((k) => TRAP[k].name.toLowerCase() === String(n || '').toLowerCase()) || 'chandelier';
// A trap. state set|sprung|sad (a small, embarrassed effect). flip turns it round (its words stay readable)
export function trap(id, o = {}) {
  const t = TRAP[trapKey(id)], s = o.state === 'sad' ? 'sprung' : o.state || 'set';
  return out(200, 160, h('g', { opacity: o.state === 'sad' ? 0.85 : null, transform: o.state === 'sad' ? 'translate(38 60) scale(.62)' : null }, h('g', { class: 'a-part' }, h('g', { transform: o.flip ? 'translate(200 0) scale(-1 1)' : null }, mirrored(o.flip, () => withFine(o.fine == null ? 1 : o.fine, () => t.draw(s)))))), o, 'a-trap a-' + t.family);
}
export const dustPuff = (o = {}) => out(240, 160, [at(120, 104, 2, poof(0, 0)), L('M30 60L10 44M60 34L50 10M120 26V0M180 34L192 10M210 60L232 46', 5), S('M60 40l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1ZM176 46l4 9 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1Z', { f: PAL.gold, w: 2.4 })], o, 'a-poof');

// ---------- the mansion, 900 x 640 ----------
// x y w h: the room in mansion units. stand: where feet go. plate: middle of the name plate. marks: places for candle tokens
export const ROOMS = {
  bedroom: { name: 'Bedroom', x: 44, y: 100, w: 264, h: 154, plate: 176 }, gallery: { name: 'Gallery', x: 322, y: 100, w: 256, h: 154, plate: 450 }, observatory: { name: 'Observatory', x: 592, y: 100, w: 264, h: 154, plate: 712 },
  library: { name: 'Library', x: 44, y: 268, w: 264, h: 156, plate: 196 }, dining: { name: 'Dining Hall', x: 322, y: 268, w: 256, h: 156, plate: 430 }, conservatory: { name: 'Conservatory', x: 592, y: 268, w: 264, h: 156, plate: 690 },
  cellar: { name: 'Cellar', x: 44, y: 438, w: 399, h: 154, plate: 146 }, kitchen: { name: 'Kitchen', x: 457, y: 438, w: 399, h: 154, plate: 645 },
};
export const ROOM_IDS = Object.keys(ROOMS);
for (const r of Object.values(ROOMS)) { r.stand = { x: r.x + r.w / 2, y: r.y + r.h - 12 }; r.marks = [0, 1, -1, 2, -2, 3].map((k) => ({ x: r.x + r.w / 2 + k * 38, y: r.y + r.h - 6 })); }
export const roomKey = (n) => ROOM_IDS.find((k) => String(n || '').toLowerCase().replace('the ', '').startsWith(k)) || null;
// Every possible door. x, y is the threshold (foot of a door, or the hole in the floor); up and down doors have a ladder of 156 to the room below
export const DOORS = {
  'bedroom-gallery': { x: 315, y: 254, kind: 'side' }, 'gallery-observatory': { x: 585, y: 254, kind: 'side' }, 'library-dining': { x: 315, y: 424, kind: 'side' }, 'dining-conservatory': { x: 585, y: 424, kind: 'side' }, 'cellar-kitchen': { x: 450, y: 592, kind: 'side' },
  'bedroom-library': { x: 84, y: 261, kind: 'down' }, 'gallery-dining': { x: 536, y: 261, kind: 'down' }, 'observatory-conservatory': { x: 820, y: 261, kind: 'spiral' }, 'library-cellar': { x: 262, y: 431, kind: 'down' }, 'dining-cellar': { x: 392, y: 431, kind: 'down' }, 'dining-kitchen': { x: 506, y: 431, kind: 'down' }, 'conservatory-kitchen': { x: 796, y: 431, kind: 'down' },
};
export const doorKey = (a, b) => (DOORS[a + '-' + b] ? a + '-' + b : DOORS[b + '-' + a] ? b + '-' + a : null);
export const FLOOR_PLANS = [['cellar-kitchen', 'gallery-dining'], ['library-dining', 'cellar-kitchen'], ['dining-conservatory', 'cellar-kitchen'], ['library-dining', 'conservatory-kitchen'], ['dining-conservatory', 'library-cellar'], ['library-cellar', 'conservatory-kitchen']]; // closed doors
// The way somebody walks from room a to room b: points in mansion units, in order
export function walkPath(a, b) {
  const A = ROOMS[a], B = ROOMS[b], k = doorKey(a, b), d = DOORS[k]; if (!d) return [A.stand, B.stand];
  if (d.kind === 'side') return [A.stand, { x: d.x, y: d.y - 6 }, B.stand];
  const up = A.y < B.y ? A : B, low = up === A ? B : A, p = [{ x: d.x, y: up.stand.y }, { x: d.x, y: low.stand.y }]; if (up !== A) p.reverse();
  return [A.stand, ...p, B.stand];
}
const floorB = (w, hh, c, dark) => { const y = hh - 26; return [S(`M0 ${hh}L14 ${y}H${w - 14}L${w} ${hh}Z`, { f: c, w: 0, amp: 0 }), h('path', { d: Array.from({ length: Math.round(w / 26) }, (_, i, n = Math.round(w / 26)) => { const u = i / (n - 1); return `M${n1(14 + u * (w - 28))} ${y}L${n1(u * w)} ${hh}`; }).join(''), stroke: C(dark), 'stroke-width': 1.3 }), L(`M14 ${y + 0.5}H${w - 14}`, 2)]; };
const shell = (w, hh, wall, o = {}) => [h('rect', { width: w, height: hh, fill: C(wall) }), o.paper ? h('g', {}, o.paper) : null, fillP(`M0 0L14 8V${hh - 26}L0 ${hh}Z`, INK, 0.28), fillP(`M${w} 0L${w - 14} 8V${hh - 26}L${w} ${hh}Z`, INK, 0.42), fillP(`M0 0L14 8H${w - 14}L${w} 0Z`, INK, 0.5), h('path', { d: hatchD([{ p: [[w - 60, 8], [w - 14, 8], [w - 14, hh - 26], [w - 24, hh - 26]] }], { a: 60, g: 5, w: 1, seed: 4 }) + hatchD([{ p: [[14, 8], [w - 14, 8], [w - 14, 22], [14, 18]] }], { a: 12, g: 4, w: 1, seed: 9 }) + hatchD([{ p: [[w - 40, 8], [w - 14, 8], [w - 14, hh - 26], [w - 20, hh - 60]] }], { a: -48, g: 5.5, w: 1, seed: 14 }) + hatchD([{ p: [[14, 8], [44, 8], [20, 52], [14, 70]] }], { a: 58, g: 5, w: 1, seed: 21 }) + hatchD([{ p: [[14, hh - 44], [60, hh - 26], [14, hh - 26]] }], { a: 8, g: 4, w: 1, seed: 23 }), fill: C(INK), opacity: 0.62 }), o.dado ? [fillP(RC(14, hh - 50, w - 28, 24), o.dado), L(`M14 ${hh - 50}H${w - 14}`, 2)] : null, L(`M14 8V${hh - 26}M${w - 14} 8V${hh - 26}M14 8H${w - 14}`, 1.7), floorB(w, hh, o.floor || '#8A5A3A', o.line || '#4A2A1A')];
const smallHeirloom = (x, y, w, hh, bg, who, tilt = 0) => { const p = nid('k'), [cx, cy, cw] = REL[who].crop, s = (w * 1.15) / cw; return rotG(tilt, x + w / 2, y + hh / 2, h('clipPath', { id: p }, h('rect', { x, y, width: w, height: hh })), h('g', { 'clip-path': `url(#${p})` }, fillP(RC(x, y, w, hh), bg), at(x - cx * s - w * 0.07, y - cy * s, s, withFine(0, () => REL[who].draw({ look: [0, 0] })))), S(RC(x - 5, y - 5, w + 10, hh + 10) + `M${x} ${y}v${hh}h${w}v${-hh}Z`, { f: '#D9A648', w: 1.8, sh: SH(2, 2), hi: [1.5, 1.5, '#FFF0BE', 0.8] })); };
const moonWindow = (x, y, w, hh) => [S(`M${x} ${y + hh}V${y + w * 0.4}C${x} ${y - w * 0.12} ${x + w} ${y - w * 0.12} ${x + w} ${y + w * 0.4}V${y + hh}Z`, { f: '#2E3A78', w: 4, in: [glow(x + w * 0.4, y + hh * 0.35, w * 0.7, '#DCE6FF', 0.9), h('circle', { cx: x + w * 0.4, cy: y + hh * 0.36, r: w * 0.17, fill: C('#F4F2DC') })] }), L(`M${x + w / 2} ${y}V${y + hh}M${x} ${y + hh * 0.55}H${x + w}`, 2.6), S(RC(x - 5, y + hh, w + 10, 5), { f: '#C9C2D6', w: 1.8 })];
const DRAW = {
  bedroom(w, hh) {
    let st = ''; for (let x = 24; x < w - 10; x += 22) st += RC(x, 8, 9, hh - 34);
    const col = '#5E7AA8', cur = { f: col, w: 2.4, sh: SH(5, 3, '#1E2A50', 0.5), hi: [3, 3, '#C2D6F0', 0.5], ht: { a: 86, g: 5, dx: 6, dy: 0 } };
    return [shell(w, hh, '#7F9CC4', { paper: [fillP(st, '#93AFD4'), T('Z', 72, 34, 12, '#5E7AA8')], floor: '#8E6A50' }), moonWindow(66, 46, 34, 56),
      S(RC(118, 84, 104, 48), { f: '#5A3626', w: 2.6 }), S('M120 70C120 60 142 60 144 72V92H120Z', { f: '#FFF8E6', w: 2, sh: SH(3, 3, '#8FA8E0') }), S('M118 92C140 80 196 80 222 88V124C190 130 150 130 118 124Z', { f: '#C9D9EE', w: 2.4, sh: SH(5, 6, '#4A5A8E', 0.5), in: [L('M134 82L126 128M160 80L156 130M188 80L188 130M212 84L216 128', 1.5), L('M118 100C150 94 190 94 224 100M118 114C150 110 190 110 224 114', 1.5)] }), S('M184 78C176 70 188 64 192 70C196 62 208 66 204 74C212 80 206 92 194 92C182 92 178 84 184 78Z', { f: '#A8703C', w: 1.8 }), dot(191, 78, 1.6), dot(199, 78, 1.6), L('M192 84c2 2 4 2 6 0', 1.2),
      S(RC(112, 22, 8, 114), { f: '#6B3E24', w: 2 }), S(RC(222, 22, 8, 114), { f: '#6B3E24', w: 2 }), S('M104 14H238L232 36C222 44 214 32 204 40C194 48 186 34 176 40C166 48 158 34 148 40C138 48 128 34 118 42L110 34Z', { ...cur, ht: { a: 86, g: 7, dx: 0, dy: 6 } }), S('M110 38C126 60 128 90 112 114L106 112V38Z', cur), S('M232 38C216 60 214 90 230 114L236 112V38Z', cur), S('M150 134h16v8c-2 6 -14 6 -16 0ZM166 135c7 0 7 7 0 7', { f: '#FFF8E6', w: 1.8 })];
  },
  gallery(w, hh) {
    return [shell(w, hh, '#7E2F48', { paper: damask(10, 14, w - 20, hh - 60, '#9A4560', 26, 1.6), dado: '#5A2036', floor: '#9A6A44' }), smallHeirloom(38, 48, 40, 48, '#4E6E8C', 'crispin', -5), smallHeirloom(92, 36, 30, 36, '#6B8F6A', 'prudence', 4), smallHeirloom(136, 34, 52, 64, '#A8703C', 'reggie', 2), smallHeirloom(204, 50, 32, 38, '#5A4A86', 'ignatius', -7),
      S('M88 146L94 106H122L128 146Z', { f: '#E6DCC8', w: 2.2, sh: SH(5, 0, '#4A3A5A') }), S('M92 106C94 100 102 102 101 96C94 92 92 78 100 72C108 66 122 70 122 82C122 90 118 94 117 98C118 102 126 100 127 106Z', { f: '#F3ECDC', w: 2, sh: SH(4, 3, '#4A3A5A') }), L('M97 79h7M111 79h6M106 80l-2 8h4M102 92c3 -2 6 -2 9 0', 1.5), S(RC(95, 116, 26, 12), { f: '#D9A648', w: 1.6 }), T('ME', 108, 118.5, 7.5, INK)];
  },
  observatory(w, hh) {
    const st = []; const r = rnd(12); for (let i = 0; i < 26; i++) { const x = 20 + r() * (w - 40), y = 34 + r() * 70; st.push(dot(x, y, n1(1 + r() * 1.3), '#F6E9C0')); }
    return [shell(w, hh, '#26356E', { paper: [st, L('M150 46L176 38 196 52 220 44M176 38L170 62 196 52', 1.2, '#8FA8E0')], floor: '#5E6A94', line: '#26305C' }), S('M40 128V68C40 34 118 34 118 68V128Z', { f: '#16204E', w: 3.4, in: [glow(76, 70, 46, '#E8EEFF', 0.95), h('circle', { cx: 76, cy: 70, r: 15, fill: C('#F8F4DC') }), dot(80, 66, 2.5, '#D9D2B0'), dot(72, 75, 2, '#D9D2B0'), dot(104, 58, 1.8, '#fff'), dot(54, 100, 1.6, '#fff')] }), L('M79 42V128M40 88H118', 2.2),
      L('M168 100L146 142M168 100L194 142M168 100L170 144', 4.4, INK), L('M168 100L146 142M168 100L194 142', 1.8, '#C98B4E'), rotG(-28, 168, 94, S(RC(150, 84, 58, 20), { f: '#C9973F', w: 2.6, sh: SH(4, 6, '#5A3010', 0.55), hi: [3, 4, '#FFF0BE', 0.8] }), S(RC(104, 80, 50, 28), { f: '#D9A648', w: 2.6, sh: SH(4, 8, '#5A3010', 0.55), hi: [3, 5, '#FFF0BE', 0.8] }), S(RC(98, 77, 8, 34), { f: '#8A5A20', w: 2.2 }), S(RC(206, 89, 14, 10), { f: '#8A5A20', w: 2 })), S(EL(168, 100, 6), { f: '#8A5A20', w: 2 }),
      S('M214 134L222 108H238L244 134Z', { f: '#7A4C2A', w: 2 }), S(EL(230, 96, 13), { f: '#4E8C9A', w: 2.2, hi: [4, 4, '#fff', 0.6], in: [S('M222 88c6 -4 10 2 8 8s-10 6 -10 0Z', { f: '#9DB86A', w: 1 })] })];
  },
  library(w, hh) {
    const r = rnd(33), cs = ['#8E2F4C', '#C98B4E', '#E0C890', '#43305C', '#B8443A', '#6E8C5A', '#4E6E8C'], shelf = (x, y, sw) => { const k = []; let q = x + 2; while (q < x + sw - 6) { const bw = 6 + r() * 6, bh = 18 + r() * 9, lean = r() < 0.1; if (q + bw > x + sw - 1) break; if (r() < 0.07) { q += 9; continue; } k.push(rotG(lean ? 8 : 0, q, y, S(RC(q, y - bh, bw, bh), { f: cs[Math.floor(r() * 7)], w: 1.4, amp: 0.4 }), h('path', { d: `M${n1(q + 1)} ${n1(y - bh + 5)}h${n1(bw - 2)}`, stroke: C('#F6C45A'), 'stroke-width': 1.3 }))); q += bw + (lean ? 4 : 0.4); } return k; };
    const kase = (x, sw) => [S(RC(x, 32, sw, 100), { f: '#3E2416', w: 2.6 }), [62, 95, 128].map((y) => [h('rect', { x: x + 4, y: y - 27, width: sw - 8, height: 27, fill: C('#1E1410') }), shelf(x + 4, y, sw - 8), S(RC(x + 2, y, sw - 4, 4), { f: '#7A4C2A', w: 1.5 })])];
    return [shell(w, hh, '#2F5D46', { paper: damask(10, 14, w - 20, 60, '#44785C', 24, 1.5), floor: '#7A4C32' }), kase(72, 100), kase(176, 66),
      S('M120 146V112C120 98 160 98 160 112V146Z', { f: '#A83248', w: 2.6, sh: SH(6, 4, '#3A0A1E', 0.5), hi: [4, 4, '#F09A8A', 0.45], ht: { a: 60, g: 5, dx: 8, dy: 5 } }), S('M112 146V124C112 116 124 116 124 124V134H156V124C156 116 168 116 168 124V146Z', { f: '#B8443A', w: 2.6, sh: SH(4, 4, '#3A0A1E', 0.5) }), rotG(-12, 140, 130, S('M126 128L140 132 154 128V120L140 124 126 120Z', { f: '#FFF8E6', w: 1.8 }))];
  },
  dining(w, hh) {
    let st = ''; for (let x = 20; x < w - 14; x += 30) st += RC(x, 8, 15, hh - 34);
    const wine = (x, y) => S(`M${x - 4} ${y - 14}C${x - 5} ${y - 6} ${x + 5} ${y - 6} ${x + 4} ${y - 14}ZM${x - 0.8} ${y - 8}h1.6v7h3v1.5h-7.6v-1.5h3Z`, { f: '#D9566A', w: 1.2 });
    return [shell(w, hh, '#8E3E2E', { paper: [fillP(st, '#A04C38'), damask(12, 20, w - 24, 80, '#B8604A', 30, 1.4)], dado: '#5E2A20', floor: '#7A4630' }), smallHeirloom(104, 40, 40, 38, '#3E6B62', 'hortensia', 0),
      [58, 188].map((x) => [S(`M${x - 3} 74h6v12h-6Z`, { f: '#C9973F', w: 1.6 }), candleBit(x, 74, 14), glow(x, 58, 34, '#FFD37A', 0.6)]),
      S('M42 138V96C42 88 58 88 58 96V138ZM190 138V96C190 88 206 88 206 96V138Z', { f: '#5A2A1E', w: 2.4, ht: { a: 80, g: 4, dx: 5, dy: 0 } }), S('M50 112H198L204 122C202 138 196 134 190 126C180 142 170 126 160 126C150 142 140 126 126 126C112 142 104 126 92 126C84 142 72 126 60 126C54 136 46 138 44 122Z', { f: '#FFF8E6', w: 2.6, sh: SH(3, 6, '#8C7A9A', 0.5) }), L('M60 128V148M190 128V148', 5),
      S('M104 110C104 78 146 78 146 110Z', { f: '#6B3420', w: 2.6, sh: SH(6, 4, '#200A08', 0.5) }), S('M104 96C108 76 142 76 146 96C140 104 138 92 132 98C126 106 122 92 116 98C110 104 108 98 104 96Z', { f: '#FFF8E6', w: 2 }), S('M120 80C118 72 126 70 127 78Z', { f: '#D6363E', w: 1.5 }), L('M125 80c8 -6 12 -4 13 0', 2.4, '#4E8C4A'), S(EL(125, 111, 28, 4), { f: '#C9C2D6', w: 1.8 }), wine(72, 112), wine(174, 112), candleBit(90, 112, 18), candleBit(160, 112, 18), glow(125, 96, 88, '#FFC862', 0.45)];
  },
  conservatory(w, hh) {
    const leaf = (x, y, a, s, c = '#4E9A5A') => rotG(a, x, y, at(x, y, s, S('M0 0C-22 -18 -22 -50 0 -78C22 -50 22 -18 0 0Z', { f: c, w: 2.6, sh: SH(6, 4, '#0E3A2A', 0.45), hi: [4, 4, '#D9F0A8', 0.5] }), L('M0 0V-68M0 -20L-12 -34M0 -20L12 -34M0 -38L-11 -52M0 -38L11 -52', 1.5)));
    const pot = (x, y, s = 1) => at(x, y, s, S('M-18 -26H18L13 0H-13Z', { f: '#C9694A', w: 2.4, sh: SH(6, 0, '#4A1A10', 0.5) }), S(RC(-21, -33, 42, 9), { f: '#D97A56', w: 2.2, sh: SH(6, 0) }));
    return [shell(w, hh, '#A9CDB4', { paper: [h('rect', { x: 14, y: 8, width: w - 28, height: hh - 34, fill: C('#86B7A8') }), glow(60, 40, 90, '#F0FFF0', 0.55), L('M44 24l-8 22M88 18l-8 22M130 30l-8 22M176 20l-8 22M210 34l-8 22M64 66l-6 18M150 74l-6 18M196 80l-6 18', 1.6, '#DFF3EA')], floor: '#B9BCA0', line: '#6E7A64' }), L([48, 90, 132, 174, 216].map((x) => `M${x} 8V${hh - 26}`).join('') + `M14 54H${w - 14}M14 96H${w - 14}`, 3.2, '#3E6B5A', { taper: 0 }),
      leaf(56, 122, -44, 0.95, '#3E8A5A'), leaf(58, 120, 30, 1.0, '#5EAA62'), leaf(56, 122, -6, 1.12), pot(56, 144, 1.05), leaf(112, 126, -60, 0.6, '#5EAA62'), leaf(112, 126, 50, 0.7, '#3E8A5A'), leaf(112, 126, -14, 0.75), pot(112, 146, 0.7),
      // A plant with an appetite
      L('M176 124C168 100 186 90 178 68', 6, '#2F6B4A'), S('M150 62C146 36 176 28 200 44C196 50 186 56 180 58C190 58 200 60 206 64C194 84 156 84 150 62Z', { f: '#B8446A', w: 2.8, sh: SH(5, 6, '#4A0A2E', 0.5), hi: [4, 4, '#FFB0C8', 0.6] }), S('M198 45l-6 8 -4 -5 -4 8 -4 -4M205 64l-8 -7 -3 6 -7 -6 -2 6', { w: 1.6, f: '#FFF8E6' }), dot(166, 50, 3), leaf(178, 120, -64, 0.5), leaf(178, 120, 66, 0.55, '#5EAA62'), pot(178, 146, 0.95), S('M170 122h18v9h-18Z', { f: '#FFF8E6', w: 1.4 }), T('NO', 179, 123, 6, INK)];
  },
  cellar(w, hh) {
    let br = ''; const r = rnd(5); for (let j = 0; j < 6; j++) for (let i = -1; i < 11; i++) { const x = 14 + i * 40 + (j % 2) * 20 + r() * 3, y = 10 + j * 20; if (x > 12 && x < w - 50) br += RR(n1(x), y, 36, 17, 4); }
    const barrel = (x, y, s = 1) => at(x, y, s, S(EL(0, -24, 27, 25), { f: '#8E5A34', w: 3, sh: SH(6, 6, '#2A1208', 0.5), hi: [4, 4, '#D9A06A', 0.5] }), S(EL(0, -24, 20, 18), { f: '#A86C3E', w: 1.8, in: L('M-12 -46V0M-4 -46V0M5 -46V0M13 -46V0', 1.3) }), S(EL(0, -16, 3.4), { f: '#2B1A12', w: 1.3 }));
    return [shell(w, hh, '#4C5268', { paper: [h('path', { d: br, fill: C('#5E6680'), stroke: C('#343A50'), 'stroke-width': 1.6 })], floor: '#5A5E70', line: '#343A50' }), S('M20 128V70C20 44 78 44 78 70V128Z', { f: '#2A2E40', w: 3, ht: { a: 60, g: 5, c: '#8C93AC', o: 0.35 } }), [0, 1, 2].map((j) => [L(`M24 ${76 + j * 18}H74`, 2.4, '#8A5A34'), [30, 42, 54, 66].map((x) => S(EL(x, 72 + j * 18, 5), { f: ['#2F6B4A', '#5A2A44', '#2F6B4A'][j], w: 1.5, hi: [1.5, 1.5, '#fff', 0.6] }))]),
      barrel(112, 146), barrel(168, 146), barrel(140, 104), S('M150 86h22v11h-22Z', { f: '#FFF8E6', w: 1.4 }), T('MINE', 161, 88, 6.5, INK), barrel(290, 146, 1.05), candleBit(290, 96, 13), glow(290, 80, 52, '#FFC862', 0.5),
      L('M268 8C272 40 266 46 270 58', 1.4, '#E6E2F0'), L('M262 60l-10 -8M262 64l-12 0M262 68l-10 8M278 60l10 -8M278 64l12 0M278 68l10 8', 1.8), S(EL(270, 65, 10, 9), { f: '#2B2230', w: 2 }), eye(266, 63, 3.6, { lid: 0 }), eye(274, 63, 3.6, { lid: 0 }), L('M385 8L346 8M385 8L385 44M385 8L356 32M352 9C356 18 372 26 384 38M364 8C368 14 376 20 384 24', 1.3, '#C9C2D6')];
  },
  kitchen(w, hh) {
    let ti = ''; for (let j = 0; j < 4; j++) for (let i = 0; i < 24; i++) if ((i + j) % 2) ti += RC(14 + i * 15.5, 66 + j * 15, 15.5, 15);
    const pan = (x, y, r2) => [L(`M${x} 26V${y - r2 - 12}`, 1.6), L(`M${x} ${y - r2 - 14}V${y - r2}`, 4.4), S(EL(x, y, r2), { f: '#C9693A', w: 2.4, sh: SH(4, 4, '#4A1A08', 0.5), hi: [3, 3, '#FFD9A8', 0.75] }), L(EL(x, y, r2 - 4), 1.2, '#7A3010')];
    return [shell(w, hh, '#D98A5E', { paper: [fillP(RC(14, 66, w - 28, 62), '#F0D9B4'), fillP(ti, '#C9694A'), L(`M14 66H${w - 14}`, 2)], floor: '#A8785A', line: '#5E3A28' }), L('M96 26H240', 4.4, INK), pan(112, 58, 14), pan(146, 52, 10), pan(222, 60, 15),
      S('M262 8H336L346 58H252Z', { f: '#B85A3C', w: 2.6, sh: SH(8, 0), ht: { a: 80, g: 7, dx: 12, dy: 0 } }), S(RC(250, 78, 98, 62), { f: '#3A3448', w: 3, sh: SH(6, 6, '#0C0814', 0.6), hi: [4, 4, '#8C86A8', 0.5] }), S(RC(244, 72, 110, 9), { f: '#4E4860', w: 2.4 }), S(RC(260, 94, 42, 34), { f: '#1C1524', w: 2.2, in: [glow(281, 120, 30, '#FF9A3C', 1), at(274, 128, 0.6, flame(0, 0)), at(286, 128, 0.7, flame(0, 0))] }), L('M274 94V128M288 94V128', 2), S(RC(310, 94, 30, 20), { f: '#2B2438', w: 1.8 }), dot(325, 122, 3, '#D9A648'),
      S('M264 72V52H300V72Z', { f: '#A9B0C4', w: 2.4, sh: SH(5, 4), hi: [3, 3, '#fff', 0.7] }), L('M260 53H304', 3.4), L('M276 46c-6 -10 6 -12 0 -22M288 46c-6 -10 6 -12 0 -22', 2.2, '#FFF3DC'),
      S('M176 72h22c4 -12 -8 -12 -6 -20h-10c2 8 -10 8 -6 20Z', { f: '#6E8C5A', w: 0, fo: 0 }), S(RC(84, 104, 132, 9), { f: '#C98B4E', w: 2.4 }), L('M94 113V146M206 113V146', 5.5), S('M100 104C100 90 136 90 138 104Z', { f: '#E0B47A', w: 2.2, sh: SH(4, 3) }), L('M110 97l4 -5M120 95l4 -5', 1.6), S('M164 104V88C164 84 184 84 184 88V104Z', { f: '#F3E6C8', w: 2, sh: SH(4, 0) }), T('RAT', 174, 91, 6, INK), S('M190 104c0 -10 14 -10 16 -2l8 -3', { f: '#C9C2D6', w: 2 })];
  },
};
const VG = { side(o) { // doorway in a wall, foot at 0,0
  if (o.closed) return [S('M-25 2V-62C-25 -96 25 -96 25 -62V2Z', { f: '#8E5240', w: 3.4, in: [h('path', { d: Array.from({ length: 8 }, (_, j) => Array.from({ length: 5 }, (_, i) => RC(-32 + i * 15 + (j % 2) * 7, -88 + j * 11.4, 13, 9.4)).join('')).join(''), fill: C('#B06A50'), stroke: C('#5A2E24'), 'stroke-width': 1 })], sh: SH(6, 0), ht: { a: 50, g: 6, dx: 9, dy: 0 } }), S('M-29 -34L27 -58 30 -50 -26 -26Z', { f: '#A87848', w: 2.2 }), S('M-28 -56L30 -32 27 -24 -30 -48Z', { f: '#B98A58', w: 2.2 }), dot(-20, -33, 1.8), dot(20, -50, 1.8), dot(-20, -50, 1.8), dot(20, -33, 1.8)];
  return [S('M-29 2V-62C-29 -102 29 -102 29 -62V2Z', { f: '#C9A46A', w: 3, sh: SH(4, 0), hi: [3, 3, '#FFF0BE', 0.7] }), S('M-22 2V-60C-22 -92 22 -92 22 -60V2Z', { f: '#F0B04A', w: 2.4, in: [glow(0, -34, 52, '#FFF3C0', 1)] }), h('g', { class: 'a-doorlight', opacity: 0 }, glow(0, -40, 74, '#FFE9A0', 1)), S('M22 2V-60C22 -74 15 -82 7 -84L6 -66V8Z', { f: '#6B3E24', w: 2.4, sh: SH(4, 0), in: L('M11 -70V-40H18V-64ZM11 -30V-4H18V-30Z', 1.4) }), dot(10, -36, 2.4, '#F6C45A'), S('M-29 2L-34 8H34L29 2Z', { f: '#A87848', w: 2 })];
}, down(o) { // hole in the floor beam, middle at 0,0, ladder to the room below
  if (o.closed) return [S(RC(-28, -8, 56, 17), { f: '#B06A50', w: 3, in: h('path', { d: 'M-28 0H28M-14 -8V0M4 -8V0M20 -8V0M-22 0V9M-6 0V9M12 0V9', stroke: C('#5A2E24'), 'stroke-width': 1.6 }) }), S('M-34 6L30 14 29 22 -35 14Z', { f: '#A87848', w: 2.2 }), S('M-32 20L32 8 33 15 -31 28Z', { f: '#B98A58', w: 2.2 }), dot(-26, 12, 1.7), dot(24, 16, 1.7), dot(-24, 22, 1.7), dot(26, 13, 1.7), L('M-14 26V44M14 24V38M-14 34H4', 4.4, INK), L('M-14 26V43M14 24V37', 2, '#A87848')];
  const rungs = []; for (let y = 14; y < 158; y += 17) rungs.push(S(RC(-15, y, 30, 5), { f: '#D9A66A', w: 1.7, sh: SH(0, 2) }));
  return [h('rect', { x: -24, y: -8, width: 48, height: 17, fill: C('#120C1C') }), glow(0, 0, 32, '#FFC862', 0.75, 14), rungs, S(RC(-19, -24, 6, 182), { f: '#C98B4E', w: 2, sh: SH(2, 0) }), S(RC(13, -24, 6, 182), { f: '#C98B4E', w: 2, sh: SH(2, 0) }), h('g', { class: 'a-doorlight', opacity: 0 }, glow(0, 40, 74, '#FFE9A0', 1, 110)), L('M-25 -9V10M25 -9V10', 4)];
}, spiral(o) { // iron spiral stair
  if (o.closed) return VG.down(o); const back = [], front = [], rail = (d) => [L(d, 4.6, INK, { taper: 0 }), L(d, 2, '#D9A648', { taper: 0 })];
  for (let i = 0; i < 4; i++) { // each turn: a dark flight behind the pole, a pale one in front
    const y = 152 - i * 40, y2 = y - 20;
    if (i < 3) back.push(S(`M30 ${y2 - 5}C14 ${y2 + 2} -14 ${y2 - 10} -30 ${y2 - 25}V${y2 - 14}C-14 ${y2 + 1} 14 ${y2 + 13} 30 ${y2 + 6}Z`, { f: '#4E5680', w: 2 }));
    front.push(S(`M-30 ${y - 5}C-14 ${y + 2} 14 ${y - 10} 30 ${y2 - 5}V${y2 + 6}C14 ${y + 1} -14 ${y + 13} -30 ${y + 6}Z`, { f: '#C3CBE6', w: 2.4, sh: SH(0, 4) }), L([[-20, -3], [-8, -4], [4, -7], [16, -13], [26, -20]].map(([x, q]) => `M${x} ${y + q}V${y + q + 10}M${x} ${y + q}V${y + q - 17}`).join(''), 1.7), rail(`M-30 ${y - 22}C-14 ${y - 15} 14 ${y - 27} 30 ${y2 - 22}`));
  }
  return [h('rect', { x: -31, y: -8, width: 62, height: 17, fill: C('#120C1C') }), glow(0, 0, 36, '#FFC862', 0.7, 14), back, S(RC(-4, -26, 8, 184), { f: '#8C93B4', w: 2.2, sh: SH(3, 0), hi: [2, 0, '#fff', 0.5] }), front, S(EL(0, -29, 6), { f: '#F6C45A', w: 1.8 }), h('g', { class: 'a-doorlight', opacity: 0 }, glow(0, 40, 74, '#FFE9A0', 1, 110)), L('M-32 -9V10M32 -9V10', 4)];
} };
const plateG = (text, x, y, s = 17, lit) => { const { w } = letterD(text, { weight: 18, spacing: 9 }), W = w * s / 100 + 26; return at(x, y, 1, L(`M${-W / 2 + 14} -12V2M${W / 2 - 14} -12V2`, 2, '#5A3010'), S(RR(-W / 2, 0, W, s + 14, 5), { f: lit ? '#F6D27A' : '#D9A648', w: 2.4, sh: SH(3, 3, '#5A3010', 0.55), hi: [2, 2, '#FFF6D0', 0.9] }), dot(-W / 2 + 6, s / 2 + 7, 1.7, '#5A3010'), dot(W / 2 - 6, s / 2 + 7, 1.7, '#5A3010'), T(text, 0, 7, s, '#1C1524', { weight: 18, spacing: 9, jitter: 0.5 })); };
// An engraved brass name plate. text, size (height of the capitals)
export function brassPlate(text, o = {}) { const s = o.size || 17, W = letterD(text, { weight: 18, spacing: 9 }).w * s / 100 + 34; return out(n1(W), s + 22, plateG(text, W / 2, 4, s, o.lit), o, 'a-plate'); }
// One room by itself. light 'full' | 'moon'; plate false leaves the name out. Used for phone buttons, cards and the replay
export function roomPicture(id, o = {}) {
  const k = roomKey(id) || 'dining', r = ROOMS[k], p = nid('r'), wide = r.w > 300 && o.crop !== false, W = wide ? 264 : r.w, dx = wide ? (k === 'cellar' ? -62 : -110) : 0;
  const draw = () => withFine(o.fine == null ? 1 : o.fine, () => [h('clipPath', { id: p }, h('rect', { width: W, height: r.h })), h('g', { 'clip-path': `url(#${p})` }, at(dx, 0, 1, DRAW[k](r.w, r.h))), L(RC(0, 0, W, r.h), 4.5)]);
  return out(W, r.h, [o.light === 'moon' ? withTint(MOONLIT, draw) : draw(), o.plate ? plateG(r.name, W / 2, r.h - 34, o.plateSize || 19) : null], o, 'a-roompic');
}
function roofG() {
  const sl = (x1, x2, y1, y2, k) => { let d = ''; const r = rnd(k); for (let j = 0, y = y1; y < y2; y += 12, j++) for (let x = x1 - 10 + (j % 2) * 9; x < x2 + 10; x += 18) d += `M${n1(x)} ${y}c1 ${n1(11 + r() * 3)} 17 ${n1(11 + r() * 3)} 18 0`; return h('path', { d, fill: 'none', stroke: C(INK), 'stroke-width': 1.7 }); };
  const chim = (x, y, hh, smoke) => [S(RC(x, y, 30, hh), { f: '#8E5240', w: 3, sh: SH(8, 0), in: h('path', { d: Array.from({ length: Math.ceil(hh / 9) }, (_, j) => `M${x} ${y + j * 9}h30M${x + 8 + (j % 2) * 9} ${y + j * 9}v9M${x + 24 - (j % 2) * 4} ${y + j * 9}v9`).join(''), stroke: C('#4A241C'), 'stroke-width': 1.3 }) }), S(RC(x - 4, y - 7, 38, 9), { f: '#A86450', w: 2.4 }), S(`M${x + 4} ${y - 7}v-12h8v12ZM${x + 18} ${y - 7}v-9h8v9Z`, { f: '#C9694A', w: 2 }), smoke ? L(`M${x + 8} ${y - 22}c-12 -14 14 -18 2 -34c-8 -12 8 -14 6 -22`, 4, '#6B6488', { o: 0.8 }) : null];
  return [chim(70, 24, 60, false), chim(486, 6, 60, false), S('M8 98L64 44H596L620 98Z', { f: '#4E4672', w: 3.6, sh: SH(10, 8, '#120C24', 0.5), hi: [0, 5, '#A9A2D0', 0.5], in: sl(8, 620, 50, 100, 2) }),
    // The middle gable, with the family crest
    S('M246 98L322 8 398 98Z', { f: '#6A5A88', w: 3.4, in: [L('M270 98V60M290 98V40M310 98V20M334 98V20M354 98V40M374 98V60', 1.5)], sh: SH(9, 0) }), L('M238 102L322 4 406 102', 8, INK, { taper: 0 }), L('M238 101L322 3 406 101', 4, '#C9A46A', { taper: 0 }), S(EL(322, 62, 22, 23), { f: '#D9A648', w: 2.6, sh: SH(4, 4) , hi: [3, 3, '#FFF3C8', 0.8] }), S(EL(322, 62, 16, 17), { f: '#7E2F48', w: 1.8 }), at(322, 65, 0.62, S('M-12 6L-14 -16H14L12 6H22C20 14 -20 14 -22 6Z', { f: '#F6C45A', w: 2.6 })),
    // The dome, with a telescope that does not only look at stars
    S('M612 98C612 -6 836 -6 836 98Z', { f: '#5E7AA8', w: 3.6, sh: SH(16, 8, '#141C44', 0.5), hi: [8, 7, '#D6E4FF', 0.55], in: [L('M724 20V98M676 28C654 50 648 76 648 98M772 28C794 50 800 76 800 98M700 21C688 46 684 76 684 98M748 21C760 46 764 76 764 98', 1.8)], ht: { a: 60, g: 7, dx: 22, dy: 10 } }), S('M694 96V52C698 34 722 34 726 52V96Z', { f: '#1C2450', w: 2.6 }), rotG(-32, 712, 62, S(RC(656, 54, 66, 18), { f: '#D9A648', w: 2.6, sh: SH(4, 6, '#5A3010', 0.5), hi: [3, 3, '#FFF3C8', 0.8] }), S(RC(648, 50, 10, 26), { f: '#8A5A20', w: 2.2 })), S('M718 14C716 4 732 4 730 14Z', { f: '#D9A648', w: 2.2 }), L('M724 6V-8', 2.6),
    S(RC(14, 96, 872, 7), { f: '#8E86A8', w: 2.6 }), [30, 852].map((x) => S(`M${x - 6} 96C${x - 8} 80 ${x + 22} 80 ${x + 20} 96Z`, { f: '#8E86A8', w: 2.4, sh: SH(4, 3) }))];
}
// The whole house, 900 x 640, always the same scale as the table. plan 0-5 (or closed: list of door keys), light 'full'|'moon'
// Groups to animate: [data-room] .a-veil (night over one room), .a-warm (candlelight), [data-door] .a-doorlight
export function mansion(o = {}) {
  const closed = o.closed || FLOOR_PLANS[o.plan || 0], stone = '#7E7898';
  const draw = () => {
    const base = [roofG(), S('M22 98H878V640H22Z', { f: '#6A6488', w: 0 })];
    const walls = [S(RC(28, 100, 844, 494) + ROOM_IDS.map((k) => { const r = ROOMS[k]; return `M${r.x} ${r.y}v${r.h}h${r.w}v${-r.h}Z`; }).join(''), { f: stone, w: 3, amp: 0.5, ht: [{ a: 52, g: 4.5, w: 1.3, o: 0.8 }], heavy: 0.2 })];
    const fc = nid('f'), found = [S(RC(20, 592, 860, 50), { f: '#5A5472', w: 0, amp: 0 }), h('clipPath', { id: fc }, h('rect', { x: 20, y: 592, width: 860, height: 50 })), h('path', { 'clip-path': `url(#${fc})`, d: Array.from({ length: 3 }, (_, j) => Array.from({ length: 20 }, (_, i) => RR(22 + i * 45 - (j % 2) * 20, 595 + j * 15, 41, 12, 4)).join('')).join(''), fill: C('#6E688A'), stroke: C(INK), 'stroke-width': 1.7 }), L(RC(20, 592, 860, 50), 3)];
    const rooms = ROOM_IDS.map((k) => { const r = ROOMS[k], c = nid('m'); return h('g', { 'data-room': k, transform: `translate(${r.x} ${r.y})` }, h('clipPath', { id: c }, h('rect', { width: r.w, height: r.h })), h('g', { 'clip-path': `url(#${c})` }, DRAW[k](r.w, r.h), h('g', { class: 'a-warm', opacity: 0 }, glow(r.w / 2, r.h * 0.6, r.w * 0.62, '#FFC862', 0.55)), h('rect', { class: 'a-veil', width: r.w, height: r.h, fill: '#2A3A8E', opacity: 0, style: 'mix-blend-mode:multiply' }))); });
    const doors = Object.entries(DOORS).map(([k, d]) => h('g', { 'data-door': k, transform: `translate(${d.x} ${d.y})` }, VG[d.kind]({ closed: closed.includes(k) })));
    const plates = ROOM_IDS.map((k) => { const r = ROOMS[k]; return h('g', { 'data-plate': k }, plateG(r.name, r.plate, r.y + 2, 17)); });
    return [base, found, rooms, walls, doors, o.plates === false ? null : plates];
  };
  return out(900, 640, o.light === 'moon' ? withTint(MOONLIT, draw) : draw(), o, 'a-mansion');
}
// Sets the light in one room or all of them: 'full', 'moon', 'dark' or 'candle'. CSS makes it fade
export function lightRoom(house, id, level = 'full') {
  for (const r of house.querySelectorAll('[data-room]')) { if (id && id !== 'all' && r.getAttribute('data-room') !== id) continue; r.querySelector('.a-veil').setAttribute('opacity', { full: 0, candle: 0, moon: 0.62, dark: 0.92 }[level]); r.querySelector('.a-warm').setAttribute('opacity', level === 'candle' ? 1 : 0); }
}

// ---------- the table: a picture book standing open on the mantelpiece, 1440 x 848 ----------
// Every place on the stage, in stage units
export const LAYOUT = {
  stage: [1440, 848], mansion: { x: 0, y: 0, w: 900, h: 640 }, hours: [0, 1, 2, 3, 4, 5].map((i) => ({ x: 24 + i * 143, y: 642, w: 138, h: 66 })),
  page: { x: 912, y: 8, w: 520, h: 704 }, header: { x: 930, y: 18, w: 484, h: 104 },
  notes: [0, 1, 2, 3].map((r) => [0, 1].map((c) => ({ x: 928 + c * 246, y: 130 + r * 145, w: 238, h: 134 }))), // notes[seat][testimony 0 or 1]
  heirs: [0, 1, 2, 3].map((i) => ({ x: 20 + i * 350, y: 716, w: 344, h: 132, frame: { x: 24 + i * 350, y: 712, w: 118, h: 134 }, plaque: { x: 136 + i * 350, y: 734, w: 222, h: 104 } })),
  tags: [1, 2, 3].flatMap((r) => [0, 1].map((c) => ({ x: 1047 + c * 246, y: 125 + r * 145 }))), // middles of the six places for thread labels, in the gaps between notes
  candle: { x: 872, y: 600, w: 74, h: 150 },
};
const engraved = (cx, cy, r1, r2, W, H, c, seed) => { let d = ''; const r = rnd(seed); for (let q = r1; q < r2; q += 11 + (q - r1) * 0.012) { let a = r() * 6.28; const end = a + 6.283; while (a < end) { const len = (60 + r() * 220) / q, b = Math.min(end, a + len), n = Math.max(3, Math.ceil(len * q / 26)), p = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n, k = q + Math.sin(t * 9 + q * 0.05) * 5; p.push([cx + Math.cos(t) * k, cy + Math.sin(t) * k * 0.92]); } if (p.some(([x, y]) => x > -20 && x < W + 20 && y > -20 && y < H + 20)) d += strokeD({ p }, 2.6 + r(), { r }); a = b + (10 + r() * 34) / q; } } return h('path', { d, fill: c }); };
const SKY = { night: ['#151433', '#2C3570', '#F4F1D9', '#5468B0'], dusk: ['#241A3E', '#6B4170', '#F6D9A8', '#9A6A9A'], dawn: ['#5A4A86', '#E8936A', '#FFE9A8', '#F6C08A'] };
const bat = (x, y, s) => at(x, y, s, S('M0 0C-6 -8 -4 -12 -3 -14L0 -10 3 -14C4 -12 6 -8 0 0ZM-3 -4C-12 -16 -26 -14 -34 -4C-26 -6 -24 0 -22 2C-18 -2 -14 0 -12 4C-8 0 -4 0 0 4C4 0 8 0 12 4C14 0 18 -2 22 2C24 0 26 -6 34 -4C26 -14 12 -16 3 -4Z', { f: '#120E22', w: 1 }));
const deadTree = (x, y, s) => at(x, y, s, S('M-14 0C-6 -40 -10 -80 -16 -110C-30 -130 -50 -136 -66 -134C-48 -142 -30 -140 -18 -130C-20 -160 -34 -180 -30 -206C-20 -184 -10 -170 -6 -144C2 -170 20 -184 26 -210C28 -180 12 -160 4 -126C20 -140 40 -144 58 -136C38 -132 20 -118 6 -98C4 -60 8 -30 18 0Z', { f: '#1A1430', w: 2.4 }), L('M-40 -136l-14 -14M-28 -180l-14 -8M18 -184l12 -12M36 -140l10 -14M4 -100l26 6', 4, '#1A1430'));
function skyG(kind, W, H, mx, my) { const [a, b, m, l] = SKY[kind] || SKY.night, k = nid('s'); return [h('linearGradient', { id: k, x1: 0, y1: 0, x2: 0, y2: 1 }, h('stop', { offset: 0, 'stop-color': a }), h('stop', { offset: 1, 'stop-color': b })), h('rect', { width: W, height: H, fill: `url(#${k})` }), h('g', { opacity: kind === 'dawn' ? 0.7 : 0.6 }, engraved(mx, my, 58, Math.hypot(W, H), W, H, l, 5)), glow(mx, my, 170, m, 0.7), S(EL(mx, my, 40), { f: m, w: 2.6, sh: SH(9, 6, kind === 'dawn' ? '#E8936A' : '#A9A2C0', 0.5), ht: kind === 'dawn' ? null : { a: 50, g: 5, dx: 12, dy: 9, o: 0.4 } }), kind === 'dawn' ? null : [S(EL(mx - 12, my - 8, 8, 7) + EL(mx + 10, my + 12, 6, 5), { w: 1.4, f: '#DCD6BC' })]]; }
// The whole table behind everything else: night outside on the left page, parchment on the right. sky night|dusk|dawn
export function bookSpread(o = {}) {
  const k = nid('p'), k2 = nid('q'), g = [], W = 1440, H = 848;
  let grave = ''; for (let x = 0; x < 920; x += 9) grave += `M${x} 652l${n1(-3 + (x * 7) % 6)} -${8 + (x * 13) % 9}`;
  g.push(h('rect', { width: W, height: H, fill: '#1A1224' }), skyG(o.sky, 912, 730, 563, 26), bat(150, 30, 0.7), bat(410, 16, 0.55), bat(206, 14, 0.42), deadTree(14, 650, 0.95), deadTree(896, 650, 1.1),
    S('M-10 640C140 616 760 616 912 634V740H-10Z', { f: '#231B3A', w: 3, ht: { a: 8, g: 7, w: 1.6, c: '#5A5488', o: 0.55 } }), L(grave, 2, '#120E22'));
  g.push(h('linearGradient', { id: k }, h('stop', { offset: 0, 'stop-color': '#8C6A44' }), h('stop', { offset: 0.05, 'stop-color': '#CDB07C' }), h('stop', { offset: 0.16, 'stop-color': PAL.page }), h('stop', { offset: 0.9, 'stop-color': PAL.page }), h('stop', { offset: 1, 'stop-color': '#C4A46C' })),
    [0, 1, 2, 3].map((i) => S(`M910 ${-4}H${1440 - i * 3}V${724 - i * 3}H910Z`, { f: ['#A8864E', '#D9BE8C', '#B8965C', '#E6D3A6'][i], w: 1.6, amp: 0.8 })), S('M908 -6H1430C1432 200 1428 520 1431 712C1260 706 1040 720 908 712Z', { f: `url(#${k})`, w: 2.6, in: [glow(1180, 330, 420, '#FFF3CF', 0.6), h('path', { d: hatchD([{ p: [[908, 0], [936, 0], [926, 712], [908, 712]] }], { a: 90, g: 5, w: 1.6, seed: 2 }) + hatchD([{ p: [[1431, 470], [1431, 712], [1250, 712]] }], { a: 48, g: 9, w: 1.2, seed: 3 }), fill: '#6B4A24', opacity: 0.5 })] }),
    L('M922 10H1420V122M922 10V700H1420V600', 2, '#7A5430'), L('M927 126H1416', 2.2, '#7A5430'), L('M927 130H1416', 1, '#7A5430'), h('linearGradient', { id: k2 }, h('stop', { offset: 0, 'stop-color': '#0E0A18', 'stop-opacity': 0 }), h('stop', { offset: 0.55, 'stop-color': '#0E0A18', 'stop-opacity': 0.75 }), h('stop', { offset: 1, 'stop-color': '#0E0A18', 'stop-opacity': 0 })), h('rect', { x: 882, width: 56, height: 716, fill: `url(#${k2})` }));
  return out(W, H, g, { ...o, fit: 'none', clip: true }, 'a-spread');
}
// The carved shelf in front, 1440 x 146; put its bottom on the bottom of the stage
export function mantel(o = {}) {
  let bead = ''; for (let x = 6; x < 1440; x += 22) bead += EL(x, 30, 8, 7); const car = []; for (let x = 0; x < 5; x++) car.push(S(`M${x * 350 - 30} 146C${x * 350 - 34} 92 ${x * 350 + 34} 92 ${x * 350 + 30} 146Z`, { f: '#6B3E2A', w: 2.4, sh: SH(6, 6, '#1A0A08', 0.5), hi: [3, 3, '#C98B4E', 0.5] }), L(`M${x * 350} 112V146M${x * 350 - 14} 122V146M${x * 350 + 14} 122V146`, 1.8));
  return out(1440, 146, [S('M-6 36H1446V150H-6Z', { f: '#4A2820', w: 3, sh: SH(0, 0), ht: [{ a: 1, g: 9, w: 1.4, o: 0.5 }, { a: 60, g: 14, w: 1.2, o: 0.35 }] }), car, S('M-6 6H1446V24H-6Z', { f: '#8A5636', w: 3, hi: [0, 5, '#E0B47A', 0.7], ht: { a: 2, g: 6, w: 1.1, o: 0.4 } }), S(bead, { f: '#6B3E2A', w: 1.8, hi: [2, 2, '#D9A06A', 0.6] })], { ...o, fit: 'none' }, 'a-mantel');
}
// The engraved plate beside an heir's portrait. w, h; tone brass|dim|lit; the seat colour runs along the edge
export function plaque(o = {}) {
  const w = o.w || 222, hh = o.h || 104, f = { brass: '#E0B860', lit: '#FFDF8E', dim: '#A98A56' }[o.tone || 'brass'];
  return out(w, hh, [fillP(RC(5, 6, w, hh), '#0E0A18', 0.4), S(`M10 0H${w - 10}C${w - 10} 7 ${w - 6} 10 ${w} 10V${hh - 10}C${w - 6} ${hh - 10} ${w - 10} ${hh - 7} ${w - 10} ${hh}H10C10 ${hh - 7} 6 ${hh - 10} 0 ${hh - 10}V10C6 10 10 7 10 0Z`, { f, w: 2.8, sh: SH(4, 5, '#5A3010', 0.45), hi: [3, 3, '#FFF6D0', 0.85], ht: { a: 50, g: 6, dx: 7, dy: 7, o: 0.4 } }), o.color ? S(RC(10, hh - 16, w - 20, 8), { f: o.color, w: 1.6 }) : null], { ...o, w, h: hh }, 'a-plaque');
}
export function rain(o = {}) { const w = o.vw || 900, hh = o.vh || 660, r = rnd(6); let d = ''; for (let i = 0; i < 130; i++) { const x = r() * w * 1.1, y = r() * hh, l = 16 + r() * 26; d += `M${n1(x)} ${n1(y)}l${n1(-l * 0.28)} ${n1(l)}`; } return out(w, hh, h('path', { d, stroke: '#C6D3F6', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: 0.5 }), { w, h: hh, ...o }, 'a-rain'); }
// Darkness with one warm hole in it. Lay it over the mansion and move it with transform: its middle is the candle. r: how far the light reaches
export function darkness(o = {}) { const k = nid('d'), r = o.r || 150, S2 = 2600; return h('svg', { viewBox: `0 0 ${S2} ${S2}`, width: S2, height: S2, class: 'ft-art a-darkness', style: 'display:block' }, h('radialGradient', { id: k, gradientUnits: 'userSpaceOnUse', cx: S2 / 2, cy: S2 / 2, r }, h('stop', { offset: 0, 'stop-color': '#FFB43C', 'stop-opacity': 0.12 }), h('stop', { offset: 0.55, 'stop-color': '#5A2A10', 'stop-opacity': 0.16 }), h('stop', { offset: 0.82, 'stop-color': '#120C24', 'stop-opacity': 0.7 }), h('stop', { offset: 1, 'stop-color': '#0C0818', 'stop-opacity': o.o || 0.93 })), h('rect', { width: S2, height: S2, fill: `url(#${k})` })); }

// ---------- paper, notes, threads ----------
const roughRect = (w, hh, r, seed, torn = {}) => { const q = rnd(seed); let d = `M${r} ${r}`; const side = (x1, y1, x2, y2, t) => { const L2 = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(L2 / (t ? 9 : 60))); for (let i = 1; i <= n; i++) { const j = i === n ? 0 : (q() - 0.5) * (t ? 9 : 1.4), u = i / n, nx = -(y2 - y1) / L2, ny = (x2 - x1) / L2; d += `L${n1(x1 + (x2 - x1) * u + nx * j)} ${n1(y1 + (y2 - y1) * u + ny * j)}`; } }; const a = r, X = w - r, Y = hh - r; side(a, a, X, a, torn.t); side(X, a, X, Y, torn.r); side(X, Y, a, Y, torn.b); side(a, Y, a, a, torn.l); return d + 'Z'; };
// The paper of a pinned statement; put the words on top in html. side face|back|silent, w, h, color (seat), sealed: wax drip on the back, seed varies the paper
export function noteCard(o = {}) {
  const w = o.w || 238, hh = o.h || 134, sd = (o.seed || 1) * 77, side = o.side || 'face', c = o.color || PAL.wax, k = [h('path', { d: roughRect(w, hh, 3, sd), fill: '#2A1608', opacity: 0.4, transform: 'translate(5 7)' })];
  if (side === 'back') k.push(S(roughRect(w, hh, 3, sd), { f: '#5A2F4E', w: 2.8, sh: SH(6, 6, '#1A0A22', 0.5), hi: [3, 3, '#C98BB0', 0.5], in: [damask(0, 4, w, hh, '#7A4A70', 24, 1.8)] }), L(RC(10, 10, w - 20, hh - 20), 2, '#D9A648'), L(RC(15, 15, w - 30, hh - 30), 1, '#D9A648'), o.sealed ? at(w / 2 - 34, hh / 2 - 34, 0.85, waxG(c, o.mark || 'hat')) : S(EL(w / 2, hh / 2, 22), { f: '#43203A', w: 2, c: '#D9A648', in: at(w / 2, hh / 2, 0.8, MARK.ask()) }));
  else k.push(S(roughRect(w, hh, 3, sd, { b: o.seed % 2 === 0 }), { f: side === 'silent' ? '#D9CDB8' : PAL.card, w: 2.6, sh: SH(6, 6, '#B08A50', 0.4), hi: [3, 3, '#fff', 0.9] }), h('path', { d: Array.from({ length: Math.floor((hh - 46) / 26) }, (_, i) => `M14 ${60 + i * 26}H${w - 14}`).join(''), stroke: '#8FA8E0', 'stroke-width': 1, opacity: 0.35 }), S(roughRect(w - 5, 9, 2, sd + 3), { f: c, w: 1.5, fo: 1 }), L(`M${w - 26} ${hh - 6}L${w - 6} ${hh - 24}`, 1.5, '#7A5430'), side === 'silent' ? L(`M${w * 0.3} ${hh * 0.72}c14 -10 22 8 36 0s22 -8 36 0`, 3, '#8C7A68') : null);
  if (o.pin !== false && side !== 'back') k.push(at(w / 2 - 4, 6, 1, pinG(0, 0, o.pinColor || '#C9973F')));
  return out(w, hh, k, { ...o, w: o.w || w, h: o.h || hh }, 'a-note');
}
// A rubber stamp: any word, colour, tilt. TRUE is green ink, LIE is plum: red belongs to the threads
export function stamp(text, o = {}) { const c = o.color || (/^true/i.test(text) ? '#1F6E56' : /^lie/i.test(text) ? '#6A1F6E' : PAL.ink), { w } = letterD(text, { weight: 22, spacing: 12 }), W = w * 0.5 + 44; return out(n1(W), 84, rotG(o.tilt == null ? -8 : o.tilt, W / 2, 42, L(RC(5, 8, W - 10, 68), 5, c, { taper: 0 }), L(RC(12, 15, W - 24, 54), 2, c, { taper: 0 }), T(text, W / 2, 17, 50, c, { weight: 22, spacing: 12 }), h('path', { d: hatchD([{ p: [[0, 0], [W, 0], [W, 84], [0, 84]] }], { a: 24, g: 13, w: 1.6 }), fill: o.paper || PAL.card, opacity: 0.6 })), o, 'a-stamp'); }
// tagW: widest a thread label may be
// These draw in the coordinates of the svg you put them in: a, b and points are {x,y}. They return a <g>
export function redThread(a, b, o = {}) { const sag = o.sag == null ? Math.min(34, Math.hypot(b.x - a.x, b.y - a.y) * 0.14) : o.sag, m = { x: (a.x + b.x) / 2 + (o.bend || 0), y: (a.y + b.y) / 2 + sag }, d = `M${n1(a.x)} ${n1(a.y)}Q${n1(m.x)} ${n1(m.y)} ${n1(b.x)} ${n1(b.y)}`; return h('g', { class: 'a-thread' }, h('path', { d, transform: 'translate(3 6)', stroke: '#2A1608', 'stroke-width': 4, fill: 'none', opacity: 0.35 }), h('path', { class: 'a-line', pathLength: 1, d, stroke: '#7A0E1C', 'stroke-width': 6.5, fill: 'none', 'stroke-linecap': 'round' }), h('path', { class: 'a-line', pathLength: 1, d, stroke: PAL.red, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }), h('path', { d, stroke: '#FF9A8A', 'stroke-width': 1.3, fill: 'none', 'stroke-dasharray': '5 6', class: 'a-twist' }), [a, b].map((p) => at(p.x, p.y, 1, S(EL(0, 0, 8), { f: PAL.red, w: 2, hi: [2, 2, '#fff', 0.7] }))), o.label ? at(o.tag ? o.tag.x : (a.x + 2 * m.x + b.x) / 4, o.tag ? o.tag.y : (a.y + 2 * m.y + b.y) / 4, 1, h('g', { class: 'a-tag-in' }, tagG(o.label, o.tagW ? Math.min(16, (o.tagW - 24) * 100 / letterD(o.label, { weight: 21, spacing: 8 }).w) : 16, o.tagW ? -1.2 : -3))) : null); }
const tagG = (text, s = 16, tilt = -3) => { const { w } = letterD(text, { weight: 21, spacing: 8 }), W = w * s / 100 + 24; return rotG(tilt, 0, 0, fillP(RC(-W / 2 + 3, -13, W, s + 18), '#2A1608', 0.4), S(`M${-W / 2} ${-s / 2 - 8}H${W / 2}L${W / 2 - 5} 0 ${W / 2} ${s / 2 + 8}H${-W / 2}L${-W / 2 + 5} 0Z`, { f: '#FFF3E0', w: 2.4, c: '#7A0E1C' }), T(text, 0, -s / 2, s, '#B01E2A', { weight: 21, spacing: 8, jitter: 0.6 })); };
// The label on a thread, by itself
export function threadTag(text, o = {}) { const s = o.size || 16, W = letterD(text, { weight: 21, spacing: 8 }).w * s / 100 + 30; return out(n1(W), s + 24, at(W / 2, s / 2 + 12, 1, tagG(text, s)), o, 'a-tag'); }
export function footprints(points, o = {}) { // gold steps along a line of points, every step class a-step with --i
  const g = [], st = o.step || 17; let i = 0, left = st / 2; for (let k = 1; k < points.length; k++) { const a = points[k - 1], b = points[k], l = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x); while (left < l) { const s = i % 2 ? 4.6 : -4.6, x = a.x + Math.cos(ang) * left - Math.sin(ang) * s, y = a.y + Math.sin(ang) * left + Math.cos(ang) * s; g.push(h('g', { class: 'a-foot', style: `--i:${i}`, transform: `translate(${n1(x)} ${n1(y)}) rotate(${n1(ang * 57.3)}) scale(${o.scale || 1})` }, h('path', { d: 'M-1 -3.4C4 -5 10 -4 10 0C10 4 4 5 -1 3.4ZM-4 -2.8C-8 -3.4 -9 -1 -9 0C-9 1.6 -8 3.4 -4 2.8Z', fill: o.color || PAL.gold, stroke: INK, 'stroke-width': 1.5 }))); i++; left += st; } left -= l; }
  return h('g', { class: 'a-feet' }, g);
}
export function maybeDots(a, b, o = {}) { const l = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(2, Math.floor(l / 18)), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, g = []; for (let i = 1; i < n; i++) { const u = i / n; if (l > 60 && Math.abs(u - 0.5) * l < 17) continue; g.push(h('circle', { cx: n1(a.x + (b.x - a.x) * u), cy: n1(a.y + (b.y - a.y) * u), r: 4, fill: o.color || '#DAD4E6', stroke: INK, 'stroke-width': 1.5 })); } return h('g', { class: 'a-maybe' }, g, at(m.x, m.y, 1, S(EL(0, 0, 14), { f: '#DAD4E6', w: 2.2 }), T('?', 0, -9, 18, INK, { weight: 22 }))); }
export function badLink(a, b) { const l = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(4, Math.round(l / 16)), nx = -(b.y - a.y) / (l || 1), ny = (b.x - a.x) / (l || 1); let d = `M${n1(a.x)} ${n1(a.y)}`; for (let i = 1; i <= n; i++) { const u = i / n, s = i === n ? 0 : i % 2 ? 8 : -8; d += `L${n1(a.x + (b.x - a.x) * u + nx * s)} ${n1(a.y + (b.y - a.y) * u + ny * s)}`; } const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; return h('g', { class: 'a-bad' }, h('path', { d, stroke: '#FFF3E0', 'stroke-width': 10, fill: 'none', 'stroke-linejoin': 'round' }), h('path', { d, stroke: PAL.red, 'stroke-width': 5, fill: 'none', 'stroke-linejoin': 'round' }), at(m.x, m.y, 1, S(EL(0, 0, 15), { f: '#FFF3E0', w: 2.4, c: '#7A0E1C' }), L('M-7 -7L7 7M7 -7L-7 7', 5, PAL.red, { taper: 0 }))); }
// Accusing arrow in the accuser's colour
export function accuseArrow(a, b, o = {}) { const c = o.color || PAL.gold, up = o.lift == null ? 60 : o.lift, m = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - up }, d = `M${n1(a.x)} ${n1(a.y)}Q${n1(m.x)} ${n1(m.y)} ${n1(b.x)} ${n1(b.y)}`, ang = Math.atan2(b.y - m.y, b.x - m.x) * 57.3; return h('g', { class: 'a-accuse' }, h('path', { class: 'a-line', pathLength: 1, d, stroke: INK, 'stroke-width': 13, fill: 'none', 'stroke-linecap': 'round' }), h('path', { class: 'a-line', pathLength: 1, d, stroke: c, 'stroke-width': 7.5, fill: 'none', 'stroke-linecap': 'round' }), h('g', { transform: `translate(${n1(b.x)} ${n1(b.y)}) rotate(${n1(ang)})` }, S('M12 0L-16 -15 -9 0 -16 15Z', { f: c, w: 3 }))); }
// A small burning candle that marks a claimed place, 44 x 74. color, shape (seat); stack them side by side
export const candleToken = (o = {}) => out(44, 74, [glow(22, 18, 30, '#FFC862', 0.75), S(RC(15, 20, 14, 28), { f: '#FFF3DC', w: 2.2, sh: SH(4, 0, '#8C6A5A', 0.4) }), L('M16 26c3 6 -1 9 2 12', 2, '#E6D3A6'), flame(22, 20, 0.62), S('M4 48H40C41 58 34 68 32 72H12C10 68 3 58 4 48Z', { f: o.color || PAL.brass, w: 2.6, sh: SH(5, 4), hi: [3, 3, '#fff', 0.55] }), o.shape ? at(22, 59, 0.72, h('path', { d: SHAPE_D[o.shape], fill: '#FFF8E6', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' })) : null], o, 'a-token');
// The fuse of a talking phase: a candle burning down. left 1 to 0. 100 x 220
export function timerCandle(o = {}) { const k = Math.max(0, Math.min(1, o.left == null ? 1 : o.left)), hh = 14 + 116 * k, y = 172 - hh; return out(100, 220, [glow(50, y - 16, 84, '#FFC862', 0.8, 84, 'a-halo'), S(`M34 172V${n1(y + 4)}C34 ${n1(y - 4)} 66 ${n1(y - 4)} 66 ${n1(y + 4)}V172Z`, { f: '#FFF3DC', w: 2.8, sh: SH(9, 0, '#A8744A', 0.4), hi: [4, 4, '#fff', 0.8] }), hh > 40 ? L(`M37 ${n1(y + 8)}c6 14 -2 20 3 32M60 ${n1(y + 5)}c-4 8 2 14 0 20`, 4, '#E6D3A6') : null, S(`M30 172C28 160 38 164 40 158C46 164 54 156 58 162C64 158 74 164 70 172Z`, { f: '#FBF1D9', w: 2.2 }), L(`M50 ${n1(y)}v-7`, 2.6), flame(50, y - 4, 1), S('M12 170H88C92 182 74 190 60 190V198C76 200 82 206 82 214H18C18 206 24 200 40 198V190C26 190 8 182 12 170Z', { f: '#C9973F', w: 3, sh: SH(8, 6, '#5A3010', 0.5), hi: [3, 3, '#FFF3C8', 0.85], ht: { a: 60, g: 5, dx: 10, dy: 7 } }), S(EL(92, 184, 9), { w: 5, c: '#8A5A20' })], o, 'a-timer'); }
const HOUR_NO = { '9pm': 9, '10pm': 10, '11pm': 11, midnight: 12, '1am': 1, '2am': 2 };
const clockG = (n, r = 40, c = '#FFF8E6') => { const a = (n % 12) * Math.PI / 6 - Math.PI / 2; return [S(EL(0, 0, r), { f: '#C9973F', w: r * 0.07, sh: SH(r * 0.1, r * 0.1, '#5A3010', 0.5), hi: [r * 0.07, r * 0.07, '#FFF3C8', 0.8] }), S(EL(0, 0, r * 0.8), { f: c, w: r * 0.05 }), L(Array.from({ length: 12 }, (_, i) => { const t = i * Math.PI / 6, q = i % 3 ? 0.66 : 0.58; return `M${n1(Math.cos(t) * r * q)} ${n1(Math.sin(t) * r * q)}L${n1(Math.cos(t) * r * 0.73)} ${n1(Math.sin(t) * r * 0.73)}`; }).join(''), r * 0.055, INK, { taper: 0 }), h('g', { class: 'a-hourhand' }, L(`M0 0L${n1(Math.cos(a) * r * 0.42)} ${n1(Math.sin(a) * r * 0.42)}`, r * 0.13, INK, { taper: 0 })), h('g', { class: 'a-minutehand' }, L(`M0 ${n1(r * 0.12)}L0 ${n1(-r * 0.64)}`, r * 0.075, INK, { taper: 0 })), dot(0, 0, r * 0.07)]; };
// A clock face showing one of the six hours ('10pm', 'midnight' or a number), 100 x 100
export const clockFace = (hour, o = {}) => out(100, 100, at(50, 50, 1, clockG(HOUR_NO[hour] ?? (Number(hour) || 9), 44)), o, 'a-clock');
// The tag under the mansion for one hour, 138 x 66. The hour is drawn; write the room in the lower half. state empty|claimed|clash|now
export function hourTag(hour, o = {}) { const st = o.state || 'empty', f = { empty: '#8E86A8', claimed: '#F3E6C8', clash: '#FFF3E0', now: '#FFDF8E' }[st]; return out(138, 66, [fillP(RC(4, 6, 138, 64), '#0E0A18', 0.4), S('M12 0H126L138 12V66H0V12Z', { f, w: 2.8, sh: SH(5, 5, '#5A3A50', 0.4), hi: [3, 3, '#fff', 0.6] }), at(20, 20, 1, clockG(HOUR_NO[hour] ?? 9, 14)), T(hour, 82, 11, 18, INK, { weight: 19, maxW: 84 }), st === 'empty' ? T('?', 69, 36, 23, '#4A4066', { weight: 20 }) : null, st === 'clash' ? L('M6 64l10 -8 10 8 10 -8 10 8 10 -8 10 8 10 -8 10 8 10 -8 10 8 10 -8 10 8 6 -5', 3.4, PAL.red, { taper: 0 }) : null], o, 'a-hour'); }
// A luggage-label chip for words, any w and h. color along the string end
export const chip = (o = {}) => { const w = o.w || 170, hh = o.h || 30; return out(w, hh, [S(`M12 1H${w - 1}V${hh - 1}H12L1 ${hh / 2}Z`, { f: o.f || PAL.card, w: 2, sh: SH(3, 3, '#8C6A4A', 0.35) }), S(EL(14, hh / 2, 4.5), { f: o.color || PAL.wax, w: 1.6 })], { ...o, w, h: hh }, 'a-chip'); };
// A sealed envelope, 180 x 120. color, mark (seat); open true lifts the flap
export function envelope(o = {}) { const c = o.color || PAL.wax; return out(180, 120, [fillP(RC(8, 10, 172, 112), '#0E0A18', 0.35), o.open ? S('M4 34L90 -34 176 34Z', { f: '#E0C890', w: 2.8 }) : null, S(RC(4, 8, 172, 106), { f: '#F3E6C8', w: 3, sh: SH(6, 6, '#A8743C', 0.4), hi: [3, 3, '#fff', 0.8] }), o.open ? S(RC(18, -8, 144, 60), { f: '#FFF8E6', w: 2.4 }) : null, S('M4 114L74 58H106L176 114Z', { f: '#EAD9B0', w: 2.4, sh: SH(0, 0) }), L('M5 9L74 60M175 9L106 60', 2.2), o.open ? S('M4 20L70 62H110L176 20V114H4Z', { f: '#F3E6C8', w: 2.6, sh: SH(5, 5, '#A8743C', 0.35) }) : [S('M4 8L90 78 176 8Z', { f: '#F9EFD6', w: 2.8, sh: SH(0, 6, '#A8743C', 0.4), ht: { a: 38, g: 6, dy: 9, dx: 0, o: 0.4 } }), at(56, 34, 0.86, waxG(c, o.mark || 'hat'))]], o, 'a-envelope'); }
// The black ballot box, 260 x 220. in: how many envelopes have gone in, count drawn as tally marks
export function ballotBox(o = {}) { const n = o.in || 0; return out(260, 220, [fillP(EL(136, 208, 118, 14), '#0E0A18', 0.5), S('M22 74L42 40H218L238 74Z', { f: '#4E4066', w: 3.2, hi: [4, 4, '#A493C8', 0.6], sh: SH(6, 4) }), S('M86 52H174L180 63H80Z', { f: '#0E0A18', w: 2.4 }), S(RC(22, 74, 216, 130), { f: '#2E2440', w: 3.4, sh: SH(14, 10, '#0C0814', 0.6), hi: [5, 5, '#8C7AB0', 0.6], ht: { a: 58, g: 6, dx: 24, dy: 14, c: '#0C0814' } }), L(RC(34, 86, 192, 106), 2, '#C9973F'), [[34, 86], [226, 86], [34, 192], [226, 192]].map(([x, y]) => S(EL(x, y, 7), { f: '#C9973F', w: 2 })), T('THE FAMILY', 130, 98, 17, '#F6C45A', { spacing: 10 }), T('KNOWS', 130, 122, 24, '#F6C45A', { spacing: 10, weight: 20 }), L(Array.from({ length: Math.min(4, n) }, (_, i) => `M${100 + i * 20} 158l-3 24`).join('') || 'M0 0', 5.5, n ? '#FFF3DC' : 'none')], o, 'a-box'); }
// What a ballot says, 200 x 130. kind accuse|natural|confess|none
export function ballot(kind, o = {}) { const k = [S(roughRect(200, 130, 3, 41, { b: true }), { f: PAL.card, w: 3, sh: SH(6, 6, '#B08A50', 0.4) })]; if (kind === 'natural') k.push(at(100, 58, 1, tombG())); else if (kind === 'confess') k.push(at(98, 66, 1, S('M-16 44V8C-30 -2 -32 -16 -22 -18L-14 -8V-42C-14 -50 -4 -50 -4 -42V-20C2 -26 8 -24 9 -18C15 -22 21 -18 21 -12C28 -14 32 -8 30 0C30 14 24 20 20 26V44Z', { f: PAL.skin, w: 3, sh: SH(6, 5, '#B8755F', 0.5) }), S(RC(-22, 38, 48, 16), { f: PAL.wax, w: 2.6 }))); else if (kind === 'accuse') k.push(at(100, 62, 1, S('M-58 -16H-8C-6 -26 6 -30 12 -20H52C62 -20 62 -6 52 -6H18C24 -4 24 6 16 8C20 14 14 20 8 20C8 28 -2 30 -8 28H-58Z', { f: PAL.skin, w: 3, sh: SH(5, 6, '#B8755F', 0.5) }), S(RC(-76, -20, 22, 52), { f: o.color || PAL.wax, w: 2.6, sh: SH(4, 4) }))); else k.push(L('M50 66c14 -12 22 10 36 0s22 -10 36 0s18 6 26 0', 4, '#8C7A68')); return out(200, 130, k, o, 'a-ballot'); }
const tombG = () => [S('M-34 48V-14C-34 -56 34 -56 34 -14V48Z', { f: '#B9B4C8', w: 3, sh: SH(8, 5), hi: [4, 4, '#fff', 0.7], ht: { a: 55, g: 5, dx: 11, dy: 7 } }), T('OH', 0, -28, 17, INK), T('WELL', 0, -4, 17, INK), S('M-48 50C-40 36 -30 46 -22 40C-10 50 6 38 16 44C26 38 40 40 48 50Z', { f: '#6E8C5A', w: 2.4 }), S('M34 40C34 26 38 22 42 14', { w: 3, c: '#2F6B4A' }), S(EL(42, 10, 7), { f: '#C96A86', w: 1.8 })];
export const tombstone = (o = {}) => out(120, 120, at(58, 64, 1, tombG()), o, 'a-tomb');
// Tomorrow's news, 760 x 500. victim (name), line2, extra (smaller words). It carries the portrait with a black ribbon
export function newspaper(o = {}) {
  const name = String(o.victim || 'Uncle Reggie'), g = [fillP(RC(12, 16, 760, 500), '#0E0A18', 0.45), S(roughRect(760, 500, 3, 9, { r: true, b: true }), { f: '#F1E6CB', w: 3.6, sh: SH(9, 9, '#A8865A', 0.45), hi: [4, 4, '#fff', 0.8] }), T('THE WEEKLY MOURNER', 380, 24, 44, INK, { weight: 13, spacing: 10 }), L('M26 80H734', 4), L('M26 87H734', 1.6), h('text', { x: 30, y: 107, 'font-size': 16, 'font-family': 'Baskerville, Georgia, serif', fill: INK }, 'Late edition'), h('text', { x: 730, y: 107, 'text-anchor': 'end', 'font-size': 16, 'font-family': 'Baskerville, Georgia, serif', fill: INK }, 'One penny, or your silence'), L('M26 115H734', 1.6),
    T(name, 380, 130, 58, INK, { weight: 20, maxW: 690 }), T(o.head || 'FOUND DEAD', 494, 206, 56, INK, { weight: 24, maxW: 440 }), T(o.line2 || 'Family says how sad', 494, 276, 26, '#5A3A50', { weight: 15, maxW: 440 }), at(40, 200, 0.72, victimPortrait(name, { state: 'dead', as: 'g' }))];
  const r = rnd(3); for (const x of [282, 440, 598]) for (let y = 322; y < 476; y += 11) g.push(h('path', { d: `M${x} ${y}H${n1(x + 138 - (r() < 0.2 ? r() * 70 : r() * 5))}`, stroke: INK, 'stroke-width': 2.4, opacity: 0.42, 'stroke-dasharray': `${n1(20 + r() * 26)} 5 ${n1(9 + r() * 20)} 4` })); g.push(L('M431 320V478M589 320V478', 1.4));
  return out(760, 500, g, o, 'a-news');
}
// A swallow-tailed ribbon for big captions; the words are drawn. text, color, ink
export function ribbon(text, o = {}) { const s = o.size || 46, W = Math.max(200, letterD(text, { weight: 20, spacing: 8 }).w * s / 100 * (o.maxW ? Math.min(1, o.maxW / (letterD(text, { weight: 20, spacing: 8 }).w * s / 100)) : 1) + 90), H = s + 44, f = o.color || PAL.parchment; return out(n1(W + 80), H + 18, [S(`M0 20H70V${H + 14}H0L24 ${H / 2 + 17}Z`, { f: mix(f, '#2A2140', 0.35), w: 3 }), S(`M${W + 80} 20H${W + 10}V${H + 14}H${W + 80}L${W + 56} ${H / 2 + 17}Z`, { f: mix(f, '#2A2140', 0.35), w: 3 }), S(`M34 4C${W * 0.35} -2 ${W * 0.7} 10 ${W + 46} 4V${H}C${W * 0.7} ${H + 6} ${W * 0.35} ${H - 6} 34 ${H}Z`, { f, w: 3.4, sh: SH(6, 7, '#5A2A40', 0.35), hi: [3, 4, '#fff', 0.7] }), T(text, W / 2 + 40, 24, s, o.ink || INK, { weight: 20, spacing: 8, maxW: o.maxW })], o, 'a-ribbon'); }
export function flourish(o = {}) { const c = o.color || '#7A5430'; return out(260, 30, [L('M130 15C100 -6 70 34 40 14C24 4 8 14 14 22C20 28 28 20 22 16M130 15C160 -6 190 34 220 14C236 4 252 14 246 22C240 28 232 20 238 16', 3, c), S('M130 4L139 15 130 26 121 15Z', { f: c, w: 1 })], o, 'a-flourish'); }
export function armchair(o = {}) { return out(260, 260, [S('M60 90C54 20 206 20 200 90V200H60Z', { f: '#7E2F48', w: 3.4, sh: SH(12, 8, '#2A0A1E', 0.5), hi: [6, 6, '#D98AA0', 0.5], ht: { a: 60, g: 6, dx: 16, dy: 10 } }), [[100, 80], [130, 70], [160, 80], [115, 110], [145, 110]].map(([x, y]) => S(EL(x, y, 4), { f: '#D9A648', w: 1.6 })), o.sitter ? [h('clipPath', { id: 'ftur-sit' + (++uid) }, h('rect', { x: -60, y: -60, width: 380, height: 262 })), h('g', { 'clip-path': `url(#ftur-sit${uid})`, class: 'a-bob' }, at(28, -28, 0.86, relative(o.sitter, { frame: 0, ghost: o.ghost, look: o.look })))] : null, S('M52 188H208V224H52Z', { f: '#8E3A54', w: 3, sh: SH(8, 8, '#2A0A1E', 0.5), hi: [3, 3, '#D98AA0', 0.4] }), o.sitter ? [104, 146].map((x) => [S(`M${x - 9} 190C${x - 9} 182 ${x + 9} 182 ${x + 9} 190V246H${x - 7}Z`, { f: '#4A3A44', w: 2.4, sh: SH(4, 0) }), shoe(x - 1, 254)]) : null, S('M26 226V142C26 116 74 116 74 142V226ZM186 226V142C186 116 234 116 234 142V226Z', { f: '#8E3A54', w: 3.2, sh: SH(8, 5, '#2A0A1E', 0.5), hi: [4, 4, '#D98AA0', 0.5] }), L('M46 226V250M214 226V250', 9, '#5A3626')], o, 'a-armchair'); }
// ---------- whole scenes, 1440 x 848 ----------
const wallpaperG = (c1, c2, W = 1440, H = 848, k = nid('v')) => [h('radialGradient', { id: k, cx: 0.5, cy: 0.42, r: 0.75 }, h('stop', { offset: 0.45, 'stop-color': '#0E0A18', 'stop-opacity': 0 }), h('stop', { offset: 1, 'stop-color': '#0E0A18', 'stop-opacity': 0.72 })), h('rect', { width: W, height: H, fill: c1 }), damask(0, 20, W, H - 200, c2, 92, 3.6), h('path', { d: hatchD([{ p: [[W * 0.55, 0], [W, 0], [W, H * 0.8]] }], { a: 40, g: 12, w: 2, seed: 8 }) + hatchD([{ p: [[0, 0], [W, 0], [W, 60], [0, 90]] }], { a: 6, g: 10, w: 2, seed: 11 }) + hatchD([{ p: [[0, 0], [260, 0], [0, 420]] }], { a: 52, g: 12, w: 2, seed: 12 }), fill: INK, opacity: 0.5 }), h('rect', { width: W, height: H, fill: `url(#${k})` })];
const panelling = (y, H, W = 1440) => [S(RC(-6, y, W + 12, H - y + 8), { f: '#4A2820', w: 3.4, ht: { a: 1, g: 10, w: 1.4, o: 0.4 } }), S(RC(-6, y - 14, W + 12, 16), { f: '#8A5636', w: 3, hi: [0, 4, '#E0B47A', 0.7] }), Array.from({ length: 6 }, (_, i) => S(RC(26 + i * 238, y + 26, 198, H - y - 52), { f: '#5E3426', w: 2.8, sh: SH(-6, -6, '#1A0A08', 0.5), hi: [4, 4, '#A8704A', 0.45] }))];
const sconce = (x, y) => [glow(x, y - 40, 210, '#FFC862', 0.6), S(`M${x - 16} ${y + 40}C${x - 24} ${y + 10} ${x + 24} ${y + 10} ${x + 16} ${y + 40}L${x} ${y + 64}Z`, { f: '#C9973F', w: 3, hi: [3, 3, '#FFF3C8', 0.8], sh: SH(4, 4) }), L(`M${x} ${y + 26}C${x - 40} ${y + 30} ${x - 34} ${y} ${x - 34} ${y}M${x} ${y + 26}C${x + 40} ${y + 30} ${x + 34} ${y} ${x + 34} ${y}`, 7, '#8A5A20'), [-34, 34].map((d) => [S(RC(x + d - 14, y - 6, 28, 8), { f: '#C9973F', w: 2.2 }), S(RC(x + d - 7, y - 42, 14, 38), { f: '#FFF3DC', w: 2.4, sh: SH(4, 0) }), flame(x + d, y - 42, 1)])];
// The dark hall where a new relative is introduced: wallpaper, candles, panelling. Hang a victimPortrait on it. tone plum|green|red
export function hallScene(o = {}) { const [a, b] = { plum: ['#3A2A52', '#523E70'], green: ['#23443A', '#33604F'], red: ['#5A2430', '#7A3644'] }[o.tone || 'plum']; return out(1440, 848, [wallpaperG(a, b), panelling(650, 848), sconce(90, 330), sconce(1350, 330)], { ...o, fit: 'xMidYMid slice', clip: true }, 'a-hall'); }
// A sheet of the family ledger for score tables, any size. rows, cols (widths as fractions) rule it; the first line is a heading
export function ledger(o = {}) { const w = o.w || 620, hh = o.h || 520, top = o.top || 74, rows = o.rows || 4, rh = (hh - top - 24) / rows; let x = 0; const cols = (o.cols || [0.34, 0.16, 0.16, 0.16, 0.18]).slice(0, -1).map((c) => { x += c; return `M${n1(18 + x * (w - 36))} ${top - 40}V${hh - 20}`; }).join(''); return out(w, hh, [h('path', { d: roughRect(w, hh, 3, 21), fill: '#0E0A18', opacity: 0.45, transform: 'translate(8 10)' }), S(roughRect(w, hh, 3, 21, { b: true }), { f: PAL.parchment, w: 3.4, sh: SH(9, 9, '#A8743C', 0.4), hi: [4, 4, '#fff', 0.85], in: glow(w * 0.3, hh * 0.3, w * 0.7, '#FFFBEA', 0.8) }), L(`M18 ${top}H${w - 18}M18 ${top + 5}H${w - 18}`, 2.2, '#8E2F4C'), L(Array.from({ length: rows - 1 }, (_, i) => `M18 ${n1(top + rh * (i + 1))}H${w - 18}`).join('') || 'M0 0', 1.5, '#8FA8E0'), L(cols || 'M0 0', 1.5, '#C97A8A'), pinG(w / 2, 6)], { ...o, w, h: hh }, 'a-ledger'); }
// The last scene: the winner over the fire. winners: [{seat,color}] (one to four), ghost: true sends Reggie to sulk in the corner
export function fireplace(o = {}) {
  const wn = o.winners && o.winners.length ? o.winners : [{ seat: 0, color: '#ff5a4f' }], n = wn.length, gap = n > 2 ? 50 : 72, fw = [0, 250, 196, 150, 124][n];
  const fire = [glow(430, 700, 300, '#FF9A3C', 0.95, 200, 'a-halo'), at(380, 764, 3, flame(0, 0)), at(480, 764, 3.2, flame(0, 0)), at(430, 768, 4.4, flame(0, 0)), S('M320 770L540 744 546 762 326 790ZM320 746L540 772 534 790 316 764Z', { f: '#6B3E24', w: 3, sh: SH(4, 5) })];
  return out(1440, 848, [wallpaperG('#3A2A52', '#523E70'), panelling(700, 848), S('M130 848V470H730V848H610V560H250V848Z', { f: '#9A93AE', w: 4, sh: SH(14, 8), hi: [6, 6, '#E6E2F0', 0.6], ht: { a: 60, g: 8, w: 1.6, dx: 22, dy: 12 } }), S('M250 848V600C250 545 610 545 610 600V848Z', { f: '#1A101C', w: 3.4, ht: { a: 0, g: 13, w: 1.6, c: '#5A3A44', o: 0.6 } }), fire, S('M96 440H764V474H96Z', { f: '#B9B2CC', w: 3.8, sh: SH(6, 9), hi: [4, 5, '#fff', 0.7] }), S('M400 520C380 500 400 490 430 506C460 490 480 500 460 520L430 544Z', { f: '#D9A648', w: 2.6, hi: [3, 3, '#FFF3C8', 0.8] }),
    wn.map((q, i) => { const s = fw / 160, x = 430 - (n - 1) * (fw + gap) / 2 + i * (fw + gap) - fw / 2, y = 402 - fw * 1.125 - 20, p = nid('w'); return h('g', { class: 'a-winner' }, glow(x + fw / 2, y + fw / 2, fw * 1.3, '#FFD37A', 0.6), h('clipPath', { id: p }, h('rect', { x, y, width: fw, height: fw * 1.125 })), h('g', { 'clip-path': `url(#${p})` }, fillP(RC(x, y, fw, fw * 1.125), mix(q.color, '#2A2140', 0.55)), damask(x, y, fw, fw * 1.1, mix(q.color, '#2A2140', 0.7), 50, 2.6), at(x, y, s, heir(q.seat, { as: 'g', color: q.color, mood: 'smug' }))), carved(x, y, fw, n1(fw * 1.125), n > 2 ? 15 : 22), at(x + fw / 2, y - 24, fw / 200, S('M-40 6L-50 -34 -24 -14 0 -44 24 -14 50 -34 40 6Z', { f: '#F6C45A', w: 3.4, sh: SH(6, 4, '#7A3E10', 0.5), hi: [4, 4, '#FFF6D0', 0.8] }), S(EL(0, -46, 6) + EL(-50, -36, 6) + EL(50, -36, 6), { f: '#8E2F4C', w: 2.4 }))); }),
    (n > 2 ? [] : [150, 706]).map((x) => at(x - 26, 326, 0.52, timerCandle({ left: 0.7, as: 'g' }))), o.ghost ? at(20, 560, 0.8, h('g', { class: 'a-ghost', opacity: 0.88 }, relative('reggie', { ghost: true, look: [0.8, -0.8] }))) : null], { ...o, fit: 'xMidYMid slice', clip: true }, 'a-final');
}
// The four how-to pictures, 1240 x 600, without words. n 1 he walks, 2 you set a trap, 3 you know a little, 4 you vote. players: [{color,shape}]
export function introCard(n, o = {}) {
  const pl = o.players || ['#ff5a4f', '#3fa9ff', '#ffc928', '#46c96b'].map((color, i) => ({ color, shape: ['circle', 'square', 'triangle', 'diamond'][i] })), W = 1240, H = 600, bg = (a, b) => [wallpaperG(a, b, W, H), S(RC(-6, 486, W + 12, 130), { f: '#5A3626', w: 3.4, ht: { a: 1, g: 11, w: 1.5, o: 0.45 } }), S(RC(-6, 470, W + 12, 18), { f: '#8A5636', w: 3, hi: [0, 4, '#E0B47A', 0.7] })]; let g;
  const bigDoor = (x, label) => [S(`M${x - 92} 488V250C${x - 92} 130 ${x + 92} 130 ${x + 92} 250V488Z`, { f: '#C9A46A', w: 4, sh: SH(10, 0), hi: [5, 5, '#FFF0BE', 0.7] }), S(`M${x - 70} 488V252C${x - 70} 160 ${x + 70} 160 ${x + 70} 252V488Z`, { f: '#F0B04A', w: 3.4, in: glow(x, 360, 150, '#FFF3C0', 1) }), S(`M${x + 70} 488V252C${x + 70} 216 ${x + 50} 188 ${x + 24} 180L${x + 20} 230V508Z`, { f: '#6B3E24', w: 3.4, sh: SH(7, 0), in: L(`M${x + 34} 220V330H${x + 58}V240ZM${x + 34} 360V470H${x + 58}V360Z`, 2) }), at(x, 96, 1, clockG(label, 38))];
  if (n === 1) g = [bg('#8E3E2E', '#A85442'), bigDoor(250, 9), bigDoor(660, 10), bigDoor(1070, 11), footprints([{ x: 120, y: 540 }, { x: 610, y: 540 }], { scale: 2.6, step: 62 }), glow(660, 400, 260, '#FFC862', 0.5), at(570, 214, 0.92, victim('reggie', { as: 'g' })), at(772, 372, 1.5, h('g', {}, flame(0, 0), S(RC(-6, 0, 12, 26), { f: '#FFF3DC', w: 2.2 }))), smallHeirloom(400, 190, 110, 140, '#4E6E8C', 'crispin', -3), smallHeirloom(812, 190, 110, 140, '#5A4A86', 'hortensia', 4)];
  else if (n === 2) g = [bg('#2F5D46', '#42785A'), glow(620, 340, 420, '#FFC862', 0.6), at(230, -8, 1.65, h('g', {}, TRAP.chandelier.draw('set'))), at(680, -6, 1.75, h('g', {}, TRAP.piano.draw('set'))), at(40, 262, 1.5, h('g', {}, TRAP.armour.draw('set'))), h('g', { transform: 'translate(1190 252) scale(-1.5 1.5)' }, mirrored(true, () => TRAP.cannon.draw('set'))), at(505, 190, 0.95, victim('reggie', { as: 'g', look: [0.2, -0.1] })), [[66, 92, [140, 226], [128, 300]], [204, 64, [300, 130], [385, 60]], [600, 40, [708, 110], [842, 46]], [1066, 92, [1130, 226], [1148, 340]]].map(([x, y, p, q], i) => [rope(`M${p[0]} ${p[1]}Q${(p[0] + q[0]) / 2 + 10} ${(p[1] + q[1]) / 2 + 26} ${q[0]} ${q[1]}`, 3), at(x, y, 0.86, heirPortrait(i, { as: 'g', color: pl[i].color, mood: 'smug', look: [i < 2 ? 1 : -1, 0.6] }))])];
  else if (n === 3) g = [bg('#3A2A52', '#523E70'), glow(620, 420, 520, '#FFC862', 0.5), [0, 1, 2, 3].map((i) => at(50 + i * 290, 138, 1.74, heir(i, { as: 'g', color: pl[i].color, mood: ['sly', 'smug', 'shock', 'sly'][i], look: [[1, 0], [-1, 0], [1, 0.2], [-1, -0.1]][i] }))), S(RC(-6, 448, W + 12, 170), { f: '#6B3E2A', w: 4, hi: [0, 8, '#C98B4E', 0.6], ht: { a: 1, g: 12, w: 1.6, o: 0.4 } }), [0, 1, 2, 3].map((i) => at(104 + i * 290, 462, 1, rotG([-5, 4, -3, 6][i], 90, 50, tornG('torn', 180, 104, i + 2), at(38, 24, 0.66, h('g', {}, at(24, 34, 1.5, [clockG(10 + i, 20)]))), T(['?', '!', '?', '…'][i], 124, 28, 52, ['#7E2F48', '#1F6E56', '#7E2F48', '#43305C'][i], { weight: 20 }))))];
  else g = [bg('#5A2430', '#7A3644'), glow(620, 330, 440, '#FFC862', 0.65), at(560, 160, 0.68, rotG(-10, 90, 60, envelope({ as: 'g', color: pl[0].color, mark: pl[0].shape }))), [[380, 120, -24], [724, 140, 18], [640, 62, 12]].map(([x, y, a], i) => at(x, y, 0.78, rotG(a, 90, 60, envelope({ as: 'g', color: pl[i + 1].color, mark: pl[i + 1].shape })))), [0, 1, 2, 3].map((i) => at([56, 246, 800, 990][i], [212, 238, 238, 212][i], 1.3, heir(i, { as: 'g', color: pl[i].color, mood: ['smug', 'sly', 'shock', 'smug'][i], look: [i < 2 ? 1 : -1, -0.2] }))), S(RC(-6, 440, W + 12, 170), { f: '#6B3E2A', w: 4, hi: [0, 8, '#C98B4E', 0.6], ht: { a: 1, g: 12, w: 1.6, o: 0.4 } }), at(485, 262, 1.05, ballotBox({ as: 'g' }))];
  return out(W, H, [(() => { const k = nid('i'); return [h('clipPath', { id: k }, h('rect', { x: 24, y: 24, width: W - 48, height: H - 48 })), h('g', { 'clip-path': `url(#${k})` }, g)]; })(), carved(42, 42, W - 84, H - 84, 24)], o, 'a-intro');
}
// Three awards, 160 x 170: shameless | bloodhound | harmless
export function award(id, o = {}) {
  const pic = { shameless: () => [S('M-34 -22C-20 -34 -6 -30 0 -20C6 -30 20 -34 34 -22C36 4 20 18 0 10C-20 18 -36 4 -34 -22Z', { f: '#6A1F6E', w: 2.8, sh: SH(4, 5) }), S('M-24 -12C-18 -20 -8 -18 -6 -8C-12 -2 -22 -4 -24 -12ZM24 -12C18 -20 8 -18 6 -8C12 -2 22 -4 24 -12Z', { f: '#FFF8E6', w: 2 }), L('M-18 22C-8 32 10 32 20 20', 4)], bloodhound: () => [S('M-20 -26C-6 -34 6 -34 20 -26C24 -8 18 14 14 24C6 32 -6 32 -14 24C-18 14 -24 -8 -20 -26Z', { f: '#A8703C', w: 2.8, sh: SH(5, 5), hi: [3, 3, '#F0C890', 0.6] }), S('M-20 -26C-38 -26 -42 4 -34 18C-24 16 -20 -4 -18 -18ZM20 -26C38 -26 42 4 34 18C24 16 20 -4 18 -18Z', { f: '#6B3E24', w: 2.6 }), S(EL(0, 14, 10, 7), { f: INK, w: 1 }), eye(-8, -8, 5, { lid: 0.45, c: '#A8703C' }), eye(8, -8, 5, { lid: 0.45, c: '#A8703C' })], harmless: () => at(-34, -30, 0.36, TRAP.rug.draw('sprung'), at(0, 0, 1), L('M60 60l0 0', 1)) }[id] || MARK.hat;
  return out(160, 170, [S('M46 88L30 164 56 150 74 168 80 104ZM114 88L130 164 104 150 86 168 80 104Z', { f: PAL.wax, w: 2.8, sh: SH(5, 4) }), S((() => { let d = ''; for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283, r = i % 2 ? 62 : 70; d += (i ? 'L' : 'M') + n1(80 + Math.cos(a) * r) + ' ' + n1(70 + Math.sin(a) * r); } return d + 'Z'; })(), { f: '#D9A648', w: 3, sh: SH(6, 6, '#5A3010', 0.5), hi: [4, 4, '#FFF3C8', 0.8] }), S(EL(80, 70, 50), { f: '#F3E6C8', w: 2.6, sh: SH(-3, -3, '#5A3010', 0.3) }), id === 'harmless' ? at(38, 28, 0.42, TRAP.rug.draw('sprung')) : at(80, 72, 1.05, pic())], o, 'a-award');
}

// ---------- the phone: notes passed under the table ----------
function tornG(kind, w, hh, sd = 1) {
  const f = kind === 'torn' ? '#F3E3BC' : '#E9DCC4', d = kind === 'torn' ? roughRect(w, hh, 5, sd * 31, { t: true, r: true, b: true }) : roughRect(w, hh, 3, sd * 17), r = rnd(sd * 7);
  const blots = kind === 'torn' ? [] : [0, 1, 2].map((i) => { const x = w * (0.62 + r() * 0.34), y = hh * (0.1 + r() * 0.8), q = 14 + r() * 24; return [S(EL(n1(x), n1(y), n1(q * 1.7), n1(q)), { f: '#5A6A9A', fo: 0.16, w: 1.6, c: '#5A6A9A', o: 0.8, amp: 5, heavy: 1 }), S(EL(n1(x - q * 0.3), n1(y), n1(q), n1(q * 0.55)), { f: '#3A4678', fo: 0.2, w: 0, amp: 4 }), S(`M${n1(x)} ${n1(y)}C${n1(x - 5)} ${n1(y + q)} ${n1(x - 4)} ${n1(y + q * 1.6)} ${n1(x - 5)} ${n1(y + q * 2)}C${n1(x - 5)} ${n1(y + q * 2 + 9)} ${n1(x + 5)} ${n1(y + q * 2 + 9)} ${n1(x + 5)} ${n1(y + q * 2)}C${n1(x + 4)} ${n1(y + q * 1.6)} ${n1(x + 6)} ${n1(y + q)} ${n1(x + 8)} ${n1(y)}Z`, { f: '#3A4678', fo: 0.26, w: 0 })]; });
  return [h('path', { d, fill: '#2A1608', opacity: 0.35, transform: 'translate(3 5)' }), S(d, { f, w: 2.6, amp: 0.2, sh: SH(6, 6, '#A8743C', 0.35), hi: [3, 3, '#fff', 0.8], in: blots }), kind === 'torn' ? [L(`M${w * 0.82} 6L${w * 0.76} ${hh * 0.32} ${w * 0.8} ${hh * 0.4}`, 1.8, '#8C6A4A'), L(`M8 ${hh * 0.72}L${w * 0.09} ${hh * 0.66}`, 1.6, '#8C6A4A')] : L(`M${w - 34} 5L${w - 5} 30M${w - 26} 5L${w - 5} 22`, 1.4, '#8C6A4A')];
}
// A scrap of the diary at any size. kind torn (three rooms) | smudged (two rooms, ink run by a tear)
export const scrap = (o = {}) => { const w = o.w || 330, hh = o.h || 180; return out(w, hh, tornG(o.kind || 'torn', w, hh, o.seed || 1), { ...o, w, h: hh }, 'a-scrap'); };
// A hand-ruled box for buttons and panels at any size. tone paper|gold|dark|wax|sage|moon ; pressed, dashed
export function inkBox(o = {}) { const w = o.w || 300, hh = o.h || 56, f = { paper: '#FFF8E6', gold: '#F6C45A', dark: '#2A2140', wax: '#8E2F4C', sage: '#CFE3CF', moon: '#CBD6F2', page: '#F3E6C8' }[o.tone || 'paper'], p = o.pressed ? 3 : 0, dark = o.tone === 'dark' || o.tone === 'wax'; return out(w, hh, [fillP(RR(4, 5, w - 5, hh - 5, 7), INK, 0.9), at(p, p, 1, S(RR(1.5, 1.5, w - 7, hh - 8, 7), { f, w: 2.6, sh: SH(3, 4, dark ? '#0C0814' : '#A8743C', 0.4), hi: [2, 3, '#fff', dark ? 0.25 : 0.85] }), o.color ? S(RC(6, 7, 7, hh - 19), { f: o.color, w: 1.4 }) : null)], { ...o, w, h: hh, fit: 'none' }, 'a-inkbox'); }
// The phone's paper with an inked border and candlelight, any size. tone day (parchment) | night (for the replay)
export function phonePaper(o = {}) { const w = o.w || 390, hh = o.h || 740, n = o.tone === 'night'; const cor = (x, y, r) => rotG(r, x, y, L(`M${x} ${y + 34}C${x} ${y + 8} ${x + 8} ${y} ${x + 34} ${y}M${x + 4} ${y + 4}C${x + 20} ${y + 8} ${x + 22} ${y + 22} ${x + 12} ${y + 22}C${x + 6} ${y + 20} ${x + 8} ${y + 14} ${x + 13} ${y + 15}`, 2.2, n ? '#6B5A8C' : '#8C6A4A'));
  return out(w, hh, [h('rect', { width: w, height: hh, fill: n ? '#1A1530' : PAL.parchment }), glow(w * 0.3, hh * 0.16, w * 1.1, n ? '#5A4A8E' : '#FFFBEA', n ? 0.5 : 0.9), h('path', { d: hatchD([{ p: [[w, hh * 0.62], [w, hh], [w * 0.35, hh]] }], { a: 48, g: 11, w: 1.3, seed: 3 }) + hatchD([{ p: [[0, 0], [w * 0.3, 0], [0, 60]] }], { a: 48, g: 9, w: 1.2, seed: 5 }), fill: n ? '#6B5A8C' : '#A8865A', opacity: n ? 0.4 : 0.35 }), L(`M44 9H${w - 44}M44 ${hh - 9}H${w - 44}M9 44V${hh - 44}M${w - 9} 44V${hh - 44}`, 1.8, n ? '#6B5A8C' : '#8C6A4A'), cor(9, 9, 0), cor(w - 9, 9, 90), cor(w - 9, hh - 9, 180), cor(9, hh - 9, 270)], { ...o, w, h: hh, fit: 'none', clip: true }, 'a-phonepaper'); }
// Waiting: your own heir looking at the ceiling, whistling, with a halo that does not fit. 300 x 260
export const innocent = (seat, o = {}) => out(300, 260, [glow(150, 120, 140, '#FFD37A', 0.6), at(50, 30, 1.25, heir(seat, { as: 'g', color: o.color, mood: 'innocent', look: [0.45, -1] })), rotG(-10, 150, 24, S(EL(150, 24, 54, 12) + EL(150, 24, 42, 6), { f: '#F6C45A', w: 2.6, hi: [2, 2, '#fff', 0.8] }), L('M104 32L96 66', 2.4, '#8A5A20')), L('M246 96V66L268 60V88', 3.2), S(EL(240, 97, 7, 5) + EL(262, 89, 7, 5), { f: INK, w: 1 }), L('M36 120V94', 3), S(EL(30, 121, 7, 5), { f: INK, w: 1 })], o, 'a-innocent');
// Eyes in the dark, for 'look at the mansion'. 320 x 140
export const peekers = (o = {}) => out(320, 140, [S('M10 130C20 60 60 30 110 44C150 4 220 14 236 50C290 40 316 90 310 132Z', { f: '#1A1430', w: 3, ht: { a: 50, g: 7, c: '#5A5488', o: 0.5 } }), [[66, 84, 10], [130, 66, 14], [200, 74, 12], [262, 96, 9]].map(([x, y, r], i) => [eye(x - r * 1.15, y, r, { c: '#1A1430', white: '#FFE9A0', lid: [0.22, 0, 0.3, 0.1][i], look: o.look || [0.4, -0.3] }), eye(x + r * 1.15, y, r, { c: '#1A1430', white: '#FFE9A0', lid: [0.22, 0, 0.3, 0.1][i], look: o.look || [0.4, -0.3] })])], o, 'a-peekers');
const quillG = () => [S('M34 -36C10 -34 -16 -8 -22 20C-2 18 26 -6 34 -36Z', { f: '#FFF8E6', w: 2.6, sh: SH(4, 4, '#8FA8E0') }), L('M30 -32C10 -14 -14 8 -32 36', 3)];
const ICON = {
  trap: () => [S('M-34 18C-34 -14 34 -14 34 18L26 26 20 14 12 26 4 14 -4 26 -12 14 -20 26 -28 14Z', { f: '#A9B0C4', w: 2.8, sh: SH(4, 4), hi: [3, 3, '#fff', 0.7] }), S('M-34 22C-20 34 20 34 34 22L34 34H-34Z', { f: '#6E6480', w: 2.8 }), S(EL(0, 26, 7), { f: PAL.gold, w: 2.2 })], quill: quillG, route: () => at(0, 0, 1, footprints([{ x: -34, y: 24 }, { x: 0, y: -4 }, { x: 34, y: -22 }], { scale: 1.6, step: 25 })),
  note: () => at(-36, -24, 0.4, envelope({ as: 'g' })), candle: () => at(-24, -40, 1.1, candleToken({ as: 'g' })), hush: () => [S('M-26 -8C-14 -20 -6 -14 0 -8C6 -14 14 -20 26 -8C14 12 -14 12 -26 -8Z', { f: '#B8324F', w: 2.8, sh: SH(3, 4) }), L('M-24 -7C-10 -4 10 -4 24 -7', 2), S('M-6 40V-20C-6 -28 8 -28 8 -20V40Z', { f: PAL.skin, w: 2.8, sh: SH(4, 0, '#B8755F', 0.5) })],
  look: () => at(0, 0, 1.5, MARK.eye()), tick: () => at(0, 0, 1.4, withTint((c) => (c === INK ? '#1F6E56' : c), MARK.tick)), ask: () => at(0, 0, 1.4, MARK.ask()), tomb: () => at(0, 4, 0.75, tombG()), diary: () => [S('M-32 -34H26C34 -34 34 -26 34 -26V36H-32Z', { f: '#8E2F4C', w: 3, sh: SH(5, 5), hi: [3, 3, '#F09AB0', 0.6] }), S(RC(-28, 28, 60, 8), { f: '#FFF8E6', w: 1.8 }), L('M-20 -34V28', 2.4), S(EL(6, -4, 13), { f: PAL.gold, w: 2.2 }), at(6, -3, 0.42, MARK.hat())],
};
export const ICONS = Object.keys(ICON);
// Small drawings for buttons and lines, 90 x 90: trap quill route note candle hush look tick ask tomb diary
export const icon = (id, o = {}) => out(90, 90, at(45, 45, 1, (ICON[id] || ICON.ask)()), o, 'a-icon');
// A tiny plan of the house for choosing a room on a phone: where each of the 8 rooms goes, in percent of the box
export const HOUSE_GRID = { bedroom: [0, 0, 33.3, 33.3], gallery: [33.3, 0, 33.4, 33.3], observatory: [66.7, 0, 33.3, 33.3], library: [0, 33.3, 33.3, 33.4], dining: [33.3, 33.3, 33.4, 33.4], conservatory: [66.7, 33.3, 33.3, 33.4], cellar: [0, 66.7, 50, 33.3], kitchen: [50, 66.7, 50, 33.3] };

// ---------- helpers for the screen builders ----------
// Any drawing as a css background: el.style.backgroundImage = asURL(inkBox({w:300,h:56}))
export function asURL(node) { const c = node.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); return `url("data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(c))}")`; }
let grainURL = null;
// Paper tooth: a div to lay over the finished picture (it ignores the mouse)
export function grain(o = {}) {
  if (!grainURL) { const c = document.createElement('canvas'); c.width = c.height = 240; const x = c.getContext('2d'), im = x.createImageData(240, 240), r = rnd(77); for (let i = 0; i < 57600; i++) { const v = r(), k = i * 4, dark = v < 0.5; im.data[k] = dark ? 40 : 255; im.data[k + 1] = dark ? 24 : 244; im.data[k + 2] = dark ? 30 : 214; im.data[k + 3] = Math.floor(Math.pow(r(), 2.2) * (dark ? 34 : 15)); } x.putImageData(im, 0, 0); x.lineWidth = 0.8; for (let i = 0; i < 90; i++) { x.strokeStyle = i % 2 ? 'rgba(40,24,30,.10)' : 'rgba(255,248,224,.12)'; const a = r() * 240, b = r() * 240; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + r() * 20 - 10, b + r() * 20 - 10, a + r() * 30 - 15, b + r() * 30 - 15); x.stroke(); } grainURL = c.toDataURL(); }
  return h('div', { class: 'a-grain', style: `position:absolute;inset:0;pointer-events:none;background:url(${grainURL});opacity:${o.o || 0.7}` });
}
const ROOT = '.game-four-traps-for-uncle-reggie';
// Movement shared by both screens. Call useArtCSS() once in mount()
export const ART_CSS = `
R .a-veil,R .a-warm{transition:opacity .9s ease}
R .a-lid,R .a-pupil{transition:transform .45s ease}
R .a-flame{animation:ft-flame 1.7s ease-in-out infinite alternate}
R .a-flame:nth-of-type(2n){animation-duration:1.3s;animation-delay:-.6s}
R .a-halo{animation:ft-halo 2.3s ease-in-out infinite alternate}
R .is-walking .a-bob{animation:ft-bob .36s ease-in-out infinite alternate;transform-origin:50% 100%;transform-box:fill-box}
R .is-walking .a-step0,R .is-walking .a-step1{display:block!important;animation:ft-step .36s steps(1) infinite}
R .is-walking .a-step1{animation-delay:-.18s}
R .a-ghost{animation:ft-float 2.6s ease-in-out infinite alternate}
R .is-swinging{transform-origin:50% -30px;animation:ft-swing 3.4s ease-in-out infinite alternate}
R .is-laughing .a-bob,R .is-laughing{animation:ft-laugh .22s ease-in-out infinite alternate;transform-origin:50% 100%}
R .a-trap .a-part{transform-box:fill-box}
R .a-above.is-springing .a-part{animation:ft-drop .55s cubic-bezier(.5,0,.9,.6) both}
R .a-below.is-springing .a-part{animation:ft-pop .5s cubic-bezier(.2,1.6,.4,1) both;transform-origin:50% 100%}
R .a-side.is-springing .a-part{animation:ft-thrust .5s cubic-bezier(.2,1.6,.4,1) both;transform-origin:0 100%}
R .a-poof.is-on{animation:ft-poof .8s ease-out both}
R .a-flyhat.is-on{animation:ft-hat 1.5s cubic-bezier(.3,.1,.6,1) both}
R .a-foot{opacity:0;animation:ft-foot .22s ease-out both;animation-delay:calc(var(--i)*70ms)}
R .a-thread .a-line,R .a-accuse .a-line{stroke-dasharray:1;animation:ft-draw .55s ease-out both}
R .a-thread .a-twist{animation:ft-fade .3s .5s both}
R .a-thread .a-tag-in{transform-box:fill-box;transform-origin:50% 50%;animation:ft-stamp .28s .5s both}
R .a-stamp.is-on{animation:ft-stamp .3s cubic-bezier(.2,1.5,.4,1) both}
R .a-seal.is-on{animation:ft-stamp .32s cubic-bezier(.2,1.5,.4,1) both}
R .a-news.is-on{animation:ft-news .95s cubic-bezier(.2,.8,.3,1) both}
R .a-rain path{animation:ft-rain .7s linear infinite}
R .is-shaking{animation:ft-shake .32s linear both}
R .is-doorlit .a-doorlight{animation:ft-door 1s ease-in-out both}
@keyframes ft-flame{0%{transform:scale(1,.94) rotate(-3deg)}50%{transform:scale(.94,1.07) rotate(2deg)}100%{transform:scale(1.04,.98) rotate(-1deg)}}
@keyframes ft-halo{from{opacity:.75}to{opacity:1}}
@keyframes ft-bob{from{transform:translateY(0) rotate(-1.6deg)}to{transform:translateY(-7px) rotate(1.6deg)}}
@keyframes ft-step{0%{visibility:visible}50%{visibility:hidden}}
@keyframes ft-float{from{transform:translateY(3px)}to{transform:translateY(-7px)}}
@keyframes ft-swing{from{transform:rotate(-3.2deg)}to{transform:rotate(3.2deg)}}
@keyframes ft-laugh{from{transform:translateY(0) scale(1,1)}to{transform:translateY(-2px) scale(1.01,.98)}}
@keyframes ft-drop{from{transform:translateY(-240px) rotate(-4deg)}80%{transform:translateY(0)}90%{transform:translateY(-9px)}to{transform:none}}
@keyframes ft-pop{from{transform:scale(1,.1)}to{transform:none}}
@keyframes ft-thrust{from{transform:scale(.55,1) skewX(12deg)}to{transform:none}}
@keyframes ft-poof{0%{transform:scale(.2);opacity:0}25%{opacity:1}100%{transform:scale(1.25);opacity:0}}
@keyframes ft-hat{0%{transform:none}45%{transform:translate(34px,-90px) rotate(210deg)}100%{transform:translate(80px,30px) rotate(372deg)}}
@keyframes ft-foot{from{opacity:0}to{opacity:1}}
@keyframes ft-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes ft-fade{from{opacity:0}to{opacity:1}}
@keyframes ft-stamp{from{transform:scale(2.3);opacity:0}to{transform:none;opacity:1}}
@keyframes ft-news{from{transform:rotate(-740deg) scale(.04)}to{transform:rotate(-3deg)}}
@keyframes ft-rain{to{transform:translate(-20px,72px)}}
@keyframes ft-shake{20%{transform:translate(-7px,4px)}40%{transform:translate(6px,-5px)}60%{transform:translate(-4px,-2px)}80%{transform:translate(3px,2px)}}
@keyframes ft-door{0%,100%{opacity:0}45%{opacity:1}}
@media(prefers-reduced-motion:reduce){R *{animation:none!important}R .a-foot{opacity:1}}
`.replace(/(^|[\n,{}])R /g, `$1${ROOT} `);
export function useArtCSS() { if (!document.getElementById('ft-art-css')) document.head.append(h('style#ft-art-css', {}, ART_CSS)); }

// ---------- added for the table screen ----------
// The winner's crown by itself, 120 x 70
export const crown = (o = {}) => out(120, 70, [S('M20 60L10 20 36 40 60 10 84 40 110 20 100 60Z', { f: '#F6C45A', w: 3.4, sh: SH(6, 4, '#7A3E10', 0.5), hi: [4, 4, '#FFF6D0', 0.8] }), S(EL(60, 8, 6) + EL(10, 18, 6) + EL(110, 18, 6), { f: '#8E2F4C', w: 2.4 })], o, 'a-crown');
// The stacked pages at the outer edge of the open book, 30 x 724. side left|right
export const bookEdge = (o = {}) => out(30, 724, at(o.side === 'right' ? 30 : 0, 0, [o.side === 'right' ? -1 : 1, 1], [S('M2 -6H34V730H2Z', { f: '#5A2F2A', w: 3, ht: { a: 60, g: 6 } }), [8, 13, 18, 23].map((x, i) => S(`M${x} ${2 + i}H34V${722 - i * 2}H${x}Z`, { f: ['#A8864E', '#E6D3A6', '#C8A86C', '#F3E6C8'][i], w: 1.5, amp: 0.6 }))]), o, 'a-edge');
