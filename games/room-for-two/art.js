// Room for Two: every drawing in the game. Cut paper, light from the upper left. See ART.md.
import { h } from '/public/client.js';

export const PAL = { ink: '#22303c', paper: '#f5ecd9', paper2: '#dccfb4', sky: '#9db4bf', slate: '#536b7a', deep: '#2c3f4e', sea1: '#7fa6b8', sea2: '#4f8099', sea3: '#2f5f7a', sea4: '#1d4257', mustard: '#e2ab32', coral: '#e06f58', moss: '#7f9250', wood: '#b9824f', wood2: '#8d5e38' };
export const FONT = { sign: "Futura, 'Avenir Next', 'Trebuchet MS', sans-serif", hand: "'Marker Felt', 'Chalkboard SE', 'Comic Sans MS', cursive" };
export const ANIMALS = ['badger', 'flamingo', 'tortoise', 'yak'];
const SEAT = ['#e4604f', '#3f97d8', '#f2be32', '#4fb368'];
const { ink, paper, paper2, sky, slate, deep, sea1, sea2, sea3, sea4, mustard, coral, moss, wood, wood2 } = PAL;

// ---- paper tools ----
let serial = 0, G = '';
const begin = () => { G = `rft${++serial}`; };
const rnd = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const P = (d, fill, o) => h('path', { d, fill, ...o });
const line = (d, stroke, w = 3, o) => h('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o });
const g = (transform, ...kids) => h('g', { transform }, ...kids);
const at = (x, y, s, ...kids) => g(`translate(${x} ${y}) scale(${s})`, ...kids);
const ell = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`;
const box = (x, y, w, hh, t = 2) => `M${x} ${y + t}L${x + w} ${y}L${x + w - t} ${y + hh}L${x + t} ${y + hh - t}z`;
// one sheet of paper: shadow, colour, grain, pale cut edge
const cut = (d, fill, { dx = 3, dy = 5, sh = 0.24, grain = true, edge = 0.38 } = {}) => h('g', null,
  sh && P(d, '#0f1c26', { transform: `translate(${dx} ${dy})`, opacity: sh, 'fill-rule': 'evenodd' }),
  P(d, fill, { 'fill-rule': 'evenodd' }), grain && P(d, `url(#${G})`, { 'fill-rule': 'evenodd' }),
  edge && P(d, 'none', { stroke: '#fff8e8', 'stroke-width': 1.4, 'stroke-opacity': edge, 'stroke-linejoin': 'round' }));
const limb = (d, w, fill) => h('g', null, line(d, '#0f1c26', w, { transform: 'translate(3 4)', opacity: 0.22 }), line(d, fill, w));
const wrap = (w, hh, size, ...kids) => {
  const r = rnd(77); let a = '', b = '';
  for (let i = 0; i < 26; i++) { const x = (r() * 88).toFixed(1), y = (r() * 88).toFixed(1), s = `M${x} ${y}l${(r() * 5 - 2.5).toFixed(1)} ${(r() * 4 - 2).toFixed(1)}`; if (i % 2) a += s; else b += s; }
  return h('svg', { viewBox: `0 0 ${w} ${hh}`, width: size || '100%', height: size ? Math.round(size * hh / w) : null, 'aria-hidden': 'true', style: { display: 'block', overflow: 'visible' } },
    h('defs', null, h('pattern', { id: G, width: 90, height: 90, patternUnits: 'userSpaceOnUse' }, line(a, '#fff', 1.3, { opacity: 0.2 }), line(b, '#10202c', 1.2, { opacity: 0.16 }))), ...kids);
};
// a torn edge from x0 to x1 following y(x), closed at the bottom
const torn = (y, x0, x1, bottom, seed, amp = 4) => { const r = rnd(seed); let d = `M${x0} ${bottom}`; for (let x = x0; x < x1; x += 6 + r() * 11) d += `L${x.toFixed(0)} ${(y(x) + (r() - 0.5) * amp * 2).toFixed(1)}`; return d + `L${x1} ${y(x1).toFixed(1)}L${x1} ${bottom}z`; };
const tornSheet = (y, x0, x1, bottom, fill, seed) => h('g', null, cut(torn((x) => y(x) - 6, x0, x1, bottom, seed + 5, 4), '#efe9da', { dx: 0, dy: -4, sh: 0.16, grain: false, edge: 0 }), cut(torn(y, x0, x1, bottom, seed, 3), fill, { sh: 0, edge: 0 }));
const tornBox = (x, y, w, hh, seed) => {
  const r = rnd(seed), pts = [], j = () => (r() - 0.5) * 6;
  for (let i = 0; i < w; i += 9 + r() * 14) pts.push([x + i, y + j()]); for (let i = 0; i < hh; i += 9 + r() * 14) pts.push([x + w + j(), y + i]);
  for (let i = w; i > 0; i -= 9 + r() * 14) pts.push([x + i, y + hh + j()]); for (let i = hh; i > 0; i -= 9 + r() * 14) pts.push([x + j(), y + i]);
  return 'M' + pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L') + 'z';
};
const waveD = (y, len, deepth, x0, x1, bottom) => { let d = `M${x0} ${bottom}L${x0} ${y}`; for (let x = x0; x < x1; x += len) d += `C${x + len * 0.12} ${y + deepth} ${x + len * 0.68} ${y + deepth * 1.25} ${x + len} ${y}`; return d + `L${x1 + len} ${bottom}z`; };
const wave = (y, len, dp, x0, x1, bottom, fill) => h('g', null, cut(waveD(y - 6, len, dp, x0, x1, bottom), '#e6eee9', { dx: 0, dy: -5, sh: 0.18, grain: false, edge: 0 }), cut(waveD(y, len, dp, x0, x1, bottom), fill, { sh: 0, edge: 0 }));
const drop = (x, y, s) => `M${x} ${y}l${-7 * s} ${26 * s}c${-3 * s} ${9 * s} ${7 * s} ${11 * s} ${8 * s} ${2 * s}z`;
const drops = (n, w, hh, seed, fill, opacity, big = 1) => { const r = rnd(seed); let d = ''; for (let i = 0; i < n; i++) { const c = Math.ceil(n / 5); d += drop(((i % c) + 0.15 + r() * 0.7) * w / c, (Math.floor(i / c) + r() * 0.8) * hh / 5, big * (0.7 + r() * 0.6)); } return P(d, fill, { opacity }); };
const cloudD = (x, y, s) => { const f = (a, b) => `${x + a * s} ${y + b * s}`; return `M${f(-80, 24)}C${f(-108, 20)} ${f(-100, -22)} ${f(-68, -18)}C${f(-62, -56)} ${f(-14, -62)} ${f(0, -34)}C${f(22, -60)} ${f(66, -46)} ${f(62, -12)}C${f(98, -18)} ${f(104, 22)} ${f(76, 26)}C${f(40, 34)} ${f(-40, 34)} ${f(-80, 24)}z`; };
const T = (x, y, s, size, fill = ink, font = FONT.sign, o) => h('text', { x, y, 'text-anchor': 'middle', 'font-family': font, 'font-size': size, 'font-weight': 700, fill, ...o }, s);
const patch = (x, y, w, hh, fill, rot = 0) => g(`rotate(${rot} ${x + w / 2} ${y + hh / 2})`, cut(box(x, y, w, hh, 3), fill, { dx: 2, dy: 2 }), P(box(x + 4, y + 4, w - 8, hh - 8, 2), 'none', { stroke: paper, 'stroke-width': 2, 'stroke-dasharray': '6 5' }));

// ---- faces ----
const eye = (x, y, r, st, white = '#fffaf0') => {
  if (st === 'happy' || st === 'link') return line(`M${x - r} ${y + r * 0.4}Q${x} ${y - r * 1.2} ${x + r} ${y + r * 0.4}`, white === '#fffaf0' ? ink : white, 4.5);
  if (st === 'shock') r *= 1.3;
  const [px, py, pr] = { think: [r * 0.25, -r * 0.38, 0.5], shock: [0, 0, 0.3], wet: [0, r * 0.3, 0.5] }[st] || [r * 0.15, r * 0.1, 0.55];
  return h('g', null, P(ell(x, y, r), '#fffaf0'), P(ell(x + px, y + py, r * pr), ink), P(ell(x + px - r * 0.16, y + py - r * 0.18, r * 0.15), '#fff'), st === 'wet' && P(`M${x - r - 1} ${y}a${r + 1} ${r + 1} 0 0 1 ${2 * r + 2} 0z`, slate));
};
const lightEye = (x, y, r, st) => (st === 'happy' || st === 'link' ? eye(x, y, r, st, '#fff8e8') : eye(x, y, r, st));
const mouth = (x, y, w, st, col = ink) => st === 'shock' ? P(ell(x, y + 5, w * 0.45, w * 0.6), '#7a2c2c') : st === 'happy' || st === 'link' ? P(`M${x - w} ${y}Q${x} ${y + w * 1.7} ${x + w} ${y}z`, '#8c3531') : line(`M${x - w} ${y + (st === 'wet' ? 5 : 0)}Q${x} ${y + (st === 'wet' ? -5 : 7)} ${x + w} ${y + (st === 'wet' ? 5 : 0)}`, col, 3.5);
const HEAD = [
  (st) => { // badger
    const stripe = 'M-37 -46C-22 -52 -12 -32 -11 0C-11 16 -14 28 -19 35C-36 24 -47 8 -46 -12C-46 -30 -43 -42 -37 -46z';
    return [cut(ell(-41, -37, 15), '#3b4550'), P(ell(-41, -37, 8), paper2), cut(ell(41, -37, 15), '#3b4550'), P(ell(41, -37, 8), paper2),
      cut('M-54 -8C-54 -48 -27 -57 0 -57C27 -57 54 -48 54 -8C52 20 24 30 16 44C9 54 -9 54 -16 44C-24 30 -52 20 -54 -8z', '#fbf4e4'),
      P(stripe, '#3b4550'), g('scale(-1 1)', P(stripe, '#3b4550')), lightEye(-26, -8, 10, st), lightEye(26, -8, 10, st),
      mouth(0, 38, 8, st), P('M-13 22Q0 14 13 22Q10 34 0 35Q-10 34 -13 22z', ink), P(ell(-4, 23, 3, 2), '#fff', { opacity: 0.7 })];
  },
  (st) => { // flamingo, in profile
    const open = st === 'shock' || st === 'happy' || st === 'link';
    return [cut('M-20 -28C-34 -50 -20 -58 -12 -40C-10 -62 8 -60 4 -38z', '#c9503f'),
      open && cut('M16 14C34 18 42 26 38 46C24 42 12 32 10 18z', '#e9c9a8'),
      cut('M12 -18C46 -22 66 0 54 36C50 44 42 40 42 32C42 20 32 12 14 12z', '#fbead2'), P('M57 8C60 20 58 30 53 38C49 43 42 40 42 32C42 24 39 18 35 15C44 15 52 13 57 8z', ink),
      cut(ell(-2, -8, 33, 30), '#ee8570'), P(ell(-12, 4, 9, 6), '#d9604c', { opacity: 0.7 }), eye(6, -14, 11, st)];
  },
  (st) => [ // tortoise, with reading glasses
    cut('M0 -50C34 -50 52 -26 50 4C48 34 26 46 0 46C-26 46 -48 34 -50 4C-52 -26 -34 -50 0 -50z', '#a9b56e'),
    P('M-20 -44Q0 -54 20 -44Q12 -34 0 -34Q-12 -34 -20 -44z', '#8a994f'), line('M-16 -28q8 -5 14 0M4 -26q7 -4 12 1', '#7a8845', 2.5),
    P(ell(-21, -4, 17), '#fffaf0', { opacity: 0.55 }), P(ell(21, -4, 17), '#fffaf0', { opacity: 0.55 }), eye(-21, -4, 10, st), eye(21, -4, 10, st),
    line(`${ell(-21, -4, 17)}${ell(21, -4, 17)}M-4 -5q4 -4 8 0M-38 -7l-10 -4M38 -7l10 -4`, wood2, 3.2), P(ell(-5, 13, 2), ink), P(ell(5, 13, 2), ink), mouth(0, 24, 15, st)],
  (st) => { // yak
    const horn = 'M-34 -28C-62 -26 -72 -46 -62 -66C-58 -52 -46 -48 -28 -46z', a = st === 'shock' ? -14 : 0;
    return [cut(horn, paper), g('scale(-1 1)', cut(horn, paper)), cut('M-40 -10C-66 -14 -72 4 -62 12C-54 14 -46 8 -38 4z', '#6d4630'), g('scale(-1 1)', cut('M-40 -10C-66 -14 -72 4 -62 12C-54 14 -46 8 -38 4z', '#6d4630')),
      cut('M0 -52C32 -52 46 -30 44 0C42 30 36 52 0 52C-36 52 -42 30 -44 0C-46 -30 -32 -52 0 -52z', '#8a5a3c'),
      lightEye(-18, 0, 10, st), lightEye(18, 0, 10, st), cut('M0 14C24 12 34 22 32 36C30 50 16 54 0 54C-16 54 -30 50 -32 36C-34 22 -24 12 0 14z', '#e3b99a', { dx: 1, dy: 2 }), P(ell(-12, 27, 4, 5), '#7b4a3a'), P(ell(12, 27, 4, 5), '#7b4a3a'), mouth(0, 40, 9, st),
      at(0, a, 1, cut('M-46 -14C-48 -48 -24 -66 0 -64C24 -66 48 -48 46 -14L36 -22L31 -6L21 -19L13 -4L4 -19L-5 -6L-13 -20L-22 -5L-30 -20L-38 -5z', '#a9713f'), line('M-24 -48Q-32 -36 -32 -26M0 -54V-28M24 -48Q30 -36 29 -26', '#8a5a34', 3))];
  },
];
const wetDrops = () => P(drop(-46, -66, 0.6) + drop(34, -74, 0.6) + drop(62, -30, 0.6) + drop(-62, -14, 0.6), '#d9edf2');
const scarf = (x, y, w, color) => [cut(`M${x + w * 0.35} ${y + 4}l${20} ${38}l-19 6l-14 -38z`, color), line(`M${x + w * 0.35 + 8} ${y + 40}l5 -2`, paper, 3), cut(`M${x - w} ${y - 9}Q${x} ${y + 8} ${x + w} ${y - 9}L${x + w + 2} ${y + 8}Q${x} ${y + 26} ${x - w - 2} ${y + 8}z`, color), line(`M${x - w + 9} ${y - 4}l-2 14M${x + w - 9} ${y - 4}l2 14`, paper, 3, { opacity: 0.8 })];

// ---- whole animals, 220 x 300, feet at y 290 ----
const ARM = { idle: ['M62 158Q36 186 46 214', 'M158 158Q184 186 174 214'], happy: ['M62 158Q30 140 28 104', 'M158 158Q190 140 192 104'], link: ['M62 158Q36 186 46 214', 'M156 160Q186 196 218 182'], shock: ['M62 158Q28 158 10 134', 'M158 158Q192 158 210 134'] };
ARM.think = ['M62 158Q36 186 46 214', 'M158 160Q188 178 146 136']; ARM.wet = ['M66 160Q50 196 58 226', 'M154 160Q170 196 162 226'];
const BODY = [
  (st, c) => [limb('M86 250V282', 24, '#3b4550'), limb('M134 250V282', 24, '#3b4550'), P(ell(80, 286, 18, 7), ink), P(ell(140, 286, 18, 7), ink),
    cut('M110 118C152 118 174 168 172 214C170 256 146 270 110 270C74 270 50 256 48 214C46 168 68 118 110 118z', '#6f7f8a'), cut('M82 128L107 148L106 256C80 256 60 244 58 214C56 178 66 142 82 128z', moss, { dx: 1, dy: 2 }), cut('M138 128L113 148L114 250C140 252 160 240 162 214C164 178 154 142 138 128z', moss, { dx: 1, dy: 2 }),
    P(ell(103, 176, 4.5) + ell(103, 224, 4.5), mustard), line('M102 199q4 6 1 9', paper, 2), ...ARM[st].map((d) => limb(d, 23, '#53626d')), scarf(110, 126, 40, c), at(110, 76, 1, HEAD[0](st))],
  (st, c) => { const wing = { idle: ['M52 176C22 190 18 220 34 232C58 230 76 212 80 190z', null], happy: ['M60 172C24 160 8 126 14 104C44 108 76 134 86 164z', 'M140 172C180 160 198 130 192 106C162 112 136 134 126 164z'], link: ['M52 176C22 190 18 220 34 232C58 230 76 212 80 190z', 'M128 178C160 166 194 168 219 180C200 202 160 212 130 204z'] };
    wing.shock = wing.happy; wing.think = wing.wet = wing.idle; const w = wing[st];
    return [limb('M118 224L120 288', 8, '#c9503f'), line('M120 288h20', '#c9503f', 7), st === 'shock' ? [limb('M94 224L84 288', 8, '#c9503f'), line('M84 288h-18', '#c9503f', 7)] : limb('M96 222L74 252L112 258', 8, '#c9503f'),
      cut('M36 190C10 186 6 206 22 212C12 220 24 230 38 222z', '#c9503f'), cut('M32 196C36 156 88 146 122 156C152 164 158 196 140 216C118 240 34 240 32 196z', '#ee8570'), limb('M128 186C176 172 168 132 132 116C104 104 94 82 104 58', 24, '#ee8570'), line('M118 200q14 -2 24 -12', '#d9604c', 3), w[1] && cut(w[1], '#d9604c'), cut(w[0], '#d9604c'), scarf(107, 92, 19, c), at(108, 48, 1, HEAD[1](st))]; },
  (st, c) => [limb('M80 256V280', 30, '#a9b56e'), limb('M140 256V280', 30, '#a9b56e'), P('M66 290h28M126 290h28', 'none', { stroke: '#7a8845', 'stroke-width': 6, 'stroke-linecap': 'round' }),
    cut('M110 88C166 88 202 140 200 208C200 250 168 266 110 266C52 266 20 250 20 208C18 140 54 88 110 88z', '#66793b'), patch(30, 156, 32, 40, mustard, -8), patch(162, 178, 30, 36, coral, 7), line('M46 128L30 146M174 128L190 146M34 222l20 16M186 224l-20 14', '#4f602b', 4),
    cut(ell(110, 200, 52, 60), '#eadcae'), line('M64 184Q110 198 156 184M62 216Q110 230 158 216M110 142V258', '#c9b77f', 3), ...ARM[st].map((d) => limb(d, 25, '#a9b56e')), scarf(110, 130, 36, c), at(110, 82, 1, HEAD[2](st))],
  (st, c) => { let f = ''; for (let x = 186; x > 34; x -= 16) f += `L${x - 5} ${274 + (x % 3) * 4}L${x - 14} 258`;
    return [P(ell(78, 284, 20, 9), ink), cut('M124 254h32v22q18 2 18 15h-50z', mustard), cut(`M110 110C164 110 198 160 196 262${f}L26 262C22 160 56 110 110 110z`, '#8a5a3c'), line('M60 200q-8 24 -8 44M84 214q-4 20 -4 38M138 214q4 20 4 38M164 196q8 24 8 46M110 210v40', '#6d4630', 4), ...ARM[st].map((d) => limb(d, 29, '#a9713f')), scarf(110, 136, 44, c), at(110, 80, 1, HEAD[3](st))]; },
];
const pose = (st) => (ARM[st] ? st : 'idle');
const figure = (seat, st, color) => h('g', null, P(ell(114, 292, 74, 7), '#0f1c26', { opacity: 0.22 }), BODY[seat](pose(st), color || SEAT[seat]), st === 'wet' && at(110, 84, 1, wetDrops()));
export function animal(seat, { state = 'idle', color, flip = false, size } = {}) { begin(); return wrap(220, 300, size, flip ? g('translate(220 0) scale(-1 1)', figure(seat, state, color)) : figure(seat, state, color)); }
export function head(seat, { state = 'idle', color, size } = {}) { begin(); return wrap(150, 150, size, color && scarf(seat === 1 ? 68 : 75, 126, seat === 1 ? 18 : 34, color), at(75, 80, 1, HEAD[seat](pose(state)), state === 'wet' && wetDrops())); }

// ---- the suitcase and its answer ----
const LEATHER = ['#a5573f', '#3f6f86', '#9a7a35', '#6b7b45'];
function lines(s) {
  s = String(s).trim(); if (s.length < 11 || !s.includes(' ')) return [s];
  const w = s.split(/\s+/); let best = [s], m = 99;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), n = Math.max(a.length, b.length); if (n < m) { m = n; best = [a, b]; } }
  return best;
}
export function suitcase({ state = 'shut', text = '', color, seat = 0, size } = {}) {
  begin(); const c = color || SEAT[seat], L = LEATHER[seat] || LEATHER[0];
  const corner = (x, y, a, b) => cut(`M${x} ${y}h${26 * a}q${-2 * a} ${22 * b} ${-26 * a} ${24 * b}z`, c, { dx: 1, dy: 1 });
  if (state !== 'open') return wrap(260, 200, size, P(ell(134, 192, 120, 7), '#0f1c26', { opacity: 0.25 }), limb('M100 54C100 18 160 18 160 54', 12, wood2), cut('M22 48L240 46Q250 48 249 60L247 180Q246 190 236 190L24 191Q13 190 13 180L11 60Q12 49 22 48z', L), P('M12 104h236v8H12z', '#0f1c26', { opacity: 0.18 }), cut(box(56, 46, 22, 146), paper2, { dx: 2, dy: 2 }), cut(box(184, 46, 22, 146), paper2, { dx: 2, dy: 2 }), cut(box(118, 96, 26, 26), mustard, { dx: 2, dy: 2 }), P(ell(131, 107, 4) + 'M129 108h4v9h-4z', ink), corner(13, 48, 1, 1), corner(248, 47, -1, 1), corner(13, 190, 1, -1), corner(247, 190, -1, -1), g('rotate(-9 102 158)', cut(box(84, 140, 34, 34), paper, { dx: 1, dy: 2 }), T(101, 167, '1', 26)));
  const ls = lines(text), n = Math.max(...ls.map((s) => s.length)), fs = Math.min(ls.length > 1 ? 40 : 46, 212 / (Math.max(n, 1) * 0.55));
  return wrap(260, 200, size, P(ell(134, 193, 120, 7), '#0f1c26', { opacity: 0.25 }), cut('M26 6L236 4Q246 5 245 16L247 150L13 150L15 16Q16 6 26 6z', L), P('M28 18L232 16L234 140L26 140z', c, { opacity: 0.85 }), P('M28 18L232 16L234 140L26 140z', `url(#${G})`),
    cut('M12 40L248 36L245 162L15 164z', '#fffaf0'), String(text).trim() ? ls.map((s, i) => T(130, 100 + fs * 0.34 + (i - (ls.length - 1) / 2) * fs * 1.04, s, fs, ink, FONT.hand, { 'font-weight': 400 })) : [cut('M128 100C104 70 76 84 92 106C84 122 110 128 128 108C146 128 172 122 164 106C180 84 152 70 128 100z', paper2), line('M128 92v26M127 92l-8 -14M129 92l8 -14', ink, 4)],
    cut('M10 160L250 158L247 184Q246 192 236 192L24 193Q13 192 13 184z', L), P('M118 158h26v16h-26z', mustard), corner(13, 192, 1, -1), corner(247, 192, -1, -1));
}

