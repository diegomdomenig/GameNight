// The Cathedral of Saint Nobody: every drawing in the game. See ART.md for the list and options.
// Each function returns a fresh <svg> that can stand in HTML or be nested in another drawing (options x, y, size or w).
import { h, token } from '/public/client.js';

export const C = {
  parch: '#F1E4C6', parchHi: '#FBF3DD', parchDk: '#D8C49A', parchSh: '#B99F70', ink: '#2B2118',
  ultra: '#24477F', ultraHi: '#4F7ABB', verm: '#C23B22', vermHi: '#E4714F', moss: '#5E7A3A', mossHi: '#8FA95C', plum: '#7A3B69', plumHi: '#A8668F',
  gold: '#D9A441', goldHi: '#F8DF97', goldDk: '#9C6A1E', stone: '#B9AD98', stoneHi: '#DED4BF', stoneDk: '#857963',
  night: '#1C2340', nightHi: '#39426E', green: '#3F7D3A', red: '#B3261E', white: '#FBF6E9', skin: '#EBC29B', sand: '#E5C67F', sandDk: '#C39B4E', wood: '#A2733F', woodHi: '#C4965A', woodDk: '#6B4526',
};
export const DISPLAY = "Luminari, 'Iowan Old Style', Palatino, 'Palatino Linotype', Georgia, serif";
export const BODY = "'Iowan Old Style', Palatino, 'Palatino Linotype', 'Book Antiqua', Georgia, serif";
export const KINDS = ['bell', 'gargoyle', 'window', 'saint', 'organ', 'goat'];
// Where things sit on the 1440 x 848 table page
export const LAYOUT = {
  stage: [1440, 848], picture: { x: 292, y: 16, w: 838, h: 816 }, headline: { x: 382, y: 26, w: 660, h: 62 },
  meter: { x: 40, y: 92, w: 232, h: 452 }, round: { x: 40, y: 14, w: 232, h: 72 }, leftFoot: { x: 40, y: 560, w: 232, h: 270 },
  plaques: [0, 1, 2, 3].map((i) => ({ x: 1146, y: 16 + i * 206, w: 268, h: 196 })),
  tower: { x: 486, y: 776, storey: 72, width: 316, step: 10 }, crane: { x: 662, y: 92, w: 460, h: 690 },
  signs: [{ x: 712, y: 122 }, { x: 916, y: 122 }, { x: 712, y: 408 }, { x: 916, y: 408 }], sign: { w: 190, h: 142 }, bribe: { w: 190, h: 42, step: 43, dy: 146 },
  action: { x: 700, y: 110, w: 410, h: 620 }, cart: { x: 690, y: 566, w: 420, h: 220 },
};

let uid = 0;
const id = (p) => `csn-${p}-${++uid}`;
const rng = (seed) => { let a = (seed * 2654435761) >>> 0 || 7; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const r1 = (n) => Math.round(n * 10) / 10;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// A seat colour ground into medieval pigment: still clearly that seat, but at home on parchment
export const pigment = (color) => mix(color || C.stone, '#5A3420', 0.2);
const dark = (c, t = 0.3) => mix(c, C.ink, t), light = (c, t = 0.35) => mix(c, '#FFF6DC', t);

const INK = { stroke: C.ink, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
const P = (d, fill = 'none', sw = 2.4, more) => h('path', { d, fill, 'stroke-width': sw, ...INK, ...more });       // inked shape
const F = (d, fill, more) => h('path', { d, fill, ...more });                                                       // paint without outline
const L = (d, sw = 1.6, stroke = C.ink, more) => h('path', { d, fill: 'none', 'stroke-width': sw, ...INK, stroke, ...more }); // line
const O = (cx, cy, r, fill = 'none', sw = 2.4, more) => h('circle', { cx, cy, r, fill, 'stroke-width': sw, ...INK, ...more });
const E = (cx, cy, rx, ry, fill = 'none', sw = 2.4, more) => h('ellipse', { cx, cy, rx, ry, fill, 'stroke-width': sw, ...INK, ...more });
const G = (attrs, ...kids) => h('g', attrs || {}, ...kids);
const at = (x, y, s, ...kids) => G({ transform: `translate(${r1(x)} ${r1(y)})${s && s !== 1 ? ` scale(${s})` : ''}` }, ...kids);
const turn = (deg, x, y, ...kids) => G({ transform: `rotate(${r1(deg)} ${x} ${y})` }, ...kids);
const flip = (cx, ...kids) => G({ transform: `translate(${cx * 2} 0) scale(-1 1)` }, ...kids);
const T = (x, y, str, size, o = {}) => h('text', { x, y, 'font-size': size, 'font-family': o.font || BODY, 'font-weight': o.weight || 700, 'text-anchor': o.anchor || 'middle', fill: o.fill || C.ink, 'font-style': o.italic && 'italic', 'letter-spacing': o.space, stroke: o.stroke, 'stroke-width': o.sw, 'paint-order': o.stroke && 'stroke', 'stroke-linejoin': 'round', class: o.cls }, str);
const fit = (str, width, max, k = 0.54) => Math.min(max, r1(width / Math.max(1, String(str).length * k)));

function make(name, vw, vh, o, ...kids) {
  const w = o.w || o.size, ht = o.h && !o.w ? o.h : w ? (w * vh) / vw : null;
  return h('svg', { class: `csn-art csn-${name}${o.state ? ' is-' + o.state : ''}${o.cls ? ' ' + o.cls : ''}`, viewBox: `0 0 ${vw} ${vh}`, x: o.x, y: o.y, width: w || (o.h ? r1((o.h * vw) / vh) : null), height: ht && r1(ht),
    style: { overflow: 'visible' }, 'aria-hidden': o.title ? null : 'true', role: o.title && 'img', 'aria-label': o.title }, ...kids);
}
// Hand-drawn straight edges: corners stay put, the line between them wanders a little
function wob(pts, seed = 1, amp = 1.2, closed = true) {
  const r = rng(seed), n = pts.length; let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n], len = Math.hypot(x1 - x0, y1 - y0) || 1, k = Math.max(1, Math.round(len / 90));
    for (let j = 1; j <= k; j++) {
      const j0 = (j - 0.5) / k, j1 = j / k, o = (r() - 0.5) * 2 * amp, e = j === k ? 0 : (r() - 0.5) * amp, nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
      d += `Q${r1(x0 + (x1 - x0) * j0 + nx * o)} ${r1(y0 + (y1 - y0) * j0 + ny * o)} ${r1(x0 + (x1 - x0) * j1 + nx * e)} ${r1(y0 + (y1 - y0) * j1 + ny * e)}`;
    }
  }
  return d + (closed ? 'Z' : '');
}
const box = (x, y, w, ht, seed = 1, amp = 1.2) => wob([[x, y], [x + w, y], [x + w, y + ht], [x, y + ht]], seed, amp);
// Short diagonal pen strokes filling a box: the only kind of shadow this scribe knows
function hatch(x, y, w, ht, step = 6, seed = 3, sw = 1.1, op = 0.5) {
  const r = rng(seed); let d = '';
  for (let yy = y + step; yy < y + ht; yy += step) d += `M${r1(x + r() * 2)} ${r1(yy)}L${r1(x + w - r() * w * 0.25)} ${r1(yy - w * 0.55)}`;
  return L(d, sw, C.ink, { opacity: op });
}
const arch = (x, y, w, ht) => { const k = Math.min(w * 0.62, ht * 0.7); return `M${r1(x)} ${r1(y + ht)}L${r1(x)} ${r1(y + k)}C${r1(x)} ${r1(y + k * 0.45)} ${r1(x + w * 0.3)} ${r1(y + k * 0.12)} ${r1(x + w / 2)} ${r1(y)}C${r1(x + w * 0.7)} ${r1(y + k * 0.12)} ${r1(x + w)} ${r1(y + k * 0.45)} ${r1(x + w)} ${r1(y + k)}L${r1(x + w)} ${r1(y + ht)}Z`; };
const star = (cx, cy, n, r, r2, a0 = -90) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = ((a0 + (i * 180) / n) * Math.PI) / 180, q = i % 2 ? r2 : r; d += (i ? 'L' : 'M') + r1(cx + Math.cos(a) * q) + ' ' + r1(cy + Math.sin(a) * q); } return d + 'Z'; };
const clip = (d, ...kids) => { const i = id('clip'); return G(null, h('clipPath', { id: i }, h('path', { d })), G({ 'clip-path': `url(#${i})` }, ...kids)); };
// Gold leaf lattice behind important people
function diaper(x, y, w, ht, step, col, dot) { let d = ''; const dots = []; for (let i = -ht; i < w; i += step) d += `M${x + i} ${y}l${ht} ${ht}M${x + i + ht} ${y}l${-ht} ${ht}`; for (let j = 0; j * step / 2 < ht; j++) for (let i = 0; i * step < w + step; i++) dots.push(h('circle', { cx: r1(x + i * step + (j % 2 ? step / 2 : 0) + (ht % step) * 0), cy: r1(y + (j * step) / 2), r: 1.7, fill: dot })); return G(null, L(d, 1, col, { opacity: 0.75 }), dots); }

// ---------------------------------------------------------------- ornaments
const mouse = (x, y, s = 1) => at(x, y, s, L('M9 5C15 6 17 1 21 3', 1.4), P('M0 7C-1 2 3-1 7 1 11 2 11 7 9 8L1 8Z', '#8B7A68', 1.4), O(3, 0, 2, '#C9A28C', 1.2), O(0.8, 4.4, 0.7, C.ink, 0));
const ORN = {
  bell: () => G(null,
    P(box(17, 5, 66, 13, 4, 1), C.wood), F('M18 13H82V17H18Z', C.woodDk, { opacity: 0.55 }), L('M26 9H48M58 10H74', 1.1), mouse(60, -3, 0.95),
    turn(5, 50, 18, P('M41 16h18v9H41z', C.goldDk, 2.2), E(48, 88, 7, 7.5, C.woodDk),
      P('M50 21C38 21 34 31 33 45 32 61 26 70 16 78 14 84 17 86 21 86H79C83 86 86 84 84 78 74 70 68 61 67 45 66 31 62 21 50 21Z', C.gold, 3),
      F('M57 23C65 28 65 37 66 45 67 61 73 70 82 79 83 83 81 84 78 84H64C67 66 63 40 57 23Z', C.goldDk, { opacity: 0.6 }),
      L('M41 31C38 44 39 57 31 70', 5, C.goldHi), L('M34 42Q50 47 66 42M35 47Q50 52 66 47M24 71Q50 79 76 71', 1.8), F('M50 56l3 5 5 1-4 4 1 6-5-3-5 3 1-6-4-4 5-1Z', C.goldHi),
      L('M71 64l6 6M69 56l5 6M75 76l5 4', 1.3)),
    L('M9 62Q5 70 8 79M92 62Q96 70 93 79', 2)),
  gargoyle: () => G(null,
    [0, 1].map((m) => (m ? flip : (c, ...k) => G(null, ...k))(50, P('M34 56C16 50 5 34 3 14 12 15 17 21 19 27 23 20 28 20 32 27 36 26 40 32 42 42Z', C.stoneDk, 2.6), L('M19 27Q25 40 36 50M32 27Q34 38 39 47', 1.5))),
    P('M27 92C16 86 20 62 38 54H62C80 62 84 86 73 92Z', C.stone, 2.6), F('M62 56C78 63 82 86 72 91H58C66 80 66 66 62 56Z', C.stoneDk, { opacity: 0.65 }),
    P('M39 66C36 76 37 84 35 92H48V72M61 66C64 76 63 84 65 92H52V72', C.stoneHi, 2.2), L('M39 88v4M44 88v4M56 88v4M61 88v4', 1.6), P('M27 92c-8 0-10-5-7-10M73 92c8 0 10-5 7-10', C.stone, 2.2),
    P('M27 30 10 20C10 32 15 40 24 42ZM73 30 90 20C90 32 85 40 76 42Z', C.stone, 2.4), F('M24 33 14 25C15 32 18 36 23 38Z', C.vermHi, { opacity: 0.55 }),
    P('M36 21 31 9 44 17ZM64 21 69 9 56 17Z', C.stoneHi, 2),
    P('M22 42C20 25 34 15 50 15S80 25 78 42C80 58 68 66 50 66S20 58 22 42Z', C.stone, 3), F('M62 18C76 25 78 34 77 44 78 56 70 63 58 65 72 52 72 32 62 18Z', C.stoneDk, { opacity: 0.6 }), F('M28 32C31 24 38 20 46 19 40 23 35 27 32 34Z', C.stoneHi),
    E(37, 39, 7, 6, C.goldHi, 1.8), E(63, 39, 7, 6, C.goldHi, 1.8), O(39, 41, 2.3, C.ink, 0), O(61, 41, 2.3, C.ink, 0),
    P('M26 34C34 28 42 31 48 39L46 42C40 36 34 35 28 39ZM74 34C66 28 58 31 52 39L54 42C60 36 66 35 72 39Z', C.stoneDk, 1.8),
    P('M45 46Q50 42 55 46L53 50H47Z', C.stoneDk, 1.8),
    P('M27 56C36 50 64 50 73 56 75 68 64 75 50 75S25 68 27 56Z', C.stoneHi, 2.6), P('M33 56 37 45 41 55ZM59 55 63 45 67 56Z', C.white, 1.8), L('M40 66Q50 70 60 66', 1.5),
    F('M70 60c4-5 9-1 8 3 4 2 0 7-4 5Z', C.moss), F('M24 74c-5 0-5 5-2 6s7-1 6-4Z', C.moss), L('M66 72l6 8M70 70l5 7M74 84l3-3', 1.2)),
  window: () => { const cols = [C.verm, C.ultra, C.gold, C.moss]; return G(null,
    P(box(20, 86, 60, 9, 5, 0.8), C.stoneDk), O(50, 48, 44, C.stone, 3), h('path', { d: 'M81 17A44 44 0 0 1 50 92A62 62 0 0 0 81 17Z', fill: C.stoneDk, opacity: 0.75, 'fill-rule': 'evenodd' }), L('M12 40A39 39 0 0 1 36 12', 3.5, C.stoneHi),
    Array.from({ length: 12 }, (_, i) => turn(i * 30 + 15, 50, 48, L('M50 4.5V10', 1.6))),
    O(50, 48, 37, C.ink, 2),
    Array.from({ length: 8 }, (_, i) => turn(i * 45, 50, 48, P('M50 38C42 31 40 22 43 17A8.5 8.5 0 0 1 57 17C60 22 58 31 50 38Z', cols[i % 4], 1.8), F('M46 29C43 24 43 20 45 18 47 17 48 17 49 17Z', light(cols[i % 4], 0.55)), i % 2 === 0 && L('M50 14V34', 1.1), turn(22.5, 50, 48, O(50, 15.5, 3, cols[(i + 2) % 4], 1.2)))),
    O(50, 48, 10.5, C.goldHi, 2.2), O(46.4, 46, 1.1, C.ink, 0), O(53.6, 46, 1.1, C.ink, 0), L('M46 51.5Q50 54 54 51.5', 1.5)); },
  saint: () => G(null,
    P(box(28, 86, 44, 9, 7, 0.8), C.stoneDk), O(50, 25, 23, C.gold, 2.6), O(50, 25, 18.5, 'none', 1.3), Array.from({ length: 12 }, (_, i) => turn(i * 30, 50, 25, L('M50 3.8V6', 1.4))), L('M31 20A20 20 0 0 1 44 6', 2.6, C.goldHi),
    P('M35 87C32 70 33 54 39 43H61C67 54 68 70 65 87Z', C.white, 2.6), L('M46 56C45 68 45 78 44 86M52 60C52 70 53 78 53 86', 1.4),
    P('M39 43C28 52 27 72 29 87H40C38 72 40 58 47 45ZM61 43C72 52 73 72 71 87H60C62 72 60 58 53 45Z', C.ultra, 2.4), F('M64 48C71 56 72 72 70 85H65C67 72 66 58 64 48Z', dark(C.ultra, 0.4)), L('M36 52C32 62 32 74 33 83', 2.2, C.ultraHi),
    P('M58 66C62 60 61 52 57 47L52 49C54 54 52 60 48 63Z', C.ultraHi, 2), P('M52 50C49 46 50 42 53 41 57 41 59 45 57 49Z', C.skin, 1.8),
    P('M31 66C26 66 21 63 18 60L21 56C25 60 29 60 33 59Z', C.ultraHi, 2), P('M19 60C14 60 11 57 9 53 14 54 15 53 16 51 20 53 22 55 22 57Z', C.skin, 1.8),
    P('M37 24C36 12 43 8 50 8S64 12 63 24C64 36 58 43 50 43S36 36 37 24Z', C.skin, 2.4), F('M58 11C64 17 63 32 55 41 62 37 64 28 62 20Z', '#C48F6B', { opacity: 0.7 }),
    P('M36 22C36 10 43 6 50 6S64 10 64 22C60 18 56 15 50 15S40 18 36 22Z', C.woodDk, 2),
    E(44, 25, 3.6, 2.8, C.white, 1.3), E(56, 25, 3.6, 2.8, C.white, 1.3), O(45.8, 25.4, 1.5, C.ink, 0), O(57.8, 25.4, 1.5, C.ink, 0), L('M40 21.5L47 21M52 17Q56 14.5 60 18', 2), L('M50 26L48.5 32 51 32.5', 1.4), L('M45 37.5Q47.5 35.5 50 37.5T56 36.5', 1.9)),
  organ: () => { const tops = [30, 17, 25, 5, 20, 11, 34]; return G(null,
    P('M12 62V26L18 20 24 26V62ZM76 62V30L82 24 88 30V62Z', C.plum, 2.4), O(18, 17, 3.6, C.gold, 1.8), O(82, 21, 3.6, C.gold, 1.8),
    tops.map((t, i) => { const x = 18.5 + i * 9.2; return G(null, P(`M${x} 64V${t + 3}Q${x + 4} ${t - 2} ${x + 8} ${t + 3}V64Z`, '#D3D2C6', 2), F(`M${x + 5.4} ${t + 3}h1.8V63h-1.8Z`, '#8C8C84'), L(`M${x + 2.2} ${t + 6}V46`, 1.6, C.white), P(`M${x + 1.4} 57Q${x + 4} 52 ${x + 6.6} 57Z`, C.ink, 1), L(`M${x} ${t + 7}h8`, 1)); }),
    L('M55 11C54 5 58 3 57-3', 1.8, C.moss), F('M57 2c5-3 7 0 7 1-3 2-6 1-7-1Z', C.moss), O(57, -4, 3.4, C.white, 1.1), O(57, -4, 1.3, C.gold, 0),
    P(box(9, 62, 82, 13, 3, 0.8), C.plumHi, 2.6), P(box(17, 66, 66, 7, 6, 0.5), C.white, 1.8), L('M23 66v7M29 66v7M35 66v7M41 66v7M47 66v7M53 66v7M59 66v7M65 66v7M71 66v7M77 66v7', 1.1), L('M26 66v4M32 66v4M44 66v4M50 66v4M56 66v4M68 66v4M74 66v4', 2.6),
    P(box(15, 75, 70, 19, 9, 0.8), C.plum, 2.6), F('M66 76H84V93H60Z', dark(C.plum, 0.45), { opacity: 0.7 }), P('M42 94V84Q50 76 58 84V94Z', C.ink, 1.8), P(star(29, 85, 4, 6, 2.4), C.gold, 1.4), P(star(71, 85, 4, 6, 2.4), C.gold, 1.4)); },
  goat: (o = {}) => G(null,
    P('M60 64 61 92H69L71 64ZM42 64 43 92H50L52 66Z', '#CFC6B2', 2.4), P('M61 87h8.5v5.500h-9zM43 87h7.500v5.500h-8zM70 62 73 93H81L83 60ZM32 60 32 93H40L43 64Z', C.white, 2.4), P('M72 87.500h9.500v5.500h-9zM32 87.500h8v5.500h-8.500zM43 87h7v5h-7zM61 87h8v5h-8z', C.ink, 1.6),
    P('M80 46C87 43 93 37 93 29 86 30 80 35 76 43Z', C.white, 2.4), P('M30 46C40 38 66 40 80 43 90 47 90 62 82 69 68 76 46 76 34 70 27 64 25 54 30 46Z', C.white, 3),
    F('M36 69C50 75 68 74 81 67 86 62 87 56 86 52 78 63 58 66 36 63Z', '#CFC6B2'), L('M46 73l5-6M53 74l5-7M60 74l6-8M67 72l6-8M74 70l6-9', 1.2), L('M56 47q4 3 1 6M64 50q4 3 1 6M48 52q4 3 1 6', 1.4),
    G({ class: 'csn-goathead' }, P('M33 20C32 8 42 0 55 5 47 7 42 13 41 22Z', C.stoneDk, 2.4), L('M37 10l4 4M42 6l3 4M34.500 15l5 3', 1.4), P('M26 19C26 8 33 2 41 2 36 6 33 12 33 20Z', C.stone, 2.4),
      P('M12 34C11 27 18 23 25 19 34 15 42 21 43 31L49 55C46 65 34 66 29 58 27 53 27 49 25 45 19 48 11 46 9 41 9 37 10 35 12 34Z', C.white, 3), F('M43 31L49 55C46 62 40 64 35 62 40 52 40 42 38 34Z', '#CFC6B2'),
      P('M39 24C48 19 57 23 60 29 52 34 44 33 39 30Z', C.white, 2.3), F('M43 26C49 24 53 26 56 29 51 30 47 30 43 28Z', C.vermHi, { opacity: 0.6 }),
      P('M18 46C19 54 16 60 11 64 20 64 28 57 28 48Z', C.white, 2.2), L('M20 51q0 6-4 10', 1.2),
      E(27, 29, 5, 4.400, C.goldHi, 1.8), F(o.down ? 'M24 31h6.500v2h-6.500z' : 'M23.500 28.500h7v2.200h-7z', C.ink), P('M21.500 28.500Q27 22 32.500 28.500Z', '#E6DECB', 1.6), L('M12 36l2.500 1', 1.8), L('M10 41.500Q16 44 22 39', 1.8),
      L('M12 42C7 42 4 38 3 31', 2, C.moss), O(3, 28, 4.200, C.white, 1.3), O(3, 28, 1.600, C.gold, 0), P('M29 57C35 61 43 60 48 55L49 60C43 66 34 66 30 62Z', C.verm, 1.8), O(38, 66, 4, C.gold, 1.6))),
};
// The green plus coin and red minus coin of a player's own patron
export const mark = (kind, o = {}) => make('mark', 40, 40, o, o.plain ? null : O(20, 21.5, 17, C.ink, 0), O(20, 19.500, 17, kind === 'love' ? C.green : C.red, 2.4), O(20, 19.500, 13.500, 'none', 1, { stroke: C.parchHi, 'stroke-dasharray': '2 2.500' }), h('path', { d: kind === 'love' ? 'M20 11V28M11.500 19.500H28.500' : 'M11.500 19.500H28.500', stroke: C.white, 'stroke-width': 5.500, 'stroke-linecap': 'round' }));
export const burst = (o = {}) => make('burst', 100, 100, o, F(star(50, 50, 18, 62, 40), C.gold), F(star(50, 50, 18, 54, 34, -80), C.goldHi));
export function ornament(kind, o = {}) {
  const s = o.state;
  return make('orn', 100, 100, { ...o, cls: `csn-orn-${kind}${o.cls ? ' ' + o.cls : ''}` }, s === 'glow' && G({ class: 'csn-glow' }, F(star(50, 50, 18, 66, 42), C.gold), F(star(50, 50, 18, 57, 36, -80), C.goldHi)),
    G({ opacity: s === 'ghost' ? 0.28 : null }, ORN[kind]({ down: s === 'worried' })), s === 'worried' && L('M2 52l-7-3M4 44l-6-6M98 52l7-3M96 44l6-6', 2.4),
    o.mark && mark(o.mark, { x: 66, y: 62, size: 40 }));
}

