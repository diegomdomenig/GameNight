// Vanishing Ink: every drawing in the game. See ART.md for the catalogue.
// Light always falls from the upper left; every object has a warm ink outline, a lit side and a shadow to the lower right.
import { h, token } from '/public/client.js';

// ---------- colours and lettering ----------
export const INK = '#2B1D14';
export const PALETTE = {
  walnutDark: '#24140C', walnut: '#3B2417', walnutLit: '#5A3822', lamp: '#F2C879', parchment: '#F1E2BF', parchmentLit: '#FBF1D8', parchmentShade: '#D9C08C',
  ink: INK, pencil: '#6E675E', brick: '#9E3B2C', brass: '#C9973A', brassLit: '#F3D58A', brassDark: '#7A5414', gold: '#E8B84A', red: '#E0342B', leather: '#2F3B33', leatherLit: '#435247', cream: '#FBF1D8',
};
export const GOODS = {
  silk: { name: 'Silk', mark: 'S', color: '#1F7A8C', light: '#6BC0C6', dark: '#0E4655', pale: '#CFE8E6' },
  tea: { name: 'Tea', mark: 'T', color: '#5B8C3A', light: '#9CC36B', dark: '#305220', pale: '#DDE9C4' },
  spice: { name: 'Spice', mark: 'P', color: '#D9772B', light: '#F5B067', dark: '#8E3F0E', pale: '#F8DDBC' },
  amber: { name: 'Amber', mark: 'A', color: '#E0A820', light: '#FBDC7C', dark: '#8F5D08', pale: '#FAEBB8' },
  wine: { name: 'Wine', mark: 'W', color: '#6B3A6E', light: '#AE7BB0', dark: '#3B1A41', pale: '#E6D4E5' },
};
export const GOOD_IDS = Object.keys(GOODS);
export const PATRONS = {
  silk: { name: 'Madame Ruffle', line: 'I shall not be seen in cotton.' }, tea: { name: 'Colonel Steep', line: 'Civilisation is a hot drink.' },
  spice: { name: 'Auntie Pepper', line: 'If nobody is crying, add more.' }, amber: { name: 'Professor Resin', line: 'The gnat inside is called Gerald.' },
  wine: { name: 'Father Cork', line: 'For the cellar. Strictly for the cellar.' },
};
export const EMBLEMS = ['ship', 'key', 'lantern', 'owl'];
export const FONT = {
  serif: '"Hoefler Text",Baskerville,"Iowan Old Style",Georgia,"Noto Serif",serif',
  text: 'Baskerville,"Iowan Old Style",Palatino,Georgia,"Noto Serif",serif',
  caps: 'Copperplate,"Copperplate Gothic Bold","Hoefler Text",Georgia,"Noto Serif",serif',
  num: 'Baskerville,"Big Caslon",Palatino,"Noto Serif",Georgia,serif',
  script: '"Snell Roundhand","Apple Chancery","Dancing Script",cursive',
};
// Each seat signs in its own hand
const HANDS = [
  { f: '"Snell Roundhand","Dancing Script",cursive', w: 700, k: 1 }, { f: 'SignPainter,"SignPainter-HouseScript","Savoye LET","Snell Roundhand",cursive', w: 400, k: 1.08 },
  { f: '"Bradley Hand","Bradley Hand Bold",cursive', w: 700, k: 0.92 }, { f: '"Apple Chancery","Savoye LET",cursive', w: 400, k: 0.92 },
];