// ---- the harbour clerk ----
export function heron({ state = 'idle', size } = {}) {
  begin(); const call = state === 'call', sad = state === 'sad', b = '#7d95a3';
  return wrap(260, 420, size, P(ell(134, 412, 60, 7), '#0f1c26', { opacity: 0.25 }), limb('M196 250L190 44', 7, wood2),
    cut('M74 92C84 24 150 8 192 10C232 14 256 44 258 92Q242 78 226 90Q208 76 190 90Q172 76 152 90Q132 78 112 92Q92 78 74 92z', coral), P('M190 10C160 30 152 60 152 90Q172 76 190 90Q208 76 226 90C224 56 212 26 190 10z', '#c55643', { opacity: 0.55 }), P(ell(128, 58, 10, 8), sky), line('M190 10v-9', wood2, 6), P(drop(132, 72, 0.7), '#d9edf2'),
    limb('M112 316V404', 8, mustard), limb('M142 316V404', 8, mustard), line('M112 406h-20M142 406h20', mustard, 7),
    cut('M66 336C30 330 36 316 54 300C56 250 84 214 126 212C170 212 186 254 178 292C170 326 120 336 66 336z', b), limb('M120 236C160 210 98 190 122 146', 26, '#a9bcc5'), cut('M104 222C112 236 142 238 156 224L152 262L138 250L128 264L116 250L104 260z', paper, { dx: 1, dy: 3 }), P('M126 236l8 0l4 28l-8 10l-8 -10z', coral),
    cut('M150 244C182 240 206 246 204 258C200 270 172 278 150 272z', '#647c8a'),
    at(122, 138, 1, call ? cut('M-20 14L-84 38L-18 26z', '#c98a2c') : null, cut('M-14 -10L-98 14L-14 20z', mustard), cut(ell(0, 2, 28, 25), '#a9bcc5'), line('M22 -4Q44 2 52 20', deep, 6), eye(-8, 0, 9, sad ? 'wet' : 'idle'), !sad && P('M-18 -1a10 10 0 0 1 20 0z', b), line('M-16 13q8 5 15 0', '#7d95a3', 3), cut('M-30 -16L30 -20L26 -44Q0 -52 -26 -40z', deep), cut('M-30 -14L30 -19L31 -28L-29 -24z', mustard, { sh: 0 }), cut('M-28 -14Q-48 -12 -52 -4L-12 -12z', ink)),
    g('rotate(-7 78 292)', cut(box(40, 248, 74, 92), wood), cut(box(47, 258, 60, 76), paper, { dx: 1, dy: 1 }), cut(box(64, 242, 26, 14), slate, { dx: 1, dy: 1 }), [274, 294, 314].map((y, i) => [P(ell(58, y, 5) + ell(72, y, 5), [coral, moss, mustard][i]), line(`M84 ${y}h16`, ink, 3)])),
    cut('M92 238C62 246 52 280 70 302C88 306 100 296 98 284C108 270 112 248 92 238z', '#647c8a'));
}