// ---------------------------------------------------------------- the cathedral
export const STOREY_H = 72;
export const WALLS = ['brick', 'arcade', 'buttress', 'timber'];
const WALL_COL = { brick: '#D29A79', arcade: '#D9CBAA', buttress: '#AFB3A6', timber: '#EADBB4' };
export const storeyWidth = (i) => LAYOUT.tower.width - i * LAYOUT.tower.step;
export const lean = (cracks) => r1(cracks * 0.9);

function bird(x, y, s = 1) { return at(x, y, s, L('M9 15v5M13 15v5', 1.6, C.verm), P('M1 8C0 2 6-1 10 2 13 5 14 7 20 7L25 5 22 12C18 17 8 17 5 13 3 11 1 10 1 8Z', '#8D93A8', 1.8), P('M10 8C14 7 18 8 20 11 16 14 11 13 10 8Z', '#6D7390', 1.3), P('M1 7L-5 9 1 10Z', C.gold, 1.3), O(5, 5.500, 1.300, C.ink, 0)); }
const MID = [
  (w) => G(null, P(arch(-19, -56, 38, 56), C.stoneHi, 2.4), P(arch(-14, -48, 28, 48), C.woodDk, 2), L('M0-47V0M-8-36V0M8-36V0', 1.2), L('M-14-20h9M5-20h9M-14-7h9M5-7h9', 2.600), O(3.500, -20, 2, C.gold, 1), P(box(-24, -5, 48, 5, 3, 0.5), C.stoneDk, 1.8)),
  () => G(null, P(arch(-18, -56, 16, 44), C.night, 2.2), P(arch(2, -56, 16, 44), C.night, 2.2), F('M-15-14V-38Q-10-50-5-38V-14Z', C.goldHi), F('M5-14V-38Q10-50 15-38V-14Z', C.goldHi), L('M-10-54V-12M10-54V-12M-18-30H-2M2-30H18', 1.2), P('M5-13C5-22 8-26 10-26 13-26 15-22 15-13Z', C.ink, 1)),
  () => G(null, P(arch(-15, -54, 30, 44), C.ink, 2.4), P('M-15-10V-38L-28-33V-5Z', C.wood, 2), P('M-7-10C-8-22-5-28 0-28S9-22 8-10Z', C.woodDk, 1.8), O(1, -33, 7, C.skin, 1.8), P('M-6-35C-6-42 7-42 8-35 4-38-2-38-6-35Z', C.woodDk, 1.3), O(-1, -33, 1.2, C.ink, 0), O(4, -33, 1.2, C.ink, 0), O(1.500, -29, 1.800, C.ink, 0)),
  () => G(null, P(arch(-14, -56, 28, 32), C.ink, 2.2), F('M-10-26V-42Q0-54 10-42V-26Z', C.goldHi), L('M0-55V-24', 1.2), L('M-23-19Q0-11 23-19', 1.6), P('M-18-17l3 13h7l1-11Z', C.verm, 1.6), P('M-2-15l0 11h4v-7h3v7h4V-15Z', C.white, 1.6), P('M14-16l1 9h5l1-10Z', C.ultraHi, 1.6)),
  () => G(null, O(0, -34, 18, C.goldHi, 2.6), O(0, -34, 14, C.white, 1.4), Array.from({ length: 12 }, (_, i) => turn(i * 30, 0, -34, L('M0-46V-43.500', 1.600))), L('M0-34L-8-40M0-34L3-45', 2.4), O(0, -34, 2, C.ink, 0), L('M-13-10Q0-4 13-10', 1.4), F('M-16-10h7v4h-7zM9-10h7v4H9z', C.goldDk)),
  () => G(null, P(arch(-17, -56, 34, 48), C.night, 2.4), P('M-13-8V-15h7v-7h7v-7h7v-7H13V-8Z', C.stoneHi, 1.8), L('M-13-15v7M-6-22v14M1-29v21M8-36v28', 0.9), O(-8, -42, 3.500, C.goldHi, 1)),
  () => G(null, [0, 1, 2].map((r) => [0, 1, 2].map((c) => P(arch(-20 + c * 14, -57 + r * 17, 12, 14), C.ink, 1.6))), at(-17, -49, 0.42, bird(0, 0)), at(12, -32, 0.42, bird(0, 0))),
  () => G(null, P(arch(-16, -56, 32, 46), C.ink, 2.2), P(box(-22, -40, 44, 7, 2), C.woodHi, 1.8), P(box(-22, -26, 44, 7, 4), C.wood, 1.8), turn(-9, 0, -32, P(box(-13, -37, 26, 13, 6, 0.6), C.white, 1.6), T(0, -27.500, 'Later', 9.500, { font: DISPLAY, weight: 400 }))),
];
function wall(kind, w, seed) {
  const x = -w / 2, H = STOREY_H, r = rng(seed + 11), out = [], col = WALL_COL[kind];
  out.push(F(box(x, -H, w, H, seed, 1), col));
  if (kind === 'brick') { let d = ''; for (let j = 0; j < 7; j++) { const y = -H + 14 + j * 9; d += `M${x + 2} ${y}H${x + w - 2}`; for (let i = 0; i < w / 21; i++) if (r() < 0.72) d += `M${r1(x + 6 + i * 21 + (j % 2) * 10)} ${y}v9`; } out.push(L(d, 1, C.ink, { opacity: 0.42 })); for (let i = 0; i < 12; i++) out.push(F(`M${r1(x + 6 + Math.floor(r() * (w / 21 - 1)) * 21)} ${-H + 14 + Math.floor(r() * 6) * 9}h20v8.500h-20z`, r() < 0.5 ? '#B8775A' : '#E6B996', { opacity: 0.8 })); }
  if (kind === 'arcade') { let d = ''; const n = Math.round(w / 17); for (let i = 0; i < n; i++) d += arch(x + 3 + (i * (w - 6)) / n, -H + 11, (w - 6) / n - 3, 17); out.push(P(d, '#B7A67F', 1.2)); out.push(L(`M${x} ${-H + 31}H${x + w}M${x} ${-H + 35}H${x + w}`, 1.2)); let e = ''; for (let j = 0; j < 3; j++) for (let i = 0; i < w / 30; i++) if (r() < 0.6) e += `M${r1(x + 8 + i * 30 + (j % 2) * 14)} ${-26 + j * 9}h11`; out.push(L(e, 1, C.ink, { opacity: 0.4 })); }
  if (kind === 'buttress') { let e = ''; for (let j = 0; j < 5; j++) for (let i = 0; i < w / 34; i++) if (r() < 0.6) e += `M${r1(x + 6 + i * 34 + (j % 2) * 16)} ${-H + 18 + j * 11}h13v7`; out.push(L(e, 1, C.ink, { opacity: 0.42 })); for (const s of [-1, 1]) for (const [q, bw] of [[w / 2 - 5, 17], [32, 11]]) out.push(P(`M${s * q - bw / 2} 0V${-H + 26}L${s * q} ${-H + 13} ${s * q + bw / 2} ${-H + 26}V0Z`, '#C9CCBE', 1.8), F(`M${s * q + bw / 2 - 4} 0V${-H + 24}L${s * q} ${-H + 15}V${-H + 19}L${s * q} 0Z`, '#8D9186', { opacity: 0.75 })); }
  if (kind === 'timber') { const b = (pts, s) => P(wob(pts, s, 0.7), C.wood, 1.6); out.push(b([[x, -H + 10], [x + w, -H + 10], [x + w, -H + 17], [x, -H + 17]], seed), b([[x, -9], [x + w, -9], [x + w, -2], [x, -2]], seed + 1)); for (const s of [-1, 1]) out.push(b([[s * 30 - 3, -H + 17], [s * 30 + 3, -H + 17], [s * 30 + 3, -9], [s * 30 - 3, -9]], seed + 3), b([[s * (w / 2 - 5) - 4, -H + 17], [s * (w / 2 - 5) + 4, -H + 17], [s * (w / 2 - 5) + 4, -9], [s * (w / 2 - 5) - 4, -9]], seed + 4)); out.push(turn(-13, x + 48, -30, P(box(x + 22, -36, 54, 9, seed + 7), C.woodHi, 1.8), O(x + 27, -31, 1.200, C.ink, 0), O(x + 71, -32, 1.200, C.ink, 0)), turn(8, x + w - 45, -22, P(box(x + w - 72, -24, 50, 8, seed + 8), C.woodHi, 1.8), O(x + w - 67, -20, 1.200, C.ink, 0), O(x + w - 27, -20, 1.200, C.ink, 0))); }
  out.push(F(`M${x + w - 15} ${-H + 8}H${x + w}V0H${x + w - 19}Z`, C.ink, { opacity: 0.17 }), hatch(x + w - 15, -H + 10, 13, H - 14, 7, seed, 1, 0.45), F(`M${x + 1.500} ${-H + 10}h5V-3h-4Z`, '#FFF6DC', { opacity: 0.5 }));
  out.push(P(box(x, -H, w, H, seed, 1), 'none', 2.8));
  return out;
}
function crackPath(x, y, len, seed) { const r = rng(seed); let d = `M${r1(x)} ${r1(y)}`, cx = x, cy = y, b = ''; const n = 5; for (let i = 0; i < n; i++) { cx += (r() - 0.5) * 19 + (i % 2 ? 5 : -5); cy += len / n; d += `L${r1(cx)} ${r1(cy)}`; if (i === 1 || i === 3) b += `M${r1(cx)} ${r1(cy)}l${r1((r() < 0.5 ? -1 : 1) * (7 + r() * 8))} ${r1(5 + r() * 7)}`; } return [d, b]; }
const RAGGED = 'M-27-6L-31-20-26-31-30-43-20-51-13-61-3-57 8-63 15-52 26-49 24-36 31-25 25-15 28-5 12-2 2-6-12-1Z';
// Turns the storeys of a table view (see VIEWS.md) into what storeyG and cathedralG want
export const fromView = (list) => (list || []).map((s) => ({ a: s.ornaments[0].kind, b: s.ornaments[1].kind, lost: (s.ornaments[0].standing ? '' : 'a') + (s.ornaments[1].standing ? '' : 'b'), sand: s.sand, name: s.name, wall: s.wall, mid: s.round - 1 }));
// One storey, origin at the middle of its foot. {index, a, b, lost:'a'|'b'|null, sand, name, cracks, wall, glow:[kinds], worried, label}
export function storeyG(o = {}) {
  const i = o.index || 0, w = o.width || storeyWidth(i), H = STOREY_H, kind = WALLS[o.wall] || o.wall || WALLS[i % 4], bx = r1(w * 0.325), x = -w / 2, cr = o.cracks || 0, r = rng(i * 7 + 3);
  const bay = (side, orn) => {
    const cx = side * bx, lost = (o.lost || '').includes(side < 0 ? 'a' : 'b') || !orn, glow = !lost && o.glow && o.glow.includes(orn);
    return G({ class: `csn-bay csn-bay-${side < 0 ? 'a' : 'b'}` }, lost ? at(cx, 0, 1, P(RAGGED, C.ink, 2), L('M-24-22l-9-4M22-44l10-6M26-12l9 3M-14-56l-5-8', 1.6), F('M-20-5l5-8 6 3 5-5 7 6 8-3 5 7Z', C.stoneDk), at(-9, -30, 0.95, bird(0, 0)))
      : G(null, P(arch(cx - 34, -H + 3, 68, H - 6), C.stoneHi, 2), P(arch(cx - 28, -H + 9, 56, H - 14), glow ? C.goldHi : '#4A3A44', 1.8), !glow && F(`M${cx - 26} -6V-34C${cx - 26}-46 ${cx - 16}-56 ${cx - 6}-59 ${cx - 20}-46 ${cx - 20}-26 ${cx - 18}-6Z`, C.ink, { opacity: 0.45 }), P(box(cx - 36, -8, 72, 7, i + 3, 0.6), C.stoneHi, 1.8), ornament(orn, { x: cx - 32, y: -69, size: 64, state: glow ? 'glow' : o.worried ? 'worried' : null, cls: 'csn-built' })));
  };
  const cracks = []; for (let k = 1; k <= Math.min(8, cr); k++) for (let q = 0; q < 2; q++) if ((k + i + q * 3) % 3 === 0 || r() < 0.18 || (cr > 5 && r() < 0.3)) { const px = [-w * 0.46, -w * 0.145, w * 0.145, w * 0.45, -w * 0.2, w * 0.2][(k * 5 + i * 2 + q) % 6]; const [d, b] = crackPath(px, -H + 4 + (k % 3) * 9, 30 + (k % 4) * 9, k * 31 + i * 7 + q); cracks.push(G({ class: 'csn-crack', 'data-k': k }, L(d, 5, '#FFF3D4', { opacity: 0.6, transform: 'translate(1.500 1)' }), L(d, 2.8), L(b, 1.6))); }
  const full = o.name ? `${o.name}` : '';
  return G({ class: 'csn-storey', 'data-i': i }, wall(kind, w, i * 5 + 2), MID[(o.mid ?? i) % MID.length](w),
    P(box(x - 6, -H - 1, w + 12, 9, i + 9, 0.8), C.stoneHi, 2.4), F(`M${x + w * 0.55} ${-H + 3.500}H${x + w + 5}V${-H + 7}H${x + w * 0.55}Z`, C.stoneDk, { opacity: 0.6 }),
    G({ class: 'csn-cracks' }, cracks), bay(-1, o.a), bay(1, o.b),
    o.sand != null && at(-w / 2 - 13, -H + 25, 1, sandTag(o.sand)), full && o.label && ribbon({ text: full, w: o.label === true ? w + 40 : o.label, x: -(o.label === true ? w + 40 : o.label) / 2, y: -20 }));
}
const sandTag = (n) => G({ class: 'csn-sandtag' }, L('M12-9L8 0', 1.6), P('M-13 2L-7-4H15V26H-13Z', n ? C.sand : C.parchHi, 2), O(-6, 3, 1.800, C.ink, 0), T(2, 21, String(n), 23, { font: DISPLAY, weight: 400 }));
export const storey = (o = {}) => { const w = storeyWidth(o.index || 0) + 40; return make('storey-art', w, 92, o, at(w / 2, 86, 1, storeyG({ ...o, x: 0, y: 0 }))); };
// Roof with a golden weather-goat, for the finished building
export function spireG(w = 230) {
  let s = ''; for (let j = 1; j < 6; j++) { const y = -j * 13, hw = (w / 2 - 4) * (1 - j / 6.600); s += `M${r1(-hw)} ${y}`; for (let q = 0; q < 9; q++) s += `q${r1(hw / 9)} 6 ${r1((hw * 2) / 9)} 0`; }
  return G({ class: 'csn-spire' }, [-1, 1].map((m) => G(null, P(`M${m * (w / 2 - 10) - 10} 0V-30L${m * (w / 2 - 10)}-62 ${m * (w / 2 - 10) + 10}-30V0Z`, C.stoneHi, 2.2), P(`M${m * (w / 2 - 10) - 11}-30L${m * (w / 2 - 10)}-64 ${m * (w / 2 - 10) + 11}-30Z`, C.verm, 2.2), O(m * (w / 2 - 10), -66, 3.500, C.gold, 1.6))),
    P(`M${-w / 2 + 6} 0L0-86 ${w / 2 - 6} 0Z`, C.ultra, 2.8), F(`M4-80L${w / 2 - 10}-2H${w * 0.12}Z`, dark(C.ultra, 0.35)), L(s, 1.2, C.ultraHi), P('M-15 0V-22Q0-42 15-22V0Z', C.goldHi, 2), L('M0-31V0M-15-14H15', 1.2),
    L('M0-86V-118', 3), O(0, -89, 4.500, C.gold, 1.8), G({ class: 'csn-vane' }, L('M-15-100H15M11-104l5 4-5 4', 1.8), at(-17, -132, 0.34, ORN.goat())));
}
// Poles, planks, a ladder and one builder who is on his break
function scaffoldG(n, w0) {
  const top = -(n + 1) * STOREY_H + 26, out = [], xs = [-w0 / 2 - 16, w0 / 2 + 16];
  for (const x of xs) out.push(P(wob([[x - 3, 8], [x + 3, 8], [x + 3 - Math.sign(x) * n * 3, top], [x - 3 - Math.sign(x) * n * 3, top]], 5, 1), C.woodHi, 1.8));
  for (let j = 0; j <= n; j++) { const y = -(j + 1) * STOREY_H + 44, a = w0 / 2 + 24 - j * 3; out.push(P(box(-a, y, a * 2, 7, j + 2, 1), j % 2 ? C.wood : C.woodHi, 1.8)); for (const s of [-1, 1]) out.push(L(`M${s * (a - 14)} ${y + 1}l${s * 11} 9M${s * (a - 14)} ${y + 9}l${s * 11}-9`, 1.8, C.parchHi), L(`M${s * (a - 13)} ${y}l${s * 10} 9`, 1)); }
  return G({ class: 'csn-scaffold' }, out);
}
function builderG(x, y, s = 1) { return at(x, y, s, P('M2 0L4-16H20L23 0H15L13-8 10 0Z', C.ultra, 1.8), P('M1-14C0-30 6-34 12-34S24-30 23-14Z', C.verm, 2), O(12, -42, 9, C.skin, 2), P('M2-43C1-54 8-56 13-55 20-55 23-49 22-43 16-47 8-47 2-43Z', C.gold, 1.8), L('M8-41q2 1.500 3.500 0M14-41q2 1.500 3.500 0', 1.4), O(12.500, -36.500, 1.800, C.ink, 0), P('M22-28L31-22 29-18 20-21Z', C.verm, 1.7), P('M27-29h9v9h-9z', C.stoneHi, 1.6), L('M36-27q4 3 0 5M29-32q-2-3 0-6M33-32q-2-3 0-6', 1.3)); }
// The whole tower, origin at the middle of its foot; nest inside a scene with cathedralG or use cathedral() alone.
// {storeys:[{a,b,lost,sand,name}] bottom first, cracks, dir:1|-1, spire, scaffold, glow:[kinds], tags, dropping:index}
export function cathedralG(o = {}) {
  const st = o.storeys || [], cr = o.cracks || 0, dir = o.dir || 1, n = st.length, r = rng(5), off = st.map(() => r1(r() * 12 - 6)), w0 = storeyWidth(0);
  return G({ class: 'csn-cathedral' },
    P(`M${-w0 / 2 - 20} 6C${-w0 / 2 - 18}-6 ${w0 / 2 + 18}-6 ${w0 / 2 + 20} 6L${w0 / 2 + 30} 16H${-w0 / 2 - 30}Z`, C.stone, 2.6), hatch(20, -2, w0 / 2, 14, 7, 4), L(`M${-w0 / 2 - 8} 7H${-w0 / 2 + 40}M-40 9h30M60 7h44`, 1.3),
    G({ class: 'csn-lean', style: { transform: `rotate(${dir * lean(cr)}deg)`, transformOrigin: '0 0' } },
      o.scaffold !== false && scaffoldG(n, w0),
      st.map((s, i) => G({ class: 'csn-shift', 'data-i': i, style: { transform: `translate(${r1((off[i] * cr) / 8 * dir)}px, ${-i * STOREY_H}px)` } }, storeyG({ ...s, index: i, cracks: cr, glow: o.glow, sand: o.tags === false ? null : s.sand, worried: o.worried && i === n - 1 }))),
      n > 0 && o.spire && at(0, -n * STOREY_H, 1, spireG(storeyWidth(n) + 8)),
      !o.spire && at(0, -n * STOREY_H, 1, G({ class: 'csn-top' }, n > 0 && P(`M${-storeyWidth(n) / 2 + 8} 0v-12h20v-8h22v11h26v9ZM${storeyWidth(n) / 2 - 8} 0v-17h-18v7h-26v10Z`, C.stoneHi, 2), builderG(-10, n ? 0 : 2, 0.86)))));
}
export const cathedral = (o = {}) => { const n = Math.max(1, (o.storeys || []).length), H = n * STOREY_H + 170; return make('cathedral-art', 420, H, o, G(o.engraved ? { style: { filter: 'grayscale(1) sepia(.55) contrast(1.250)' } } : null, at(210, H - 20, 1, cathedralG(o)))); };

