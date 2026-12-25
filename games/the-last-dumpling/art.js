// Drawings for The Last Dumpling. Brush and ink over flat colour, lamp at the top left. See ART.md
import { h } from '/public/client.js';

export const PAL = { ink: '#1b1a24', night: '#0c2a33', teal: '#17454d', jade: '#2f7a74', amber: '#f2a93b', glow: '#ffd987', vermilion: '#d8412a', blood: '#94261d', dough: '#fbeccb', doughShade: '#e3bd86', wood: '#a65f30', woodDark: '#6d3820', bamboo: '#dcab58', bambooDark: '#a87430' };
const C = PAL, SEATS = ['#d8412a', '#2f7a74', '#e79a2c', '#5b6fb0'];
let n = 0; const uid = (s) => `tld-${s}-${++n}`;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const r1 = (x) => Math.round(x * 10) / 10;

// small helpers
const svg = (cls, w, hh, size, kids, more) => h('svg.tld.tld-' + cls, { viewBox: `0 0 ${w} ${hh}`, width: size, 'aria-hidden': 'true', ...more }, kids);
const G = (a, ...k) => h('g', a, ...k);
const at = (x, y, s, r, ...k) => h('g', { transform: `translate(${r1(x)} ${r1(y)}) rotate(${r || 0}) scale(${s})` }, ...k);
const P = (d, fill = 'none', a) => h('path', { d, fill, ...a });
const E = (cx, cy, rx, ry, fill, a) => h('ellipse', { cx, cy, rx, ry, fill, ...a });
const R = (x, y, width, height, fill, a) => h('rect', { x, y, width, height, fill, ...a });
const S = (d, stroke = C.ink, w = 4, a) => h('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...a });
// a flat shape with an ink line that swells on the shadow side
const K = (d, fill, w = 5, a) => [P(d, C.ink, { stroke: C.ink, 'stroke-width': w, 'stroke-linejoin': 'round', transform: `translate(${w * .3} ${w * .45})` }), P(d, fill, { stroke: C.ink, 'stroke-width': w * .62, 'stroke-linejoin': 'round', ...a })];
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
const clip = (id, d) => h('clipPath', { id }, P(d, '#000'));
const radial = (id, cx, cy, r, stops, a) => h('radialGradient', { id, cx, cy, r, ...a }, stops.map(([o, c, op = 1]) => h('stop', { offset: o, 'stop-color': c, 'stop-opacity': op })));

/* ---------- painted lettering: each letter is a few strokes of a flat brush ---------- */
const O = [[42, 2], [16, 14], [8, 50], [18, 88], [42, 98], [67, 86], [75, 50], [66, 13], [40, 2]];
const LETTERS = {
  A: [80, [[40, 0], [26, 50], [7, 99]], [[39, 1], [55, 50], [74, 99]], [[19, 67], [62, 65]]],
  B: [68, [[13, 1], [12, 99]], [[8, 6], [44, 5], [54, 25], [42, 44], [16, 48]], [[16, 48], [50, 50], [62, 72], [48, 94], [8, 95]]],
  C: [72, [[66, 20], [50, 4], [24, 11], [9, 49], [22, 88], [46, 97], [68, 82]]],
  D: [78, [[15, 1], [14, 99]], [[6, 6], [44, 9], [70, 46], [52, 87], [6, 95]]],
  E: [62, [[14, 1], [13, 99]], [[12, 7], [57, 4]], [[12, 49], [49, 47]], [[12, 94], [59, 92]]],
  F: [58, [[14, 1], [13, 99]], [[12, 7], [55, 4]], [[12, 49], [48, 47]]],
  G: [80, [[69, 20], [50, 4], [24, 11], [9, 49], [22, 88], [46, 97], [68, 84]], [[68, 54], [67, 99]], [[44, 57], [74, 55]]],
  H: [76, [[13, 1], [12, 99]], [[63, 0], [64, 100]], [[13, 50], [63, 47]]],
  I: [28, [[14, 0], [14, 99]]],
  J: [56, [[42, 0], [43, 68], [30, 94], [6, 86]]],
  K: [72, [[13, 1], [12, 99]], [[62, 2], [38, 34], [15, 56]], [[28, 44], [46, 70], [68, 98]]],
  L: [60, [[14, 0], [13, 99]], [[10, 94], [57, 91]]],
  M: [98, [[20, 2], [16, 50], [9, 99]], [[20, 2], [49, 72]], [[78, 1], [49, 72]], [[78, 1], [83, 50], [89, 99]]],
  N: [78, [[14, 1], [13, 99]], [[14, 2], [64, 97]], [[64, 0], [64, 99]]],
  O: [83, O], P: [66, [[14, 1], [13, 99]], [[8, 6], [46, 6], [58, 29], [44, 53], [14, 57]]],
  Q: [83, O, [[46, 70], [60, 88], [78, 104]]],
  R: [70, [[14, 1], [13, 99]], [[8, 6], [46, 6], [57, 28], [44, 49], [14, 53]], [[32, 53], [48, 76], [66, 99]]],
  S: [64, [[56, 16], [38, 3], [15, 12], [14, 35], [40, 51], [55, 71], [42, 95], [20, 97], [6, 83]]],
  T: [68, [[3, 7], [65, 4]], [[35, 5], [34, 99]]],
  U: [76, [[13, 0], [12, 60], [22, 91], [40, 97], [57, 88], [64, 58], [63, 0]]],
  V: [74, [[7, 1], [20, 50], [36, 98]], [[67, 0], [53, 50], [37, 98]]],
  W: [104, [[7, 1], [17, 50], [30, 98]], [[52, 16], [30, 98]], [[52, 16], [73, 98]], [[96, 0], [86, 50], [73, 98]]],
  X: [72, [[8, 1], [64, 99]], [[63, 1], [8, 99]]], Y: [70, [[6, 1], [35, 50]], [[64, 0], [35, 50], [33, 99]]],
  Z: [66, [[7, 7], [58, 5]], [[56, 6], [9, 94]], [[7, 95], [61, 92]]],
  0: [72, [[36, 2], [14, 15], [8, 50], [15, 86], [36, 98], [57, 85], [64, 50], [57, 14], [34, 2]]],
  1: [44, [[6, 24], [27, 4]], [[27, 1], [26, 99]]],
  2: [66, [[9, 26], [22, 6], [44, 6], [54, 26], [42, 54], [9, 93]], [[8, 95], [60, 92]]],
  3: [64, [[8, 15], [28, 3], [50, 12], [48, 35], [24, 46]], [[24, 46], [52, 54], [56, 78], [36, 97], [7, 86]]],
  4: [72, [[46, 1], [28, 38], [7, 69]], [[6, 69], [67, 66]], [[50, 34], [49, 100]]],
  5: [64, [[14, 5], [56, 3]], [[14, 5], [12, 45]], [[12, 45], [38, 38], [56, 60], [46, 90], [24, 97], [6, 87]]],
  6: [68, [[54, 6], [28, 20], [9, 58], [18, 90], [38, 97], [58, 82], [54, 56], [34, 48], [13, 62]]],
  7: [62, [[5, 7], [57, 5]], [[55, 5], [36, 46], [25, 99]]],
  8: [68, [[34, 48], [14, 33], [17, 9], [36, 3], [54, 11], [53, 32], [34, 48], [10, 66], [13, 91], [35, 98], [57, 89], [57, 65], [33, 47]]],
  9: [68, [[55, 38], [36, 51], [15, 43], [11, 20], [30, 3], [52, 12], [57, 42], [44, 78], [20, 98]]],
  '!': [28, [[15, 0], [13, 66]], [[13, 91], [14, 97]]], '?': [60, [[8, 20], [24, 4], [46, 9], [48, 30], [31, 46], [28, 66]], [[27, 91], [28, 97]]],
  "'": [22, [[13, 0], [9, 24]]], '.': [26, [[12, 91], [13, 97]]], ',': [26, [[14, 90], [8, 110]]], '-': [46, [[7, 53], [39, 50]]], ' ': [36],
};
function stroke(pts, w) {
  const q = [], at2 = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 8; k++) {
    const t = k / 8, [a, b, c, d] = [at2(i - 1), at2(i), at2(i + 1), at2(i + 2)];
    q.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  q.push(pts[pts.length - 1]);
  const L = [], Q = [];
  q.forEach((p, i) => {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = i / (q.length - 1);
    const ww = w / 2 * (.7 + .3 * Math.abs(dy / l)) * (1.12 - .3 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * .6 - .1 * t), s = i === 0 ? -2 : i === q.length - 1 ? 2 : 0;
    L.push([p[0] - dy / l * ww + s * dx / l, p[1] + dx / l * ww + s * dy / l]); Q.unshift([p[0] + dy / l * ww - s * dx / l, p[1] - dx / l * ww - s * dy / l]);
  });
  return 'M' + [...L, ...Q].map((p) => r1(p[0]) + ' ' + r1(p[1])).join('L') + 'z';
}
// returns {w, items:[{d,x,mid}]}: letter shapes 100 high, narrowed by sx
function letters(text, sx = 1, weight = 21, gap = 7) {
  let x = 0; const items = [];
  for (const ch of String(text).toUpperCase()) {
    const [w, ...ss] = LETTERS[ch] || LETTERS[' '];
    items.push({ x, mid: x + w * sx / 2, d: ss.map((s) => stroke(s.map(([a, b]) => [a * sx, b]), weight)).join('') }); x += w * sx + gap;
  }
  return { w: Math.max(1, x - gap), items };
}
const paint = (L, { fill = C.dough, edge = C.ink, ew = 11, drop = null, place } = {}) => {
  const g = (f, a, dx = 0, dy = 0) => L.items.map((i, k) => P(i.d, f, { ...a, transform: (place ? place(i, k) + ' ' : '') + `translate(${r1((place ? -i.mid + i.x : i.x) + dx)} ${r1((place ? 0 : (k % 3 - 1) * 1.4) + dy)})` }));
  const line = (c, w) => ({ stroke: c, 'stroke-width': w, 'stroke-linejoin': 'round' });
  return [drop && g(drop, line(drop, ew), 4, 8), edge && g(edge, line(edge, ew)), g(fill, line(fill, 2))];
};
export function brushText(text, { height = 80, fill = C.dough, edge = C.ink, stretch = 1, weight = 21, drop = null } = {}) {
  const L = letters(text, stretch, weight), w = r1(L.w + 24);
  return h('svg.tld.tld-text', { viewBox: `-12 -14 ${w} 132`, height, width: r1(height * w / 132), role: 'img', 'aria-label': text }, paint(L, { fill, edge, drop }));
}
// words centred on cx, letters tilting along a gentle arch
const arch = (text, cx, y, hh, { sx = 1, weight = 21, gap = 7, bend = 0, ...o } = {}) => {
  const L = letters(text, sx, weight, gap), s = hh / 100;
  return paint(L, { ...o, place: (i) => { const u = i.mid - L.w / 2, v = u / (L.w / 2); return `translate(${r1(cx + u * s)} ${r1(y + bend * v * v)}) rotate(${r1(Math.atan(2 * bend * v / (L.w / 2 * s)) * 57)}) scale(${r1(s * 100) / 100})`; } });
};

/* ---------- dumplings ---------- */
const SHAPE = [
  { d: 'M9 78C5 58 18 46 24 36C27 27 36 30 38 24C43 16 50 22 54 15C60 8 67 15 71 18C79 15 83 24 88 27C96 29 97 38 102 45C113 54 117 66 111 80C105 99 85 103 60 103C34 103 13 98 9 78z', pl: 'M27 39Q35 41 39 52M40 27Q47 32 49 45M56 18Q60 27 60 41M73 21Q73 31 70 44M89 30Q85 38 80 49' },
  { d: 'M12 74C12 52 30 44 46 34C50 29 44 22 40 15C45 7 53 14 58 9C64 3 70 11 78 9C82 16 74 25 75 33C92 44 109 53 109 75C109 97 87 104 60 104C34 104 12 97 12 74z', pl: 'M47 33Q60 39 75 33M49 38Q40 44 33 52M57 38Q55 46 50 52M65 38Q69 46 72 52M73 37Q82 43 90 51' },
  { d: 'M8 60C2 45 12 34 20 42C26 47 31 43 38 36C46 25 54 23 61 23C69 23 77 27 84 37C90 44 96 46 101 41C110 34 118 46 112 60C106 70 112 78 104 90C96 102 80 103 60 103C40 103 24 102 16 90C8 78 14 70 8 60z', pl: 'M18 53Q32 58 46 39M102 53Q88 57 76 39M53 27Q60 34 68 27' },
];
function dump(v = 0, state = 'worried') {
  const s = SHAPE[v % 3], id = uid('dm'), ex = [15, 17, 14, 16][v % 4], er = [5.6, 6.6, 5, 6][(v >> 1) % 4], ey = 68 + (v % 2) * 2, look = [2, -2, 0, 2, -1][v % 5], ink = C.ink;
  const eye = (x, rr) => [E(x, ey, rr + 3.2, rr + 4, '#fffaf0', { stroke: ink, 'stroke-width': 2.4 }), E(x + look, ey - 1.5, rr * .56, rr * .66, ink), E(x + look - 1.2, ey - 3.4, 1.4, 1.4, '#fff')];
  const L = 60 - ex, Rr = 60 + ex, m = v % 6;
  const mouths = [S('M51 88q4-5 8 0t9-1', ink, 3), E(60, 88, 4, 4.6, C.blood, { stroke: ink, 'stroke-width': 2.4 }), S('M51 91Q60 82 69 91', ink, 3), [R(49, 83, 22, 9, '#fffaf0', { rx: 4, stroke: ink, 'stroke-width': 2.4 }), S('M56 83v9M63.500 83v9', ink, 1.6)], S('M54 90Q62 84 70 88', ink, 3), S('M50 86l5 4 5-4 5 4 5-4', ink, 2.8)];
  const brow = [6, 4, 8][v % 3];
  const face = state === 'happy' ? [S(`M${L - 7} ${ey + 1}q7-9 14 0M${Rr - 7} ${ey + 1}q7-9 14 0`, ink, 3.6), P('M49 82Q60 86 71 82Q69 95 60 95Q51 95 49 82z', C.blood, { stroke: ink, 'stroke-width': 2.6 }), E(60, 91.5, 5, 2.6, '#ee8d78')]
    : state === 'bitten' ? [S(`M${L - 5} ${ey - 5}l10 10m0-10l-10 10M${Rr - 5} ${ey - 5}l10 10m0-10l-10 10`, ink, 3.4), S('M50 89q5-6 10 0t10 0', ink, 3)]
      : [eye(L, state === 'scared' ? 8.5 : er), eye(Rr, state === 'scared' ? 8.5 : er * (v % 4 === 3 ? 1.3 : 1)),
        S(`M${L - 9} ${ey - 11 + (state === 'scared' ? -3 : 0)}q6 ${-1} 13 ${-brow}M${Rr + 9} ${ey - 11 + (state === 'scared' ? -3 : 0)}q-6 -1 -13 ${-brow}`, ink, 3.4),
        state === 'scared' ? P('M52 95C50 82 70 82 68 95Q60 99 52 95z', C.blood, { stroke: ink, 'stroke-width': 2.6 }) : mouths[m],
        (state === 'scared' || v % 4 === 1) && P('M97 50q8 10 1 14q-8-3-1-14z', '#a9dede', { stroke: ink, 'stroke-width': 2 })];
  const bite = 'M130 -4C80 6 82 34 95 42C93 46 93 50 96 54C90 60 94 70 102 70C104 78 114 80 130 80z';
  return G(state === 'bitten' ? { mask: `url(#${id}m)` } : null, h('defs', null, clip(id, s.d), state === 'bitten' && h('mask', { id: id + 'm', maskUnits: 'userSpaceOnUse', x: -10, y: -10, width: 140, height: 132 }, R(-10, -10, 140, 132, '#fff'), P(bite, '#000'))), K(s.d, C.dough, 5.5),
    G({ 'clip-path': `url(#${id})` }, P('M120 40C104 60 108 88 70 95C44 99 24 95 8 84V112H124z', C.doughShade), P('M14 72C15 56 28 52 36 44C28 60 22 66 22 80z', '#fffaf0'), E(L - 11, 82, 7, 4.5, '#ee9a78', { opacity: .75 }), E(Rr + 11, 82, 7, 4.5, '#ee9a78', { opacity: .75 })),
    S(s.pl, '#8d5a35', 2.8), face,
    state === 'bitten' && G({ 'clip-path': `url(#${id})` }, S(bite, C.ink, 7)));
}
export const dumpling = ({ size, variant = 0, state = 'worried' } = {}) => svg('dumpling', 120, 112, size, dump(variant, state));

/* ---------- steamer ---------- */
const SPOT = [[260, 254], [172, 254], [348, 254], [216, 210], [304, 210], [214, 298], [306, 298], [260, 166], [126, 212], [394, 212], [178, 168], [342, 168]];
export const spots = (k) => SPOT.slice(0, Math.max(0, Math.min(12, k))).map(([x, y]) => ({ x, y }));
function lidArt() {
  const id = uid('ld'), d = 'M28 222C30 112 142 58 260 58C378 58 490 112 492 222C492 292 388 346 260 346C132 346 28 292 28 222z', w = [];
  for (let i = -9; i < 20; i++) w.push(`M${i * 34 - 60} 40Q${i * 34 + 60} 190 ${i * 34 + 190} 360M${i * 34 + 190} 40Q${i * 34 + 60} 190 ${i * 34 - 60} 360`);
  return G({ class: 'tld-lid' }, h('defs', null, clip(id, d)), K(d, C.bamboo, 7),
    G({ 'clip-path': `url(#${id})` }, S(w.join(''), C.bambooDark, 4, { opacity: .55 }), P('M500 120C470 250 380 316 200 330L240 380H520z', '#7c4a22', { opacity: .42 }), P('M52 190C70 116 160 78 240 74C160 96 100 134 82 206z', '#fff0b4', { opacity: .55 }),
      S('M28 240C50 300 150 330 260 330C370 330 470 300 492 240', C.ink, 24), S('M28 240C50 300 150 330 260 330C370 330 470 300 492 240', '#e9bf6d', 17), S('M34 236C56 292 150 322 260 322C330 322 400 310 440 288', '#fff0b4', 4, { opacity: .8 })),
    [70, 150, 260, 370, 450].map((x, i) => S(`M${x} ${[270, 306, 322, 306, 270][i]}l${(i - 2) * -2} 18`, C.vermilion, 8)),
    E(260, 116, 74, 25, '#7c4a22', { opacity: .3 }), S('M222 108C216 52 304 52 298 108', C.ink, 23), S('M222 108C216 52 304 52 298 108', C.bamboo, 14),
    K('M254 82C230 62 214 74 222 90C230 100 246 94 256 86C270 98 290 100 296 88C302 70 280 64 262 82z', C.vermilion, 4.5), K('M250 86L238 118L250 114L258 122L264 88z', C.vermilion, 4), S('M228 80q8-4 14 2', '#f58a6a', 3));
}
function basket(state, count, face) {
  const id = uid('bk'), wall = 'M36 222C36 290 136 338 260 338C384 338 484 290 484 222V312C484 380 384 428 260 428C136 428 36 380 36 312z', rim = ell(260, 222, 224, 118), inn = ell(260, 222, 200, 98);
  const list = spots(count).map((p, i) => ({ ...p, i })).sort((a, b) => a.y - b.y), sl = []; for (let x = 40; x < 480; x += 26) sl.push(`M${x} 110V340`);
  const st = []; for (let i = 0; i < 9; i++) { const u = (i - 4) / 4.4; st.push(`M${r1(260 + u * 222)} ${r1(336 - 118 * (1 - Math.sqrt(1 - u * u)) + 28)}v26`); }
  return [E(284, 384, 246, 52, '#000', { opacity: .3 }), h('defs', null, clip(id, wall), clip(id + 'i', inn)), K(wall, C.bamboo, 7),
    G({ 'clip-path': `url(#${id})` }, P('M484 200V440H260C400 420 440 330 440 270z', '#7c4a22', { opacity: .5 }), S('M36 252C36 320 136 368 260 368C384 368 484 320 484 252M36 284C36 352 136 400 260 400C384 400 484 352 484 284', C.bambooDark, 4), P('M60 270C70 300 110 330 150 342V400C110 390 74 366 60 340z', '#fff0b4', { opacity: .4 })),
    S(st.join(''), C.ink, 12), S(st.join(''), C.vermilion, 7),
    K(rim, '#e9bf6d', 6), P(inn, '#54301c', { stroke: C.ink, 'stroke-width': 4 }),
    G({ 'clip-path': `url(#${id}i)` }, S(sl.join(''), '#7c4a22', 15), P(ell(260, 240, 186, 86), '#f3dfb0'), S('M88 262C150 322 370 322 432 262', '#d8ba7c', 5), P('M60 222C60 160 150 124 260 124C370 124 460 160 460 222C440 170 350 148 260 148C170 148 80 170 60 222z', '#2a1712', { opacity: .55 }),
      state === 'open' && !count && [E(280, 244, 9, 4, C.doughShade), E(230, 262, 5, 3, C.doughShade), E(330, 226, 4, 3, C.doughShade)]),
    S('M52 200C74 148 160 116 250 113', '#fff6d0', 5, { opacity: .85 }),
    state === 'open' && list.map((p) => G({ class: 'tld-in', 'data-i': p.i, style: { '--i': p.i } }, E(p.x + 5, p.y + 26, 40, 14, '#5a3118', { opacity: .4 }), at(p.x - 42, p.y - 45, .7, 0, dump(p.i, face)))),
    state !== 'open' && [E(260, 222, 200, 98, '#140d10'), state === 'peek' && [[88, 212], [140, 252], [218, 282]].map(([x, y]) => [0, 30].map((d) => [E(x + d, y, 9, 11, '#fffaf0'), E(x + d + 2, y - 3, 4.5, 5.5, C.ink)]))]];
}
export const lid = ({ size } = {}) => svg('lidonly', 520, 440, size, lidArt(), { overflow: 'visible' });
export const steamer = ({ size, state = 'closed', count = 0, face = 'worried' } = {}) => svg('steamer', 520, 440, size, [basket(state, state === 'open' ? count : 0, face), state === 'closed' && lidArt(), state === 'peek' && at(131, -131, 1, 14, lidArt())], { overflow: 'visible' });

/* ---------- hands: four people, four sleeves ---------- */
const SKIN = [['#f0b98d', '#c98259'], ['#8a5236', '#623523'], ['#d99a68', '#ad6b40'], ['#f7cfae', '#d79b78']];
const FING = [[91, 34, 83], [118, 18, 116], [146, 28, 149], [172, 56, 183]]; // base x, tip y, tip x
function handArt(v = 0, state = 'hover', count = 0, color) {
  const [sk, sh] = SKIN[v % 4], slim = v % 4 === 1 || v % 4 === 3, w = slim ? 25 : 29, id = uid('hd'), col = color || SEATS[v % 4], up = state === 'show' ? Math.max(0, Math.min(5, count)) : 0;
  const nail = [ '#fbdcc4', C.vermilion, '#f3cfa8', '#fdeee2'][v % 4];
  const finger = (x1, y1, x2, y2, ww) => { const d = `M${x1} ${y1}L${x2} ${y2}`, a = Math.atan2(x2 - x1, y1 - y2) * 57.3; return [S(d, C.ink, ww + 8, { transform: 'translate(1.500 2)' }), S(d, sk, ww), S(`M${x1 + ww * .3} ${y1}L${x2 + ww * .3} ${y2 + 4}`, sh, ww * .28, { opacity: .55 }), at(x2, y2, 1, a, R(-ww * .28, -ww * .4, ww * .56, ww * .66, nail, { rx: ww * .26, stroke: C.ink, 'stroke-width': 2 }), S(`M-6 ${ww * 1.55}q6 4 12 0`, sh, 2.6))]; };
  const palm = 'M74 158C74 130 96 120 130 120C168 120 188 134 188 162C190 196 180 224 168 252H92C82 224 74 196 74 158z';
  const sleeve = 'M70 262C96 250 164 250 192 262L206 392H54z', cuff = v % 4 === 2 ? 'M60 250C94 236 168 236 202 250L204 286C170 274 92 274 58 286z' : 'M62 252C96 238 166 238 200 252L203 280C168 266 94 266 59 280z';
  const body = [];
  if (up === 5) body.push(finger(98, 208, 34, 132, w + 3)); else body.push(P('M86 214C62 206 58 172 74 158C88 156 100 180 104 206z', sk, { stroke: C.ink, 'stroke-width': 5 }));
  FING.forEach(([bx, ty, tx], i) => { if (i < up) body.push(finger(bx, 150, tx, ty, w)); });
  body.push(K(palm, sk, 6), h('defs', null, clip(id, palm), clip(id + 's', sleeve)), G({ 'clip-path': `url(#${id})` }, P('M200 120C176 150 176 210 150 262H210z', sh, { opacity: .6 })));
  FING.forEach(([bx], i) => body.push(i < up ? [S(`M${bx - 13} ${132}V158M${bx + 13} 132V158`, sk, 7), S(`M${bx - 7} 158q7 5 14 0`, sh, 3)] : [P(`M${bx - w / 2} 150V${128 + (i === 3 ? 8 : 0)}q${w / 2} -26 ${w} 0V150q${-w / 2} 14 ${-w} 0z`, sk, { stroke: C.ink, 'stroke-width': 4, 'stroke-linejoin': 'round' }), S(`M${bx - 6} ${122 + (i === 3 ? 7 : 0)}q6-5 12 0`, sh, 3)]));
  if (up !== 5) body.push(S('M84 212q14-6 18-22', sh, 4));
  const extra = [
    [S('M112 200l5 9M124 194l4 10M138 198l3 10M126 214l4 9', C.ink, 2.4), at(146, 176, 1, 24, R(-17, -7, 34, 14, '#f6d9a8', { rx: 6, stroke: C.ink, 'stroke-width': 2.6 }), R(-6, -7, 12, 14, '#e7b878'))],
    [S('M74 236C100 226 160 226 186 236', C.ink, 11), S('M74 236C100 226 160 226 186 236', C.amber, 6), S('M76 224C100 215 160 215 184 224', C.ink, 9), S('M76 224C100 215 160 215 184 224', C.jade, 5)],
    [S(`M104 168q13 6 27 0`, C.ink, 9), S('M104 168q13 6 27 0', C.glow, 5)],
    [S('M78 232C104 222 156 222 182 232', C.ink, 18), S('M78 232C104 222 156 222 182 232', '#7a3d25', 12), E(130, 226, 18, 15, '#fffaf0', { stroke: C.ink, 'stroke-width': 4 }), S('M130 226V217M130 226h7', C.ink, 2.8)],
  ][v % 4];
  const pat = [
    [66, 92, 118, 144, 170, 194].map((x) => S(`M${x} 250L${x + (x - 130) * .13} 392`, '#fbeccb', 7, { opacity: .8 })),
    [[86, 300], [130, 292], [174, 300], [104, 336], [156, 336], [84, 370], [130, 374], [178, 370]].map(([x, y]) => E(x, y, 7, 7, '#fbeccb', { opacity: .85 })),
    [300, 324, 348, 372].map((y) => S(`M50 ${y}l13 10 13-10 13 10 13-10 13 10 13-10 13 10 13-10 13 10 13-10 13 10 13-10`, '#fbeccb', 5, { opacity: .6 })),
    [S('M130 280V392M50 326H210M50 366H210M92 280V392M168 280V392', '#fbeccb', 4, { opacity: .5 })],
  ][v % 4];
  const arm = [K(sleeve, col, 6), G({ 'clip-path': `url(#${id}s)` }, pat, P('M176 250L210 392H160z', C.ink, { opacity: .25 })), K(cuff, v % 4 === 0 ? '#fbeccb' : col, 6), v % 4 === 2 && [S('M72 252v22M88 248v23M104 245v23M120 244v23M136 244v23M152 245v23M168 247v23M184 250v23', C.ink, 3, { opacity: .45 }), S('M202 282q16 6 10 20q-8 10 6 20', col, 4)], v % 4 === 3 && E(184, 264, 6, 6, C.glow, { stroke: C.ink, 'stroke-width': 3 })];
  const stick = (x1, x2) => [S(`M${x1} 210L${x2} 8`, C.ink, 14), S(`M${x1} 210L${x2} 8`, C.vermilion, 8), S(`M${x2 + (x1 - x2) * .3} 69L${x2} 8`, C.dough, 8), S(`M${x1 - (x1 - x2) * .4 - 2} 130L${x2 + (x1 - x2) * .34 - 2} 78`, '#f58a6a', 2)];
  return G(null, P('M84 128C120 108 190 118 206 156L222 392H84z', '#000', { opacity: .25, transform: 'translate(12 14)' }), state === 'hover' && [stick(120, 92), stick(142, 146)], arm, body, extra);
}
export const hand = ({ size, variant = 0, state = 'hover', count = 0, color } = {}) => svg('hand', 260, 380, size, handArt(variant, state, count, color));

/* ---------- bowl, dog, steam, sign, hat ---------- */
function bowlArt(count = 0, col = C.jade, v = 0) {
  const id = uid('bw'), d = 'M12 82C14 124 48 152 72 156H128C152 152 186 124 188 82z', pos = [[], [[100, 62]], [[72, 64], [128, 64]], [[70, 68], [130, 68], [100, 42]], [[66, 66], [134, 66], [100, 72], [100, 38]], [[62, 66], [138, 66], [78, 40], [122, 40], [100, 72]]][Math.max(0, Math.min(5, count))];
  const pat = v % 2 ? [40, 70, 100, 130, 160].map((x) => E(x, 126, 6, 6, C.dough)) : S('M16 122q10-12 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0', C.dough, 5);
  return [E(112, 156, 78, 12, '#000', { opacity: .3 }), h('defs', null, clip(id, d)), K('M70 150h60l-5 14H75z', col, 5), K(d, col, 6), K(ell(100, 82, 88, 28), C.dough, 5), P(ell(100, 85, 76, 21), count ? '#6d4a35' : '#d9c39a', { stroke: C.ink, 'stroke-width': 2.5 }),
    !count && [P('M26 82C40 66 160 66 174 82C150 74 50 74 26 82z', '#8d7350', { opacity: .6 }), E(112, 92, 4, 2.6, '#8d5a35'), E(92, 97, 2.6, 2, '#8d5a35'), S('M84 86q4-5 8 0M106 86q4-5 8 0', '#8d7350', 0)],
    pos.map(([x, y], i) => at(x - 36, y - 38, .6, (x - 100) * .16, dump(i * 5 + v, 'worried'))),
    G({ 'clip-path': `url(#${id})` }, !!count && P('M10 84C30 116 170 116 190 84V170H10z', col), pat, P('M190 80C186 130 150 156 110 158H200z', C.ink, { opacity: .28 }), S('M26 104C32 126 46 138 58 144', '#fff', 6, { opacity: .35 })),
    count ? [S('M12 84C30 117 170 117 188 84', C.ink, 9), S('M12 83C30 115 170 115 188 83', C.dough, 5)] : [S('M174 74L158 88M178 84L156 84M166 70L160 90M170 78Q164 78 164 84', '#fffaf0', 1.6), S('M160 90v12', '#fffaf0', 1.4), E(160, 105, 3.6, 4, C.ink)]];
}
export const bowl = ({ size, count = 0, color = C.jade, variant = 0 } = {}) => svg('bowl', 200, 170, size, bowlArt(count, color, variant));

function dogArt(state = 'hope') {
  const eat = state === 'eat', f = '#eccb94', dk = '#b56f38', id = uid('dg'), head = 'M78 118C84 58 128 30 182 30C238 30 280 60 284 118C312 142 314 196 284 218C252 242 112 242 80 218C48 198 50 142 78 118z';
  return [K('M30 270C16 190 70 150 180 150C292 150 346 190 330 270z', f, 7), P('M330 270C342 210 316 176 276 160C300 200 296 240 290 270z', dk, { opacity: .5 }),
    K('M92 84C58 60 26 74 20 116C18 146 34 170 52 164C72 156 74 124 100 104z', dk, 6), K('M246 60C252 20 280 2 304 10C322 26 306 74 278 96z', dk, 6), P('M264 60C270 36 284 22 296 24C302 38 294 62 278 80z', '#e59a80'),
    h('defs', null, clip(id, head)), K(head, f, 7), G({ 'clip-path': `url(#${id})` }, P('M196 26C190 80 206 128 246 134C286 136 300 110 290 60z', dk), P('M300 130C300 200 262 232 170 236L200 260H320z', '#a86a3c', { opacity: .45 }), P('M96 116C100 80 130 52 160 46C130 66 116 90 112 126z', '#fff3d2', { opacity: .8 })),
    eat ? [S('M116 116q18-20 36 0M212 116q18-20 36 0', C.ink, 6)] : [128, 230].map((x) => [E(x, 112, 21, 24, '#fffaf0', { stroke: C.ink, 'stroke-width': 5 }), E(x - 4, 103, 13, 14, C.ink), E(x - 9, 97, 5, 5, '#fff'), E(x + 1, 108, 2.6, 2.6, '#fff')]),
    S(eat ? 'M112 88q16-10 34-4M250 88q-16-10-34-4' : 'M102 82q14-16 34-16M258 82q-14-16-34-16', C.ink, 6),
    K('M112 178C112 146 146 136 180 136C214 136 248 146 248 178C248 208 214 212 180 208C146 212 112 208 112 178z', '#fff3d2', 5),
    eat ? [E(100, 178, 30, 27, f, { stroke: C.ink, 'stroke-width': 5 }), E(260, 178, 30, 27, f, { stroke: C.ink, 'stroke-width': 5 }), S('M180 166v16M148 188q32 18 64 0', C.ink, 5), at(150, 178, .5, 0, dump(2, 'scared')), S('M60 60l-14-12M78 44l-6-18', C.glow, 5)]
      : [P('M156 186C154 232 164 246 182 246C200 246 208 232 204 186z', '#e2604c', { stroke: C.ink, 'stroke-width': 5 }), S('M181 196v28', C.blood, 3), S('M180 164v18M140 180q20 16 40 2q20 14 40-2', C.ink, 5), P('M222 192q12 20 0 26q-12-6 0-26z', '#a9dede', { stroke: C.ink, 'stroke-width': 3 })],
    P('M156 148C164 138 196 138 204 148C204 162 190 168 180 168C170 168 156 162 156 148z', C.ink), E(171, 149, 7, 3.5, '#fff', { opacity: .7 }), [[128, 176], [138, 186], [232, 176], [222, 184]].slice(0, eat ? 0 : 3).map(([x, y]) => E(x, y, 2.6, 2.6, C.ink)),
    [44, 246].map((x) => [K(`M${x} 270C${x - 6} 226 ${x + 8} 214 ${x + 36} 214C${x + 66} 214 ${x + 78} 228 ${x + 72} 270z`, '#fff3d2', 6), S(`M${x + 24} 238v24M${x + 48} 238v24`, C.ink, 5)])];
}
export const dog = ({ size, state = 'hope' } = {}) => svg('dog', 360, 260, size, dogArt(state));

const PUFF = 'M-42 14C-58 8-54-16-36-16C-34-36-8-42 4-28C20-38 42-26 38-8C56-4 54 18 38 20C28 32 8 30 2 22C-12 32-34 30-42 14z';
export function steam({ size, state = 'wisp' } = {}) {
  const burst = [[200, 236, 1.7, 0], [92, 220, 1.35, -14], [310, 222, 1.4, 12], [48, 146, .95, -30], [352, 144, 1, 26], [136, 132, 1.5, -8], [264, 126, 1.45, 14], [200, 70, 1.25, 0], [92, 60, .7, -20], [318, 58, .75, 20]];
  return svg('steam', 400, 300, size, state === 'burst' ? burst.map(([x, y, s, r], i) => at(x, y, s, r, G({ class: 'tld-puff', style: { '--i': i } }, P(PUFF, C.ink, { opacity: .25, transform: 'translate(2 4)' }), P(PUFF, '#fdf6e4'), P('M40-6C54-2 52 18 38 20C28 32 8 30 2 22C-12 32-34 30-42 14C-20 22 32 20 40-6z', '#a9cfc9'), S('M-26-6C-22-20-6-22 0-14', '#7fb0ab', 3))))
    : [[120, 0], [200, 1], [282, 2]].map(([x, i]) => G({ class: 'tld-puff', style: { '--i': i } }, S(`M${x} 280C${x - 60} 220 ${x + 56} 190 ${x} 130C${x - 40} 84 ${x + 20} 60 ${x + 6} 30`, '#fdf6e4', 16 - i % 2 * 5, { opacity: .5 }), S(`M${x + 6} 30C${x - 8} 8 ${x - 34} 22 ${x - 20} 40`, '#fdf6e4', 9, { opacity: .5 }))));
}
export function sign({ size, text, w = 420, h: hh = 200 } = {}) {
  const T = text && letters(text), s = T && Math.min((hh - 104) / 100, (w - 96) / T.w), b = `M14 46C${w * .3} 40 ${w * .7} 50 ${w - 16} 44L${w - 12} ${hh - 16}C${w * .7} ${hh - 10} ${w * .3} ${hh - 18} 16 ${hh - 12}z`;
  return svg('sign', w, hh, size, [S(`M${w * .16} 0V50M${w * .84} 0V50`, C.ink, 12), S(`M${w * .16} 0V50M${w * .84} 0V50`, C.bamboo, 6), P(b, '#000', { opacity: .3, transform: 'translate(8 10)' }), K(b, C.woodDark, 7), P(`M30 60H${w - 30}V${hh - 30}H30z`, C.vermilion, { stroke: C.ink, 'stroke-width': 4, 'stroke-linejoin': 'round' }), P(`M${w - 32} 62V${hh - 32}H32V${hh - 42}H${w - 44}V62z`, C.blood, { opacity: .7 }), S(`M40 ${hh - 50}V70H${w * .5}`, '#f58a6a', 3, { opacity: .8 }),
    [[22, 53], [w - 22, 53], [23, hh - 23], [w - 21, hh - 23]].map(([x, y]) => E(x, y, 5, 5, C.glow, { stroke: C.ink, 'stroke-width': 2.5 })), T && at((w - T.w * s) / 2, 45 + (hh - 60 - 100 * s) / 2 + 2, r1(s * 100) / 100, 0, paint(T))]);
}
export const cookHat = ({ size } = {}) => svg('hat', 120, 110, size, [K('M26 70C2 62 4 32 26 32C28 10 52 6 60 18C70 4 94 10 94 32C116 32 118 62 94 70z', '#fffaf0', 5), P('M94 34C114 34 114 60 92 69L62 70C88 64 94 50 94 34z', '#d8d3bd'), S('M40 40Q46 50 42 64M60 30V62M80 40Q74 50 78 64', '#8d8a78', 3), K('M24 66Q60 78 96 66L93 98Q60 108 27 98z', '#fffaf0', 5), S('M26 84Q60 94 94 84', C.vermilion, 8), S('M36 26q4-8 12-8', '#fff', 4)]);

/* ---------- the title and the big pictures ---------- */
const titleArt = (cx, y, s, bend = 14) => at(cx, y, s, 0, arch('THE LAST', 0, 0, 74, { sx: .95, bend: bend * .6, fill: C.glow, drop: C.blood, ew: 14 }), arch('DUMPLING', 0, 94, 112, { sx: .82, weight: 21.5, gap: 11, bend, drop: C.vermilion, ew: 14 }));
export const titleSign = ({ size } = {}) => svg('title', 640, 250, size, titleArt(320, 14, .98), { role: 'img', 'aria-label': 'The Last Dumpling', 'aria-hidden': null });

const jar = (x, y, w, hh, col, lab) => [K(`M${x} ${y - hh + 14}Q${x} ${y - hh} ${x + 12} ${y - hh}H${x + w - 12}Q${x + w} ${y - hh} ${x + w} ${y - hh + 14}V${y}H${x}z`, col, 4.5), P(`M${x + w - 12} ${y - hh + 6}V${y - 2}h11V${y - hh + 16}z`, C.ink, { opacity: .3 }), K(`M${x + 6} ${y - hh - 10}h${w - 12}v11h${-w + 12}z`, C.bambooDark, 4), lab && [R(x + 6, y - hh * .72, w - 12, hh * .46, C.dough, { stroke: C.ink, 'stroke-width': 2.4 }), lab.map((t, i) => { const L = letters(t, 1, 17, 8), s = Math.min((w - 22) / L.w, .15); return at(x + w / 2 - L.w * s / 2, y - hh * .72 + 6 + i * 19, s, 0, L.items.map((k) => P(k.d, C.ink, { transform: `translate(${r1(k.x)} 0)` }))); })]];
export function tableBackground({ size } = {}) {
  const id = uid('bg'), r = rng(77), top = ell(720, 462, 650, 340), tiles = [], ys = [150, 196, 254, 326, 416, 528, 668, 850], planks = [], grain = [];
  for (let j = 0; j < 7; j++) for (let i = -9; i < 9; i++) { const X = (k, y) => r1(720 + k * 118 * (y + 260) / 700), [a, b] = [ys[j], ys[j + 1]]; if ((i + j) % 2) tiles.push(`M${X(i, a)} ${a}H${X(i + 1, a)}L${X(i + 1, b)} ${b}H${X(i, b)}z`); }
  const py = [122, 178, 240, 308, 382, 462, 548, 640, 730, 804]; const tone = ['#a4602f', '#b06a35', '#9a572a', '#b36d38', '#a86230'];
  for (let i = 0; i < 9; i++) {
    planks.push(R(60, py[i], 1320, py[i + 1] - py[i] + 1, tone[i % 5]));
    for (let k = 0; k < 6; k++) { const y = py[i] + 8 + r() * (py[i + 1] - py[i] - 14), x = 80 + r() * 1100, l = 90 + r() * 260; grain.push(`M${r1(x)} ${r1(y)}q${r1(l / 4)} ${r1(-5 + r() * 10)} ${r1(l / 2)} 0t${r1(l / 2)} 0`); }
  }
  const joints = py.slice(1, 9).map((y, i) => `M60 ${y}Q720 ${y + (i % 2 ? 4 : -3)} 1380 ${y}`).join('') + [[300, 0], [980, 1], [520, 2], [1150, 3], [360, 4], [880, 5], [560, 6], [1000, 7]].map(([x, i]) => `M${x} ${py[i]}V${py[i + 1]}`).join('');
  const paw = (x, y, a) => at(x, y, .8, a, E(0, 8, 11, 9, C.dough), E(-12, -5, 4.5, 6, C.dough), E(-4, -11, 4.5, 6, C.dough), E(5, -11, 4.5, 6, C.dough), E(13, -5, 4.5, 6, C.dough));
  const carve = letters("WHO ATE IT?", 1, 11, 10), carved = (c, dx) => carve.items.map((k) => P(k.d, c, { transform: `translate(${r1(k.x + dx)} ${dx})` }));
  return svg('table', 1440, 848, size, [
    h('defs', null, clip(id, top), radial(id + 'l', .4, .3, .75, [[0, '#ffdf8e', .6], [.45, '#ffb84a', .22], [1, '#1a0d18', .55]]), radial(id + 'w', 300, 40, 620, [[0, '#ffc65c', .6], [.4, '#f2a93b', .18], [1, '#f2a93b', 0]], { gradientUnits: 'userSpaceOnUse' }), radial(id + 'v', .5, .5, .72, [[.62, '#04141a', 0], [1, '#04141a', .7]])),
    R(0, 0, 1440, 848, '#15424a'), P(tiles.join(''), '#1c515a'), R(0, 0, 1440, 152, C.night), S('M0 60H1440M0 106H1440M90 14V60M250 60V106M560 60V106M980 14V60M1130 60V106M1300 14V60', '#15424a', 3), S('M0 152H1440', C.ink, 9),
    // window with the moon, a string of garlic
    K('M860 -10H1040V104H860z', C.woodDark, 6), R(872, -10, 156, 102, '#1d5a70'), E(985, 34, 24, 24, C.glow), E(975, 28, 20, 21, '#1d5a70'), S('M950 -10V92M872 44H1028', C.woodDark, 8), [[893, 22], [915, 66], [1006, 72]].map(([x, y]) => E(x, y, 2.4, 2.4, '#fff6d0')),
    // left shelf: jars, a mouse with ambitions
    jar(22, 112, 66, 74, C.jade), jar(100, 112, 128, 88, '#c98a3a', ['NOT', 'DUMPLINGS']), K('M246 112C242 92 256 80 272 82C288 82 298 96 296 112z', '#8d8a96', 4), K(ell(260, 78, 9, 10), '#8d8a96', 3.6), K(ell(280, 77, 9, 10), '#8d8a96', 3.6), E(263, 94, 2.6, 3, C.ink), E(277, 94, 2.6, 3, C.ink), E(270, 101, 3, 2.4, '#e59a80'), S('M298 110Q322 112 326 96', '#8d8a96', 4), S('M290 104L304 66M294 106L314 70', C.vermilion, 3.4), K('M0 112H344V128H0z', C.wood, 5), S('M4 116H338', '#e0964e', 3), K('M40 130h16v20zM290 130h16v20z', C.woodDark, 4),
    // right: stove with a pot that is up to something
    K('M1146 96H1440V190H1146z', '#8a3423', 6), R(1158, 118, 64, 48, C.ink, { rx: 8 }), P('M1166 162q10-34 18-12q10-32 16 0q8-18 16 12z', C.amber), R(1240, 118, 64, 48, C.ink, { rx: 8 }), P('M1250 162q10-24 18-6q10-28 22 6z', C.amber), S('M1150 100H1436', '#d8694a', 4),
    K('M1180 40H1316V94H1192Q1180 80 1180 40z', '#56707a', 5), P('M1290 42V92h24V42z', C.ink, { opacity: .35 }), S('M1194 50Q1196 76 1204 84', '#b9d3d3', 5), at(1196, -20, .85, 0, dump(4, 'scared')), K('M1174 38Q1248 58 1322 38V48Q1248 68 1174 48z', '#7793a0', 4.5), jar(1350, 94, 58, 62, C.bamboo),
    // lamp
    S('M400 -10V22', C.ink, 7), P('M330 66L150 420H660L470 66z', C.glow, { opacity: .07 }), E(400, 68, 40, 10, '#fff6d0'), K('M368 20H432Q470 34 478 68Q400 84 322 68Q330 34 368 20z', C.vermilion, 5.5), P('M432 22Q468 36 476 66L440 72Q440 40 420 22z', C.blood), S('M344 56Q352 36 372 30', '#f58a6a', 5), S('M326 69Q400 85 474 69', C.glow, 5),
    R(0, 0, 1440, 848, `url(#${id}w)`), paw(70, 800, 50), paw(126, 764, 40), paw(170, 802, 60), paw(236, 762, 50), paw(262, 812, 60),
    // the table
    E(750, 516, 668, 342, '#04141a', { opacity: .55 }), K('M70 462V494A650 340 0 0 0 1370 494V462z', C.woodDark, 8), S('M74 486A650 338 0 0 0 1366 486', '#8d4c29', 8), P(top, C.wood, { stroke: C.ink, 'stroke-width': 6 }),
    G({ 'clip-path': `url(#${id})` }, planks, S(grain.join(''), '#7d4320', 2.4, { opacity: .55 }), S(joints, '#5b2d18', 4.5), S(joints, '#d58d4c', 1.6, { transform: 'translate(0 3)', opacity: .6 }), [[420, 270], [1060, 590], [930, 210], [250, 590]].map(([x, y]) => [E(x, y, 17, 8, '#7d4320'), E(x, y, 9, 4, '#5b2d18')]),
      at(322, 648, .23, 9, carved('#e0964e', 4), carved('#4b2413', 0)), S('M1010 672l5 24M1021 671l5 24M1032 670l5 24M1043 669l5 24M1005 690l50-14', '#4b2413', 4), S('M1118 640l5 24M1129 639l5 24', '#4b2413', 4),
      P(ell(720, 462, 650, 340), `url(#${id}l)`), [[520, 560, 34], [548, 584, 14], [902, 566, 22], [880, 330, 16], [560, 320, 20]].map(([x, y, s]) => [E(x, y, s, s * .4, '#fff6e0', { opacity: .35 }), E(x + s * 1.3, y + 6, s * .2, s * .1, '#fff6e0', { opacity: .5 })])),
    S('M92 398C150 240 390 140 660 130', '#ffdf9e', 6, { opacity: .75 }), P('M0 0H1440V848H0z', `url(#${id}v)`)], { preserveAspectRatio: 'xMidYMid slice' });
}
export function phoneBackground({ size } = {}) {
  const id = uid('ph'), r = rng(5), g = []; for (let i = 0; i < 16; i++) { const y = 846 + r() * 84, x = r() * 380; g.push(`M${r1(x)} ${r1(y)}q30 ${r1(r() * 8 - 4)} 70 0`); }
  return svg('phonebg', 430, 932, size, [h('defs', null, radial(id, 90, 20, 620, [[0, '#ffc65c', .55], [.45, '#f2a93b', .14], [1, '#f2a93b', 0]], { gradientUnits: 'userSpaceOnUse' })), R(0, 0, 430, 932, C.night), S([...Array(9)].map((_, j) => `M0 ${70 + j * 92}H430M${j % 2 ? 90 : 190} ${70 + j * 92}v92M${j % 2 ? 300 : 390} ${70 + j * 92}v92`).join(''), '#12373f', 3),
    S('M92 -10V6', C.ink, 6), K('M64 4H120Q152 14 158 42Q92 54 26 42Q32 14 64 4z', C.vermilion, 5), S('M44 32Q50 18 66 13', '#f58a6a', 4), S('M30 44Q92 55 154 44', C.glow, 5), R(0, 0, 430, 932, `url(#${id})`),
    at(18, 776, .82, -5, dump(1)), at(164, 786, .76, 3, dump(3)), at(306, 772, .86, 6, dump(8)), K('M-10 846H440V940H-10z', C.wood, 7), S('M0 854H430', '#e0964e', 4), S(g.join(''), '#7d4320', 2.6), S('M0 892H430', '#5b2d18', 4)], { preserveAspectRatio: 'xMidYMax slice' });
}
// box art, saved as cover.svg
export function cover() {
  const id = uid('cv'), rays = []; for (let i = 0; i < 24; i += 2) { const a = (k) => k / 24 * Math.PI * 2; rays.push(`M200 268L${r1(200 + 420 * Math.cos(a(i)))} ${r1(268 + 420 * Math.sin(a(i)))}L${r1(200 + 420 * Math.cos(a(i + 1)))} ${r1(268 + 420 * Math.sin(a(i + 1)))}z`); }
  const H = (x, y, s, rot, v) => h('g', { transform: `translate(${x} ${y}) rotate(${rot}) scale(${s}) translate(-120 -8)` }, handArt(v, 'hover'));
  return h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 400 400', role: 'img', 'aria-label': 'The Last Dumpling' },
    h('defs', null, radial(id, 200, 262, 230, [[0, '#ffd987', .95], [.42, '#f2a93b', .5], [1, '#0c2a33', 0]], { gradientUnits: 'userSpaceOnUse' })), R(0, 0, 400, 400, C.night), P(rays.join(''), '#15424a'), R(0, 0, 400, 400, `url(#${id})`),
    K('M-20 330C80 296 320 296 420 330V420H-20z', C.wood, 6), S('M-10 336C80 304 320 304 410 336', '#e0964e', 4), S('M0 362Q200 332 400 362M40 392Q200 368 380 390', '#6d3820', 3),
    at(200 - 104, 226, .4, 0, basket('open', 0)), P('M140 312C150 332 262 334 276 314C250 300 160 300 140 312z', '#54301c', { opacity: .5 }), at(200 - 71, 197, 1.18, 0, dump(0, 'scared')),
    H(116, 262, .5, 68, 0), H(284, 262, .5, -68, 1), H(140, 318, .46, 32, 2), H(262, 318, .46, -32, 3), titleArt(200, 22, .605, 14));
}