// ---- the ark ----
function arkParts(points, colors, tags, st = 'happy') {
  const X = [118, 252, 386, 520];
  return [line('M462 168Q540 196 604 128', paper, 3), limb('M604 250V112', 8, wood2), cut('M604 112L564 122L604 136z', mustard), cut('M490 178l16 2l-1 22l12 8l-6 9l-22 -9z', coral), cut('M530 180l16 -3l3 22l13 5l-5 10l-23 -5z', moss),
    cut('M396 40h34v64h-34z', slate), P('M392 36h42v12h-42z', deep), cut('M420 24C404 10 424 -6 440 6C462 0 470 24 450 28C442 34 426 34 420 24z', paper, { sh: 0.12 }),
    cut('M196 124L460 120L464 266L192 268z', '#e8c787'), line('M194 160H462M194 196H462M193 232H463', '#c9a262', 3), cut('M164 138L212 62L442 58L494 134z', coral), line('M190 112L472 108M202 86L458 83', '#b94f3c', 3), patch(238, 74, 44, 36, mustard, 5), patch(352, 86, 40, 34, sea2, -6),
    cut('M296 266V192Q328 160 360 192V266z', wood2), P(ell(348, 232, 4), mustard), cut(ell(238, 200, 23), paper, { dx: 2, dy: 3 }), P(ell(238, 200, 16), deep), cut(ell(414, 200, 23), paper, { dx: 2, dy: 3 }), P(ell(414, 200, 16), deep), line('M222 200h32M238 184v32M398 200h32M414 184v32', paper, 4),
    cut(box(306, 142, 44, 34), paper, { dx: 2, dy: 3 }), T(328, 169, '2', 28),
    line('M140 232H190M470 232H590M140 262V226M170 262V226M500 262V226M540 262V226M580 256V222', wood2, 8),
    cut('M10 218C32 250 62 260 100 262L560 262C598 260 616 236 632 196C648 336 604 452 500 476L146 478C52 456 6 344 10 218z', wood), P('M14 262C60 296 110 300 330 300C540 300 590 294 634 256L632 270C590 310 540 314 330 314C110 314 60 310 15 276z', wood2, { opacity: 0.55 }), P('M36 382C90 412 200 420 330 420C470 420 560 410 612 374L608 388C560 424 470 434 330 434C200 434 90 426 42 396z', wood2, { opacity: 0.45 }), P('M10 218C6 344 52 456 146 478L190 478C80 440 40 350 38 246z', '#fff2d0', { opacity: 0.16 }), P('M632 196C648 336 604 452 500 476L440 477C560 440 604 340 606 238z', '#1a1009', { opacity: 0.16 }),
    line('M66 280v10M190 306v9M320 440v9M450 306v9M590 274v10M186 452v9M448 440v9', '#5c3b20', 5), patch(304, 270, 34, 28, moss, 8), patch(52, 408, 40, 32, coral, 24), patch(540, 428, 40, 30, mustard, -24),
    X.map((x, i) => { const n = points[i] || 0, clip = `${G}w${i}`; return h('g', null, cut(ell(x, 356, 58), colors[i] || SEAT[i]), P(ell(x, 356, 47), n ? '#ffdf8a' : deep), !n && line(`M${x - 24} 374L${x + 8} 332M${x - 4} 382L${x + 24} 344`, sea2, 5, { opacity: 0.55 }),
      n > 0 && [h('clipPath', { id: clip }, h('circle', { cx: x, cy: 356, r: 47 })), h('g', { 'clip-path': `url(#${clip})` }, at(x - (i === 1 ? 10 : 0), 368, 0.76, HEAD[i](st)))], P(ell(x, 356, 47), 'none', { stroke: '#0f1c26', 'stroke-opacity': 0.35, 'stroke-width': 4 }),
      tags && [cut(box(x - 32, 398, 64, 46, 3), paper, { dx: 2, dy: 4 }), T(x, 434, String(n), 38)]); })];
}
export function ark({ points = [0, 0, 0, 0], colors = SEAT, tags = true, size } = {}) { begin(); return wrap(640, 500, size, arkParts(points, colors, tags)); }
const plank = (bent) => { const my = bent ? 350 : 190, q = (t, o) => { const u = 1 - t; return `${(12 * u * u + 300 * u * t + 288 * t * t).toFixed(0)} ${(330 * u * u + 2 * my * u * t + 50 * t * t + o).toFixed(0)}`; };
  return [line(bent ? 'M12 270Q150 300 288 2' : 'M12 270Q150 170 288 2', paper2, 5), line('M12 330V264M288 50V0', wood2, 9), cut(`M12 330Q150 ${my} 288 50L290 74Q152 ${my + 26} 14 354z`, wood), [0.12, 0.26, 0.4, 0.54, 0.68, 0.82, 0.94].map((t) => line(`M${q(t, 1)}L${q(t + 0.012, 23)}`, wood2, 7)), bent && [line('M146 276l10 10l-8 6l12 10', ink, 4), line('M112 250l-14 -18M140 238l-2 -22M166 232l12 -18', mustard, 6)]]; };