// Rope, treadwheel, jib and a monk who has been walking since Tuesday
export function crane(o = {}) {
  const hooks = o.hooks || LAYOUT.signs.slice(0, 2).map((s) => s.x + 95 - 662);
  return make('crane', 460, 690, o,
    P('M8 690L16 640H28L22 690ZM52 690L44 640H32L38 690Z', C.wood, 2.2), P(wob([[22, 34], [36, 34], [38, 684], [20, 684]], 4, 1.5), C.wood, 2.6), F('M31 40h5l1 640h-6Z', C.woodDk, { opacity: 0.6 }), L('M26 90v60M27 210v90M26 380v70M27 500v50', 1),
    P(wob([[-86, 14], [456, 4], [456, 20], [-86, 32]], 6, 1.4), C.woodHi, 2.8), F('M-84 26L456 14V20L-84 32Z', C.woodDk, { opacity: 0.55 }), P('M34 128L148 22 158 26 38 142ZM22 104L-46 30-38 28 24 90Z', C.wood, 2.2),
    P('M452 0h12v24h-12z', C.goldDk, 1.8), P('M20 30L29-6 38 30Z', C.gold, 2.4), O(29, -10, 5, C.goldHi, 1.8),
    [[50, 24], [100, 22], [230, 19], [330, 17], [400, 14]].map(([x, y]) => L(`M${x} ${y}h22`, 1)), hooks.map((x) => G(null, O(x, 24, 8, C.stoneDk, 2.2), O(x, 24, 2.500, C.ink, 0))),
    L('M29 60C70 200 62 420 48 610', 2),
    G({ class: 'csn-wheel', style: { transformBox: 'fill-box', transformOrigin: 'center' } }, O(29, 632, 43, C.woodHi, 3), O(29, 632, 35, '#EFDDB2', 2), Array.from({ length: 8 }, (_, i) => turn(i * 45, 29, 632, L('M29 597V667', 2.4, C.wood))), Array.from({ length: 16 }, (_, i) => turn(i * 22.500, 29, 632, L('M29 589V597', 2)))),
    at(17, 662, 0.92, G({ class: 'csn-monk' }, L('M7 0l-5-10M16 0l3-10', 2.600), P('M-2-6C-3-26 2-34 10-34S24-26 23-6Z', '#7D5A3A', 2), L('M0-16q11 4 23 0', 2, C.goldHi), P('M20-26l11 3-1 5-11-2Z', '#7D5A3A', 1.8), O(12, -42, 9, C.skin, 2), P('M3-42C2-50 6-52 12-48 18-52 22-50 21-42 17-46 8-46 3-42Z', C.woodDk, 1.6), L('M9-41h3M15-41h3M11-36.500q3-2 5 0', 1.5))));
}
// Hanging offer board. {kind, chosen, dim, chain, mark}
export function offerSign(kind, o = {}) {
  const name = kind[0].toUpperCase() + kind.slice(1), ch = o.chain ?? 18;
  return make('sign', 190, 142, { ...o, cls: 'csn-sign' + (o.chosen ? ' is-chosen' : '') + (o.dim ? ' is-dim' : '') },
    L(`M40 6V${-ch}M150 6V${-ch}`, 2.6), L(`M40 6V${-ch}M150 6V${-ch}`, 1, C.goldHi, { 'stroke-dasharray': '3 4' }), G({ opacity: o.dim ? 0.55 : null },
      F('M8 12H192V148H12Z', C.ink, { opacity: 0.28 }), P(box(3, 5, 184, 134, 8, 1.6), o.chosen ? C.gold : C.wood, 3), F('M6 128H184V136H6ZM178 8h7V136h-7Z', C.woodDk, { opacity: 0.5 }), P(box(11, 13, 168, 118, 3, 1.2), o.chosen ? C.goldHi : C.parchHi, 2), F('M12 98H178V130H12Z', o.chosen ? C.gold : C.parchDk), L('M12 98Q90 100 178 98', 1.6),
      [[16, 18], [174, 18], [16, 126], [174, 126]].map(([x, y]) => O(x, y, 2.600, C.goldDk, 1.2)), O(40, 7, 4.500, C.stoneDk, 1.8), O(150, 7, 4.500, C.stoneDk, 1.8),
      [0, 1].map((m) => G(m ? { transform: 'translate(190 0) scale(-1 1)' } : null, L('M21 92C34 80 18 66 28 54 34 46 26 38 22 42', 1.8, C.moss), F('M27 80q9-6 11 2-7 5-11-2ZM24 66q-8-3-5-9 7 1 5 9ZM29 56q8-6 11 0-5 6-11 0Z', C.mossHi), O(23, 42, 3, C.verm, 1.2), O(37, 71, 2.200, C.gold, 1.1))), ornament(kind, { x: 52, y: 11, size: 86, state: o.chosen ? null : o.state }), T(95, 123, name, 27, { font: DISPLAY, weight: 400 })), o.mark && mark(o.mark, { x: 150, y: 84, size: 42 }));
}
// One public bribe under a sign. {player, amount, state:'open'|'sealed'|'paid'|'curled'}
export function bribeScroll(o = {}) {
  const p = o.player || { name: '', color: C.stone, shape: 'circle' };
  if (o.state === 'curled') return make('bribe', 190, 42, o, P('M70 12C70 4 82 4 82 12V34C82 40 70 40 70 34ZM82 10H112V34H82Z', C.parchDk, 2.2), P('M112 12C112 4 124 4 124 12V34C124 40 112 40 112 34Z', C.parchHi, 2.2), L('M88 18h18M88 25h14', 1.3));
  const tk = token(p, 26); tk.setAttribute('x', 15); tk.setAttribute('y', 8);
  return make('bribe', 190, 42, { ...o, state: o.state || 'open' }, F('M10 10H184V42H10Z', C.ink, { opacity: 0.2 }), P(box(10, 4, 170, 34, 12, 1.4), o.state === 'paid' ? C.goldHi : C.parchHi, 2.2), P('M10 3C3 3 3 39 10 39 15 39 15 3 10 3ZM180 3C187 3 187 39 180 39 175 39 175 3 180 3Z', C.parchDk, 2), tk,
    T(47, 28, p.name, fit(p.name, 90, 21, 0.6), { anchor: 'start' }), o.amount != null && coin({ x: 140, y: 3, size: 34, value: o.amount }), o.state === 'sealed' && waxSeal({ x: 158, y: 16, size: 27, color: p.color }));
}

// ---------------------------------------------------------------- small pieces
export function coin(o = {}) {
  const v = o.value; return make('coin', 40, 40, o, E(20, 24, 17, 15, C.goldDk, 2.2), E(20, 19, 17, 16, o.sign === '-' ? '#C9B48A' : C.gold, 2.4), E(20, 19, 13, 12, 'none', 1.2, { stroke: C.goldDk }), L('M8 14A14 13 0 0 1 17 6', 2.6, C.goldHi),
    v == null ? P(star(20, 19, 5, 8, 3.500), C.goldHi, 1.2) : T(20, 27, String(v), String(v).length > 1 ? 18 : 24, { font: BODY, weight: 900 }));
}
export function coinStack(n = 3, o = {}) { const k = Math.min(10, Math.max(1, n)); return make('stack', 46, 26 + k * 7, o, Array.from({ length: k }, (_, i) => { const y = 14 + (k - 1 - i) * 7, dx = [0, 2, -1, 1, -2][i % 5]; return at(3 + dx, y, 1, P('M0 0V7C0 15 40 15 40 7V0Z', C.goldDk, 1.8), E(20, 0, 20, 8, C.gold, 1.8), i === k - 1 && L('M6-1Q12-5 20-5', 2.2, C.goldHi)); })); }
export function waxSeal(o = {}) { const c = pigment(o.color || C.verm), k = o.emblem; return make('seal', 40, 40, o, P('M20 2C26 2 27 6 32 8 38 11 35 16 37 21 39 27 33 30 30 34 26 39 21 36 16 37 10 38 9 32 5 29 1 25 5 21 3 15 3 9 9 9 13 5 15 3 17 2 20 2Z', c, 2.2), O(20, 20, 11.500, dark(c, 0.18), 1.4), L('M8 14Q11 8 17 6', 2.6, light(c, 0.5)), k != null ? emblem(k, { x: 11, y: 11, size: 18, color: light(c, 0.7) }) : L('M15 25L25 15M15 15L25 25', 2.6, light(c, 0.55))); }
export function emblem(seat, o = {}) {
  const c = o.color || C.goldHi;
  return make('emblem', 40, 40, o, [
    () => G(null, P('M20 4A8 8 0 1 0 20.100 4ZM20 8.500A3.600 3.600 0 1 1 19.900 8.500Z', c, 1.8, { 'fill-rule': 'evenodd' }), P('M18 20H22V37H18ZM22 27h7v4h-7zM22 33h9v4h-9z', c, 1.8)),
    () => G(null, Array.from({ length: 5 }, (_, i) => turn(i * 72, 20, 20, P('M20 18C12 14 12 4 20 4S28 14 20 18Z', c, 1.8))), O(20, 20, 5, C.gold, 1.8)),
    () => G(null, P('M4 20C10 9 24 9 30 19L38 11C36 17 36 23 38 29L30 21C24 31 10 31 4 20Z', c, 1.8), O(11, 18.500, 1.800, C.ink, 0), L('M17 14q3 6 0 12M22 15q3 5 0 10', 1.3)),
    () => G(null, P('M26 4C12 4 5 14 7 24S20 38 31 33C20 32 14 24 16 16 17 10 21 6 26 4Z', c, 1.8), L('M11 21l4 1', 1.6), P(star(30, 16, 5, 6, 2.500), c, 1.4)),
  ][seat % 4]());
}
const sackBody = 'M30 40C14 52 8 78 14 98 18 110 82 110 87 98 93 78 86 52 70 40Z';
// {state:'sealed'|'mortar'|'sand'|'opening'|'empty', leaking}. Sealed sacks are always identical, on purpose.
export function sack(o = {}) {
  const s = o.state || 'sealed', open = s !== 'sealed';
  const body = G(null, P(sackBody, '#C9AE7C', 3), F('M66 42C82 54 90 80 84 98 80 106 62 107 52 107 74 96 76 64 66 42Z', '#8F7648', { opacity: 0.55 }), L('M30 56C22 68 20 82 23 95', 4, '#E9D6A8'), L('M38 48Q36 58 40 68M58 48Q62 60 58 72M72 74l8 5M70 84l10 5M66 94l10 4', 1.4), o.leaking && G(null, P('M80 88l8-2-2 8Z', C.ink, 1.4), L('M86 91Q96 94 97 108', 4.500, C.sand), P('M82 112Q96 98 112 112Z', C.sand, 2)));
  const top = s === 'sealed' ? G(null, P('M30 40C22 26 28 18 36 22 42 12 56 12 62 21 72 17 78 28 70 40Z', '#D9C294', 2.8), L('M42 24Q44 32 44 38M56 23Q55 32 56 38', 1.4), P('M27 36Q50 44 73 36L72 45Q50 52 28 45Z', C.verm, 2.2), L('M66 45q8 6 5 15M62 46q2 8-3 14', 2.4, C.verm)) : G(null, E(50, 38, 25, 9, C.ink, 2.6));
  const fill = s === 'mortar' ? G(null, P('M27 38C28 24 38 26 42 19 48 10 58 14 60 22 70 22 74 30 73 38 68 45 32 45 27 38Z', '#C9CCC8', 2.4), F('M58 20C68 22 72 30 71 38 66 42 58 42 52 42 62 36 62 28 58 20Z', '#8D938F'), L('M36 31q4-5 8-3', 2.4, C.white), turn(26, 62, 18, P('M58-14h8V6h-8z', C.wood, 2), P('M50 6H74L70 30 62 38 54 30Z', '#DADDD9', 2.2)))
    : s === 'sand' ? G(null, P('M26 38C36 30 42 20 50 10 58 20 64 30 74 38 68 46 32 46 26 38Z', C.sand, 2.4), F('M50 10C58 20 64 30 74 38 70 43 60 44 54 44 60 34 56 20 50 10Z', C.sandDk), F('M36 34h2v2h-2zM44 26h2v2h-2zM48 36h2v2h-2zM42 40h2v2h-2zM56 30h2v2h-2zM60 38h2v2h-2z', C.woodDk), L('M50 10V-10', 1.8), P('M50-10L68-4 50 2Z', C.verm, 1.8), P('M22 60C28 56 30 50 29 43L24 42C22 50 18 56 16 62Z', C.sand, 1.8)) : null;
  return make('sack', 100, 116, o, E(52, 107, 42, 6, C.ink, 0, { opacity: 0.25 }), body, top, fill);
}
// A cart with four places. {sacks:[state|null x4], cloth}
export function cart(o = {}) {
  const s = o.sacks || [null, null, null, null], wheel = (x) => G(null, O(x, 182, 32, C.wood, 3), O(x, 182, 23, '#EFDDB2', 2), Array.from({ length: 8 }, (_, i) => turn(i * 45, x, 182, L(`M${x} 159V205`, 3, C.woodDk))), O(x, 182, 7, C.gold, 2.2));
  return make('cart', 420, 220, o, E(210, 212, 196, 9, C.ink, 0, { opacity: 0.25 }), P('M396 132L440 112 442 120 398 146Z', C.wood, 2.2), P(box(14, 60, 382, 62, 4, 1), '#5B3820', 2.4), P(box(14, 60, 382, 13, 5, 1), C.woodDk, 2.2), L('M20 92Q200 95 392 91', 1.4, '#3E2413'),
    s.map((v, i) => (v ? G({ class: 'csn-carted', 'data-i': i }, sack({ x: 22 + i * 95, y: 16, size: 92, state: v === true ? 'sealed' : v })) : G(null, E(68 + i * 95, 116, 34, 7, C.ink, 0, { opacity: 0.35 }), T(68 + i * 95, 109, '?', 34, { font: DISPLAY, weight: 400, fill: C.parchSh })))),
    P(box(6, 120, 400, 44, 7, 1.6), C.wood, 3), F('M8 148H404V162H8Z', C.woodDk, { opacity: 0.55 }), L('M8 135Q200 140 404 134', 1.5), L('M30 128h40M120 142h50M240 127h44M320 143h50', 1), [0, 1, 2, 3, 4].map((i) => P(box(10 + i * 95, 116, 12, 52, i, 0.6), C.woodHi, 2)), wheel(94), wheel(318),
    o.cloth && G({ class: 'csn-cloth' }, P('M4 130C0 60 40 10 90 14 140-6 180 14 210 8 250-6 300 12 330 10 390 6 416 60 416 130 400 144 392 128 376 134 356 146 344 128 324 136 300 148 288 128 266 136 246 146 230 128 210 136 190 146 176 128 156 136 136 146 122 128 102 136 82 146 68 128 48 136 30 146 16 130 4 130Z', C.plum, 3), L('M90 14Q82 70 100 130M210 8Q214 70 208 130M330 10Q340 70 326 130M150 20q-8 50 4 100M270 14q6 60-4 116', 1.8, dark(C.plum, 0.4)), Array.from({ length: 11 }, (_, i) => P(star(40 + i * 34, i % 2 ? 50 : 90, 5, 8, 3.500), C.gold, 1.2))));
}
// Burning clock. {level: 1 (new) to 0 (gone)}
export function candle(o = {}) {
  const l = Math.max(0, Math.min(1, o.level ?? 1)), top = 176 - l * 116, g = id('fl');
  return make('candle', 90, 220, o, h('defs', null, h('radialGradient', { id: g }, h('stop', { offset: 0, 'stop-color': '#FFE9A0', 'stop-opacity': 0.9 }), h('stop', { offset: 1, 'stop-color': '#FFC24A', 'stop-opacity': 0 }))),
    G({ class: 'csn-wax' }, l > 0 && O(45, top - 22, 58, `url(#${g})`, 0, { class: 'csn-flameglow' }), P(`M27 180V${top + 6}C27 ${top - 2} 63 ${top - 2} 63 ${top + 6}V180Z`, C.white, 2.6), F(`M53 ${top + 1}Q62 ${top + 2} 62 ${top + 6}V179H50Z`, C.parchDk), P(`M27 ${top + 7}C24 ${top + 14} 22 ${top + 28} 25 ${top + 32} 30 ${top + 34} 31 ${top + 22} 34 ${top + 14}Z`, C.white, 1.8), L(`M45 ${top}V${top - 8}`, 2.6), l > 0 ? G({ class: 'csn-flame' }, P(`M45 ${top - 4}C32 ${top - 12} 40 ${top - 26} 46 ${top - 42} 52 ${top - 28} 60 ${top - 12} 45 ${top - 4}Z`, C.gold, 2), F(`M45 ${top - 6}C39 ${top - 12} 43 ${top - 20} 46 ${top - 28} 50 ${top - 20} 52 ${top - 11} 45 ${top - 6}Z`, '#FFF3C0')) : L(`M45 ${top - 8}q-8-10 0-18t0-18`, 1.8, C.stoneDk)),
    P('M14 178H76L70 192H20Z', C.gold, 2.6), P('M38 192H52V206H38Z', C.goldDk, 2.2), P('M16 206H74L80 217H10Z', C.gold, 2.6), L('M20 182h24M20 210h30', 2.2, C.goldHi), P('M76 184C90 176 92 196 72 191', 'none', 3));
}
export function lantern(o = {}) { const g = id('la'), lit = o.lit !== false; return make('lantern', 80, 120, o, lit && G(null, h('defs', null, h('radialGradient', { id: g }, h('stop', { offset: 0, 'stop-color': '#FFE9A0', 'stop-opacity': 0.95 }), h('stop', { offset: 1, 'stop-color': '#FFC24A', 'stop-opacity': 0 }))), O(40, 68, 74, `url(#${g})`, 0, { class: 'csn-flameglow' })), L('M26 26C24 4 56 4 54 26', 3), P('M18 40L40 22 62 40Z', C.goldDk, 2.6), P('M20 40H60V96H20Z', lit ? '#FFE8A3' : C.stoneDk, 2.6), lit && P('M40 88C28 80 36 66 41 54 48 66 54 80 40 88Z', C.gold, 1.8), L('M33 40V96M47 40V96M20 68H60', 1.8), P('M14 96H66L62 106H18Z', C.gold, 2.6)); }
export function lamp(o = {}) { return make('lamp', 44, 44, { ...o, state: o.lit ? 'lit' : 'unlit' }, o.lit && F(star(22, 14, 10, 20, 11), C.gold), P('M6 26C10 40 34 40 38 26Z', o.lit ? C.gold : C.stoneDk, 2.2), P('M36 27Q46 22 41 33', 'none', 2.4), o.lit ? P('M22 26C14 20 19 12 23 4 28 12 31 20 22 26Z', '#FFE58A', 1.8) : L('M22 26v-6M22 18q-4-4 0-7t0-7', 1.6, C.stoneDk)); }
export function trowel(o = {}) { return make('trowel', 60, 100, o, P('M24 4C24-2 36-2 36 4V30H24Z', C.wood, 2.4), L('M30 30V44', 5), L('M30 30V44', 2, C.stoneHi), P('M8 46Q30 38 52 46L32 94Q30 97 28 94Z', '#D7DAD6', 2.6), F('M32 44Q44 43 50 47L31 92Z', '#9CA19D')); }
export function purse(o = {}) { return make('purse', 100, 100, { ...o, state: o.open ? 'open' : 'shut' }, E(50, 93, 36, 5, C.ink, 0, { opacity: 0.25 }), P('M34 36C10 52 6 90 30 93H70C94 90 90 52 66 36Z', C.verm, 3), F('M64 38C88 54 88 88 68 92H54C74 82 74 56 64 38Z', dark(C.verm, 0.35)), L('M28 52Q18 66 22 80', 3.500, C.vermHi), o.open ? G(null, E(50, 34, 24, 9, C.ink, 2.6), o.empty ? G(null, L('M52 28q8-8 4-16', 1.4, C.stoneDk, { 'stroke-dasharray': '2 4' }), P('M54 8C46-4 38 2 44 10L54 12 64 10C72 2 62-6 54 8Z', C.stoneHi, 1.8), L('M54 6v9', 3)) : [[36, 24], [54, 18], [44, 12]].map(([x, y]) => coin({ x: x - 8, y: y - 6, size: 26 }))) : G(null, P('M34 36C26 22 36 18 41 22 46 14 56 14 60 22 68 18 74 24 66 36Z', C.vermHi, 2.4), P('M30 33H70V42H30Z', C.gold, 2.2))); }
// Pointing hand from the margins of old books. {dir:'right'|'left'|'down'|'up', color}
export function manicule(o = {}) { const c = o.color ? pigment(o.color) : C.ultra, a = { right: 0, down: 90, left: 180, up: -90 }[o.dir || 'right']; return make('manicule', 120, 70, o, G({ transform: `rotate(${a} 60 35)${a === 180 ? ' translate(0 70) scale(1 -1)' : ''}` }, P('M2 14L28 10V60L2 58Q8 36 2 14Z', c, 2.6), P(box(26, 8, 9, 54, 3), C.white, 2.2), P('M35 16C46 10 58 12 66 20L110 22C119 23 119 34 110 35L76 36C81 40 79 46 74 47 76 53 71 57 66 56 63 62 54 61 48 59L35 56Z', C.skin, 2.6), L('M76 36H60M74 47H59M66 56H56', 1.8), P('M46 18C54 4 68 6 74 16 68 22 60 20 52 26', C.skin, 2.4), L('M103 24q6 1 6 5', 1.4))); }
export function ballot(o = {}) { const p = o.player; if (!o.open) return make('ballot', 130, 96, o, F('M10 14H130V100H10Z', C.ink, { opacity: 0.22 }), P(box(4, 6, 120, 84, 4, 1.4), C.parchHi, 2.8), F('M5 60H123V89H5Z', C.parchDk, { opacity: 0.7 }), P('M4 6L64 56 124 6', C.parch, 2.4), waxSeal({ x: 44, y: 34, size: 40 })); return make('ballot', 130, 96, { ...o, state: 'open' }, F('M10 14H130V100H10Z', C.ink, { opacity: 0.22 }), P(box(4, 6, 120, 84, 4, 1.4), C.parchHi, 2.8), L('M4 34Q64 37 124 34M4 62Q64 65 124 62', 1, C.parchSh), p && (() => { const t = token(p, 34); t.setAttribute('x', 47); t.setAttribute('y', 13); return t; })(), p && T(64, 76, p.name, fit(p.name, 106, 26), { font: DISPLAY, weight: 400 })); }
export function gavel(o = {}) { return make('gavel', 120, 100, o, G({ class: 'csn-gavelhead' }, P('M46 48L112 78 108 88 42 58Z', C.woodHi, 2.6), turn(24, 40, 38, P(box(16, 14, 48, 42, 3), C.wood, 3), F('M17 42H63V55H17Z', C.woodDk, { opacity: 0.6 }), P('M10 12H22V58H10ZM58 12H70V58H58Z', C.gold, 2.4))), P('M4 86H72L78 98H0Z', C.woodDk, 2.6)); }
export function pigeon(o = {}) { return make('pigeon', 40, 32, o, at(8, 5, 1.1, bird(0, 0))); }
export const goatHead = (o = {}) => make('goathead', 64, 72, o, clip('M-6-6H58V72H-6Z', ORN.goat()));

