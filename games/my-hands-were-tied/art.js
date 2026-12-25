// My Hands Were Tied: every picture in the game, drawn as a 1950s small-town election print.
// Each export returns an <svg> with its own viewBox. Common options: width, height, x, y (for nesting), class, style, title.
// The full list, with options, is in ART.md.
import { h } from '/public/client.js';

// ------------------------------------------------------------------ inks
export const C = {
  ink: '#22294A', red: '#D9382C', yellow: '#F2B632', teal: '#57B5AE', sky: '#C2E2D5', cream: '#F8EBCD', white: '#FFF9EA',
  kraft: '#C8965A', pink: '#F2A48C', grass: '#93AE55', brown: '#7B4A2D', stone: '#DACDB0', blue: '#2F6FA6', grey: '#A3ABA2', gold: '#E3A72B', orange: '#E9813A', plum: '#8C3A4F',
};
export const F = {
  slab: "Rockwell, 'Rockwell Nova', 'Roboto Slab', 'American Typewriter', Georgia, serif",
  type: "'American Typewriter', 'Courier New', Courier, monospace",
  script: "SignPainter, 'SignPainter-HouseScript', 'Brush Script MT', 'Snell Roundhand', 'Dancing Script', cursive",
  gothic: "Impact, 'Futura-CondensedExtraBold', Haettenschweiler, 'Arial Narrow Bold', 'Roboto Condensed', sans-serif",
};
export const SEATS = [
  { seat: 0, name: 'Ana', color: '#ff5a4f', shape: 'circle' }, { seat: 1, name: 'Ben', color: '#3fa9ff', shape: 'square' },
  { seat: 2, name: 'Cal', color: '#ffc928', shape: 'triangle' }, { seat: 3, name: 'Dee', color: '#46c96b', shape: 'diamond' },
];
const SHAPE = { circle: 'M12 2a10 10 0 1 0 .01 0z', square: 'M3 3h18v18H3z', triangle: 'M12 2 23 21H1z', diamond: 'M12 1 23 12 12 23 1 12z' };

// Where things stand on the 1440x848 stage: centre x, base y, width, height
export const SLOTS = {
  S1: { x: 392, y: 186, w: 230, h: 150 }, S2: { x: 1064, y: 186, w: 230, h: 150 },
  S3: { x: 452, y: 352, w: 240, h: 160 }, S4: { x: 988, y: 352, w: 240, h: 160 },
  S5: { x: 720, y: 214, w: 190, h: 130 }, S6: { x: 720, y: 468, w: 150, h: 140 },
  S7: { x: 165, y: 456, w: 270, h: 240 }, S8: { x: 1275, y: 456, w: 270, h: 240 },
  S9: { x: 205, y: 584, w: 240, h: 130 }, S10: { x: 468, y: 580, w: 230, h: 170 },
  S11: { x: 962, y: 580, w: 160, h: 200 }, S12: { x: 1212, y: 584, w: 240, h: 130 },
};
export const ISSUE_SLOT = [null, 'S12', 'S12', 'S1', 'S1', 'S2', 'S2', 'S3', 'S3', 'S4', 'S4', 'S5', 'S5', 'S6', 'S6', 'S7', 'S7', 'S8', 'S8', 'S9', 'S9', 'S10', 'S10', 'S11', 'S11'];