export function gangplank({ state = 'flat', size } = {}) { begin(); return wrap(300, 360, size, plank(state === 'bent')); }

// ---- places ----
const skyKids = () => [P('M0 0H1440V848H0z', sky), P('M0 0H1440V848H0z', `url(#${G})`),
  tornSheet((x) => 420 + Math.sin(x / 150) * 26 + Math.sin(x / 61) * 8, 0, 1440, 700, '#b9c9cc', 3), cut('M1440 0H0V120C120 190 210 96 330 128C430 176 560 178 660 110C780 60 850 150 960 142C1080 170 1160 84 1270 116C1340 150 1400 130 1440 104z', '#6f8896', { dy: 9 }), cut('M1440 0H0V44C90 104 190 30 300 52C420 100 520 90 610 40C740 10 840 74 930 66C1060 90 1140 26 1240 44C1330 72 1390 60 1440 36z', slate, { dy: 8 }),
  cut(cloudD(1210, 200, 1.15), '#e4e6dd', { dy: 9 }), cut(cloudD(120, 250, 0.9), '#cfd8d6', { dy: 8 })];
export function background({ size } = {}) { begin(); return wrap(1440, 848, size, skyKids(),
  cut(torn((x) => 532 - 108 * Math.exp(-(((x - 640) / 120) ** 2)) - 60 * Math.exp(-(((x - 790) / 80) ** 2)), 400, 1000, 620, 9, 2), '#7c8d74', { sh: 0.15 }), cut(box(632, 366, 18, 62), paper, { dx: 2, dy: 2 }), P('M628 368l13 -16l13 16z', coral), P('M633 388h16v12h-16z', coral),
  drops(60, 1440, 560, 5, '#eef4f1', 0.6, 1.1), wave(512, 96, 20, -30, 1440, 848, sea1), wave(556, 128, 28, -90, 1440, 848, '#6595ab'), wave(604, 150, 34, -40, 1440, 848, sea2),
  cut('M70 470L172 468L178 720L64 720z', wood2, { dx: 8, dy: 4 }), line('M92 492V700M118 500V640M148 490V700', '#6d4630', 4), cut(ell(121, 470, 53, 13), wood, { dx: 2, dy: 4 }), line('M68 560Q120 580 176 558M67 576Q120 596 177 574', paper2, 8)); }