// Verdict stamps
export function stamp(kind, o = {}) {
  const [a, b] = { guilty: ['GUILTY'], wrongful: ['WRONGFULLY', 'CONDEMNED'], tied: ['HOPELESSLY', 'DIVIDED'] }[kind], col = kind === 'guilty' ? C.red : kind === 'wrongful' ? C.green : C.plum, H = b ? 170 : 130, r = rng(9);
  return make('stamp', 420, H, o, turn(-5, 210, H / 2, P(box(8, 8, 404, H - 16, 5, 2.500), C.parchHi, 8, { stroke: col, 'fill-opacity': 0.94 }), P(box(20, 20, 380, H - 40, 9, 2), 'none', 2.6, { stroke: col }),
    b ? [T(210, 76, a, 43, { font: DISPLAY, weight: 400, fill: col, space: 2 }), T(210, 128, b, 47, { font: DISPLAY, weight: 400, fill: col, space: 2 })] : T(210, 93, a, 82, { font: DISPLAY, weight: 400, fill: col, space: 6 }), Array.from({ length: 34 }, () => h('circle', { cx: r1(r() * 400 + 10), cy: r1(r() * (H - 20) + 10), r: r1(0.8 + r() * 2.200), fill: C.parchHi }))));
}
// Unrolled scroll with wooden rods, for messages. {w, h}: real pixel size
export function scroll(o = {}) {
  const w = o.vw || 400, H = o.vh || 160; return make('scroll', w, H, { w, ...o }, F(`M18 16H${w - 10}V${H + 4}H18Z`, C.ink, { opacity: 0.22 }), P(wob([[14, 12], [w - 14, 12], [w - 14, H - 12], [14, H - 12]], 7, 2), C.parchHi, 2.6), F(`M16 14h16V${H - 14}H16ZM${w - 30} 14h14V${H - 14}h-14Z`, C.parchDk, { opacity: 0.8 }), L(`M34 20H${w - 34}M34 ${H - 20}H${w - 34}`, 1.4, C.verm), L(`M34 24H${w - 34}M34 ${H - 24}H${w - 34}`, 0.8, C.verm),
    [2, w - 16].map((x) => G(null, P(box(x, 6, 14, H - 12, 3, 0.8), C.wood, 2.6), F(`M${x + 9} 8h4V${H - 8}h-4Z`, C.woodDk, { opacity: 0.6 }), O(x + 7, 5, 6, C.gold, 2.2), O(x + 7, H - 5, 6, C.gold, 2.2))), o.text && T(w / 2, H / 2 + (o.fontSize || 34) * 0.33, o.text, o.fontSize || fit(o.text, w - 90, 34), { font: DISPLAY, weight: 400 }));
}
// Folded ribbon for headlines and storey names. {text, w, color, ink}
export function ribbon(o = {}) {
  const w = o.w || 660, H = 62, c = o.color || C.verm, k = Math.min(1, w / 420), a = r1(30 * k), b = r1(46 * k), f = o.fontSize || fit(o.text || '', w - a * 2 - 26, 31, 0.5);
  return make('ribbon', w, H, { ...o, w }, P(`M2 18L${b} 16V56L2 60 ${r1(16 * k)} 39ZM${w - 2} 18L${w - b} 16V56L${w - 2} 60 ${w - r1(16 * k)} 39Z`, dark(c, 0.35), 2.4), P(`M${a} 50L${b} 50V58ZM${w - a} 50L${w - b} 50V58Z`, C.ink, 1.4), P(`M${a} 6Q${w / 2} 0 ${w - a} 6V50Q${w / 2} 44 ${a} 50Z`, c, 2.8), L(`M${a + 6} 11Q${w / 2} 5 ${w - a - 6} 11M${a + 6} 44Q${w / 2} 38 ${w - a - 6} 44`, 1.3, C.goldHi), o.text && T(w / 2, 25 + f * 0.33, o.text, f, { font: DISPLAY, weight: 400, fill: o.ink || C.parchHi, cls: 'csn-ribbontext' }));
}
// Parchment sheet for lists and notes, sized in real pixels. {vw, vh, tone:'light'|'dark', pins}
export function sheet(o = {}) { const w = o.vw || 260, H = o.vh || 200, d = o.tone === 'dark'; return make('sheet', w, H, { w, ...o }, F(`M8 9H${w + 4}V${H + 5}H9Z`, C.ink, { opacity: 0.24 }), P(box(3, 3, w - 6, H - 6, w + H, 1.8), d ? '#2A2F52' : C.parchHi, 2.6), P(box(9, 9, w - 18, H - 18, w, 1.2), 'none', 1.3, { stroke: d ? C.gold : C.verm }), o.pins && [12, w - 12].map((x) => O(x, 12, 5, C.gold, 1.8))); }
// Illuminated capital. {color, size}
export function dropCap(letter, o = {}) {
  const c = o.color || C.ultra; return make('dropcap', 100, 100, o, F('M8 9H102V103H8Z', C.ink, { opacity: 0.2 }), P(box(3, 3, 94, 94, 5, 1.2), C.gold, 3), P(box(10, 10, 80, 80, 8, 0.8), c, 2), L('M16 84C10 60 34 62 28 40 24 24 16 28 17 18M84 16C90 40 66 38 72 60 76 76 84 72 83 82', 2, light(c, 0.45)), [[16, 22], [28, 52], [20, 76], [84, 78], [72, 48], [80, 24]].map(([x, y]) => F(`M${x} ${y}q7-8 11 0-5 7-11 0Z`, light(c, 0.55))), [[24, 34], [76, 66], [30, 84], [70, 16]].map(([x, y]) => O(x, y, 2.800, C.verm, 1)), T(50, 77, letter, 78, { font: DISPLAY, weight: 400, fill: C.goldHi, stroke: C.ink, sw: 5 }));
}
// Round counter: an illuminated number and eight little stones. {round, total}
export function roundPlate(o = {}) { const r = o.round || 1, n = o.total || 8; return make('round', 232, 72, o, dropCap(String(r), { size: 70, x: 0, y: 0, color: C.moss }), T(82, 29, `Storey ${r} of ${n}`, 26, { anchor: 'start', font: DISPLAY, weight: 400 }), Array.from({ length: n }, (_, i) => P(box(82 + i * 18.500, i % 2 ? 43 : 45, 15.500, 18, i + 2, 0.8), i < r - 1 ? C.stoneDk : i === r - 1 ? C.gold : C.parchHi, 1.8))); }
// Stained glass that breaks one pane per crack. {cracks, max:8, mending}
export function crackMeter(o = {}) {
  const n = o.cracks || 0, W = 232, H = 452, cols = [C.verm, C.gold, C.ultra, C.moss, C.plum, C.verm, C.ultra, C.gold], pane = [];
  const outline = 'M26 372V150C26 92 62 48 116 22 170 48 206 92 206 150V372Z', ys = [372, 301, 230, 159, 40];
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 2), left = i % 2 === 0, x0 = left ? 26 : 116, y1 = ys[row], y0 = ys[row + 1], c = cols[i], cx = x0 + 45, cy = row === 3 ? 116 : (y0 + y1) / 2, broken = i < n;
    const shape = row === 3 ? (left ? 'M26 159V150C26 92 62 48 116 22V159Z' : 'M206 159V150C206 92 170 48 116 22V159Z') : `M${x0} ${y0}H${x0 + 90}V${y1}H${x0}Z`;
    const pic = [() => P(star(cx, cy, 6, 21, 9), C.goldHi, 1.8), () => P(`M${cx - 20} ${cy + 14}V${cy - 6}L${cx} ${cy - 22} ${cx + 20} ${cy - 6}V${cy + 14}Z`, C.verm, 1.8), () => at(cx - 20, cy - 20, 1, emblem(2, { size: 40, color: C.white })), () => at(cx - 20, cy - 20, 1, emblem(1, { size: 40, color: C.vermHi })), () => at(cx - 21, cy - 21, 1, emblem(3, { size: 42 })), () => at(cx - 20, cy - 20, 1, emblem(0, { size: 40 })), () => at(cx - 20, cy - 22, 0.46, ORN.bell()), () => at(cx - 27, cy - 22, 0.46, ORN.goat())][i];
    pane.push(G({ class: 'csn-pane' + (broken ? ' is-broken' : ''), 'data-k': i + 1 }, broken ? clip(shape, F(shape, '#151A30'), F(`M${x0} ${y1}L${x0 + 26} ${y1 - 14} ${x0 + 18} ${y1 - 34} ${x0} ${y1 - 24}ZM${x0 + 90} ${y1}L${x0 + 60} ${y1 - 10} ${x0 + 74} ${y1 - 30} ${x0 + 90} ${y1 - 38}ZM${x0 + 90} ${y0 - 4}L${x0 + 88} ${y0 + 26} ${x0 + 66} ${y0 + 12} ${x0 + 52} ${y0 - 4}ZM${x0} ${y0 - 4}L${x0 + 6} ${y0 + 18} ${x0 + 30} ${y0 + 8} ${x0 + 34} ${y0 - 4}Z`, c, { stroke: C.ink, 'stroke-width': 2 }), L(`M${cx} ${cy}L${cx - 24} ${cy + 14}M${cx} ${cy}L${cx + 20} ${cy - 18}M${cx} ${cy}l7 21M${cx} ${cy}l-16-16`, 1.6, '#8D93B5'), row === 1 && left && bird(cx - 8, cy + 14, 0.95))
      : G(null, F(shape, c), clip(shape, L(`M${x0} ${y0 + 30}L${x0 + 40} ${y0 - 8}M${x0 + 58} ${y1 + 6}L${x0 + 92} ${y1 - 30}`, 9, light(c, 0.4), { opacity: 0.55 }), L(`M${cx} ${y0 - 60}V${y1}M${x0} ${cy}H${x0 + 90}`, 1.8), O(cx, cy, 27, light(c, 0.72), 2.2)), pic())));
  }
  return make('meter', W, H, o, F('M20 392V152C20 84 60 40 120 12 184 42 222 90 222 152V392Z', C.ink, { opacity: 0.25 }), P('M10 388V150C10 80 54 32 116 2 178 32 222 80 222 150V388Z', C.stone, 3), F('M208 388V150C208 92 172 48 122 18 180 44 220 84 220 150V387Z', C.stoneDk, { opacity: 0.7 }), L('M16 152C18 92 54 46 104 18', 3.500, C.stoneHi),
    [330, 270, 210].map((y) => L(`M10 ${y}H26M206 ${y}H222`, 1.8)), P(outline, C.ink, 2), pane, P(outline, 'none', 5), L('M116 24V372M26 159H206M26 230H206M26 301H206', 5), P(star(116, 6, 8, 11, 6), C.gold, 1.8),
    P(box(2, 384, 228, 62, 6, 1.4), n >= 5 ? C.red : C.stoneHi, 3), F('M4 430H229V444H4Z', C.ink, { opacity: 0.16 }), T(116, 427, `${n} of ${o.total || 8} cracks`, 33, { font: DISPLAY, weight: 400, fill: n >= 5 ? C.parchHi : C.ink }));
}

// ---------------------------------------------------------------- people
// A manuscript face centred on 0,0. eye: dot half wide closed up side squint; brow: flat up angry worried one none; mouth: flat smile frown doubt open grin purse chatter; nose: long round hook button
function face(o = {}) {
  const rx = o.rx || 28, ry = o.ry || 35, sk = o.skin || C.skin, sh = mix(sk, '#8E4B32', 0.38), ex = rx * 0.42, ey = -ry * 0.06, look = o.look || 0, k = rx / 28;
  const head = `M${-rx} ${-ry * 0.2}C${-rx} ${-ry * 1.2} ${rx} ${-ry * 1.2} ${rx} ${-ry * 0.2}C${rx} ${ry * 0.5} ${rx * 0.55} ${ry} 0 ${ry}C${-rx * 0.55} ${ry} ${-rx} ${ry * 0.5} ${-rx} ${-ry * 0.2}Z`;
  const eye = (s) => { const x = s * ex; switch (o.eye) {
    case 'closed': return L(`M${x - 6 * k} ${ey}q${6 * k} ${6 * k} ${12 * k} 0`, 2.4);
    case 'half': return G(null, E(x, ey, 7 * k, 5.500 * k, C.white, 1.8), O(x + look * 3, ey + 1.500, 2.600 * k, C.ink, 0), P(`M${x - 7.500 * k} ${ey + 0.500}C${x - 6 * k} ${ey - 8 * k} ${x + 6 * k} ${ey - 8 * k} ${x + 7.500 * k} ${ey + 0.500}Z`, sh, 1.8));
    case 'wide': return G(null, O(x, ey, 8.500 * k, C.white, 2), O(x + look * 3.500, ey, 2.600 * k, C.ink, 0));
    case 'up': return G(null, E(x, ey, 7.500 * k, 7 * k, C.white, 1.8), O(x + look * 3, ey - 4 * k, 2.800 * k, C.ink, 0));
    case 'squint': return G(null, L(`M${x - 7 * k} ${ey - 2}Q${x} ${ey + 2 * k} ${x + 7 * k} ${ey - 2}M${x - 5 * k} ${ey + 5 * k}Q${x} ${ey + 2 * k} ${x + 5 * k} ${ey + 5 * k}`, 2), O(x + look * 3, ey + 1.500, 2 * k, C.ink, 0));
    default: return G(null, E(x, ey, 7 * k, 5.500 * k, C.white, 1.8), O(x + look * 3.500 * k, ey + 0.500, 2.800 * k, C.ink, 0)); } };
  const by = ey - 11 * k, bw = { flat: `M${-ex - 8 * k} ${by}H${-ex + 7 * k}M${ex - 7 * k} ${by}H${ex + 8 * k}`, up: `M${-ex - 8 * k} ${by + 1}Q${-ex} ${by - 7 * k} ${-ex + 8 * k} ${by}M${ex - 8 * k} ${by}Q${ex} ${by - 7 * k} ${ex + 8 * k} ${by + 1}`, angry: `M${-ex - 9 * k} ${by - 4 * k}L${-ex + 8 * k} ${by + 5 * k}M${ex - 8 * k} ${by + 5 * k}L${ex + 9 * k} ${by - 4 * k}`, worried: `M${-ex - 8 * k} ${by + 4 * k}L${-ex + 7 * k} ${by - 3 * k}M${ex - 7 * k} ${by - 3 * k}L${ex + 8 * k} ${by + 4 * k}`, one: `M${-ex - 9 * k} ${by + 5 * k}H${-ex + 7 * k}M${ex - 7 * k} ${by - 2 * k}Q${ex} ${by - 9 * k} ${ex + 9 * k} ${by - 1}` }[o.brow || 'flat'];
  const my = ry * 0.6, mo = { flat: L(`M${-9 * k} ${my}H${9 * k}`, 2.6), smile: L(`M${-11 * k} ${my - 3 * k}Q0 ${my + 7 * k} ${11 * k} ${my - 3 * k}`, 2.6), frown: L(`M${-11 * k} ${my + 4 * k}Q0 ${my - 7 * k} ${11 * k} ${my + 4 * k}`, 2.8), doubt: L(`M${-10 * k} ${my + 2}Q${-5 * k} ${my - 5 * k} 0 ${my}T${10 * k} ${my - 2}`, 2.6), purse: G(null, P(`M${-5 * k} ${my}Q0 ${my - 6 * k} ${5 * k} ${my}Q0 ${my + 6 * k} ${-5 * k} ${my}Z`, '#B9543F', 1.8), L(`M${-5 * k} ${my}h${10 * k}`, 1.4)),
    open: G(null, P(`M${-11 * k} ${my - 6 * k}Q0 ${my - 11 * k} ${11 * k} ${my - 6 * k}Q${10 * k} ${my + 10 * k} 0 ${my + 10 * k}T${-11 * k} ${my - 6 * k}Z`, '#5A1B1B', 2.2), F(`M${-8 * k} ${my - 6 * k}Q0 ${my - 9 * k} ${8 * k} ${my - 6 * k}L${7 * k} ${my - 3 * k}H${-7 * k}Z`, C.white), F(`M${-6 * k} ${my + 6 * k}Q0 ${my} ${6 * k} ${my + 6 * k}Q0 ${my + 11 * k} ${-6 * k} ${my + 6 * k}Z`, C.vermHi)),
    grin: G(null, P(`M${-13 * k} ${my - 5 * k}Q0 ${my + 1} ${13 * k} ${my - 5 * k}Q${10 * k} ${my + 9 * k} 0 ${my + 9 * k}T${-13 * k} ${my - 5 * k}Z`, C.white, 2.2), L(`M${-6 * k} ${my - 2}V${my + 7 * k}M0 ${my - 1}V${my + 8 * k}M${6 * k} ${my - 2}V${my + 7 * k}`, 1.2)),
    chatter: P(`M${-12 * k} ${my - 3}l4-3 4 4 4-4 4 4 4-4 4 3v7l-4-3-4 4-4-4-4 4-4-4-4 3Z`, C.white, 1.8) }[o.mouth || 'flat'];
  const no = { long: `M${2 * k} ${ey - 2}L${-4 * k} ${ry * 0.32}Q0 ${ry * 0.4} ${4 * k} ${ry * 0.33}`, round: null, hook: `M${2 * k} ${ey - 2}C${-9 * k} ${ry * 0.08} ${-9 * k} ${ry * 0.3} ${-3 * k} ${ry * 0.38}Q${2 * k} ${ry * 0.38} ${3 * k} ${ry * 0.3}`, button: `M${-3 * k} ${ry * 0.28}Q0 ${ry * 0.38} ${3 * k} ${ry * 0.28}` }[o.nose || 'long'];
  return G({ transform: o.tilt ? `rotate(${o.tilt})` : null }, o.ears !== false && G(null, E(-rx, 2, 6 * k, 9 * k, sk, 2.2), E(rx, 2, 6 * k, 9 * k, sh, 2.2)), P(head, sk, 2.8), F(`M${rx * 0.35} ${-ry * 0.93}C${rx * 1.25} ${-ry * 0.7} ${rx * 1.1} ${ry * 0.6} ${rx * 0.2} ${ry * 0.98}C${rx * 0.75} ${ry * 0.4} ${rx * 0.8} ${-ry * 0.4} ${rx * 0.35} ${-ry * 0.93}Z`, sh, { opacity: 0.55 }),
    o.cheek !== false && [-1, 1].map((s) => h('circle', { cx: s * rx * 0.58, cy: ry * 0.33, r: 6.500 * k, fill: o.cheekColor || '#D9654A', opacity: 0.5 })), eye(-1), eye(1), bw && L(bw, o.browWeight || 3, o.browColor || C.ink), o.nose === 'round' ? P(`M${-7 * k} ${ry * 0.3}C${-9 * k} ${ry * 0.05} ${9 * k} ${ry * 0.05} ${7 * k} ${ry * 0.3}Q0 ${ry * 0.5} ${-7 * k} ${ry * 0.3}Z`, o.noseColor || '#DB8A68', 2.2) : L(no, 2.2), mo, o.extra);
}
const shoulders = (c, w = 72, top = 158) => G(null, P(`M${100 - w} 218C${100 - w + 2} ${top + 16} ${70} ${top} 100 ${top}S${100 + w - 2} ${top + 16} ${100 + w} 218Z`, c, 2.8), F(`M118 ${top + 2}C${100 + w - 6} ${top + 12} ${100 + w - 2} ${top + 30} ${100 + w} 217H${100 + w - 30}C${100 + w - 28} ${top + 30} 130 ${top + 12} 118 ${top + 2}Z`, dark(c, 0.35), { opacity: 0.7 }));
const hand = (x, y, sk = C.skin, r = 9) => O(x, y, r, sk, 2.2);