// ---------- small drawing tools ----------
let uid = 0;
const nid = (p) => `vi-${p}-${++uid}`;
const P = (d, fill, x) => h('path', { d, fill: fill || 'none', ...x });
const L = (d, stroke, w, x) => h('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...x });
const C = (cx, cy, r, fill, x) => h('circle', { cx, cy, r, fill, ...x });
const E = (cx, cy, rx, ry, fill, x) => h('ellipse', { cx, cy, rx, ry, fill, ...x });
const R = (x, y, width, height, rx, fill, o) => h('rect', { x, y, width, height, rx, fill, ...o });
const G = (x, ...k) => h('g', x, ...k);
const at = (x, y, s, ...k) => G({ transform: `translate(${x} ${y}) scale(${s})` }, ...k);
const O = (w = 1.8) => ({ stroke: INK, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
const T = (x, y, str, o = {}) => h('text', { x, y, 'font-family': o.font || FONT.serif, 'font-size': o.size || 20, 'font-weight': o.weight || 700, 'font-style': o.italic ? 'italic' : null, 'text-anchor': o.anchor || 'middle', fill: o.fill || INK, 'letter-spacing': o.ls, class: o.class, opacity: o.opacity, style: { fontVariantNumeric: 'lining-nums' } }, str);
const stops = (list) => list.map(([o, c, a]) => h('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }));
const lin = (id, list, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => h('linearGradient', { id, x1, y1, x2, y2 }, stops(list));
const rad = (id, list, cx = 0.35, cy = 0.3, r = 0.8) => h('radialGradient', { id, cx, cy, r }, stops(list));
const u = (id) => `url(#${id})`;
function rng(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (s) => [...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const f1 = (n) => Math.round(n * 10) / 10;
// Finished drawing: an <svg> with a viewBox. size = width in px (or omit and size it with CSS). x, y place it inside another svg.
function art(w, ht, o, ...k) {
  const W = o.size || (o.width ? w : null);
  return h('svg', { class: ('vi-art ' + (o.class || '')).trim(), viewBox: `0 0 ${w} ${ht}`, width: W || (o.x != null ? w : null), height: W ? f1(W * ht / w) : (o.x != null ? ht : null), x: o.x, y: o.y, 'aria-hidden': o.title ? null : 'true', role: o.title ? 'img' : null, 'aria-label': o.title, style: { overflow: 'visible' } }, ...k);
}
let pen;
function measure(text, font) { if (!pen) pen = document.createElement('canvas').getContext('2d'); pen.font = font; return pen.measureText(text).width; }
export function wrapText(text, width, size, font = FONT.serif, weight = 700) {
  const out = []; let line = '';
  for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (line && measure(t, `${weight} ${size}px ${font}`) > width) { out.push(line); line = w; } else line = t; }
  return line ? [...out, line] : out;
}
// Same number of lines, but evenly filled, so no word is left alone on the last one
function balanced(text, width, size, font, weight) { const n = wrapText(text, width, size, font, weight).length; let w = width; while (w > 40 && wrapText(text, w - 6, size, font, weight).length === n && wrapText(text, w - 6, size, font, weight).every((l) => measure(l, `${weight || 700} ${size}px ${font || FONT.serif}`) <= w)) w -= 6; return wrapText(text, w, size, font, weight); }
const lines = (x, y, text, width, size, o = {}) => balanced(text, width, size, o.font, o.weight).map((s, i) => T(x, y + i * (o.lead || size * 1.14), s, { size, ...o }));
// Largest size at which a name fits
function fit(text, width, size, font, weight = 700) { const m = measure(text, `${weight} 100px ${font}`) / 100 || 1; return Math.min(size, width / m); }
const mix = (a, b, t) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// ---------- the five goods, each in a 100 x 100 box ----------
const drawGood = {
  silk() {
    const g = nid('s'), r = nid('r'), c = nid('c'), v = GOODS.silk;
    let waves = ''; for (let y = 50; y < 96; y += 11) { waves += `M4 ${y}`; for (let i = 0; i < 9; i++) waves += `q4.5 ${i % 2 ? 6 : -6} 9 0`; }
    return [h('defs', null, lin(g, [[0, v.dark], [0.25, v.color], [1, '#2E93A3']]), lin(r, [[0, '#A7DFDF'], [0.3, '#3FA0AE'], [1, v.dark]]), h('clipPath', { id: c }, P('M13 30C12 52 17 68 10 84C17 93 26 83 34 89C42 95 50 85 58 90C65 94 71 87 77 89C80 70 74 52 77 30Z'))),
      E(50, 92, 42, 5, '#000', { opacity: 0.22 }),
      P('M13 30C12 52 17 68 10 84C17 93 26 83 34 89C42 95 50 85 58 90C65 94 71 87 77 89C80 70 74 52 77 30Z', u(g), O(2)),
      G({ 'clip-path': u(c) }, L(waves, '#BDE8E4', 2.4, { opacity: 0.85 }), P('M28 38C33 58 24 74 30 96L40 96C35 76 42 58 36 38Z', v.dark, { opacity: 0.45 }), P('M54 38C59 58 50 74 55 96L65 96C61 76 67 58 62 38Z', v.dark, { opacity: 0.45 }), P('M16 38C19 55 18 72 14 90L20 90C24 70 24 55 22 38Z', '#fff', { opacity: 0.28 }), R(0, 36, 90, 9, 0, v.dark, { opacity: 0.4 })),
      R(6, 11, 78, 29, 14, u(r), O(2)), L('M16 18H66', '#fff', 3, { opacity: 0.55 }), L('M14 33H70', v.dark, 1.4, { opacity: 0.5 }),
      E(83, 25.5, 9, 14.5, '#D7ECE6', O(2)), L('M83 25.5c2-4 5 0 3 4s-7 3-7-4 4-12 7-9', v.color, 2), C(83, 25.5, 2.4, PALETTE.brassDark),
      P('M37 10.5h9c3 8 3 21 0 30h-9c3-9 3-22 0-30z', PALETTE.gold, O(1.6)), L('M39 13c2 8 2 17 0 25', '#FFF0BF', 1.6),
      P('M39 40L36 58Q42 62 48 58L45 40Z', PALETTE.gold, O(1.5)), L('M39.5 47L38.5 58M42 47V60M44.5 47L45.5 58', PALETTE.brassDark, 1.1)];
  },
  tea() {
    const a = nid('a'), b = nid('b'), v = GOODS.tea;
    return [h('defs', null, lin(a, [[0, '#86B457'], [1, '#4A7A2E']], 0, 0, 1, 1), lin(b, [[0, v.dark], [1, '#1F3914']])),
      E(52, 92, 40, 5, '#000', { opacity: 0.24 }),
      P('M66 32L87 26V78L66 90Z', u(b), O(2)), R(15, 32, 51, 58, 2, u(a), O(2)),
      P('M12 24L34 17H90L68 24Z', '#B7D68A', O(1.8)), P('M12 24H68V34H12Z', '#A3C872', O(2)), P('M68 24L90 17V27L68 34Z', '#3E6726', O(2)),
      L('M15 27H64', '#fff', 1.8, { opacity: 0.6 }), E(51, 18, 7, 3, PALETTE.brassDark), P('M46 17C44 9 58 9 56 17Z', PALETTE.brass, O(1.6)), L('M49 13q2-2 4-1', '#FFF3C8', 1.6),
      E(40.5, 61, 20, 23, '#F6EBCB', O(1.6)), E(40.5, 61, 16.8, 19.8, 'none', { stroke: PALETTE.brass, 'stroke-width': 1.3 }),
      P('M29 73C25 55 36 45 52 47C55 63 46 76 31 74Z', v.color, O(1.7)), P('M29 73C36 66 44 58 52 47C55 63 46 76 31 74Z', v.dark, { opacity: 0.5 }), L('M26 78C33 69 42 59 50 49M35 66l-1-9M41 60l-1-8M37 66l9 1M43 58l7 0', '#EAF3D2', 1.5),
      L('M19 38V84', '#fff', 2.4, { opacity: 0.35 }), P('M10 89q5-6 9-1q-5 4-9 1zM70 91q6-5 9 0q-5 4-9 0zM22 93q5-4 8 0q-4 3-8 0z', v.dark, O(1))];
  },
  spice() {
    const heap = (x, y, s, c1, c2, c3) => at(x, y, s, P('M-19 0C-12-8-7-26 0-33C7-26 12-8 19 0Z', c1, O(1.8 / s)), P('M0-33C7-26 12-8 19 0H3C8-10 4-24 0-33Z', c3, { opacity: 0.75 }), L('M-10-5C-7-12-4-20-2-25', c2, 2.6, { opacity: 0.9 }), P('M-23 0H23C22 12 14 18 8 18H-8C-14 18-22 12-23 0Z', PALETTE.brass, O(1.8 / s)), P('M6 18C16 16 22 10 23 0H12C13 8 11 14 6 18Z', PALETTE.brassDark, { opacity: 0.7 }), L('M-17 5C-15 10-12 13-8 14', '#FFF0BF', 2.4), E(0, 0, 23, 3.5, PALETTE.brassLit, O(1.4 / s)), P('M-19 0C-10 2.5 10 2.5 19 0L15-5H-15Z', c1));
    return [E(50, 91, 44, 5, '#000', { opacity: 0.24 }),
      heap(24, 55, 0.86, '#B8331F', '#E8694A', '#6E170D'), heap(76, 55, 0.86, '#E9B02B', '#FCE08A', '#A46C0B'), heap(50, 68, 1.18, GOODS.spice.color, '#FFC58A', GOODS.spice.dark),
      G({ transform: 'translate(84 86)' }, [0, 60, 120, 180, 240, 300].map((r) => P('M0 0C-3-4-2-8 0-10C2-8 3-4 0 0Z', '#7A3B1C', { transform: `rotate(${r})`, stroke: INK, 'stroke-width': 1 })), C(0, 0, 1.8, '#E3A05A')),
      C(14, 88, 2.2, '#B8331F', O(0.8)), C(21, 91, 1.8, '#3B1A10'), C(9, 82, 1.6, '#3B1A10')];
  },
  amber() {
    const a = nid('a'), v = GOODS.amber;
    return [h('defs', null, rad(a, [[0, '#FFF0A8'], [0.45, '#F2BC35'], [1, '#B9730C']], 0.4, 0.42, 0.65)),
      E(52, 90, 38, 6, '#000', { opacity: 0.22 }), E(56, 89, 26, 4, '#F8C94A', { opacity: 0.5 }),
      P('M30 13L62 8L84 27L92 56L74 85L40 90L13 74L8 42Z', u(a), O(2.2)),
      P('M30 13L62 8L54 25L34 29Z', '#FFF6CC', { opacity: 0.9 }), P('M30 13L34 29L22 47L8 42Z', '#FFE58C', { opacity: 0.85 }), P('M62 8L84 27L70 38L54 25Z', '#F9CE55', { opacity: 0.7 }), P('M84 27L92 56L76 62L70 38Z', '#C07A10', { opacity: 0.75 }), P('M92 56L74 85L66 72L76 62Z', '#8F5606', { opacity: 0.8 }), P('M74 85L40 90L42 77L66 72Z', '#A5690A', { opacity: 0.8 }), P('M40 90L13 74L26 66L42 77Z', '#C98614', { opacity: 0.7 }), P('M13 74L8 42L22 47L26 66Z', '#F0B52E', { opacity: 0.7 }),
      L('M34 29L54 25L70 38L76 62L66 72L42 77L26 66L22 47ZM30 13L34 29M62 8L54 25M84 27L70 38M92 56L76 62M74 85L66 72M40 90L42 77M13 74L26 66M8 42L22 47', '#8A5406', 1.1, { opacity: 0.75 }),
      // Gerald
      G({ transform: 'translate(49 52) rotate(-16)' }, E(-7, -8, 5, 10, '#fff', { opacity: 0.75, stroke: INK, 'stroke-width': 0.9, transform: 'rotate(-38 -7 -8)' }), E(8, -8, 5, 10, '#fff', { opacity: 0.75, stroke: INK, 'stroke-width': 0.9, transform: 'rotate(38 8 -8)' }),
        L('M-3 2L-11 6L-13 12M3 2L11 6L13 12M-3 6L-9 12L-8 17M3 6L9 12L8 17M-2-9L-6-15M2-9L6-15', INK, 1.5), E(0, 5, 4, 8.5, INK), C(0, -6, 4.6, INK), C(-1.8, -7, 1.3, '#fff'), C(1.8, -7, 1.3, '#fff'), P('M0-1L-5-3.5V2ZM0-1L5-3.5V2Z', PALETTE.red)),
      L('M36 18L52 14.5', '#fff', 3.2), L('M20 36L26 27', '#fff', 2.6, { opacity: 0.9 })];
  },
  wine() {
    const a = nid('a'), g = nid('g'), c = nid('c'), v = GOODS.wine, body = 'M36 30C36 41 13 46 13 67C13 84 25 91 42 91C59 91 71 84 71 67C71 46 48 41 48 30V15H36Z';
    return [h('defs', null, lin(a, [[0, '#A974AC'], [0.35, v.color], [1, '#2C1031']], 0, 0, 1, 0.5), h('clipPath', { id: c }, P(body)), lin(g, [[0, '#8E2447'], [1, '#54122B']])),
      E(50, 91, 40, 5, '#000', { opacity: 0.24 }),
      // glass
      P('M69 55H93C94 69 89 75 82 76V87H89C91 90 90 91 88 91H74C72 91 71 90 73 87H80V76C73 75 68 69 69 55Z', '#EFE7EE', { ...O(1.7), 'fill-opacity': 0.9 }), P('M70.5 63H91.5C91 70 87 74 81 74C75 74 71 70 70.5 63Z', u(g)), E(81, 63, 10.5, 1.8, '#C05277'), L('M73 58V67', '#fff', 1.8),
      P(body, u(a), O(2.2)), G({ 'clip-path': u(c) }, P('M50 40C74 48 74 76 52 94H78V36Z', '#1C0720', { opacity: 0.45 }), L('M22 58C18 66 20 76 26 82', '#E9CDEB', 4, { opacity: 0.85 }), L('M39.5 32V24', '#E9CDEB', 2.4, { opacity: 0.8 })),
      P('M22 60C34 56 50 56 62 60V79C50 83 34 83 22 79Z', '#F6EBCB', O(1.6)), L('M26 63C36 60 48 60 58 63M26 76.5C36 79 48 79 58 76.5', PALETTE.brass, 1.2), P('M42 64.5C45 68 47 69 47 72A5 4.6 0 0 1 37 72C37 69 39 68 42 64.5Z', '#8E2447'),
      P('M34 14H50V24C50 28 48 26 47 30C46 33 44 32 44 28C43 26 41 27 41 30C40 35 37 34 37 29C36 26 34 28 34 24Z', PALETTE.brick, O(1.7)), L('M37 17V24', '#E58D74', 2), P('M37 5H47L48.5 14H35.5Z', '#D8AE74', O(1.7)), L('M39 8h1M43 10h2M39 12h2', '#8A5F2E', 1.3)];
  },
};
// Bare picture of one good. good: silk|tea|spice|amber|wine
export function goodIcon(good, o = {}) { return art(100, 100, { ...o, class: `vi-good vi-good-${good} ${o.class || ''}` }, ...drawGood[good]()); }

// ---------- cards ----------
// Goods card, 100 x 140. state: normal|selected|promised|twice|dim. tag: small word on a clip. ghost: arriving outline
export function goodCard(good, o = {}) {
  const v = GOODS[good], s = o.state || 'normal', bg = nid('b'), pap = nid('p'), hot = s === 'twice' ? PALETTE.red : s === 'selected' ? PALETTE.gold : null;
  return art(100, 140, { ...o, title: o.title || v.name, class: `vi-card vi-card-${s} ${o.class || ''}` },
    h('defs', null, rad(bg, [[0, '#FFFDF2'], [0.55, v.pale], [1, mix(v.pale, v.color, 0.55)]], 0.38, 0.3, 0.85), lin(pap, [[0, '#FFF9E8'], [1, '#EBD9B2']], 0, 0, 1, 1)),
    R(4, 5, 98, 138, 10, '#000', { opacity: 0.28 }), R(0.5, 2.5, 99, 138.5, 9, '#B79B67'),
    hot && R(-4, -4, 108, 147, 12, 'none', { stroke: hot, 'stroke-width': 7, 'stroke-dasharray': s === 'twice' ? '13 7' : null, class: 'vi-rim' }),
    R(0.5, 0.5, 99, 138, 9, u(pap), { stroke: '#8D7345', 'stroke-width': 0.8 }),
    R(5, 5, 90, 129, 6, v.color), R(5, 5, 90, 129, 6, 'none', { stroke: v.dark, 'stroke-width': 1.2 }), L('M8 128V11Q8 8 11 8H89', v.light, 1.5, { opacity: 0.8 }),
    R(10, 10, 80, 93, 4, u(bg), { stroke: v.dark, 'stroke-width': 1.2 }), P('M10.6 84Q50 78 89.4 84V99Q89.4 102.4 86 102.4H14Q10.6 102.4 10.6 99Z', v.color, { opacity: 0.28 }),
    at(12, 24, 0.78, ...drawGood[good]()),
    C(17, 17, 11.5, v.color, { stroke: '#FFF6DE', 'stroke-width': 1.8 }), T(17, 23, v.mark, { size: 17, font: FONT.caps, fill: '#FFF9E8' }),
    T(50, 125, v.name.toUpperCase(), { size: 21.5, font: FONT.caps, fill: '#FFF9E8', ls: 0.3 }),
    (o.tag || s === 'promised') && G({ class: 'vi-promised' }, P('M54 -7L98 -3L96 17L52 13Z', PALETTE.parchment, O(1.4)), C(59, 3.5, 2, PALETTE.brick), L('M65 3L91 5.5M65 8L84 9.5', INK, 1.6, { opacity: 0.7 })),
    s === 'dim' && R(0.5, 0.5, 99, 138, 9, PALETTE.walnutDark, { opacity: 0.55 }));
}
// Card back: a merchant's scale in brass on brick
export function cardBack(o = {}) {
  const d = []; for (let y = 0; y < 7; y++) for (let x = 0; x < 6; x++) d.push(`M${12 + x * 15.2} ${12 + y * 16.5}l5 6l-5 6l-5-6z`);
  return art(100, 140, { ...o, class: 'vi-card vi-card-back ' + (o.class || '') }, R(4, 5, 98, 138, 10, '#000', { opacity: 0.28 }), R(0.5, 2.5, 99, 138.5, 9, '#B79B67'), R(0.5, 0.5, 99, 138, 9, PALETTE.parchmentLit, { stroke: '#8D7345', 'stroke-width': 0.8 }), R(5, 5, 90, 129, 6, PALETTE.brick, { stroke: '#5E1D14', 'stroke-width': 1.2 }),
    P(d.join(''), '#B9523F', { opacity: 0.8 }), R(9, 9, 82, 121, 4, 'none', { stroke: PALETTE.brassLit, 'stroke-width': 1.4 }),
    E(50, 70, 31, 38, '#7E2A1E', { stroke: PALETTE.brassLit, 'stroke-width': 2 }), at(26, 42, 0.48, scaleArt(PALETTE.brassLit)));
}
const scaleArt = (c) => L('M50 14V92M32 96H68M18 28H82M18 28L4 62M18 28L32 62M82 28L68 62M82 28L96 62M2 62C4 76 32 76 34 62ZM66 62C68 76 96 76 98 62Z', c, 5);

// ---------- people: the five patrons, bust in a 120 x 140 box ----------
const eye = (x, y, r = 2.4) => [E(x, y, r * 1.5, r * 1.25, '#fff', O(0.9)), C(x + 0.4, y + 0.3, r * 0.75, INK), C(x - 0.3, y - 0.5, r * 0.25, '#fff')];
const drawPatron = {
  silk() {
    const w = nid('w'), curls = [];
    for (let i = 0; i < 4; i++) curls.push(...[-1, 1].map((s) => G({ transform: `translate(${60 + s * (25 + i * 0.5)} ${88 - i * 14})` }, E(0, 0, 9, 7, '#E9E4DA', O(1.4)), L(`M${s * 4} 1c0-4 ${-s * 7}-4 ${-s * 7} 0s${s * 5} 3 ${s * 5} 0`, '#9C9387', 1.4))));
    const ruff = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, x = 60 + Math.cos(a) * 41, y = 113 + Math.sin(a) * 14; ruff.push([y, E(x, y, 7.5, 6.5, '#FFFDF6', O(1.3))]); }
    ruff.sort((a, b) => a[0] - b[0]);
    return [h('defs', null, lin(w, [[0, '#FFFDF6'], [1, '#BDB4A6']], 0, 0, 1, 0.6)),
      P('M10 140C12 122 30 114 60 114C90 114 108 122 110 140Z', GOODS.silk.color, O(2)), L('M24 140C27 130 32 126 36 124M44 140V128M76 140V128M96 140C93 130 88 126 84 124', GOODS.silk.light, 2.4),
      P('M33 82C24 50 28 20 60 16C92 20 96 50 87 82Z', u(w), O(2)), L('M42 28C46 40 44 54 38 66M54 20C56 34 54 44 50 52M68 20C68 34 70 44 74 52M80 30C78 42 80 54 84 66', '#A79D8E', 1.6), ...curls,
      // the ship in her hair
      G({ transform: 'translate(60 17)' }, P('M-15 0H15C13 8 8 9 0 9S-13 8-15 0Z', '#7B4A24', O(1.5)), L('M0 0V-17', INK, 1.8), P('M1.5-16C10-13 10-5 1.5-3Z', '#FFF6DE', O(1.2)), P('M-1.5-13C-9-10-9-4-1.5-2Z', '#FFF6DE', O(1.2)), P('M0-17L8-19.5L0-22Z', PALETTE.brick), L('M-18 9q4-4 8 0t8 0t8 0t8 0', GOODS.silk.light, 2.6)),
      ...ruff.filter((r) => r[0] < 113).map((r) => r[1]), R(51, 88, 18, 22, 6, '#E9BE9F', O(1.6)), E(60, 112, 30, 8, '#D8D2C4'),
      E(60, 76, 19, 23, '#F6D3B8', O(1.8)), P('M66 55C80 60 82 88 66 98C74 86 74 68 66 55Z', '#D99C7C', { opacity: 0.55 }), E(47.5, 82, 4.5, 3, '#EE8C80', { opacity: 0.75 }), E(72, 82, 4.5, 3, '#EE8C80', { opacity: 0.75 }),
      L('M46 71C49 75 54 75 56 72M64 72C66 75 71 75 74 71', INK, 2), L('M47 73l-2.5 2.5M50 75l-1.5 3M70 75l1.5 3M73 73l2.5 2.5', INK, 1.2), L('M45 63C49 58 54 59 56 62M64 62C66 59 71 58 75 63', '#6E655A', 2), L('M60 71C58 77 56 80 59 82C61 83 62 82 63 81', '#A8674B', 1.7), P('M54 90C57 87 59 88 60 89C61 88 63 87 66 90C63 94 57 94 54 90Z', '#B5232F', O(0.8)), C(70, 88, 1.3, INK),
      ...ruff.filter((r) => r[0] >= 113).map((r) => r[1]), P('M53 122L60 117L67 122L60 131Z', GOODS.silk.light, O(1.5)), L('M57 121l3-2', '#fff', 1.4)];
  },
  tea() {
    const m = nid('m');
    return [h('defs', null, lin(m, [[0, '#FFFBE9'], [1, '#CDBE98']], 0, 0, 1, 0.7)),
      P('M8 140C10 118 32 108 60 108S110 118 112 140Z', GOODS.tea.color, O(2)), P('M60 110L46 140H74Z', '#F6EBCB', O(1.5)), P('M60 110L48 118L60 128L72 118Z', GOODS.tea.dark, O(1.5)),
      P('M8 126C12 114 24 111 32 114L30 124C22 122 14 124 10 130ZM112 126C108 114 96 111 88 114L90 124C98 122 106 124 110 130Z', PALETTE.brass, O(1.6)), L('M12 128v6M18 125v7M24 124v7M108 128v6M102 125v7M96 124v7', PALETTE.brass, 2.4),
      // medal: a tea bag tag
      L('M84 124L86 131', '#fff', 1.4), P('M81 131h10v9h-10z', '#FFF6DE', O(1.2)), P('M83.5 138c0-4 3-5 5-5c0 4-2 6-5 5z', GOODS.tea.color), C(28, 132, 4, PALETTE.gold, O(1.2)),
      E(38, 78, 5, 7, '#E2A07C', O(1.6)), E(82, 78, 5, 7, '#E2A07C', O(1.6)), P('M38 64C38 98 46 112 60 112S82 98 82 64Z', '#EFB18C', O(1.8)), P('M72 62C76 90 70 106 62 112C76 110 82 96 82 64Z', '#B96E4C', { opacity: 0.5 }),
      E(46, 87, 6, 4.5, '#DE6B53', { opacity: 0.65 }), E(75, 87, 6, 4.5, '#DE6B53', { opacity: 0.65 }), ...eye(50, 74), ...eye(70, 74), C(70, 74, 8.5, '#fff', { opacity: 0.28 }), C(70, 74, 8.5, 'none', { stroke: PALETTE.brass, 'stroke-width': 2.4 }), L('M78 78C82 92 86 104 82 116', PALETTE.brass, 1.4), L('M65 69l5-2', '#fff', 1.8), L('M43 66C46 62 52 62 55 66', '#EFE6CF', 3.6),
      P('M55 76C54 84 51 88 56 90C59 92 62 92 65 90C69 88 66 84 65 76Z', '#E58F6C', O(1.4)),
      P('M60 91C52 86 42 90 38 95C34 99 29 97 29 91C24 100 32 107 41 105C50 103 56 99 60 97C64 99 70 103 79 105C88 107 96 100 91 91C91 97 86 99 82 95C78 90 68 86 60 91Z', '#FFFBEF', O(1.7)), L('M54 94C48 96 42 101 36 101M66 94C72 96 78 101 84 101M60 92V96', '#B9AC8C', 1.4),
      // teapot helmet
      P('M88 42C100 42 98 26 109 22L112 27C105 32 107 52 90 54Z', u(m), O(1.8)), L('M31 34C16 28 12 50 32 52', INK, 8), L('M31 34C16 28 12 50 32 52', '#E5D9B8', 4.6),
      P('M29 58C24 34 40 20 60 20S96 34 91 58Z', u(m), O(2)), P('M22 58C40 50 80 50 98 58C99 62 98 65 96 66C80 58 40 58 24 66C22 65 21 62 22 58Z', '#E9DDBB', O(2)), P('M29 52C40 46 80 46 91 52L91.5 56C78 50 42 50 28.5 56Z', GOODS.tea.color, O(1.3)), E(60, 20, 13, 4, '#D8CBA5', O(1.6)), C(60, 13, 4.5, PALETTE.gold, O(1.6)), L('M39 42C41 34 47 28 54 27', '#fff', 3),
      L('M110 17c-4-4 4-7 0-12M116 18c-3-3 3-5 0-9', '#EDE6D6', 2.2, { opacity: 0.85, class: 'vi-steam' })];
  },
  spice() {
    const dots = []; const r = rng(4); for (let i = 0; i < 16; i++) dots.push(C(40 + r() * 40, 28 + r() * 22, 1.9, '#FFE2A8'));
    return [P('M8 140C10 118 30 110 60 110S110 118 112 140Z', PALETTE.brick, O(2)), P('M30 114C40 128 52 136 60 140C68 136 80 128 90 114C80 108 40 108 30 114Z', GOODS.spice.color, O(1.7)), L('M38 116C46 126 54 132 60 134C66 132 74 126 82 116', '#FFE2A8', 1.8, { 'stroke-dasharray': '1 5' }),
      P('M50 98H70V114C66 120 54 120 50 114Z', '#8A4F2C', O(1.6)),
      P('M34 66C32 100 46 110 60 110S88 100 86 66Z', '#A8633A', O(1.8)), P('M76 62C80 88 74 104 64 110C80 108 88 94 86 64Z', '#6E3A1D', { opacity: 0.5 }),
      C(33, 92, 7, 'none', { stroke: INK, 'stroke-width': 5 }), C(33, 92, 7, 'none', { stroke: PALETTE.gold, 'stroke-width': 2.6 }), C(87, 92, 7, 'none', { stroke: INK, 'stroke-width': 5 }), C(87, 92, 7, 'none', { stroke: PALETTE.gold, 'stroke-width': 2.6 }),
      E(44, 88, 6, 4.5, '#D9573B', { opacity: 0.6 }), E(76, 88, 6, 4.5, '#D9573B', { opacity: 0.6 }), L('M42 78C45 72 51 72 54 78M66 78C69 72 75 72 78 78', INK, 2.6), L('M41 68C45 64 50 64 54 67M66 67C70 64 75 64 79 68', '#3A2015', 3), P('M56 80C54 86 53 89 57 90H63C67 89 66 86 64 80Z', '#95532E', O(1.2)),
      P('M46 93C54 96 66 96 74 93C73 104 67 107 60 107S47 104 46 93Z', '#6B1512', O(1.7)), P('M48 94.5C55 97 65 97 72 94.5L71 98H49Z', '#FFFDF2'), P('M53 104C57 100 63 100 67 104C63 107 57 107 53 104Z', '#E4685B'),
      // tears of joy
      P('M38 80C30 82 27 88 30 91S37 88 38 80ZM82 80C90 82 93 88 90 91S83 88 82 80Z', '#9ED8EE', O(1.1)), P('M27 74l-7-3M26 80l-8 1M93 74l7-3M94 80l8 1', null, { stroke: '#9ED8EE', 'stroke-width': 2.6, 'stroke-linecap': 'round' }),
      P('M32 68C26 38 42 22 60 22S94 38 88 68C76 54 44 54 32 68Z', GOODS.spice.color, O(2)), P('M74 24C90 32 92 50 88 66C82 60 78 58 74 56C80 44 80 34 74 24Z', GOODS.spice.dark, { opacity: 0.5 }), ...dots, L('M38 48C40 38 46 31 53 29', '#FFD7A6', 3),
      P('M60 24C44 24 36 12 44 8C52 4 58 14 60 22C62 14 68 4 76 8C84 12 76 24 60 24Z', PALETTE.brick, O(1.8)), E(60, 22, 6, 5, '#B94A37', O(1.5)), L('M46 12C50 12 54 16 56 20M74 12C70 12 66 16 64 20', '#E58D74', 1.8),
      // the grinder
      G({ transform: 'translate(103 118) rotate(10)' }, P('M-7 24C-9 10-4 6-5-2H5C4 6 9 10 7 24Z', '#7B4A24', O(1.7)), E(0, -5, 8, 5, '#9B6335', O(1.6)), C(0, -13, 4.5, PALETTE.brass, O(1.5)), L('M-3 20C-4 12-1 6-2 0', '#D09A66', 1.8)), C(94, 134, 1.4, INK), C(90, 129, 1.2, INK)];
  },
  amber() {
    return [P('M12 140C14 120 34 112 60 112S106 120 108 140Z', '#8A5A17', O(2)), P('M60 112L44 118L52 140H68L76 118Z', '#FFF6DE', O(1.5)), P('M44 116L60 140L36 136ZM76 116L60 140L84 136Z', '#6E440C', O(1.6)), P('M60 121L48 114V128ZM60 121L72 114V128Z', PALETTE.red, O(1.5)), C(60, 121, 3, '#8C1C16', O(1)),
      P('M52 98H68V114H52Z', '#E8B794', O(1.5)),
      P('M42 50a9 9 0 0 0-15-3a9 9 0 0 0-13 8a9 9 0 0 0-3 14a9 9 0 0 0 4 14a9 9 0 0 0 14 8a8 8 0 0 0 14-1ZM78 50a9 9 0 0 1 15-3a9 9 0 0 1 13 8a9 9 0 0 1 3 14a9 9 0 0 1-4 14a9 9 0 0 1-14 8a8 8 0 0 1-14-1Z', '#F6E2A8', O(1.8)), L('M20 58a5 5 0 1 1 6 6M18 74a5 5 0 1 1 7 5M31 54a4 4 0 1 1 3 6M32 72a4 4 0 1 0 3 8M100 58a5 5 0 1 0-6 6M102 74a5 5 0 1 0-7 5M91 82a4 4 0 1 1-3-7', '#C39A45', 1.6), L('M10 50l-5-4M8 62l-6 0M110 50l5-4M112 62l6 0', '#C39A45', 1.4),
      P('M39 58C37 30 48 20 60 20S83 30 81 58C81 88 74 106 60 106S39 88 39 58Z', '#F5D0AE', O(1.8)), P('M72 25C80 50 76 90 62 106C76 104 82 84 81 56C81 40 78 30 72 25Z', '#CC8D66', { opacity: 0.5 }), L('M48 40C52 38 56 38 58 39M64 39C67 38 70 38 73 40M50 33C56 31 64 31 70 33', '#C08B68', 1.4), E(52, 27, 7, 3.5, '#fff', { opacity: 0.6, transform: 'rotate(-20 52 27)' }),
      L('M44 52C47 47 52 47 55 50', '#D9B35E', 3.6), L('M64 45C70 40 77 41 80 46', '#D9B35E', 3.6),
      ...eye(50, 60, 2.6), C(50, 60, 7.5, 'none', { stroke: PALETTE.brassDark, 'stroke-width': 2 }), L('M57.5 60H60', PALETTE.brassDark, 2),
      // the loupe
      C(73, 62, 15, '#F6FBF6', O(1.4)), C(73, 63, 9.5, '#7CA36A', O(1.4)), C(73, 63, 5, INK), C(69.5, 59, 2.6, '#fff'), C(73, 62, 15.5, 'none', { stroke: INK, 'stroke-width': 6 }), C(73, 62, 15.5, 'none', { stroke: PALETTE.brass, 'stroke-width': 3.4 }), L('M62 53C65 49 69 47.5 73 47.5', '#FFF0BF', 1.8), L('M84 73L98 92', INK, 8), L('M84 73L98 92', '#7B4A24', 4.6),
      P('M59 66C55 78 50 83 54 86C58 88 62 87 64 85', '#EDBB95', O(1.6)), L('M50 95C55 98 62 97 67 92', '#7C3A2A', 2.2), P('M56 96.5h7v5h-7z', '#FFFDF2', O(1)),
      // Gerald's cousin
      G({ transform: 'translate(63 15)' }, E(-4, -5, 3, 6, '#fff', { ...O(0.8), transform: 'rotate(-40 -4 -5)', 'fill-opacity': 0.85 }), E(4, -5, 3, 6, '#fff', { ...O(0.8), transform: 'rotate(40 4 -5)', 'fill-opacity': 0.85 }), L('M-2 1L-6 6M2 1L6 6M0 1V6', INK, 1.3), E(0, 0, 4, 3, INK), C(-4.5, -1, 2.4, INK))];
  },
  wine() {
    return [P('M4 140C4 114 28 102 60 102S116 114 116 140Z', '#5E4030', O(2)), P('M84 108C100 114 110 122 112 140H90C92 126 90 116 84 108Z', '#33200F', { opacity: 0.45 }), P('M22 112C30 96 90 96 98 112C92 126 76 130 60 130S28 126 22 112Z', '#7A5540', O(1.8)), P('M32 110C40 118 80 118 88 110C82 122 72 124 60 124S38 122 32 110Z', '#33200F', { opacity: 0.55 }),
      E(27, 78, 6, 8, '#E2A07C', O(1.6)), E(93, 78, 6, 8, '#E2A07C', O(1.6)),
      P('M28 68C26 40 42 32 60 32S94 40 92 68C96 100 80 114 60 114S24 100 28 68Z', '#F0B48F', O(1.9)), P('M76 36C92 62 88 98 62 114C84 112 95 96 92 68C91 50 86 41 76 36Z', '#BA7050', { opacity: 0.45 }), L('M44 107C52 112 68 112 76 107', '#A8674B', 1.8),
      P('M26 72C20 44 38 30 46 34C38 44 34 54 33 68C32 74 28 78 26 72ZM94 72C100 44 82 30 74 34C82 44 86 54 87 68C88 74 92 78 94 72Z', '#6B4A32', O(1.7)), P('M44 36C50 40 70 40 76 36C72 46 48 46 44 36Z', '#6B4A32', O(1.5)), E(60, 33, 17, 6, '#F6C6A5', O(1.5)),
      // the cork
      P('M52 14H68L70 32C66 35 54 35 50 32Z', '#D8AE74', O(1.8)), E(60, 14, 8, 2.6, '#EBCB98', O(1.5)), L('M55 21h2M62 24h3M56 28h3M64 18h1', '#8A5F2E', 1.5),
      E(43, 86, 8, 6, '#D9493F', { opacity: 0.6 }), E(78, 86, 8, 6, '#D9493F', { opacity: 0.6 }), ...eye(47, 72, 2.7), L('M67 73C70 70 76 70 79 74M68 76l-2 2', INK, 2.4), L('M40 62C44 58 50 59 53 62M67 60C71 56 77 57 80 61', '#6B4A32', 3.6),
      P('M54 72C53 78 48 80 49 85C50 90 56 89 60 91C64 89 70 90 71 85C72 80 67 78 66 72', '#E08A6C', O(1.6)), E(60, 84, 9, 5, '#D8604E', { opacity: 0.55 }), E(57, 81, 3, 1.8, '#fff', { opacity: 0.65 }), L('M44 95C52 104 68 105 80 92', '#7C2A20', 2.6), L('M79 90l4 1', '#7C2A20', 2),
      // the bottle nobody has noticed
      G({ transform: 'translate(97 124) rotate(14)' }, P('M-5-14H5V-4C5 2 11 4 11 12V22H-11V12C-11 4-5 2-5-4Z', GOODS.wine.color, O(1.7)), P('M-5.5-20H5.5V-9H-5.5Z', PALETTE.brick, O(1.5)), L('M-6 14C-6 8-2 5-1 0', '#D9AEDB', 2.2)), P('M72 140C74 128 84 124 92 128L110 140Z', '#6B4838', O(1.8))];
  },
};
// Bust alone. good = whose patron
export function patronPortrait(good, o = {}) { return art(120, 140, { ...o, title: PATRONS[good].name }, ...drawPatron[good]()); }
// Patron card, 240 x 330: portrait, name, line, and what they pay
export function patronCard(good, o = {}) {
  const v = GOODS[good], p = PATRONS[good], bg = nid('b'), pap = nid('p'), cl = nid('c'), fan = [];
  for (let i = 0; i < 24; i++) fan.push(`M120 110L${f1(120 + Math.cos(i / 24 * 6.283) * 190)} ${f1(110 + Math.sin(i / 24 * 6.283) * 190)}L${f1(120 + Math.cos((i + 0.5) / 24 * 6.283) * 190)} ${f1(110 + Math.sin((i + 0.5) / 24 * 6.283) * 190)}Z`);
  return art(240, 330, { ...o, title: `${p.name}, patron of ${good}` , class: 'vi-patron ' + (o.class || '') },
    h('defs', null, rad(bg, [[0, v.pale], [1, v.color]], 0.42, 0.35, 0.8), lin(pap, [[0, '#FFF9E8'], [1, '#E6D2A6']], 0, 0, 1, 1), h('clipPath', { id: cl }, R(17, 17, 206, 190, 8))),
    R(7, 9, 236, 326, 16, '#000', { opacity: 0.3 }), R(1, 4, 238, 326, 14, '#A98B55'), R(1, 1, 238, 325, 14, u(pap), { stroke: '#8D7345' }),
    R(8, 8, 224, 311, 9, 'none', { stroke: v.color, 'stroke-width': 5 }), R(13.5, 13.5, 213, 300, 6, 'none', { stroke: PALETTE.brass, 'stroke-width': 1.5 }),
    G({ 'clip-path': u(cl) }, R(17, 17, 206, 190, 0, u(bg)), P(fan.join(''), '#fff', { opacity: 0.16 }), at(40, 23, 1.34, ...drawPatron[good]())), R(17, 17, 206, 190, 8, 'none', { stroke: INK, 'stroke-width': 2 }),
    C(37, 39, 26, PALETTE.parchmentLit, { stroke: v.dark, 'stroke-width': 2.5 }), at(17, 19, 0.4, ...drawGood[good]()),
    P('M12 196L24 190H216L228 196L220 214L228 232H12L20 214Z', v.color, O(2)), L('M27 194H213', v.light, 1.6), T(120, 221, p.name, { size: fit(p.name, 184, 26, FONT.serif), fill: '#FFF9E8' }),
    lines(120, 257, '\u2018' + p.line + '\u2019', 196, 21, { italic: true, weight: 400, lead: 23, font: FONT.text }),
    at(66, 291, 0.24, ...drawGood[good]()), T(100, 311, '=', { size: 24, font: FONT.num }), coinAt(127, 303, 11.5), coinAt(143, 303, 11.5), T(160, 310, 'secret', { size: 17, italic: true, weight: 400, anchor: 'start' }));
}

// ---------- wax, coins, bottles, candles ----------
const EMBLEM = {
  ship: 'M4 25H36C34 33 29 36 20 36S6 33 4 25ZM18.5 4H21V23H18.5ZM23 7C33 10 34 18 23 21ZM16.5 9C8 12 7 18 16.5 21Z',
  key: 'M20 3A8.5 8.5 0 0 1 22 19.7V24H28V28H22V31H27V36H18V19.7A8.5 8.5 0 0 1 20 3ZM20 7.5A4 4 0 1 0 20 15.5A4 4 0 1 0 20 7.5Z',
  lantern: 'M18 2H22V6L29 11V14H27V31H30V36H10V31H13V14H11V11L18 6ZM16.5 14V31H23.5V14ZM20 17C23 21 23 23 22.5 25C22 28 18 28 17.5 25C17 23 18.5 21 20 17Z',
  owl: 'M7 4C11 8 15 8 20 8S29 8 33 4C35 12 34 17 33 21C34 31 28 37 20 37S6 31 7 21C6 17 5 12 7 4ZM14 12A5 5 0 1 0 14 22A5 5 0 1 0 14 12ZM26 12A5 5 0 1 0 26 22A5 5 0 1 0 26 12ZM20 20L17.5 24H22.5ZM14 15A2 2 0 1 1 14 19A2 2 0 1 1 14 15ZM26 15A2 2 0 1 1 26 19A2 2 0 1 1 26 15Z',
};
// Seat emblem, 40 x 40. kind: ship|key|lantern|owl (seat 0..3 also accepted)
const kindOf = (k) => (typeof k === 'number' ? EMBLEMS[k % 4] : k);
export function emblem(kind, o = {}) { return art(40, 40, o, P(EMBLEM[kindOf(kind)], o.color || INK, { 'fill-rule': 'evenodd' })); }
const pressed = (kind, dark, lit, k = 1) => { const d = EMBLEM[kindOf(kind)]; return at(-20 * k, -20 * k, k, P(d, lit, { 'fill-rule': 'evenodd', transform: 'translate(1.3 1.5)', opacity: 0.75 }), P(d, dark, { 'fill-rule': 'evenodd' })); };
function sealAt(cx, cy, r, kind, color = PALETTE.brick) {
  const g = nid('w'), rn = rng(hash(kind) + Math.round(r)), pts = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, q = 38 + rn() * 9; pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
  let d = ''; pts.forEach((p, i) => { const n = pts[(i + 1) % 12], m = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]; d += i ? `Q${f1(p[0])} ${f1(p[1])} ${f1(m[0])} ${f1(m[1])}` : `M${f1((p[0] + pts[11][0]) / 2)} ${f1((p[1] + pts[11][1]) / 2)}Q${f1(p[0])} ${f1(p[1])} ${f1(m[0])} ${f1(m[1])}`; });
  const dark = mix(color, '#1A0604', 0.55), lit = mix(color, '#FFE3C8', 0.55);
  return G({ class: 'vi-seal', transform: `translate(${cx} ${cy}) scale(${r / 45})` }, h('defs', null, rad(g, [[0, mix(color, '#FFD9BE', 0.35)], [0.5, color], [1, mix(color, '#1A0604', 0.4)]])),
    P(d + 'Z', '#000', { opacity: 0.32, transform: 'translate(3 5)' }), P(d + 'Z', u(g), { stroke: dark, 'stroke-width': 2 }), C(0, 0, 30, mix(color, '#1A0604', 0.18), { stroke: dark, 'stroke-width': 2 }), L('M-21 21A30 30 0 0 0 30 0', lit, 2.4, { opacity: 0.6 }), L('M-36-10C-34-24-22-35-8-37', '#fff', 4, { opacity: 0.45 }), pressed(kind, dark, lit, 1.06));
}
// Wax seal. kind = emblem, 'coin', or seat number. color any hex (default brick). Give a player's colour to show whose it is
export function waxSeal(kind = 'ship', o = {}) { return art(100, 100, o, sealAt(50, 49, 45, kind, o.color)); }
function coinAt(cx, cy, r, label) {
  const g = nid('c'); return G({ class: 'vi-coin', transform: `translate(${cx} ${cy}) scale(${r / 20})` }, h('defs', null, rad(g, [[0, '#FFF0BC'], [0.45, '#DDB04E'], [1, '#94681C']])), C(1, 3.2, 20, '#5E3F0E'), C(0, 0, 20, u(g), { stroke: '#5E3F0E', 'stroke-width': 1.4 }), C(0, 0, 15, 'none', { stroke: '#7A5414', 'stroke-width': 1.5, 'stroke-dasharray': label != null ? null : '2 2' }), C(0.7, 0.9, 15, 'none', { stroke: '#FFF3C8', 'stroke-width': 0.8, opacity: 0.8 }),
    label != null ? T(0, 7.4, String(label), { size: String(label).length > 1 ? 21 : 24, font: FONT.num, fill: '#3E280A' }) : at(-10.5, -10.5, 0.21, scaleArt('#6B4810')), L('M-15-8A17 17 0 0 1-5-16.2', '#fff', 2, { opacity: 0.85 }));
}
// One brass coin. label: number stamped on it (else a pair of scales)
export function coin(o = {}) { return art(44, 46, o, coinAt(21.5, 21.5, 20, o.label)); }
function pileAt(x, y, n, s = 1) {
  // up to 20 coins drawn, in stacks of five; every coin has its edge
  const g = [], shown = Math.min(20, Math.max(0, n)), stacks = Math.ceil(shown / 5), pos = [[0, 0], [25, 5], [-23, 7], [5, 14]];
  const order = [...Array(stacks).keys()].sort((a, b) => pos[a][1] - pos[b][1]);
  for (const k of order) { const c = Math.min(5, shown - k * 5); g.push(E(pos[k][0] + 4, pos[k][1] + 4, 15, 6, '#000', { opacity: 0.35 })); for (let i = 0; i < c; i++) { const cx = pos[k][0] + ((i * 7) % 3) - 1, cy = pos[k][1] - i * 4.6; g.push(P(`M${cx - 13} ${cy}v3.8a13 5.4 0 0 0 26 0v-3.8z`, '#A3752A', { stroke: '#5E3F0E', 'stroke-width': 0.9 }), L(`M${cx - 10} ${cy + 4.5}v2M${cx - 5} ${cy + 6}v2M${cx + 1} ${cy + 6.3}v2`, '#F3D58A', 1), E(cx, cy, 13, 5.4, i === c - 1 ? '#EBC465' : '#D2A143', { stroke: '#5E3F0E', 'stroke-width': 0.9 })); if (i === c - 1) g.push(E(cx, cy, 8.5, 3.3, 'none', { stroke: '#8A6120', 'stroke-width': 1 }), L(`M${cx - 10} ${cy - 1.5}q3-2.5 8-3`, '#fff', 1.3, { opacity: 0.9 })); } }
  return at(x, y, s, ...g);
}
// Stacks of coins, 80 x 60. n: how many (shows at most 20)
export function coinPile(n, o = {}) { return art(80, 60, { ...o, class: 'vi-pile ' + (o.class || '') }, pileAt(40, 34, n)); }
// Velvet coin purse, 100 x 100
export function purse(o = {}) { return art(100, 100, o, E(52, 90, 36, 6, '#000', { opacity: 0.25 }), P('M34 34C10 50 8 90 50 90S90 50 66 34Z', '#7E2A3A', O(2.2)), P('M62 36C82 54 80 84 52 90C88 90 88 50 66 34Z', '#48101C', { opacity: 0.55 }), L('M26 56C20 66 22 76 28 80', '#D88A97', 4, { opacity: 0.7 }), P('M30 16C38 22 42 14 50 18S62 22 70 16L64 34H36Z', '#94384A', O(2)), P('M33 32H67V39H33Z', PALETTE.brass, O(1.8)), L('M36 34H56', '#FFF0BF', 1.6), L('M66 38C74 44 72 54 78 58', PALETTE.brass, 3), C(79, 60, 3.5, PALETTE.brass, O(1.2)), coinAt(16, 84, 9), coinAt(84, 88, 8)); }
function vialAt(x, y, s, full = true) {
  const g = nid('v'); return at(x, y, s, h('defs', null, lin(g, [[0, '#EAF6F3'], [0.4, '#A9CFCB'], [1, '#4F7D7C']], 0, 0, 1, 0)), E(13, 43, 11, 3, '#000', { opacity: 0.3 }), P('M9 11V17C3 20 2 24 2 29V37C2 41 4 43 8 43H18C22 43 24 41 24 37V29C24 24 23 20 17 17V11Z', full ? u(g) : '#9FB1AC', { ...O(1.7), 'fill-opacity': full ? 1 : 0.35 }),
    full && P('M3.2 28C8 26 13 30 22.8 27V37C22.8 40.5 21 42 18 42H8C5 42 3.2 40.5 3.2 37Z', '#DDF6F0', { opacity: 0.95 }), full && L('M9 34c1-3 4-4 6-2s0 5-2 4M17 37c1-1 2-1 3 0', '#4F8E8A', 1.2), P('M7.5 8H18.5V12H7.5Z', '#C9D8D3', O(1.4)), P('M9 2H17V8H9Z', full ? PALETTE.brick : '#B08A55', O(1.5)), L('M5.5 26V37', '#fff', 2.2, { opacity: full ? 0.9 : 0.5 }), L('M11 4V6', '#fff', 1.4, { opacity: 0.6 }));
}
// Vial of vanishing ink, 26 x 46. full: false for a used one
export function vial(o = {}) { return art(26, 46, { ...o, class: `vi-vial ${o.class || ''}` }, vialAt(0, 0, 1, o.full !== false)); }
// Row of vials, n full ones (more than 4 become a number). 116 x 46
function rackAt(x, y, n, s = 1) { const k = Math.min(n, 4), g = []; for (let i = 0; i < k; i++) g.push(vialAt(i * 25, 0, 0.9)); if (!n) g.push(vialAt(0, 0, 0.9, false)); if (n > 4) g.push(T(113, 32, '+' + (n - 4), { size: 22, font: FONT.num, fill: PALETTE.cream })); return at(x, y, s, ...g); }
export function vialRow(n, o = {}) { return art(116, 46, o, rackAt(0, 0, n)); }
// The dark ink bottle for the choice on the phone. Both are drawn identically on purpose; put the held word under it in HTML.
export function inkBottle(o = {}) {
  const g = nid('b'); return art(120, 130, { ...o, class: 'vi-bottle ' + (o.class || '') }, h('defs', null, lin(g, [[0, '#6C7684'], [0.35, '#2C3440'], [1, '#0D1117']], 0, 0, 1, 0.4)), E(62, 120, 52, 8, '#000', { opacity: 0.35 }),
    P('M44 38V48C20 52 10 62 10 78V106C10 116 16 120 26 120H94C104 120 110 116 110 106V78C110 62 100 52 76 48V38Z', u(g), O(2.6)), P('M84 52C102 58 108 66 108 80V106C108 114 104 118 94 118H80C92 100 94 74 84 52Z', '#05070A', { opacity: 0.55 }), P('M22 76H98V108H22Z', PALETTE.parchment, O(2)), P('M22 76H98V80H22Z', '#fff', { opacity: 0.5 }), L('M30 84H90M30 101H90', PALETTE.brass, 1.6), P('M60 85C66 91 68 93 68 96A8 5.5 0 0 1 52 96C52 93 54 91 60 85Z', INK), L('M17 72C20 62 28 57 40 55', '#C9D6E2', 4, { opacity: 0.8 }), P('M38 28H82V40H38Z', '#3A4452', O(2.2)), P('M42 8H78V28H42Z', '#B98A52', O(2.2)), P('M66 8H78V28H64C68 22 68 14 66 8Z', '#7D5425', { opacity: 0.6 }), L('M48 14h5M56 20h6M47 23h3', '#7D5425', 2), L('M43 34H60', '#C9D6E2', 2.4, { opacity: 0.7 }));
}
export function quill(o = {}) {
  const g = nid('q'); return art(120, 120, { ...o, class: 'vi-quill ' + (o.class || '') }, h('defs', null, lin(g, [[0, '#FFFFFF'], [1, '#B9CDD0']], 0, 0, 1, 1)), P('M36 88C40 56 62 20 112 6C112 38 92 70 50 84Z', u(g), O(2)), P('M36 88C56 62 80 34 112 6C110 38 92 70 50 84Z', '#8FB0B5', { opacity: 0.6 }), L('M20 106C44 74 72 40 108 9', '#FFF9E8', 3.4), L('M20 106C44 74 72 40 108 9', INK, 1), L('M54 62L46 60M66 48L56 45M80 35L70 31M62 66L68 74M76 50L84 58M90 34L98 40', '#5F8389', 1.6), P('M8 114L16 98L24 103Z', '#D8B46A', O(1.6)), L('M8 114L18 102', INK, 1.4));
}
export function pencil(o = {}) { return art(120, 120, o, G({ transform: 'rotate(45 60 60)' }, P('M53 6H67V92L60 112L53 92Z', '#B23A2C', O(2)), P('M57.5 6H62V92H57.5Z', '#E07B62'), P('M53 92L60 112L67 92C64 95 62 90 60 93C58 90 56 95 53 92Z', '#EBC98F', O(1.4)), P('M57.5 105L60 112L62.5 105Z', INK), P('M53 6H67V-4H53Z', PALETTE.brass, O(1.6)), P('M54-4C54-12 66-12 66-4Z', '#D98B8B', O(1.6)))); }
function glow(x, y, r, a = 0.5) { const g = nid('h'); return G(null, h('defs', null, rad(g, [[0, '#FFD98A', a], [0.4, '#FFC25A', a * 0.4], [1, '#FFB040', 0]], 0.5, 0.5, 0.5)), C(x, y, r, u(g))); }
function flameAt(x, y, s) { return at(x, y, s, glow(0, -16, 38, 0.6), G({ class: 'vi-flame' }, P('M0 0C-9-2-11-11-6-19C-3-24-1-30 1-38C6-28 11-20 9-10C8-3 4 0 0 0Z', '#F28C28'), P('M0 0C-6-2-7-9-4-15C-2-19 0-23 1-28C5-20 7-14 6-8C5-2 3 0 0 0Z', '#FFD45C'), P('M0-1C-3-3-3-8-1-11C1-14 1-15 1.5-17C4-12 4-8 3.5-5C3-2 2-1 0-1Z', '#FFFBE0'), L('M0 3V-7', INK, 1.8))); }
export function flame(o = {}) { return art(60, 60, o, flameAt(30, 52, 1.15)); }
function candleAt(x, y, w, len, lit) {
  const g = nid('k'); return G({ transform: `translate(${x} ${y})` }, h('defs', null, lin(g, [[0, '#FFF8E2'], [0.55, '#EED9A8'], [1, '#A9864C']], 0, 0, 1, 0)), P(`M${-w} ${-len}C${-w * 0.7} ${-len - 5} ${w * 0.7} ${-len - 5} ${w} ${-len}V0H${-w}Z`, u(g), O(1.8)), E(0, -len, w, w * 0.32, '#FFF3CC', { stroke: '#A9864C', 'stroke-width': 1 }),
    P(`M${-w} ${-len + 1}C${-w - 2} ${-len + 12} ${-w + 3} ${-len + Math.min(len * 0.5, 24)} ${-w + 3} ${-len + 8}C${-w + 5} ${-len + 20} ${-w + 9} ${-len + 14} ${-w + 9} ${-len + 5}Z`, '#FFFCEF', { stroke: '#C7A567', 'stroke-width': 1 }), lit ? flameAt(0, -len - 2, w / 11) : G(null, L(`M0 ${-len}v-7`, INK, 2), L(`M0 ${-len - 9}c-5-6 5-10 0-17`, '#D9CBB3', 2, { opacity: 0.5, class: 'vi-steam' })));
}
// Candlestick, 80 x 150. burn 0..1 = how much is left (a timer); lit
export function candle(o = {}) {
  const len = 14 + 70 * Math.max(0, Math.min(1, o.burn ?? 1));
  return art(80, 150, { ...o, class: 'vi-candle ' + (o.class || '') }, E(42, 141, 36, 7, '#000', { opacity: 0.35 }), P('M6 128C6 140 74 140 74 128L68 122H12Z', PALETTE.brass, O(2)), E(40, 124, 34, 7, PALETTE.brassLit, O(1.8)), L('M12 131C18 135 26 136 32 136', '#FFF3C8', 2), P('M27 110H53L50 124H30Z', PALETTE.brass, O(1.8)), L('M31 114V121', '#FFF3C8', 2.4), candleAt(40, 112, 11, len, o.lit !== false), E(40, 111, 15, 4, PALETTE.brass, O(1.6)), L('M74 128C86 122 82 112 72 118', INK, 7), L('M74 128C86 122 82 112 72 118', PALETTE.brass, 3.6));
}
// Little test candle with the tester's name on its ribbon, 110 x 120. player optional: adds their colour
export function testCandle(name, o = {}) {
  const c = (o.player && o.player.color) || PALETTE.parchment; return art(110, 120, { ...o, class: 'vi-testcandle ' + (o.class || '') }, E(56, 88, 24, 5, '#000', { opacity: 0.35 }), candleAt(55, 84, 11, 40, o.lit !== false), P('M31 82C31 92 79 92 79 82L75 78H35Z', PALETTE.brass, O(1.8)), P('M2 90L12 88H98L108 90L102 102L108 114H2L8 102Z', PALETTE.parchmentLit, O(1.8)), R(12, 88, 86, 5, 0, c), T(55, 110, name, { size: fit(name, 86, 20, FONT.serif) }));
}

// ---------- signatures ----------
// The name written by hand. o: hand 0..3 (use the seat), width, height, state, seed. Returns a <g>; its baseline box is width x height.
// state: pencil | ink | write (draws itself) | gold | fade (letters lift away) | burn (browns, curls, goes) | gone
const SIG = ['pencil', 'ink', 'write', 'gold', 'fade', 'burn', 'gone', 'glow'];
export function signature(name, o = {}) {
  const w = o.width || 110, ht = o.height || 44, hand = HANDS[(o.hand || 0) % 4], text = String(name), fam = hand.f;
  const size = Math.min(ht * 0.8 * hand.k, fit(text, w * 0.94, 200, fam, hand.w)), font = `${hand.w} ${size}px ${fam}`, tw = measure(text, font), x0 = (w - tw) / 2, y = ht * 0.66, r = rng(hash(text) + (o.seed || 0) + 3);
  const sx = x0 + tw * 0.02, ex = x0 + tw, fl = [`M${f1(sx)} ${f1(y + ht * 0.16)}C${f1(sx + tw * 0.35)} ${f1(y + ht * (0.02 + r() * 0.1))} ${f1(ex - tw * 0.1)} ${f1(y + ht * 0.08)} ${f1(ex + w * 0.02)} ${f1(y + ht * 0.14)}S${f1(ex - tw * 0.4)} ${f1(y + ht * 0.36)} ${f1(sx + tw * 0.3)} ${f1(y + ht * 0.28)}`, `M${f1(sx)} ${f1(y + ht * 0.24)}C${f1(sx + tw * 0.2)} ${f1(y + ht * 0.08)} ${f1(sx + tw * 0.32)} ${f1(y + ht * 0.36)} ${f1(sx + tw * 0.5)} ${f1(y + ht * 0.2)}S${f1(ex - tw * 0.1)} ${f1(y + ht * 0.32)} ${f1(ex)} ${f1(y + ht * 0.12)}`][Math.floor(r() * 2)];
  const letters = [...text].map((ch, i, a) => { const px = x0 + measure(a.slice(0, i).join(''), font); const k = [G({ class: 'vi-l', style: { '--i': i, '--n': a.length } }, h('text', { x: f1(px), y: f1(y), 'font-family': fam, 'font-size': f1(size), 'font-weight': hand.w }, ch))]; for (let j = 0; j < 5; j++) k.push(C(f1(px + r() * size * 0.45), f1(y - r() * size * 0.55), f1(0.7 + r() * 1.3), 'currentColor', { class: 'vi-speck', style: { '--i': i, '--dx': `${f1(r() * 16 - 4)}px`, '--dy': `${f1(-12 - r() * 22)}px` } })); return G(null, k); });
  const g = G({ class: `vi-sig vi-sig--${o.state || 'ink'} ${o.class || ''}`, transform: o.x != null ? `translate(${o.x} ${o.y || 0})` : null, 'aria-label': text }, G({ class: 'vi-word' }, letters), h('path', { d: fl, class: 'vi-flourish', pathLength: 100 }));
  return g;
}
// Change a signature already on screen; the motion follows from the class
export function setSignature(g, state) { for (const s of SIG) g.classList.toggle('vi-sig--' + s, s === state); }
// The same as its own <svg>
export function signatureArt(name, o = {}) { const w = o.width || 160, ht = o.height || 60; return art(w, ht, o, signature(name, { ...o, class: '', width: w, height: ht })); }

// ---------- contracts ----------
export const CONTRACT = { w: 264, h: 172, sigLeft: { x: 12, y: 112, w: 98, h: 46 }, sigRight: { x: 154, y: 112, w: 98, h: 46 }, goodsLeft: { x: 66, y: 66 }, goodsRight: { x: 198, y: 66 }, seal: { x: 132, y: 134 } };
function torn(w, ht, seed, rough = 3) {
  const r = rng(seed), pts = [], edge = (x1, y1, x2, y2) => { const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / 11); for (let i = 0; i < n; i++) { const t = i / n, j = (r() - 0.5) * rough, big = r() > 0.9 ? rough * 0.9 : 0, hz = y1 === y2, inn = hz ? (y1 < ht / 2 ? 1 : -1) : (x1 < w / 2 ? 1 : -1); pts.push(hz ? [x1 + (x2 - x1) * t, y1 + j + big * inn] : [x1 + j + big * inn, y1 + (y2 - y1) * t]); } };
  edge(3, 3, w - 3, 3); edge(w - 3, 3, w - 3, ht - 3); edge(w - 3, ht - 3, 3, ht - 3); edge(3, ht - 3, 3, 3);
  return 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
}
function paperAt(w, ht, seed, o = {}) {
  const g = nid('p'), e = nid('e'), c = nid('c'), r = rng(seed + 9), d = torn(w, ht, seed, o.rough || 3), fib = []; for (let i = 0; i < w * ht / 900; i++) { const x = r() * w, y = r() * ht, a = r() * 6.3, l = 3 + r() * 9; fib.push(`M${f1(x)} ${f1(y)}q${f1(Math.cos(a) * l * 0.5 + 1)} ${f1(Math.sin(a) * l * 0.5)} ${f1(Math.cos(a) * l)} ${f1(Math.sin(a) * l)}`); }
  const base = o.tone || PALETTE.parchment;
  return G({ class: 'vi-paper' }, h('defs', null, rad(g, [[0, mix(base, '#FFFFFF', 0.55)], [0.6, base], [1, mix(base, '#A9793A', 0.36)]], 0.36, 0.26, 0.95), h('clipPath', { id: c }, P(d))), P(d, '#0E0603', { opacity: 0.2, transform: 'translate(7 10)' }), P(d, '#0E0603', { opacity: 0.36, transform: 'translate(3 4.5)' }), P(d, mix(base, '#6E4A1C', 0.5), { transform: 'translate(0.8 1.8)' }), P(d, u(g), { stroke: mix(base, '#7A5520', 0.55), 'stroke-width': 1.1 }),
    G({ 'clip-path': u(c) }, L(fib.join(''), '#9C7437', 0.8, { opacity: 0.38 }), E(w * (0.15 + r() * 0.2), ht * 0.95, w * 0.3, ht * 0.16, '#A9793A', { opacity: 0.13 }), E(w * 0.94, ht * (0.1 + r() * 0.3), w * 0.12, ht * 0.3, '#A9793A', { opacity: 0.12 }), L(`M4 5H${w - 6}M5 5V${ht - 6}`, '#fff', 2, { opacity: 0.55 })));
}
// Blank parchment of any size. tone: base colour; seed changes the torn edge
export function parchment(w, ht, o = {}) { return art(w, ht, { ...o, class: 'vi-parchment ' + (o.class || '') }, paperAt(w, ht, o.seed || 1, o)); }
const list = (side) => { const { goods, coins } = side; if (side.cards) return coins ? [...side.cards, coins] : [...side.cards]; const a = []; for (const id of GOOD_IDS) for (let i = 0; i < ((goods && goods[id]) || 0); i++) a.push(id); if (coins) a.push(coins); return a; };
function termsAt(cx, cy, side, size, pencilled) {
  const a = list(side); if (a.length > 2) size = Math.min(size, 42); const step = Math.min(size + 2, (104 - size) / Math.max(1, a.length - 1)), x0 = cx - ((a.length - 1) * step) / 2;
  return G({ class: 'vi-terms' }, a.map((it, i) => (typeof it === 'number' ? coinAt(x0 + i * step, cy, size * 0.4, it) : G({ opacity: pencilled ? 0.85 : 1 }, at(x0 + i * step - size / 2, cy - size / 2, size / 100, ...drawGood[it]())))));
}
const tok = (pl, x, y, s) => { const t = token(pl, s); t.setAttribute('x', x); t.setAttribute('y', y); return t; };
function contractInner(o) {
  const L0 = o.left || {}, R0 = o.right || {}, off = o.state === 'offered', ink = off ? PALETTE.pencil : INK, k = [], head = (pl, x, w) => { const s = 15, size = fit(pl.name, w - s - 5, 20, FONT.serif), tw = measure(pl.name, `700 ${size}px ${FONT.serif}`), x0 = x + (w - tw - s - 5) / 2; return [tok(pl, x0, 11, s), T(x0 + s + 5, 26, pl.name, { size, fill: ink, anchor: 'start' })]; };
  if (L0.player) k.push(...head(L0.player, 14, 108)); if (R0.player) k.push(...head(R0.player, 142, 108));
  k.push(L('M18 33H116M148 33H246', ink, 1, { opacity: 0.45 }), L('M132 14V28M132 100V108', ink, 1, { opacity: 0.35, 'stroke-dasharray': '2 4' }));
  k.push(termsAt(66, 66, L0, off ? 44 : 52, off), termsAt(198, 66, R0, off ? 44 : 52, off));
  // the swap: two arrows passing each other
  k.push(L('M124 60H140M135 55L140 60L135 65M140 73H124M129 68L124 73L129 78', ink, 2.4));
  const sg = (s, box, cls) => { const st = s.sig; if (!st || st === 'none' || !s.player) return null; return signature(s.player.name, { x: box.x, y: box.y, width: box.w, height: box.h, hand: s.player.seat, state: st, class: cls, seed: o.place || 0 }); };
  if (off) {
    k.push(L('M20 104c30-3 60 2 90 0s80-2 134 1', PALETTE.pencil, 1.3, { opacity: 0.7 }));
    if (o.waiting) { const left = o.from === 'left'; k.push(L(left ? 'M22 134H48M39 126L48 134L39 142' : 'M242 134H216M225 126L216 134L225 142', PALETTE.pencil, 3.4)); const s = 'Waiting for ' + o.waiting; k.push(T(left ? 153 : 111, 141, s, { size: fit(s, 176, 21, FONT.serif), italic: true, fill: '#4E4740' })); }
  } else {
    k.push(L('M18 152H112M152 152H246', INK, 1.1, { opacity: 0.55 }), T(24, 150, '\u00d7', { size: 15, opacity: 0.5 }), T(158, 150, '\u00d7', { size: 15, opacity: 0.5 }));
    k.push(sg(L0, CONTRACT.sigLeft, 'vi-sig-left'), sg(R0, CONTRACT.sigRight, 'vi-sig-right'), sealAt(132, 134, 17, 'key', PALETTE.brick));
    for (const [s, x] of [[L0, 2], [R0, 152]]) if (Array.isArray(s.twice) ? s.twice.length : s.twice) k.push(at(x, 87, 0.95, twiceTag()));
    for (const [s, x] of [[L0, 61], [R0, 203]]) if (s.tag) k.push(G({ class: 'vi-waxtag', transform: `translate(${x - 17} 148) scale(.78)` }, tagAt(s.tag)));
  }
  return k;
}
const twiceTag = () => G({ class: 'vi-tag' }, P('M3 3H104L114 14L104 25H3Z', '#3A0502', { opacity: 0.4, transform: 'translate(2 3)' }), P('M3 3H104L114 14L104 25H3Z', PALETTE.red, { stroke: '#5E0D07', 'stroke-width': 1.5 }), C(104, 14, 2.5, '#5E0D07'), T(52, 20.5, 'TWICE!', { size: 19, font: FONT.caps, fill: '#fff' }));
// A whole contract, 264 x 172.
// state: 'offered' (pencil on a scrap, needs from:'left'|'right' and waiting:'Ana') | 'signed' | 'lit' (glowing in the dark) | 'dim'
// left / right: { player:{seat,name,color,shape}, cards:['silk'] (or goods:{silk:1}), coins:2, sig:'none|ink|write|gold|fade|burn|gone', twice:[] or bool, tag:number }
export function contract(o = {}) {
  const off = o.state === 'offered', seed = o.seed || (o.place || 1) * 13;
  return art(264, 172, { ...o, class: `vi-contract vi-contract--${o.state || 'signed'} ${o.class || ''}` }, o.state === 'lit' && P(torn(264, 172, seed), '#FFD27A', { class: 'vi-halo', stroke: '#FFD27A', 'stroke-width': 14, 'stroke-linejoin': 'round', opacity: 0.35 }),
    paperAt(264, 172, seed, off ? { tone: '#DED3BC', rough: 5 } : {}), G({ class: 'vi-contract-ink' }, contractInner(o)), o.state === 'dim' && P(torn(264, 172, seed), PALETTE.walnutDark, { opacity: 0.6 }));
}
// Options for contract()/tornContract() straight from a place in the table view. more: {state, size, ...}; sig: (side) => state, default from side.ink
export function fromPlace(p, players, more = {}) {
  const off = p.status === 'offered', side = (s) => ({ player: players[s.seat], cards: s.cards, coins: s.coins, twice: s.twice, tag: s.tag, sig: off ? 'none' : more.sig ? more.sig(s) : s.ink === 'real' ? 'gold' : s.ink === 'vanishing' ? 'gone' : 'ink' });
  return { place: p.place, state: off ? 'offered' : 'signed', from: p.from === p.seats[0] ? 'left' : 'right', waiting: off ? players[p.to].name : null, left: side(p.sides[0]), right: side(p.sides[1]), ...more, sig: undefined };
}
// The same contract ripped down the middle. Halves have classes vi-half-l and vi-half-r and fall apart by themselves; still:true shows the end position
export function tornContract(o = {}) {
  const seed = o.seed || (o.place || 1) * 13, r = rng(seed + 5), cut = []; for (let y = -12; y <= 190; y += 9) cut.push([132 + (r() - 0.5) * 17 + Math.sin(y / 30) * 7, y]);
  const line = cut.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L'), a = nid('l'), b = nid('r'), half = (id, cls) => G({ class: cls }, G({ 'clip-path': u(id) }, paperAt(264, 172, seed), contractInner({ ...o, state: 'signed' })), L('M' + line, '#FFFBEF', 3.4, { opacity: 0.95, 'clip-path': u(id) }));
  return art(264, 172, { ...o, class: `vi-torn ${o.still ? 'vi-still' : ''} ${o.class || ''}` }, h('defs', null, h('clipPath', { id: a }, P(`M-20-12L${line}L-20 190Z`)), h('clipPath', { id: b }, P(`M290-12L${line}L290 190Z`))), half(a, 'vi-half-l'), half(b, 'vi-half-r'));
}
// Empty place: a brass outline let into the table with both names, 264 x 172. closed: shut for this round
export function placeSlot(o = {}) {
  const c = o.closed ? '#8C6F4A' : PALETTE.brass, n = (pl, y) => { const size = 22, tw = measure(pl.name, `700 ${size}px ${FONT.serif}`), x = 132 - (tw + 24) / 2; return [tok(pl, x, y - 17, 18), T(x + 25, y, pl.name, { size, anchor: 'start', fill: PALETTE.parchment })]; };
  return art(264, 172, { ...o, class: 'vi-slot ' + (o.class || '') }, R(6, 6, 252, 160, 10, '#160B06', { opacity: 0.34 }), R(7.5, 8, 249, 157, 9, 'none', { stroke: '#120804', 'stroke-width': 3, opacity: 0.6 }), R(6, 6, 252, 160, 10, 'none', { stroke: c, 'stroke-width': 2.4, 'stroke-dasharray': '14 7', opacity: 0.85 }), [[18, 18, 0], [246, 18, 90], [246, 154, 180], [18, 154, 270]].map(([x, y, a]) => P('M0 0C8-1 12 3 14 9C9 8 7 9 6 12C2 9 0 6 0 0Z', c, { transform: `translate(${x} ${y}) rotate(${a})`, opacity: 0.9 })),
    G({ opacity: o.closed ? 0.5 : 0.95 }, o.a && n(o.a, 62), o.b && n(o.b, 128)), o.closed ? T(132, 96, 'closed', { size: 22, italic: true, fill: '#D8BE94' }) : G(null, L('M66 88H110M154 88H198', c, 1.6, { opacity: 0.7 }), T(132, 95, '&', { size: 28, italic: true, weight: 400, fill: PALETTE.brassLit })));
}

// ---------- promise ribbons ----------
// Curved ribbon from a card (from) to a contract (to), {x,y} in the coordinates of the svg you put it in. good: id or 'coin'
// state: pencil | signed | twice. bend: how far the curve bulges. tag: false hides PROMISED TWICE. tagAt 0..1
export function ribbon(from, to, o = {}) {
  const s = o.state || 'signed', col = s === 'twice' ? PALETTE.red : o.good === 'coin' ? PALETTE.brass : GOODS[o.good].color, lit = s === 'twice' ? '#FF9B8C' : o.good === 'coin' ? '#FFE9A8' : GOODS[o.good].light, b = o.bend ?? 0.5;
  const v = o.vertical ?? Math.abs(to.y - from.y) > 30, c1 = v ? [from.x, from.y + (to.y - from.y) * b] : [from.x + (to.x - from.x) * b, from.y], c2 = v ? [to.x, to.y - (to.y - from.y) * b] : [to.x - (to.x - from.x) * b, to.y], d = `M${f1(from.x)} ${f1(from.y)}C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(to.x)} ${f1(to.y)}`;
  if (s === 'pencil') return G({ class: 'vi-ribbon vi-ribbon--pencil' }, L(d, '#1A0D07', 5, { opacity: 0.35 }), L(d, mix(lit, '#FFFFFF', 0.3), 3.2, { 'stroke-dasharray': '1 9' }), C(from.x, from.y, 4, lit), C(to.x, to.y, 4, lit));
  const w = s === 'twice' ? 10 : 7, t = o.tagAt ?? 0.5, q = 1 - t, m = [0, 1].map((i) => q * q * q * [from.x, from.y][i] + 3 * q * q * t * c1[i] + 3 * q * t * t * c2[i] + t * t * t * [to.x, to.y][i]);
  return G({ class: `vi-ribbon vi-ribbon--${s}` }, L(d, '#120804', w + 2, { opacity: 0.4, transform: 'translate(2 4)' }), L(d, mix(col, '#1A0604', 0.6), w + 2.5), L(d, col, w, { class: 'vi-ribbon-body' }), s === 'twice' ? L(d, '#FFE3DC', 3.4, { 'stroke-dasharray': '12 11', class: 'vi-ribbon-dash' }) : L(d, lit, 2, { opacity: 0.8, transform: 'translate(-1 -1.5)' }),
    [from, to].map((p) => G(null, C(p.x + 1, p.y + 2, 8, '#120804', { opacity: 0.4 }), C(p.x, p.y, 7.5, mix(col, '#1A0604', 0.25), { stroke: mix(col, '#1A0604', 0.65), 'stroke-width': 1.5 }), C(p.x - 2, p.y - 2, 2.4, lit))), s === 'twice' && o.tag !== false && at(m[0] - 95, m[1] - 18, 1, promisedTag()));
}
const promisedTag = () => G({ class: 'vi-tag' }, P('M0 2H190V34H0L9 18Z', '#120804', { opacity: 0.45, transform: 'translate(2 3)' }), P('M0 2H190L181 18L190 34H0L9 18Z', PALETTE.red, { stroke: '#5E0D07', 'stroke-width': 1.8 }), T(95, 25, 'PROMISED TWICE', { size: 19, font: FONT.caps, fill: '#fff' }));
export function twiceSign(o = {}) { return art(190, 38, o, promisedTag()); }

// ---------- a player's place at the table ----------
// Leather desk mat, 440 x 224, with name plate, vials, coin dish and a groove for the goods cards.
// side: 'top' (cards on the lower edge) | 'bottom' (cards on the upper edge). Cards go in MAT.cards(side): 5 cards of 82 px, 86 px apart.
export const MAT = { w: 440, h: 224, card: 82, cards: (side) => ({ x: 7, y: side === 'bottom' ? 5 : 104, w: 426, h: 115 }), coins: (side) => ({ x: 312, y: side === 'bottom' ? 176 : 62 }) };
export function seatMat(o = {}) {
  const top = o.side !== 'bottom', pl = o.player, y = top ? 0 : 122, cy = top ? 98 : 0, g = nid('m'), b = nid('b'), n = String(o.coins ?? 0), night = o.dim;
  return art(440, 224, { ...o, class: 'vi-mat ' + (o.class || '') }, h('defs', null, rad(g, [[0, '#4B5A4F'], [1, '#26302A']], 0.4, 0.3, 0.9), lin(b, [[0, '#F7DE9B'], [0.5, '#CE9F42'], [1, '#8E6520']])),
    R(5, 8, 440, 222, 12, '#0B0402', { opacity: 0.42 }), R(0, 1.5, 440, 223, 11, '#161D19'), R(0, 0, 440, 222, 11, u(g), { stroke: '#141A16', 'stroke-width': 1.5 }), R(5, 5, 430, 212, 8, 'none', { stroke: '#C9B98C', 'stroke-width': 1.4, 'stroke-dasharray': '6 4', opacity: 0.55 }),
    R(8, cy + 5, 424, 114, 7, '#121814', { opacity: 0.5 }), L(`M14 ${cy + 119}H426`, '#738576', 1.2, { opacity: 0.5 }),
    // the player's ribbon
    P(`M14 ${y + 8}H22V${y + 92}L18 ${y + 87}L14 ${y + 92}Z`, pl.color, { stroke: INK, 'stroke-width': 1 }),
    sealAt(54, y + 50, 29, pl.seat, mix(pl.color, '#6B1A10', 0.28)), tok(pl, 64, y + 64, 23),
    // brass name plate
    R(93, y + 13, 162, 38, 4, '#0B0402', { opacity: 0.45 }), R(91, y + 10, 162, 38, 4, u(b), { stroke: '#5E3F0E', 'stroke-width': 1.5 }), R(94.5, y + 13.5, 155, 31, 2, 'none', { stroke: '#7A5414', 'stroke-width': 1, opacity: 0.7 }), C(98, y + 29, 2, '#6B4810'), C(246, y + 29, 2, '#6B4810'),
    T(172, y + 38, pl.name, { size: fit(pl.name, 136, 27, FONT.serif), fill: '#FFF0C0', opacity: 0.8 }), T(172, y + 37, pl.name, { size: fit(pl.name, 136, 27, FONT.serif), fill: '#2E1C08' }),
    G({ class: 'vi-vials' }, rackAt(94, y + 54, o.vials ?? 0, 0.97)),
    // coin dish
    E(350, y + 60, 84, 38, '#0B0402', { opacity: 0.45 }), E(347, y + 54, 84, 38, u(b), { stroke: '#5E3F0E', 'stroke-width': 1.6 }), E(347, y + 54, 76, 32, '#5B3D14'), E(349, y + 57, 73, 28, '#7C5722'), L(`M278 ${y + 44}C292 ${y + 26} 320 ${y + 20} 344 ${y + 19}`, '#FFF3C8', 2.4, { opacity: 0.8 }),
    G({ class: 'vi-coins' }, pileAt(311, y + 58, Math.ceil((o.coins ?? 0) / 4), 0.95)), h('text', { class: 'vi-coins-num', x: 379, y: y + 71, 'text-anchor': 'middle', 'font-family': FONT.num, 'font-weight': 700, 'font-size': n.length > 2 ? 38 : 47, fill: '#FFF6DC', stroke: '#2A1606', 'stroke-width': 6, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, n),
    o.leader && G({ transform: `translate(49 ${y + 24}) rotate(-9) scale(.82)`, class: 'vi-leader' }, P('M-20 6L-24-10L-11-2L0-16L11-2L24-10L20 6Z', PALETTE.gold, O(1.8)), C(0, -16, 3, PALETTE.red, O(1.2)), L('M-17 2H17', '#FFF3C8', 1.8)),
    o.done && G({ transform: `translate(232 ${y + 76})`, class: 'vi-donemark' }, C(0, 0, 17, PALETTE.brick, O(1.6)), L('M-8 0L-2 7L9-7', '#FFF6DC', 4.4)), night && R(0, 0, 440, 222, 11, '#120804', { opacity: 0.6 }));
}

// ---------- market twists ----------
export const TWISTS = {
  quiet: { name: 'A quiet market', text: () => 'Enjoy it.', short: () => 'Enjoy it.' },
  gold: { name: 'Gold Rush', text: (g) => `Everybody wants ${g}. It sells for double.`, short: (g) => `${GOODS[g].name} pays double` },
  rotten: { name: 'Rotten Crates', text: (g) => `${GOODS[g].name} has gone rotten. It sells for nothing, but patrons still pay for it.`, short: (g) => `${GOODS[g].name} pays nothing` },
  basket: { name: 'Full Basket', text: () => 'Sell at least one of all five goods and earn 6 extra coins.', short: (g, p) => 'All five goods: +' + ((p && p.basket) || 6) },
  pockets: { name: 'Deep Pockets', text: () => 'You may promise up to 10 coins in a contract.', short: () => 'Promise up to 10' },
  insults: { name: 'Cheap Insults', text: () => 'Accuse an honest signature and you pay only 1 coin.', short: (g, p) => 'Accuse wrongly: ' + ((p && p.wrong) || 1) },
  judge: { name: 'Angry Judge', text: () => 'A caught faker pays 5 coins to each accuser.', short: (g, p) => 'Fakers pay ' + ((p && p.fake) || 5) },
  leaky: { name: 'Leaky Bottle', text: () => 'Everybody finds one extra vanishing ink.', short: () => 'One extra vanishing ink' },
  honesty: { name: 'Honesty Week', text: () => 'Real ink on both sides, different goods: 4 coins each instead of 2.', short: (g, p) => 'Honest swaps: +' + ((p && p.honest) || 4) },
};
const rays = (cx, cy, r, c, op = 0.5) => P([...Array(14)].map((_, i) => { const a = i / 14 * 6.283, b = a + 0.2; return `M${cx} ${cy}L${f1(cx + Math.cos(a) * r)} ${f1(cy + Math.sin(a) * r)}L${f1(cx + Math.cos(b) * r)} ${f1(cy + Math.sin(b) * r)}Z`; }).join(''), c, { opacity: op });
const drawTwist = {
  quiet: () => [P('M12 84C14 60 30 52 52 52C78 52 90 62 90 80C90 92 78 94 52 94S12 96 12 84Z', '#4A4E58', O(2)), P('M66 56C84 58 90 68 88 82C86 92 74 94 56 94C74 88 78 70 66 56Z', '#2B2E36', { opacity: 0.6 }), P('M10 62L12 44L23 52C28 50 36 50 40 52L50 45L50 62C52 76 42 82 30 82S8 76 10 62Z', '#565B67', O(2)), L('M18 66q4 4 8 0M34 66q4 4 8 0M29 72l2 2l2-2M31 74v3', INK, 2), L('M8 70l-7-1M8 74l-6 3M52 70l7-1', '#CFC6B4', 1.4), P('M88 80C98 78 98 94 80 94L40 94C32 94 34 87 42 88C62 90 82 90 82 84Z', '#4A4E58', O(2)), T(62, 36, 'z', { size: 18, italic: true, fill: '#7A5414' }), T(74, 24, 'z', { size: 24, italic: true, fill: '#7A5414' }), coinAt(86, 97, 7), coinAt(14, 97, 7)],
  gold: (g) => [rays(50, 46, 62, '#FFF3B8', 0.8), at(13, 4, 0.74, ...drawGood[g]()), pileAt(18, 88, 4, 0.75), pileAt(80, 88, 5, 0.75), coinAt(50, 86, 12, '\u00d72')],
  rotten: (g) => [at(28, 6, 0.52, ...drawGood[g]()), P('M10 44H90V94H10Z', '#9B6B3A', O(2.2)), P('M70 44H90V94H60Z', '#5E3B1A', { opacity: 0.5 }), L('M10 60H90M10 77H90', INK, 1.6), L('M12 47H88', '#D9A86C', 2), P('M8 42H20V96H8ZM80 42H92V96H80Z', '#7F5229', O(2)), P('M20 90L74 46L82 50L28 95Z', '#8E6034', O(1.8)), L('M24 34c-8-8 6-12-2-22M78 36c8-8-6-12 2-24', '#6E8F2E', 4, { opacity: 0.85 }), ...[[88, 24], [14, 26], [64, 6]].map(([x, y]) => G({ transform: `translate(${x} ${y})` }, E(-3, -3, 3.5, 2, '#fff', O(0.7)), E(3, -3, 3.5, 2, '#fff', O(0.7)), C(0, 0, 2.6, INK))), L('M44 68l14 14M58 68l-14 14', PALETTE.red, 5)],
  basket: () => [L('M16 56C18 0 82 0 84 56', INK, 9), L('M16 56C18 0 82 0 84 56', '#B07A3E', 5), at(6, 22, 0.4, ...drawGood.silk()), at(58, 20, 0.4, ...drawGood.tea()), at(32, 8, 0.44, ...drawGood.wine()), at(22, 30, 0.36, ...drawGood.amber()), at(46, 30, 0.38, ...drawGood.spice()), P('M8 54H92L82 94H18Z', '#C08A4A', O(2.2)), L('M12 66H88M15 80H85', '#7A4E1E', 2.4), L('M24 56L28 92M38 56L40 92M50 56V92M62 56L60 92M76 56L72 92', '#7A4E1E', 2, { 'stroke-dasharray': '9 5' }), P('M4 50H96V60H4Z', '#D9A860', O(2)), L('M10 53l6 5M22 53l6 5M34 53l6 5M46 53l6 5M58 53l6 5M70 53l6 5M82 53l6 5', '#7A4E1E', 2)],
  pockets: () => [P('M0 0H100V100H0Z', '#3E5670'), P('M0 0H14L8 100H0Z', '#243548'), L('M12 0L6 100', '#C9B98C', 1.4, { 'stroke-dasharray': '5 4' }), pileAt(38, 38, 9, 1), pileAt(66, 40, 8, 1), coinAt(52, 26, 10), coinAt(80, 30, 8), P('M16 42H92V80C92 92 78 96 54 96S16 92 16 80Z', '#4C6884', O(2.2)), P('M12 36H96V52H12Z', '#5E7E9D', O(2.2)), L('M20 58V80C20 88 34 92 54 92S88 88 88 80V58', '#C9B98C', 1.6, { 'stroke-dasharray': '5 4' }), C(54, 44, 4, PALETTE.brass, O(1.4)), L('M16 39H60', '#A9C3DA', 1.8), L('M82 82l8 5M84 90l6-6', INK, 1.6), P('M70 6l3 7l7 1l-5 5l1 7l-6-4l-6 4l1-7l-5-5l7-1z', '#FFE9A8')],
  insults: () => [P('M8 12H66C74 12 76 16 76 22V44C76 50 72 54 66 54H40L24 68L26 54H12C6 54 4 50 4 44V22C4 16 6 12 8 12Z', '#FFF9E8', O(2.4)), L('M16 38l6-14l6 14l6-14l6 14M48 24c10-6 14 6 4 8M52 42v.5M62 22v14M62 42v.5', PALETTE.red, 4), at(0, 4, 1, candleAt(80, 90, 8, 22, false)), P('M66 90H94L90 97H70Z', PALETTE.brass, O(1.8)), coinAt(34, 84, 14, 1)],
  judge: () => [P('M10 100C12 80 30 76 50 76S88 80 90 100Z', '#7E1F1A', O(2)), P('M38 78H62L56 94H44Z', '#FFFDF2', O(1.6)), P('M20 74C10 60 12 14 50 12S90 60 80 74C74 82 26 82 20 74Z', '#EDE6D6', O(2)), L('M20 34c6 4 6 8 0 12M18 50c6 4 6 8 0 12M80 34c-6 4-6 8 0 12M82 50c-6 4-6 8 0 12M34 20c6 6 10 2 16 4s10-2 16-4', '#A79D8E', 2.2), P('M30 42C30 30 70 30 70 42V58C70 74 60 80 50 80S30 74 30 58Z', '#E2563F', O(1.8)), L('M35 42L46 48M65 42L54 48', INK, 4), C(42, 52, 2.4, INK), C(58, 52, 2.4, INK), P('M50 50L45 61H54Z', '#B93A28'), P('M39 65C44 60 56 60 61 65L58 73H42Z', '#5E0D07', O(1.4)), P('M42 65H58L57 68H43Z', '#fff'), G({ transform: 'translate(82 72) rotate(28)' }, P('M-3 0H3V34H-3Z', '#9B6335', O(1.6)), P('M-15-11H15V5H-15Z', '#7B4A24', O(1.8)), L('M-12-8H8', '#C28A55', 2)), L('M6 22l8 4M4 34l7 1M94 22l-8 4', PALETTE.red, 3)],
  leaky: () => [at(24, 2, 1.7, vialAt(0, 0, 1)), P('M12 90C14 80 34 78 52 80S92 80 92 90S70 98 50 98S10 98 12 90Z', '#CFEFE8', O(1.6)), L('M22 88c10-4 20-3 30-3', '#fff', 2.6), P('M74 50C80 60 83 62 83 67A9 9 0 0 1 65 67C65 62 68 60 74 50Z', '#CFEFE8', O(1.7)), L('M69 66c0 3 1 4 3 5', '#fff', 2), L('M58 40l10 5M58 46l7 6', INK, 1.8)],
  honesty: () => [rays(50, 54, 60, '#FFF3B8', 0.7), E(50, 13, 25, 7, 'none', { stroke: INK, 'stroke-width': 8 }), E(50, 13, 25, 7, 'none', { stroke: PALETTE.gold, 'stroke-width': 4.6 }), P('M50 92C20 70 10 54 14 40C18 26 38 24 50 40C62 24 82 26 86 40C90 54 80 70 50 92Z', '#C23A2E', O(2.4)), P('M70 32C84 38 86 52 74 68C68 76 60 84 50 92C80 70 90 54 86 40C82 32 76 30 70 32Z', '#6E140E', { opacity: 0.6 }), L('M22 44C23 37 28 35 33 36', '#F9A79A', 5), P('M30 58L46 50L50 54L54 50L70 58L62 72C58 76 54 74 50 71C46 74 42 76 38 72Z', '#F5D0AE', O(1.8)), L('M50 54L42 62M46 68l6-6M52 71l7-8', INK, 1.6), P('M20 56L32 52L40 70L28 76ZM80 56L68 52L60 70L72 76Z', '#FFFDF2', O(1.7))],
};
// Picture only, 100 x 100
export function twistIcon(id, o = {}) { const c = nid('c'); return art(100, 100, o, h('defs', null, h('clipPath', { id: c }, R(0, 0, 100, 100, 6))), G({ 'clip-path': u(c) }, drawTwist[id](o.good || 'silk'))); }
// Twist card. id from TWISTS, good for Gold Rush and Rotten Crates.
// large (420 x 230, full sentence, for the deal; pass text: view.twist.text) or compact:true (250 x 124, stays on the table; pass pays: view.pays)
export function twistCard(id, o = {}) {
  const t = TWISTS[id], g = o.good || 'silk', cm = o.compact, w = cm ? 250 : 420, ht = cm ? 124 : 230, s = cm ? 92 : 170, bg = nid('b'), pap = nid('p'), cl = nid('c'), txt = cm ? (o.short || t.short(g, o.pays)) : (o.text || t.text(g)), tx = s + (cm ? 22 : 36), tw = w - tx - (cm ? 12 : 20), body = cm ? 18.5 : 25, wr = balanced(txt, tw, body, FONT.text, 400), wt = balanced(t.name, tw, cm ? 23 : 34, FONT.serif), y0 = ht / 2 - ((wt.length - 1) * (cm ? 23 : 35) + wr.length * (cm ? 20 : 29)) / 2 + (cm ? 3 : 4);
  return art(w, ht, { ...o, title: `${t.name}: ${txt}`, class: `vi-twist ${o.class || ''}` }, h('defs', null, rad(bg, [[0, '#FFF6D8'], [1, '#D9A24E']], 0.4, 0.35, 0.8), lin(pap, [[0, '#FFF9E8'], [1, '#E6D2A6']], 0, 0, 1, 1), h('clipPath', { id: cl }, R(0, 0, 100, 100, 4))),
    R(5, 8, w, ht, 11, '#0B0402', { opacity: 0.4 }), R(0, 2.5, w, ht, 10, '#A98B55'), R(0, 0, w, ht, 10, u(pap), { stroke: '#8D7345' }), R(5, 5, w - 10, ht - 10, 6, 'none', { stroke: PALETTE.brick, 'stroke-width': cm ? 2.5 : 4 }), R(cm ? 8.5 : 10.5, cm ? 8.5 : 10.5, w - (cm ? 17 : 21), ht - (cm ? 17 : 21), 4, 'none', { stroke: PALETTE.brass, 'stroke-width': 1.2 }),
    at(cm ? 15 : 24, (ht - s) / 2, s / 100, R(0, 0, 100, 100, 4, u(bg)), G({ 'clip-path': u(cl) }, drawTwist[id](g)), R(0, 0, 100, 100, 4, 'none', { stroke: INK, 'stroke-width': 180 / s })),
    wt.map((l, i) => T(tx + tw / 2, y0 + i * (cm ? 23 : 35), l, { size: cm ? 23 : 34, fill: '#7E2A1E' })), wr.map((l, i) => T(tx + tw / 2, y0 + (wt.length - 1) * (cm ? 23 : 35) + (cm ? 24 : 38) + i * (cm ? 20 : 29), l, { size: body, weight: 400, font: FONT.text })));
}
export function twistBack(o = {}) { return art(420, 230, o, R(5, 8, 420, 230, 11, '#0B0402', { opacity: 0.4 }), R(0, 2.5, 420, 230, 10, '#A98B55'), R(0, 0, 420, 230, 10, PALETTE.parchmentLit, { stroke: '#8D7345' }), R(7, 7, 406, 216, 6, PALETTE.brick, { stroke: '#5E1D14', 'stroke-width': 2 }), rays(210, 115, 100, '#B9523F', 0.7), R(13, 13, 394, 204, 4, 'none', { stroke: PALETTE.brassLit, 'stroke-width': 1.6 }), C(210, 115, 62, '#7E2A1E', { stroke: PALETTE.brassLit, 'stroke-width': 3 }), T(210, 145, '?', { size: 92, italic: true, fill: PALETTE.brassLit })); }

const nameLine = (pl, cx, y, size, w, fill = INK) => { const q = fit(pl.name, w - q0(size), size, FONT.serif), tw = measure(pl.name, `700 ${q}px ${FONT.serif}`), s = q0(size) - 6, x = cx - (tw + s + 6) / 2; return [tok(pl, x, y - s * 0.86, s), T(x + s + 6, y, pl.name, { size: q, anchor: 'start', fill })]; };
const q0 = (size) => size * 0.75 + 6;
// ---------- envelopes ----------
// Patron envelope, 260 x 190. state: 'sealed' | 'unsealed' (closed, no wax yet) | 'open' (needs good: card rises out). player names it
export function envelope(o = {}) {
  const s = o.state || 'sealed', g = nid('e'), pl = o.player, open = s === 'open', H = open ? 330 : 190, y = open ? 140 : 0;
  return art(260, H, { ...o, class: `vi-envelope vi-envelope--${s} ${o.class || ''}` }, h('defs', null, lin(g, [[0, '#F8EBCB'], [1, '#D9BF8B']], 0, 0, 1, 1)), at(0, y, 1, R(6, 10, 256, 184, 6, '#0B0402', { opacity: 0.4 }), R(2, 4, 256, 182, 5, '#C9AC74', O(1.8)), open && P('M4 8L122-64Q130-70 138-64L256 8Z', '#B99A62', O(2))),
    open && G({ class: 'vi-envelope-card' }, at(38, -32, 0.767, h('svg', { width: 240, height: 330, viewBox: '0 0 240 330', style: { overflow: 'visible' } }, patronCard(o.good, { x: 0, y: 0 })))),
    at(0, y, 1, P('M2 6L112 104L2 184Z', '#EBD6A6', O(1.8)), P('M258 6L148 104L258 184Z', '#CFB37C', O(1.8)), P('M2 186L118 92Q130 84 142 92L258 186Z', u(g), O(1.8)), !open && P('M2 5H258L140 110Q130 118 120 110Z', '#F6E7C2', O(2)), !open && L('M10 8.5H248', '#fff', 2, { opacity: 0.7 }), pl && nameLine(pl, 130, 175, 28, 190), s === 'sealed' && at(130, 104, 1, G({ class: 'vi-stampin' }, sealAt(0, 0, 32, pl ? pl.seat : 'key', pl ? mix(pl.color, '#6B1A10', 0.28) : PALETTE.brick)))));
}

// ---------- signs, papers, awards ----------
// Paper slip for the line everybody must read. Any width; sub = smaller second line
export function promptSlip(text, o = {}) {
  const w = o.width || 520, sub = o.sub, ht = sub ? 96 : 66, size = fit(text, w - 70, o.big || 36, FONT.serif), pts = `M10 6H${w - 10}L${w - 2} ${ht * 0.27}L${w - 10} ${ht / 2}L${w - 2} ${ht * 0.73}L${w - 10} ${ht - 6}H10L2 ${ht * 0.73}L10 ${ht / 2}L2 ${ht * 0.27}Z`;
  return art(w, ht, { ...o, title: text, class: 'vi-slip ' + (o.class || '') }, P(pts, '#0B0402', { opacity: 0.42, transform: 'translate(4 6)' }), P(pts, PALETTE.parchmentLit, { stroke: '#8D7345', 'stroke-width': 1.5 }), P(`M18 12H${w - 18}V${ht - 12}H18Z`, 'none', { stroke: PALETTE.brick, 'stroke-width': 1.6 }), C(20, ht / 2, 5, PALETTE.brass, O(1.2)), C(w - 20, ht / 2, 5, PALETTE.brass, O(1.2)), T(w / 2, sub ? 46 : 45, text, { size }), sub && T(w / 2, 75, sub, { size: fit(sub, w - 70, 25, FONT.text, 400), weight: 400, italic: true, font: FONT.text, fill: '#5E3A1C' }));
}
// Silk ribbon for the last round and for winners
export function banner(text, o = {}) {
  const w = o.width || 560, c = o.color || PALETTE.brick, d = mix(c, '#1A0604', 0.5); return art(w, 80, { ...o, title: text, class: 'vi-banner ' + (o.class || '') }, P(`M4 24H70V74H4L22 49ZM${w - 4} 24H${w - 70}V74H${w - 4}L${w - 22} 49Z`, d, O(2)), P(`M44 62L70 74V60ZM${w - 44} 62L${w - 70} 74V60Z`, '#1A0604'), P(`M44 8Q${w / 2} -2 ${w - 44} 8V62Q${w / 2} 52 44 62Z`, c, O(2)), L(`M50 14Q${w / 2} 4 ${w - 50} 14M50 56Q${w / 2} 46 ${w - 50} 56`, PALETTE.brassLit, 1.6, { opacity: 0.8 }), T(w / 2, 42, text, { size: fit(text, w - 120, 31, FONT.serif), fill: '#FFF6DC' }));
}
// Open account book for the market sums, 620 x 380. Write rows with your own text between y 84 and 350, 54 apart
export function ledger(o = {}) {
  const r = rng(3), rows = [], sh = nid('s'); for (let i = 0; i < 6; i++) rows.push(`M34 ${100 + i * 50}H296M324 ${100 + i * 50}H586`);
  return art(620, 380, { ...o, class: 'vi-ledger ' + (o.class || '') }, R(8, 16, 612, 364, 12, '#0B0402', { opacity: 0.45 }), R(2, 8, 616, 364, 10, '#5E2418', O(2.4)), P('M14 22C110 8 250 8 310 26C370 8 510 8 606 22V358C510 344 370 344 310 362C250 344 110 344 14 358Z', '#D9C08C', O(1.5)), P('M18 18C110 4 250 4 310 22V356C250 338 110 338 18 352Z', '#FAEFD2', O(1.5)), P('M602 18C510 4 370 4 310 22V356C370 338 510 338 602 352Z', '#F1E2BF', O(1.5)), h('defs', null, lin(sh, [[0, '#8A5A20', 0], [0.5, '#8A5A20', 0.42], [0.52, '#8A5A20', 0.3], [1, '#8A5A20', 0]], 0, 0, 1, 0)), P('M240 11C268 12 290 15 310 22C330 15 350 12 380 11V340C350 342 330 348 310 356C290 348 268 343 240 340Z', u(sh)), L(rows.join(''), '#7FA0A8', 1.2, { opacity: 0.65 }), L('M232 60V340M540 60V340', '#C4574A', 1.4, { opacity: 0.6 }), o.title && T(164, 58, o.title, { size: 26, italic: true }), P('M296 356V378L303 370L310 378V356Z', PALETTE.brick, O(1.4)), C(560 + r() * 10, 320, 7, INK, { opacity: 0.85 }), C(574, 332, 2.4, INK), C(552, 334, 1.6, INK));
}
// Gilt frame for the swindle of the night. Inner opening is w-88 by h-88
export function frame(o = {}) {
  const w = o.width || 640, ht = o.height || 440, g = nid('f'), c = (x, y, a) => G({ transform: `translate(${x} ${y}) rotate(${a})` }, P('M-6-6H58C54 10 44 14 34 12C36 24 26 30 14 28C18 40 12 52-6 58Z', PALETTE.gold, O(2)), L('M4 4C18 2 30 4 40 2M4 4C2 18 4 30 2 40M10 10C20 10 24 14 22 20C16 22 11 19 10 10', '#FFF3C8', 2), C(4, 4, 6, PALETTE.brick, O(1.5)));
  return art(w, ht, { ...o, class: 'vi-frame ' + (o.class || '') }, h('defs', null, lin(g, [[0, '#F7DE9B'], [0.5, '#C08E33'], [1, '#6E4810']], 0, 0, 1, 1)), P(`M8 12H${w + 8}V${ht + 14}H8Z`, '#0B0402', { opacity: 0.45 }), P(`M0 0H${w}V${ht}H0ZM44 44V${ht - 44}H${w - 44}V44Z`, u(g), { ...O(2.4), 'fill-rule': 'evenodd' }), R(12, 12, w - 24, ht - 24, 0, 'none', { stroke: '#FFF0BF', 'stroke-width': 3, opacity: 0.7 }), R(28, 28, w - 56, ht - 56, 0, 'none', { stroke: '#6E4810', 'stroke-width': 7, 'stroke-dasharray': '2 9', 'stroke-linecap': 'round' }), R(40, 40, w - 80, ht - 80, 0, 'none', { stroke: '#4A2E08', 'stroke-width': 4 }), c(4, 4, 0), c(w - 4, 4, 90), c(w - 4, ht - 4, 180), c(4, ht - 4, 270),
    o.title && G({ transform: `translate(${w / 2} ${ht - 22})` }, P('M-150-20H150L160 0L150 20H-150L-160 0Z', PALETTE.brass, O(2)), T(0, 9, o.title, { size: fit(o.title, 270, 25, FONT.serif) })));
}
export function laurel(o = {}) {
  const side = (s) => G({ transform: s < 0 ? 'translate(200 0) scale(-1 1)' : null }, L('M100 172C50 168 20 126 32 44', '#7A5414', 4), [...Array(9)].map((_, i) => { const t = i / 8, x = 88 - 62 * Math.sin(t * 1.75) + t * 6, y = 170 - 126 * t; return G({ transform: `translate(${f1(x)} ${f1(y)}) rotate(${-65 + t * 72})` }, P('M0 0C-10-8-10-22 0-32C10-22 10-8 0 0Z', i % 2 ? PALETTE.gold : '#D8A238', O(1.7)), L('M0-3V-26', '#FFF3C8', 1.4)); }), [...Array(6)].map((_, i) => { const t = i / 6 + 0.1, x = 92 - 50 * Math.sin(t * 1.75), y = 158 - 112 * t; return P('M0 0C-7-6-7-15 0-23C7-15 7-6 0 0Z', '#F3D58A', { ...O(1.5), transform: `translate(${f1(x)} ${f1(y)}) rotate(${10 + t * 66})` }); }));
  return art(200, 200, { ...o, class: 'vi-laurel ' + (o.class || '') }, side(1), side(-1), P('M84 176C92 168 108 168 116 176L128 194L112 188L100 180L88 188L72 194Z', PALETTE.brick, O(2)));
}
// Award medal, 120 x 160. kind: 'trust' (a steady hand on a heart) | 'shameless' (a mask with a grin)
export function medal(kind, o = {}) {
  const c = kind === 'trust' ? '#2E6E8E' : '#8E2447'; return art(120, 160, o, P('M34 2H58L68 60H44Z', c, O(2)), P('M86 2H62L52 60H76Z', mix(c, '#000000', 0.25), O(2)), L('M40 4L52 56M80 4L68 56', '#FFF3C8', 2, { opacity: 0.6 }), at(60, 106, 2.4, G({ transform: 'translate(-21.5 -21.5)' }, coinAt(21.5, 21.5, 20, ''))), kind === 'trust'
    ? G(null, P('M60 134C40 120 32 108 36 97C40 87 53 87 60 97C67 87 80 87 84 97C88 108 80 120 60 134Z', '#C23A2E', O(2)), L('M42 101C43 96 46 95 49 95', '#F9A79A', 3), P('M48 112L56 104L62 106L76 102L78 112L68 120L56 122Z', '#F5D0AE', O(1.6)), L('M62 106L58 112M66 116l8-4', INK, 1.4), P('M74 98L88 94L92 110L79 115Z', '#FFFDF2', O(1.6)))
    : G(null, P('M30 92C40 84 52 88 60 94C68 88 80 84 90 92C92 108 82 114 74 114C66 114 63 108 60 104C57 108 54 114 46 114C38 114 28 108 30 92Z', INK, O(2)), P('M38 98C43 94 50 96 53 101C48 106 41 105 38 98Z', '#FFF6DC'), L('M68 101C72 96 78 96 82 99', '#FFF6DC', 3), C(47, 100, 2.2, INK), L('M44 122C52 132 70 132 80 118', '#7C2A20', 4), L('M34 90L22 84M86 90L98 84', '#8E2447', 3.4)));
}
export function stamp(text, o = {}) { const c = o.color || (text.startsWith('Fake') ? PALETTE.red : '#2F6B3A'), w = Math.max(120, measure(text, `700 44px ${FONT.serif}`) + 48); return art(w, 76, { ...o, title: text, class: 'vi-stampin ' + (o.class || '') }, R(4, 4, w - 8, 66, 8, PALETTE.parchmentLit, { opacity: 0.94 }), R(4, 4, w - 8, 66, 8, 'none', { stroke: c, 'stroke-width': 5 }), R(11, 11, w - 22, 52, 4, 'none', { stroke: c, 'stroke-width': 1.6 }), T(w / 2, 52, text, { size: 44, fill: c })); }
// Numbered wax tag for the candle phase
const tagAt = (n) => G(null, C(23, 25, 19, '#0B0402', { opacity: 0.4 }), C(22, 22, 19, PALETTE.brick, O(2)), C(22, 22, 14.5, '#7E2A1E'), L('M8 18C10 12 14 8 19 7', '#F0B7A6', 2.2), T(22, 30, String(n), { size: 24, font: FONT.num, fill: '#FFF6DC' }));
export function waxTag(n, o = {}) { return art(44, 44, o, tagAt(n)); }
export function dustPuff(o = {}) {
  return art(120, 90, { ...o, class: 'vi-puff ' + (o.class || '') }, P('M20 76C6 76 4 60 16 56C10 42 26 32 36 38C38 20 62 16 70 30C84 22 100 32 96 46C112 46 116 66 102 72C98 80 86 80 80 76C70 86 52 86 44 78C36 84 26 82 20 76Z', '#A98F62', { opacity: 0.55, transform: 'translate(3 4)' }),
    P('M20 76C6 76 4 60 16 56C10 42 26 32 36 38C38 20 62 16 70 30C84 22 100 32 96 46C112 46 116 66 102 72C98 80 86 80 80 76C70 86 52 86 44 78C36 84 26 82 20 76Z', '#F1E2BF', { stroke: '#8D7345', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }), P('M22 60C18 48 30 42 40 46C44 28 62 26 68 38C60 36 54 40 54 48C44 44 34 48 34 56C30 54 24 56 22 60Z', '#FFFDF2', { opacity: 0.9 }),
    L('M44 64c-8-1-9-13 0-14s10 9 4 11M78 60c9 0 10-13 1-14s-12 8-6 12M58 74c6 2 11-1 11-6', '#A98F62', 2.8), L('M12 36L3 30M28 20L22 10M54 12V2M82 16l6-10M106 34l10-5', '#F6E7C2', 3.2), [[8, 46, 2], [40, 10, 2.4], [70, 8, 1.8], [114, 46, 2.4]].map(([x, y, r]) => C(x, y, r, '#F6E7C2')));
}

// ---------- things on the table and in the shop ----------
const drawProp = {
  // brass scales, 240 x 230. tilt -1..1 (positive: right pan is heavier)
  scales: (o) => { const t = (o.tilt || 0) * 13, dy = t * 1.55, pan = (x, y) => G(null, L(`M${x} ${y}L${x - 38} ${y + 76}M${x} ${y}L${x + 38} ${y + 76}M${x} ${y}V${y + 74}`, PALETTE.brassLit, 1.6), P(`M${x - 44} ${y + 74}C${x - 38} ${y + 102} ${x + 38} ${y + 102} ${x + 44} ${y + 74}Z`, PALETTE.brass, O(2)), P(`M${x + 8} ${y + 93}C${x + 30} ${y + 92} ${x + 40} ${y + 84} ${x + 44} ${y + 74}H${x + 28}C${x + 26} ${y + 84} ${x + 18} ${y + 90} ${x + 8} ${y + 93}Z`, PALETTE.brassDark, { opacity: 0.6 }), E(x, y + 74, 44, 7, '#7C5722', O(1.8)), L(`M${x - 36} ${y + 82}C${x - 30} ${y + 90} ${x - 22} ${y + 93} ${x - 14} ${y + 94}`, '#FFF3C8', 2.4));
    return [E(124, 218, 70, 10, '#000', { opacity: 0.35 }), P('M70 216C72 198 100 200 108 188H132C140 200 168 198 170 216Z', PALETTE.brass, O(2.2)), L('M82 210C90 204 100 204 108 199', '#FFF3C8', 3), P('M113 190L116 44H124L127 190Z', PALETTE.brass, O(2)), L('M117.5 56L116 180', '#FFF3C8', 2.4), C(120, 118, 9, PALETTE.brass, O(1.8)), G({ transform: `rotate(${t} 120 44)` }, P('M44 46C70 30 100 36 120 40C140 36 170 30 196 46C170 42 140 50 120 50C100 50 70 42 44 46Z', PALETTE.brass, O(2)), L('M52 43C74 34 98 38 118 42', '#FFF3C8', 2)), C(120, 44, 9, PALETTE.brassLit, O(2)), P('M112 34L120 12L128 34Z', PALETTE.brass, O(1.8)), C(120, 11, 5, PALETTE.brick, O(1.6)), pan(46, 46 - dy), pan(194, 46 + dy)]; },
  // three bales of silk tied with cord, 260 x 170
  bales: () => { const roll = (x, y, w, c, l, d) => { const g = nid('r'); return G({ transform: `translate(${x} ${y})` }, h('defs', null, lin(g, [[0, l], [0.35, c], [1, d]])), R(0, 0, w, 52, 26, u(g), O(2.2)), L(`M22 11H${w - 40}`, '#fff', 3.4, { opacity: 0.4 }), L(`M18 40H${w - 30}M26 30H${w - 60}`, d, 1.8, { opacity: 0.6 }), E(w - 14, 26, 15, 26, mix(l, '#FFFFFF', 0.4), O(2)), L(`M${w - 14} 26c3-6 8 0 5 6s-12 4-12-6 7-19 12-14 6 30-4 32`, c, 2.4), C(w - 14, 26, 3.5, INK), [0.28, 0.62].map((q) => G(null, P(`M${w * q} 0h9c3 14 3 38 0 52h-9c3-14 3-38 0-52z`, PALETTE.gold, O(1.6)), L(`M${w * q + 3} 3c2 14 2 32 0 46`, '#FFF0BF', 1.6)))); };
    return [E(134, 158, 122, 11, '#000', { opacity: 0.35 }), roll(4, 106, 236, GOODS.silk.color, GOODS.silk.light, GOODS.silk.dark), roll(26, 60, 214, '#A33B2C', '#E08470', '#561810'), roll(12, 12, 200, GOODS.amber.color, GOODS.amber.light, GOODS.amber.dark), P('M40 62C30 100 44 128 26 160C40 168 50 156 62 164C70 130 60 100 70 62Z', '#8E2A1E', O(2)), L('M50 66C46 96 54 128 44 158', '#E08470', 2.4, { opacity: 0.7 }), G({ transform: 'translate(196 96) rotate(12)' }, P('M0 0H36V24H0Z', PALETTE.parchment, O(1.5)), T(18, 17, '12', { size: 17, font: FONT.num }))]; },
  // oil lamp, 150 x 250
  lamp: () => { const g = nid('l'); return [h('defs', null, rad(g, [[0, '#FFFBE0'], [0.35, '#FFD77A'], [1, '#E08A2C']], 0.5, 0.62, 0.6)), glow(75, 104, 170, 0.55), E(80, 238, 54, 9, '#000', { opacity: 0.35 }), P('M26 236C28 220 58 220 62 206H88C92 220 122 220 124 236Z', PALETTE.brass, O(2.2)), P('M36 176C36 210 114 210 114 176C114 160 92 158 88 152H62C58 158 36 160 36 176Z', PALETTE.brass, O(2.2)), P('M92 160C106 164 114 170 114 178C114 198 98 203 80 203C100 194 104 176 92 160Z', PALETTE.brassDark, { opacity: 0.6 }), L('M46 178C48 170 54 166 62 164', '#FFF3C8', 4), P('M54 152C34 120 42 90 58 74V34H92V74C108 90 116 120 96 152Z', u(g), { ...O(2.2), 'fill-opacity': 0.9 }), flameAt(75, 144, 1.35), L('M52 126C46 108 52 94 62 82V44', '#fff', 4, { opacity: 0.8 }), P('M50 146H100V156H50Z', PALETTE.brass, O(2)), P('M54 28H96V37H54Z', PALETTE.brass, O(1.8)), C(120, 180, 8, PALETTE.brass, O(2))]; },
  // crate that has clearly been dropped, 180 x 150
  crate: () => [E(94, 142, 84, 8, '#000', { opacity: 0.35 }), P('M10 24H170V140H10Z', '#A8753F', O(2.4)), P('M110 24H170V140H80Z', '#6B4320', { opacity: 0.4 }), L('M10 62H170M10 102H170', INK, 2), L('M14 28H166M14 66H164M14 106H164', '#DDAF74', 2), P('M8 20H30V144H8ZM150 20H172V144H150Z', '#8E5F2F', O(2.2)), C(19, 34, 2.4, INK), C(19, 130, 2.4, INK), C(161, 34, 2.4, INK), C(161, 130, 2.4, INK), T(90, 56, 'TEA', { size: 32, font: FONT.caps, fill: '#3A1E0A' }), T(90, 92, 'do not drop', { size: 21, italic: true, fill: '#3A1E0A' }), T(90, 130, '(dropped)', { size: 21, italic: true, fill: '#8E1F14' }), L('M118 24L126 40L120 50L130 61', INK, 2.4), P('M150 141q10-10 20-1zM128 143q8-7 14 0z', GOODS.tea.dark, O(1.2))],
  // wax stick and brass stamp, 130 x 90
  waxkit: () => [G({ transform: 'rotate(-18 60 50)' }, P('M8 50H92V64H8Z', '#0B0402', { opacity: 0.35, transform: 'translate(3 5)' }), P('M8 48H88L94 52V58L88 62H8Z', PALETTE.brick, O(2)), L('M12 52H84', '#E58D74', 2.6), P('M88 48C100 46 104 54 98 60C94 64 90 62 88 62Z', '#C24A37', O(1.8)), P('M22 48H34V62H22Z', PALETTE.gold, O(1.4))), G({ transform: 'translate(98 40) rotate(24)' }, E(4, 32, 19, 9, '#0B0402', { opacity: 0.35 }), E(0, 28, 18, 9, PALETTE.brassDark, O(2)), E(0, 23, 18, 9, PALETTE.brass, O(2)), P('M-6 22C-4 8-12 2-10-12C-8-24 8-24 10-12C12 2 4 8 6 22Z', '#7B4A24', O(2)), L('M-5-12C-6-4-2 2-2 12', '#C28A55', 3))],
  // inkwell with a quill standing in it, 120 x 130
  inkwell: () => { const g = nid('i'); return [h('defs', null, lin(g, [[0, '#6C7684'], [0.4, '#2C3440'], [1, '#0D1117']], 0, 0, 1, 0.5)), E(52, 116, 44, 9, '#0B0402', { opacity: 0.4 }), P('M46 78C52 48 74 18 114 4C116 36 96 66 58 80Z', '#F4F8F6', O(2)), P('M50 80C64 54 86 28 114 4C114 36 96 66 58 80Z', '#9FBCC0', { opacity: 0.7 }), L('M48 88C62 58 84 30 112 7', INK, 1.4), L('M70 52L60 50M82 38L72 34M78 56L84 64M92 40L100 46', '#5F8389', 1.6), P('M30 78H66V88C84 92 90 100 90 108C90 118 78 120 48 120S6 118 6 108C6 100 14 92 30 88Z', u(g), O(2.2)), E(48, 78, 19, 5.5, '#10141A', O(2)), L('M14 106C16 98 24 94 34 93', '#C9D6E2', 3.4, { opacity: 0.8 }), C(102, 118, 5, INK), C(112, 112, 2, INK)]; },
};
const PROP = { scales: [240, 230], bales: [260, 170], lamp: [150, 250], crate: [180, 150], waxkit: [130, 90], inkwell: [120, 130] };
// name: scales (tilt) | bales | lamp | crate | waxkit | inkwell
export function prop(name, o = {}) { return art(PROP[name][0], PROP[name][1], { ...o, class: `vi-prop-${name} ${o.class || ''}` }, drawProp[name](o)); }
const propAt = (name, x, y, s, o = {}) => at(x, y, s, ...[drawProp[name](o)].flat());

function grain(x, y, w, ht, seed, dark, lit) {
  const r = rng(seed), d = [], l = []; const kx = x + w * (0.15 + r() * 0.7), ky = y + ht * (0.3 + r() * 0.4), knot = r() > 0.45;
  for (let yy = y + 5; yy < y + ht - 2; yy += 6 + r() * 9) { let s = `M${f1(x)} ${f1(yy)}`, px = x; const am = 2 + r() * 5; while (px < x + w) { const nx = Math.min(x + w, px + 90 + r() * 120), near = knot && Math.abs((px + nx) / 2 - kx) < 90 ? Math.sign(yy - ky || 1) * Math.max(0, 16 - Math.abs(yy - ky) * 0.3) : 0; s += `Q${f1((px + nx) / 2)} ${f1(yy + (r() - 0.5) * am * 2 + near)} ${f1(nx)} ${f1(yy + (r() - 0.5) * am)}`; px = nx; } (r() > 0.72 ? l : d).push(s); }
  return [L(d.join(''), dark, 1.4, { opacity: 0.4 }), L(l.join(''), lit, 1.2, { opacity: 0.28 }), knot && G({ opacity: 0.55 }, E(kx, ky, 15, 6, dark), E(kx, ky, 10, 3.6, '#1A0D06'), E(kx, ky, 22, 10, 'none', { stroke: dark, 'stroke-width': 1.4 }))];
}
// The merchant's table from above, 1440 x 848, fills its box (slice). night: 0..1 darkens. bare: no props
export function tableTop(o = {}) {
  const g = nid('t'), v = nid('v'), n = nid('n'), r = rng(12), planks = [0, 150, 318, 478, 640, 848], tones = ['#4A2D1B', '#523320', '#472A19', '#55351F', '#492C1A'];
  const el = art(1440, 848, { ...o, class: 'vi-tabletop ' + (o.class || '') }, h('defs', null, rad(g, [[0, '#FFC06A', 0.46], [0.4, '#F0A552', 0.23], [0.75, '#E8964A', 0.05], [1, '#E8964A', 0]], 0.46, 0.44, 0.62), rad(v, [[0.5, '#0B0402', 0], [1, '#0B0402', 0.72]], 0.48, 0.47, 0.76), rad(n, [[0, '#0A0508', 0.6], [1, '#050206', 0.94]], 0.5, 0.5, 0.75)),
    R(-300, -200, 2040, 1248, 0, '#4A2D1B'), planks.slice(0, 5).map((y, i) => G(null, R(-300, y, 2040, planks[i + 1] - y, 0, tones[i]), grain(-300, y, 2040, planks[i + 1] - y, i + 3, '#1F1009', '#A56F42'), L(`M-300 ${y}H1740`, '#160A05', 3.4), L(`M-300 ${y + 3}H1740`, '#9A6B42', 1.2, { opacity: 0.45 }))),
    [[330, 0], [1010, 1], [560, 2], [1180, 3], [240, 4]].map(([x, i]) => L(`M${x} ${planks[i] + 2}V${planks[i + 1] - 2}`, '#160A05', 2.6)),
    // chart inlaid in brass
    G({ opacity: 0.5 }, C(720, 424, 196, 'none', { stroke: '#1A0D06', 'stroke-width': 5, opacity: 0.6 }), C(720, 424, 196, 'none', { stroke: PALETTE.brass, 'stroke-width': 2.4 }), C(720, 424, 184, 'none', { stroke: PALETTE.brass, 'stroke-width': 1.4, 'stroke-dasharray': '3 7' }), [...Array(16)].map((_, i) => P(i % 2 ? 'M0-150L5-60L0-40L-5-60Z' : i % 4 ? 'M0-172L9-50L0-28L-9-50Z' : 'M0-182L14-46L0-20L-14-46Z', i % 2 ? '#7A5414' : '#A67C34', { transform: `translate(720 424) rotate(${i * 22.5})`, stroke: '#1A0D06', 'stroke-width': 1 })), [...Array(8)].map((_, i) => P(i % 2 ? 'M0-172L9-50L0-28Z' : 'M0-182L14-46L0-20Z', '#4A2D1B', { transform: `translate(720 424) rotate(${i * 45})`, opacity: 0.6 })), C(720, 424, 26, 'none', { stroke: PALETTE.brass, 'stroke-width': 2 })),
    // years of business: rings, ink, wax
    G({ opacity: 0.36 }, L('M330 412a38 38 0 1 1-12-26', '#160A05', 5), L('M1108 316a33 33 0 1 0 20-22', '#160A05', 4), L('M470 640a34 34 0 1 1 22 8', '#160A05', 3.4)), [[1000, 610, 9], [1016, 600, 3.4], [990, 626, 2.4], [446, 226, 6], [456, 236, 2.4], [434, 700, 4]].map(([x, y, q]) => E(x, y, q * 1.2, q, '#0B0608', { opacity: 0.75 })), L('M900 640l44 9M560 214l30-7M300 560l22 4M1130 560l34-8', '#120804', 1.6, { opacity: 0.6 }), L('M900 641.5l44 9M560 215.5l30-7', '#B07E50', 1, { opacity: 0.5 }), [[548, 648], [905, 196]].map(([x, y]) => G(null, P(`M${x} ${y}c8-8 20-2 18 6s-14 10-20 4s-4-6 2-10z`, '#C9B27C', { opacity: 0.75, stroke: '#6E5426', 'stroke-width': 1 }), L(`M${x + 1} ${y + 2}q5-4 9-2`, '#FFF9E8', 1.6, { opacity: 0.8 }))),
    R(-300, -200, 2040, 1248, 0, u(g)), R(-300, -200, 2040, 1248, 0, u(v)),
    !o.bare && G({ class: 'vi-table-props' }, propAt('inkwell', 474, 14, 0.76), propAt('waxkit', 868, 26, 0.82), G({ transform: 'translate(478 746) scale(.8)' }, [purseBody()]), pileAt(930, 806, 13, 0.95), pileAt(886, 826, 3, 0.95)),
    o.night && R(-300, -200, 2040, 1248, 0, u(n), { opacity: o.night, class: 'vi-night' }));
  el.setAttribute('preserveAspectRatio', 'xMidYMid slice'); return el;
}
const purseBody = () => G(null, [...purse().childNodes].slice(0));

// The counting house by lamplight, 1440 x 848, fills its box (slice): for the introduction, swindle, unmasking and results.
// Quiet middle for your own pieces: x 330..1110, y 70..700. The counter starts at y 640. dark: 0..1
export function countingHouse(o = {}) {
  const w = nid('w'), l = nid('l'), s = nid('s'), v = nid('v'), k = nid('k'), c = nid('c'), r = rng(21);
  const panel = (x, y, pw, ph) => G(null, R(x, y, pw, ph, 2, '#1F120C'), R(x + 4, y + 4, pw - 8, ph - 8, 2, 'none', { stroke: '#543824', 'stroke-width': 2 }), R(x + 14, y + 14, pw - 28, ph - 28, 2, '#2E1C13', { stroke: '#120904', 'stroke-width': 2 }));
  const shelf = (x, y, sw) => G(null, R(x, y + 12, sw, 16, 0, '#0B0402', { opacity: 0.5 }), R(x - 8, y, sw + 16, 13, 2, '#5E3B22', O(1.8)), L(`M${x - 4} ${y + 3}H${x + sw + 4}`, '#A9774A', 2)), jar = (x, y, col, ht = 58) => G(null, P(`M${x} ${y}V${y - ht + 14}C${x} ${y - ht + 4} ${x + 6} ${y - ht + 6} ${x + 8} ${y - ht}H${x + 32}C${x + 34} ${y - ht + 6} ${x + 40} ${y - ht + 4} ${x + 40} ${y - ht + 14}V${y}Z`, col, O(1.8)), P(`M${x + 6} ${y - ht - 8}H${x + 34}V${y - ht + 1}H${x + 6}Z`, '#B98A52', O(1.6)), L(`M${x + 7} ${y - ht + 20}V${y - 8}`, '#fff', 3, { opacity: 0.35 }), R(x + 9, y - 32, 24, 17, 1, PALETTE.parchment, O(1))), good = (id, x, y, q) => at(x, y - 94 * q, q, ...drawGood[id]());
  const wall = []; for (let i = 0; i < 9; i++) wall.push(panel(-260 + i * 218, 470, 212, 200));
  const stars = []; for (let i = 0; i < 26; i++) stars.push(C(f1(560 + r() * 320), f1(80 + r() * 170), f1(0.8 + r() * 1.4), '#FFF3D0', { opacity: 0.8 }));
  const boat = (x, y, q, lamp) => at(x, y, q, P('M-40 0H44C38 16 28 20 0 20S-34 14-40 0Z', '#0E1722'), L('M-14 0V-62M16 0V-74M-46-6L-38 0M44 0L62-10', '#0E1722', 3), P('M-14-58C-34-46-34-20-16-8ZM16-70C40-54 40-24 18-8ZM14-66C2-50 0-24 12-10Z', '#22344A'), lamp && C(40, -8, 3, '#FFD27A'), lamp && L('M40 24V44', '#FFD27A', 3, { opacity: 0.35, 'stroke-dasharray': '5 5' }));
  const el = art(1440, 848, { ...o, class: 'vi-countinghouse ' + (o.class || '') }, h('defs', null, lin(w, [[0, '#24150E'], [1, '#3B2417']]), rad(l, [[0, '#FFD892', 0.62], [0.35, '#F2B860', 0.24], [1, '#F2B860', 0]], 0.5, 0.5, 0.5), lin(s, [[0, '#101C30'], [0.7, '#2B4A62'], [1, '#54788A']]), rad(v, [[0.45, '#080303', 0], [1, '#080303', 0.75]], 0.5, 0.5, 0.75), lin(k, [[0, '#6E4628'], [0.4, '#50311D'], [1, '#2A170D']]), h('clipPath', { id: c }, P('M540 344V170C540 40 900 40 900 170V344Z'))),
    R(-300, -200, 2040, 1248, 0, u(w)), [...Array(28)].map((_, i) => P(`M${-280 + i * 74} -200V470h37V-200z`, '#2B1A11', { opacity: 0.55 })), wall, R(-300, 456, 2040, 16, 0, '#54361F', O(2)), L('M-300 460H1740', '#A9774A', 2, { opacity: 0.6 }),
    // harbour at night through the arched window
    P('M524 356V168C524 18 916 18 916 168V356Z', '#5E3B22', O(3)), G({ 'clip-path': u(c) }, R(530, 40, 380, 320, 0, u(s)), stars, C(800, 128, 27, '#FBEFC8'), C(791, 122, 5, '#E4D3A0'), C(808, 138, 7, '#E4D3A0'), C(800, 128, 46, '#FBEFC8', { opacity: 0.12 }), P('M530 268C560 250 590 262 610 252C640 240 660 262 700 258L720 262H910V360H530Z', '#16253A'), P('M556 262v-22h10v-10l6-8l6 8v10h16v22M612 258v-14l10-8l10 8v14', '#16253A'), R(562, 246, 4, 5, 0, '#FFD27A'), R(620, 246, 4, 5, 0, '#FFD27A'), R(530, 274, 380, 90, 0, '#1C3248'), L('M780 286h40M770 300h62M786 314h34M560 296h50M620 322h60', '#8FB3B8', 2.4, { opacity: 0.4 }), boat(660, 280, 0.9, true), boat(858, 270, 0.5, true)),
    L('M720 58V344M540 200H900M630 78V344M810 78V344', '#5E3B22', 8), L('M718 62V344M540 197H900M628 80V344M808 80V344', '#A9774A', 1.6, { opacity: 0.6 }), R(510, 342, 420, 18, 2, '#6E4628', O(2.4)), L('M514 346H926', '#C28A55', 2),
    // shelves full of stock
    [[40, 180], [40, 312], [40, 440]].map(([x, y]) => shelf(x, y, 380)), [[1020, 180], [1020, 312], [1020, 440]].map(([x, y]) => shelf(x, y, 380)),
    propAt('bales', 52, 70, 0.7), good('tea', 246, 180, 0.8), good('tea', 330, 180, 0.8), jar(60, 312, '#B8573A'), jar(108, 312, '#D9A233', 70), jar(156, 312, '#8E3F0E', 50), good('amber', 208, 312, 0.72), good('wine', 288, 312, 0.95), jar(372, 312, '#54747A', 66), good('spice', 54, 440, 0.9), jar(154, 440, '#6B7F3A', 76), jar(202, 440, '#A9793A', 60), good('silk', 252, 440, 0.92), good('tea', 346, 440, 0.76),
    good('wine', 1030, 180, 0.95), good('wine', 1112, 180, 0.95), jar(1206, 180, '#7E2A3A', 70), good('silk', 1256, 180, 0.9), jar(1352, 180, '#D9772B', 54), good('spice', 1026, 312, 0.86), propAt('crate', 1124, 206, 0.74), good('amber', 1268, 312, 0.8), jar(1354, 312, '#5B8C3A', 74), jar(1030, 440, '#3E6A78', 74), jar(1078, 440, '#C98614', 58), good('tea', 1126, 440, 0.86), propAt('bales', 1214, 330, 0.7),
    // the counter
    R(-300, 640, 2040, 420, 0, u(k)), grain(-300, 652, 2040, 220, 9, '#1A0D06', '#B98252'), R(-300, 636, 2040, 14, 0, '#8A5C36', O(2.2)), L('M-300 640H1740', '#D8A56C', 2.4, { opacity: 0.8 }),
    E(230, 380, 560, 460, u(l)), E(1230, 420, 420, 380, u(l), { opacity: 0.6 }), R(-300, -200, 2040, 1248, 0, u(v)),
    !o.bare && G({ class: 'vi-shop-props' }, propAt('lamp', 40, 470, 1.25), propAt('scales', 1150, 494, 1.12, { tilt: 0.5 }), at(1158, 588, 0.42, ...drawGood.amber()), pileAt(1368, 639, 8, 0.95), G({ transform: 'translate(212 690) scale(1.05)' }, purseBody())),
    o.dark && R(-300, -200, 2040, 1248, 0, '#080304', { opacity: o.dark, class: 'vi-night' }));
  el.setAttribute('preserveAspectRatio', 'xMidYMid slice'); return el;
}
// Darkness with pools of light, for the candle and reveal phases. holes: [{x,y,r}] in 1440 x 848 coordinates
export function nightVeil(holes = [], o = {}) {
  const m = nid('m'), g = nid('g'); const el = art(1440, 848, { ...o, class: 'vi-veil ' + (o.class || '') }, h('defs', null, rad(g, [[0, '#000', 1], [0.55, '#000', 0.9], [1, '#000', 0]], 0.5, 0.5, 0.5), h('mask', { id: m, maskUnits: 'userSpaceOnUse', x: -300, y: -200, width: 2040, height: 1248 }, R(-300, -200, 2040, 1248, 0, '#fff'), holes.map((q) => C(q.x, q.y, q.r, u(g))))), R(-300, -200, 2040, 1248, 0, '#0A0508', { opacity: o.depth ?? 0.72, mask: u(m) }), holes.map((q) => glow(q.x, q.y, q.r, 0.22)));
  el.setAttribute('preserveAspectRatio', 'xMidYMid slice'); el.style.pointerEvents = 'none'; return el;
}
// Outlines of the lettering, so that the title looks the same on every machine
const TITLE = { Vanishing: ["M17.6 1.6Q21.6 -2.0 23.9 -7.0Q26.1 -11.9 27.8 -17.7Q29.4 -23.5 31.1 -29.8Q32.8 -36.1 35.8 -42.5Q38.8 -48.9 43.8 -55.2Q48.8 -61.4 56.9 -66.9L56.7 -67.1Q52.6 -65.6 48.0 -64.2Q43.3 -62.9 38.8 -61.5Q34.2 -60.0 30.0 -58.2Q25.7 -56.5 22.5 -54.2Q19.3 -51.8 17.4 -48.8Q15.4 -45.7 15.4 -41.5Q15.4 -39.1 17.0 -37.1Q18.6 -35.0 21.5 -35.0Q23.5 -35.0 25.0 -36.1Q26.4 -37.2 27.4 -38.7Q28.3 -40.2 28.8 -41.9Q29.2 -43.5 29.2 -44.6Q29.2 -45.9 29.0 -47.2Q28.7 -48.6 28.4 -49.7L29.4 -50.1Q29.9 -48.9 30.2 -47.7Q30.4 -46.4 30.4 -44.9Q30.4 -42.5 29.6 -40.2Q28.8 -37.9 27.2 -36.2Q25.6 -34.5 23.2 -33.5Q20.7 -32.4 17.4 -32.4Q13.5 -32.4 10.8 -35.1Q8.0 -37.8 8.0 -41.8Q8.0 -45.9 10.0 -49.0Q11.9 -52.0 15.2 -54.3Q18.4 -56.6 22.6 -58.2Q26.7 -59.9 31.2 -61.2Q35.7 -62.5 40.2 -63.6Q44.7 -64.6 48.5 -65.7Q51.6 -66.6 53.8 -67.3Q56.0 -68.0 57.7 -68.7Q59.4 -69.4 60.8 -70.0Q62.2 -70.7 63.6 -71.4L64.3 -70.8Q59.7 -67.7 56.9 -63.2Q54.0 -58.7 52.0 -53.4Q50.0 -48.0 48.4 -42.0Q46.7 -35.9 44.6 -29.7Q42.4 -23.4 39.3 -17.2Q36.2 -11.1 31.2 -5.4L31.4 -5.2Q37.5 -8.3 43.7 -12.0Q49.9 -15.6 55.6 -19.8Q61.2 -23.9 66.1 -28.6Q71.0 -33.2 74.6 -38.3Q78.2 -43.4 80.2 -49.0Q82.3 -54.5 82.3 -60.4Q81.5 -61.0 80.8 -62.2Q80.1 -63.4 80.1 -65.1Q80.1 -67.9 82.1 -69.7Q84.0 -71.4 86.7 -71.4Q90.8 -71.4 92.6 -68.5Q94.3 -65.7 94.3 -62.1Q94.3 -56.9 91.3 -51.3Q88.3 -45.7 83.3 -40.2Q78.3 -34.6 71.7 -29.3Q65.0 -24.0 57.8 -19.4Q49.7 -14.2 43.4 -10.6Q37.0 -7.0 32.2 -4.5Q27.5 -1.9 24.2 -0.2Q20.9 1.6 18.8 3.0Z", "M128.4 -36.0Q127.3 -34.4 125.6 -31.9Q123.8 -29.4 121.8 -26.5Q119.8 -23.6 117.8 -20.5Q115.8 -17.3 114.2 -14.3Q112.5 -11.3 111.5 -8.7Q110.4 -6.1 110.4 -4.3Q110.4 -1.4 112.7 -1.4Q114.8 -1.4 117.7 -3.4Q120.5 -5.4 123.9 -8.8Q127.3 -12.1 131.0 -16.6Q134.7 -21.1 138.5 -26.1L139.1 -25.7Q135.1 -20.6 131.3 -15.8Q127.5 -10.9 123.8 -7.2Q120.0 -3.4 116.2 -1.1Q112.5 1.2 108.6 1.2Q105.2 1.2 103.4 0.1Q101.6 -1.0 100.8 -2.7Q99.9 -4.3 99.8 -6.1Q99.6 -7.9 99.6 -9.3L99.3 -9.5Q97.7 -7.6 95.9 -5.7Q94.0 -3.8 91.8 -2.2Q89.6 -0.7 87.2 0.2Q84.8 1.2 82.1 1.2Q77.3 1.2 74.9 -1.7Q72.4 -4.5 72.4 -10.8Q72.4 -15.2 74.6 -19.9Q76.8 -24.5 80.9 -28.4Q84.9 -32.2 90.5 -34.7Q96.1 -37.2 102.8 -37.2Q106.7 -37.2 108.8 -35.2Q110.8 -33.3 111.4 -30.4L111.6 -30.4L114.2 -35.6ZM88.7 -3.2Q90.8 -3.2 94.1 -5.9Q97.4 -8.6 100.6 -12.8Q103.8 -17.0 106.1 -22.0Q108.4 -26.9 108.4 -31.4Q108.4 -33.7 107.1 -34.9Q105.7 -36.0 104.0 -36.0Q101.9 -36.0 99.8 -34.6Q97.6 -33.2 95.6 -30.9Q93.5 -28.5 91.7 -25.6Q89.8 -22.6 88.4 -19.6Q87.0 -16.5 86.2 -13.5Q85.4 -10.5 85.4 -8.2Q85.4 -6.5 86.1 -4.9Q86.7 -3.2 88.7 -3.2Z", "M120.1 -0.0L140.8 -35.4L155.0 -36.0Q147.8 -26.0 141.2 -15.6L141.4 -15.4Q144.0 -18.7 147.2 -22.5Q150.4 -26.3 154.0 -29.6Q157.5 -32.8 161.2 -35.0Q165.0 -37.2 168.7 -37.2Q172.5 -37.2 175.1 -35.2Q177.6 -33.3 177.6 -29.3Q177.6 -26.0 175.6 -22.5Q173.5 -19.0 171.0 -15.7Q168.5 -12.3 166.5 -9.2Q164.4 -6.2 164.4 -3.9Q164.4 -2.9 165.0 -2.1Q165.5 -1.4 166.7 -1.4Q168.9 -1.4 171.7 -3.5Q174.5 -5.5 177.5 -8.5Q179.8 -10.8 182.1 -13.5Q184.4 -16.1 186.4 -18.6Q188.4 -21.0 190.0 -23.1Q191.6 -25.1 192.5 -26.3L193.4 -25.8Q190.0 -21.3 186.2 -16.5Q182.3 -11.7 178.4 -7.7Q174.3 -3.5 170.5 -1.2Q166.6 1.2 162.6 1.2Q158.1 1.2 155.9 -1.5Q153.6 -4.1 153.6 -8.3Q153.6 -11.9 155.6 -15.2Q157.5 -18.4 159.9 -21.2Q162.3 -24.1 164.2 -26.5Q166.2 -28.9 166.2 -31.0Q166.2 -33.8 163.5 -33.8Q161.7 -33.8 159.1 -32.0Q156.5 -30.1 153.5 -27.1Q150.5 -24.1 147.4 -20.4Q144.3 -16.7 141.6 -13.0Q138.8 -9.3 136.8 -6.0Q134.7 -2.7 133.7 -0.6Z", "M209.0 -36.0Q205.8 -30.9 202.7 -26.1Q199.6 -21.3 197.2 -17.2Q194.8 -13.0 193.3 -9.8Q191.9 -6.6 191.9 -4.7Q191.9 -3.3 192.4 -2.4Q192.9 -1.4 194.2 -1.4Q196.2 -1.4 198.6 -2.9Q200.9 -4.3 203.4 -6.6Q205.9 -8.8 208.4 -11.7Q210.9 -14.5 213.1 -17.2Q215.3 -20.0 217.1 -22.5Q218.8 -24.9 219.9 -26.4L220.7 -26.1Q218.3 -22.7 214.7 -17.9Q211.1 -13.0 206.6 -8.4Q202.0 -3.7 198.1 -1.2Q194.2 1.2 189.4 1.2Q185.3 1.2 183.2 -1.2Q181.1 -3.5 181.1 -7.7Q181.1 -12.2 184.9 -18.9Q188.8 -25.7 194.7 -35.6ZM203.9 -51.6Q203.9 -54.5 205.9 -56.6Q208.0 -58.6 210.9 -58.6Q213.8 -58.6 215.8 -56.6Q217.9 -54.5 217.9 -51.6Q217.9 -48.7 215.8 -46.7Q213.8 -44.6 210.9 -44.6Q208.0 -44.6 205.9 -46.7Q203.9 -48.7 203.9 -51.6Z", "M261.6 -25.8Q257.9 -20.3 253.8 -15.4Q249.6 -10.5 244.5 -6.8Q239.4 -3.1 233.1 -1.0Q226.8 1.2 218.7 1.2Q215.7 1.2 213.1 0.6Q210.4 -0.0 208.5 -1.3Q206.6 -2.6 205.5 -4.7Q204.4 -6.7 204.4 -9.5Q204.4 -13.2 206.8 -15.4Q209.1 -17.5 212.2 -17.5Q214.3 -17.5 215.8 -16.3Q217.3 -15.1 217.3 -12.7Q217.3 -10.5 216.0 -9.4Q214.7 -8.3 213.1 -8.3Q211.9 -8.3 211.1 -8.6Q210.6 -7.8 210.6 -6.7Q210.6 -3.5 212.3 -1.8Q214.0 -0.0 217.3 -0.0Q221.6 -0.0 223.7 -2.5Q225.8 -5.0 225.8 -8.5Q225.8 -10.6 224.5 -12.6Q223.2 -14.6 221.7 -16.7Q220.1 -18.7 218.8 -20.8Q217.5 -22.8 217.5 -24.9Q217.5 -27.3 218.6 -29.5Q219.7 -31.7 221.9 -33.5Q224.0 -35.2 227.1 -36.2Q230.2 -37.2 234.2 -37.2Q240.0 -37.2 243.7 -35.2Q247.3 -33.3 247.3 -29.6Q247.3 -26.8 245.4 -25.1Q243.5 -23.3 240.9 -23.3Q238.6 -23.3 236.6 -24.5Q237.3 -25.6 237.7 -26.8Q238.1 -28.0 238.1 -29.5Q238.1 -32.0 237.0 -34.0Q235.8 -36.0 233.2 -36.0Q230.9 -36.0 229.6 -34.4Q228.3 -32.8 228.3 -30.2Q228.3 -27.7 229.8 -25.6Q231.3 -23.4 233.1 -21.3Q234.8 -19.2 236.3 -16.9Q237.8 -14.6 237.8 -11.7Q237.8 -8.3 236.2 -6.0Q234.7 -3.6 231.5 -1.8L231.7 -1.6Q236.0 -2.8 240.2 -5.4Q244.3 -7.9 248.1 -11.3Q251.9 -14.7 255.2 -18.7Q258.4 -22.6 260.9 -26.6Z", "M242.3 -0.0Q252.6 -17.4 262.6 -34.8Q272.6 -52.1 282.9 -69.6L297.2 -70.6Q288.9 -56.7 280.4 -42.6Q272.0 -28.5 263.5 -15.7L263.7 -15.5Q266.0 -18.6 269.1 -22.4Q272.1 -26.1 275.7 -29.4Q279.3 -32.7 283.3 -35.0Q287.3 -37.2 291.3 -37.2Q294.6 -37.2 297.1 -35.5Q299.5 -33.7 299.5 -29.6Q299.5 -26.0 297.4 -22.4Q295.4 -18.7 292.9 -15.4Q290.4 -12.0 288.4 -9.0Q286.3 -6.0 286.3 -3.8Q286.3 -2.7 286.9 -2.1Q287.4 -1.4 288.5 -1.4Q290.5 -1.4 293.1 -3.1Q295.6 -4.7 298.2 -7.2Q300.9 -9.7 303.5 -12.8Q306.1 -15.8 308.3 -18.6Q310.5 -21.3 312.1 -23.5Q313.7 -25.6 314.4 -26.4L315.0 -25.9Q313.3 -23.8 311.2 -21.0Q309.2 -18.2 306.8 -15.2Q304.3 -12.1 301.6 -9.2Q298.9 -6.3 296.1 -4.0Q293.2 -1.6 290.1 -0.2Q287.1 1.2 284.0 1.2Q282.1 1.2 280.6 0.5Q279.1 -0.3 278.1 -1.6Q277.1 -2.8 276.6 -4.5Q276.1 -6.1 276.1 -7.8Q276.1 -11.6 278.0 -14.9Q279.9 -18.2 282.1 -21.2Q284.4 -24.1 286.2 -26.7Q288.1 -29.2 288.1 -31.3Q288.1 -33.8 285.8 -33.8Q284.0 -33.8 281.4 -32.1Q278.9 -30.5 276.1 -27.8Q273.2 -25.0 270.2 -21.5Q267.3 -18.0 264.6 -14.3Q261.9 -10.6 259.6 -7.1Q257.4 -3.5 256.0 -0.6Z", "M331.2 -36.0Q328.0 -30.9 324.9 -26.1Q321.8 -21.3 319.4 -17.2Q317.0 -13.0 315.6 -9.8Q314.1 -6.6 314.1 -4.7Q314.1 -3.3 314.6 -2.4Q315.1 -1.4 316.4 -1.4Q318.4 -1.4 320.8 -2.9Q323.1 -4.3 325.6 -6.6Q328.1 -8.8 330.6 -11.7Q333.1 -14.5 335.3 -17.2Q337.5 -20.0 339.2 -22.5Q341.0 -24.9 342.1 -26.4L342.9 -26.1Q340.5 -22.7 336.9 -17.9Q333.3 -13.0 328.8 -8.4Q324.2 -3.7 320.3 -1.2Q316.4 1.2 311.6 1.2Q307.5 1.2 305.4 -1.2Q303.3 -3.5 303.3 -7.7Q303.3 -12.2 307.1 -18.9Q311.0 -25.7 316.9 -35.6ZM326.1 -51.6Q326.1 -54.5 328.1 -56.6Q330.2 -58.6 333.1 -58.6Q336.0 -58.6 338.1 -56.6Q340.1 -54.5 340.1 -51.6Q340.1 -48.7 338.1 -46.7Q336.0 -44.6 333.1 -44.6Q330.2 -44.6 328.1 -46.7Q326.1 -48.7 326.1 -51.6Z", "M323.8 -0.0L344.5 -35.4L358.7 -36.0Q351.5 -26.0 344.9 -15.6L345.1 -15.4Q347.7 -18.7 350.9 -22.5Q354.1 -26.3 357.6 -29.6Q361.2 -32.8 364.9 -35.0Q368.7 -37.2 372.4 -37.2Q376.2 -37.2 378.8 -35.2Q381.3 -33.3 381.3 -29.3Q381.3 -26.0 379.2 -22.5Q377.2 -19.0 374.7 -15.7Q372.2 -12.3 370.1 -9.2Q368.1 -6.2 368.1 -3.9Q368.1 -2.9 368.6 -2.1Q369.2 -1.4 370.4 -1.4Q372.6 -1.4 375.4 -3.5Q378.2 -5.5 381.2 -8.5Q383.5 -10.8 385.8 -13.5Q388.1 -16.1 390.1 -18.6Q392.1 -21.0 393.7 -23.1Q395.3 -25.1 396.2 -26.3L397.1 -25.8Q393.7 -21.3 389.9 -16.5Q386.0 -11.7 382.1 -7.7Q378.0 -3.5 374.1 -1.2Q370.3 1.2 366.3 1.2Q361.8 1.2 359.6 -1.5Q357.3 -4.1 357.3 -8.3Q357.3 -11.9 359.2 -15.2Q361.2 -18.4 363.6 -21.2Q366.0 -24.1 367.9 -26.5Q369.9 -28.9 369.9 -31.0Q369.9 -33.8 367.2 -33.8Q365.4 -33.8 362.8 -32.0Q360.2 -30.1 357.2 -27.1Q354.2 -24.1 351.1 -20.4Q348.0 -16.7 345.2 -13.0Q342.5 -9.3 340.4 -6.0Q338.4 -2.7 337.4 -0.6Z", "M383.8 -9.3Q383.8 -14.5 386.4 -19.5Q389.1 -24.5 393.3 -28.5Q397.6 -32.4 402.9 -34.8Q408.2 -37.2 413.6 -37.2Q416.8 -37.2 419.2 -36.1Q421.7 -34.9 423.4 -31.3L425.8 -36.0L439.7 -36.6Q434.5 -27.7 429.4 -19.2Q424.2 -10.6 419.1 -1.9Q423.7 -3.5 427.9 -6.2Q432.2 -8.8 436.0 -12.1Q439.8 -15.3 443.2 -19.0Q446.7 -22.7 449.7 -26.4L450.4 -25.7Q447.4 -21.9 443.7 -18.0Q440.0 -14.1 435.9 -10.7Q431.8 -7.3 427.4 -4.6Q422.9 -1.9 418.2 -0.5Q414.4 7.2 409.2 13.3Q404.0 19.4 397.9 23.7Q391.9 27.9 385.3 30.2Q378.7 32.4 372.0 32.4Q367.9 32.4 363.9 31.6Q359.9 30.8 356.8 29.1Q353.6 27.3 351.6 24.6Q349.7 21.8 349.7 17.8Q349.7 15.2 350.8 13.0Q351.8 10.7 354.0 9.0Q356.2 7.3 359.7 6.4Q363.2 5.4 368.1 5.4L374.5 5.4L374.5 6.6L372.3 6.6Q367.5 6.6 364.6 9.4Q361.7 12.2 361.7 18.1Q361.7 20.8 362.5 23.2Q363.3 25.6 364.8 27.4Q366.4 29.1 368.6 30.2Q370.7 31.2 373.4 31.2Q379.5 31.2 385.1 26.7Q390.6 22.2 395.5 15.0L410.8 -7.3L410.6 -7.5Q407.1 -3.4 402.6 -1.1Q398.0 1.2 393.2 1.2Q388.7 1.2 386.2 -1.8Q383.8 -4.7 383.8 -9.3ZM396.8 -7.8Q396.8 -5.9 397.4 -4.4Q398.1 -2.8 400.4 -2.8Q402.5 -2.8 404.8 -4.2Q407.1 -5.7 409.3 -8.1Q411.5 -10.4 413.5 -13.4Q415.5 -16.4 416.9 -19.6Q418.4 -22.7 419.3 -25.7Q420.2 -28.6 420.2 -30.9Q420.2 -33.3 418.9 -34.6Q417.7 -36.0 415.7 -36.0Q413.6 -36.0 411.4 -34.6Q409.2 -33.2 407.1 -31.0Q405.0 -28.7 403.1 -25.8Q401.2 -22.8 399.8 -19.7Q398.4 -16.5 397.6 -13.5Q396.8 -10.4 396.8 -7.8Z"], Ink: ["M48.7 -50.3Q49.8 -48.7 50.5 -46.9Q51.2 -45.0 51.2 -42.9Q51.2 -39.0 49.2 -36.0Q47.1 -32.9 44.0 -30.9Q40.9 -28.8 37.2 -27.7Q33.6 -26.6 30.4 -26.6Q27.4 -26.6 24.9 -27.7Q22.4 -28.7 20.6 -30.5Q18.7 -32.3 17.7 -34.8Q16.6 -37.3 16.6 -40.3Q16.6 -47.5 21.1 -52.5Q25.5 -57.5 32.5 -60.8Q39.4 -64.0 47.8 -65.8Q56.1 -67.6 64.0 -68.5Q71.8 -69.3 78.1 -69.5Q84.3 -69.6 87.0 -69.6Q91.9 -69.6 95.2 -70.0Q98.6 -70.4 101.1 -70.9Q103.5 -71.4 105.3 -71.8Q107.1 -72.2 108.8 -72.2Q110.6 -72.2 111.9 -71.7Q113.1 -71.1 113.1 -69.7Q113.1 -68.6 111.8 -68.1Q110.4 -67.6 108.5 -67.6Q105.5 -67.6 103.6 -67.9Q101.6 -68.2 100.4 -68.2Q96.4 -68.2 92.3 -65.8Q88.2 -63.4 84.1 -58.9Q79.9 -54.4 75.7 -48.0Q71.5 -41.5 67.4 -33.3Q62.6 -23.8 57.0 -17.2Q51.3 -10.5 45.0 -6.4Q38.7 -2.2 31.8 -0.3Q24.9 1.6 17.6 1.6Q13.1 1.6 9.2 0.6Q5.2 -0.5 2.3 -2.4Q-0.6 -4.3 -2.3 -7.0Q-4.0 -9.6 -4.0 -12.8Q-4.0 -16.3 -1.8 -18.4Q0.4 -20.6 3.8 -20.6Q6.7 -20.6 8.1 -18.6Q9.4 -16.6 9.4 -14.1Q9.4 -12.2 8.3 -10.9Q7.2 -9.5 5.6 -9.0Q6.1 -4.3 9.3 -2.0Q12.5 0.4 17.6 0.4Q24.7 0.4 30.3 -3.2Q35.9 -6.8 40.3 -12.1Q44.7 -17.3 48.0 -23.3Q51.3 -29.3 53.9 -34.1Q57.9 -41.5 62.0 -46.9Q66.0 -52.2 71.0 -56.2Q75.9 -60.2 82.0 -63.1Q88.1 -65.9 96.2 -68.2L96.1 -68.4Q89.1 -68.4 81.2 -67.9Q73.4 -67.4 65.8 -66.2Q58.1 -65.0 51.2 -63.0Q44.2 -61.0 39.0 -57.9Q33.7 -54.7 30.6 -50.4Q27.4 -46.0 27.4 -40.2Q27.4 -36.0 30.0 -33.1Q32.5 -30.2 36.7 -30.2Q39.3 -30.2 41.7 -31.4Q44.0 -32.5 45.9 -34.3Q47.8 -36.1 48.9 -38.4Q50.0 -40.6 50.0 -42.7Q50.0 -46.7 47.8 -49.8Z", "M64.5 -0.0L85.2 -35.4L99.4 -36.0Q92.2 -26.0 85.6 -15.6L85.8 -15.4Q88.4 -18.7 91.6 -22.5Q94.8 -26.3 98.4 -29.6Q101.9 -32.8 105.7 -35.0Q109.4 -37.2 113.1 -37.2Q116.9 -37.2 119.5 -35.2Q122.0 -33.3 122.0 -29.3Q122.0 -26.0 120.0 -22.5Q117.9 -19.0 115.4 -15.7Q112.9 -12.3 110.9 -9.2Q108.8 -6.2 108.8 -3.9Q108.8 -2.9 109.3 -2.1Q109.9 -1.4 111.1 -1.4Q113.3 -1.4 116.1 -3.5Q118.9 -5.5 121.9 -8.5Q124.2 -10.8 126.5 -13.5Q128.8 -16.1 130.8 -18.6Q132.8 -21.0 134.4 -23.1Q136.0 -25.1 136.9 -26.3L137.8 -25.8Q134.4 -21.3 130.6 -16.5Q126.7 -11.7 122.8 -7.7Q118.7 -3.5 114.9 -1.2Q111.0 1.2 107.0 1.2Q102.5 1.2 100.2 -1.5Q98.0 -4.1 98.0 -8.3Q98.0 -11.9 100.0 -15.2Q101.9 -18.4 104.3 -21.2Q106.7 -24.1 108.7 -26.5Q110.6 -28.9 110.6 -31.0Q110.6 -33.8 107.9 -33.8Q106.1 -33.8 103.5 -32.0Q100.9 -30.1 97.9 -27.1Q94.9 -24.1 91.8 -20.4Q88.7 -16.7 86.0 -13.0Q83.2 -9.3 81.2 -6.0Q79.1 -2.7 78.1 -0.6Z", "M117.8 -0.0Q128.1 -17.4 138.2 -34.7Q148.4 -52.0 158.7 -69.6L173.1 -70.6Q164.7 -56.5 156.4 -42.7Q148.0 -28.9 139.4 -15.6L139.6 -15.4Q142.3 -18.7 145.5 -22.6Q148.6 -26.4 152.1 -29.7Q155.6 -32.9 159.5 -35.1Q163.4 -37.2 167.7 -37.2Q169.4 -37.2 171.0 -36.9Q172.6 -36.5 173.8 -35.6Q175.0 -34.8 175.8 -33.5Q176.5 -32.2 176.5 -30.3Q176.5 -27.0 174.1 -25.0Q171.7 -22.9 168.5 -21.8Q165.2 -20.6 161.8 -20.1Q158.4 -19.6 156.4 -19.4L156.4 -19.2Q157.9 -18.6 159.4 -18.0Q160.9 -17.4 162.1 -16.6Q163.3 -15.7 164.1 -14.5Q164.9 -13.2 164.9 -11.4Q164.9 -10.4 164.6 -9.3Q164.2 -8.2 163.8 -7.2Q163.3 -6.1 163.0 -5.1Q162.6 -4.1 162.6 -3.3Q162.6 -1.4 164.3 -1.4Q166.0 -1.4 168.2 -2.8Q170.4 -4.1 172.9 -6.2Q175.4 -8.4 178.0 -11.1Q180.5 -13.8 182.8 -16.6Q185.1 -19.4 187.0 -22.0Q188.9 -24.5 190.1 -26.3L191.0 -25.9Q188.6 -22.4 185.0 -17.8Q181.4 -13.1 177.0 -8.7Q174.0 -5.7 171.6 -3.8Q169.2 -1.9 167.0 -0.8Q164.8 0.3 162.8 0.8Q160.7 1.2 158.5 1.2Q154.3 1.2 151.7 -0.6Q149.0 -2.4 149.0 -6.1Q149.0 -8.2 149.8 -9.8Q150.5 -11.3 151.4 -12.7Q152.3 -14.1 153.1 -15.6Q153.8 -17.0 153.8 -18.8Q152.5 -18.3 151.1 -17.9Q149.7 -17.5 148.3 -17.5Q147.6 -17.5 147.1 -17.8Q146.6 -18.1 146.6 -18.9Q146.6 -20.5 149.0 -20.5Q150.6 -20.5 151.8 -20.2Q153.0 -20.0 153.9 -20.0Q155.4 -20.0 157.0 -21.0Q158.5 -21.9 159.9 -23.4Q161.2 -24.8 162.1 -26.6Q162.9 -28.4 162.9 -30.1Q162.9 -31.3 162.2 -32.1Q161.5 -33.0 160.2 -33.0Q158.4 -33.0 155.9 -31.2Q153.3 -29.4 150.5 -26.5Q147.6 -23.6 144.7 -20.0Q141.8 -16.4 139.2 -12.8Q136.7 -9.2 134.7 -6.0Q132.7 -2.7 131.6 -0.6Z"] };
// Title as painted on the shop sign, 620 x 210
export function titleSign(o = {}) {
  const g = nid('s'); return art(620, 210, { ...o, title: 'Vanishing Ink' }, h('defs', null, lin(g, [[0, PALETTE.ink], [0.72, PALETTE.ink], [1, '#9C8258']], 0, 0, 1, 0)), paperAt(620, 210, 77, { rough: 6 }), at(72, 100, 1.04, TITLE.Vanishing.map((d, i) => P(d, INK, { stroke: INK, 'stroke-width': 1.4, opacity: [1, 1, 1, 1, 1, 0.94, 0.8, 0.55, 0.3][i] }))), at(196, 190, 1.16, TITLE.Ink.map((d) => P(d, INK, { stroke: INK, 'stroke-width': 1.4 }))), [...Array(26)].map((_, i) => { const r = rng(i + 2); return C(f1(500 + r() * 90), f1(20 + r() * 70), f1(1 + r() * 2.4), '#6E5426', { opacity: f1(0.3 + r() * 0.6) }); }), sealAt(520, 156, 36, 'ship'));
}

// ---------- phone ----------
// Walnut desk behind everything on the phone, 390 x 800 (slice)
export function phoneDesk(o = {}) {
  const g = nid('g'), v = nid('v'), el = art(390, 800, { ...o, class: 'vi-phonedesk ' + (o.class || '') }, h('defs', null, rad(g, [[0, '#F0A552', 0.34], [1, '#E8964A', 0]], 0.3, 0.12, 0.75), lin(v, [[0, '#0B0402', 0], [1, '#0B0402', 0.6]])), R(-300, -100, 990, 1100, 0, '#3B2417'), [0, 1, 2, 3, 4].map((i) => G({ transform: `translate(${i * 88 - 20} 0) rotate(90)` }, R(-100, -88, 1100, 88, 0, ['#41281A', '#3A2316', '#442B1B', '#3C2417', '#40281A'][i]), grain(-100, -88, 1100, 88, i + 31, '#1F1009', '#8A5C38'), L('M-100 0H1000', '#160A05', 3))), R(-300, -100, 990, 1100, 0, u(g)), R(-300, -100, 990, 1100, 0, u(v)));
  el.setAttribute('preserveAspectRatio', 'xMidYMid slice'); return el;
}
// Something pleasant to look at while waiting, 320 x 240. kind: 'watch' (eyes on the table) | 'tea' (paused) | 'ledger' (sums) | 'trust' (own signatures only)
export function waitScene(kind = 'watch', o = {}) {
  const top = [R(6, 196, 310, 34, 9, '#0B0402', { opacity: 0.45 }), R(2, 188, 316, 36, 8, '#6A4328', O(2)), L('M10 192.5H310', '#C28A55', 2.4), L('M12 204q80-5 150 0t146-1M12 214q90 4 170 0t126 1', '#3A2114', 1.7, { opacity: 0.7 })];
  const peep = (x, hat, skin, brow, lk) => G({ transform: `translate(${x} 188)` }, P('M-34 4C-36-40-22-56 0-56S36-40 34 4Z', skin, O(2)), P('M14-54C32-44 36-24 34 4H20C24-20 22-42 14-54Z', '#7C3A2A', { opacity: 0.35 }), hat, [-13, 13].map((q) => G(null, E(q, -24, 9.5, 10, '#fff', O(1.8)), G({ class: 'vi-look' }, C(q + lk, -21, 4.6, INK), C(q + lk - 1.5, -23, 1.5, '#fff')))), L(brow, INK, 3.6), P('M-26 2C-26-6-14-8-12 2ZM12 2C14-8 26-6 26 2Z', skin, O(1.8)));
  const S = {
    watch: () => [glow(160, 96, 135, 0.42), candleAt(160, 186, 13, 56, true), P('M134 180H186L178 194H142Z', PALETTE.brass, O(2)), peep(64, P('M-52-44C-30-56 30-56 52-44C46-38 30-40 28-42C26-78-26-78-28-42C-32-40-46-38-52-44Z', GOODS.silk.color, O(2)), '#F0B48F', 'M-22-40q8-6 16-1M6-42q8-4 16 2', 5), peep(256, G(null, P('M-36-34C-40-70 40-70 36-34C20-46-20-46-36-34Z', GOODS.spice.color, O(2)), C(0, -66, 7, PALETTE.brick, O(1.8))), '#A8633A', 'M-22-42q8-3 15 3M7-39q7-6 15-3', -5), ...top],
    tea: () => [glow(160, 110, 135, 0.42), ...top, E(160, 190, 84, 13, '#0B0402', { opacity: 0.4 }), E(156, 184, 82, 13, '#F6EBCB', O(2)), E(156, 182, 58, 8, '#D9C08C', O(1.4)), P('M106 112H206C206 156 190 180 156 180S106 156 106 112Z', '#FBF1D8', O(2.4)), P('M184 112H206C206 156 190 180 160 180C184 168 188 140 184 112Z', '#C9AC74', { opacity: 0.6 }), L('M206 122C236 116 236 158 194 158', INK, 11), L('M206 122C236 116 236 158 194 158', '#FBF1D8', 6), E(156, 112, 50, 9, '#7B3F1A', O(2.2)), P('M118 134q9-10 18 0t18 0t18 0t18 0', 'none', { stroke: GOODS.silk.color, 'stroke-width': 4 }), L('M134 92c-10-14 10-20 0-36M158 88c-10-14 10-22 0-40M182 92c-10-14 10-20 0-36', '#F1E2BF', 4, { opacity: 0.55, class: 'vi-steam' }), G({ transform: 'translate(62 172)' }, E(0, 8, 28, 7, '#D9A860', O(2)), L('M-18 5h.5M-8 8h.5M4 5h.5M14 8h.5', INK, 3))],
    ledger: () => [glow(160, 90, 135, 0.42), propAt('scales', 62, 8, 0.82, { tilt: 0.3 }), ...top, pileAt(50, 192, 12, 1.2), pileAt(276, 196, 17, 1.2)],
    trust: () => [glow(160, 100, 135, 0.42), ...top, at(94, 60, 1.3, h('g', null, sealAt(50, 49, 45, 'owl', PALETTE.brick)))],
  };
  return art(320, 240, { ...o, class: 'vi-wait ' + (o.class || '') }, S[kind]());
}
// Small picture for a "Deal with ..." tile, 96 x 84. status = deals[].tile: write | answer | waiting | look | signed | closed
export function dealPicture(status, o = {}) {
  const pg = (x, y, a, tone = PALETTE.parchment) => G({ transform: `translate(${x} ${y}) rotate(${a})` }, P('M0 0H50V62H0Z', '#000', { opacity: 0.3, transform: 'translate(3 4)' }), P('M0 0H50V62H0Z', tone, O(2)), P('M50 0H40L50 10Z', '#B99A62', O(1.4))), rows = L('M14 20H44M14 29H48M14 38H40', INK, 2.4, { opacity: 0.6 });
  const S = { write: () => [pg(14, 12, -5), at(28, -6, 0.62, ...[...quill().childNodes])], answer: () => [pg(12, 10, -5, PALETTE.parchmentLit), G({ transform: 'rotate(-5 14 10)' }, rows), C(66, 50, 21, PALETTE.brick, O(2.2)), L('M51 41C54 35 60 32 66 32', '#F0B7A6', 3), T(66, 61, '?', { size: 32, fill: '#FFF6DC' })], waiting: () => [pg(10, 12, -5, '#DED3BC'), G({ transform: 'rotate(-5 10 12)', opacity: 0.6 }, rows), P('M52 26H86V32H52ZM52 72H86V78H52Z', PALETTE.brass, O(2)), P('M56 32H82C82 46 73 48 72 52C73 56 82 58 82 72H56C56 58 65 56 66 52C65 48 56 46 56 32Z', '#E6F1EE', O(2)), P('M60 39H78C76 45 72 47 69 50C66 47 62 45 60 39ZM58 70C60 63 66 62 69 60C72 62 78 63 80 70Z', PALETTE.gold)],
    signed: () => [pg(20, 9, 3, PALETTE.parchmentLit), G({ transform: 'translate(8 2) rotate(3)' }, rows, L('M14 52c6-9 9 6 14-2s8 4 14-3', INK, 2.6)), sealAt(68, 60, 18, 'key', PALETTE.brick)], closed: () => [pg(22, 10, 0, '#A8926A'), L('M22 42H72M47 10V72', '#5E2418', 5), P('M47 42C36 30 30 40 47 42C64 40 58 30 47 42Z', '#8E3A28', O(2))], look: () => [pg(18, 10, -4), G({ transform: 'rotate(-4 18 10)' }, L('M24 22H50M24 31H56', INK, 2.4, { opacity: 0.6 })), L('M8 58C30 40 38 72 50 56S34 38 40 54S66 70 90 48', INK, 9), L('M8 58C30 40 38 72 50 56S34 38 40 54S66 70 90 48', PALETTE.gold, 5)] };
  return art(96, 84, o, S[status]());
}
// Icons, 48 x 48, drawn like stamps: fill color, detail color2
const ICON = {
  agree: (c, d) => [P('M4 18L16 12L26 17L34 13L45 19L38 34L33 32C32 38 27 41 23 39C18 41 12 36 10 31L5 32Z', c, O(2)), L('M26 17L19 24C22 27 26 25 28 23L38 32M23 39L18 34M29 37L23 31', d, 2.4)],
  refuse: (c, d) => [P('M10 14L18 6L27 9L38 7L42 18L39 28L42 38L31 42L21 39L9 41L6 30L11 23Z', c, O(2)), L('M18 6L22 18L11 23M27 9L22 18L31 24L42 18M31 24L39 28M31 24L24 32L11 30M24 32L21 39M24 32L31 42', d, 2)],
  change: (c, d) => [P('M8 40L11 29L33 7L41 15L19 37Z', c, O(2.2)), L('M28 12L36 20M11 29L19 37', d, 2.4), P('M8 40L9.5 35L13 38.5Z', d)],
  back: (c, d) => [P('M20 8L5 21L20 34V26C32 25 37 30 38 41C47 25 38 15 20 16Z', c, O(2.2)), L('M10 21L17 15', d, 2.4)],
  ink: (c, d) => [P('M24 4C34 18 39 24 39 31A15 14 0 0 1 9 31C9 24 14 18 24 4Z', c, O(2.2)), L('M16 31C16 36 19 39 23 40', d, 3)],
  secrets: (c, d) => [P('M3 25C12 10 36 10 45 25C36 40 12 40 3 25Z', c, O(2.2)), C(24, 25, 8, d, O(1.8)), C(24, 25, 3.5, INK)],
  hidden: (c, d) => [P('M3 20C12 34 36 34 45 20C38 40 10 40 3 20Z', c, O(2.2)), L('M8 30L4 35M17 36L15 42M31 36L33 42M40 30L44 35', INK, 3), L('M10 27C18 33 30 33 38 27', d, 1.8)],
  done: (c, d) => [P('M24 5C34 5 38 14 38 24L43 34H5L10 24C10 14 14 5 24 5Z', c, O(2.2)), P('M18 36H30C30 44 18 44 18 36Z', c, O(2)), L('M16 22C16 15 19 11 23 10', d, 3)],
  candle: () => [at(6, 4, 1, candleAt(18, 38, 8, 18, true))],
  trust: (c, d) => [P('M24 42C6 28 3 20 6 13C10 5 20 6 24 14C28 6 38 5 42 13C45 20 42 28 24 42Z', c, O(2.2)), L('M11 19C11 14 14 12 17 12', d, 3)],
  lock: (c, d) => [L('M15 22V15C15 4 33 4 33 15V22', INK, 8), L('M15 22V15C15 4 33 4 33 15V22', d, 4), P('M9 21H39V43H9Z', c, O(2.2)), C(24, 30, 3.5, INK), L('M24 31V37', INK, 3)],
  next: (c, d) => [P('M8 17H26V7L43 24L26 41V31H8Z', c, O(2.2)), L('M12 21H28', d, 2.4)],
  minus: (c) => [L('M10 24H38', c, 6)], plus: (c) => [L('M10 24H38M24 10V38', c, 6)], tick: (c) => [L('M8 26L19 37L41 12', c, 6.5)], cross: (c) => [L('M11 11L37 37M37 11L11 37', c, 6.5)],
};
export const ICONS = Object.keys(ICON);
export function icon(name, o = {}) { return art(48, 48, o, ICON[name](o.color || PALETTE.brass, o.color2 || '#FFF3C8')); }

// ---------- motion ----------
// Call once per screen: installMotion(root). Everything is scoped to the game and honours reduced motion.
export const motionCSS = `
.game-vanishing-ink .vi-sig{color:${INK};fill:currentColor}.game-vanishing-ink .vi-flourish{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:0}
.game-vanishing-ink .vi-l{transform-box:fill-box;transform-origin:50% 80%}.game-vanishing-ink .vi-speck{opacity:0}
.game-vanishing-ink .vi-sig--pencil{color:${PALETTE.pencil}}
.game-vanishing-ink .vi-sig--write .vi-l{animation:vi-write .22s calc(var(--i)*.09s) both ease-out}.game-vanishing-ink .vi-sig--write .vi-flourish{animation:vi-draw .45s calc(.75s) both ease-in-out}
.game-vanishing-ink .vi-sig--glow{color:#8A4B12}
.game-vanishing-ink .vi-sig--gold{color:#C07E0C;animation:vi-gild 1.1s both ease-out}.game-vanishing-ink .vi-sig--gold .vi-word{animation:vi-shine 1.1s .1s both}.game-vanishing-ink .vi-sig--gold .vi-l{animation:vi-hop .5s calc(var(--i)*.07s) both}
.game-vanishing-ink .vi-sig--fade .vi-l{animation:vi-lift .75s calc(var(--i)*.11s) both ease-in}.game-vanishing-ink .vi-sig--fade .vi-speck{animation:vi-speck 1s calc(var(--i)*.11s + .18s) both ease-out}.game-vanishing-ink .vi-sig--fade .vi-flourish{animation:vi-undraw .7s .5s both ease-in}
.game-vanishing-ink .vi-sig--burn{animation:vi-brown 1.5s both}.game-vanishing-ink .vi-sig--burn .vi-l{animation:vi-curl 1s calc(.55s + var(--i)*.07s) both ease-in}.game-vanishing-ink .vi-sig--burn .vi-speck{animation:vi-speck 1s calc(var(--i)*.07s + .8s) both}.game-vanishing-ink .vi-sig--burn .vi-flourish{animation:vi-undraw .6s 1s both}
.game-vanishing-ink .vi-sig--gone{opacity:.1}
.game-vanishing-ink .vi-half-l,.game-vanishing-ink .vi-half-r{transform-box:view-box;transform-origin:50% 100%}
.game-vanishing-ink .vi-half-l{transform:translate(-15px,5px) rotate(-7deg);animation:vi-ripl .7s cubic-bezier(.2,.9,.3,1) both}.game-vanishing-ink .vi-half-r{transform:translate(15px,9px) rotate(8deg);animation:vi-ripr .7s cubic-bezier(.2,.9,.3,1) both}
.game-vanishing-ink .vi-still .vi-half-l,.game-vanishing-ink .vi-still .vi-half-r{animation:none}
.game-vanishing-ink .vi-flame{transform-box:fill-box;transform-origin:50% 90%;animation:vi-flicker 1.7s infinite ease-in-out}
.game-vanishing-ink .vi-steam{animation:vi-steam 3.6s infinite ease-in-out}.game-vanishing-ink .vi-look{animation:vi-look 5s infinite}
.game-vanishing-ink .vi-ribbon--twice .vi-ribbon-body{animation:vi-pulse 1.6s infinite ease-in-out}.game-vanishing-ink .vi-ribbon--twice .vi-ribbon-dash{animation:vi-march 1.6s infinite linear}.game-vanishing-ink .vi-card-twice .vi-rim{animation:vi-pulse 1.6s infinite ease-in-out}
.game-vanishing-ink .vi-halo{animation:vi-halo 2.6s infinite ease-in-out}
.game-vanishing-ink .vi-stampin{transform-box:fill-box;transform-origin:50% 50%;animation:vi-stamp .34s both cubic-bezier(.3,1.5,.5,1)}
.game-vanishing-ink .vi-envelope-card{animation:vi-rise .8s both cubic-bezier(.2,.8,.3,1)}
.game-vanishing-ink .vi-puff{transform-origin:50% 60%;animation:vi-puff .9s both ease-out}
@keyframes vi-write{from{opacity:0;transform:translate(-3px,3px)}}@keyframes vi-draw{from{stroke-dashoffset:100}}@keyframes vi-undraw{to{stroke-dashoffset:-100;opacity:0}}
@keyframes vi-gild{0%{color:${INK}}45%{color:#FFC93C}100%{color:#C07E0C}}@keyframes vi-shine{50%{opacity:.75}}@keyframes vi-hop{40%{transform:translateY(-4px)}}
@keyframes vi-lift{35%{opacity:.45;transform:translateY(-2px)}to{opacity:0;transform:translate(3px,-12px) rotate(6deg)}}@keyframes vi-speck{0%{opacity:0;transform:none}25%{opacity:.9}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
@keyframes vi-brown{0%{color:${INK}}40%{color:#8A4B12}100%{color:#5E2A08}}@keyframes vi-curl{to{opacity:0;transform:rotate(-24deg) scale(.4) translateY(-8px)}}
@keyframes vi-ripl{from{transform:none}}@keyframes vi-ripr{from{transform:none}}
@keyframes vi-flicker{0%,100%{transform:none}22%{transform:scale(.94,1.06) rotate(-1.5deg)}48%{transform:scale(1.05,.95) rotate(1.5deg)}74%{transform:scale(.97,1.04)}}
@keyframes vi-steam{0%,100%{transform:none;opacity:.3}50%{transform:translateY(-4px);opacity:.75}}@keyframes vi-look{0%,42%,100%{transform:none}48%,90%{transform:translateX(-4px)}}
@keyframes vi-pulse{50%{opacity:.62}}@keyframes vi-march{to{stroke-dashoffset:-46}}@keyframes vi-halo{50%{opacity:.6}}
@keyframes vi-stamp{0%{transform:scale(1.9);opacity:0}60%{transform:scale(.94);opacity:1}}@keyframes vi-rise{from{transform:translateY(130px)}}@keyframes vi-puff{0%{transform:scale(.3);opacity:0}30%{opacity:1}100%{transform:scale(1.35) translateY(-14px);opacity:0}}
@media(prefers-reduced-motion:reduce){.game-vanishing-ink [class*=vi-]{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important}}
`;
export function installMotion(root) { root.append(h('style', null, motionCSS)); }