export function foreground({ size } = {}) { begin(); const r = rnd(21), slabs = [];
  for (let x = -10; x < 900; x += 115) slabs.push(cut(box(x, 694 + r() * 4, 109, 40, 3), r() > 0.5 ? '#a08a6d' : '#ae987a', { dx: 2, dy: 5 }));
  return wrap(1440, 848, size, wave(668, 140, 34, 800, 1440, 848, sea3), wave(728, 170, 40, 850, 1440, 848, '#265069'),
    cut('M0 700H908L904 848H0z', '#6d5b47', { dx: 9, dy: 0 }), [0, 1].map((k) => Array.from({ length: 8 }, (_, i) => cut(box(i * 112 - 40 + k * 50, 742 + k * 54, 104, 48, 4), (i + k) % 3 ? '#7b6852' : '#86735b', { dx: 1, dy: 3 }))), slabs,
    cut('M878 700C868 668 872 656 868 646H922C918 656 922 668 912 700z', deep), P('M862 640h66v12h-66z', slate), line('M872 676Q894 690 918 676', paper2, 8),
    cut('M886 716L930 714L934 848H882z', wood2, { dx: 6, dy: 3 }), line('M900 730V830M916 736V800', '#6d4630', 4), wave(808, 160, 30, -70, 1440, 848, sea4)); }