export const PATRONS = [
  { name: 'Countess Clang', bg: C.ultra, draw: () => G(null, P('M60 52C36 90 34 150 46 200H154C166 150 164 90 140 52Z', C.white, 2.6), F('M132 60C152 96 156 150 148 198H126Z', C.parchDk), shoulders(C.verm), P('M78 158Q100 178 122 158L116 150H84Z', C.goldHi, 2.2), at(100, 116, 1, face({ eye: 'closed', brow: 'up', mouth: 'open', nose: 'button', cheekColor: '#D9452F' })),
    P('M100 10C76 12 72 40 68 62 66 76 60 82 54 90 100 104 100 104 146 90 140 82 134 76 132 62 128 40 124 12 100 10Z', C.gold, 3), F('M112 14C126 22 128 42 132 62 134 76 140 82 144 90 132 94 122 96 114 97 122 70 122 34 112 14Z', C.goldDk, { opacity: 0.6 }), L('M84 28C78 48 78 66 68 84', 6, C.goldHi), L('M72 58Q100 68 130 58M66 76Q100 88 136 76', 2), O(100, 9, 5, C.goldDk, 2.2), [[68, 134], [132, 134]].map(([x, y]) => G(null, L(`M${x} ${y - 14}v7`, 1.6), at(x - 9, y - 12, 0.2, ORN.bell()))),
    P('M150 214C152 196 160 178 166 168L178 176C176 190 172 206 170 214Z', C.verm, 2.4), hand(171, 166), turn(158, 171, 160, P('M168 162h7v20h-7z', C.wood, 1.8), O(171.500, 220, 5, C.goldDk, 1.8), P('M171.500 180C160 180 162 196 156 210 152 218 191 218 187 210 181 196 183 180 171.500 180Z', C.gold, 2.4), L('M163 192q-1 10-4 16', 2.4, C.goldHi)), L('M168 100q-6 5-6 12M160 94q-8 6-8 15', 2.4, C.goldHi)) },
  { name: 'Duke Drafty', bg: C.plum, draw: () => G(null, L('M20 60Q50 48 74 60T110 56M16 88Q34 80 48 88M150 40q20-8 34 2M156 60q14-5 24 1', 2.4, '#C8D4E8'), shoulders('#3E6A8C', 76), P('M62 178V214H86V178Z', '#325873', 2), P('M66 176H90L86 184 91 190 84 196H66Z', C.white, 2), T(77, 190, 'Will', 12, { font: DISPLAY, weight: 400 }), at(100, 108, 1, face({ skin: '#D9C7C4', eye: 'wide', brow: 'worried', mouth: 'chatter', nose: 'round', noseColor: '#D5432F', cheekColor: '#8FB1D8' })),
    P('M62 146C80 160 122 160 140 146L144 164C122 180 78 180 58 164Z', C.verm, 2.8), P('M64 152C44 146 34 160 14 150L10 168C30 178 44 164 62 168Z', C.vermHi, 2.6), L('M14 150l-6 2M12 158l-7 1M11 166l-6 3M80 154l-3 19M96 157v19M112 157l3 18M36 154l-2 17M48 151l1 16', 2), P('M66 160C52 164 46 178 30 176L28 192C48 194 58 180 72 174Z', C.verm, 2.6),
    P('M56 92C54 60 76 44 100 44S146 60 144 92C146 108 142 118 138 122 130 112 130 98 128 88 110 80 90 80 72 88 70 98 70 112 62 122 58 118 54 108 56 92Z', '#7D5A3A', 2.8), P('M58 88C80 74 120 74 142 88L140 76C118 62 82 62 60 76Z', '#E7DCC6', 2.2), O(100, 42, 9, '#E7DCC6', 2.2), L('M88 134q-1 8 1 11', 2.4, '#A9CDE8')) },
  { name: 'Mother Superior Superior', bg: C.moss, draw: () => G(null, O(100, 82, 52, 'none', 5, { stroke: C.gold }), O(100, 66, 38, 'none', 4, { stroke: C.goldHi }), shoulders('#2D2A33', 72), P('M58 100C52 150 70 186 100 188S148 150 142 100Z', C.white, 2.8), F('M130 108C140 150 124 182 102 186 124 168 128 140 124 108Z', C.parchDk), at(100, 116, 0.95, face({ eye: 'up', brow: 'up', mouth: 'smile', nose: 'long', ears: false })),
    P('M100 58C70 56 40 74 8 56 14 86 40 104 66 100 76 86 124 86 134 100 160 104 186 86 192 56 160 74 130 56 100 58Z', C.white, 3), F('M192 56C186 86 160 104 134 100 130 95 120 91 110 90 146 92 172 82 192 56Z', C.parchDk), L('M100 60V88M88 62Q70 80 40 84M112 62Q130 80 160 84', 1.6), L('M76 172l24 20 24-20', 2.6, C.gold), P(star(100, 197, 4, 11, 4), C.gold, 2),
    G({ opacity: 0.95 }, P('M132 38C124 38 122 28 130 26 130 16 144 14 148 20 156 12 170 18 168 28 178 30 176 42 166 42Z', '#F8EFD6', 2.2), at(136, 14, 0.27, ORN.goat())), O(132, 48, 3, '#F8EFD6', 1.6), O(126, 55, 2, '#F8EFD6', 1.4)) },
  { name: 'Baron Bleat', bg: C.verm, draw: () => G(null, shoulders('#4F6B34', 76), L('M100 170V214', 2), [184, 200].map((y) => O(100, y, 3.500, C.gold, 1.6)), P('M56 160C64 146 136 146 144 160 150 170 142 176 134 172 128 180 118 180 112 174 106 182 94 182 88 174 82 180 72 180 66 172 58 176 50 170 56 160Z', C.white, 2.6), L('M70 158l-2 13M84 154l-1 20M100 153v22M116 154l1 20M130 158l3 13', 1.6),
    P('M72 96C56 100 58 130 72 142L82 120ZM128 96C144 100 142 130 128 142L118 120Z', '#B9B2A3', 2.4), at(100, 104, 1, face({ eye: 'half', brow: 'one', mouth: 'flat', nose: 'long', look: 0.5, ears: false })), P('M84 120Q100 112 116 120C112 126 110 128 108 134 108 152 104 164 97 172 92 160 92 146 92 134 90 128 88 126 84 120Z', '#D8D2C3', 2.4), L('M97 130q-2 16 1 32M103 130q1 10-1 20', 1.4), L('M92 121q8-3 16 0', 2.2),
    P('M66 82C62 52 82 42 100 42S138 52 134 82C112 72 88 72 66 82Z', C.plum, 2.8), P('M74 54C56 52 46 38 50 18 58 30 66 36 82 42ZM126 54C144 52 154 38 150 18 142 30 134 36 118 42Z', C.stone, 2.6), L('M53 30l7-3M58 40l7-5M147 30l-7-3M142 40l-7-5', 1.6), P('M64 84C86 70 114 70 136 84L134 72C112 60 88 60 66 72Z', C.gold, 2.4), O(100, 68, 5, C.verm, 1.8),
    at(128, 136, 0.86, clip('M-20-10H62V110H-20Z', ORN.goat()))) },
  { name: 'Lady Grimace', bg: C.moss, draw: () => G(null, P('M52 80C44 130 48 180 40 214H160C152 180 156 130 148 80Z', '#D9CDE0', 2.6), F('M142 90C146 130 146 180 156 212H132C136 170 132 130 134 90Z', '#A896B4'), shoulders('#5B5566', 66), P('M74 164L100 196 126 164 116 156H84Z', '#E3D7B5', 2.2), at(100, 112, 1, face({ skin: '#D8D2B4', rx: 31, ry: 36, eye: 'half', brow: 'angry', browWeight: 6, mouth: 'frown', nose: 'hook', cheekColor: '#B48A74', ears: false, extra: P('M-7 21l3-9 3 8Z', C.white, 1.4) })),
    P('M100 72C92 54 78 28 56 26 32 26 28 56 44 74 50 84 60 90 68 92 80 78 120 78 132 92 140 90 150 84 156 74 172 56 168 26 144 26 122 28 108 54 100 72Z', C.plum, 3), F('M144 26C168 26 172 56 156 74 150 84 140 90 133 91 130 86 126 83 120 81 150 74 156 44 144 26Z', dark(C.plum, 0.4), { opacity: 0.8 }), L('M52 34C66 40 82 58 90 76M148 34C134 40 118 58 110 76M40 52C54 58 66 70 76 80M160 52C146 58 134 70 124 80', 1.8, C.gold), [[54, 44], [66, 62], [146, 44], [134, 62], [50, 68], [150, 68]].map(([x, y]) => O(x, y, 3.500, C.white, 1.4)), P('M94 70L100 82 106 70 100 62Z', C.gold, 1.8),
    ornament('gargoyle', { x: 80, y: 174, size: 40 }), P('M76 172l5 8M124 172l-5 8', 'none', 2)) },
  { name: 'Maestro Grumbold', bg: C.gold, draw: () => G(null, [[-52, 58], [-37, 34], [-20, 18], [0, 8], [20, 18], [37, 34], [52, 58]].map(([x, y]) => G(null, P(`M${100 + x - 8} 130V${y + 4}Q${100 + x} ${y - 3} ${100 + x + 8} ${y + 4}V130Z`, '#D3D2C6', 2.2), F(`M${100 + x + 3} ${y + 4}h4V130h-4Z`, '#8C8C84'))), shoulders('#2D2A33', 74), P('M80 160L100 178 120 160 112 154H88Z', C.white, 2.2), P('M84 176L100 184 116 176V194L100 186 84 194Z', C.verm, 2.2),
    P('M70 74C50 62 36 78 46 90 28 94 30 116 46 116 36 130 50 144 64 136L78 110ZM130 74C150 62 164 78 154 90 172 94 170 116 154 116 164 130 150 144 136 136L122 110Z', C.white, 2.8), L('M48 90q10-2 18 6M46 116q10 2 20-6M152 90q-10-2-18 6M154 116q-10 2-20-6', 1.8), at(100, 110, 1, face({ eye: 'squint', brow: 'angry', browColor: '#8C877B', browWeight: 7, mouth: 'frown', nose: 'round', ry: 37 })), P('M72 86C68 66 84 60 100 62 118 58 134 68 128 86 116 74 84 74 72 86Z', C.white, 2.6), O(70, 112, 6, '#FFFDF5', 1.8), O(130, 112, 6, '#FFFDF5', 1.8),
    turn(-34, 160, 176, P('M157 214V150l3-14 3 14v64Z', C.white, 2)), hand(150, 192), L('M34 150v24M34 150l12-4v22', 2.4), E(30, 175, 5, 4, C.ink, 0), E(42, 169, 5, 4, C.ink, 0)) },
  { name: 'Old Farmer Hubris', bg: C.ultraHi, draw: () => G(null, L('M34 214V92', 6), L('M34 214V92', 3, C.woodHi), P('M20 60V84Q20 96 34 96T48 84V60H43V82Q43 89 37 90V56H31V90Q25 89 25 82V60Z', '#C9CCC8', 2), shoulders('#B08A4A', 74), P('M84 158L78 214H122L116 158Z', C.white, 2.2), L('M76 164L70 214M124 164L130 214', 5, C.woodDk), P('M132 190l18-4 4 18-18 4Z', C.verm, 2), L('M130 194l5 1M136 212l1-5M152 208l-3-4M146 184l1 5', 1.6), at(100, 114, 1, face({ skin: '#DDA477', eye: 'squint', brow: 'flat', browWeight: 5, browColor: '#C8BFA8', mouth: 'smile', nose: 'round', noseColor: '#CF6A48', cheekColor: '#C8452F', rx: 31 })), h('g', { fill: C.woodDk, opacity: 0.65 }, [[-20, 24], [-14, 30], [-7, 33], [8, 33], [15, 29], [21, 23], [0, 31], [-17, 18], [18, 17]].map(([x, y]) => h('circle', { cx: 100 + x, cy: 114 + y, r: 1.4 }))),
    L('M110 134C124 134 136 128 148 118', 2.6, C.goldDk), P('M146 118l10-10-2 12 8-4-10 10Z', C.gold, 1.6), P('M22 86C40 74 62 78 70 72 72 46 84 40 100 40S128 46 130 72C138 78 160 74 178 86 152 100 48 100 22 86Z', C.goldHi, 3), F('M116 42C128 48 129 60 130 72 138 78 160 74 176 86 160 94 140 96 122 97 130 80 126 58 116 42Z', C.gold), P('M70 72Q100 82 130 72L131 80Q100 90 69 80Z', C.moss, 2.2), L('M40 86l12 4M60 88l10 4M140 86l12-3M84 50l-4 14M96 46v16M112 48l3 14', 1.4), hand(34, 158, '#DDA477'),
    G(null, O(158, 172, 20, C.stone, 2.6), O(158, 172, 14, C.ultra, 1.8), L('M158 158v28M144 172h28', 1.8), turn(32, 158, 172, P('M134 168h48v8h-48Z', C.woodHi, 2)), turn(-32, 158, 172, P('M134 168h48v8h-48Z', C.wood, 2)))) },
  { name: 'Sister Immaculata Glass', bg: C.night, draw: () => { const cols = [C.verm, C.gold, C.ultraHi, C.mossHi, C.plumHi]; return G(null, F(star(100, 100, 20, 88, 60), '#39426E'), (() => { const outer = 'M100 22C54 22 40 70 38 120 36 160 34 190 26 216H174C166 190 164 160 162 120 160 70 146 22 100 22Z'; return G(null, P(outer, C.ink, 3), clip(outer, Array.from({ length: 13 }, (_, i) => { const a = ((-206 + i * 18.500) * Math.PI) / 180, b = ((-206 + (i + 1) * 18.500) * Math.PI) / 180, pt = (q, r, s = 1) => `${r1(100 + Math.cos(q) * r)} ${r1(112 + Math.sin(q) * r * s)}`; return G(null, P(`M${pt(a, 40)}L${pt(a, 66)} ${pt(b, 66)} ${pt(b, 40)}Z`, cols[i % 5], 2.4), P(`M${pt(a, 66)}L${pt(a, 140)} ${pt(b, 140)} ${pt(b, 66)}Z`, cols[(i * 2 + 3) % 5], 2.4)); }), F('M52 60C60 44 76 34 92 30L88 40C74 46 64 56 58 68Z', '#FFF6DC', { opacity: 0.6 })), P(outer, 'none', 3.4)); })(),
      shoulders('#EDE6D2', 62, 166), P('M66 104C62 150 80 176 100 176S138 150 134 104Z', C.white, 2.4), at(100, 114, 0.96, face({ eye: 'dot', brow: 'up', mouth: 'smile', nose: 'button', ears: false })), O(87, 112, 14, '#F0B9A9', 2.8, { 'fill-opacity': 0.55 }), O(113, 112, 14, '#A9C3E8', 2.8, { 'fill-opacity': 0.55 }), L('M101 111q-1-2-2 0M73 110l-7-2M127 110l7-2', 2.4), L('M79 104q4-4 8-4M105 104q4-4 8-4', 2, C.white), P('M88 188L100 178 112 188 100 206Z', C.verm, 2), P('M100 178L112 188 100 206Z', C.gold, 2)); } },
  { name: 'Professor Pfeiff', bg: C.verm, draw: () => G(null, shoulders('#2F4A6E', 74), P('M52 168C70 158 80 168 88 214H40C40 196 44 178 52 168ZM148 168C130 158 120 168 112 214H160C160 196 156 178 148 168Z', '#E9E0CC', 2.4), L('M56 180l4 2M54 194l4 2M66 178l4 2M66 192l4 2M144 180l-4 2M146 194l-4 2M134 178l-4 2M134 192l-4 2', 2.6), P('M74 156Q100 146 126 156L130 168Q100 180 70 168Z', C.white, 2.4), L('M82 156v16M94 154v20M106 154v20M118 156v16', 1.4), at(100, 110, 1, face({ eye: 'dot', brow: 'one', mouth: 'flat', nose: 'long', look: 0.4, rx: 26, ry: 38 })), P('M100 126C92 120 84 124 76 134 70 138 64 134 64 130 66 144 84 144 100 132 116 144 134 144 136 130 136 134 130 138 124 134 116 124 108 120 100 126Z', '#5B3A24', 2.2), P('M94 142h12l-6 18Z', '#5B3A24', 2.2),
      O(111, 107, 12, '#CFE0EE', 2.6, { 'fill-opacity': 0.45, stroke: C.goldDk }), L('M122 112C128 126 128 144 124 160', 1.8, C.goldDk), P('M70 84C70 70 84 64 100 64S130 70 130 84L128 92C110 84 90 84 72 92Z', C.ink, 2.6), P('M44 58L100 38 156 58 100 78Z', '#3A3344', 2.8), F('M100 42L146 58 100 74Z', C.ink, { opacity: 0.4 }), L('M100 58L58 66V88', 2.4, C.gold), P('M53 86h10l3 16H50Z', C.gold, 1.8),
      P('M150 214C150 198 154 186 158 176L172 180C172 192 172 204 170 214Z', '#2F4A6E', 2.4), P('M152 178C150 166 158 162 164 162 174 162 178 170 174 180Z', C.skin, 2.2), P('M160 164L156 138Q160 132 164 138L168 164Z', C.skin, 2.2), P('M166 166L172 138Q168 130 162 137L156 164Z', C.skin, 2.2), [0, 1, 2, 3].map((i) => P(`M${54 + i * 7} 190h6v${22 - i * 4}h-6Z`, C.goldHi, 1.4))) },
  { name: 'Abbess Prudence', bg: C.plumHi, draw: () => G(null, P('M100 14C60 30 50 90 48 130 46 170 38 196 30 216H170C162 196 154 170 152 130 150 90 140 30 100 14Z', '#2D2A33', 3), F('M108 20C142 38 146 90 150 130 152 170 160 196 168 214H144C140 160 146 70 108 20Z', '#15131A'), L('M82 36C66 56 60 90 58 130', 3, '#5B5566'), P('M68 100C58 150 74 190 100 192S142 150 132 100C128 66 72 66 68 100Z', C.white, 2.6), at(100, 114, 1, face({ rx: 24, ry: 37, eye: 'side', look: -1, brow: 'one', mouth: 'purse', nose: 'hook', ears: false, cheek: false })), L('M80 176Q100 188 120 176', 1.6), P('M97 188h6v24h-6ZM90 195h20v6H90Z', C.gold, 2),
      L('M166 216V96', 6), L('M166 216V96', 3, C.woodHi), turn(4, 166, 90, P('M142 52h50v44h-50Z', C.white, 2.6), at(148, 54, 0.38, ORN.goat()), L('M147 57l40 34', 5, C.red), O(167, 74, 20, 'none', 4, { stroke: C.red })), hand(164, 168)) },
  { name: 'Brother Barnaby', bg: C.ultra, draw: () => G(null, shoulders('#8A6240', 78), P('M58 168C74 148 126 148 142 168 128 186 72 186 58 168Z', '#A2774F', 2.6), P('M96 180h8v34h-8Z', C.goldHi, 1.8), O(100, 182, 5, C.goldHi, 1.8), P('M68 92C54 100 58 122 70 126V92ZM132 92C146 100 142 122 130 126V92Z', C.woodDk, 2.2), at(100, 108, 1, face({ rx: 33, ry: 36, eye: 'closed', brow: 'up', mouth: 'grin', nose: 'round' })), P('M66 98C62 74 78 62 88 66 92 72 108 72 112 66 122 62 138 74 134 98 130 84 118 82 100 82S70 84 66 98Z', C.woodDk, 2.4), E(100, 73, 22, 8.500, C.skin, 2.2), L('M88 71q6-4 12-4', 2, '#FFE3C2'),
      P('M134 108L164 84C168 76 178 70 186 72 192 84 188 96 178 98L142 118Z', C.gold, 2.6), E(184, 85, 6, 14, C.goldDk, 2.2, { transform: 'rotate(-28 184 85)' }), L('M146 104l18-14', 3, C.goldHi), P('M130 214C140 196 146 170 150 128L164 126C172 160 168 196 162 214Z', '#8A6240', 2.6), hand(155, 116), at(18, 76, 0.52, G(null, ORN.bell()), L('M-4 30q-8 14 0 28M108 30q8 14 0 28', 4, C.goldHi))) },
  { name: 'Lord Wobble', bg: C.moss, draw: () => G(null, turn(-9, 100, 214, shoulders('#7D2F3A', 78), P('M44 192C50 166 76 156 100 156S150 166 156 192C140 180 130 184 120 178 108 184 92 184 80 178 70 184 60 180 44 192Z', C.white, 2.6), L('M66 172l2 8M88 166v10M112 166v10M134 172l-2 8M54 180l3 5M146 180l-3 5', 3), at(100, 110, 1, face({ rx: 36, ry: 38, eye: 'half', brow: 'up', mouth: 'smile', nose: 'round', noseColor: '#CE5A45', cheekColor: '#C93F2C' })), L('M74 138Q86 158 100 156T126 138M82 148Q100 166 118 148', 2),
      turn(9, 100, 80, P('M64 82L66 60H134L136 82Q100 72 64 82Z', C.gold, 2.8), turn(5, 100, 60, P('M72 60V38H128V60Z', '#D29A79', 2.6), P('M82 60V48Q88 42 94 48V60ZM106 60V48Q112 42 118 48V60Z', C.ink, 1.6), turn(6, 100, 38, P('M78 38V20H122V38Z', '#D9CBAA', 2.6), P('M94 38V28Q100 22 106 28V38Z', C.ink, 1.6), P('M76 20L100 2 124 20Z', C.ultra, 2.6))), [72, 86, 100, 114, 128].map((x, i) => O(x, 71 - (i === 2 ? 2 : 0), 3.500, [C.verm, C.ultra][i % 2], 1.6)))),
      P('M20 214C22 196 24 184 30 176L46 184C44 196 42 206 42 214Z', '#7D2F3A', 2.4), turn(-22, 36, 150, P('M22 128H52C52 146 46 154 40 156V166H48V171H26V166H34V156C28 154 22 146 22 128Z', C.goldHi, 2.4), F('M24 130H50L49 136H25Z', C.plum)), P('M18 134C10 140 10 152 12 156 18 152 20 144 22 138Z', C.plum, 1.6), hand(36, 172), turn(8, 160, 190, P('M140 170H184V210H140Z', C.white, 2.2), T(162, 185, 'Insured', 11.500, { font: DISPLAY, weight: 400 }), L('M146 192h30M146 198h18', 1.4), O(174, 202, 6, C.verm, 1.6))) },
];
// Patron in a gold arch. {hooded, lantern:bool} or by id 0 to 11 (SPEC order)
export function patron(i, o = {}) {
  const p = PATRONS[i], bg = o.hooded ? C.night : p.bg, frame = 'M10 220V96C10 40 60 10 100 4 140 10 190 40 190 96V220Z', inn = 'M19 214V98C19 48 64 20 100 13 136 20 181 48 181 98V214Z';
  return make('patron', 200, 230, { ...o, state: o.hooded ? 'hooded' : 'shown' }, F('M18 226V104C18 48 70 18 108 12 150 18 198 48 198 104V228Z', C.ink, { opacity: 0.25 }), P(frame, C.gold, 3), P(inn, bg, 2.4), clip(inn, diaper(19, 13, 162, 202, 24, light(bg, 0.3), light(bg, 0.55))), L('M14 210V98C16 52 56 24 92 12', 2.6, C.goldHi),
    o.hooded ? hoodG(o.lantern) : p.draw(), P(box(4, 212, 192, 16, 6, 1), C.gold, 3), F('M110 221H195V227H108Z', C.goldDk, { opacity: 0.6 }), [24, 62, 100, 138, 176].map((x, k) => O(x, 220, 4, k % 2 ? C.ultraHi : C.verm, 1.4)));
}
const hoodG = (lit) => G({ class: 'csn-hood' }, P('M100 34C62 40 58 84 56 116 40 140 30 180 26 214H174C170 180 160 140 144 116 142 84 138 40 100 34Z', '#4A3350', 3), F('M108 36C138 46 142 84 144 116 160 140 170 180 173 212H142C140 160 138 80 108 36Z', '#2B1D33'), P('M100 58C78 62 74 92 76 116 82 138 118 138 124 116 126 92 122 62 100 58Z', '#0F0C18', 2.6), E(90, 100, 4.500, 3, C.goldHi, 0), E(110, 100, 4.500, 3, C.goldHi, 0), L('M76 150Q100 166 124 150M66 170Q60 192 60 212M100 160V212', 2, '#2B1D33'), lit != null && G({ class: 'csn-lift' }, P('M138 214C140 190 144 174 150 164L166 170C166 186 164 204 160 214Z', '#4A3350', 2.4), lantern({ x: 128, y: lit ? 72 : 120, w: 60, lit }), hand(158, lit ? 90 : 138, '#CFA583', 7)));