// ------------------------------------------------------------------ the printing press
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const full = (c) => (/^#[0-9a-f]{3}$/i.test(c) ? '#' + [...c.slice(1)].map((x) => x + x).join('') : c);
const shadeOf = (c) => mix(full(c), C.ink, 0.36), lightOf = (c) => mix(full(c), '#FFF9EA', 0.55);
const R = (n) => Math.round(n * 10) / 10;
const circ = (x, y, rx, ry = rx) => `M${R(x - rx)} ${R(y)}a${R(rx)} ${R(ry)} 0 1 0 ${R(2 * rx)} 0a${R(rx)} ${R(ry)} 0 1 0 ${R(-2 * rx)} 0Z`;
const box = (x, y, w, hh, q = 0) => (q ? `M${x + q} ${y}h${w - 2 * q}a${q} ${q} 0 0 1 ${q} ${q}v${hh - 2 * q}a${q} ${q} 0 0 1 ${-q} ${q}h${-(w - 2 * q)}a${q} ${q} 0 0 1 ${-q} ${-q}v${-(hh - 2 * q)}a${q} ${q} 0 0 1 ${q} ${-q}Z` : `M${x} ${y}h${w}v${hh}h${-w}Z`);
const poly = (...n) => 'M' + n.map((v, i) => (i % 2 ? ' ' + R(v) + (i < n.length - 1 ? 'L' : '') : R(v))).join('') + 'Z';
const star = (x, y, ro, ri, n = 5, rot = -90) => poly(...Array.from({ length: n * 2 }, (_, i) => { const a = (rot + (i * 180) / n) * Math.PI / 180, q = i % 2 ? ri : ro; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }).flat());
// A fixed sequence of "random" numbers, so the same drawing always looks the same
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

let uid = 0, ruler;
function widthOf(text, size, family, weight, spacing = 0) {
  if (ruler === undefined) { try { ruler = document.createElement('canvas').getContext('2d'); } catch { ruler = null; } }
  if (!ruler) return text.length * (size * 0.62 + spacing);
  ruler.font = `${weight} ${size}px ${family}`;
  return ruler.measureText(text).width + spacing * text.length;
}
function pen() {
  const id = 'mh' + (++uid).toString(36) + '_', defs = h('defs'), made = {}; let n = 0;
  const k = {
    defs,
    g: (a, ...kids) => (typeof a === 'string' ? h('g', { transform: a }, ...kids) : a instanceof Node || Array.isArray(a) ? h('g', a, ...kids) : h('g', a, ...kids)),
    // Halftone dots of one ink
    dots(color, step = 6, r = step * 0.29) {
      const key = color + step + '/' + R(r);
      if (!made[key]) {
        const i = made[key] = id + n++;
        defs.append(h('pattern', { id: i, width: step, height: step, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(38)' }, h('circle', { cx: step / 2, cy: step / 2, r: R(r), fill: color })));
      }
      return `url(#${made[key]})`;
    },
    clip(d, rule) { const i = id + n++; defs.append(h('clipPath', { id: i }, h('path', { d, 'clip-rule': rule }))); return `url(#${i})`; },
    // One printed shape: a colour plate slightly out of register, a halftone crescent on the lower right, then the ink line
    p(d, fill, o = {}) {
      const { s = 6, line = 2.6, step = 5, mis = [1.8, 1.4], ink = C.ink, shade, rule } = o, m = `translate(${mis[0]} ${mis[1]})`;
      const kids = [];
      if (fill && fill !== 'none') {
        if (s) {
          kids.push(h('path', { d, fill, transform: m, 'fill-rule': rule }));
          kids.push(h('g', { transform: m }, h('g', { 'clip-path': k.clip(d, rule) },
            h('path', { d, fill: k.dots(shade || shadeOf(fill), step), 'fill-rule': rule }), h('path', { d, fill, transform: `translate(${-s} ${R(-s * 0.7)})`, 'fill-rule': rule }))));
        } else kids.push(h('path', { d, fill, transform: m, 'fill-rule': rule }));
      }
      if (line) kids.push(h('path', { d, fill: 'none', stroke: ink, 'stroke-width': line, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      return h('g', o.at ? { transform: o.at, class: o.class } : { class: o.class }, kids);
    },
    f: (d, fill, a) => h('path', { d, fill, ...a }),
    l: (d, w = 2.6, color = C.ink, a) => h('path', { d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...a }),
    // A limb, rope or ribbon with an ink edge
    tube: (d, w, color, e = 2.6) => [k.l(d, w + e * 2), k.l(d, w, color, { transform: 'translate(1 .8)' })],
    t(text, x, y, size, o = {}) {
      const { font = F.slab, weight = 700, fill = C.ink, anchor = 'middle', max, sp = 0 } = o; text = String(text);
      if (max) { const w = widthOf(text, size, font, weight, sp); if (w > max) size = Math.floor(size * max / w * 10) / 10; }
      return h('text', { x, y, 'font-family': font, 'font-size': size, 'font-weight': weight, fill, 'text-anchor': anchor, 'letter-spacing': sp || null, transform: o.at, class: o.class, 'font-style': o.italic ? 'italic' : null, stroke: o.stroke, 'stroke-width': o.sw, 'paint-order': o.stroke ? 'stroke' : null, 'stroke-linejoin': 'round' }, text);
    },
    // Wrapped text in a box: shrinks until it fits `lines`. valign: y is the middle of the block
    wrap(text, x, y, size, max, o = {}) {
      const { font = F.slab, weight = 700, lines = 2, lh = 1.08, sp = 0 } = o; let rows;
      for (;; size -= 1) {
        rows = []; let row = '';
        for (const w of String(text).split(/\s+/)) { const next = row ? row + ' ' + w : w; if (row && widthOf(next, size, font, weight, sp) > max) { rows.push(row); row = w; } else row = next; }
        rows.push(row);
        if (size <= 9 || (rows.length <= lines && rows.every((q) => widthOf(q, size, font, weight, sp) <= max))) break;
      }
      const top = y - ((rows.length - 1) * size * lh) / 2 + size * 0.35;
      return h('g', { class: o.class }, rows.map((q, i) => k.t(q, x, R(top + i * size * lh), size, o)));
    },
    // Worn ink: little gaps where the paper shows through
    wear(x, y, w, hh, count, color = C.cream, seed = 7, max = 2.4) {
      const r = dice(seed * 971 + 3), by = [[], [], []];
      for (let i = 0; i < count; i++) by[i % 3].push(`M${R(x + r() * w)} ${R(y + r() * hh)}h.01`);
      return by.map((d, i) => k.l(d.join(''), R(max * (i + 1) / 3), color, { opacity: 0.75 }));
    },
    // A field of dots that thins out downwards (dir 1) or upwards (dir -1)
    fade(x, y, w, hh, color, step = 12, big = 0.8, dir = 1) {
      const rows = Math.floor(hh / (step * 0.5)), out = [];
      for (let i = 0; i < rows; i++) { const t = dir > 0 ? 1 - i / rows : (i + 1) / rows, q = step * 0.62 * big * t; if (q > 0.7) out.push(h('line', { x1: x + (i % 2 ? step / 2 : 0), x2: x + w, y1: R(y + step / 4 + i * step * 0.5), y2: R(y + step / 4 + i * step * 0.5), stroke: color, 'stroke-width': R(q), 'stroke-linecap': 'round', 'stroke-dasharray': `0 ${step}` })); }
      return h('g', null, out);
    },
    mask(x, y, w, hh, count, seed = 5, max = 3) { const i = id + n++; defs.append(h('mask', { id: i, maskUnits: 'userSpaceOnUse', x: x - 10, y: y - 10, width: w + 20, height: hh + 20 }, h('rect', { x: x - 10, y: y - 10, width: w + 20, height: hh + 20, fill: '#fff' }), k.wear(x, y, w, hh, count, '#000', seed, max).map((e) => (e.setAttribute('opacity', 1), e)))); return `url(#${i})`; },
  };
  return k;
}
function make(w, hh, o, draw, name = '') {
  const k = pen(), kids = draw(k), vb = (o.viewBox || `0 0 ${w} ${hh}`).split(' ').map(Number), ratio = vb[2] / vb[3];
  // One size given: the other follows. None given: the drawing's own size (CSS can still override it)
  const width = o.width != null ? o.width : o.height != null ? R(o.height * ratio) : vb[2], height = o.height != null ? o.height : R(width / ratio);
  return h('svg', { class: ('mh-art ' + name + ' ' + (o.class || '')).trim(), viewBox: vb.join(' '), width, height, x: o.x, y: o.y, style: { overflow: 'visible', ...(o.style || {}) }, role: o.title ? 'img' : null, 'aria-label': o.title, 'aria-hidden': o.title ? null : 'true' }, k.defs, kids);
}
const put = (el, x, y, w, hh) => { el.setAttribute('x', x); el.setAttribute('y', y); el.setAttribute('width', w); el.setAttribute('height', hh); return el; };

// ------------------------------------------------------------------ hand-cut poster lettering (paths, so it looks the same everywhere)
const GLYPHS = {
  M: [96, 'M0 0L28 0L48 42L67 0L96 1L95 100L69 99L70 50L54 84L41 84L26 50L27 100L1 99Z'], Y: [78, 'M0 0L30 1L40 32L49 0L78 1L54 62L53 100L25 99L25 62Z'],
  H: [74, 'M0 0L28 1L27 38L47 38L46 0L74 1L73 100L46 99L47 62L27 61L28 100L1 99Z'], A: [80, 'M27 0L53 1L80 100L51 99L47 82L32 82L28 100L0 99ZM36 62L44 62L40 38Z'],
  N: [76, 'M0 0L26 1L49 48L48 0L76 1L75 100L51 99L27 53L28 100L1 99Z'], D: [74, 'M0 0L36 0C62 2 74 20 74 50C74 80 62 99 35 100L1 99ZM28 24L28 76C40 77 46 70 46 50C46 30 40 23 28 24Z'],
  S: [64, 'M60 30L35 33C34 25 30 22 26 23C21 24 21 31 27 34C40 40 64 44 64 69C64 90 50 101 31 101C12 101 1 90 0 70L26 66C27 75 30 79 35 78C41 77 41 69 34 65C20 58 0 52 0 28C0 9 13 -1 31 -1C49 -1 59 10 60 30Z'],
  W: [104, 'M0 0L27 1L35 60L43 14L61 14L69 60L77 0L104 1L89 100L61 99L52 55L43 99L15 100Z'], E: [58, 'M0 1L58 0L57 23L28 24L28 39L52 38L51 60L28 60L28 77L59 76L58 100L1 99Z'],
  R: [74, 'M0 0L40 0C60 1 70 12 70 31C70 45 64 54 55 58L74 100L44 99L30 64L28 64L28 100L1 99ZM28 22L28 43C38 44 42 40 42 32C42 24 38 22 28 22Z'],
  T: [72, 'M0 0L72 2L71 25L49 24L50 100L22 99L23 24L1 25Z'], I: [29, 'M0 0L29 1L27 100L1 99Z'],
};
// A word in the cut letters. h: letter height; deep: thickness of the printed shadow
function word(k, text, x, y, size, o = {}) {
  const { fill = C.red, ink = C.ink, deep = 5, gap = 7, wob = 0, dots = true, edge = 0, sx = 1 } = o, q = size / 100, els = []; let cx = 0;
  [...text].forEach((ch, i) => {
    if (ch === ' ') { cx += 32; return; }
    const [w, d] = GLYPHS[ch], rot = wob * ((i * 7) % 5 - 2), up = wob * ((i * 5) % 4 - 1.5);
    const at = `translate(${R(cx)} ${R(up)}) rotate(${R(rot)} ${w / 2} 50)`;
    els.push([at, d]); cx += w + gap;
  });
  const body = (fn) => h('g', null, els.map(([at, d]) => h('g', { transform: at }, fn(d))));
  const w = cx - gap, left = o.anchor === 'middle' ? x - (w * q * sx) / 2 : x, steps = Math.max(2, Math.min(9, Math.round(deep / 1.1)));
  const g = h('g', { transform: `translate(${R(left)} ${R(y)}) scale(${q * sx} ${q})`, class: 'word' },
    edge ? body((d) => k.l(d, edge / q + deep / q, o.edgeColor || C.white, { transform: `translate(${R(deep / q / 2)} ${R(deep / q / 2)})` })) : null,
    Array.from({ length: steps }, (_, i) => h('g', { transform: `translate(${R(deep / q * (steps - i) / steps)} ${R(deep / q * (steps - i) / steps)})` }, body((d) => h('path', { d, fill: ink, stroke: ink, 'stroke-width': R(1.2 / q), 'stroke-linejoin': 'round', 'fill-rule': 'evenodd' })))),
    body((d) => [h('path', { d, fill, 'fill-rule': 'evenodd' }), dots ? h('g', { 'clip-path': k.clip(d, 'evenodd') }, k.fade(-4, 52, 116, 52, shadeOf(fill), 9, 1, -1)) : null]));
  return { g, width: w * q * sx };
}
const span = (text, size, gap = 7) => ([...text].reduce((a, ch) => a + (ch === ' ' ? 32 : GLYPHS[ch][0] + gap), -gap) * size) / 100;

// The game's title as lettering. variant: 'stack' (420x300) or 'line' (900x110)
export function titleArt(o = {}) {
  if (o.variant === 'line') return make(900, 110, o, (k) => word(k, 'MY HANDS WERE TIED', 450, 8, 88, { anchor: 'middle', fill: o.fill || C.red, deep: 6, edge: o.edge ? 7 : 0 }).g, 'title');
  return make(420, 300, o, (k) => titleStack(k, o), 'title');
}
function titleStack(k, o = {}) {
  const edge = o.edge == null ? 6 : o.edge;
  return [word(k, 'MY HANDS', 210, 4, 62, { anchor: 'middle', fill: C.red, deep: 5, edge }).g, word(k, 'WERE', 210, 80, 48, { anchor: 'middle', fill: C.blue, deep: 4, edge }).g, word(k, 'TIED', 210, 142, 145, { anchor: 'middle', fill: C.red, deep: 9, sx: 1.05, edge }).g];
}

// ------------------------------------------------------------------ people
const SKIN = ['#F0B58C', '#F4C6A4', '#C98757', '#8E5B3E'];
// Hands. kind: open, fist, point, palm. Drawn with the wrist at 0,0 and the fingers upwards
function hand(k, x, y, rot, skin, kind = 'open', q = 1) {
  const d = { open: 'M-9 2C-13 -8 -13 -14 -20 -19C-25 -24 -18 -30 -13 -25L-9 -20L-11 -38C-11 -45 -3 -45 -2 -38L-1 -27L2 -41C4 -47 11 -45 10 -39L8 -26L14 -35C18 -40 24 -36 21 -30L13 -12C12 -5 11 -2 10 2Z',
    fist: 'M-10 2C-15 -6 -16 -16 -12 -22C-8 -28 -2 -25 0 -27C4 -29 8 -26 9 -24C14 -25 17 -20 15 -14C14 -6 12 -2 10 2Z',
    point: 'M-10 2C-15 -6 -16 -14 -12 -20L-9 -23L-9 -44C-8 -51 1 -51 1 -44L1 -27C5 -29 9 -26 9 -23C14 -23 16 -18 14 -12C13 -5 12 -2 10 2Z' }[kind];
  const mark = { open: 'M-6 -15C-2 -18 4 -17 8 -13', fist: 'M-6 -24L-5 -13M2 -25L2 -14M9 -22L8 -13', point: 'M1 -26L1 -14M8 -22L7 -12M-9 -12C-4 -9 0 -10 1 -14' }[kind];
  return h('g', { transform: `translate(${x} ${y}) rotate(${rot}) scale(${q})` }, k.p(d, skin, { s: 4, step: 4 }), k.l(mark, 1.8));
}
function rosetteAt(k, x, y, r, color, shape, o = {}) {
  const petals = star(x, y, r, r * 0.8, 12);
  return h('g', { class: 'rosette' },
    k.p(poly(x - r * 0.5, y + r * 0.4, x - r * 0.75, y + r * 2.1, x - r * 0.3, y + r * 1.75, x + r * 0.02, y + r * 2.1, x + r * 0.1, y + r * 0.5), C.white, { s: 2, line: 2 }),
    k.p(poly(x - r * 0.05, y + r * 0.5, x + r * 0.15, y + r * 2.2, x + r * 0.45, y + r * 1.75, x + r * 0.85, y + r * 1.95, x + r * 0.55, y + r * 0.3), color, { s: 2, line: 2 }),
    k.p(petals, color, { s: r * 0.16, step: 4, line: 2.2 }), k.p(circ(x, y, r * 0.62), C.white, { s: 0, line: 2, mis: [0.8, 0.6] }),
    o.text ? k.t(o.text, x, y + r * 0.28, r * 0.8, { font: F.gothic, weight: 400 }) : shape ? h('path', { d: SHAPE[shape] || SHAPE.circle, fill: color, stroke: C.ink, 'stroke-width': 2, transform: `translate(${R(x - r * 0.38)} ${R(y - r * 0.38)}) scale(${R(r * 0.76) / 24})` }) : null);
}
// Hats, drawn over a head whose crown is at 0,0; about 120 wide
const HATS = [
  (k, c) => [k.p('M-39 -8L-44 -86C-20 -95 22 -95 46 -86L40 -8C14 -2 -14 -2 -39 -8Z', c, { s: 11 }), k.p('M-41 -28C-16 -21 18 -21 42 -28L40 -8C14 -2 -14 -2 -39 -8Z', C.ink, { s: 0, line: 0, mis: [0, 0] }), k.p('M-66 -9C-40 -18 -40 -6 0 -5C40 -6 40 -18 68 -9C60 8 30 13 0 13C-30 13 -58 8 -66 -9Z', c, { s: 5 }), k.l('M-34 -78L-31 -38', 4, C.white)],
  (k, c) => [k.p('M-47 -4C-52 -58 -26 -66 0 -66C28 -66 52 -58 47 -4C20 3 -20 3 -47 -4Z', c, { s: 10 }), k.f('M-49 -21C-20 -13 20 -13 49 -21L47 -3C20 4 -20 4 -47 -3Z', C.ink), k.p('M-72 -10C-60 -2 -40 -2 0 0C40 -2 60 -2 72 -10C74 6 40 15 0 15C-40 15 -74 6 -72 -10Z', c, { s: 5 }), k.l('M-35 -44C-31 -52 -25 -56 -18 -57', 4, C.white)],
  (k, c) => [k.p('M26 -24C52 -46 60 -84 92 -98C96 -72 84 -40 40 -14Z', C.white, { s: 6 }), k.l('M34 -20C56 -44 68 -68 88 -92M54 -44L56 -58M62 -54L76 -56M68 -64L70 -76', 2), k.p('M-60 0C-58 -30 -26 -42 4 -40C38 -38 58 -24 62 2C34 -8 -30 -10 -60 0Z', c, { s: 7 }), k.p('M-74 4C-50 -14 46 -16 78 6C50 14 -44 14 -74 4Z', c, { s: 4 }), k.p(circ(36, -16, 9), C.red, { s: 3, line: 2.2 })],
  (k, c) => [k.p('M-54 6C-84 -4 -78 -46 -30 -54C22 -62 74 -40 60 -12C56 0 48 6 40 8C10 0 -24 0 -54 6Z', c, { s: 10 }), k.l('M4 -56C2 -64 6 -70 12 -72', 5), k.p('M-55 4C-24 -4 12 -4 42 6L40 16C10 8 -22 8 -53 15Z', shadeOf(c), { s: 0 }), k.l('M-60 -24C-58 -36 -46 -42 -34 -44', 4, C.white)],
];
export function hat(o = {}) { return make(200, 130, o, (k) => h('g', { transform: 'translate(98 108)' }, HATS[o.seat || 0](k, o.color || SEATS[o.seat || 0].color)), 'hat'); }

const HEADS = [
  { d: 'M-37 -62C-38 -72 38 -72 38 -60L36 10C34 34 20 48 1 48C-20 48 -33 34 -35 10Z', hat: [0, -56], eye: [15, -22], mouth: [1, 27], nose: [2, -14], ear: [38, -10] },
  { d: 'M-46 -34C-40 -66 40 -66 48 -34C64 10 52 46 2 46C-50 46 -62 8 -46 -34Z', hat: [1, -48], eye: [17, -16], mouth: [2, 32], nose: [2, -6], ear: [54, 0] },
  { d: 'M-44 -46C-34 -70 36 -70 45 -46C50 -10 34 28 3 52C-30 28 -50 -8 -44 -46Z', hat: [0, -54], eye: [18, -16], mouth: [3, 27], nose: [3, -4], ear: null },
  { d: 'M-46 -48C-40 -64 40 -64 46 -48L47 14C46 38 26 46 1 46C-24 46 -46 38 -46 14Z', hat: [4, -50], eye: [19, -12], mouth: [1, 24], nose: [2, 0], ear: null },
];
function mouthArt(k, x, y, mood, seat) {
  const lip = seat === 2 ? C.red : null, g = (kids) => h('g', { transform: `translate(${x} ${y})`, class: 'mouth' }, kids);
  switch (mood) {
    case 'talk': return g([k.p('M-13 -5C-6 -9 8 -9 14 -5C13 10 6 15 0 15C-7 15 -12 9 -13 -5Z', '#7A2130', { s: 0 }), k.f('M-7 10C-3 5 5 5 8 9C5 14 -3 15 -7 10Z', C.pink), k.f('M-11 -4C-4 -7 6 -7 12 -4L11 0L-10 0Z', C.white)]);
    case 'grin': case 'proud': return g([k.p('M-20 -6C-8 -1 10 -1 22 -7C20 9 10 13 1 13C-9 13 -18 8 -20 -6Z', C.white, { s: 0 }), k.l('M-17 3C-6 7 9 7 19 2M-7 -2L-7 11M3 -2L3 12M13 -3L12 9', 1.6)]);
    case 'sly': return g([k.l('M-14 4C-4 8 8 5 17 -5M13 -8C16 -8 19 -6 19 -3', lip ? 5 : 3.4, lip || C.ink)]);
    case 'worry': return g([k.l('M-15 5C-11 -2 -7 7 -2 1C2 -4 6 6 10 1C13 -2 15 1 17 4', 3.2, lip || C.ink)]);
    case 'shock': return g([k.p(circ(1, 5, 8, 11), '#7A2130', { s: 0 })]);
    case 'sad': return g([k.l('M-13 9C-6 0 8 0 15 9', lip ? 5 : 3.4, lip || C.ink)]);
    case 'sleep': return g([k.p(circ(2, 3, 5, 5.5), '#7A2130', { s: 0, line: 2 })]);
    default: return g([k.l('M-12 1C-5 6 8 6 14 0', lip ? 5 : 3.4, lip || C.ink)]);
  }
}
function headArt(k, seat, o) {
  const H = HEADS[seat], skin = SKIN[seat], mood = o.mood || 'calm', c = o.color, [ex, ey] = H.eye, grow = o.nose || 0, dark = [C.ink, '#7B4A2D', '#5A2B1E', '#2B2230'][seat], out = [];
  const look = o.look == null ? (mood === 'sly' || mood === 'worry' ? 1 : 0) : o.look;
  if (seat === 2) out.push(k.p('M-52 6C-72 -40 -40 -84 2 -84C46 -84 74 -40 56 8C44 20 40 -20 34 -30L-32 -30C-36 -16 -42 18 -52 6Z', dark, { s: 8 }));
  if (seat === 3) out.push(k.p('M-60 30C-68 -20 -58 -64 2 -64C62 -64 70 -20 62 30C54 36 44 34 40 28L-40 28C-46 34 -54 36 -60 30Z', dark, { s: 8 }));
  if (H.ear) out.push(k.p(circ(-H.ear[0] + 1, H.ear[1], 8, 11), skin, { s: 3 }), k.p(circ(H.ear[0], H.ear[1], 8, 11), skin, { s: 3 }));
  out.push(k.p(H.d, skin, { s: 9, step: 5 }));
  out.push(k.f(circ(-ex - 11, ey + 24, 9, 7), k.dots(C.red, 4.4, 1.2), { opacity: 0.75 }), k.f(circ(ex + 13, ey + 24, 9, 7), k.dots(C.red, 4.4, 1.2), { opacity: 0.75 }));
  if (seat === 0) out.push(k.p('M-37 -52L-35 0L-29 -4L-28 -44Z', dark, { s: 0, line: 0 }), k.p('M37 -52L35 0L30 -4L29 -44Z', dark, { s: 0, line: 0 }));
  if (seat === 3) out.push(k.p('M-48 -30C-46 -52 -20 -58 2 -56C30 -58 48 -50 48 -30C38 -24 30 -32 24 -28C16 -24 10 -32 2 -28C-6 -24 -14 -32 -22 -28C-32 -24 -40 -26 -48 -30Z', dark, { s: 5 }));
  // Eyes
  const wide = mood === 'shock' ? 1.3 : 1;
  [-1, 1].forEach((q) => {
    const x = q * ex + 1;
    if (mood === 'sleep' || mood === 'proud') out.push(k.l(mood === 'proud' ? `M${x - 8} ${ey + 3}C${x - 4} ${ey - 5} ${x + 4} ${ey - 5} ${x + 8} ${ey + 3}` : `M${x - 8} ${ey}C${x - 4} ${ey + 6} ${x + 4} ${ey + 6} ${x + 8} ${ey}`, 3.2));
    else {
      out.push(k.p(circ(x, ey, 8 * wide, 10 * wide), C.white, { s: 0, line: 2.2, mis: [0, 0] }), k.f(circ(x + look * 4, ey + 1, 3.8, 4.8), C.ink), k.f(circ(x + look * 4 - 1.4, ey - 1, 1.3), C.white));
      if (mood === 'sly') out.push(k.p(`M${x - 10} ${ey - 1}L${x + 10} ${ey - 1}L${x + 9} ${ey - 11}L${x - 9} ${ey - 11}Z`, skin, { s: 0, line: 0, mis: [0, 0] }), k.l(`M${x - 9} ${ey - 1}L${x + 9} ${ey - 1}`, 2.6));
    }
    const b = { worry: 6, sad: 6, sly: q > 0 ? 7 : -4, shock: 0, talk: 0, grin: -1 }[o.brow || mood] || 0, up = mood === 'shock' ? 7 : mood === 'sly' && q > 0 ? 4 : 0;
    if (seat !== 3 || mood === 'shock' || mood === 'worry') out.push(k.l(`M${x - 10} ${ey - 17 - up + (q > 0 ? -b : b) / 1.2}L${x + 10} ${ey - 17 - up + (q > 0 ? b : -b) / 1.2}`, seat === 1 ? 6 : 4.2, dark));
  });
  if (seat === 2 && mood !== 'sleep') out.push(k.p(`M-34 -30C-40 -36 -46 -40 -50 -40C-46 -26 -42 -2 -20 -3C-6 -3 -4 -14 -4 -20C-2 -24 8 -24 9 -20C10 -12 12 -3 26 -3C46 -4 50 -26 55 -40C50 -40 44 -36 38 -30C28 -34 14 -32 9 -26L-4 -26C-10 -32 -24 -34 -34 -30ZM-32 -23C-24 -28 -12 -26 -11 -21C-10 -12 -16 -8 -22 -8C-30 -8 -33 -16 -32 -23ZM37 -23C28 -28 17 -26 16 -21C15 -12 21 -8 27 -8C34 -8 38 -16 37 -23Z`, C.red, { rule: 'evenodd', s: 0, line: 2 }));
  if (seat === 0) out.push(k.l(circ(ex + 1, ey, 14), 2.8, C.gold), k.l(`M${ex + 12} ${ey + 9}C${ex + 26} ${ey + 34} 34 52 30 74`, 1.8, C.gold));
  if (seat === 3) out.push(k.f([[-30, 6], [-24, 11], [-34, 13], [28, 7], [34, 12], [25, 13]].map(([a, b]) => circ(a, b, 1.7)).join(''), '#4A2A20'));
  // Mouth, then the nose over it
  const [mx, my] = H.mouth; out.push(mouthArt(k, mx, my, mood, seat));
  if (seat === 0) out.push(k.p(`M${mx} ${my - 11}C-10 ${my - 18} -20 ${my - 12} -30 ${my - 17}C-24 ${my - 4} -8 ${my - 4} ${mx} ${my - 8}C12 ${my - 4} 26 ${my - 4} 32 ${my - 17}C22 ${my - 12} 12 ${my - 18} ${mx} ${my - 11}Z`, dark, { s: 0, line: 1.6 }));
  if (seat === 1) out.push(k.p(`M${mx} ${my - 14}C-12 ${my - 24} -38 ${my - 18} -42 ${my + 2}C-28 ${my - 4} -12 ${my + 2} ${mx} ${my - 5}C14 ${my + 2} 32 ${my - 4} 46 ${my + 2}C42 ${my - 18} 16 ${my - 24} ${mx} ${my - 14}Z`, dark, { s: 5, step: 4 }));
  const [nx, ny] = H.nose, L = grow * 24;
  if (grow) out.push(h('g', { class: 'nose' }, k.p(`M${nx - 6} ${ny - 6}L${nx + 22 + L} ${ny - 2}C${nx + 34 + L} ${ny + 1} ${nx + 33 + L} ${ny + 17} ${nx + 22 + L} ${ny + 16}L${nx - 4} ${ny + 18}C${nx - 14} ${ny + 14} ${nx - 14} ${ny - 2} ${nx - 6} ${ny - 6}Z`, skin, { s: 5, step: 4 }), k.f(circ(nx + 24 + L, ny + 7, 8, 7), k.dots(C.red, 4, 1.3)), grow > 1 ? [k.l(`M${nx + 8 + L} ${ny - 3}C${nx + 8 + L} ${ny - 12} ${nx + 12 + L} ${ny - 16} ${nx + 16 + L} ${ny - 18}`, 2.4), k.p(`M${nx + 15 + L} ${ny - 17}C${nx + 16 + L} ${ny - 30} ${nx + 30 + L} ${ny - 32} ${nx + 36 + L} ${ny - 28}C${nx + 34 + L} ${ny - 18} ${nx + 24 + L} ${ny - 14} ${nx + 15 + L} ${ny - 17}Z`, C.grass, { s: 3, line: 2 })] : null));
  else out.push([
    () => k.p('M-2 -20C2 -10 14 2 16 6C16 13 4 13 -4 10', skin, { s: 0 }), () => k.p(circ(3, 1, 14, 11), mix(skin, C.red, 0.22), { s: 5, step: 4 }),
    () => k.l('M1 -4C2 4 10 6 9 11C7 14 1 13 -2 11', 2.6), () => k.p(circ(2, 5, 7, 5.5), mix(skin, C.red, 0.2), { s: 2, line: 2.2 })][seat]());
  if (o.sweat || mood === 'worry' || mood === 'shock') out.push(k.p(`M${ex + 26} ${ey - 26}C${ex + 34} ${ey - 14} ${ex + 34} ${ey - 6} ${ex + 26} ${ey - 6}C${ex + 18} ${ey - 6} ${ex + 18} ${ey - 14} ${ex + 26} ${ey - 26}Z`, C.sky, { s: 2, line: 2 }));
  if (seat === 2) out.push(k.p(circ(-41, 14, 6), C.white, { s: 2, line: 2 }), k.p(circ(43, 14, 6), C.white, { s: 2, line: 2 }));
  if (o.hat !== false) out.push(h('g', { transform: `translate(${H.hat[0]} ${H.hat[1]}) rotate(${[-3, 0, -5, -4][seat]})`, class: 'hat' }, HATS[seat](k, c)));
  return h('g', { class: 'head', transform: `translate(120 ${[140, 138, 138, 136][seat]})` }, out);
}
// pose: rest, wave, point, tied, shrug, paddle, podium
export function candidate(o = {}) {
  const s = o.seat || 0, color = o.color || SEATS[s].color, shape = o.shape || SEATS[s].shape;
  return make(240, 320, { ...o, viewBox: o.crop === 'head' ? '8 -22 224 224' : o.viewBox || (o.pose === 'paddle' ? '-10 -24 320 344' : '-10 -24 260 344'), style: { ...(o.crop ? { overflow: 'hidden' } : {}), ...(o.style || {}) } }, (k) => person(k, { ...o, seat: s, color, shape }), 'candidate seat-' + s);
}
function person(k, o) {
  const { seat: s, color, shape, pose = 'rest' } = o, skin = SKIN[s], out = [], wide = [54, 72, 52, 58][s], coat = color, x = 120;
  const arm = (d, hx, hy, rot, kind, q = 1) => h('g', { class: 'arm' }, k.tube(d, 27, coat), hand(k, hx, hy, rot, skin, kind, q), h('g', { transform: `translate(${hx} ${hy}) rotate(${rot})` }, k.p(box(-13, -3, 26, 10, 3), C.white, { s: 2, line: 2.2 })));
  const L = x - wide, Rr = x + wide, body = `M${x - 24} 186C${L} 192 ${L - 8} 212 ${L - 12} 322L${Rr + 12} 322C${Rr + 8} 212 ${Rr} 192 ${x + 24} 186Z`;
  out.push(k.p(`M${x - 15} 168L${x + 16} 168L${x + 20} 200L${x - 19} 200Z`, shadeOf(skin), { s: 0 }), k.p(body, coat, { s: 13, step: 6 }));
  if (s === 0) out.push(k.p(`M${x - 22} 186L${x} 262L${x + 24} 186Z`, C.white, { s: 0 }), k.p(`M${x - 24} 185L${x - 40} 204L${x - 28} 214L${x} 276L${x} 262Z`, shadeOf(coat), { s: 0 }), k.p(`M${x + 24} 185L${x + 40} 204L${x + 28} 214L${x} 276L${x} 262Z`, shadeOf(coat), { s: 0 }), k.p(`M${x - 6} 192L${x + 8} 192L${x + 11} 236L${x + 1} 250L${x - 9} 236Z`, C.ink, { s: 0 }));
  if (s === 1) out.push(k.p(`M${x - 26} 187C${x - 18} 240 ${x - 26} 300 ${x - 30} 322L${x + 32} 322C${x + 28} 300 ${x + 20} 240 ${x + 28} 187Z`, C.cream, { s: 8 }), k.l(`M${x + 1} 214L${x + 1} 322`, 2.2), k.f([232, 260, 288].map((y) => circ(x + 1, y, 4)).join(''), C.ink), k.p(`M${x} 196L${x - 28} 184L${x - 28} 210ZM${x + 2} 196L${x + 30} 184L${x + 30} 210Z`, C.red, { s: 4, step: 4 }), k.p(circ(x + 1, 197, 6), C.red, { s: 0 }));
  if (s === 2) out.push(k.p(`M${x - 24} 186C${x - 14} 214 ${x + 16} 214 ${x + 26} 186L${x + 40} 200C${x + 24} 232 ${x - 22} 232 ${x - 38} 200Z`, C.white, { s: 4 }), k.l(`M${x - 22} 194C${x - 10} 218 ${x + 14} 218 ${x + 25} 194`, 9, C.ink, { 'stroke-dasharray': '0 11' }), k.l(`M${x - 22} 194C${x - 10} 218 ${x + 14} 218 ${x + 25} 194`, 6, C.white, { 'stroke-dasharray': '0 11' }), k.l(`M${x} 232L${x} 322`, 2.2));
  if (s === 3) out.push(k.f([218, 246, 274, 302].map((y) => `M${L + 6 - (y - 218) / 14} ${y}C${x - 20} ${y + 10} ${x + 20} ${y + 10} ${Rr - 4 + (y - 218) / 14} ${y}L${Rr - 3 + (y - 218) / 14} ${y + 11}C${x + 20} ${y + 21} ${x - 20} ${y + 21} ${L + 5 - (y - 218) / 14} ${y + 11}Z`).join(''), C.white, { opacity: 0.9 }), k.p(`M${x - 30} 184C${x - 12} 200 ${x + 14} 200 ${x + 32} 184L${x + 34} 200C${x + 14} 216 ${x - 12} 216 ${x - 32} 200Z`, C.red, { s: 4 }), k.p(`M${x + 18} 206L${x + 44} 246L${x + 22} 250L${x + 8} 210Z`, C.red, { s: 4 }));
  if (!o.nohead) out.push(headArt(k, s, { ...o, color }));
  if (o.mayor) out.push(h('g', { class: 'chain', transform: pose === 'tied' ? 'translate(46 82) scale(.62)' : null }, k.l(`M${x - 46} 200C${x - 34} 262 ${x + 36} 262 ${x + 48} 200`, 12, C.ink, { 'stroke-dasharray': '0 13' }), k.l(`M${x - 46} 200C${x - 34} 262 ${x + 36} 262 ${x + 48} 200`, 8, C.gold, { 'stroke-dasharray': '0 13' }), k.p(star(x + 1, 262, 21, 15, 8), C.gold, { s: 5, step: 4 }), k.t('M', x + 1, 269, 20, { font: F.gothic, weight: 400 })));
  else if (o.rosette !== false) out.push(rosetteAt(k, x - wide + 16, 234, 17, C.white, null), h('path', { d: SHAPE[shape], fill: color, stroke: C.ink, 'stroke-width': 2, transform: `translate(${x - wide + 7.5} 225.5) scale(.71)` }));
  const kind = { wave: 'open', point: 'point' }[pose];
  if (kind) out.push(arm(`M${Rr - 4} 226C${Rr + 34} 236 ${Rr + 40} 214 ${Rr + 36} 176`, Rr + 36, 166, 6, kind, 1.05));
  if (pose === 'shrug') out.push(arm(`M${Rr - 4} 230C${Rr + 14} 262 ${Rr + 34} 236 ${Rr + 38} 214`, Rr + 40, 204, 40, 'open'), h('g', { transform: 'matrix(-1 0 0 1 240 0)' }, arm(`M${Rr - 4} 230C${Rr + 14} 262 ${Rr + 34} 236 ${Rr + 38} 214`, Rr + 40, 204, 40, 'open')));
  if (pose === 'paddle') out.push(h('g', { transform: `translate(${Rr - 4} 60) scale(.8)`, class: 'held' }, paddleArt(k, o.verdict)), arm(`M${Rr - 4} 238C${Rr + 30} 272 ${Rr + 57} 254 ${Rr + 53} 226`, Rr + 52, 217, 4, 'fist'));
  if (pose === 'tied') out.push(tiedHands(k, x, 270, skin, coat, wide));
  if (o.asleep) out.push(k.t('Z', 196, 90, 30, { font: F.gothic, weight: 400 }), k.t('Z', 216, 62, 22, { font: F.gothic, weight: 400 }));
  return out;
}
// Two raised hands bound together with a big bow of red tape
function tiedHands(k, x, y, skin, coat, wide = 54) {
  return h('g', { class: 'tied' }, k.tube(`M${x - wide} 236C${x - wide - 6} 300 ${x - 40} 306 ${x - 14} ${y + 14}`, 28, coat), k.tube(`M${x + wide} 236C${x + wide + 6} 300 ${x + 40} 306 ${x + 14} ${y + 14}`, 28, coat),
    hand(k, x - 13, y + 4, -14, skin, 'open', 1.15), h('g', { transform: `translate(${2 * x} 0) scale(-1 1)` }, hand(k, x - 13, y + 4, -14, skin, 'open', 1.15)),
    k.p(box(x - 27, y - 5, 54, 9, 3), C.red, { s: 2 }), k.p(box(x - 29, y + 4, 58, 9, 3), C.red, { s: 2 }), k.p(box(x - 28, y + 13, 56, 9, 3), C.red, { s: 2 }), bow(k, x, y + 9, 1));
}
function bow(k, x, y, q = 1) {
  return h('g', { transform: `translate(${x} ${y}) scale(${q})`, class: 'bow' }, k.p('M-3 4C-12 20 -24 30 -34 44L-22 42L-20 53C-10 38 0 22 4 6Z', C.red, { s: 3 }), k.p('M3 4C12 18 20 30 34 40L24 43L26 54C12 42 2 24 -2 6Z', C.red, { s: 3 }),
    k.p('M0 0C-14 -24 -46 -26 -46 -6C-46 14 -16 14 0 2Z', C.red, { s: 6 }), k.p('M0 0C14 -24 46 -26 46 -6C46 14 16 14 0 2Z', C.red, { s: 6 }), k.l('M-34 -8C-26 -10 -16 -6 -10 -1M34 -8C26 -10 16 -6 10 -1', 2), k.p(box(-8, -9, 17, 18, 5), C.red, { s: 4 }));
}
// A small townsperson: a peg with a hat. 40 wide, 80 tall, feet at 0,0
const TOWN = [C.teal, C.red, C.yellow, C.blue, C.cream, C.plum, C.orange, C.grass];
function peg(k, x, y, q, i, o = {}) {
  const c = o.color || TOWN[i % TOWN.length], skin = SKIN[(i * 3 + 1) % 4], kind = o.hat == null ? i % 4 : o.hat;
  return h('g', { transform: `translate(${R(x)} ${R(y)}) scale(${o.flip ? -q : q} ${q})`, class: o.class }, k.l('M-6 -14L-6 0L-11 0M6 -14L6 0L1 0', 3.4), k.p('M-14 -14C-14 -44 -10 -50 0 -50C10 -50 14 -44 14 -14Z', c, { s: 5, line: 2.4 }), k.p(circ(0, -60, 11, 12), skin, { s: 3, line: 2.4 }),
    k.f(circ(1, -61, 1.7) + circ(7, -61, 1.7), C.ink), k.l(o.sad ? 'M1 -53C3 -56 6 -56 8 -53' : 'M1 -55C3 -53 6 -53 8 -55', 1.8),
    [k.p('M-15 -68L15 -68L15 -72L9 -72L8 -88L-8 -88L-9 -72L-15 -72Z', C.ink, { s: 0, line: 2.4, mis: [0, 0] }), k.p('M-13 -66C-13 -82 13 -82 13 -66L17 -65L-14 -65Z', c, { s: 2, line: 2.2 }), k.p('M-12 -64C-14 -78 12 -80 12 -66C4 -72 -6 -70 -12 -64Z', '#5A2B1E', { s: 0, line: 2 }), k.p('M-15 -66C-10 -78 10 -78 16 -67C6 -70 -6 -70 -15 -66Z', C.yellow, { s: 2, line: 2.2 }), null][kind],
    o.arm ? k.l('M10 -38L24 -48', 4) : null);
}
// The town goose. pose: stand, knight, waddle, honk. 220x200, feet at the bottom
function gooseArt(k, o = {}) {
  const { pose = 'stand' } = o, honk = pose === 'honk', step = pose === 'waddle';
  return h('g', { class: 'goose' },
    k.p(step ? 'M88 168L84 190L62 194L98 196L98 168Z' : 'M84 168L84 190L66 194L98 196L96 168Z', C.orange, { s: 0 }), k.p(step ? 'M116 166L128 186L114 198L146 190L126 164Z' : 'M112 168L112 190L96 195L130 196L124 168Z', C.orange, { s: 0 }),
    k.p('M18 104C4 96 8 84 22 90C46 100 70 84 96 86C116 88 128 96 134 84C142 66 132 46 138 30C144 10 172 8 182 24C188 36 184 46 172 50C162 54 164 70 166 92C170 142 140 174 100 174C54 174 30 146 18 104Z', C.white, { s: 13, step: 6, shade: '#A9B7B4' }),
    k.p('M42 112C70 98 104 104 112 124C102 150 66 156 50 142C60 142 66 138 68 134C54 136 46 128 42 112Z', C.white, { s: 7, shade: '#A9B7B4' }), k.l('M64 124C76 122 88 124 94 130', 2.2),
    honk ? [k.p('M176 20L216 12L212 24L184 32Z', C.orange, { s: 3 }), k.p('M178 36L206 46L180 48Z', C.orange, { s: 2 })] : k.p('M178 24C192 24 204 32 212 40C200 46 186 46 174 44Z', C.orange, { s: 4 }), honk ? null : k.l('M180 36C190 38 200 40 208 40', 1.8),
    k.f(circ(164, 28, 3.6), C.ink), k.l('M156 18L172 22', 3.4),
    pose === 'knight' ? [k.p('M130 30C128 -2 176 -8 184 18L186 24L150 26L148 44C138 44 132 40 130 30Z', C.grey, { s: 6 }), k.p('M150 14L188 18L186 28L150 24Z', C.stone, { s: 0 }), k.l('M158 19L160 25M168 20L170 26M178 21L180 27', 2), k.p('M150 -2C130 -28 104 -20 98 -4C112 -10 126 0 140 4Z', C.red, { s: 4 }), k.p('M136 78L166 82L112 172L88 174Z', C.red, { s: 4 }), k.p(circ(128, 126, 13), C.gold, { s: 4 }), k.p(star(128, 126, 9, 4), C.white, { s: 0, line: 1.4 })] : null);
}
export function goose(o = {}) { return make(224, 200, o, (k) => gooseArt(k, o), 'goose'); }

// ------------------------------------------------------------------ the town: 12 places, 24 issues, 2 endings each
const G = F.gothic, sm = (k, t, x, y, size, max, o = {}) => k.t(t, x, y, size, { font: G, weight: 400, max, sp: 0.4, ...o });
// A painted board, on posts if asked
function board(k, x, y, w, hh, text, o = {}) {
  const { bg = C.white, fg = C.ink, post = 0, rot = 0, size = hh * 0.62 } = o;
  return h('g', { transform: `rotate(${rot} ${x + w / 2} ${y + hh / 2})` }, post ? k.p(box(x + w / 2 - 3, y + hh - 2, 7, post), C.brown, { s: 2, line: 2 }) : null, k.p(box(x, y, w, hh, 2), bg, { s: 3, step: 4, line: 2.2 }),
    Array.isArray(text) ? text.map((t, i) => sm(k, t, x + w / 2 + 1, y + (hh / text.length) * (i + 0.5) + size * 0.36, size, w - 8, { fill: fg })) : sm(k, text, x + w / 2 + 1, y + hh / 2 + size * 0.38, size, w - 8, { fill: fg }));
}
const tulip = (k, x, y, c) => [k.l(`M${x} ${y}C${x - 2} ${y - 12} ${x + 2} ${y - 20} ${x} ${y - 30}`, 2.4, C.ink), k.p(`M${x} ${y - 4}C${x + 10} ${y - 8} ${x + 14} ${y - 18} ${x + 15} ${y - 22}C${x + 6} ${y - 20} ${x} ${y - 14} ${x} ${y - 4}Z`, C.grass, { s: 2, line: 1.8 }), k.p(`M${x - 9} ${y - 44}L${x - 4} ${y - 38}L${x} ${y - 46}L${x + 5} ${y - 38}L${x + 10} ${y - 44}C${x + 12} ${y - 30} ${x + 6} ${y - 26} ${x} ${y - 26}C${x - 6} ${y - 26} ${x - 11} ${y - 30} ${x - 9} ${y - 44}Z`, c, { s: 4, line: 2 })];
const lawn = (k, w = 240, y = 130) => [k.p(`M8 ${y}C10 ${y - 18} 40 ${y - 24} ${w / 2} ${y - 24}C${w - 40} ${y - 24} ${w - 10} ${y - 18} ${w - 8} ${y}Z`, C.grass, { s: 6, step: 6 }), k.l(`M34 ${y - 12}l3 -8l3 8M${w - 50} ${y - 10}l3 -8l3 8M${w / 2 - 20} ${y - 6}l3 -7l3 7`, 1.8)];
const sunArt = (k, x, y, r) => h('g', { class: 'sun' }, h('g', { class: 'rays' }, k.p(star(x, y, r * 1.85, r * 1.18, 12, -90), C.orange, { s: 0, line: 0 }), k.p(star(x, y, r * 1.55, r * 1.1, 12, -75), C.yellow, { s: 0, line: 2 })), k.p(circ(x, y, r), C.yellow, { s: 9, step: 6 }));
const cloudD = (x, y, q) => `M${x - 62 * q} ${y + 18 * q}C${x - 84 * q} ${y + 16 * q} ${x - 80 * q} ${y - 14 * q} ${x - 56 * q} ${y - 12 * q}C${x - 58 * q} ${y - 42 * q} ${x - 16 * q} ${y - 46 * q} ${x - 8 * q} ${y - 26 * q}C${x + 10 * q} ${y - 44 * q} ${x + 44 * q} ${y - 34 * q} ${x + 40 * q} ${y - 10 * q}C${x + 72 * q} ${y - 14 * q} ${x + 78 * q} ${y + 18 * q} ${x + 56 * q} ${y + 18 * q}Z`;
function balloonArt(k, jail) {
  const d = 'M115 4C156 4 172 34 160 62C152 82 136 92 128 102L102 102C94 92 78 82 70 62C58 34 74 4 115 4Z', a = jail ? C.ink : C.red;
  return [k.l('M103 100L100 118M127 100L130 118M115 102L115 118', 2), k.p(d, C.white, { s: 0, line: 0 }), h('g', { 'clip-path': k.clip(d) }, jail ? [14, 40, 66, 92].map((y) => k.f(`M56 ${y}C80 ${y + 10} 150 ${y + 10} 174 ${y}L174 ${y + 13}C150 ${y + 23} 80 ${y + 23} 56 ${y + 13}Z`, a)) : [k.f('M115 0C90 20 92 80 108 106L122 106C138 80 140 20 115 0Z', a), k.f('M115 0C60 10 60 70 98 106L84 106L40 60L60 0Z', a), k.f('M115 0C170 10 170 70 132 106L146 106L190 60L170 0Z', a)], h('path', { d: 'M140 0C164 40 140 84 118 106L180 106L190 0Z', fill: k.dots(C.ink, 6, 1.4) })), k.l(d, 2.6), k.l('M84 28C88 20 94 15 100 12', 4, C.white)];
}
const pigeon = (k, x, y, q, cap, flap) => h('g', { transform: `translate(${x} ${y}) scale(${q})` }, k.p('M-30 4L-20 -2C-14 -14 4 -16 14 -10C14 -22 32 -24 34 -12C34 -4 26 0 22 6C14 20 -10 18 -20 8L-32 12Z', '#A8BDC4', { s: 6, step: 4 }), k.p('M33 -14L43 -9L33 -6Z', C.orange, { s: 0, line: 2 }), k.f(circ(27, -13, 2), C.ink), k.f('M16 -4C20 0 26 -1 29 -4L22 6L12 2Z', C.teal), flap ? k.p('M-10 -4C-14 -28 -2 -40 -16 -48C6 -46 14 -22 8 -2Z', C.stone, { s: 4, step: 4 }) : k.p('M-16 0C-8 -8 6 -6 10 0C2 10 -10 10 -16 0Z', C.stone, { s: 3, step: 4, line: 2 }), cap ? [k.p('M14 -20C14 -32 34 -32 35 -21Z', C.blue, { s: 2, line: 2 }), k.p('M30 -22L44 -19L30 -17Z', C.ink, { s: 0, line: 1 }), k.f(circ(25, -25, 2), C.yellow)] : null);
const hillD = 'M0 160C24 92 70 34 122 34C176 34 216 92 240 160Z';
const greenHill = (k) => [k.p(hillD, C.grass, { s: 14, step: 7 }), k.l('M60 112l4 -9l4 9M150 82l4 -9l4 9M172 128l4 -9l4 9M96 72l4 -9l4 9', 2), [[42, 142, 9], [206, 140, 9]].map(([x, y, r]) => [k.l(`M${x} ${y + 14}L${x} ${y}`, 3), k.p(poly(x, y - r * 3.4, x + r * 1.5, y + 4, x - r * 1.5, y + 4), C.teal, { s: 4, line: 2 })])];
const lowHill = (k, c = C.grass) => k.p('M0 160C30 116 74 104 120 104C168 104 212 116 240 160Z', c, { s: 9, step: 7 });
function mill(k, asleep) {
  const sail = (a) => h('g', { transform: `rotate(${a})` }, k.l('M0 0L0 -58', 3), k.p('M2 -56L18 -54L15 -12L2 -12Z', C.white, { s: 3, line: 2 }), k.l('M2 -44L17 -43M2 -32L16 -31M2 -21L16 -21M9 -55L8 -12', 1.4));
  return [k.p('M98 142L108 58L134 58L146 142Z', C.stone, { s: 9 }), k.p(box(113, 116, 17, 26, 3), C.red, { s: 3, line: 2 }), k.p(circ(121, 88, 6), C.ink, { s: 0 }), k.p('M102 60C104 40 138 40 140 60Z', C.red, { s: 5 }),
    h('g', { transform: 'translate(121 58)' }, h('g', { class: asleep ? 'sails' : 'sails backwards' }, [asleep ? 12 : 30, asleep ? 102 : 120, asleep ? 192 : 210, asleep ? 282 : 300].map(sail)), k.p(circ(0, 0, 5), C.yellow, { s: 0, line: 2 }))];
}
// Turret on the town hall roof: 190x130, sits at the bottom
const turret = (k, middle) => [k.p('M36 130L36 58L154 58L154 130Z', C.pink, { s: 8 }), k.l('M44 74h16M50 84h12M128 116h18M132 106h12M44 116h10', 1.8), middle, k.p('M24 60L95 14L166 60Z', C.teal, { s: 8 }), k.p(box(26, 56, 138, 9, 2), C.white, { s: 3 })];
const guardHat = (k, x, y, q = 1) => h('g', { transform: `translate(${x} ${y}) scale(${q})` }, k.p('M-18 0C-22 -20 -20 -46 0 -48C20 -46 22 -20 18 0C8 4 -8 4 -18 0Z', C.ink, { s: 5, shade: '#6B7390' }), k.l('M-16 1C-12 14 12 14 16 1', 2.4, C.gold), k.p(circ(0, -14, 5), C.gold, { s: 0, line: 1.6 }));
// The town hall doorway, 150x140
const porch = (k, inside) => [k.p('M6 140L6 34L144 34L144 140Z', C.cream, { s: 5 }), inside, k.p(box(10, 36, 15, 96), C.white, { s: 5 }), k.p(box(125, 36, 15, 96), C.white, { s: 5 }), k.p(box(4, 30, 142, 10, 2), C.white, { s: 3 }), k.p('M4 30L75 4L146 30Z', C.teal, { s: 6 }), k.p(circ(75, 21, 5), C.yellow, { s: 0, line: 2 }), k.p(box(0, 130, 150, 10), C.stone, { s: 3 })];
const doubleDoor = (k, c = C.red) => [k.p('M40 130L40 64C40 42 110 42 110 64L110 130Z', c, { s: 7 }), k.l('M75 48L75 130', 2.6), k.l(box(48, 72, 20, 22) + box(48, 102, 20, 22) + box(82, 72, 20, 22) + box(82, 102, 20, 22), 2), k.f(circ(70, 98, 2.6) + circ(80, 98, 2.6), C.yellow)];
// A main-street shop, 270x240: {wall, awning, name, window(k) in a 150x66 pane at 22,122, door, roof}
function shop(k, o) {
  const { wall, awn = C.red, name, pane, roof, bare, fg = C.white, sign = C.ink } = o, aw = [], n = 9;
  for (let i = 0; i < n; i++) aw.push(k.p(`M${14 + i * (242 / n)} 92L${14 + (i + 1) * (242 / n)} 92L${8 + (i + 1) * (254 / n)} 116C${8 + (i + 0.85) * (254 / n)} 126 ${8 + (i + 0.15) * (254 / n)} 126 ${8 + i * (254 / n)} 116Z`, i % 2 ? C.white : awn, { s: 4, step: 4, line: 2 }));
  return [roof || null, k.p('M18 240L18 44L252 44L252 240Z', wall, { s: 12, step: 6 }), k.l('M30 226h18M222 104h20M30 84h12', 1.8), k.p(box(10, 36, 250, 12, 2), C.white, { s: 3 }), k.p(box(28, 54, 214, 32, 3), sign, { s: 0 }), k.t(name, 136, 79, 25, { max: 198, fill: fg, sp: 1 }),
    k.p(box(28, 130, 146, 76), pane && pane.bg ? pane.bg : '#D6ECE6', { s: 0 }), pane && pane.draw ? h('g', { 'clip-path': k.clip(box(29, 131, 144, 74)) }, pane.draw(k)) : k.l('M44 190L84 138M60 196L110 136', 4, C.white), k.l(box(28, 130, 146, 76), 3), k.p(box(22, 204, 158, 10, 2), C.white, { s: 3 }),
    o.door || [k.p('M190 240L190 130L240 130L240 240Z', awn, { s: 6 }), k.p(box(199, 140, 32, 44), '#D6ECE6', { s: 0 }), k.f(circ(232, 196, 3), C.yellow)], k.p(box(184, 232, 62, 8), C.stone, { s: 2 }), bare ? null : aw, o.over || null];
}
const cheese = (k, x, y, q = 1) => h('g', { transform: `translate(${x} ${y}) scale(${q})` }, k.p('M-26 0L-26 -16L20 -30L28 -14L28 0Z', C.yellow, { s: 5, step: 4 }), k.l('M-26 -16L28 -14', 2.2), k.p(circ(-10, -7, 4), C.orange, { s: 0, line: 1.8 }), k.p(circ(12, -6, 3), C.orange, { s: 0, line: 1.8 }));
const plank = (k, x, y, w, rot) => h('g', { transform: `translate(${x} ${y}) rotate(${rot})` }, k.p(box(-w / 2, -9, w, 18, 1), C.kraft, { s: 4 }), k.l(`M${-w / 2 + 14} -2L${w / 2 - 30} -3M${-w / 2 + 30} 4L${w / 2 - 14} 3`, 1.4), k.f(circ(-w / 2 + 7, 0, 2) + circ(w / 2 - 7, 0, 2), C.ink));
const shorts = (k, x, y, c, q = 1) => h('g', { transform: `translate(${x} ${y}) scale(${q})` }, k.p('M-18 0L18 0L23 30L4 32L0 14L-4 32L-23 30Z', c, { s: 4, step: 4 }), k.l('M-18 6L18 6', 1.8), k.p(box(-14, -6, 5, 10), C.kraft, { s: 0, line: 1.4 }), k.p(box(9, -6, 5, 10), C.kraft, { s: 0, line: 1.4 }));
const spoon = (k, x, y, q, rot, c = C.grey) => h('g', { transform: `translate(${x} ${y}) rotate(${rot}) scale(${q})` }, k.p('M-4 -6L-6 60C-6 68 6 68 6 60L4 -6C22 -14 22 -56 0 -58C-22 -56 -22 -14 -4 -6Z', c, { s: 6, step: 4 }), k.l('M-10 -28C-10 -38 -6 -44 0 -46', 3, C.white));
const stand = (k) => [lawn(k), k.p(box(46, 96, 150, 20, 2), C.white, { s: 4 }), k.l('M60 98L60 114M84 98L84 114M108 98L108 114M132 98L132 114M156 98L156 114M180 98L180 114', 1.8), k.l('M56 96L56 34M186 96L186 34', 5), k.l('M56 96L56 34M186 96L186 34', 2, C.white)];
const standRoof = (k) => [k.p('M40 36C60 10 100 8 121 0C142 8 182 10 202 36Z', C.red, { s: 7 }), k.p('M94 36C98 20 112 8 121 0C130 8 144 20 148 36Z', C.white, { s: 0, line: 2.2 }), k.l('M40 36C48 46 58 46 66 36C74 46 86 46 94 36C102 46 112 46 121 36C130 46 140 46 148 36C156 46 168 46 176 36C184 46 194 46 202 36', 2.4)];
const bench = (k, y = 0) => h('g', { transform: `translate(0 ${y})` }, k.p('M66 88L66 118L74 118L74 88ZM168 88L168 118L176 118L176 88Z', C.ink, { s: 0 }), [52, 66].map((q) => k.p(box(58, q, 126, 10, 2), C.kraft, { s: 3 })), k.p('M56 84L186 84L190 96L52 96Z', C.kraft, { s: 4 }), k.l('M64 50L64 88M178 50L178 88', 5));
const brick = (k, x, y, w, hh) => [k.p(box(x, y, w, hh), C.orange, { s: 6 }), k.l(Array.from({ length: Math.floor(hh / 14) }, (_, i) => `M${x} ${y + 14 * (i + 1)}h${w}` + (i % 2 ? `M${x + w * 0.3} ${y + 14 * i}v14M${x + w * 0.75} ${y + 14 * i}v14` : `M${x + w * 0.55} ${y + 14 * i}v14`)).join(''), 1.6), k.p(box(x - 5, y - 8, w + 10, 10, 2), C.white, { s: 2 })];
function basin(k, flow, top) {
  return [top || null, k.p('M20 128C20 116 210 116 210 128L200 160C196 170 34 170 30 160Z', C.stone, { s: 9, step: 6 }), k.p(circ(115, 128, 95, 14), C.white, { s: 0 }), k.p(circ(115, 129, 82, 9.5), flow || '#B9AC90', { s: 0, line: 2 }), k.l('M48 150C52 154 58 154 62 150M98 154C102 158 108 158 112 154M150 152C154 156 160 156 164 152', 2)];
}
const plinth = (k, text, y = 122) => [k.p(`M34 ${y + 14}L126 ${y + 14}L130 188L30 188Z`, C.stone, { s: 9, step: 6 }), k.p(box(26, y, 108, 15, 2), C.white, { s: 5 }), k.p(box(18, 186, 124, 14, 2), C.white, { s: 5 }), text ? [k.p(box(44, y + 27, 72, 24, 2), C.gold, { s: 3 }), sm(k, text, 80, y + 45, 15, 64)] : null];
const tentacle = (k, x, y, flip, o = {}) => h('g', { transform: `translate(${x} ${y}) scale(${flip ? -1 : 1} 1)` }, k.p(o.d || 'M-16 0C-18 -40 -28 -70 -4 -96C14 -114 44 -104 42 -84C40 -70 24 -68 20 -78C10 -76 8 -64 12 -46C16 -28 18 -14 18 0Z', '#8FBF9F', { s: 8, step: 5 }), k.l(o.dots || 'M-4 -10L-4 -10.1M-6 -28L-6 -28.1M-8 -46L-8 -46.1M-6 -64L-6 -64.1M2 -80L2 -80.1', 9, C.pink), k.l(o.dots || 'M-4 -10L-4 -10.1M-6 -28L-6 -28.1M-8 -46L-8 -46.1M-6 -64L-6 -64.1M2 -80L2 -80.1', 3, C.ink));
function founder(k, o = {}) {
  const c = '#9FB3A8';
  if (o.back) return [k.p('M52 122C48 88 56 74 80 74C104 74 112 88 108 122Z', c, { s: 9 }), k.l('M80 76L80 122M66 122C64 110 66 100 70 94M94 122C96 110 94 100 90 94', 2), k.p('M58 50C56 24 104 24 102 50C104 72 94 80 80 80C66 80 56 72 58 50Z', c, { s: 7 }), k.l('M64 48C70 58 90 58 96 48M62 58C70 68 90 68 98 58M66 38C74 46 86 46 94 38', 2), k.p('M50 34L110 34L102 28L100 8L60 8L58 28Z', c, { s: 6 })];
  return [k.p('M52 122C48 88 56 74 80 74C104 74 112 88 108 122Z', c, { s: 9 }), k.l('M70 78L80 94L90 78M80 94L80 122', 2), k.p('M60 50C58 28 102 28 100 50C102 70 92 82 80 82C68 82 58 70 60 50Z', c, { s: 7 }), k.p('M52 34L108 34L100 28L98 8L62 8L60 28Z', c, { s: 6 }), k.f(circ(72, 48, 2.6) + circ(88, 48, 2.6), C.ink), k.l('M66 42L76 42M84 42L94 42', 2.6),
    o.big ? null : [k.l('M76 54L80 60L85 55', 2.2), k.f('M75 53L86 53L82 61Z', C.ink)], k.p('M62 66C72 62 88 62 98 66C94 84 88 96 80 96C72 96 66 84 62 66Z', '#B9C9BF', { s: 5, step: 4 }), k.l('M74 70C78 72 82 72 86 70', 2)];
}
const flagArt = (k, thing) => [turret(k, k.p(circ(95, 90, 19), C.white, { s: 0 })), k.l('M95 18L95 -52', 6), k.l('M95 18L95 -52', 2.4, C.white), k.p(circ(95, -55, 6), C.gold, { s: 2, line: 2 }), h('g', { class: 'flag' }, k.p('M97 -48C126 -62 146 -34 184 -48L184 10C146 24 126 -4 97 10Z', C.white, { s: 8 }), k.p('M97 -48C126 -62 146 -34 184 -48L184 -39C146 -25 126 -53 97 -39Z', C.blue, { s: 0, line: 0 }), k.p('M97 1C126 -13 146 15 184 1L184 10C146 24 126 -4 97 10Z', C.blue, { s: 0, line: 0 }), k.l('M97 -48C126 -62 146 -34 184 -48L184 10C146 24 126 -4 97 10Z'), thing)];

const BASE = {
  S1: (k) => sunArt(k, 115, 76, 34),
  S2: (k) => [['M40 72C52 52 66 56 72 72C80 54 94 52 104 66C92 62 82 70 74 84C64 70 52 66 40 72Z', 0], ['M130 44C138 30 150 32 154 44C160 32 172 30 180 42C170 40 162 44 156 54C150 44 140 40 130 44Z', 1]].map(([d, i]) => k.p(d, i ? C.white : C.teal, { s: 3 })),
  S3: greenHill, S4: (k) => h('g', { transform: 'translate(240 0) scale(-1 1)' }, greenHill(k)),
  S5: (k) => turret(k, [k.p(circ(95, 92, 21), '#D6ECE6', { s: 0 }), k.l('M95 71L95 113M74 92L116 92', 2.4)]),
  S6: (k) => porch(k, doubleDoor(k)),
  S7: (k) => shop(k, { wall: '#8FC0C9', awn: C.blue, name: 'MARTHA\'S SHOP' }),
  S8: (k) => shop(k, { wall: '#EDA763', awn: C.red, name: 'NORMAN & SON' }),
  S9: (k) => [lawn(k), tulip(k, 92, 118, C.red), tulip(k, 136, 122, C.yellow)],
  S10: (k) => [basin(k, null, [k.p('M104 124L106 74L124 74L126 124Z', C.stone, { s: 5 }), k.p('M82 70C84 84 146 84 148 70Z', C.white, { s: 5 }), k.p(circ(115, 62, 8), C.stone, { s: 3 })]), k.l('M92 128l8 3l-4 3M138 130l-8 -2l2 4', 1.6)],
  S11: (k) => [plinth(k), k.l('M70 116L76 108M90 116L86 106', 2, C.ink, { opacity: 0 })],
  S12: (k) => [lawn(k), tulip(k, 104, 120, C.pink), tulip(k, 150, 118, C.red)],
};
const PICTURES = {
  1: { A: (k) => [lawn(k), h('g', { transform: 'translate(26 -42) scale(.82)' }, gooseArt(k, { pose: 'knight' }))],
    B: (k) => [lawn(k), k.p(box(34, 62, 84, 54, 5), C.brown, { s: 7 }), k.p('M34 80L118 80L118 88L34 88Z', C.kraft, { s: 0, line: 2 }), k.l('M62 62C62 48 92 48 92 62', 5), k.p(box(70, 78, 12, 13, 2), C.gold, { s: 0, line: 2 }), h('g', { transform: 'rotate(-8 56 104)' }, k.p(circ(54, 103, 10), C.teal, { s: 0, line: 1.8 }), sm(k, 'ABROAD', 54, 106, 7)), k.p('M124 112C128 96 140 88 156 90C150 104 140 112 124 112Z', C.white, { s: 3, line: 2 }), k.l('M118 116C132 108 142 100 156 90', 1.8), board(k, 130, 22, 92, 42, ['GONE', 'ABROAD'], { post: 56, size: 18, rot: -2 })] },
  2: { A: (k) => [lawn(k), Array.from({ length: 10 }, (_, i) => peg(k, 58 + i * 18.4, 112 + (i % 2) * 7, 0.92, i, { hat: (i * 3 + 1) % 5 })), board(k, 4, 30, 50, 26, 'QUEUE', { post: 62, bg: C.red, fg: C.white })],
    B: (k) => [lawn(k), [40, 88, 136].map((x) => [k.p(box(x - 3, 78, 7, 40, 2), C.gold, { s: 2, line: 2 }), k.p(circ(x, 76, 6), C.gold, { s: 2, line: 2 }), k.p(circ(x, 119, 10, 4), C.gold, { s: 0, line: 2 })]), k.l('M40 82C54 104 74 104 88 82C102 104 122 104 136 82', 9), k.l('M40 82C54 104 74 104 88 82C102 104 122 104 136 82', 5, C.red), peg(k, 186, 122, 1.25, 4, { hat: 1, color: C.kraft }), k.l('M206 34C200 26 208 20 214 24C220 28 212 34 212 40M212 46L212 46.2', 3)] },
  3: { A: (k) => [sunArt(k, 115, 76, 40), k.p('M74 60L156 60L158 68L152 70C152 92 122 94 119 72L111 72C108 94 78 92 78 70L72 68Z', C.ink, { s: 0 }), k.l('M84 68L96 68M126 68L138 68', 4, '#7B88B5'), k.l('M96 98C106 106 124 106 134 96', 3.4)],
    B: (k) => [sunArt(k, 126, 62, 34), k.l('M112 148L113 44', 8), k.l('M112 148L113 44', 3.4, C.white), [C.red, C.white, C.red, C.white, C.red].map((c, i) => k.p(`M113 32C${30 + i * 32} ${46 - Math.abs(i - 2) * 1} ${22 + i * 35} 70 ${20 + i * 36} ${96 - [0, 9, 13, 12, 6][i]}C${28 + i * 36} ${84 - [0, 9, 13, 10, 4][i]} ${46 + i * 36} ${84 - [6, 12, 14, 8, 0][i]} ${56 + i * 36} ${96 - [9, 13, 12, 6, 0][i]}C${60 + i * 33} 66 ${58 + i * 30} 44 113 32Z`, c, { s: 5 })), k.p(circ(113, 30, 5), C.gold, { s: 0, line: 2 })] },
  4: { A: (k) => [k.p(cloudD(112, 66, 1.12), C.white, { s: 11, shade: '#9DBFC0' }), k.f(circ(96, 62, 3.6) + circ(122, 62, 3.6), C.ink), k.l('M100 72C106 80 114 80 118 72', 3), k.p('M66 80C90 94 134 94 158 80L160 90C134 104 90 104 64 90Z', C.red, { s: 3 }), k.l('M160 86C196 90 176 128 210 146', 3.4, C.red), k.p('M104 96L126 96L144 104L144 122L92 122L92 104Z', C.gold, { s: 4 }), sm(k, 'TREVOR', 118, 118, 14, 48)],
    B: (k) => [k.p(cloudD(110, 58, 1.1), '#8D9BB0', { s: 11 }), k.l('M84 44L100 52M128 44L114 52', 4), k.f(circ(95, 58, 3.6) + circ(119, 58, 3.6), C.ink), k.l('M96 74C102 66 112 66 118 74', 3.4), k.l('M70 92L64 108M92 94L86 112M58 118L54 130', 3, C.blue), h('g', { transform: 'rotate(8 150 104)' }, k.p('M120 82L180 82L180 134L174 130L168 134L162 130L156 134L150 130L144 134L138 130L132 134L126 130L120 134Z', C.yellow, { s: 4 }), sm(k, 'FINE', 150, 104, 21), k.l('M130 112L170 112M130 120L158 120', 2))] },
  5: { A: (k) => [balloonArt(k), k.p(box(88, 116, 54, 32, 3), C.kraft, { s: 5 }), k.p(box(96, 121, 14, 15), C.yellow, { s: 0, line: 2 }), k.p(box(120, 121, 14, 15), C.yellow, { s: 0, line: 2 }), k.f('M96 121L103 121L96 134ZM110 121L103 121L110 134ZM120 121L127 121L120 134ZM134 121L127 121L134 134Z', C.red), board(k, 146, 108, 70, 26, 'HOTEL', { bg: C.red, fg: C.white, rot: -4 }), k.l('M142 124L148 122', 3), k.f(star(162, 146, 6, 2.6) + star(180, 145, 6, 2.6) + star(198, 143, 6, 2.6), C.ink)],
    B: (k) => [balloonArt(k, true), k.p(box(86, 114, 58, 35, 3), C.kraft, { s: 5 }), k.p(box(93, 119, 44, 24), C.ink, { s: 0, line: 2 }), k.p(circ(115, 131, 9, 10), SKIN[1], { s: 0, line: 0 }), k.f(circ(112, 129, 1.6) + circ(118, 129, 1.6), C.ink), k.l('M112 136C114 134 117 134 119 136', 1.6), k.l('M99 119L99 143M108 119L108 143M122 119L122 143M131 119L131 143', 3, C.stone), board(k, 148, 112, 52, 24, 'JAIL', { rot: 4 }), k.p(circ(60, 134, 9), C.ink, { s: 0 }), k.l('M88 130L70 132', 2.6, C.ink, { 'stroke-dasharray': '4 3' })] },
  6: { A: (k) => [[176, 40], [128, 28], [138, 76], [74, 46], [86, 112]].map(([x, y], i) => pigeon(k, x, y + 14, 0.98, true, true)),
    B: (k) => [k.l('M0 86C70 104 160 104 230 86', 3), [[34, 78], [76, 84], [118, 86], [160, 84], [200, 78]].map(([x, y], i) => [pigeon(k, x - 4, y - 4, 0.72, false), k.l(`M${x - 4} ${y + 8}L${x - 4} ${y + 13}`, 2), k.l(`M${x} ${y + 14}L${x} ${y + 24}`, 1.6), h('g', { transform: `rotate(${[-6, 4, -3, 5, -4][i]} ${x} ${y + 24})` }, k.p(`M${x - 17} ${y + 28}L${x} ${y + 21}L${x + 17} ${y + 28}L${x + 17} ${y + 52}L${x - 17} ${y + 52}Z`, C.yellow, { s: 3, step: 4, line: 2 }), sm(k, 'RENT', x, y + 39, 11.5), sm(k, 'DUE', x, y + 50, 11.5))])] },
  7: { A: (k) => [lowHill(k), k.p('M40 126C42 82 72 74 120 74C168 74 198 82 200 126C180 134 60 134 40 126Z', C.grass, { s: 9, step: 7 }), k.p('M40 126C50 112 56 128 68 118C78 110 86 130 100 118C112 110 122 130 136 118C148 110 156 128 168 118C182 112 192 116 200 126C180 134 60 134 40 126Z', C.white, { s: 3, line: 2 }), k.p('M74 80C74 42 92 36 120 36C148 36 166 42 166 80C150 86 90 86 74 80Z', C.grass, { s: 8, step: 7 }), k.p('M74 80C82 68 90 84 100 74C108 68 116 84 126 74C134 68 144 82 152 74C158 70 164 74 166 80C150 86 90 86 74 80Z', C.white, { s: 3, line: 2 }), k.l('M120 38L120 -4', 4), k.p('M121 -4L158 6L121 18Z', C.red, { s: 4 }), k.p(circ(120, 38, 6), C.red, { s: 2, line: 2 })],
    B: (k) => [k.p('M10 160C20 138 38 128 60 128L186 128C206 128 222 140 232 160Z', C.grass, { s: 8, step: 7 }), k.p(circ(123, 129, 66, 9), '#C2D387', { s: 0 }), k.l('M84 129C96 125 150 125 164 129', 1.8), board(k, 66, 48, 114, 50, ['HILL,', 'FORMER'], { post: 32, size: 22, rot: -2 }), k.p('M190 128L196 92L204 92L204 128', C.kraft, { s: 0, line: 2 }), k.p('M182 92C196 86 212 88 222 100C210 96 196 98 186 102Z', C.grey, { s: 2, line: 2 })] },
  8: { A: (k) => [lowHill(k), mill(k), k.p('M196 40C212 62 206 92 182 100L186 112L160 100L176 80L179 90C194 84 198 64 186 48Z', C.yellow, { s: 4 }), board(k, 18, 98, 74, 24, 'BACKWARDS', { post: 22, size: 15 })],
    B: (k) => [lowHill(k), mill(k, true), k.p('M100 50C100 24 126 14 154 10C172 14 180 28 182 40C172 32 160 30 150 34C146 40 144 46 143 52C130 44 112 44 100 50Z', C.blue, { s: 6 }), k.l('M110 34C122 34 134 38 144 44M124 22C136 24 148 28 154 32', 3, C.white), k.p(circ(183, 46, 8), C.white, { s: 3 }), k.p('M97 48C112 40 132 42 146 50L144 60C130 52 112 52 98 58Z', C.white, { s: 3 }), k.l('M108 76C111 79 115 79 118 76M125 76C128 79 132 79 135 76', 2.4), [['Z', 196, 84, 26], ['Z', 214, 56, 20], ['Z', 226, 34, 15]].map(([t, x, y, q]) => sm(k, t, x, y, q))] },
  9: { A: (k) => [lowHill(k), k.p('M100 130L106 40L138 40L144 130Z', C.white, { s: 8 }), k.f('M104 72L140 72L141 90L103 90Z', C.red), k.f('M107 42L137 42L138 56L106 56Z', C.red), k.f('M101 110L143 110L144 128L100 128Z', C.red), k.l('M100 130L106 40L138 40L144 130Z'), k.p(box(109, 18, 26, 22), C.yellow, { s: 0 }), k.p('M104 20L122 2L140 20Z', C.ink, { s: 0 }), k.p('M134 24L190 8L190 46L134 34Z', C.yellow, { s: 0, line: 0, mis: [0, 0] }), h('g', { opacity: 1 }, k.p('M168 118L212 118C208 132 176 132 168 118Z', C.orange, { s: 3 }), k.l('M190 118L190 90', 3), k.p('M192 90L210 112L192 112Z', C.white, { s: 2, line: 2 })), k.p('M6 160L6 132C14 118 26 118 30 130C38 118 52 118 56 130C64 118 78 118 82 130C90 118 104 118 108 130C116 118 130 118 134 130C142 118 156 118 160 130C168 118 182 118 186 130C194 118 208 118 212 130C220 120 230 120 234 132L234 160Z', C.teal, { s: 6 }), k.l('M20 144C26 138 34 138 40 144M90 146C96 140 104 140 110 146M170 146C176 140 184 140 190 146', 2.6, C.white), k.l('M60 160L66 150M150 160L144 150', 3, C.brown)],
    B: (k) => [lowHill(k), h('g', { class: 'dance' }, k.p('M96 104C112 84 90 62 112 36L142 44C130 66 152 84 146 106Z', C.white, { s: 8 }), k.f('M103 82C100 74 100 68 102 60L133 68C132 74 135 82 139 90L108 92Z', C.red), k.l('M96 104C112 84 90 62 112 36L142 44C130 66 152 84 146 106Z'), h('g', { transform: 'rotate(14 128 30)' }, k.p(box(114, 16, 28, 22), C.yellow, { s: 0 }), k.p('M108 18L128 -2L148 18Z', C.ink, { s: 0 }), k.f(circ(123, 27, 2.4) + circ(134, 27, 2.4), C.ink)), k.p('M92 98C110 90 134 90 150 98C164 112 178 124 186 134C176 142 168 130 160 140C152 146 146 132 136 142C126 148 122 134 112 142C102 148 98 132 88 140C78 144 74 134 62 136C68 122 82 112 92 98Z', C.pink, { s: 8 }), k.l('M100 100C94 116 86 128 80 134M122 98L122 138M142 100C150 116 156 128 160 134', 2)), [['M196 52L196 26L214 20L214 46', [[191, 53], [209, 47]]], ['M48 78L48 56', [[43, 79]]]].map(([d, n]) => [k.l(d, 3.4), k.f(n.map(([x, y]) => circ(x, y, 6, 5)).join(''), C.ink)])] },
  10: { A: (k) => [k.p('M16 160C54 144 72 88 88 58L154 58C170 88 188 144 226 160Z', '#B3704A', { s: 13, step: 7 }), k.f('M88 58L154 58C158 66 160 72 164 80C154 76 152 94 144 84C138 78 134 100 124 92C116 84 112 88 106 78C100 74 92 88 80 78Z', C.orange), k.l('M82 76C92 88 100 74 106 78C112 88 116 84 124 92C134 100 138 78 144 84C152 94 154 76 163 80', 2), h('g', { class: 'rattle' }, h('g', { transform: 'rotate(-5 121 50)' }, k.p('M78 52C82 26 160 26 164 52Z', C.grey, { s: 7 }), k.p(box(72, 50, 98, 9, 4), C.stone, { s: 3 }), k.p(circ(121, 26, 9), C.red, { s: 3 }), k.l('M92 44C94 38 100 35 106 34', 4, C.white))), k.l('M62 48C54 42 60 34 54 28M182 44C190 38 184 30 192 24M172 26C176 18 170 14 174 6M70 24C66 16 72 12 68 4', 3.2)],
    B: (k) => [k.p('M46 160C84 144 96 92 108 62L158 62C172 92 194 144 232 160Z', '#B3704A', { s: 12, step: 7 }), k.p('M108 62C120 72 146 72 158 62C162 72 160 80 154 78C146 74 146 90 138 84C130 76 124 92 118 80C112 76 104 80 108 62Z', C.orange, { s: 0, line: 2 }), k.p('M118 60C104 48 118 34 128 38C124 20 148 14 152 30C168 26 172 48 156 54L150 60Z', C.stone, { s: 5 }), k.l('M8 60C44 84 80 84 112 70', 2.2), [[18, 66], [38, 74], [60, 78], [82, 77]].map(([x, y], i) => k.p(poly(x, y, x + 16, y + 2, x + 7, y + 18), [C.red, C.yellow, C.blue, C.white][i], { s: 2, line: 2 })), k.p(box(14, 104, 74, 56), C.yellow, { s: 6 }), k.p(box(28, 118, 46, 24), C.ink, { s: 0 }), k.f(circ(51, 131, 8), SKIN[0]) , k.f('M42 126C42 116 60 116 60 126Z', C.red), k.f('M39 142C40 136 62 136 63 142Z', C.teal), k.p('M8 104L51 86L94 104Z', C.red, { s: 4 }), k.p(box(10, 142, 82, 6), C.white, { s: 0, line: 2 }), sm(k, 'TICKETS', 51, 158, 12, 66)] },
  11: { A: (k) => [turret(k, null), k.p(circ(95, 62, 58), C.white, { s: 7 }), k.p(circ(95, 62, 58) + circ(95, 62, 50), C.gold, { s: 0, rule: 'evenodd', line: 2 }), Array.from({ length: 13 }, (_, i) => { const a = ((i + 1) * 360 / 13 - 90) * Math.PI / 180; return sm(k, String(i + 1), 95 + Math.cos(a) * 39, 62 + Math.sin(a) * 39 + 6, i === 12 ? 20 : 15, 40, { fill: i === 12 ? C.red : C.ink }); }), k.l('M95 62L78 44M95 62L118 70', 4.4), k.f(circ(95, 62, 5), C.red)],
    B: (k) => [turret(k, [k.p(circ(82, 94, 31), C.ink, { s: 0 }), h('g', { 'clip-path': k.clip(box(50, 40, 70, 88)) }, peg(k, 76, 156, 1.25, 0, { color: C.yellow, hat: 1 }))]), h('g', { transform: 'translate(100 86) rotate(-14)' }, k.p('M0 -6L48 -28L52 20L0 4Z', C.red, { s: 5 }), k.p(circ(50, -4, 7, 24), C.white, { s: 0 }), k.p(box(-8, -7, 10, 12, 2), C.ink, { s: 0 })), k.l('M166 56L182 48M170 74L188 74M166 92L182 100', 4, C.red), board(k, 114, 14, 74, 24, 'FOUR-ISH!', { size: 15, rot: -5 })] },
  12: { A: (k) => flagArt(k, [k.p('M112 -22C116 -34 128 -28 140 -22C152 -16 160 -20 166 -26C178 -30 178 -14 168 -8C156 0 142 -2 132 -8C124 -12 122 -12 118 -11C110 -10 110 -16 112 -22Z', '#B5532E', { s: 4, step: 4 }), k.l('M128 -23L124 -13M142 -18L138 -7M156 -19L155 -6', 2, C.yellow)]),
    B: (k) => flagArt(k, h('g', { transform: 'translate(140 -18) rotate(-6)' }, k.l('M-28 -7L18 -7C26 -7 26 5 18 5L-20 5C-28 5 -28 14 -20 14L4 14', 7), k.l('M-28 -7L18 -7C26 -7 26 5 18 5L-20 5C-28 5 -28 14 -20 14L4 14', 3.4, C.yellow), k.p('M14 -10C24 -12 30 -18 36 -24L38 8C30 2 24 -2 14 -4Z', C.yellow, { s: 3, line: 2 }), k.p('M-34 -11L-28 -10L-28 -4L-34 -3Z', C.yellow, { s: 0, line: 1.8 }))) },
  13: { A: (k) => porch(k, [k.p('M34 130L34 56L116 56L116 130Z', C.orange, { s: 5 }), k.l('M34 72h82M34 88h82M34 104h82M60 56v16M92 56v16M46 72v16M78 72v16M104 72v16M60 88v16M92 88v16', 1.6), k.p('M62 130L62 108C62 98 88 98 88 108L88 130Z', C.red, { s: 3 }), k.f(circ(83, 118, 2), C.yellow), k.p(box(67, 107, 16, 8), '#D6ECE6', { s: 0, line: 1.6 }), board(k, 38, 60, 74, 32, ['MIND YOUR', 'HEAD'], { size: 14 })]),
    B: (k) => porch(k, [k.p('M30 130L30 58C44 44 106 44 120 58L120 130Z', '#CFE9E3', { s: 0 }), h('g', { class: 'revolve' }, k.p('M75 56L46 62L46 130L75 126Z', C.red, { s: 0 }), k.p('M75 56L104 62L104 130L75 126Z', C.red, { s: 5 }), k.p('M69 66L52 69L52 116L69 114Z', '#E9F6F0', { s: 0, line: 2 }), k.p('M81 66L98 69L98 116L81 114Z', '#E9F6F0', { s: 0, line: 2 }), k.l('M75 54L75 128', 5)), k.l('M34 72L34 124M116 72L116 124', 2.4, C.white), k.p('M28 60C44 46 106 46 122 60L122 50C106 36 44 36 28 50Z', C.gold, { s: 3 }), board(k, 40, 44, 70, 18, 'KEEP PUSHING', { size: 13 }), k.l('M40 112C44 122 54 126 62 126M110 112C106 122 96 126 88 126M40 112L36 119M40 112L46 117M110 112L104 117M110 112L114 119', 3, C.gold)]) },
  14: { A: (k) => [porch(k, doubleDoor(k)), k.p(box(14, 84, 7, 54), C.brown, { s: 2 }), k.p(box(130, 98, 7, 40), C.brown, { s: 2 }), k.p(box(18, 118, 116, 13), C.brown, { s: 3 }), k.p('M22 102C22 92 50 92 52 104L52 118L22 118Z', C.white, { s: 3 }), k.p('M46 118C46 96 60 94 76 96C100 96 128 98 132 118Z', C.blue, { s: 6 }), k.f('M62 96L70 96L66 118L58 118ZM84 96L92 97L90 118L82 118ZM106 98L114 101L114 118L106 118Z', C.white), k.p(circ(42, 100, 11, 10), SKIN[0], { s: 3 }), k.l('M40 99C42 102 45 102 47 99M43 107L46 106', 2), h('g', { transform: 'rotate(-62 34 96)' }, guardHat(k, 34, 92, 0.72)), sm(k, 'Z', 66, 88, 22, 40, { fill: C.white, stroke: C.ink, sw: 4 }), sm(k, 'Z', 82, 70, 17, 40, { fill: C.white, stroke: C.ink, sw: 4 })],
    B: (k) => [porch(k, doubleDoor(k)), k.p('M104 96C88 96 84 88 86 76C88 70 95 72 95 78C95 84 98 86 104 86Z', '#6E9B4E', { s: 3 }), k.p('M126 92C142 92 144 84 142 70C140 64 133 66 133 72C133 80 131 82 126 82Z', '#6E9B4E', { s: 3 }), k.p('M100 122L100 68C100 50 130 50 130 68L130 122Z', '#6E9B4E', { s: 6 }), k.l('M108 72v6M108 88v6M108 104v6M116 80v6M116 96v6M123 74v6M123 90v6M123 106v6', 2, C.white), k.f(circ(110, 72, 2) + circ(120, 72, 2), C.ink), k.p('M94 118L136 118L130 140L100 140Z', C.orange, { s: 5 }), k.p(box(91, 114, 48, 8, 2), C.orange, { s: 0 }), guardHat(k, 115, 58, 0.95)] },
  15: { A: (k) => shop(k, { wall: '#8FC0C9', awn: C.gold, name: 'CHEESE', sign: C.red, fg: C.yellow, pane: { bg: C.white, draw: (q) => [cheese(q, 62, 200, 1), cheese(q, 124, 202, 1.15), q.p(circ(94, 164, 20, 14), C.red, { s: 4 }), q.p(poly(94, 164, 116, 156, 116, 172), C.yellow, { s: 0, line: 2 })] }, roof: [k.p('M66 40L46 -50L94 -14L136 -72L178 -14L226 -50L204 40Z', C.gold, { s: 12, step: 6 }), k.p(box(62, 18, 146, 20, 3), C.red, { s: 4 }), k.p(circ(46, -54, 9), C.red, { s: 3 }), k.p(circ(136, -76, 10), C.red, { s: 3 }), k.p(circ(226, -54, 9), C.red, { s: 3 }), k.f([88, 112, 136, 160, 184].map((x) => circ(x, 28, 4.5)).join(''), C.white), k.l('M72 -8L80 14', 5, C.white)] }),
    B: (k) => [shop(k, { wall: '#8FC0C9', awn: C.blue, name: 'CHEESE', bare: true }), plank(k, 100, 146, 186, 9), plank(k, 100, 184, 190, -8), plank(k, 214, 160, 78, -14), plank(k, 214, 206, 78, 10), h('g', { transform: 'rotate(-6 104 166)' }, board(k, 46, 146, 116, 40, ['DO NOT', 'SNIFF'], { bg: C.yellow, size: 17 })), ['M44 34C30 14 58 4 44 -16C34 -30 50 -38 46 -48', 'M136 34C118 12 152 -2 136 -26C124 -42 144 -50 138 -66', 'M222 34C208 14 236 4 222 -16C212 -30 228 -38 224 -48'].map((d) => [k.l(d, 13), k.l(d, 8, '#A9C44E')])] },
  16: { A: (k) => shop(k, { wall: '#8FC0C9', awn: C.red, name: 'HATS OR ELSE', sign: C.ink, fg: C.yellow, pane: { bg: C.white, draw: (q) => [[56, 0, C.red], [100, 1, C.yellow], [146, 3, C.teal]].map(([x, i, c]) => [h('g', { transform: `translate(${x} ${[186, 184, 184][i > 1 ? 2 : i]}) scale(.3)` }, HATS[i](q, c)), q.l(`M${x} 188L${x} 206M${x - 8} 205h16`, 3)]) }, roof: h('g', { transform: 'translate(136 34) scale(1.75 1.25)' }, HATS[0](k, C.plum)) }),
    B: (k) => [shop(k, { wall: '#8FC0C9', awn: C.blue, name: 'CLOSED', bare: true }), k.p(box(24, 128, 154, 82), C.grey, { s: 6 }), k.l([140, 152, 164, 176, 188, 200].map((y) => `M24 ${y}h154`).join(''), 2), k.p(box(188, 128, 54, 104), C.grey, { s: 5 }), k.l([140, 152, 164, 176, 188, 200, 212, 224].map((y) => `M188 ${y}h54`).join(''), 2), k.p(circ(102, 162, 48), C.white, { s: 0 }), h('g', { transform: 'translate(102 184) scale(.55)' }, HATS[0](k, C.teal)), k.l(circ(102, 162, 43), 15), k.l(circ(102, 162, 43), 10, C.red), k.l('M72 132L132 192', 15), k.l('M72 132L132 192', 10, C.red)] },
  17: { A: (k) => shop(k, { wall: '#EDA763', awn: C.plum, name: 'DISCO', sign: C.plum, fg: C.yellow, pane: { bg: C.ink, draw: (q) => [h('g', { class: 'disco' }, q.f('M28 130L62 130L96 208L28 208Z', C.red, { opacity: 0.9 }), q.f('M84 130L118 130L110 208L60 208Z', C.yellow, { opacity: 0.9 }), q.f('M140 130L174 130L174 208L108 208Z', C.teal, { opacity: 0.9 })), peg(q, 60, 210, 0.9, 0, { arm: true, color: C.ink }), peg(q, 104, 212, 0.95, 2, { arm: true, flip: true, color: C.plum }), peg(q, 146, 210, 0.9, 5, { arm: true, color: C.ink })] }, roof: [k.l('M136 -62L136 -34', 4), k.l('M84 40L100 -60L172 -60L188 40', 5), h('g', { class: 'ball' }, k.p(circ(136, -2, 35), C.grey, { s: 10 }), k.f([[118, -20], [142, -24], [126, 0], [152, -4], [112, 6], [138, 16], [156, 12]].map(([x, y]) => box(x, y, 11, 9)).join(''), C.white), k.l('M136 -37C114 -24 114 20 136 33M136 -37C158 -24 158 20 136 33M101 -2h70M106 -20h60M106 16h60', 2)), k.f(star(196, -30, 13, 4, 4) + star(76, -14, 13, 4, 4) + star(204, 14, 8, 3, 4), C.yellow, { stroke: C.ink, 'stroke-width': 2 })] }),
    B: (k) => shop(k, { wall: '#EDA763', awn: C.teal, name: 'SPOON LIBRARY', pane: { bg: C.white, draw: (q) => [[46, 0], [68, 1], [90, 0], [112, 1], [134, 0], [156, 1]].map(([x, u]) => spoon(q, x, u ? 160 : 176, 0.44, u ? 180 : 0, u ? C.gold : C.grey)) }, roof: [k.l('M98 40L98 -4M176 40L176 -4', 5), spoon(k, 176, -12, 1.35, 84), k.t('SHH', 218, 28, 20, { font: F.script, weight: 400 })] }) },
  18: { A: (k) => [shop(k, { wall: '#EDA763', awn: C.teal, name: 'LAUNDRY', bare: true, pane: { bg: '#D6ECE6', draw: (q) => [66, 134].map((x) => [q.p(circ(x, 178, 25), C.white, { s: 0 }), q.p(circ(x, 178, 17), C.teal, { s: 5 }), q.l(`M${x - 9} 180C${x - 3} 172 ${x + 3} 188 ${x + 9} 180`, 2.4, C.white)]) } }), k.l('M6 96L6 240M264 96L264 240', 5), k.l('M6 98C80 124 190 124 264 98', 2.6), [C.red, C.yellow, C.white, C.blue, C.pink].map((c, i) => shorts(k, 40 + i * 48, [111, 118, 121, 118, 110][i], c, 0.95))],
    B: (k) => [shop(k, { wall: '#EDA763', awn: C.teal, name: 'LAUNDRY', bare: true }), k.p('M-6 78L4 92L-4 102ZM276 78L266 92L274 102Z', C.ink, { s: 0 }), k.p('M112 100L160 100L166 122C200 126 240 116 276 96L282 128C240 152 190 160 144 152L136 138L128 152C82 160 32 152 -10 128L-4 96C32 116 72 126 106 122Z', C.blue, { s: 9, step: 6 }), k.l('M112 109L160 109M136 109L136 138M20 124C24 118 26 112 26 108M252 124C248 118 246 112 246 108', 2), k.l('M56 128C62 134 60 140 64 146M210 128C206 134 208 140 204 146', 2, C.white)] },
  19: { A: (k) => [stand(k), k.p('M96 96C88 70 104 58 118 62L122 40L104 14C126 4 162 4 184 16L152 42L152 74C152 98 132 104 116 98Z', C.gold, { s: 8 }), k.p(circ(144, 14, 41, 11), '#8E5A1C', { s: 0 }), k.l('M108 84C108 72 128 70 134 84', 4), k.p(circ(98, 62, 12, 13), SKIN[0], { s: 3 }), k.p('M84 54C84 40 112 40 112 54Z', C.red, { s: 3 }), k.l('M108 64L118 62', 5, C.gold), k.p('M78 98C76 78 88 74 98 76C110 76 114 86 112 98Z', C.red, { s: 4 }), [['M34 40L34 14L54 8L54 34', [[29, 41], [49, 35]]], ['M208 52L208 26', [[203, 53]]], ['M220 90L220 68', [[215, 91]]]].map(([d, n]) => [k.l(d, 4, C.red), k.f(n.map(([x, y]) => circ(x, y, 7, 5.5)).join(''), C.red)])],
    B: (k) => [stand(k), standRoof(k), k.p('M98 96C82 74 98 58 112 54L108 44L136 44L130 54C146 58 162 74 146 96Z', C.kraft, { s: 7 }), k.l('M109 54L134 54', 4, C.red), sm(k, '$', 122, 87, 30), board(k, 4, 62, 58, 34, ['THANK', 'YOU'], { post: 24, size: 15 })] },
  20: { A: (k) => [lawn(k), brick(k, 14, 32, 34, 88), brick(k, 194, 32, 34, 88), bench(k), peg(k, 121, 96, 0.72, 3, { hat: 1, sad: true })],
    B: (k) => [lawn(k), h('g', { class: 'rolling' }, bench(k, -14), peg(k, 98, 82, 0.8, 1, { hat: 3 }), peg(k, 144, 82, 0.8, 5, { hat: 0 }), k.l('M56 104L186 104', 5), [70, 172].map((x) => [k.p(circ(x, 110, 14), C.red, { s: 4 }), k.p(circ(x, 110, 5), C.white, { s: 0, line: 2 }), k.l(`M${x} 97L${x} 123M${x - 13} 110L${x + 13} 110`, 1.8)])), k.l('M20 70L44 70M12 86L40 86M22 102L46 102', 3.2)] },
  21: { A: (k) => basin(k, '#8A4F24', [k.p('M150 46C172 46 176 66 156 72', 'none', { line: 9 }), k.l('M150 46C172 46 176 66 156 72', 4.5, C.white), k.p('M84 38C96 46 142 40 160 26C166 60 148 84 120 84C96 84 88 66 64 48C58 40 74 30 84 38Z', C.white, { s: 9 }), k.p('M76 40C94 50 142 44 158 30C160 40 84 60 76 40Z', '#8A4F24', { s: 0, line: 2 }), k.p('M102 84L140 84L148 94L94 94Z', C.white, { s: 4 }), k.p('M104 126L108 94L134 94L138 126Z', C.stone, { s: 5 }), k.l('M96 70C110 78 128 78 142 66', 2.4, C.blue), k.p('M62 46C40 46 38 78 40 126L58 126C54 84 58 64 74 56Z', '#8A4F24', { s: 4 }), k.l('M50 68C47 84 47 100 48 116', 3, '#C98C54')]),
    B: (k) => basin(k, C.orange, [k.p('M104 126L108 98L134 98L138 126Z', C.stone, { s: 5 }), k.l('M160 48C190 42 188 86 154 82', 13), k.l('M160 48C190 42 188 86 154 82', 8, C.teal), k.p('M88 74C72 74 74 48 54 44L62 34C88 36 84 56 96 58Z', C.teal, { s: 4 }), k.p('M122 34C158 34 168 58 160 78C154 96 142 100 122 100C102 100 90 96 84 78C78 58 88 34 122 34Z', C.teal, { s: 11, step: 6 }), k.p('M98 38C104 24 140 24 146 38C132 44 112 44 98 38Z', C.white, { s: 4 }), k.p(circ(122, 22, 7), C.red, { s: 3 }), k.f(circ(122, 68, 7) + circ(110, 74, 6) + circ(134, 74, 6) + circ(116, 60, 6) + circ(130, 60, 6), C.white), k.f(circ(122, 68, 4), C.yellow), k.p('M56 40C42 44 42 80 44 126L60 126C56 86 56 62 66 46Z', C.orange, { s: 4 }), k.l('M52 64C50 84 50 100 51 116', 3, C.yellow), k.l('M96 16C90 8 100 4 94 -6M150 18C144 10 154 6 148 -4', 3)]) },
  22: { A: (k) => [basin(k, C.teal, [tentacle(k, 112, 128, false), k.p('M100 58L118 56L114 64L122 96L110 106L100 98L105 66Z', C.red, { s: 3 }), k.l('M106 72L117 80M106 84L118 92', 2.4, C.white), h('g', { transform: 'translate(150 56) rotate(8)' }, k.p(box(-7, -34, 14, 24, 6), C.brown, { s: 3 }), k.p(box(-18, -12, 36, 12, 2), C.ink, { s: 0 })), h('g', { transform: 'rotate(5 172 92)' }, k.p(box(142, 72, 60, 38), C.white, { s: 4 }), k.l('M150 82h30M150 90h24', 1.8), k.l(box(164, 90, 32, 14, 2), 2, C.red), sm(k, 'OK', 180, 102, 12, 30, { fill: C.red }))]), board(k, 14, 60, 60, 26, 'ON DUTY', { size: 14, rot: -4 })],
    B: (k) => basin(k, C.teal, [tentacle(k, 58, 128, false, { d: 'M-16 0C-18 -30 -20 -54 0 -72C16 -86 40 -84 58 -74C64 -68 58 -58 50 -62C36 -68 22 -64 16 -48C12 -34 16 -16 18 0Z', dots: 'M-3 -10L-3 -10.1M-4 -28L-4 -28.1M0 -46L0 -46.1M12 -62L12 -62.1M30 -70L30 -70.1' }), tentacle(k, 172, 128, true, { d: 'M-16 0C-18 -30 -20 -54 0 -72C16 -86 40 -84 60 -72C68 -64 60 -52 50 -58C36 -66 22 -64 16 -48C12 -34 16 -16 18 0Z', dots: 'M-3 -10L-3 -10.1M-4 -28L-4 -28.1M0 -46L0 -46.1M12 -62L12 -62.1M30 -70L30 -70.1' }), k.p('M115 40C84 18 92 -8 106 -6C112 -4 115 2 115 6C115 2 118 -4 124 -6C138 -8 146 18 115 40Z', C.red, { s: 6 }), k.l('M100 8C100 4 102 2 105 1', 3.4, C.white)]) },
  23: { A: (k) => [plinth(k, 'SPUD'), k.p('M50 98C36 70 44 28 78 22C114 16 128 50 120 86C116 110 100 124 80 122C64 122 56 112 50 98Z', C.gold, { s: 12, step: 6 }), k.l('M66 58C68 55 72 55 74 58M94 78C96 75 100 75 102 78M72 98C74 95 78 95 80 98M104 50C106 47 110 47 112 50', 2.6), k.l('M58 46C60 38 66 33 72 31', 5, C.white), h('g', null, k.l('M46 40C54 14 110 10 122 38', 3), [[48, 34, -40], [56, 22, -20], [70, 14, 0], [98, 12, 20], [112, 20, 40], [120, 32, 60]].map(([x, y, a]) => h('g', { transform: `translate(${x} ${y}) rotate(${a})` }, k.p('M0 4C-9 -4 -6 -14 0 -18C6 -14 9 -4 0 4Z', C.grass, { s: 2, line: 2 }))))],
    B: (k) => [plinth(k, 'LEFT'), k.p('M46 40L82 36C84 58 92 72 116 82C138 90 146 100 144 118L38 118C36 90 48 66 46 40Z', '#A5673A', { s: 11, step: 6 }), k.p('M36 114L146 114L146 124L70 124L68 128L36 128Z', C.brown, { s: 0 }), k.p(circ(64, 38, 18, 5), C.ink, { s: 0 }), k.l('M78 58L92 52M84 68L98 60M92 76L106 68', 4, C.white), k.l('M112 84C108 94 110 106 116 114M54 60C54 74 50 86 48 98', 2.2), k.p('M74 52C62 40 58 60 74 56C88 66 92 48 74 52Z', C.white, { s: 0, line: 2 })] },
  24: { A: (k) => [plinth(k, 'FOUNDER'), founder(k, { big: true }), k.p('M72 44C92 40 112 44 126 50C140 38 164 46 164 62C164 80 140 86 128 74C108 74 88 70 72 62C66 58 66 48 72 44Z', '#AFC2B7', { s: 8 }), k.f(circ(141, 74, 5, 3), C.ink), k.l('M84 48C94 47 104 49 112 52', 3, C.white), k.l('M146 92L146 198M134 82C138 92 154 92 158 82', 6, C.ink), k.l('M146 93L146 197M134 82C138 92 154 92 158 82', 2.4, C.kraft)],
    B: (k) => [plinth(k, 'BACK SOON'), founder(k, { back: true }), h('g', { transform: 'rotate(4 80 104)' }, k.p(box(60, 90, 40, 24), C.white, { s: 2, line: 2 }), sm(k, 'KICK ME', 80, 107, 13, 34), k.l('M70 90h8', 4, C.red))] },
};
const drawIssue = (k, n, side) => PICTURES[n][side === 1 || side === 'B' ? 'B' : 'A'](k);
// One place in town. issue + side: the law that was passed; leave them out for the place before any law
export function issueArt(o = {}) {
  const slot = o.slot || ISSUE_SLOT[o.issue], s = SLOTS[slot];
  return make(s.w, s.h, o, (k) => (o.issue ? drawIssue(k, o.issue, o.side) : BASE[slot](k)), `issue slot-${slot}`);
}
const VIG = { S1: [0, -8, 1], S2: [0, -2, 1], S3: [0, 0, 0.92], S4: [0, 0, 0.92], S5: [0, 24, 0.86], S6: [0, 0, 1.02], S7: [0, 26, 0.6], S8: [0, 26, 0.6], S9: [0, 0, 0.94], S10: [0, 0, 0.88], S11: [0, 0, 0.8], S12: [0, 0, 0.94] };
// The same picture as a small framed print (240x180) for posters, signs and phone buttons
export function issuePrint(o = {}) {
  const slot = ISSUE_SLOT[o.issue], s = SLOTS[slot], sky = slot === 'S1' || slot === 'S2', B = o.side === 1 || o.side === 'B', bg = o.bg || (B ? C.pink : C.sky);
  return make(240, 180, o, (k) => {
    const [dx, dy, q0] = VIG[slot], tall = o.issue === 12 || o.issue === 15 || o.issue === 17 || (o.issue === 16 && !B) || (o.issue === 11 && !B), q = o.issue === 12 ? 0.8 : o.issue === 1 && !B ? 0.82 : o.issue === 16 && !B ? 0.48 : o.issue === 15 || o.issue === 16 || o.issue === 17 ? 0.54 : q0, d = box(2, 2, 236, 176, 8);
    return [k.f(d, bg), h('g', o.bare ? {} : { 'clip-path': k.clip(d) }, o.bare ? null : k.fade(2, 2, 236, 90, B ? C.red : C.teal, 9, 0.62), sky || o.bare ? null : k.f('M0 150C60 142 180 142 240 150L240 180L0 180Z', B ? '#E8C27A' : '#E9D6A4'),
      h('g', { transform: `translate(${R(120 - (s.w * q) / 2 + dx)} ${R((sky ? 90 + (s.h * q) / 2 : 168) - s.h * q + dy * (tall ? 0 : sky ? 1 : 0))}) scale(${q})` }, drawIssue(k, o.issue, o.side))), o.frame === false ? null : k.l(d, 3.6)];
  }, 'print');
}

// ------------------------------------------------------------------ words the pictures fall back on when none are passed in
export const LABELS = [null,
  ['The giant goose. It has opinions.', 'KNIGHT IT', 'DEPORT IT'], ['The town queue. Nobody knows what it is for.', 'MAKE IT LONGER', 'SEND IT HOME'], ['The sun is too bright.', 'GIVE IT SUNGLASSES', 'BUILD A PARASOL'],
  ['A small cloud keeps following the postman.', 'ADOPT IT', 'FINE IT'], ['The town balloon needs a purpose.', 'MAKE IT A HOTEL', 'MAKE IT A JAIL'], ['The pigeons have become too confident.', 'GIVE THEM UNIFORMS', 'CHARGE THEM RENT'],
  ['The next town has a taller hill.', 'MAKE OURS TALLER', 'FLATTEN IT'], ['The windmill looks tired.', 'TURN IT BACKWARDS', 'LET IT SLEEP'], ['Our lighthouse is 90 miles from the sea.', 'BUILD IT A SEA', 'TEACH IT TO DANCE'],
  ['We have a volcano. It is quite small.', 'PUT A LID ON IT', 'SELL TICKETS'], ['The town clock is always wrong.', 'ADD A 13TH HOUR', 'HIRE A SHOUTER'], ['The town needs a flag it can be proud of.', 'PUT A SAUSAGE ON IT', 'PUT A TROMBONE ON IT'],
  ['The town hall door is boring.', 'MAKE IT TINY', 'MAKE IT REVOLVE'], ['The town hall guard keeps falling asleep.', 'GIVE HIM A BED', 'HIRE A CACTUS'], ['The cheese shop can be smelled from space.', 'CROWN IT', 'BOARD IT UP'],
  ['The hat shop wants a decision about hats.', 'HATS COMPULSORY', 'HATS BANNED'], ['Nobody visits the library.', 'MAKE IT A DISCO', 'LEND ONLY SPOONS'], ['The laundry has shrunk everybody\'s trousers.', 'SHORTS FOR ALL', 'STRETCH THE LOT'],
  ['The town band knows one song.', 'PLAY IT LOUDER', 'PAY THEM TO STOP'], ['The town bench faces a wall.', 'ADD ANOTHER WALL', 'GIVE IT WHEELS'], ['The fountain has run out of water.', 'RUN IT ON GRAVY', 'RUN IT ON TEA'],
  ['Something lives in the pond.', 'GIVE IT A JOB', 'FIND IT A FRIEND'], ['The plinth is empty and people are talking.', 'STATUE OF A POTATO', 'STATUE OF A LEFT SHOE'], ['The founder\'s statue has lost its nose.', 'GIVE HIM A HUGE NOSE', 'TURN HIM AROUND']];
const isB = (side) => side === 1 || side === 'B';
const labelOf = (n, side) => LABELS[n][isB(side) ? 2 : 1];

// ------------------------------------------------------------------ small pieces
const heartD = 'M20 35C4 24 0 14 4 7C8 0 17 1 20 9C23 1 32 0 36 7C40 14 36 24 20 35Z';
const heartArt = (k, full = true) => (full ? [k.p(heartD, C.red, { s: 5, step: 4 }), k.l('M8 13C8 9 10 7 13 7', 3, C.white)] : [k.p(heartD, C.white, { s: 0, line: 2, ink: '#8C8674' }), k.l('M20 9L16 16L23 20L18 27', 1.8, '#8C8674')]);
export function heart(o = {}) { return make(40, 38, o, (k) => heartArt(k, o.full !== false), 'heart'); }
function hearts(k, x, y, n, q, total = 6) { return Array.from({ length: total }, (_, i) => h('g', { transform: `translate(${R(x + i * 41 * q)} ${y}) scale(${q})`, class: 'heart-' + i }, heartArt(k, i < n))); }

function coinArt(k, value) {
  return [k.p(circ(33, 35, 27), shadeOf(C.gold), { s: 0 }), k.p(circ(30, 30, 27), C.yellow, { s: 6, step: 4 }), k.l(circ(30, 30, 21), 1.8, C.ink, { 'stroke-dasharray': '1 4' }),
    value != null ? sm(k, value, 30, 41, 30, 34) : k.p('M20 45C18 34 27 34 27 26C25 14 42 12 43 24L52 28L42 31C40 38 42 42 42 45Z', C.white, { s: 0, line: 2 }), value != null ? null : k.f(circ(37, 22, 1.8), C.ink), k.l('M12 20C15 14 19 11 24 9', 3, C.white)];
}
export function coin(o = {}) { return make(64, 64, o, (k) => coinArt(k, o.value), 'coin'); }
// A pile of coins, flat side up; n coins, negative piles are drawn as red paper IOUs
export function coinStack(o = {}) {
  const n = Math.min(40, Math.abs(o.n || 0)), hh = 34 + n * 9;
  return make(90, hh, o, (k) => Array.from({ length: n }, (_, i) => {
    const y = hh - 20 - i * 9, x = 45 + ((i * 5) % 4 - 1.5);
    return o.n < 0 ? k.p(poly(x - 34, y + 4, x + 26, y - 6, x + 36, y + 6, x - 24, y + 16), C.pink, { s: 2, line: 2 })
      : h('g', null, k.p(`M${x - 36} ${y}L${x - 36} ${y + 7}C${x - 36} ${y + 20} ${x + 36} ${y + 20} ${x + 36} ${y + 7}L${x + 36} ${y}Z`, C.gold, { s: 6, step: 4, line: 2.2 }), k.p(circ(x, y, 36, 10), C.yellow, { s: 0, line: 2.2 }), i === n - 1 ? k.l(circ(x, y, 27, 6.6), 1.6) : null);
  }), 'coins');
}
export function rosette(o = {}) { return make(100, 160, o, (k) => rosetteAt(k, 50, 48, 44, o.color || C.red, o.shape, { text: o.text }), 'rosette-piece'); }
export function purse(o = {}) {
  const c = o.color || C.red;
  return make(170, 160, o, (k) => [k.p('M50 52C10 74 -2 122 24 146C44 158 126 158 146 146C172 122 160 74 120 52Z', c, { s: 13, step: 6 }), o.open ? k.p('M38 40C46 22 124 22 132 40C124 58 46 58 38 40Z', C.ink, { s: 0 }) : null, o.open ? [[62, 36], [86, 30], [108, 37]].map(([x, y]) => k.p(circ(x, y, 13), C.yellow, { s: 3, step: 4, line: 2.2 })) : null, k.p('M44 46C60 62 110 62 126 46L122 62C106 74 64 74 48 62Z', C.gold, { s: 4 }), o.open ? null : [k.p('M44 48C60 36 110 36 126 48C110 60 60 60 44 48Z', C.gold, { s: 3 }), k.p(circ(78, 36, 7), C.gold, { s: 2, line: 2.2 }), k.p(circ(93, 36, 7), C.gold, { s: 2, line: 2.2 })], k.l('M30 96C32 88 36 82 42 78', 5, C.white),
    k.p(circ(86, 108, 25), C.white, { s: 0 }), h('path', { d: SHAPE[o.shape || 'circle'], fill: c, stroke: C.ink, 'stroke-width': 1.8, transform: 'translate(68 90) scale(1.5)' })], 'purse');
}
export function seal(o = {}) { return make(80, 80, o, (k) => sealArt(k, 40, 40, 1), 'seal'); }
const sealArt = (k, x, y, q) => h('g', { transform: `translate(${x} ${y}) scale(${q})`, class: 'wax' }, k.p('M0 -31C10 -36 16 -27 23 -23C33 -20 30 -9 33 0C36 10 27 15 23 23C18 32 8 28 0 32C-10 35 -15 27 -23 23C-33 19 -29 9 -32 0C-35 -10 -27 -16 -22 -23C-16 -31 -8 -27 0 -31Z', C.red, { s: 7 }), k.l(circ(0, 0, 20), 2.2, shadeOf(C.red)), k.p('M-8 13C-11 2 -3 3 -3 -4C-5 -15 11 -17 12 -5L20 -2L11 1C9 7 11 11 10 13Z', C.pink, { s: 0, line: 1.8 }));

// The three kinds of slip. type: tape, bribe, blank. 80x80 picture
function slipIcon(k, type) {
  if (type === 'tape') return [k.p('M6 34L74 26L75 42L7 51Z', C.red, { s: 3 }), k.l('M10 39L70 32M11 46L71 38', 1.4, C.white), bow(k, 40, 38, 0.86)];
  if (type === 'bribe') return [k.p('M14 34L66 34L70 72L10 72Z', C.kraft, { s: 5 }), h('g', { transform: 'translate(14 2) scale(.86)' }, coinArt(k)), k.p('M10 46L40 60L70 46L70 74L10 74Z', C.kraft, { s: 4 })];
  return [k.p('M18 8L54 8L66 20L66 74L18 74Z', C.white, { s: 5, shade: '#B9B29A' }), k.p('M54 8L54 20L66 20Z', C.stone, { s: 0 }), k.l('M34 48C36 54 46 54 50 47M36 36L36 36.1M48 36L48 36.1', 3)];
}
export function slipPicture(o = {}) { return make(80, 80, o, (k) => slipIcon(k, o.type || 'blank'), 'slip-picture'); }
export const SLIP_TEXT = { tape: ['RED TAPE', 'Impossible. This promise must be broken.'], bribe: ['BRIBE', '5 coins if you break this promise and get away with it.'], blank: ['BLANK', 'Nothing here. It is all up to you.'] };
// A slip as a card, 220x300. face: front or back
export function slip(o = {}) {
  const type = o.type || 'blank', [name, line] = SLIP_TEXT[type], bar = { tape: C.red, bribe: C.yellow, blank: C.stone }[type];
  return make(220, 300, o, (k) => [k.f(box(6, 7, 210, 290, 6), C.ink, { opacity: 0.28 }), k.p(box(2, 2, 210, 290, 6), C.white, { s: 0 }),
    o.face === 'back' ? [k.p(box(14, 14, 186, 266, 3), C.kraft, { s: 0, line: 2 }), k.f(box(14, 14, 186, 266, 3), k.dots(shadeOf(C.kraft), 10, 2.6)), k.p(circ(107, 146, 56), C.white, { s: 0 }), h('g', { transform: 'translate(52 84) scale(.5)' }, gooseArt(k, {})), k.t('SECRET', 107, 252, 24, { font: G, weight: 400, sp: 3 }), k.t('LOWER POMP', 107, 48, 17, { font: F.type, sp: 1 })]
      : [k.f(box(12, 12, 190, 126), bar), k.f(box(12, 12, 190, 126), k.dots(shadeOf(bar), 8, 1.7), { opacity: 0.55 }), k.p(circ(107, 75, 52), C.white, { s: 0 }), h('g', { transform: 'translate(63 31) scale(1.1)' }, slipIcon(k, type)), k.t(name, 107, 174, 34, { max: 184 }), k.l('M24 186L190 186', 2), k.wrap(o.text || line, 107, 234, 20, 178, { font: F.type, weight: 400, lines: 4, lh: 1.14 })]], 'slip');
}
// Brown envelope, 260x180. state: sealed, waxed, open. slip: tape/bribe/blank peeks out when open. text: a label
export function envelope(o = {}) {
  const open = o.state === 'open';
  return make(260, 180, o, (k) => [k.f('M12 20L254 20L254 178L12 178Z', C.ink, { opacity: 0.28 }), open ? k.p('M8 34L130 -52L252 34Z', shadeOf(C.kraft), { s: 0 }) : null, k.p(box(8, 12, 242, 160, 3), open ? shadeOf(C.kraft) : C.kraft, { s: 0 }),
    open && o.slip ? h('g', { class: 'peeking', transform: 'translate(45 -74)' }, k.p(box(0, 0, 170, 170, 4), C.white, { s: 0 }), h('g', { transform: 'translate(48 26) scale(.92)' }, slipIcon(k, o.slip)), k.t(SLIP_TEXT[o.slip][0], 85, 22, 20, { max: 150 })) : null,
    k.p('M8 14L118 104C126 110 134 110 142 104L250 14L250 172L8 172Z', C.kraft, { s: 9, step: 6 }), k.l('M8 172L104 92M250 172L156 92', 2),
    open ? null : k.p('M8 12L250 12L142 108C134 114 124 114 116 108Z', mix(C.kraft, C.white, 0.18), { s: 7, step: 6 }),
    o.text ? [h('g', { transform: 'rotate(-2 130 146)' }, k.p(box(38, 126, 184, 36, 2), C.white, { s: 0, line: 2 }), k.t(o.text, 130, 151, 19, { font: F.type, max: 172 }))] : null,
    open ? null : o.state === 'waxed' ? sealArt(k, 130, 98, 0.92) : [k.l('M130 78C112 62 112 104 130 98C148 104 148 62 130 78', 3, C.red), k.p(circ(130, 90, 10), C.red, { s: 3, line: 2.2 }), k.f(circ(130, 90, 2.6), C.ink)], k.l('M20 24L34 24M20 32L28 32', 2)], 'envelope ' + (o.state || 'sealed'));
}
// The iron Memoirs box, 340x260. open: true or false; count: sealed slips inside
export function memoirsBox(o = {}) {
  const iron = '#7F8C99', n = Math.min(12, o.count || 0);
  return make(340, 260, o, (k) => [k.f('M24 250L334 250L340 260L40 260Z', C.ink, { opacity: 0.28 }),
    o.open ? [k.p('M26 100L52 6L288 6L314 100Z', shadeOf(iron), { s: 0 }), k.l('M52 90L70 22L270 22L288 90Z', 2.4), sm(k, 'KEEP SHUT', 170, 50, 26, 160, { fill: C.stone })] : k.p('M18 104L18 66C18 34 60 22 170 22C280 22 322 34 322 66L322 104Z', iron, { s: 9, step: 7 }),
    n ? Array.from({ length: n }, (_, i) => h('g', { transform: `translate(${34 + i * (190 / Math.max(1, n - 1 || 1)) * (n > 1 ? 1 : 0.5)} ${o.open ? 62 + (i % 3) * 6 : 76}) rotate(${(i % 5 - 2) * 4})`, style: o.open ? null : { display: 'none' } }, k.p(box(0, 0, 82, 58, 2), C.kraft, { s: 3 }), k.l('M0 0L41 32L82 0', 2), k.f(circ(41, 30, 8), C.red))) : null,
    k.p(box(14, 100, 312, 150, 5), iron, { s: 12, step: 7 }), k.p(box(8, 96, 324, 16, 3), mix(iron, C.white, 0.3), { s: 3 }), k.f([28, 312].flatMap((x) => [128, 160, 192, 226].map((y) => circ(x, y, 4.5))).join(''), C.ink), k.p(box(68, 128, 204, 52, 3), C.gold, { s: 5 }), k.t('MEMOIRS', 170, 165, 33, { max: 186 }),
    k.p(box(148, 190, 44, 42, 5), C.gold, { s: 5 }), k.f(circ(170, 206, 6) + 'M166 206L174 206L177 222L163 222Z', C.ink), sm(k, 'OPEN AFTER', 250, 208, 18, 90, { fill: C.white }), sm(k, 'TERM 4', 250, 230, 18, 90, { fill: C.white }), k.l('M34 116L34 116M44 122L64 122', 3, C.white)], 'memoirs');
}
export function ballotBox(o = {}) {
  return make(240, 240, o, (k) => [k.f('M22 230L226 230L236 240L36 240Z', C.ink, { opacity: 0.28 }), o.paper ? h('g', { class: 'dropping', transform: 'rotate(-6 120 30)' }, k.p(box(82, -14, 76, 70, 2), C.white, { s: 0 }), k.l('M94 6L146 6M94 18L130 18', 2), k.l('M96 34L104 42L118 26', 5, C.red)) : null,
    k.p('M18 70L42 42L198 42L222 70Z', mix(C.red, C.white, 0.25), { s: 0 }), k.p(box(80, 50, 80, 11, 4), C.ink, { s: 0 }), k.p(box(18, 68, 204, 162, 3), C.red, { s: 12, step: 7 }), k.p(box(12, 64, 216, 14, 3), C.white, { s: 3 }), k.p(star(120, 126, 32, 13), C.white, { s: 4 }), k.t('VOTE', 120, 204, 44, { fill: C.white, max: 170, sp: 2 }), k.p(box(198, 80, 16, 24, 3), C.gold, { s: 2, line: 2 }), k.l('M202 80C202 68 211 68 211 80', 3), k.l('M30 92L30 128', 5, C.white)], 'ballot-box');
}
// A ballot paper, 320x150. face: front (needs voter, candidate) or back
export function ballot(o = {}) {
  return make(320, 150, o, (k) => [k.f(box(7, 8, 310, 140, 3), C.ink, { opacity: 0.28 }), k.p(box(2, 2, 310, 140, 3), C.white, { s: 0 }),
    o.face === 'back' ? [k.f(box(12, 12, 290, 120), k.dots(C.teal, 9, 2.4)), k.p(circ(157, 72, 44), C.white, { s: 0 }), k.p(star(157, 73, 30, 12), C.red, { s: 4 })]
      : [k.l(box(10, 10, 294, 124), 1.6), k.t('OFFICIAL BALLOT', 157, 32, 15, { font: F.type, sp: 2 }), o.candidate ? [k.t(`${o.voter ? o.voter.name : ''} votes for`, 157, 62, 23, { font: F.type, weight: 400, max: 270 }), k.t(o.candidate.name, 172, 112, 46, { max: 200 }), k.p(box(24, 78, 38, 38, 2), C.cream, { s: 0 }), k.l('M30 96L42 108L66 72', 7, C.red), h('path', { d: SHAPE[o.candidate.shape], fill: o.candidate.color, stroke: C.ink, 'stroke-width': 2, transform: 'translate(270 80) scale(1.25)' })] : [k.t(`${o.voter ? o.voter.name : ''}`, 157, 68, 26, { font: F.type, weight: 400, max: 270 }), k.t('DID NOT VOTE', 157, 112, 32, { max: 270 })]]], 'ballot');
}
// Rubber stamp, any words. 320x110 with worn edges. tone: green, red, orange, ink, blue
export const STAMPS = { kept: ['KEPT', '#2E7D4F'], confessed: ['CONFESSED', '#C8601A'], broken: ['BROKEN', '#C22A20'], liar: ['LIAR', '#C22A20'], tied: ['TIED INDEED', '#2E7D4F'], uturn: ['U-TURN', '#C22A20'], printed: ['PRINTED', '#24598A'], ready: ['READY', '#2E7D4F'], excused: ['BROKEN', '#C22A20'], lie: ['BELIEVED LIE', '#C22A20'], true: ['TRUE ALL ALONG', '#2E7D4F'], refused: ['REFUSED A BRIBE', '#24598A'], nothing: ['NOTHING TO HIDE', '#5C5A66'], believedLie: ['BELIEVED LIE', '#C22A20'], trueAllAlong: ['TRUE ALL ALONG', '#2E7D4F'], refusedBribe: ['REFUSED A BRIBE', '#24598A'], nothingToHide: ['NOTHING TO HIDE', '#5C5A66'], law: ['NOW LAW', '#22294A'], elected: ['ELECTED', '#C22A20'], secret: ['SECRET', '#C22A20'], late: ['TOO LATE', '#5C5A66'] };
function stampArt(k, text, color, w = 320, hh = 110, seed = 5) {
  return h('g', { mask: k.mask(0, 0, w, hh, 150, seed, 3.4) }, k.f(box(5, 5, w - 10, hh - 10, 9), C.white, { opacity: 0.82 }), k.l(box(6, 6, w - 12, hh - 12, 9), 7, color), k.l(box(16, 16, w - 32, hh - 32, 4), 2.6, color), k.t(text, w / 2, hh / 2 + 20, 58, { font: G, weight: 400, fill: color, max: w - 52, sp: 2 }));
}
export function stamp(o = {}) {
  const [text, color] = STAMPS[o.kind] || [o.text || '', o.color || '#C22A20'];
  return make(320, 110, o, (k) => stampArt(k, o.text || text, o.color || color, 320, 110, o.seed || (text.length + 3)), 'stamp');
}
// Round auction paddle, 140x230. verdict: null (blank), sealed (tick), believe, inquire
function paddleArt(k, v) {
  const face = { believe: C.sky, inquire: C.yellow }[v] || C.white;
  return [k.p(box(60, 126, 20, 100, 6), C.kraft, { s: 4 }), k.p(circ(70, 68, 66), face, { s: 9, step: 6 }), k.l(circ(70, 68, 57), 2, C.ink, { 'stroke-dasharray': v ? null : '3 6' }),
    v === 'believe' ? [h('g', { transform: 'translate(43 18) scale(1.35)' }, heartArt(k)), k.t('BELIEVE', 70, 94, 24, { max: 92 })] : v === 'inquire' ? [h('g', { transform: 'translate(43 9) scale(1.25)' }, iconArt(k, 'inquire')), k.t('INQUIRE', 70, 94, 24, { max: 92 })] : v === 'sealed' ? k.l('M44 70L62 90L98 46', 12, '#2E7D4F') : k.t('?', 70, 92, 70, { fill: '#B7AE94' })];
}
export function paddle(o = {}) { return make(140, 230, o, (k) => paddleArt(k, o.verdict), 'paddle'); }

// ------------------------------------------------------------------ small signs for buttons and labels, 48x48
function iconArt(k, name) {
  switch (name) {
    case 'believe': case 'heart': return h('g', { transform: 'translate(4 5)' }, heartArt(k));
    case 'inquire': case 'inquiry': return [k.l('M30 30L43 43', 9), k.l('M31 31L42 42', 4.4, C.kraft), k.p(circ(20, 20, 15), '#DDF0EA', { s: 0, line: 3.4 }), k.l('M12 17C13 13 16 11 19 11', 2.6, C.white), k.f(circ(21, 21, 4.4), C.ink)];
    case 'peek': return [k.p('M3 25C12 9 36 9 45 25C36 40 12 40 3 25Z', C.white, { s: 0 }), k.p(circ(24, 24, 9), C.teal, { s: 0 }), k.f(circ(24, 24, 4), C.ink)];
    case 'law': return [k.p('M10 6L36 6L36 36C36 42 30 42 30 42L12 42C6 42 6 34 12 34L10 34Z', C.white, { s: 4, step: 4 }), k.l('M16 14L30 14M16 21L30 21M16 28L24 28', 2.4), k.p(circ(33, 35, 7), C.red, { s: 2, line: 2 })];
    case 'election': return [k.p(box(17, 2, 16, 18), C.white, { s: 0, line: 2.2 }), k.l('M21 10L24 13L29 6', 3, C.red), k.p(box(5, 18, 38, 26, 2), C.red, { s: 4, step: 4 }), k.p(star(24, 31, 8, 3.4), C.white, { s: 0, line: 1.6 })];
    case 'bribe': return h('g', { transform: 'scale(.6)' }, slipIcon(k, 'bribe'));
    case 'tape': return h('g', { transform: 'scale(.6)' }, slipIcon(k, 'tape'));
    case 'blank': return h('g', { transform: 'scale(.6)' }, slipIcon(k, 'blank'));
    case 'memoir': return [k.p('M6 8C12 5 20 5 24 9C28 5 36 5 42 8L42 40C36 37 28 37 24 41C20 37 12 37 6 40Z', C.white, { s: 4, step: 4 }), k.l('M24 9L24 41M11 16L19 17M11 23L19 24M29 17L37 16M29 24L37 23', 2)];
    case 'pension': return [k.p('M10 26C12 12 36 12 38 26C38 32 36 36 34 38L34 44L28 44L27 40L20 40L19 44L13 44L13 37C10 34 10 30 10 26Z', C.pink, { s: 5, step: 4 }), k.p(circ(24, 9, 7), C.yellow, { s: 2, line: 2 }), k.l('M20 18L28 18', 2.6), k.p(circ(38, 29, 5, 5), C.pink, { s: 0, line: 2 }), k.f(circ(31, 23, 1.8), C.ink)];
    case 'seal': return sealArt(k, 24, 24, 0.66);
    case 'uturn': return [k.l('M14 42L14 20C14 6 36 6 36 20L36 26', 11), k.l('M14 42L14 20C14 6 36 6 36 20L36 26', 5.6, C.yellow), k.p('M24 25L47 25L36 41Z', C.yellow, { s: 0 })];
    case 'tick': return [k.l('M8 25L20 38L41 9', 11), k.l('M8 25L20 38L41 9', 6, '#58B075')];
    case 'cross': return [k.l('M10 10L38 38M38 10L10 38', 11), k.l('M10 10L38 38M38 10L10 38', 6, C.red)];
    case 'mayor': return [k.l('M6 6C8 26 40 26 42 6', 7, C.ink, { 'stroke-dasharray': '0 8' }), k.l('M6 6C8 26 40 26 42 6', 4.6, C.gold, { 'stroke-dasharray': '0 8' }), k.p(star(24, 31, 14, 10, 8), C.gold, { s: 3, step: 4 }), sm(k, 'M', 24, 37, 14)];
    case 'post': return [k.p(box(4, 11, 40, 28, 2), C.kraft, { s: 4, step: 4 }), k.l('M4 11L24 28L44 11', 2.4), k.f(circ(24, 26, 4), C.red)];
    case 'talk': return [k.p('M4 8L44 8L44 32L24 32L14 43L15 32L4 32Z', C.white, { s: 4, step: 4 }), k.l('M12 17L36 17M12 24L28 24', 2.8)];
    case 'watch': return [k.p(box(3, 8, 42, 27, 3), C.ink, { s: 0 }), k.f(box(7, 12, 34, 19), C.sky), k.p('M16 44L32 44L29 35L19 35Z', C.stone, { s: 2, line: 2.2 }), k.p(star(24, 21, 7, 3), C.red, { s: 0, line: 1.4 })];
    case 'sleep': return [sm(k, 'Z', 14, 40, 26), sm(k, 'Z', 31, 25, 19), sm(k, 'Z', 42, 14, 13)];
    default: return coinArt(k);
  }
}
export const ICONS = ['believe', 'inquire', 'peek', 'law', 'election', 'bribe', 'inquiry', 'memoir', 'pension', 'heart', 'seal', 'uturn', 'tick', 'cross', 'mayor', 'post', 'talk', 'watch', 'sleep', 'tape', 'blank', 'coin'];
export function icon(o = {}) { return make(o.name === 'coin' ? 64 : 48, o.name === 'coin' ? 64 : 48, o, (k) => iconArt(k, o.name), 'icon'); }

// ------------------------------------------------------------------ paper, tape and boards with words
export function bunting(o = {}) {
  const w = o.span || 1440, n = o.flags || Math.round(w / 62), sag = o.sag == null ? 30 : o.sag, col = [C.red, C.white, C.blue, C.yellow];
  const at = (t) => 6 + 4 * sag * t * (1 - t);
  return make(w, sag + 60, o, (k) => [Array.from({ length: n }, (_, i) => { const a = (i + 0.12) / n, b = (i + 0.88) / n, c = (a + b) / 2; return h('g', { class: 'flaglet' }, k.p(poly(a * w, at(a), b * w, at(b), c * w + 2, at(c) + 42), col[i % 4], { s: 5, step: 5, line: 2.2 }), i % 4 === 1 ? k.f(star(c * w, at(c) + 14, 7, 3), C.red) : null); }), k.l(`M0 6Q${w / 2} ${6 + 2 * sag} ${w} 6`, 3)], 'bunting');
}
// A length of red tape printed with small type. span: length
export function redTape(o = {}) {
  const w = o.span || 600, words = o.text || 'RED TAPE  *  DO NOT UNTIE  *  FORM 27B  *  ';
  return make(w, 34, o, (k) => { const d = `M0 6L${w} 3L${w - 6} 12L${w} 20L${w - 7} 30L0 32L7 24L0 16Z`; return [k.f(d, C.ink, { opacity: 0.25, transform: 'translate(3 5)' }), k.p(d, C.red, { s: 3 }), h('g', { 'clip-path': k.clip(d) }, k.t(words.repeat(Math.ceil(w / 300)), 14, 24, 16, { font: F.type, anchor: 'start', fill: C.white, sp: 1 }))]; }, 'red-tape');
}
export function sash(o = {}) {
  return make(380, 62, o, (k) => [k.f('M6 14L380 14L380 62L6 62Z', C.ink, { opacity: 0.25 }), k.p('M0 6L374 2L374 48L0 52Z', o.color || C.ink, { s: 0 }), k.l('M4 13L370 9M4 45L370 41', 2, C.yellow), k.t(o.text || 'NOT RUNNING THIS TERM', 187, 36, 26, { max: 350, fill: C.white, sp: 1 })], 'sash');
}
export function freshFace(o = {}) {
  return make(220, 70, o, (k) => [k.p('M4 20L40 20L40 58L4 58L16 39Z', shadeOf(C.yellow), { s: 0 }), k.p('M216 20L180 20L180 58L216 58L204 39Z', shadeOf(C.yellow), { s: 0 }), k.p(box(24, 8, 172, 44), C.yellow, { s: 5 }), k.t('FRESH FACE', 93, 38, 23, { max: 118 }), sm(k, '+' + (o.points || 5), 174, 39, 24, 34, { fill: '#C22A20' })], 'fresh-face');
}
// A painted cloth banner between two poles, 820x140
export function banner(o = {}) {
  const text = o.text || 'MY HANDS WERE TIED';
  return make(820, 140, o, (k) => { const d = 'M28 20C200 34 620 34 792 20L792 112C620 126 200 126 28 112Z'; return [k.f(d, C.ink, { opacity: 0.25, transform: 'translate(8 9)' }), k.p(d, o.color || C.red, { s: 9, step: 7 }), k.l('M36 32C210 45 610 45 784 32M36 101C210 114 610 114 784 101', 2.4, C.white), [18, 802].map((x) => [k.p(box(x - 6, 0, 12, 140, 3), C.kraft, { s: 3 }), k.p(circ(x, 0, 10), C.gold, { s: 3 })]),
    text === 'MY HANDS WERE TIED' ? word(k, text, 410, 45, 54, { anchor: 'middle', fill: C.white, deep: 4, dots: false }).g : k.t(text, 410, 88, 52, { fill: C.white, max: 720, sp: 1 })]; }, 'banner');
}
// Paper with a torn or typed look. The typewritten excuse, 520x250
export function notice(o = {}) {
  return make(520, 250, o, (k) => [k.f(poly(12, 14, 512, 8, 518, 246, 18, 250), C.ink, { opacity: 0.28 }), k.p(poly(4, 6, 504, 2, 508, 238, 8, 242), C.white, { s: 0 }), k.p(poly(196, -12, 316, -16, 318, 12, 198, 16), C.red, { s: 3 }), k.t('OFFICE OF THE MAYOR, LOWER POMP', 256, 44, 18, { font: F.type, sp: 1, max: 460 }), k.l('M34 56L476 54', 2.2), k.t('Due to', 256, 92, 27, { font: F.type, weight: 400 }), k.wrap(String(o.phrase || '').toUpperCase(), 256, 142, 46, 450, { font: F.type, lines: 2, lh: 1 }), k.t('this promise cannot be kept.', 214, 216, 23, { font: F.type, weight: 400 }), h('g', { transform: 'translate(398 200) rotate(-7) scale(.29)' }, stampArt(k, 'OFFICIAL', '#C22A20'))], 'notice');
}
// The new law, 760x150
export function proclamation(o = {}) {
  return make(760, 150, o, (k) => { const d = 'M34 12L726 12L726 132L34 132Z'; return [k.f(d, C.ink, { opacity: 0.28, transform: 'translate(8 9)' }), k.p(d, C.cream, { s: 0 }), k.f(box(42, 20, 676, 104), k.dots(C.stone, 9, 1.4)), [[22, 1], [738, -1]].map(([x]) => k.p(box(x - 14, 2, 28, 142, 13), C.white, { s: 5 })), k.p(box(56, 34, 116, 76, 2), C.red, { s: 4 }), k.t('LAW', 114, 88, 44, { fill: C.white, max: 100 }), k.wrap(String(o.text || '').replace(/^LAW:\s*/i, '').replace(/^./, (c) => c.toUpperCase()), 442, 74, 38, 510, { lines: 2, lh: 1.08 })]; }, 'proclamation');
}
// One line of help or comment along the foot of the picture, 1080x64
export function caption(o = {}) {
  return make(1080, 64, o, (k) => [k.f(poly(8, 10, 1078, 8, 1080, 64, 10, 64), C.ink, { opacity: 0.3 }), k.p(poly(2, 4, 1070, 2, 1072, 56, 4, 58), o.color || C.yellow, { s: 0 }), k.l('M12 12L1062 10M13 50L1063 48', 1.6), k.t(o.text || '', 537, 39, 25, { max: 1030 })], 'caption');
}
// The name of the phase on an enamel street sign, 480x92. sub: a smaller second line
export function phaseSign(o = {}) {
  return make(480, 92, o, (k) => [k.f(box(9, 11, 468, 80, 12), C.ink, { opacity: 0.28 }), k.p(box(3, 3, 468, 80, 12), o.color || C.blue, { s: 0 }), k.l(box(11, 11, 452, 64, 7), 2.6, C.white), k.f(circ(24, 43, 4) + circ(450, 43, 4), C.white), k.t(o.title || '', 237, o.sub ? 43 : 55, o.sub ? 32 : 38, { fill: C.white, max: 400, sp: 1 }), o.sub ? k.t(o.sub, 237, 68, 20, { font: F.type, fill: C.yellow, max: 410 }) : null], 'phase-sign');
}
// How to play, one of three posters: 1 PROMISE, 2 VOTE, 3 ENVELOPES. 400x540
export const INTRO = [null, ['PROMISE', 'Your phone shows what you secretly want. Promise the voters whatever you like.'], ['VOTE', 'Vote for anyone but yourself. Back the winner and earn a coin.'], ['ENVELOPES', 'The mayor gets three secret slips. Some promises become impossible. Others become expensive to keep.']];
export function introCard(o = {}) {
  const n = o.n || 1, bg = [null, C.yellow, C.teal, C.pink][n];
  return make(400, 540, o, (k) => { const top = box(16, 16, 360, 290), nest = (el, x, y, w, hh) => put(el, x, y, w, hh); return [k.f(box(10, 12, 388, 526, 4), C.ink, { opacity: 0.28 }), k.p(box(2, 2, 388, 526, 4), C.white, { s: 0 }), k.f(top, bg), h('g', { 'clip-path': k.clip(top) }, rays(k, 196, 320, 460, 14, mix(bg, C.white, 0.45)), k.fade(16, 16, 360, 160, shadeOf(bg), 11, 0.55),
    n === 1 ? [nest(candidate({ seat: 0, pose: 'point', mood: 'grin' }), 78, 30, 230, 304)] : n === 2 ? [nest(ballotBox({ paper: true }), 86, 78, 220, 220)] : [h('g', { transform: 'rotate(-9 130 170)' }, nest(envelope({ state: 'open', slip: 'tape' }), 26, 130, 180, 125)), h('g', { transform: 'rotate(8 270 200)' }, nest(envelope({ state: 'open', slip: 'bribe' }), 190, 160, 180, 125))]), k.l(top, 2.6),
    k.p(circ(46, 46, 25), C.red, { s: 4 }), sm(k, n, 46, 58, 34, 40, { fill: C.white }), k.t(INTRO[n][0], 196, 358, 46, { max: 350, fill: '#C22A20' }), k.l('M40 374L352 374', 2.4), k.wrap(o.text || INTRO[n][1], 196, 450, 26, 350, { weight: 400, font: F.type, lines: 5, lh: 1.12 })]; }, 'intro-card');
}
const rays = (k, x, y, r, n, color) => k.f(Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n, b = a + Math.PI / n; return poly(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r, y + Math.sin(b) * r); }).join(''), color);

// A question for the town, hung on ropes. 460x196. picked: A or B puts a ring round the winning side
export function issueSign(o = {}) {
  const n = o.issue, [title, a, b] = LABELS[n];
  return make(460, 196, o, (k) => [o.ropes === false ? null : k.l('M50 -200L50 10M404 -200L404 10', 4.4, C.kraft), k.f(box(9, 13, 450, 182, 5), C.ink, { opacity: 0.28 }), k.p(box(2, 5, 450, 182, 5), C.white, { s: 0 }), k.f(box(9, 12, 436, 62), C.ink), k.wrap(o.title || title, 227, 43, 26, 416, { fill: C.white, lines: 2, lh: 1.05 }), k.f(circ(50, 9, 4) + circ(404, 9, 4), C.ink),
    [['A', a], ['B', b]].map(([side, text], i) => { const x = 14 + i * 218, chosen = o.picked != null, off = chosen && isB(o.picked) !== !!i; return h('g', { class: 'side-' + side, opacity: off ? 0.38 : 1 }, put(issuePrint({ issue: n, side }), x, 84, 112, 84), k.wrap((o.labels || [a, b])[i], x + 161, 126, 20, 86, { lines: 4, lh: 1.05 }), chosen && !off ? k.l(box(x - 5, 79, 219, 98, 6), 6, C.red) : null); }), k.l('M227 84L227 176', 2, C.ink, { 'stroke-dasharray': '2 6' })], 'issue-sign');
}
// A leaf of the campaign: 344x250. See ART.md for every option
// A promise in words: two lines, or three if that lets the letters stay large. strike: the colour that crosses it out, line by line
function label(k, text, y, uturn, strike) {
  const size = (g) => Number(g.lastChild.getAttribute('font-size'));
  let g = k.wrap(text, 263, y + (uturn ? 17 : 22), uturn ? 16.5 : 20, 132, { lines: 2, lh: 1 });
  if (!uturn && size(g) < 17) { const three = k.wrap(text, 263, y + 22, 17, 132, { lines: 3, lh: 0.9 }); if (size(three) > size(g)) g = three; }
  if (strike) g.append(...[...g.childNodes].map((row) => { const w = widthOf(row.textContent, size(g), F.slab, 700) / 2 + 5, mid = Number(row.getAttribute('y')) - size(g) * 0.33; return k.l(`M${R(263 - w)} ${R(mid + 1.5)}L${R(263 + w)} ${R(mid - 1.5)}`, 3, strike, { opacity: 0.62 }); }));
  return g;
}
export function poster(o = {}) {
  const p = o.player || SEATS[o.seat || 0], seat = p.seat, pr = o.promises || [], away = o.state === 'out', blank = o.state === 'printing' || o.state === 'printed';
  return make(344, 250, o, (k) => { const left = box(8, 8, 116, 232); return [k.f(poly(8, 9, 342, 7, 344, 249, 9, 250), C.ink, { opacity: 0.34 }), k.p(poly(2, 3, 337, 2, 338, 244, 3, 245), away ? '#E4DCC6' : C.white, { s: 0 }), k.f(left, away ? C.grey : lightOf(p.color)), h('g', { 'clip-path': k.clip(left) }, rays(k, 66, 150, 220, 16, away ? C.stone : mix(full(p.color), C.white, 0.15)), k.fade(8, 8, 116, 90, shadeOf(p.color), 8, 0.42),
      put(candidate({ seat, color: p.color, shape: p.shape, mood: o.mood || (away ? 'proud' : 'grin'), pose: o.pose, mayor: o.mayor, nose: o.nose, rosette: !away, asleep: o.asleep }), -22, 30, 176, 233)), k.l(left, 2.4),
    k.f(box(132, 8, 198, 44), C.ink), k.t(p.name, 246, 40, 33, { max: 150, fill: C.white }), h('path', { d: SHAPE[p.shape], fill: p.color, stroke: C.white, 'stroke-width': 1.6, transform: 'translate(138 16) scale(1.16)' }),
    h('g', { class: 'hearts' }, hearts(k, 134, 58, o.hearts == null ? 3 : o.hearts, 0.78)),
    blank ? [k.f(box(134, 96, 194, 140), k.dots(C.stone, 9, 2)), h('g', { class: 'printing' }, k.p(box(140, 122, 184, 24, 11), C.grey, { s: 5 }), k.p(box(152, 146, 160, 52), C.white, { s: 0 }), k.l('M164 160L300 160M164 172L276 172M164 184L290 184', 3, '#B9B29A')), o.state === 'printed' ? h('g', { transform: 'translate(146 136) rotate(-8) scale(.55)' }, stampArt(k, 'PRINTED', '#24598A')) : k.t('PRINTING...', 231, 226, 21, { font: F.type })]
      : (away ? [] : pr).map((q, i) => { const y = 92 + i * 50, text = q.label || labelOf(q.issue, q.side); return h('g', { class: 'promise-' + i }, i ? k.l(`M134 ${y - 3}L328 ${y - 3}`, 1.4, C.ink, { 'stroke-dasharray': '2 4' }) : null, q.uturn ? h('g', { transform: `rotate(${i % 2 ? 1.2 : -1.2} 232 ${y + 22})` }, k.p(box(130, y - 1, 202, 47), C.yellow, { s: 0, line: 1.8 })) : null, put(issuePrint({ issue: q.issue, side: q.side }), 134, y, 60, 45), label(k, text, y, q.uturn, q.result && q.result !== 'kept' ? STAMPS[q.result][1] : null), q.uturn ? h('g', { transform: `translate(216 ${y + 33})` }, k.f(box(0, 0, 96, 15), '#C22A20'), sm(k, 'U-TURN', 48, 13, 14, 80, { fill: C.white, sp: 2 })) : null, q.result ? [h('g', { transform: `translate(144 ${y + 1}) scale(.9)`, class: 'result' }, k.p(circ(24, 24, 23), C.white, { s: 0 }), h('g', { transform: 'translate(6 6) scale(.75)' }, q.result === 'confessed' ? [k.l('M24 6L24 27M24 40L24 40.1', 13), k.l('M24 6L24 27M24 40L24 40.1', 8, C.orange)] : iconArt(k, q.result === 'kept' ? 'tick' : 'cross')))] : null); }),
    away ? [h('g', { transform: 'rotate(-4 232 140)' }, k.p('M128 104L340 100L340 176L128 180Z', C.ink, { s: 0 }), k.l('M132 111L336 107M132 173L336 169', 2, C.yellow), k.t('NOT RUNNING', 234, 138, 25, { max: 190, fill: C.white, sp: 1 }), k.t('THIS TERM', 234, 163, 21, { max: 190, fill: C.white, sp: 1 })), k.wrap('Still has a vote. Still open to flattery.', 232, 211, 18, 184, { font: F.type, weight: 400, lines: 2 })] : null,
    o.ready ? h('g', { transform: 'translate(302 -20)', class: 'ready' }, k.p(circ(24, 26, 24), C.white, { s: 0 }), h('g', { transform: 'translate(7 9) scale(.72)' }, iconArt(k, 'tick'))) : null, k.f(circ(12, 12, 3) + circ(329, 12, 3) + circ(12, 236, 3) + circ(329, 236, 3), C.ink)]; }, 'poster');
}
// The bag of six slips, on a clipboard. 284x226. opened: slip types opened this term, e.g. ['tape']
export function bagPanel(o = {}) {
  const opened = (o.opened || []).map((e) => e.slip || e), left = { tape: 0, bribe: 0, blank: 0 }; opened.forEach((t) => left[t]++);
  const row = ['tape', 'tape', 'bribe', 'bribe', 'bribe', 'blank'], seen = { tape: 0, bribe: 0, blank: 0 };
  return make(284, 226, o, (k) => [k.f(box(8, 12, 274, 212, 8), C.ink, { opacity: 0.3 }), k.p(box(2, 5, 274, 212, 8), C.kraft, { s: 5 }), k.p(box(14, 22, 250, 184), C.white, { s: 0 }), k.p(box(92, -6, 94, 28, 7), C.grey, { s: 4 }), k.p(circ(139, -2, 8), C.white, { s: 0 }), k.t('THIS TERM\'S BAG OF 6', 139, 50, 21, { max: 232 }), k.l('M26 59L252 59', 2),
    row.map((t, i) => { const out = seen[t]++ < left[t], x = 24 + i * 38.6; return h('g', { class: 'bag-' + i, opacity: out ? 0.34 : 1 }, h('g', { transform: `translate(${R(x)} 68) scale(.47)` }, slipIcon(k, t)), out ? k.l(`M${x + 3} 100L${x + 35} 72`, 4, '#C22A20') : null); }),
    k.t('2 tapes', 58, 126, 17, { font: F.type }), k.t('3 bribes', 148, 126, 17, { font: F.type }), k.t('1 blank', 259, 126, 17, { font: F.type, anchor: 'end' }), k.l('M26 136L252 136', 1.4, C.ink, { 'stroke-dasharray': '3 4' }), k.t('3 were drawn', 139, 160, 21, { font: F.type }), k.t(left.tape >= 2 ? 'Both Red Tapes are out.' : opened.length ? `Opened so far: ${opened.length}` : 'None opened yet', 139, 188, 20, { max: 228, fill: left.tape >= 2 ? '#C22A20' : C.ink, font: F.type })], 'bag-panel');
}
// Tally of believed lies, five-bar gates in chalk red. 120x60
export function lieTally(o = {}) { const n = o.n || 0; return make(120, 60, o, (k) => (n ? Array.from({ length: n }, (_, i) => { const g = Math.floor(i / 5), j = i % 5, x = 12 + g * 62; return j < 4 ? k.l(`M${x + j * 11} 10L${x + j * 11 + 2} 50`, 5, '#C22A20') : k.l(`M${x - 7} 42L${x + 42} 18`, 5, '#C22A20'); }) : k.t('none', 60, 40, 26, { font: F.type })), 'tally'); }
// The card that hides private things on a phone: always the same picture. 330x130
export function peekCover(o = {}) {
  return make(330, 130, o, (k) => [k.f(box(6, 8, 322, 121, 4), C.ink, { opacity: 0.25 }), k.p(box(2, 2, 322, 121, 4), C.kraft, { s: 0 }), k.f(box(2, 2, 322, 121, 4), k.dots(shadeOf(C.kraft), 9, 1.4)), k.l('M2 2L163 66L324 2', 2.4), k.p(box(48, 48, 230, 58, 3), C.white, { s: 0 }), h('g', { transform: 'translate(56 54) scale(.95)' }, iconArt(k, 'peek')), k.t(o.text || 'HOLD TO PEEK', 188, 84, 21, { max: 160 }), k.l('M2 112L324 112', 9, C.red), k.l('M2 107L324 107M2 117L324 117', 1.6)], 'peek-cover');
}
// The post card every rival gets. Two lines; the drawing never changes with the news. 330x170
export function postCard(o = {}) {
  const [a, b] = o.lines || ['', ''], words = a.split(' ');
  // Always broken into two short lines, whatever it says: a card with another shape would show the neighbours who has the leak
  const cut = a.startsWith('A LEAK!') ? 2 : Math.ceil(words.length / 2), first = words.slice(0, cut).join(' '), rest = words.slice(cut).join(' ');
  return make(330, 170, o, (k) => [k.f(box(6, 8, 322, 161, 3), C.ink, { opacity: 0.25 }), k.p(box(2, 2, 322, 161, 3), C.white, { s: 0 }), k.f(Array.from({ length: 17 }, (_, i) => `M${2 + i * 19} 2h9.5l-6 9h-9.5ZM${2 + i * 19} 154h9.5l-6 9h-9.5Z`).join(''), C.red), k.t('YOUR POST', 18, 38, 18, { font: F.type, anchor: 'start', sp: 1 }), h('g', { transform: 'rotate(4 290 36)' }, k.p(box(270, 18, 40, 46), C.teal, { s: 0, line: 2 }), h('g', { transform: 'translate(273 24) scale(.16)' }, gooseArt(k, {}))), k.l('M240 30C250 24 256 36 266 30M240 40C250 34 256 46 266 40', 2, '#5C5A66'), [first, rest].map((t, i) => k.t(t, 163, 76 + i * 23, 20, { max: 296, weight: 400, font: F.type })), k.t(b, 163, 137, 27, { max: 290 })], 'post-card');
}

// ------------------------------------------------------------------ podium and statue
export function podium(o = {}) {
  return make(260, 170, o, (k) => [k.f('M14 160L250 160L262 170L30 170Z', C.ink, { opacity: 0.28 }), k.p(box(10, 118, 238, 44, 2), C.kraft, { s: 6 }), k.l('M10 132L248 132M10 147L248 147', 1.8), k.p('M46 118L58 20L200 20L212 118Z', C.white, { s: 9, step: 6 }), k.p(box(46, 8, 166, 16, 3), C.red, { s: 4 }), [0, 1, 2, 3, 4, 5].map((i) => k.p(`M${62 + i * 23} 24C${62 + i * 23} 44 ${85 + i * 23} 44 ${85 + i * 23} 24Z`, [C.red, C.white, C.blue][i % 3], { s: 2, line: 2 })), k.p(circ(129, 82, 26), C.yellow, { s: 5 }), h('g', { transform: 'translate(108 62) scale(.2)' }, gooseArt(k, {}))], 'podium');
}
export function statue(o = {}) {
  const seat = o.seat || 0, gold = '#E7B23A';
  return make(260, 520, o, (k) => { const svg = h('g', { transform: 'translate(10 6)', class: 'golden' }, person(k, { seat, color: gold, shape: o.shape || SEATS[seat].shape, pose: 'wave', mood: 'proud', rosette: false, mayor: true })); goldLeaf(svg); goldLeaf(k.defs); return [svg, k.p(poly(44, 326, 216, 326, 226, 470, 34, 470), C.stone, { s: 12, step: 7 }), k.p(box(26, 312, 208, 20, 3), C.white, { s: 5 }), k.p(box(16, 466, 228, 26, 3), C.white, { s: 6 }), k.p(box(4, 490, 252, 26, 3), C.stone, { s: 6 }), k.p(box(52, 350, 156, 98, 3), gold, { s: 5 }), k.t(o.name || '', 130, 388, 34, { max: 138 }), k.wrap(o.text || '', 130, 418, 16, 138, { weight: 400, font: F.type, lines: 3, lh: 1.05 })]; }, 'statue');
}
// Casts any drawing in gold: every ink becomes a shade of the metal
function goldLeaf(g) {
  g.querySelectorAll('[fill],[stroke]').forEach((e) => ['fill', 'stroke'].forEach((a) => {
    const v = e.getAttribute(a); if (!v || !/^#[0-9a-f]{3,6}$/i.test(v)) return; const [r, gg, b] = hex(full(v)), l = (r * 0.35 + gg * 0.5 + b * 0.15) / 255;
    if (v.toLowerCase() === C.ink.toLowerCase()) { if (a === 'fill') e.setAttribute(a, '#7A5216'); return; }
    e.setAttribute(a, l > 0.88 ? '#FFE9A3' : l > 0.6 ? '#EDBE4C' : l > 0.4 ? '#D39C2C' : '#9C6A1C');
  }));
}

// ------------------------------------------------------------------ places
const tree = (k, x, y, q, c, round) => h('g', { transform: `translate(${x} ${y}) scale(${q})` }, k.l('M0 0L0 -40M0 -20L10 -32M0 -14L-9 -26', 4), round ? k.p(circ(0, -56, 24, 28), c, { s: 8 }) : k.p('M0 -98L26 -28L-26 -28Z', c, { s: 8 }), round ? k.l('M0 -34L0 -66M0 -46L9 -56M0 -42L-8 -52', 1.8) : k.l('M0 -34L0 -78M0 -46L9 -54M0 -56L-7 -64', 1.8));
const house = (k, x, y, w, hh, wall, roof) => [k.p(box(x, y - hh, w, hh), wall, { s: 5 }), k.p(poly(x - 6, y - hh, x + w / 2, y - hh - 24, x + w + 6, y - hh), roof, { s: 4 }), k.p(box(x + w - 16, y - hh - 24, 8, 16), roof, { s: 0, line: 2 }), k.p(box(x + 7, y - hh + 9, 11, 13), C.yellow, { s: 0, line: 1.8 }), k.p(box(x + w - 19, y - hh + 9, 11, 13), C.yellow, { s: 0, line: 1.8 }), k.p(box(x + w / 2 - 6, y - 18, 12, 18), C.red, { s: 0, line: 1.8 })];
const lamp = (k, x, y) => [k.l(`M${x} ${y}L${x} ${y - 116}`, 7), k.l(`M${x} ${y}L${x} ${y - 116}`, 2.4, C.teal), k.p(`M${x - 13} ${y - 118}L${x + 13} ${y - 118}L${x + 9} ${y - 146}L${x - 9} ${y - 146}Z`, C.yellow, { s: 4, line: 2.2 }), k.p(`M${x - 13} ${y - 146}L${x} ${y - 158}L${x + 13} ${y - 146}Z`, C.ink, { s: 0 }), k.p(box(x - 9, y - 8, 18, 9, 2), C.ink, { s: 0 })];
function backdrop(k, o = {}) {
  const ground = [];
  for (let i = -9; i <= 9; i++) ground.push(`M${720 + i * 52} 470L${720 + i * 250} 850`);
  for (let y = 482, d = 14; y < 850; y += d, d *= 1.3) ground.push(`M0 ${R(y)}L1440 ${R(y)}`);
  return [k.f(box(0, 0, 1440, 480), C.sky), rays(k, 720, 430, 1000, 22, mix(C.sky, C.white, 0.42)), k.fade(0, 0, 1440, 250, C.teal, 14, 0.62),
    [[96, 212, 0.5], [566, 92, 0.72], [884, 122, 0.46], [1392, 232, 0.42], [170, 112, 0.6], [1268, 128, 0.7]].map(([x, y, q]) => [k.f(cloudD(x + 5, y + 5, q), mix(C.teal, C.sky, 0.35)), k.f(cloudD(x, y, q), C.white)]),
    k.f('M0 330C120 280 240 300 360 322C520 276 640 300 760 316C900 280 1060 296 1160 318C1280 286 1380 300 1440 322L1440 480L0 480Z', '#A9CFA0'), k.f('M0 330C120 280 240 300 360 322C520 276 640 300 760 316C900 280 1060 296 1160 318C1280 286 1380 300 1440 322L1440 480L0 480Z', k.dots(C.teal, 9, 1.7))];
}
function landmarks(k) {
  return [
    k.l('M322 420L334 292M372 420L360 292M328 356L366 356M326 380L366 330M330 330L368 384', 3), k.p('M314 294L314 252C330 238 364 238 380 252L380 294C364 302 330 302 314 294Z', C.red, { s: 7 }), k.p('M310 252L347 226L384 252Z', C.white, { s: 4 }), sm(k, 'LOWER', 347, 272, 17, 60, { fill: C.white }), sm(k, 'POMP', 347, 290, 17, 60, { fill: C.white }),
    k.l('M1106 420L1122 236L1138 420M1111 366L1134 392M1133 366L1110 392M1115 316L1131 340M1129 316L1113 340M1118 276L1126 290', 2.8), k.l('M1108 232C1104 226 1104 220 1108 214M1136 232C1140 226 1140 220 1136 214', 2.8, C.red), k.f(circ(1122, 232, 6), C.red)];
}
// The meadow between hills and square, with houses: in front of the hill slots
function meadow(k) {
  return [k.p('M-6 366C200 338 400 340 560 350L880 350C1040 340 1240 338 1446 366L1446 478L-6 478Z', C.grass, { s: 0 }), k.f('M-6 366C200 338 400 340 560 350L880 350C1040 340 1240 338 1446 366L1446 400L-6 400Z', k.dots(shadeOf(C.grass), 10, 1.7)),
    house(k, 402, 440, 50, 46, C.white, C.red), house(k, 462, 440, 44, 38, C.yellow, C.blue), house(k, 936, 440, 46, 40, C.pink, C.teal), house(k, 992, 440, 52, 48, C.white, C.orange), tree(k, 378, 442, 0.9, C.teal), tree(k, 524, 442, 0.95, C.grass, true), tree(k, 548, 444, 0.72, C.teal), tree(k, 902, 444, 0.95, C.teal), tree(k, 922, 444, 0.62, C.orange, true), tree(k, 1064, 442, 0.95, C.orange, true), tree(k, 1090, 444, 0.75, C.teal), tree(k, 322, 442, 0.7, C.orange, true)];
}
function squareGround(k) {
  const lines = []; for (let i = -10; i <= 10; i++) lines.push(`M${720 + i * 58} 462L${720 + i * 210} 850`); for (let y = 474, d = 15; y < 850; y += d, d *= 1.28) lines.push(`M0 ${R(y)}L1440 ${R(y)}`);
  return [k.f(box(0, 456, 1440, 392), '#EBCF97'), k.f('M0 456L1440 456L1440 476L0 476Z', C.stone), k.l('M0 456L1440 456M0 476L1440 476', 2.4), k.l(lines.join(''), 1.6, '#C9A868'), k.fade(0, 640, 1440, 208, '#D0A45C', 15, 0.55, -1), k.f(circ(720, 690, 190, 58), C.white, { opacity: 0.8 }), k.l(circ(720, 690, 190, 58) + circ(720, 690, 164, 49), 2.4, C.red), h('g', { transform: 'translate(720 690) scale(1 .3)' }, k.f(star(0, 0, 150, 62, 8), C.red), k.f(star(0, 0, 80, 40, 8), C.yellow))];
}
function townHall(k) {
  const win = (x, y) => [k.p(`M${x} ${y + 42}L${x} ${y + 12}C${x} ${y - 4} ${x + 30} ${y - 4} ${x + 30} ${y + 12}L${x + 30} ${y + 42}Z`, C.ink, { s: 0 }), k.f(`M${x + 4} ${y + 38}L${x + 4} ${y + 20}L${x + 13} ${y + 20}L${x + 13} ${y + 38}ZM${x + 17} ${y + 38}L${x + 17} ${y + 20}L${x + 26} ${y + 20}L${x + 26} ${y + 38}Z`, C.yellow), k.p(box(x - 5, y + 42, 40, 7, 1), C.white, { s: 0, line: 2 })];
  return h('g', { class: 'town-hall' }, k.f('M600 462L872 462L900 474L600 474Z', C.ink, { opacity: 0.22 }), k.p(box(580, 226, 280, 240), C.pink, { s: 14, step: 7 }), k.l('M594 262h20M604 272h14M826 300h20M832 310h16M594 392h16M822 420h24M596 446h20', 1.8), k.p(box(566, 210, 308, 18, 2), C.white, { s: 5 }), k.p(box(574, 226, 292, 9), C.stone, { s: 0, line: 2 }),
    [604, 650, 760, 806].map((x) => win(x, 250)), k.p(box(700, 248, 40, 50), C.red, { s: 4 }), h('g', { transform: 'translate(704 258) scale(.14)' }, gooseArt(k, {})), k.p(box(630, 306, 180, 24, 2), C.ink, { s: 0 }), k.t('TOWN HALL', 720, 325, 19, { fill: C.white, sp: 3 }), win(600, 366), win(810, 366), k.p(box(572, 454, 296, 13, 2), C.stone, { s: 3 }));
}
// The whole town square, 1440x848. laws: {S1: {issue, side}, ...}. front: 'square' (default), 'fence', 'crowd'
export function town(o = {}) {
  const laws = {}; (Array.isArray(o.laws) ? o.laws : Object.entries(o.laws || {}).map(([slot, l]) => ({ slot, ...l }))).forEach((l) => { laws[l.slot] = { issue: l.issue || l.id, side: l.side }; });
  return make(1440, 848, { ...o, class: 'town ' + (o.class || ''), style: { overflow: 'hidden', ...(o.style || {}) } }, (k) => {
    const place = (id) => { const s = SLOTS[id], law = laws[id]; return h('g', { transform: `translate(${s.x - s.w / 2} ${s.y - s.h})` }, h('g', { class: 'slot slot-' + id + (law ? ' law' : ''), 'data-slot': id, style: { transformBox: 'fill-box', transformOrigin: '50% 100%' } }, law ? drawIssue(k, law.issue, law.side) : BASE[id](k))); };
    const shadow = (x, y, w) => k.f(`M${x - w / 2} ${y - 8}L${x + w / 2} ${y - 8}L${x + w / 2 + 24} ${y + 6}L${x - w / 2 + 20} ${y + 6}Z`, C.ink, { opacity: 0.2 });
    return [backdrop(k), o.bunting === false ? null : [put(bunting({ span: 700, sag: 26 }), 10, 0, 700, 86), put(bunting({ span: 700, sag: 26 }), 730, 0, 700, 86)], place('S1'), place('S2'), place('S3'), place('S4'), landmarks(k), meadow(k), squareGround(k), place('S5'), townHall(k), shadow(165, 458, 250), shadow(1275, 458, 250), place('S6'), place('S7'), place('S8'), lamp(k, 556, 486), lamp(k, 884, 486), shadow(468, 582, 210), shadow(962, 582, 130), place('S9'), place('S10'), place('S11'), place('S12'),
      o.front === 'fence' ? fenceArt(k) : o.front === 'crowd' ? crowd(k) : null];
  }, 'scene');
}
// Changes one place in a town already on screen; returns the slot group so that it can be animated
export function setLaw(townEl, slot, issue, side) {
  const g = townEl.querySelector(`[data-slot="${slot}"]`), art = issue ? issueArt({ issue, side }) : issueArt({ slot }), s = SLOTS[slot];
  g.replaceChildren(put(art, 0, 0, s.w, s.h)); g.classList.toggle('law', !!issue); return g;
}
function crowd(k) {
  const r = dice(4242), rows = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 17; i++) { const x = 30 + i * 88 + j * 40 + r() * 20, y = 850 + j * 46 - r() * 14; if (j === 0 && x > 560 && x < 880) continue; rows.push(peg(k, x, y, 1.45 + j * 0.35, Math.floor(r() * 30), { flip: x > 720 })); }
  return h('g', { class: 'crowd' }, rows);
}
function fenceArt(k) {
  const r = dice(77), w = 48, planks = [];
  for (let i = 0; i < 30; i++) { const x = i * w, c = [C.kraft, '#BF8C50', '#D0A067'][Math.floor(r() * 3)], top = 598 + r() * 7; planks.push(k.p(`M${x} ${R(top + 6)}L${x + w / 2} ${R(top - 4)}L${x + w} ${R(top + 6)}L${x + w} 852L${x} 852Z`, c, { s: 4, line: 2.2 }), k.l(`M${x + 12} 640L${x + 13} ${R(690 + r() * 40)}M${x + 34} ${R(760 - r() * 40)}L${x + 33} 840`, 1.4, '#94683A')); }
  return h('g', { class: 'fence' }, k.f(box(0, 586, 1440, 20), C.ink, { opacity: 0.18 }), planks, k.f(box(0, 700, 1440, 148), k.dots('#94683A', 11, 1.6)));
}
export function fence(o = {}) { return make(1440, 260, { viewBox: '0 588 1440 260', ...o, style: { overflow: 'hidden', ...(o.style || {}) } }, (k) => fenceArt(k), 'fence-piece'); }
// Dims the town and leaves one pool of light. cx, top, foot: where the light falls; 1440x848
export function spotlight(o = {}) {
  const { cx = 720, foot = 600, r = 250 } = o;
  return make(1440, 848, o, (k) => { const beam = `M${cx - 60} -20L${cx + 60} -20L${cx + r} ${foot}C${cx + r} ${foot + 62} ${cx - r} ${foot + 62} ${cx - r} ${foot}Z`, hole = `M-420 -220H1860V1068H-420Z${beam}`; return [k.f(hole, '#141A36', { 'fill-rule': 'evenodd', opacity: 0.8 }), k.f(hole, k.dots('#0A0E22', 12, 3.6), { 'fill-rule': 'evenodd', opacity: 0.6 }), k.f(beam, C.yellow, { opacity: 0.3 }), k.f(circ(cx, foot, r, 47), C.white, { opacity: 0.4 })]; }, 'spotlight');
}
// The back office desk seen from above, 1440x848. variant: memoirs (green blotter), ledger (four ruled columns)
export function desk(o = {}) {
  const ledger = o.variant === 'ledger';
  return make(1440, 848, { ...o, style: { overflow: 'hidden', ...(o.style || {}) } }, (k) => {
    const r = dice(31), grain = []; for (let i = 0; i < 46; i++) { const x = r() * 1300, y = r() * 848, w = 90 + r() * 260; grain.push(`M${R(x)} ${R(y)}C${R(x + w * 0.3)} ${R(y - 5)} ${R(x + w * 0.7)} ${R(y + 5)} ${R(x + w)} ${R(y)}`); }
    return [k.f(box(0, 0, 1440, 848), '#A9683C'), [0, 1, 2, 3].map((i) => [k.f(box(0, i * 212, 1440, 212), i % 2 ? '#B27143' : '#A9683C'), k.l(`M0 ${i * 212}L1440 ${i * 212}`, 2.6, '#6E3F22')]), k.l(grain.join(''), 2, '#8C532D'), k.fade(0, 560, 1440, 288, '#7B4526', 15, 0.6, -1),
      // Coffee, tape, stamps, pen
      k.l(circ(64, 742, 40), 5, '#6E3F22', { opacity: 0.55, 'stroke-dasharray': '190 26' }), h('g', { transform: 'translate(64 100)' }, k.f(circ(6, 8, 50), C.ink, { opacity: 0.3 }), k.p(circ(0, 0, 48), C.white, { s: 7 }), k.p(circ(0, 0, 36), '#5A3018', { s: 0 }), k.l('M-22 -8C-14 -22 4 -26 16 -20', 3, '#9B6238'), k.p('M46 -12C74 -14 74 18 44 14', 'none', { line: 8 })),
      h('g', { transform: 'translate(1370 730)' }, k.f(circ(7, 9, 56), C.ink, { opacity: 0.3 }), k.p('M20 46C70 50 60 90 130 84L130 104C50 112 52 72 10 56Z', C.red, { s: 4 }), k.p(circ(0, 0, 54), C.red, { s: 9 }), k.l(circ(0, 0, 45) + circ(0, 0, 37), 1.8), k.p(circ(0, 0, 26), C.white, { s: 0 }), k.p(circ(0, 0, 13), '#A9683C', { s: 0 })),
      h('g', { transform: 'translate(1384 96) rotate(18)' }, k.f(box(-34, -54, 76, 118, 6), C.ink, { opacity: 0.3 }), k.p(box(-40, -62, 76, 118, 6), C.ink, { s: 0 }), k.p(box(-32, -54, 60, 82, 3), '#C22A20', { s: 0 }), k.f(box(-32, -54, 60, 82, 3), k.dots('#7E1C16', 7, 2)), sm(k, 'INK', -2, 48, 17, 50, { fill: C.white })),
      ledger ? [k.f(box(118, 40, 1220, 716, 6), C.ink, { opacity: 0.3 }), k.p(box(108, 30, 1220, 716, 6), C.red, { s: 0 }), k.p(box(120, 40, 1196, 696, 3), C.white, { s: 0 }), k.l(Array.from({ length: 15 }, (_, i) => `M122 ${164 + i * 39}L1314 ${164 + i * 39}`).join(''), 1.4, '#A9CBD0'), k.l('M418 42L418 734M718 42L718 734M1018 42L1018 734', 2.6, '#D98C80'), k.l('M122 130L1314 130M122 135L1314 135', 2, '#C22A20')]
        : [k.f(box(148, 62, 1160, 690, 10), C.ink, { opacity: 0.3 }), k.p(box(138, 52, 1160, 690, 10), '#4F7F68', { s: 0 }), k.f(box(138, 52, 1160, 690, 10), k.dots('#3F6A57', 12, 2.4)), [[138, 52, 0], [1298, 52, 90], [1298, 742, 180], [138, 742, 270]].map(([x, y, a]) => h('g', { transform: `translate(${x} ${y}) rotate(${a})` }, k.p('M-4 -4L96 -4L-4 96Z', C.brown, { s: 0 }), k.l('M4 78L78 4', 2, C.gold)))]];
  }, 'scene desk');
}
// Phone paper, stretched to cover. variant: paper, office (kraft), dusk. 390x760
export function phonePaper(o = {}) {
  const v = o.variant || 'paper', bg = { paper: C.cream, office: '#D9AE76', dusk: C.ink }[v], el = make(390, 760, o, (k) => [k.f(box(-200, -200, 790, 1160), bg), rays(k, 195, 800, 1100, 26, v === 'dusk' ? '#2B3459' : mix(bg, C.white, 0.5)), k.fade(-200, -200, 790, 330, v === 'dusk' ? '#4A5690' : v === 'office' ? '#B98647' : '#E7C98F', 12, 0.7), k.fade(-200, 640, 790, 200, v === 'dusk' ? '#4A5690' : v === 'office' ? '#B98647' : '#E7C98F', 12, 0.7, -1)], 'phone-paper');
  el.setAttribute('preserveAspectRatio', 'xMidYMid slice'); el.style.overflow = 'hidden'; return el;
}
// Halftone as a CSS background: style.backgroundImage = dotsUrl('#D9382C'); backgroundSize = step + 'px'
export const dotsUrl = (color = C.red, step = 10, r = 2) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${step}" height="${step}"><g fill="${color}"><circle cx="${step / 4}" cy="${step / 4}" r="${r}"/><circle cx="${step * 0.75}" cy="${step * 0.75}" r="${r}"/></g></svg>`)}")`;

// ------------------------------------------------------------------ the box lid, 400x400. cover.svg is this drawing saved to a file
export function boxArt(o = {}) {
  return make(400, 400, { ...o, style: { overflow: 'hidden', ...(o.style || {}) } }, (k) => {
    const blue = '#2F6FA6', ox = 118, oy = 64, q = 0.69, blue2 = '#1F4E79', tape = 'M206 252C232 264 254 252 250 224C247 202 256 183 273 181C281 183 277 194 281 206';
    const band = (d, w = 15) => [k.l(d, w + 5), k.l(d, w, C.red), k.l(d, w - 6, C.pink, { 'stroke-dasharray': '1 9', opacity: 0.8 }), k.l(d, w - 9, C.red)];
    return [k.f(box(0, 0, 400, 400), C.yellow), rays(k, 200, 235, 420, 24, '#FBE3A2'), k.fade(0, 0, 400, 150, '#DE8A2B', 10, 0.55),
      // The town behind him
      k.p('M-6 268C40 214 100 220 140 246C200 214 280 214 320 244C350 226 380 226 410 246L410 410L-6 410Z', C.teal, { s: 0 }), k.f('M-6 268C40 214 100 220 140 246C200 214 280 214 320 244C350 226 380 226 410 246L410 300L-6 300Z', k.dots(shadeOf(C.teal), 7, 1.5)),
      k.f(box(0, 322, 400, 78), blue2), k.f(box(0, 322, 400, 78), k.dots('#173B5E', 8, 1.8)), k.l('M0 322L400 322', 3),
      h('g', { transform: `translate(${ox} ${oy}) scale(${q})` }, person(k, { seat: 0, color: blue, shape: 'circle', mood: 'grin', brow: 'worry', sweat: true, look: 1, pose: 'none', rosette: false })),
      // A bribe on its way out of his pocket
      h('g', { transform: 'translate(24 176) rotate(-16 50 50) scale(.92)' }, k.p('M0 40L52 4L106 40Z', shadeOf(C.kraft), { s: 0 }), h('g', { transform: 'translate(4 -14) scale(.82)' }, coinArt(k)), h('g', { transform: 'translate(48 -20) scale(.86)' }, coinArt(k)), h('g', { transform: 'translate(26 -36) scale(.86)' }, coinArt(k)), k.p('M0 38L46 72C51 76 56 76 61 72L106 38L106 100L0 100Z', C.kraft, { s: 6 }), k.l('M0 100L42 68M106 100L64 68', 2)),
      word(k, 'MY HANDS', 200, 13, 57, { anchor: 'middle', fill: C.red, deep: 5, edge: 5, sx: 1.02 }).g,
      h('g', { transform: 'rotate(-7 74 108)' }, word(k, 'WERE', 14, 90, 38, { fill: C.white, deep: 4 }).g),
      word(k, 'TIED', 197, 281, 104, { anchor: 'middle', fill: C.white, deep: 8, sx: 1.34, gap: 11, dots: false }).g,
      band('M-10 356C60 344 90 364 142 353C190 342 226 366 270 354C320 342 350 362 412 350', 11),
      band(tape, 9), h('g', { transform: 'translate(400 160) scale(-1 1) scale(.62)' }, gooseArt(k, {})), h('g', { transform: `translate(${ox} ${oy - 5}) scale(${q})` }, tiedHands(k, 120, 262, SKIN[0], blue, 54))];
  }, 'box-art');
}

// ------------------------------------------------------------------ the printer's own tools, for screens that need one more drawing in the same hand
export const kit = { make, put, word, rays, peg, person, gooseArt, stampArt, sealArt, coinArt, heartArt, slipIcon, iconArt, cloudD, tree, house, SHAPE, circ, box, poly, star, dice, shadeOf, lightOf, full, widthOf };