export function rain({ density = 1, size } = {}) { begin(); return wrap(1440, 848, size, drops(Math.round(45 * density), 1440, 848, 12, '#e9f3f3', 0.75, 1.5)); }
export function sign({ variant = 'wide', size } = {}) { begin(); const [w, hh] = variant === 'small' ? [420, 120] : [900, 230];
  return wrap(w, hh, size, g(`rotate(-0.6 ${w / 2} ${hh / 2})`, cut(tornBox(12, 12, w - 24, hh - 24, 8), mustard, { dx: 6, dy: 9 })), g(`rotate(0.4 ${w / 2} ${hh / 2})`, cut(tornBox(20, 20, w - 42, hh - 40, 4), paper, { dx: 2, dy: 3 })), g(`rotate(-32 34 28)`, cut(box(-8, 18, 84, 22), sea1, { dx: 2, dy: 2 })), g(`rotate(30 ${w - 34} 28)`, cut(box(w - 78, 18, 84, 22), coral, { dx: 2, dy: 2 }))); }
export function cloud({ size } = {}) { begin(); return wrap(200, 190, size, P([[40, 92], [72, 104], [104, 90], [136, 106], [166, 92], [54, 140], [90, 146], [124, 142], [152, 150]].map(([x, y]) => drop(x, y, 1)).join(''), '#dcedf1'), cut(cloudD(100, 62, 0.92), slate), P('M58 50Q72 34 88 44', 'none', { stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.4 }), eye(84, 58, 7, 'idle'), eye(116, 58, 7, 'idle'), line('M92 76q8 -6 16 0', ink, 3.5)); }
export function splash({ size } = {}) { begin(); return wrap(260, 150, size, cut('M10 140C24 96 34 80 28 50C50 66 60 80 66 98C74 64 84 40 78 10C104 34 114 60 116 88C126 60 144 40 172 26C160 56 160 76 164 98C178 76 200 62 228 58C212 82 220 110 250 140z', '#e6eee9', { dy: 3 }), cut('M30 140C42 112 48 100 46 80C62 92 70 106 74 118C84 92 94 74 92 48C108 70 116 92 118 112C128 90 140 76 154 66C148 86 150 104 154 118C168 100 182 90 204 82C194 100 204 124 226 140z', sea2, { sh: 0 }), P(ell(50, 26, 7) + ell(120, 12, 8) + ell(204, 30, 7) + ell(240, 84, 5) + ell(12, 84, 5), '#e6eee9'), line('M4 142Q130 154 256 142', '#e6eee9', 7)); }