// ---------------------------------------------------------------- the four builders, as in the margins: hare, fox, owl, boar
export const BUILDERS = ['hare', 'fox', 'owl', 'boar'];
function beastEyes(m, lx, rx, y, s = 1) {
  return [lx, rx].map((x, i) => { switch (m) {
    case 'smug': return G(null, E(x, y, 8 * s, 6 * s, C.white, 2), O(x + 3 * s, y + 1, 3.200 * s, C.ink, 0), F(`M${x - 9 * s} ${y}Q${x} ${y - 10 * s} ${x + 9 * s} ${y}Z`, C.ink));
    case 'worried': return G(null, O(x, y, 9 * s, C.white, 2.2), O(x, y + 1, 2.600 * s, C.ink, 0), L(i ? `M${x - 7 * s} ${y - 15 * s}L${x + 8 * s} ${y - 10 * s}` : `M${x - 8 * s} ${y - 10 * s}L${x + 7 * s} ${y - 15 * s}`, 2.8));
    case 'happy': return L(`M${x - 7 * s} ${y + 2}q${7 * s} ${-10 * s} ${14 * s} 0`, 3.2);
    case 'angry': return G(null, E(x, y, 7.500 * s, 6.500 * s, C.white, 2), O(x, y, 3 * s, C.ink, 0), L(i ? `M${x - 9 * s} ${y - 4 * s}L${x + 9 * s} ${y - 11 * s}` : `M${x + 9 * s} ${y - 4 * s}L${x - 9 * s} ${y - 11 * s}`, 4));
    default: return G(null, E(x, y, 7.500 * s, 7.500 * s, C.white, 2), O(x + 1.500 * s, y + 0.500, 3.400 * s, C.ink, 0), h('circle', { cx: x + 0.300 * s, cy: y - 1, r: 1.2 * s, fill: C.white })); } });
}
const HEADS = {
  hare: (m) => G(null, P('M42 50C30 30 26 4 36-4 48-2 54 24 54 46Z', '#C9A273', 2.8), F('M42 40C36 24 34 8 38 3 44 8 48 28 48 42Z', '#E8B9A0'), P('M68 46C66 26 74 4 86 0 94 6 96 16 88 22 82 28 80 40 78 50Z', '#C9A273', 2.8), P('M86 0C96-2 108 10 106 24 98 24 90 24 86 20Z', '#A87F52', 2.4), P('M60 36C38 36 32 54 32 68 32 88 44 98 60 98S88 88 88 68C88 54 82 36 60 36Z', '#D8B488', 3), F('M68 38C84 44 88 60 86 74 84 90 74 96 62 98 78 82 80 58 68 38Z', '#A87F52', { opacity: 0.65 }), P('M60 72C50 70 44 78 46 84 50 92 70 92 74 84 76 78 70 70 60 72Z', '#F3E3C6', 2), P('M55 72Q60 69 65 72L60 78Z', '#C4574A', 1.8), m === 'worried' ? L('M50 88Q60 80 70 88', 2.4) : L('M60 78v4M60 82q-6 5-11 1M60 82q6 5 11 1', 2.2), P('M55 86h10v10h-10ZM60 86v10', C.white, 1.8), L('M44 78l-18-4M44 82l-17 3M76 78l18-4M76 82l17 3', 1.4), beastEyes(m, 47, 73, 60)),
  fox: (m) => G(null, P('M34 46L26 8 54 34ZM86 46L94 8 66 34Z', '#D2652B', 2.8), F('M37 40L31 18 47 34ZM83 40L89 18 73 34Z', C.ink), P('M60 30C40 30 28 44 20 66 34 72 46 90 60 100 74 90 86 72 100 66 92 44 80 30 60 30Z', '#D9752F', 3), F('M68 31C82 34 92 46 98 65 86 72 74 88 62 98 78 74 78 48 68 31Z', '#A84A1E', { opacity: 0.65 }), P('M20 66C36 62 48 66 54 76L60 84 66 76C72 66 84 62 100 66 86 72 74 90 60 100 46 90 34 72 20 66Z', C.white, 2.2), P('M54 92Q60 88 66 92 66 100 60 102 54 100 54 92Z', C.ink, 1.6), m === 'worried' ? L('M46 90q6-4 8-1M66 89q4-3 8 1', 2) : L('M44 82q6 8 12 9M76 80q-5 9-11 11', 2.2), beastEyes(m, 45, 75, 58)),
  owl: (m) => G(null, P('M30 44L24 16 50 30ZM90 44L96 16 70 30Z', '#7B6048', 2.8), P('M60 26C34 26 26 46 26 64 26 88 42 100 60 100S94 88 94 64C94 46 86 26 60 26Z', '#9B7C5C', 3), F('M70 27C88 34 94 50 93 68 91 88 78 98 62 100 84 82 86 48 70 27Z', '#6B4F38', { opacity: 0.65 }), O(45, 60, 18, '#E9D9B4', 2.4), O(75, 60, 18, '#E9D9B4', 2.4), L('M31 52l5 2M30 62h5M34 72l4-3M89 52l-5 2M90 62h-5M86 72l-4-3', 1.4), P('M54 66L60 62 66 66 60 82Z', C.gold, 2.2), L('M48 86q4 4 8 0M56 90q4 4 8 0M64 86q4 4 8 0', 1.8), L('M34 38Q48 40 60 52 72 40 86 38', 4), beastEyes(m, 45, 75, 60, 1.25)),
  boar: (m) => G(null, P('M34 44C20 40 14 26 18 18 32 18 44 26 48 36ZM86 44C100 40 106 26 102 18 88 18 76 26 72 36Z', '#5E4636', 2.8), P('M60 28C36 28 26 46 26 66 26 90 42 100 60 100S94 90 94 66C94 46 84 28 60 28Z', '#7A5C48', 3), F('M70 29C88 36 94 50 93 68 91 90 78 98 62 100 84 80 86 48 70 29Z', '#4B3729', { opacity: 0.65 }), P('M50 30L54 14 60 24 66 12 70 30Z', '#4B3729', 2.2), P('M60 66C42 66 36 74 38 84 42 96 78 96 82 84 84 74 78 66 60 66Z', '#C48F7C', 2.6), E(52, 79, 4, 5.500, C.ink, 0), E(68, 79, 4, 5.500, C.ink, 0), P('M37 92C32 84 32 78 36 72 40 78 42 86 45 91ZM83 92C88 84 88 78 84 72 80 78 78 86 75 91Z', C.white, 2.2), m === 'worried' ? L('M50 97q10-6 20 0', 2.4) : L('M48 95q12 7 24 0', 2.4), beastEyes(m, 45, 75, 53)),
};
const CAPS = [() => P('M34 52C34 34 46 30 60 30S86 34 86 52C74 42 46 42 34 52Z', C.white, 2.4), () => G(null, P('M34 38C40 24 80 22 88 34L98 40C76 46 50 46 32 44Z', C.moss, 2.6), P('M82 34C90 16 102 10 110 10 108 22 100 32 88 38Z', C.white, 2), L('M86 35Q96 22 107 13', 1.4)), () => G(null, P('M36 36C40 20 80 20 84 36 70 30 50 30 36 36Z', C.verm, 2.4), L('M60 24V14', 2.4), O(60, 12, 4, C.gold, 1.8)), () => G(null, P('M32 44C32 22 50 18 60 18S88 22 88 44C70 36 50 36 32 44Z', C.woodHi, 2.6), L('M60 18V38M44 23l4 16M76 23l-4 16', 1.6))];
export function masterHatG() { return G({ class: 'csn-masterhat' }, P('M36 40C34 18 44 4 62 0 82 2 88 20 86 40 70 34 52 34 36 40Z', C.verm, 2.8), F('M66 1C82 4 88 20 85 39 80 37 75 36 70 36 76 24 74 10 66 1Z', dark(C.verm, 0.4), { opacity: 0.7 }), P('M26 40C44 30 78 30 96 40 98 46 94 48 90 47 74 40 48 40 32 47 27 48 24 45 26 40Z', C.gold, 2.6), P('M48 27L62 8 76 27H69L62 18 55 27Z', C.goldHi, 2), P('M80 28C94 20 100 4 112 0 114 14 104 30 86 38Z', C.white, 2.2), L('M85 32Q98 20 109 5', 1.4)); }
export const masterHat = (o = {}) => make('hat', 110, 60, o, at(-8, 6, 1, masterHatG()));
// {mood:'calm'|'smug'|'worried'|'happy'|'angry', color, master, frame:false}
export function builder(seat, o = {}) {
  const c = pigment(o.color || [C.verm, C.ultraHi, C.gold, C.moss][seat % 4]), k = seat % 4, fr = 'M4 146V58C4 24 34 6 60 2 86 6 116 24 116 58V146Z';
  return make('builder', 120, 150, { ...o, state: o.mood || 'calm' }, o.halo && F(star(60, 78, 22, 96, 74), C.gold), o.frame !== false && G(null, P(fr, C.gold, 2.6), P('M10 144V60C10 30 38 13 60 9 82 13 110 30 110 60V144Z', light(c, 0.55), 2)), o.halo && G(null, O(60, 76, 52, C.gold, 2.6), O(60, 76, 45, C.goldHi, 1.4)), at(0, 24, 1, P('M10 122C12 100 34 92 60 92S108 100 110 122Z', c, 2.8), F('M78 94C100 100 108 108 109 121H86C88 110 86 100 78 94Z', dark(c, 0.35), { opacity: 0.7 }), P('M34 98Q60 116 86 98L82 90H38Z', light(c, 0.4), 2.2), HEADS[BUILDERS[k]](o.mood)), at(0, 24, 1, o.master ? at(0, -4, 1, masterHatG()) : CAPS[k]()), o.frame !== false && P(box(0, 140, 120, 10, k + 3, 0.7), C.gold, 2.4));
}
// Seat plaque for the right margin, 268 x 196. {player, master, done:true|false|null, note, mood, spotlight, amount}
export function plaque(o = {}) {
  const p = o.player || { seat: 0, name: '?', color: C.stone, shape: 'circle' }, c = pigment(p.color), tk = token(p, 34); tk.setAttribute('x', 123); tk.setAttribute('y', 22);
  return make('plaque', 268, 196, { ...o, cls: 'csn-plaque' + (o.spotlight ? ' is-spot' : '') + (o.master ? ' is-master' : '') }, F('M10 12H272V200H12Z', C.ink, { opacity: 0.22 }), o.spotlight && P(box(-4, -4, 276, 204, 6, 2), C.gold, 2.4), P(box(4, 4, 260, 188, p.seat + 3, 1.8), C.parchHi, 3), F('M6 6H20V190H6Z', c), L('M21 6V190', 2), L('M27 11H258V185H27Z', 1.2, c), builder(p.seat, { x: 29, y: 16, w: 88, color: p.color, master: o.master, mood: o.mood }), tk, emblem(p.seat, { x: 169, y: 23, size: 32, color: light(c, 0.35) }), o.done != null && lamp({ x: 209, y: 16, size: 40, lit: o.done }),
    T(127, 90, p.name, fit(p.name, 126, 30, 0.6), { anchor: 'start', font: DISPLAY, weight: 400 }), o.master && T(122, 117, 'Master Builder', 18, { anchor: 'start', fill: C.verm, font: DISPLAY, weight: 400 }), L('M34 143H254', 1.2, C.parchSh),
    o.note ? G({ class: 'csn-note' }, turn(-1.5, 144, 164, P(box(34, 146, 218, 36, 9, 1.2), C.parchDk, 2), O(42, 153, 2.600, C.verm, 1.2), T(144, 171, o.note, fit(o.note, 196, 20)))) : G({ opacity: 0.5 }, L('M56 164Q100 152 144 164T232 164', 1.8, c), [78, 122, 166, 210].map((x, i) => O(x, i % 2 ? 169 : 158, 3, c, 1.2))));
}
export function bishop(o = {}) {
  const m = o.mood || 'bored'; return make('bishop', 200, 230, { ...o, state: m }, P('M20 230C22 180 56 160 100 160S178 180 180 230Z', C.plum, 3), P('M76 164L88 230H112L124 164 100 178Z', C.gold, 2.6), [190, 208].map((y) => P(star(100, y, 4, 9, 3.500), C.verm, 1.6)), P('M62 100C54 140 70 172 100 178S146 140 138 100Z', C.white, 2.6), L('M72 132q4 24 16 34M128 132q-4 24-16 34M100 150v24M88 148l2 22M112 148l-2 22', 1.6),
    at(100, 106, 1, face({ rx: 34, ry: 36, eye: m === 'shocked' ? 'wide' : 'half', brow: m === 'angry' ? 'angry' : m === 'shocked' ? 'up' : 'worried', browColor: '#9A9386', browWeight: 6, mouth: m === 'pleased' ? 'smile' : m === 'shocked' ? 'open' : 'frown', nose: 'round', ears: false })), P('M64 86C54 50 74 16 100 2 126 16 146 50 136 86 116 74 84 74 64 86Z', C.white, 3), F('M108 8C130 26 144 54 136 85 130 81 124 79 118 78 126 54 122 28 108 8Z', C.parchDk), P('M94 8L100 4 106 8V76H94ZM62 78C84 66 116 66 138 78L136 88C114 76 86 76 64 88Z', C.gold, 2.4), P(star(100, 38, 4, 10, 4), C.verm, 1.8), [76, 124].map((x) => O(x, 58, 5, C.ultraHi, 1.8)),
    L('M176 230V92', 7), L('M176 230V92', 4, C.gold), P('M180 94C180 60 146 58 146 78 146 92 164 92 164 80L158 78C156 84 152 82 152 78 154 68 172 70 172 94Z', C.gold, 2.6), O(176, 166, 11, C.skin, 2.4));
}

// ---------------------------------------------------------------- the world
const SKY = [['#5F7DB0', '#8FA3C4', '#C3AEB8', '#EBB79C', '#F5D49B', '#F9E6B8'], ['#3C6CAF', '#5C8CC6', '#84ADD6', '#AECCDD', '#D3E0D6', '#EDE9CD'], ['#2E2A5C', '#5B3F74', '#94486B', '#CC5F4B', '#E68F45', '#F4C566']];
const skyAt = (t) => { const a = t < 0.5 ? 0 : 1, k = t < 0.5 ? t * 2 : t * 2 - 1; return SKY[a].map((c, i) => mix(c, SKY[a + 1][i], k)); };
const wave = (w, y, amp, len, ph, bottom) => { let d = `M0 ${r1(y + Math.sin(ph) * amp)}`; for (let x = 0; x < w; x += len) d += `Q${r1(x + len / 2)} ${r1(y + Math.sin(ph + (x + len / 2) / 47) * amp * 2)} ${r1(Math.min(w, x + len))} ${r1(y + Math.sin(ph + (x + len) / 60) * amp)}`; return d + `L${w} ${bottom}L0 ${bottom}Z`; };
function cloudG(x, y, s = 1, fill = C.white) { return at(x, y, s, P('M6 34C-6 34-6 18 6 18 4 4 24 0 30 10 38-4 60 0 60 14 72 8 84 18 78 28 88 28 88 36 80 36Z', fill, 2), L('M14 22q6-8 12 0-6 7-9 1M40 14q8-7 13 2-5 8-10 2M62 26q6-6 10 0', 1.5)); }
export function sun(o = {}) { return make('sun', 100, 100, o, P(star(50, 50, 14, 48, 31), C.gold, 2.2), P(star(50, 50, 14, 40, 30, -77), C.verm, 1.4), O(50, 50, 26, C.goldHi, 2.6), L('M40 46q4-4 8 0M54 46q4-4 8 0M51 46l-3 11 4 1M43 63q7 5 15 0', 2), [38, 64].map((x) => h('circle', { cx: x, cy: 57, r: 4, fill: C.vermHi, opacity: 0.7 }))); }
export function moon(o = {}) { return make('moon', 100, 100, o, O(50, 50, 40, C.goldHi, 2.8), F('M62 13A40 40 0 0 1 62 87C84 70 84 32 62 13Z', C.gold), L('M34 44q5 5 11 0M54 44q5 5 11 0M50 46l-4 13 5 1M42 69q8-4 16 0', 2.4), O(30, 62, 4, 'none', 1.4), O(66, 28, 3, 'none', 1.4)); }
const tree = (x, y, s, c) => at(x, y, s, P('M-2 0L-1-14H2L3 0Z', C.woodDk, 1.4), P('M0-40C-14-40-17-26-12-18-16-10 14-10 12-18 17-26 14-40 0-40Z', c, 1.8), F('M4-39C14-36 14-26 11-18 13-12 6-12 2-12 8-20 8-32 4-39Z', dark(c, 0.3), { opacity: 0.7 }), L('M-7-28q3-3 5 0M-3-20q3-3 5 0', 1.1));
function townG(x, y, s, lit) { const w = lit ? C.goldHi : C.ink, hs = (hx, hw, hh, c, rf) => G(null, P(`M${hx} 0V${-hh}H${hx + hw}V0Z`, c, 1.6), P(`M${hx - 3} ${-hh}L${hx + hw / 2} ${-hh - hw * 0.62} ${hx + hw + 3} ${-hh}Z`, rf, 1.6), F(`M${hx + hw / 2 - 2} ${-hh + 6}h4v6h-4Z`, w)); return at(x, y, s, hs(44, 14, 34, C.stoneHi, C.ultra), hs(0, 20, 16, C.white, C.verm), hs(17, 18, 22, '#E6C9A0', C.woodDk), hs(62, 22, 15, C.white, C.verm), hs(34, 16, 14, '#E6C9A0', C.verm), hs(80, 16, 20, C.stoneHi, C.woodDk), P('M-10 2V-8h5v3h5v-3h5v3h5v-3h5v3h5v-3h5v3h5v-3h5v3h5v-3h5v3h5v-3h5v3h5v-3h5v3h5v-3h5v3h5v-3h5V2Z', C.stone, 1.6), P('M46 2V-6Q51-12 56-6V2Z', C.ink, 1)); }
const tinyGoat = (x, y, s) => at(x, y, s, ORN.goat());
// Hills, town and sky. {vw, vh, ground (y of the building plot), plot (x), time 0 dawn to 1 evening, night}
export function landscape(o = {}) {
  const w = o.vw || 838, H = o.vh || 816, gy = o.ground || H - 56, plot = o.plot ?? 186, t = Math.max(0, Math.min(1, o.time ?? 0.3)), night = o.night, sky = night ? ['#141A35', '#1A2245', '#222B54', '#2C3661', '#39426E', '#4A4E78'] : skyAt(t), r = rng(21), hz = gy - 190, dim = night ? 0.62 : t > 0.6 ? (t - 0.6) * 0.75 : 0, hill = (c) => mix(c, night ? '#1C2340' : '#5B2F52', dim);
  const a = Math.PI * (0.94 - t * 0.88), sx = w * (0.07 + 0.85 * Math.pow(t, 1.6)), sy = hz - 20 - Math.sin(a) * (hz - 190), stars = night || t < 0.12 || t > 0.86;
  return make('landscape', w, H, { w, ...o }, F(`M0 0H${w}V${H}H0Z`, sky[0]), sky.slice(1).map((c, i) => F(wave(w, ((i + 0.75) * hz) / 5.2, 7, 70, i * 1.9, H), c)), sky.slice(1).map((c, i) => L(wave(w, ((i + 0.75) * hz) / 5.2, 7, 70, i * 1.9, H).split('L')[0], 1.3, '#FFF6DC', { opacity: 0.4 })),
    stars && Array.from({ length: 34 }, () => { const x = r() * w, y = r() * hz * 0.55; return F(star(x, y, 4, 3 + r() * 3.500, 1.3), C.goldHi); }), night ? moon({ x: w * 0.72, y: 60, size: 104 }) : sun({ x: r1(sx - 52), y: r1(sy - 52), size: 104 }),
    !o.noClouds && [[0.05, 0.13, 1.25], [0.6, 0.3, 0.95], [0.84, 0.16, 1.15], [0.36, 0.5, 0.8], [0.78, 0.6, 1]].map(([x, y, s], i) => G({ class: 'csn-cloud', 'data-i': i }, cloudG(x * w, y * hz, s, night ? '#59608C' : mix(C.white, sky[3], 0.25)))),
    P(wave(w, hz + 34, 15, 110, 0.6, H), hill('#8FA8A0'), 2), P(`M${w * 0.62} ${hz + 60}L${w * 0.71} ${hz - 34} ${w * 0.76} ${hz + 2} ${w * 0.83} ${hz - 58} ${w * 0.95} ${hz + 60}Z`, hill('#7C8FA3'), 2), F(`M${w * 0.83} ${hz - 58}L${w * 0.95} ${hz + 60}H${w * 0.86}Z`, hill('#5A6C84')), F(`M${w * 0.83} ${hz - 58}L${w * 0.807} ${hz - 34}l7-3 6 8 7-7 9 4Z`, hill(C.white)),
    P(wave(w, hz + 76, 20, 130, 2.4, H), hill('#A9B56B'), 2.2), L(`M${w * 0.52} ${hz + 80}q40 26 60 62M${w * 0.57} ${hz + 80}q44 26 66 58M${w * 0.62} ${hz + 82}q46 22 72 52M${w * 0.04} ${hz + 84}q-6 26-20 40M${w * 0.09} ${hz + 88}q-4 26-18 44`, 1.4, hill('#6E7F3C')),
    townG(w * 0.79, hz + 92, 1.15, night || t > 0.75), [[0.55, 96, 0.8], [0.6, 104, 0.95], [0.03, 104, 0.9], [0.73, 100, 0.8], [0.965, 108, 1]].map(([x, y, s]) => tree(x * w, hz + y, s, hill(C.moss))),
    P(wave(w, gy - 62, 14, 150, 4.2, H), hill('#83974A'), 2.4), Array.from({ length: 26 }, (_, i) => { const x = r() * w, y = gy - 34 + r() * 60; return L(`M${r1(x)} ${r1(y)}l-3-8M${r1(x)} ${r1(y)}v-10M${r1(x)} ${r1(y)}l4-7`, 1.3, hill('#4E6530')); }),
    tree(w * 0.93, gy - 18, 1.5, hill('#4F6E33')), tree(w * 0.985, gy + 4, 1.8, hill(C.moss)), tinyGoat(w * 0.83, gy - 46, 0.3), G({ transform: `translate(${w * 0.79} ${gy - 34}) scale(-.24 .24)` }, ORN.goat()),
    P(`M${plot - 230} ${H + 6}C${plot - 200} ${gy - 2} ${plot - 170} ${gy + 2} ${plot - 120} ${gy + 4}H${plot + 150}C${plot + 230} ${gy + 4} ${plot + 300} ${gy + 26} ${w + 10} ${gy + 20}V${H + 6}Z`, hill('#6C8240'), 2.8), L(`M${plot + 190} ${gy + 30}q30 10 80 8M${plot + 330} ${gy + 36}q40 6 90 0M${plot - 120} ${gy + 30}q-14 8-20 18`, 1.6, hill('#4E6530')), [[215, 40], [270, 24], [395, 30], [470, 42], [560, 30], [610, 44]].map(([x, y], i) => G(null, L(`M${plot + x} ${gy + y + 6}v-9`, 1.4, hill('#3E5226')), O(plot + x, gy + y - 5, 3.400, [C.white, C.vermHi, C.goldHi][i % 3], 1.2))));
}
// A climbing vine with ivy leaves, berries and gold leaf, from y0 to y1
function vineG(x, y0, y1, sway, seed) { const r = rng(seed), out = [], n = Math.round((y1 - y0) / 34); let d = `M${x} ${y0}`; for (let i = 0; i < n; i++) { const ya = y0 + i * 34, s = i % 2 ? -1 : 1, c = [C.ultra, C.moss, C.verm, C.moss, C.plum][Math.floor(r() * 5)], ex = x + s * (sway + 4), ey = ya + 13; d += `Q${x + s * sway * 0.9} ${ya + 17} ${x} ${ya + 34}`; out.push(L(`M${x + s * 2} ${ya + 8}Q${x + s * sway * 0.6} ${ya + 2} ${ex - s * 4} ${ey}`, 1.4, C.moss), r() < 0.72 ? G({ transform: `translate(${ex - s * 5} ${ey}) scale(${s} 1)` }, P('M0 0C-1-7 3-9 6-6 9-10 14-7 13-3 17-2 16 4 12 4 11 9 5 9 5 5 1 5-1 3 0 0Z', c, 1.2), L('M2 0L10-1', 0.9)) : G(null, O(ex, ey, 4, C.verm, 1.2), O(ex - s * 7, ey + 5, 3, C.verm, 1.1)), O(x - s * (sway * 0.7), ya + 24, 2.600, C.gold, 1)); } return G(null, L(d, 3.4, C.ink), L(d, 1.8, C.mossHi), out); }
export const vine = (o = {}) => make('vine', 44, o.vh || 400, o, vineG(22, 6, (o.vh || 400) - 6, 12, o.seed || 3));
export function snail(o = {}) { return make('snail', 120, 84, o, P('M10 78C2 78 4 68 14 68H76C88 66 86 50 90 40 92 32 104 32 108 40 112 52 104 78 86 80Z', '#D8C49A', 2.6), F('M14 74H80C96 72 104 58 106 44 110 60 102 77 86 79H12Z', '#B99F70'), O(48, 42, 30, C.verm, 3), P('M48 12A30 30 0 0 1 60 69.500 26 26 0 0 0 48 12Z', dark(C.verm, 0.35), 0, { opacity: 0.6 }), L('M48 42C44 36 54 32 57 40 60 52 40 58 34 44 28 26 54 16 66 32 74 48 62 64 46 64', 3), L('M26 32Q32 20 44 18', 3.500, C.vermHi), L('M94 36L88 20M102 34L104 17', 2.4), O(88, 18, 4, C.white, 1.8), O(104, 15, 4, C.white, 1.8), O(89, 18, 1.500, C.ink, 0), O(105, 15, 1.500, C.ink, 0), L('M100 50q4 2 7-1', 2), o.lance && G(null, P('M60 62L178 42 60 54Z', C.goldHi, 2.2), P('M66 50L74 68 80 52Z', C.ultra, 1.8)), o.telescope && turn(-30, 100, 20, P('M96 14H116V26H96ZM116 11H138V29H116Z', C.gold, 2.2)), o.hat && at(82, -10, 0.36, masterHatG())); }
// The snail that jousts and the goat that eats the lance
export function joust(o = {}) { return make('joust', 232, 104, o, L('M2 98Q60 92 116 98T230 97', 2.4, C.moss), snail({ x: 0, y: 16, size: 116, lance: true }), ornament('goat', { x: 142, y: 12, size: 88 }), L('M150 34l5 4M146 44h6M151 53l5-3', 1.8, C.gold), [22, 126, 214].map((x) => F(`M${x} 97l-3-8 4 5 2-8 2 8 4-5-3 8Z`, C.moss))); }
export function parchment(w = 1440, H = 848) { const r = rng(33); return G(null, F(`M0 0H${w}V${H}H0Z`, C.parch), Array.from({ length: 9 }, () => E(r1(r() * w), r1(r() * H), r1(50 + r() * 130), r1(30 + r() * 80), C.parchDk, 0, { opacity: 0.2, stroke: 'none' })), F(`${wob([[0, 0], [w, 0], [w, H], [0, H]], 3, 0)}${wob([[12, 11], [w - 13, 9], [w - 10, H - 12], [11, H - 9]], 8, 7)}`, C.parchDk, { 'fill-rule': 'evenodd', opacity: 0.8 }), F(`${wob([[0, 0], [w, 0], [w, H], [0, H]], 3, 0)}${wob([[4, 4], [w - 5, 3], [w - 4, H - 5], [4, H - 3]], 5, 5)}`, C.parchSh, { 'fill-rule': 'evenodd', opacity: 0.8 }), Array.from({ length: 130 }, () => h('circle', { cx: r1(r() * w), cy: r1(r() * H), r: r1(0.5 + r() * 1.3), fill: C.parchSh, opacity: 0.7 }))); }
function frameG(x, y, w, H) { return G({ class: 'csn-frame' }, P(`${box(x - 10, y - 10, w + 20, H + 20, 4, 1.4)}${box(x, y, w, H, 6, 1)}`, C.gold, 2.8, { 'fill-rule': 'evenodd' }), P(`${box(x - 5, y - 5, w + 10, H + 10, 4, 0.8)}${box(x - 1, y - 1, w + 2, H + 2, 6, 0.6)}`, C.ultra, 1.2, { 'fill-rule': 'evenodd' }), L(`M${x - 8} ${y + H}V${y - 8}H${x + w}`, 1.6, C.goldHi), [[x, y], [x + w, y], [x, y + H], [x + w, y + H]].map(([a, b]) => G(null, P(star(a, b, 4, 17, 9, 0), C.gold, 2.4), O(a, b, 7, C.verm, 1.8), O(a, b, 2.500, C.goldHi, 1)))); }
// The manuscript page behind every round. {time, night, picture:{x,y,w,h}, plain, foot:false}
export function page(o = {}) { const [W, H] = LAYOUT.stage, p = o.picture || LAYOUT.picture; return make('page', W, H, { w: W, ...o }, parchment(W, H), !o.plain && G(null, vineG(19, 14, H - 16, 11, 4), vineG(W - 11, 14, H - 16, 5, 9)), clip(`M${p.x} ${p.y}h${p.w}v${p.h}h${-p.w}Z`, landscape({ x: p.x, y: p.y, w: p.w, vw: p.w, vh: p.h, ground: p.y + p.h - 72, plot: (o.plot ?? LAYOUT.tower.x) - p.x, time: o.time, night: o.night })), frameG(p.x, p.y, p.w, p.h), !o.plain && o.foot !== false && joust({ x: 42, y: 728, size: 230 })); }

// ---------------------------------------------------------------- disaster and wonder
const CHIPS = [['M4 20L22 6 56 10 60 34 40 50 8 44Z', '#D29A79'], ['M6 10H54L58 40 34 48 4 38Z', '#D9CBAA'], ['M4 48V24C6 6 30 2 40 10L34 24C26 18 18 24 18 34V50Z', C.stoneHi], ['M8 14L54 4 60 18 14 30ZM10 32L30 28 26 48 8 46Z', C.woodHi], ['M10 6H50V20L44 24V44H16V24L10 20Z', C.stoneHi], ['M4 30L30 4 58 28 48 48 14 50Z', '#AFB3A6'], ['M8 40L16 8 30 26 44 6 56 40 30 50Z', C.ultraHi], ['M2 18L60 8 62 22 4 34Z', C.wood]];
export function debris(i = 0, o = {}) { const [d, c] = CHIPS[i % 8]; return make('debris', 64, 56, o, P(d, c, 2.8), clip(d, F('M34 0H64V56H26Z', dark(c, 0.3), { opacity: 0.6 }), hatch(36, 6, 26, 48, 8, i + 2)), i % 8 < 2 && L('M10 26l18-3M34 40l12-8', 1.3)); }
// The heap that never gets tidied up. {level 1 to 4}
export function rubble(o = {}) { const l = Math.max(1, Math.min(4, o.level || 1)), r = rng(17), out = [], ht = 30 + l * 17; for (let row = 0; row < l + 1; row++) for (let i = 0; i < 9 - row * 2; i++) { const x = 40 + row * 34 + i * 37 + r() * 10, y = 96 - row * 19 + r() * 7; out.push(turn(r1(r() * 60 - 30), x, y, debris(Math.floor(r() * 8), { x: x - 24, y: y - 20, size: 44 + r() * 14 }))); } return make('rubble', 400, 130, o, E(200, 122, 186, 8, C.ink, 0, { opacity: 0.25 }), P(`M20 122C40 ${110 - ht * 0.4} 120 ${116 - ht} 200 ${116 - ht}S360 ${110 - ht * 0.4} 382 122Z`, C.stoneDk, 2.6), out, turn(150, 306, 98, ornament('bell', { x: 284, y: 76, size: 44 })), F('M30 122q10-9 20 0ZM350 122q12-10 22 0Z', C.stone), !o.noBird && at(186, 88 - ht, 1.35, bird(0, 0))); }
export function dust(o = {}) { return make('dust', 420, 170, o, [[20, 70, 2.300], [220, 66, 2.200], [110, 14, 2.500], [60, 90, 1.900], [180, 92, 2.100], [290, 100, 1.500]].map(([x, y, s], i) => G({ class: 'csn-puff', 'data-i': i }, cloudG(x, y, s, i % 2 ? '#E9DDC2' : '#D6C6A2')))); }
// Gold light, and the hand of Somebody doing a bit of pointing. {vw, vh}
export function miracle(o = {}) { const w = o.vw || 838, H = o.vh || 816, g = id('mi'), cx = w / 2; return make('miracle', w, H, { w, ...o }, h('defs', null, h('radialGradient', { id: g, cx: 0.5, cy: 0.06, r: 0.95 }, h('stop', { offset: 0, 'stop-color': '#FFF4C4', 'stop-opacity': 0.98 }), h('stop', { offset: 0.5, 'stop-color': '#FFD973', 'stop-opacity': 0.6 }), h('stop', { offset: 1, 'stop-color': '#FFC24A', 'stop-opacity': 0.12 }))), G({ class: 'csn-rays' }, Array.from({ length: 13 }, (_, i) => { const a = ((i * 14 + 6) * Math.PI) / 180, b = ((i * 14 + 13) * Math.PI) / 180, R = H * 1.4; return F(`M${cx} 50L${r1(cx + Math.cos(a) * R)} ${r1(50 + Math.sin(a) * R)} ${r1(cx + Math.cos(b) * R)} ${r1(50 + Math.sin(b) * R)}Z`, `url(#${g})`); })),
    G({ class: 'csn-hand' }, P(`M${cx - 26} 56L${cx - 34} 118 ${cx + 34} 118 ${cx + 26} 56Z`, C.ultra, 2.8), P(box(cx - 38, 112, 76, 16, 4), C.gold, 2.4), P(`M${cx - 26} 128C${cx - 34} 150 ${cx - 30} 168 ${cx - 18} 176H${cx + 22}C${cx + 34} 164 ${cx + 34} 146 ${cx + 26} 128Z`, C.skin, 2.8), L(`M${cx - 6} 150v24M${cx + 8} 150v24`, 2), turn(8, cx, 160, trowel({ x: cx - 34, y: 152, size: 72 })), P(`M${cx - 28} 162C${cx - 20} 148 ${cx + 12} 150 ${cx + 16} 158 ${cx + 12} 168 ${cx - 10} 162 ${cx - 20} 172Z`, C.skin, 2.4)), [[-190, -8, 2.200], [20, -10, 2.200], [-110, 8, 2.600]].map(([x, y, s]) => cloudG(cx + x, y, s)), Array.from({ length: 22 }, (_, i) => { const r = rng(i + 40); return P(star(40 + r() * (w - 80), 190 + r() * (H - 260), 4, 6 + r() * 8, 2.500), C.goldHi, 1.3, { class: 'csn-spark' }); })); }