// ---- cut letters ----
const LET = { R: [98, 'M6 4L64 1Q98 6 94 40Q92 62 72 71L99 117L65 120L44 78L38 78L39 118L8 120zM37 27L56 26Q65 28 64 40Q62 51 53 52L38 53z'], O: [102, 'M50 -1C82 -1 103 26 101 62C99 98 78 122 48 121C18 120 -2 94 0 58C2 24 20 -1 50 -1zM51 29C36 30 30 44 30 60C30 78 37 92 50 92C63 92 71 78 71 60C71 44 64 29 51 29z'], M: [120, 'M3 120L10 3L40 1L60 55L82 2L112 5L119 117L88 120L85 62L67 105L52 105L36 62L33 119z'], F: [86, 'M6 4L84 0L86 29L38 31L38 48L74 46L75 73L38 75L39 118L8 120z'], T: [97, 'M0 4L96 0L97 31L64 32L66 118L33 120L32 33L1 34z'], W: [130, 'M0 3L31 0L43 68L57 19L74 18L89 67L98 0L130 3L109 120L80 120L65 74L50 120L22 119z'] };
const word = (s, x, y, k, fills, seed) => { const r = rnd(seed), out = []; [...s].forEach((c, i) => { const [w, d] = LET[c]; out.push(g(`translate(${x.toFixed(1)} ${(y + (r() - 0.5) * 8 * k).toFixed(1)}) scale(${k}) rotate(${((r() - 0.5) * 7).toFixed(1)} 50 60)`,
  c === 'O' && k > 0.9 && [P(ell(50, 60, 26, 36), deep), P(ell(41, 60, 9) + ell(60, 60, 9), '#fffaf0'), P(ell(i === 1 ? 45 : 37, 61, 4.5) + ell(i === 1 ? 64 : 56, 61, 4.5), ink)], cut(d, fills[i % fills.length], { dx: 5, dy: 7, sh: 0.42, edge: 0.7 }))); x += (w + 7) * k; }); return out; };
const titleParts = () => [word('ROOM', 14, 8, 1, [paper, mustard, coral, paper], 4), word('FOR', 14, 164, 0.52, [paper], 9), word('TWO', 178, 140, 0.83, [mustard, paper, coral], 15)];
export function title({ size } = {}) { begin(); return wrap(480, 265, size, titleParts()); }

export function phoneBg({ size } = {}) { begin(); const s = wrap(390, 844, size, P('M0 0H390V844H0z', slate), P('M0 0H390V844H0z', `url(#${G})`), cut('M390 0H0V54C40 84 90 40 140 58C190 84 240 74 280 46C320 30 360 60 390 44z', deep, { dy: 7 }), drops(30, 390, 700, 31, '#b9cfd6', 0.3, 0.9), wave(716, 78, 18, -20, 390, 844, sea2), wave(754, 96, 22, -60, 390, 844, sea3), wave(796, 110, 24, -30, 390, 844, sea4)); s.setAttribute('preserveAspectRatio', 'xMidYMax slice'); s.setAttribute('height', '100%'); s.style.overflow = 'hidden'; return s; }

// the box: also saved as cover.svg
export function cover({ size } = {}) { begin(); const s = wrap(400, 400, size, P('M0 0H400V400H0z', slate), P('M0 0H400V400H0z', `url(#${G})`), tornSheet((x) => 236 + Math.sin(x / 50) * 12, 0, 400, 400, '#8fa9b5', 6), cut('M400 0H0V26C40 50 80 14 130 28C190 50 230 40 280 20C330 10 370 34 400 22z', deep, { dy: 6 }), drops(40, 400, 330, 14, '#dbe8ea', 0.5, 0.75),
  wave(312, 56, 12, -20, 400, 400, sea1), at(180, 216, 0.36, arkParts([0, 0, 1, 1], SEAT, false)), wave(366, 70, 15, -30, 400, 400, sea2),
  at(-10, 238, 0.5, figure(0, 'link')), at(208, 238, 0.5, g('scale(-1 1)', figure(1, 'link'))), wave(384, 84, 14, -50, 400, 400, sea4), at(20, 18, 0.77, titleParts())); s.setAttribute('width', 400); s.setAttribute('height', 400); s.style.overflow = 'hidden'; return s; }