// ---------------------------------------------------------------- the inquest
LAYOUT.court = { docks: [{ x: 46, y: 176 }, { x: 246, y: 176 }, { x: 1024, y: 176 }, { x: 1224, y: 176 }], dock: { w: 170, h: 262 }, headline: { x: 390, y: 14, w: 660, h: 62 }, table: { x: 96, y: 498, w: 1248, h: 318 } };
export function courtroom(o = {}) {
  const [W, H] = LAYOUT.stage, g = id('cg'), r = rng(12), dk = '#262E55', glow = (x, y, q) => O(x, y, q, `url(#${g})`, 0, { class: 'csn-flameglow' });
  const stick = (x, y, s) => at(x, y, s, L('M0 0V250M-40 40Q-40 74 0 74T40 40M0 74V34', 7), L('M0 0V250M-40 40Q-40 74 0 74T40 40', 3.500, C.gold), P('M-34 250L0 232 34 250Z', C.gold, 2.4), [[-40, 38], [0, 0], [40, 38]].map(([a, b]) => G(null, P(`M${a - 11} ${b}h22l-4 9h-14Z`, C.gold, 2), P(`M${a - 6} ${b}v-30h12v30Z`, C.white, 2), P(`M${a} ${b - 32}c-8-5-3-14 1-23 4 8 8 18-1 23Z`, C.goldHi, 1.6, { class: 'csn-flame' }))));
  let bricks = ''; for (let j = 0; j < 13; j++) for (let i = 0; i < 24; i++) if (r() < 0.32) bricks += `M${i * 62 + (j % 2) * 30} ${j * 38 + 14}h44M${i * 62 + (j % 2) * 30} ${j * 38 + 14}v30`;
  return make('court', W, H, { w: W, ...o }, h('defs', null, h('radialGradient', { id: g }, h('stop', { offset: 0, 'stop-color': '#FFDF8A', 'stop-opacity': 0.75 }), h('stop', { offset: 0.45, 'stop-color': '#F2A93F', 'stop-opacity': 0.25 }), h('stop', { offset: 1, 'stop-color': '#F2A93F', 'stop-opacity': 0 }))), F(`M0 0H${W}V${H}H0Z`, C.night), L(bricks, 1.6, '#39426E'),
    [40, 240, 1018, 1218].map((x) => G(null, P(arch(x - 2, 90, 186, 380), dk, 3), P(arch(x + 8, 102, 166, 368), '#151B34', 2))), 
    P(arch(486, 66, 468, 430), '#39426E', 3.4), P(arch(502, 82, 436, 420), '#3E5C96', 2.6), clip(arch(502, 82, 436, 420), moon({ x: 780, y: 140, size: 86 }), Array.from({ length: 20 }, () => F(star(510 + r() * 420, 110 + r() * 260, 4, 5, 1.8), C.goldHi)), cloudG(560, 210, 1.2, '#7C8DB8'), cloudG(800, 280, 1.3, '#7C8DB8')), L('M720 84V480M502 270H938M611 160V470M829 160V470', 5),
    [[440, 60], [1000, 60]].map(([x, y]) => G(null, P(`M${x - 34} ${y}H${x + 34}V${y + 190}L${x} ${y + 160} ${x - 34} ${y + 190}Z`, C.verm, 2.6), F(`M${x + 12} ${y + 2}H${x + 33}V${y + 186}L${x + 12} ${y + 169}Z`, dark(C.verm, 0.4), { opacity: 0.6 }), P(`M${x - 42} ${y - 8}h84v10h-84Z`, C.gold, 2.2), at(x - 27, y + 48, 0.54, ORN.goat()))),
    bishop({ x: 616, y: 152, w: 208, mood: o.mood || 'bored' }), P('M548 498L560 366H880L892 498Z', C.wood, 3), F('M800 368H879L891 497H810Z', C.woodDk, { opacity: 0.6 }), P(box(540, 350, 360, 22, 6), C.woodHi, 3), [586, 690, 794].map((x) => P(arch(x, 388, 62, 104), C.woodDk, 2.2)), P(star(617, 442, 4, 18, 7), C.gold, 2), at(690, 412, 0.62, ORN.goat()), P(star(825, 442, 4, 18, 7), C.gold, 2), gavel({ x: 806, y: 296, size: 74 }), 
    P(`M0 470H540V500H0ZM900 470H${W}V500H900Z`, C.woodDk, 2.6), [[430, 0], [1010, 0]].map(([x]) => G(null, glow(x, 262, 190), stick(x, 262, 0.95))),
    P(`M0 ${H + 6}V520L${W} 520V${H + 6}Z`, '#5A3A22', 3), P(box(-10, 480, W + 20, 40, 8, 1.6), C.wood, 3.2), F(`M0 508H${W}V519H0Z`, C.woodDk, { opacity: 0.7 }), L('M0 580Q400 572 760 582T1440 576M0 660Q300 668 720 658T1440 664M0 750Q500 742 900 752T1440 746', 1.8, '#3C2615'), L('M60 490h120M330 498h180M640 490h90M960 497h160M1230 490h100', 1.4),
    candle({ x: 14, y: 552, w: 74, level: 0.7 }), candle({ x: 1352, y: 566, w: 74, level: 0.45 }));
}
// Open account book. {players:[4], rounds:[{round, sand:[bool x4]}], shown: rounds already poured}
export function ledger(o = {}) {
  const ps = o.players || [], rs = o.rounds || [], shown = o.shown ?? rs.length, W = 1040, H = 330, x0 = 262, cw = Math.min(110, 610 / Math.max(1, rs.length)), rh = 58;
  return make('ledger', W, H, o, F(`M14 18H${W + 10}V${H + 8}H14Z`, C.ink, { opacity: 0.35 }), P(box(2, 6, W - 4, H - 10, 5, 1.6), '#6B2A22', 3.4), P(`M16 18Q270 8 ${W / 2} 22Q770 8 ${W - 16} 18V${H - 18}Q770 ${H - 28} ${W / 2} ${H - 14}Q270 ${H - 28} 16 ${H - 18}Z`, C.parchHi, 2.6), L(`M${W / 2} 22V${H - 14}`, 1.3, C.parchSh), F(`M${W / 2 - 7} 21Q${W / 2 - 3} 20 ${W / 2} 22V${H - 14}L${W / 2 - 7} ${H - 17}Z`, C.parchDk, { opacity: 0.7 }), L(`M24 26V${H - 24}M30 26V${H - 25}M${W - 24} 26V${H - 24}M${W - 30} 26V${H - 25}`, 1, C.parchSh),
    T(40, 58, 'Who sent sand', 28, { anchor: 'start', font: DISPLAY, weight: 400, fill: C.verm }), rs.map((r, i) => T(x0 + cw * (i + 0.5), 57, String(r.round), 27, { font: DISPLAY, weight: 400 })), T(W - 78, 57, 'Total', 26, { font: DISPLAY, weight: 400 }), L(`M34 70Q${W / 2} 76 ${W - 34} 70`, 2.4, C.verm),
    ps.map((p, j) => { const y = 74 + j * rh, tk = token(p, 30); tk.setAttribute('x', 36); tk.setAttribute('y', y + 14); return G({ class: 'csn-ledgerrow', 'data-seat': j }, j > 0 && L(`M34 ${y + 2}H${W - 34}`, 1, C.parchSh), tk, T(78, y + 40, p.name, fit(p.name, 168, 30), { anchor: 'start', font: DISPLAY, weight: 400 }), rs.map((r, i) => i < shown && G({ class: 'csn-cell', 'data-round': r.round }, at(x0 + cw * (i + 0.5), y + 32, 1, r.sand[j] ? sandPile() : mortarDab()))), T(W - 78, y + 44, String(rs.slice(0, shown).filter((r) => r.sand[j]).length), 42, { font: DISPLAY, weight: 400, fill: C.verm })); }));
}
const sandPile = () => G({ class: 'csn-pour' }, P('M-30 20C-18 14-8-4 0-18 8-4 18 14 30 20Z', C.sand, 2.4), F('M0-18C8-4 18 14 30 20H8C10 8 6-6 0-18Z', C.sandDk), F('M-10 10h2.500v2.500h-2.500zM-3 0h2.500v2.500h-2.500zM2 12h2.500v2.500H2zM-18 15h2.500v2.500h-2.500z', C.woodDk));
const mortarDab = () => G(null, P('M-22 14C-24 2-10-2 0-1 12-3 24 4 22 14 10 19-12 19-22 14Z', '#CFD2CD', 2), L('M-12 7q5-4 10-3', 2, C.white));
export const pile = (kind, o = {}) => make('pile', 64, 46, o, at(32, 23, 1, kind === 'sand' ? sandPile() : mortarDab()));

// ---------------------------------------------------------------- cards
// The same small scenes as a miniature: a gold arch with patterned cloth behind, for phones that have nothing to ask
const CLOTH = { haggle: '#24405F', build: '#4A2C46', sacks: '#3B4626', inquest: '#3A2233', sealed: '#26305A', watch: '#26305A', important: '#24405F', needy: '#4A2C46', standback: '#33415A', breathe: '#2A2440', accuse: '#33431F', disappointed: '#26305A', emptypurse: '#33431F', deal: '#24405F', gain: '#33431F', loss: '#5A2620' };
export function miniature(name, o = {}) {
  const c = CLOTH[name] || C.night, inn = 'M20 226V104C22 62 88 40 150 22 212 40 278 62 280 104V226Z';
  return make('miniature', 300, 250, { ...o, cls: `csn-m-${name}` }, P('M9 234V102C10 48 84 28 150 6 216 28 290 48 291 102V234Z', C.gold, 3), P(inn, c, 2.6), clip(inn, diaper(20, 20, 260, 208, 26, light(c, 0.16), light(c, 0.34)), name === 'deal' ? G(null, ornament(o.kind, { x: 62, y: 78, size: 140 }), coin({ x: 176, y: 146, size: 72, value: o.amount })) : name === 'gain' || name === 'loss' ? G({ class: 'csn-drop' }, coin({ x: 86, y: 78, size: 128, value: '', sign: name === 'loss' ? '-' : null }), T(150, 158, o.text, 52, { weight: 900 })) : vignette(name, { ...o, x: 22, y: 48, w: 256, size: undefined, h: undefined, cls: undefined })), L('M14 220V104C16 58 84 38 134 20', 2.4, C.goldHi), P(box(2, 226, 296, 18, 6, 1), C.gold, 3), F('M160 237H295V243H158Z', C.goldDk, { opacity: 0.6 }), [22, 73, 124, 176, 227, 278].map((x, k) => O(x, 235, 4.2, k % 2 ? C.ultraHi : C.verm, 1.4)));
}
export const wrap = (str, max) => { const out = ['']; for (const w of String(str).split(' ')) { if ((out[out.length - 1] + ' ' + w).trim().length > max) out.push(w); else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim(); } return out; };
// Lines of about the same length, so that no word is left alone at the end
const even = (str, max) => { const n = wrap(str, max).length; for (let k = Math.ceil(str.length / n); k < max; k++) { const l = wrap(str, k); if (l.length <= n) return l; } return wrap(str, max); };
const longest = (l) => l.reduce((a, b) => (a.length > b.length ? a : b), '');
const cardFrame = (w, H, c) => G(null, F(`M9 10H${w + 5}V${H + 6}H9Z`, C.ink, { opacity: 0.3 }), P(`M14 3H${w - 14}Q${w - 3} 3 ${w - 3} 14V${H - 14}Q${w - 3} ${H - 3} ${w - 14} ${H - 3}H14Q3 ${H - 3} 3 ${H - 14}V14Q3 3 14 3Z`, C.gold, 3), P(box(11, 11, w - 22, H - 22, 5, 1), C.parchHi, 2), L(box(16, 16, w - 32, H - 32, 8, 0.8), 1.3, c));
// The secret card. {i 0 to 11, love:[2 kinds], loathe, line, whim, name}: the words come from the rules, not from here
export function patronCard(i, o = {}) {
  const p = PATRONS[i], c = p.bg === C.gold ? C.verm : p.bg, love = o.love || ['bell', 'goat'], ln = wrap(o.line || '', 15), wh = even(o.whim || '', 21), small = (k, x, m) => G(null, P(box(x, 246, 88, 88, x, 1), m === 'love' ? '#E3EBCB' : '#F3D3C2', 2), ornament(k, { x: x + 8, y: 248, size: 72 }), mark(m, { x: x + 56, y: 300, size: 40 }));
  return make('patroncard', 330, 470, o, cardFrame(330, 470, c), P(box(20, 20, 290, 46, 3, 1), c, 2), T(165, 52, o.name || p.name, fit(o.name || p.name, 268, 29, 0.52), { font: DISPLAY, weight: 400, fill: C.parchHi }), patron(i, { x: 24, y: 74, w: 134 }), ln.map((l, k) => T(238, 168 - (ln.length * 27) / 2 + k * 27, l, fit(longest(ln), 144, 21, 0.53), { italic: true, weight: 500 })),
    small(love[0], 24, 'love'), small(love[1], 121, 'love'), small(o.loathe || 'organ', 218, 'loathe'), T(116, 358, `${o.lovePay ?? 4} coins each`, 20, { fill: C.green }), T(262, 358, `costs ${o.loatheCost ?? 2}`, 20, { fill: C.red }), P(box(24, 370, 282, 76, 9, 1.2), C.parchDk, 2), wh.map((l, k) => T(136, 415 - (wh.length - 1) * 11.5 + k * 23, l, fit(longest(wh), 212, 21, 0.5), { weight: 600 })), coin({ x: 250, y: 383, size: 48, value: o.whimPay ?? 6 }));
}
export const cardBack = (o = {}) => make('cardback', 330, 470, o, cardFrame(330, 470, C.night), P(box(20, 20, 290, 430, 4, 1), C.night, 2.4), clip('M22 22H308V448H22Z', diaper(20, 20, 290, 430, 34, '#39426E', C.goldDk)), patron(0, { x: 65, y: 92, w: 200, hooded: true }), T(165, 372, 'Your Patron', 38, { font: DISPLAY, weight: 400, fill: C.goldHi }), T(165, 408, 'would rather not say', 21, { italic: true, weight: 500, fill: C.parch }));
// Payday whim, for the table. {text, paid:true|false|null, player}
export function whimCard(i, o = {}) { const c = PATRONS[i].bg, ln = even(o.text || '', 21); return make('whim', 460, 220, { ...o, state: o.paid == null ? 'asked' : o.paid ? 'paid' : 'unpaid' }, cardFrame(460, 220, c === C.gold ? C.verm : c), patron(i, { x: 22, y: 26, w: 144 }), ln.map((l, k) => T(308, 100 - (ln.length - 1) * 17 + k * 34, l, fit(longest(ln), 236, 28, 0.5), { font: DISPLAY, weight: 400 })), o.paid === true && G(null, coin({ x: 226, y: 146, size: 52, value: o.whimPay ?? 6 }), T(290, 182, 'It is so!', 28, { anchor: 'start', font: DISPLAY, weight: 400, fill: C.green })), o.paid === false && T(308, 182, 'Alas, no.', 30, { font: DISPLAY, weight: 400, fill: C.red })); }

// ---------------------------------------------------------------- phone
// Dark, quiet ground with the seat colour as a thin border. Stretch it over the whole phone.
export function phoneGround(o = {}) { const W = 390, H = 844, c = o.color || C.gold, r = rng(6), el = make('phone', W, H, o, F(`M0 0H${W}V${H}H0Z`, '#1D1712'), Array.from({ length: 60 }, () => h('circle', { cx: r1(r() * W), cy: r1(r() * H), r: r1(0.6 + r()), fill: '#3A2E22' })), L(box(7, 7, W - 14, H - 14, 4, 1.4), 3, c), L(box(13, 13, W - 26, H - 26, 7, 1), 1, '#6B5838'), [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]].map(([x, y, a, b]) => G({ class: b > 0 ? 'csn-vine-top' : 'csn-vine-foot', transform: `translate(${x} ${y}) scale(${a} ${b})` }, L('M14 74C34 62 20 40 40 38 62 36 60 18 78 14', 2, '#6B5838'), F('M24 56q12-8 16 2-8 8-16-2ZM50 34q2-14 14-12 0 12-14 12ZM28 38q-6-12 6-16 6 10-6 16Z', '#5A4A2E'), O(18, 18, 4, C.goldDk, 1)))); el.setAttribute('preserveAspectRatio', 'none'); return el; }
// Small scenes. name: haggle build sacks inquest sealed watch important needy standback breathe accuse disappointed emptypurse
export function vignette(name, o = {}) {
  const V = {
    haggle: () => G(null, ornament('goat', { x: 20, y: 36, size: 124 }), manicule({ x: 142, y: 86, size: 112, dir: 'left', color: '#C23B22' }), [[138, 134], [156, 126], [150, 146]].map(([x, y]) => coin({ x, y, size: 30 })), L('M4 162H252', 2.4, C.goldDk), L('M150 60q6-8 12 0t12 0M156 46q5-6 10 0', 2, C.gold)),
    build: () => G(null, at(128, 170, 0.52, storeyG({ index: 0, a: 'bell', b: 'goat' })), at(128, 78, 0.52, storeyG({ index: 1, a: 'organ', b: 'saint' })), L('M128 4V20M128 20L66 40M128 20L190 40', 3, C.goldDk), P('M4 0H252V8H4Z', C.wood, 2.4), L('M20 96v14l-5-5M20 110l5-5M236 96v14l-5-5M236 110l5-5', 2.4, C.verm), L('M4 172H252', 2.4, C.goldDk)),
    sacks: () => G(null, [0, 1, 2, 3].map((i) => sack({ x: 0 + i * 62, y: 76, size: 70, leaking: i === 2 })), L('M2 160H254', 2.4, C.goldDk), T(214, 58, '?', 44, { font: DISPLAY, weight: 400, fill: C.verm })),
    inquest: () => G(null, rubble({ x: 38, y: 88, size: 180, level: 3 }), [['right', 0, 30, C.ultra], ['left', 172, 34, C.verm], ['right', 6, 70, C.moss], ['left', 168, 76, C.plum]].map(([dir, x, y, color]) => manicule({ x, y, size: 82, dir, color }))),
    sealed: () => G({ opacity: 0.75 }, sack({ x: 78, y: 40, size: 104 }), L('M52 70q-6 18 0 36M204 70q6 18 0 36', 2.4, C.goldDk)),
    watch: () => G(null, snail({ x: 40, y: 60, size: 160, telescope: true }), P(star(222, 24, 4, 14, 5), C.goldHi, 1.8), P(star(196, 10, 4, 7, 3), C.goldHi, 1.4), P(star(244, 54, 4, 8, 3), C.goldHi, 1.4)),
    important: () => G(null, F(star(128, 70, 18, 82, 58), C.goldDk), masterHat({ x: 62, y: 28, size: 136 }), P('M52 106H204L190 124H66Z', C.verm, 2.6), P('M74 124H182V166H74Z', C.stone, 2.6), hatch(156, 126, 24, 40, 7), [60, 196].map((x) => O(x, 124, 6, C.gold, 1.8))),
    needy: () => G(null, builder(o.seat ?? 0, { x: 78, y: 0, w: 104, frame: false, mood: 'worried', color: o.color }), P('M80 118H180C178 148 162 160 130 160S82 148 80 118Z', C.wood, 2.8), E(130, 118, 50, 10, C.ink, 2.4), coin({ x: 116, y: 102, size: 26 })),
    standback: () => G(null, L('M150 6v20M180 0v26M210 10v16M166 38l6-10', 2.4, C.parchDk), turn(18, 180, 66, debris(0, { x: 142, y: 34, size: 80 })), snail({ x: 14, y: 82, size: 110 }), L('M116 74l10-10M122 88l14-4', 2.4, C.gold), L('M4 162H252', 2.4, C.goldDk)),
    breathe: () => G(null, sack({ x: 106, y: 44, size: 100, state: 'sealed' }), lantern({ x: 34, y: 34, w: 74 })),
    accuse: () => G(null, manicule({ x: 6, y: 54, size: 150, color: o.color }), at(152, 20, 0.96, ORN.goat()), L('M150 36l-9-9M142 54l-11-4', 2.6, C.gold)),
    disappointed: () => bishop({ x: 62, y: 4, w: 138 }),
    emptypurse: () => purse({ x: 64, y: 20, size: 130, open: true, empty: true }),
  };
  return make('vignette', 256, 176, { ...o, cls: `csn-v-${name}` }, (V[name] || V.watch)());
}
