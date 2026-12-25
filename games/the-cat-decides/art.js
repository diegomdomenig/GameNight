// The Cat Decides: all drawings. A woodblock print in plum, ochre, brick, sage and cream; light from the upper left.
import { h } from '/public/client.js';

export const INK = {
  plum: '#3B1E34', plumMid: '#5E3350', plumLight: '#8A5D78', ochre: '#D99A2B', ochreLight: '#F0C469', ochreDark: '#A86A1E',
  brick: '#B5482F', brickDark: '#7F2C22', brickLight: '#D67A55', sage: '#7F9A74', sageDark: '#4F6B50', sageLight: '#B4C49E',
  cream: '#F5E9CF', creamDark: '#DCC79C', fur: '#9B929C', furDark: '#6C6172', furLight: '#CBC2C4',
};
const I = INK, f1 = (n) => Math.round(n * 10) / 10;

// ---------- tools ----------
let count = 0;
const p = (d, fill, more) => h('path', { d, fill, ...more });
const line = (d, w = 3, c = I.plum, more) => h('path', { d, fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more });
const g = (more, ...kids) => h('g', more, ...kids);
const at = (x, y, s, ...kids) => h('g', { transform: `translate(${f1(x)} ${f1(y)}) scale(${s})` }, ...kids);
const ell = (x, y, a, b = a) => `M${f1(x - a)} ${f1(y)}a${f1(a)} ${f1(b)} 0 1 0 ${f1(2 * a)} 0a${f1(a)} ${f1(b)} 0 1 0 ${f1(-2 * a)} 0Z`;
const box = (x, y, w, t, r = 8) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + t - r}Q${x + w} ${y + t} ${x + w - r} ${y + t}H${x + r}Q${x} ${y + t} ${x} ${y + t - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const poly = (pts) => 'M' + pts.map(([x, y]) => f1(x) + ' ' + f1(y)).join('L') + 'Z';

// A drawing with its own ids and its own wood grain
function sheet(w, t, { size, slice } = {}, cls) {
  const id = 'tcd' + (++count), defs = h('defs');
  defs.append(h('pattern', { id: id + 'g', width: 90, height: 46, patternUnits: 'userSpaceOnUse' },
    line('M0 6Q22 2 45 6T90 6M0 21Q30 26 52 20T90 21M10 33Q40 29 70 35M0 43Q30 40 60 43', 1.1, I.plum, { opacity: 0.16 }),
    line('M0 13Q25 17 48 12T90 13M20 27Q50 31 90 27M0 38H34', 1, I.cream, { opacity: 0.2 })));
  const svg = h('svg', { viewBox: `0 0 ${w} ${t}`, width: size, height: size && f1(size * t / w), class: 'tcd-art ' + cls, 'aria-hidden': 'true', preserveAspectRatio: slice || 'xMidYMid meet', style: { display: 'block', overflow: slice ? 'hidden' : 'visible' } }, defs);
  return { svg, defs, id, n: 0, grain: `url(#${id}g)`, add(...kids) { kids.flat().forEach((x) => x && svg.append(x)); return svg; } };
}
function clip(k, d) { const id = k.id + 'c' + k.n++; k.defs.append(h('clipPath', { id }, p(d, '#000'))); return `url(#${id})`; }
// One printed shape: flat colour, shaded away from the fire, grain, and a key line that is slightly out of register
function solid(k, d, main, shade, { s = 7, w = 3, tex } = {}) {
  return g({}, g({ 'clip-path': clip(k, d), transform: 'translate(1.7 1.3)' }, p(d, shade), p(d, main, { transform: `translate(${-s} ${f1(-s * 0.7)})` }), tex, p(d, k.grain)), w ? line(d, w) : null);
}
// Smooth closed outline through points, cut into tufts of long hair
function furry(pts, tufts, len, fall = 0.5) {
  const n = pts.length, ring = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    for (let j = 0; j < 12; j++) { const t = j / 12; ring.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
  }
  let area = 0; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const side = area > 0 ? 1 : -1, L = [1, 0.6, 0.85, 0.5, 0.95, 0.7], get = (i) => ring[Math.round(i * ring.length / tufts) % ring.length];
  let out = 'M' + get(0).map(f1).join(' ');
  for (let i = 0; i < tufts; i++) {
    const a = get(i), b = get(i + 1), dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, l = len * L[i % 6];
    const nx = dy / m * side, ny = -dx / m * side, tip = [a[0] + dx * 0.72 + nx * l, a[1] + dy * 0.72 + ny * l + l * fall];
    out += `Q${f1(a[0] + dx * 0.3 + nx * l * 0.65)} ${f1(a[1] + dy * 0.3 + ny * l * 0.65)} ${f1(tip[0])} ${f1(tip[1])}Q${f1(b[0] + nx * l * 0.15)} ${f1(b[1] + ny * l * 0.15)} ${f1(b[0])} ${f1(b[1])}`;
  }
  return out + 'Z';
}

// ---------- hand-cut letters and numbers, 100 high ----------
const CUT = {
  T: [80, 'M2 0H78L76 26L53 24L56 100H24L27 24L4 26Z'], H: [84, 'M0 0H30L28 38H56L54 0H84L81 100H53L55 62H29L31 100H3Z'],
  E: [70, 'M0 0H68L66 25L29 23V38L58 37V61L29 60V77L68 75L70 100H2Z'], C: [80, 'M78 8L76 37C66 22 32 18 32 50C32 82 64 80 78 65L80 92C50 110 0 104 0 50C0 -6 52 -8 78 8Z'],
  A: [90, 'M28 0H62L90 100H60L55 80H35L30 100H0ZM45 28L38 58H52Z'], D: [80, 'M0 0H34C95 0 95 100 34 100H2ZM29 25V75H34C57 75 57 25 34 25Z'],
  I: [32, 'M0 0H32L29 100H3Z'], S: [72, 'M66 6L64 33C50 22 32 22 32 30C32 40 72 38 72 68C72 104 24 106 2 92L4 65C20 78 42 80 42 71C42 60 0 62 0 30C0 -6 44 -6 66 6Z'],
  1: [46, 'M14 0H36L37 78L46 76V100H0V76L10 78L9 30L0 34V14Z'], 2: [68, 'M2 36C0 -10 68 -12 66 30C65 52 46 62 38 75L68 73L66 100H0L2 78C18 58 38 44 38 31C38 20 28 20 28 36Z'],
  3: [66, 'M4 0H64L63 24L42 42C72 42 74 101 30 101C14 101 4 96 0 90L4 64C14 78 40 80 38 68C37 58 24 58 14 60L13 44L30 24L5 26Z'], 4: [72, 'M34 0H60L59 56L72 55V79L59 78L60 100H31L32 78H0V57ZM32 32L20 57H32Z'],
  5: [66, 'M6 0H62L61 25L30 23L29 36C80 28 78 102 28 101C14 101 4 96 0 90L4 65C16 79 42 78 40 66C38 54 20 56 4 62Z'], 6: [68, 'M50 -1L60 23C44 22 34 28 31 40C84 28 82 101 36 101C-14 101 -8 14 50 -1ZM31 65C30 84 46 84 45 68C44 58 36 58 31 65Z'],
  7: [68, 'M0 0H68L67 26L38 100H7L35 27L3 29Z'],
};
const glyph = (c, fill, more) => p(CUT[c][1], fill, { 'fill-rule': 'evenodd', ...more });
const wide = (str, gap) => [...str].reduce((t, c) => t + (c === ' ' ? 34 : CUT[c][0] + gap), -gap);
function word(str, x, y, tall, fill, { gap = 8, shadow, drop = 5, middle, dance = 0 } = {}) {
  const s = tall / 100, out = g({}); let q = middle ? x - wide(str, gap) * s / 2 : x;
  [...str].forEach((c, i) => {
    if (c === ' ') { q += 34 * s; return; }
    out.append(g({ transform: `translate(${f1(q)} ${f1(y + (i % 2 ? dance : -dance))}) scale(${s})` },
      shadow ? glyph(c, shadow, { transform: `translate(${drop} ${drop})`, stroke: shadow, 'stroke-width': 7, 'stroke-linejoin': 'round' }) : null, glyph(c, fill)));
    q += (CUT[c][0] + gap) * s;
  });
  return out;
}
export function numeral({ n = 1, size, color = I.cream } = {}) { const k = sheet(76, 104, { size }, 'tcd-numeral'); return k.add(g({ transform: `translate(${(76 - CUT[n][0]) / 2} 2)` }, glyph(n, color))); }
export function title({ size, color = I.cream, shadow = I.plum } = {}) { const w = wide('THE CAT DECIDES', 8) + 24; return sheet(w, 122, { size }, 'tcd-title').add(word('THE CAT DECIDES', 9, 9, 100, color, { shadow })); }

// ---------- the cat ----------
function catHead(k, x, y, { mood = 'haughty', look = 0, s = 1, tilt = 0 } = {}) {
  const ear = (m, dip) => g({ transform: `translate(${m * 32} -24) rotate(${m * (8 + dip)}) scale(${m} 1)` },
    solid(k, 'M-17 12Q-9 -22 10 -40Q23 -16 19 16Z', I.fur, I.furDark, { s: 5 }), p('M-7 6Q-2 -14 9 -27Q15 -10 12 8Z', I.brickLight), line('M-4 6Q0 -8 3 -14M3 7Q6 -4 7 -10', 2.4, I.cream), line('M10 -40Q9 -50 14 -55M10 -40Q15 -48 20 -49', 2.2));
  const eye = (m) => {
    const c = m * 18;
    if (mood === 'smug' || mood === 'yawn') return line(`M${c - 9} -1Q${c} ${mood === 'yawn' ? -9 : 8} ${c + 9} -1`, 3.4);
    const open = mood === 'consider' && m === (look < 0 ? -1 : 1);
    return g({}, p(`M${c - 11} -1Q${c} ${open ? -16 : -6} ${c + 11} -2Q${c} 13 ${c - 11} -1Z`, I.ochreLight), p(ell(c + look * 5, open ? -1 : 1, 3.4, open ? 6 : 4.4), I.plum), p(`M${c - 12} -1Q${c} ${open ? -25 : -22} ${c + 12} -3L${c + 11} ${open ? -9 : -3}Q${c} ${open ? -16 : -6} ${c - 11} -1Z`, I.furDark), line(`M${c - 12} -1Q${c} ${open ? -17 : -5} ${c + 12} -3`, 3.2));
  };
  const skull = furry([[-46, 2], [-34, -26], [0, -36], [34, -26], [46, 2], [36, 26], [0, 34], [-36, 26]], 22, 9, 0.35);
  return g({ transform: `translate(${x} ${y}) scale(${s}) rotate(${tilt})` }, g({ class: 'tcd-head' },
    ear(-1, mood === 'consider' && look > 0 ? -18 : 0), ear(1, mood === 'consider' && look <= 0 ? 22 : 0),
    solid(k, skull, I.fur, I.furDark, { s: 6, tex: g({}, p('M-8 -44L-4 -14L0 -40L4 -14L9 -44Z', I.furDark), p('M-22 -40L-14 -20L-13 -40ZM22 -40L14 -20L13 -40Z', I.furDark), p('M-60 -10Q-40 -34 -22 -30Q-40 -12 -44 14Z', I.furLight, { opacity: 0.6 })) }),
    // cheeks: a splendid cream moustache
    solid(k, 'M0 10Q-16 4 -26 14Q-38 14 -52 27Q-38 27 -34 31Q-32 35 -38 41Q-18 40 0 27Q18 40 38 41Q32 35 34 31Q38 27 52 27Q38 14 26 14Q16 4 0 10Z', I.cream, I.creamDark, { s: 4, w: 2.4 }),
    eye(-1), eye(1),
    line('M-24 -16Q-34 -32 -50 -33M-18 -18Q-24 -34 -36 -42M24 -16Q34 -32 50 -33M18 -18Q24 -34 36 -42', 2, I.cream),
    mood === 'yawn' ? g({}, p('M-15 17Q0 8 15 17Q19 48 0 52Q-19 48 -15 17Z', I.brickDark), p('M-9 44Q0 28 9 44Q0 53 -9 44Z', I.brickLight), p('M-11 17L-7 28L-4 15ZM11 17L7 28L4 15Z', I.cream), line('M-15 17Q0 8 15 17Q19 48 0 52Q-19 48 -15 17Z', 2.8))
      : line(mood === 'smug' ? 'M0 17V21Q-6 28 -13 23M0 21Q6 28 13 23' : 'M0 17V21Q-5 22 -12 28M0 21Q5 22 12 28', 2.6),
    p('M-7 9Q0 5 7 9Q4 17 0 18Q-4 17 -7 9Z', I.brick, { stroke: I.plum, 'stroke-width': 2 }),
    line('M-30 21Q-52 14 -70 17M-30 26Q-50 27 -66 35M30 21Q52 14 70 17M30 26Q50 27 66 35', 1.6, I.plum)));
}
const strands = (d, c = I.furDark) => line(d, 2.4, c, { opacity: 0.8 });
const mitt = (k, x, y, w = 15) => g({}, solid(k, `M${x - w} ${y}Q${x - w} ${y - 15} ${x} ${y - 15}Q${x + w} ${y - 15} ${x + w} ${y}Q${x} ${y + 5} ${x - w} ${y}Z`, I.cream, I.creamDark, { s: 4 }), line(`M${x - 5} ${y - 1}v-6M${x + 5} ${y - 1}v-6`, 2));
function plume(k, pts, tufts = 26, len = 12, bands = []) { return g({ class: 'tcd-tail' }, solid(k, furry(pts, tufts, len, 0.3), I.fur, I.furDark, { s: 8, tex: bands.map((b) => p(b, I.furDark)) })); }

function catParts(k, pose, dir) {
  const look = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  if (pose === 'walk' || pose === 'jump') {
    const jump = pose === 'jump';
    const leg = (x, y, tx, ty, back) => g({}, solid(k, furry([[x - 14, y], [x + 14, y], [tx + 9, ty - 8], [tx - 9, ty - 8]], 10, 5, 0.6), back ? I.furDark : I.fur, back ? I.plumMid : I.furDark, { s: 5 }), mitt(k, tx - 3, ty, 13));
    const body = g({},
      plume(k, jump ? [[150, 100], [172, 88], [196, 92], [204, 108], [180, 118], [152, 116]] : [[146, 104], [160, 70], [152, 38], [166, 12], [190, 20], [190, 60], [174, 100], [160, 118]], 24, 12, jump ? ['M178 80h10v50h-10Z'] : ['M130 34L200 44V56L130 48Z', 'M130 70L200 78V90L130 84Z']),
      jump ? [leg(74, 116, 14, 128, 1), leg(140, 120, 186, 150, 1)] : [leg(82, 138, 64, 184, 1), leg(134, 138, 154, 184, 1)],
      solid(k, furry([[48, 88], [78, 78], [112, 84], [148, 80], [168, 104], [160, 134], [110, 142], [62, 138], [42, 114]], 26, 13, 0.9), I.fur, I.furDark, { s: 12, tex: p('M96 60L104 104L112 60ZM118 60L126 108L134 60ZM140 60L146 104L154 60Z', I.furDark) }),
      strands('M84 118q-3 12-10 18M104 122q-2 12-8 18M126 120q-1 12-6 18M146 116q0 12-4 18'),
      jump ? [leg(66, 122, 10, 108), leg(150, 122, 196, 132)] : [leg(70, 140, 40, 184), leg(146, 138, 134, 186)],
      solid(k, furry([[30, 82], [60, 74], [84, 92], [78, 124], [54, 136], [32, 116]], 16, 11, 0.9), I.cream, I.creamDark, { s: 8 }),
      catHead(k, 50, 72, { s: 0.86, tilt: jump ? -6 : 5, look: -1 }));
    return g({ transform: (dir === 'right' ? 'translate(200 0) scale(-1 1) ' : '') + (jump ? 'rotate(16 100 100)' : '') }, body);
  }
  if (pose === 'curl') return g({},
    solid(k, furry([[14, 146], [40, 104], [100, 88], [160, 102], [188, 146], [160, 180], [100, 188], [38, 180]], 30, 12, 0.7), I.fur, I.furDark, { s: 14, tex: p('M92 70L104 122L112 70ZM120 74L134 124L140 74ZM148 80L160 130L168 88Z', I.furDark) }),
    strands('M96 132q8 6 20 4M126 140q8 4 18 0'),
    plume(k, [[186, 142], [198, 160], [170, 188], [110, 194], [80, 186], [84, 170], [130, 172], [168, 156]], 24, 9, ['M150 150h12v50h-12Z', 'M118 150h12v50h-12Z']),
    catHead(k, 62, 136, { mood: 'smug', s: 0.9, tilt: -8 }));
  const tail = plume(k, [[128, 168], [156, 160], [160, 128], [158, 96], [174, 78], [194, 96], [198, 140], [184, 178], [150, 190], [128, 186]], 28, 11, ['M140 104L210 96V108L140 118Z', 'M140 136L214 132V144L140 150Z']);
  const body = (m) => solid(k, furry([[56, 92], [92, 80], [128, 92], [146, 130], [152, 176], [96, 187], [38, 177], [42, 130]], 28, 12, 0.9), I.fur, I.furDark, { s: 13, tex: m });
  if (pose === 'ignore') return g({}, body(p('M88 90L96 176L104 90ZM60 116L74 122L58 128ZM54 140L74 146L52 152ZM136 116L120 122L138 128ZM142 140L122 146L144 152Z', I.furDark)),
    [-1, 1].map((m) => g({ transform: `translate(${94 + m * 31} 42) rotate(${m * 12}) scale(${m} 1)` }, solid(k, 'M-17 14Q-9 -22 10 -40Q23 -16 19 18Z', I.furDark, I.plumMid, { s: 5 }), line('M10 -40Q9 -50 14 -55M10 -40Q15 -48 20 -49', 2.2))),
    solid(k, furry([[48, 66], [60, 38], [94, 28], [128, 38], [140, 66], [128, 94], [94, 104], [60, 94]], 24, 11, 0.5), I.fur, I.furDark, { s: 8, tex: p('M86 14L90 60L94 20L98 60L103 14ZM68 20L76 54L80 20ZM120 20L112 54L108 20Z', I.furDark) }),
    strands('M74 78q-2 10-8 16M94 84v14M114 78q2 10 8 16'),
    plume(k, [[150, 172], [176, 166], [186, 178], [170, 192], [110, 196], [50, 194], [22, 182], [30, 168], [60, 176], [110, 180]], 28, 9, ['M44 150h12v60h-12Z', 'M80 150h12v60h-12Z', 'M116 150h12v60h-12Z']));
  return g({}, tail, body(p('M150 118L126 124L152 132ZM156 146L130 152L158 160Z', I.furDark)), strands('M58 140q-2 14-8 22M126 138q4 14 10 22M64 160q-2 8-6 14'),
    solid(k, 'M72 128Q66 160 68 184H92L94 140L98 184H122Q124 158 116 128Z', I.furLight, I.fur, { s: 6 }), mitt(k, 79, 188, 16), mitt(k, 111, 188, 16),
    solid(k, furry([[50, 92], [94, 78], [138, 92], [132, 120], [94, 144], [56, 120]], 20, 14, 1), I.cream, I.creamDark, { s: 10 }), strands('M78 116q0 12-4 20M94 122v20M110 116q0 12 4 20', I.creamDark),
    catHead(k, 94, 64, { mood: pose === 'yawn' ? 'yawn' : pose === 'consider' ? 'consider' : 'haughty', look, tilt: pose === 'yawn' ? -8 : pose === 'consider' ? 7 : 0 }));
}
export function cat({ size, pose = 'sit', dir } = {}) {
  const k = sheet(200, 200, { size }, 'tcd-cat tcd-cat-' + pose);
  return k.add(p(ell(pose === 'curl' ? 102 : 100, 187, pose === 'jump' ? 54 : 84, 10), I.plum, { opacity: pose === 'jump' ? 0.18 : 0.32 }), catParts(k, pose, dir || (pose === 'walk' || pose === 'jump' ? 'left' : undefined)));
}

// ---------- four people in four armchairs ----------
const WHO = [
  { skin: '#C98A5E', skinD: '#A2653F', top: I.sage, topD: I.sageDark, legs: I.plumMid, legsD: I.plum, chair: I.ochre, chairD: I.ochreDark, hair: '#4A2430' },
  { skin: '#EFC49A', skinD: '#CF9468', top: I.ochre, topD: I.ochreDark, legs: I.sageDark, legsD: '#34493A', chair: I.brick, chairD: I.brickDark, hair: I.brick },
  { skin: '#E3AE80', skinD: '#BD8054', top: I.brick, topD: I.brickDark, legs: I.plumMid, legsD: I.plum, chair: I.sage, chairD: I.sageDark, hair: I.furLight },
  { skin: '#8E5A3E', skinD: '#683B2A', top: I.cream, topD: I.creamDark, legs: I.brick, legsD: I.brickDark, chair: I.plumLight, chairD: I.plumMid, hair: I.plum },
];
const limb = (k, d, w, c, cD) => g({}, line(d, w + 6), line(d, w, cD), line(d, w - 5, c, { transform: 'translate(-1.6 -1.6)' }));
const hand = (k, x, y, o, r = 0, open) => g({ transform: `translate(${x} ${y}) rotate(${r})` }, open ? solid(k, 'M-9 10L-10 -2L-17 -9Q-15 -15 -10 -11L-6 -8L-8 -21Q-4 -26 -2 -20L0 -10L2 -23Q7 -26 7 -20L6 -9L12 -18Q17 -18 15 -13L11 0L8 11Z', o.skin, o.skinD, { s: 3, w: 2.4 }) : solid(k, ell(0, 0, 11, 10), o.skin, o.skinD, { s: 3, w: 2.6 }));
function head(k, who, mood, turn = 0) { // centre 0,0, about 60 high
  const o = WHO[who], t = turn;
  const back = [
    () => solid(k, furry([[-44, 4], [-40, -28], [0, -46], [40, -28], [44, 4], [32, 32], [-32, 32]], 16, 9, 0), o.hair, I.plum),
    () => null,
    () => solid(k, 'M-39 30Q-46 -44 0 -45Q46 -44 39 30Q28 36 20 28H-20Q-28 36 -39 30Z', o.hair, I.fur),
    () => solid(k, ell(-20 - t, -44, 17, 16), o.hair, '#1F0E1C'),
  ][who]();
  const front = [
    () => g({}, solid(k, furry([[-33, -6], [-30, -30], [0, -40], [30, -30], [33, -6], [16, -20], [-12, -18]], 12, 7, 0), o.hair, I.plum), p(ell(-32, 14, 5), I.ochreLight, { stroke: I.plum, 'stroke-width': 2 })),
    () => g({}, solid(k, `M-32 0Q-34 48 ${t} 56Q36 48 32 0Q24 12 ${14 + t} 9Q${t} 3 ${-14 + t} 9Q-24 12 -32 0Z`, o.hair, I.brickDark), line(`M-16 34q4 8 10 12M14 34q-2 8-8 12M0 30v14`, 2, I.brickDark), line('M-20 -26Q-10 -33 0 -31', 3, I.cream, { opacity: 0.7 })),
    () => g({}, solid(k, 'M-35 6Q-40 -40 0 -41Q40 -40 35 6Q30 -16 12 -21Q-20 -18 -35 6Z', o.hair, I.fur), line(`${ell(-12 + t, -1, 10, 9)}${ell(13 + t, -1, 10, 9)}M${-2 + t} -2h5`, 2.6, I.plum)),
    () => solid(k, 'M-33 2Q-40 -36 -6 -40Q36 -42 33 0Q30 -14 24 -22Q-10 -14 -28 -20Q-32 -10 -33 2Z', o.hair, '#1F0E1C'),
  ][who]();
  const e = (x) => mood === 'happy' ? line(`M${x - 5} 0Q${x} -7 ${x + 5} 0`, 3) : p(ell(x, 0, 3.2, 4), I.plum);
  const b = mood === 'sulk' ? 'M-19 -12L-7 -7M20 -12L8 -7' : mood === 'calm' ? 'M-18 -10Q-12 -14 -7 -11M8 -11Q13 -14 19 -10' : 'M-18 -13Q-12 -19 -7 -15M8 -15Q13 -19 19 -13';
  const my = who === 1 ? 20 : 17, m = mood === 'call' ? g({}, p(ell(0, my, 8, 9), I.brickDark, { stroke: I.plum, 'stroke-width': 2.4 }), p(ell(0, my + 4, 5, 3), I.brickLight)) : line(mood === 'sulk' ? `M-8 ${my + 3}Q0 ${my - 4} 8 ${my + 3}` : mood === 'happy' ? `M-11 ${my - 3}Q0 ${my + 10} 11 ${my - 3}` : `M-7 ${my}Q0 ${my + 4} 8 ${my - 1}`, 3);
  return g({ class: 'tcd-head' }, back, solid(k, `M-31 -8Q-30 -36 0 -36Q30 -36 31 -8Q32 18 ${10 + t / 2} 32Q${t / 2} 37 ${-10 + t / 2} 32Q-32 18 -31 -8Z`, o.skin, o.skinD, { s: 6 }), front,
    g({ transform: `translate(${t} 0)` }, e(-12), e(13), line(b, 3, who === 1 ? I.brickDark : I.plum), line('M0 0Q6 8 0 9', 2.4), p(ell(-19, 10, 5, 3.5) + ell(20, 10, 5, 3.5), I.brick, { opacity: 0.35 }), m));
}
const slipper = (k, x, y, c, m = 1) => g({ transform: `translate(${x} ${y}) scale(${m} 1)` }, solid(k, 'M-16 6Q-18 -14 -2 -14Q20 -10 24 4Q24 9 16 9H-10Q-16 9 -16 6Z', c, I.plumMid, { s: 5 }), p(ell(8, -7, 6), I.cream, { stroke: I.plum, 'stroke-width': 2 }));
const knit = (who, x, y, w, t) => who === 0 ? line(Array.from({ length: 5 }, (_, i) => `M${x + 8 + i * w / 5} ${y}v${t}`).join(''), 2, I.sageDark) : who === 2 ? line(Array.from({ length: 7 }, (_, i) => `M${x} ${y + 8 + i * 13}l8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6 8 6`).join(''), 2.2, I.ochreLight) : who === 3 ? p(Array.from({ length: 6 }, (_, i) => `M${x} ${y + 8 + i * 18}h${w}v8h${-w}Z`).join(''), I.plumLight) : p(Array.from({ length: 12 }, (_, i) => ell(x + 10 + (i % 4) * 25 + (i > 3 && i < 8 ? 12 : 0), y + 16 + Math.floor(i / 4) * 26, 4)).join(''), I.brick);
const BACKS = ['M40 250Q24 60 90 34Q160 14 230 34Q296 60 280 250Z', box(52, 26, 216, 230, 22), 'M58 250Q46 110 34 60Q40 14 84 22Q160 -8 236 22Q280 14 286 60Q274 110 262 250Z', 'M60 250Q60 90 74 40Q110 26 160 34Q214 24 246 40Q260 90 260 250Z'];
const throwCloth = (k, color, d, fringe) => color ? g({}, solid(k, d, color, I.plum, { s: 5 }), line(fringe, 2.6, I.cream)) : null;

function frontView(k, who, mood, lap, color) { // 320 x 300
  const o = WHO[who], sh = 'M106 206Q100 138 118 124Q138 112 160 114Q182 112 202 124Q220 138 214 206Z';
  const sleeve = (d) => limb(k, d, 24, o.top, o.topD);
  const arms = lap ? [sleeve('M112 136Q82 168 100 196'), sleeve('M208 136Q240 168 222 196')]
    : mood === 'call' ? [sleeve('M112 138Q74 136 58 96'), hand(k, 53, 78, o, -22, 1), sleeve('M208 138Q246 136 262 96'), hand(k, 267, 78, o, 22, 1)]
      : mood === 'sulk' ? [sleeve('M208 138Q232 184 186 180L134 172'), sleeve('M112 138Q88 186 136 184L184 170'), hand(k, 192, 167, o)]
        : [sleeve('M112 138Q82 160 72 164'), hand(k, 62, 164, o), sleeve('M208 138Q238 160 248 164'), hand(k, 258, 164, o)];
  const chairArm = (x, m) => solid(k, `M${x - 26} 262V166Q${x - 26} 146 ${x} 146Q${x + 26} 146 ${x + 26} 166V262Z`, o.chair, o.chairD, { s: 9, tex: g({}, p(ell(x, 172, 13), o.chairD, { opacity: 0.5 }), m && line(`M${x - 10} 206l3 34M${x} 202l2 42M${x + 9} 208l1 30`, 2.4, I.cream)) });
  return g({},
    p(ell(166, 288, 136, 13), I.plum, { opacity: 0.35 }), p('M56 256h20l-4 34h-12ZM244 256h20l-4 34h-12Z', I.plum),
    solid(k, BACKS[who], o.chair, o.chairD, { s: 12, tex: who === 0 ? p([[80, 80], [120, 60], [200, 60], [240, 80], [70, 130], [250, 130]].map(([x, y]) => ell(x, y, 5)).join(''), I.plum) : who === 2 ? p([[66, 60], [96, 40], [222, 40], [254, 62], [74, 110], [246, 110], [108, 90], [212, 92]].map(([x, y]) => ell(x - 5, y, 5) + ell(x + 5, y, 5) + ell(x, y - 6, 5) + ell(x, y + 5, 5)).join(''), I.cream, { opacity: 0.85 }) : who === 3 ? line('M96 20V250M224 20V250M128 20V250M192 20V250', 5, I.plumMid) : line('M160 30V120M60 90Q100 96 160 90Q220 96 262 90', 3, I.brickDark) }),
    throwCloth(k, color, 'M112 14H208L212 58H108Z', 'M114 60v10M130 60v10M146 60v10M162 60v10M178 60v10M194 60v10M207 60v10'),
    solid(k, box(74, 196, 172, 66, 12), o.chair, o.chairD, { s: 9 }),
    solid(k, sh, o.top, o.topD, { s: 9, tex: knit(who, 100, 118, 120, 92) }),
    solid(k, 'M146 100H174V122Q160 134 146 122Z', o.skin, o.skinD, { s: 5 }),
    [-1, 1].map((m) => g({}, limb(k, `M${160 + m * 26} 222L${160 + m * 28} 272`, 28, o.legs, o.legsD), slipper(k, 160 + m * 32, 284, color || I.ochre, m), solid(k, `M${160 + m * 2} 196Q${160 + m * 26} 180 ${160 + m * 54} 200Q${160 + m * 56} 242 ${160 + m * 28} 244Q${160 + m * 4} 242 ${160 + m * 2} 196Z`, o.legs, o.legsD, { s: 6 }))),
    chairArm(56), chairArm(264, 1),
    lap ? null : g({ class: 'tcd-arms' }, arms),
    g({ transform: `translate(160 ${mood === 'sulk' && !lap ? 86 : 80}) scale(1.08)` }, head(k, who, lap ? 'happy' : mood)),
    lap ? [at(66, 74, 0.98, catParts(k, 'curl')), arms, hand(k, 104, 202, o), hand(k, 220, 202, o)] : null);
}
function sideView(k, who, mood, lap, color) { // 300 x 320, looking right
  const o = WHO[who], sleeve = (d) => limb(k, d, 24, o.top, o.topD);
  const arm = lap ? [sleeve('M108 148Q104 190 146 196'), hand(k, 158, 196, o)] : mood === 'call' ? [sleeve('M116 146Q160 158 214 122'), hand(k, 230, 112, o, 58, 1)]
    : mood === 'sulk' ? [sleeve('M108 148Q104 190 164 176'), hand(k, 172, 172, o)] : [sleeve('M108 148Q108 186 164 184'), hand(k, 178, 184, o)];
  return g({},
    p(ell(150, 306, 140, 13), I.plum, { opacity: 0.35 }), p('M40 270h20l-6 38h-10ZM180 270h20l-4 38h-10Z', I.plum),
    solid(k, who === 1 ? 'M24 276Q10 90 22 42Q30 22 70 26Q94 30 92 60L104 276Z' : 'M26 276Q-6 90 12 44Q40 8 84 24Q104 34 92 70L106 276Z', o.chair, o.chairD, { s: 11, tex: who === 3 ? line('M34 20L46 280M60 20L74 280', 5, I.plumMid) : line('M16 96Q56 104 96 92', 3, I.brickDark) }),
    throwCloth(k, color, 'M20 26Q50 8 90 26L92 84L22 88Z', 'M24 90v11M36 90v11M48 89v11M60 88v11M72 88v11M85 87v11'),
    solid(k, box(60, 208, 152, 62, 12), o.chair, o.chairD, { s: 9 }),
    // far leg, body, near leg
    limb(k, 'M206 214L212 286', 26, o.legsD, I.plum), slipper(k, 218, 296, color || I.ochre),
    mood === 'call' && !lap ? g({ class: 'tcd-arms' }, sleeve('M140 140Q176 130 206 92'), hand(k, 216, 78, o, 40, 1)) : null,
    solid(k, 'M82 222Q74 144 98 126Q124 114 148 130Q164 160 156 222Z', o.top, o.topD, { s: 9, tex: knit(who, 74, 120, 100, 100) }),
    solid(k, 'M106 104H138V128Q122 138 106 126Z', o.skin, o.skinD, { s: 5 }),
    solid(k, 'M92 226Q88 194 126 192L208 190Q234 192 234 220L236 286H204L200 236Q140 244 92 226Z', o.legs, o.legsD, { s: 8 }), slipper(k, 226, 300, color || I.ochre),
    solid(k, 'M44 276V200Q44 178 70 178H150Q174 180 174 200Q172 214 160 214V276Z', o.chair, o.chairD, { s: 10, tex: g({}, line('M58 206H150', 3, o.chairD), who === 3 ? line('M70 218V276M100 218V276M130 218V276', 5, I.plumMid) : line('M96 226l4 40M108 222l3 46M120 228l2 36', 2.4, I.cream)) }),
    g({ transform: `translate(124 ${mood === 'sulk' && !lap ? 88 : 80}) scale(1.08)` }, head(k, who, lap ? 'happy' : mood, 8)),
    lap ? g({ transform: 'translate(278 60) scale(-.86 .86)' }, catParts(k, 'curl')) : null, lap ? arm : g({ class: 'tcd-arms' }, arm));
}
function backView(k, who, mood, lap, color) { // 320 x 230, seen from behind
  const o = WHO[who], sleeve = (d) => limb(k, d, 24, o.top, o.topD), dy = mood === 'sulk' && !lap ? 12 : 0;
  return g({},
    lap ? g({}, plume(k, [[94, 150], [60, 140], [34, 104], [40, 70], [62, 60], [78, 88], [104, 120]], 20, 11, ['M20 80h80v11h-80Z', 'M20 108h90v11h-90Z']), solid(k, furry([[200, 100], [240, 92], [290, 120], [296, 170], [200, 180]], 18, 11, 0.7), I.fur, I.furDark), at(240, 100, 0.95, catHead(k, 0, 0, { mood: 'smug', tilt: 8 }))) : null,
    mood === 'call' && !lap ? g({ class: 'tcd-arms' }, sleeve('M112 128Q70 128 48 78'), hand(k, 42, 58, o, -20, 1), sleeve('M208 128Q250 128 272 78'), hand(k, 278, 58, o, 20, 1)) : null,
    solid(k, `M96 210Q88 ${128 + dy} 128 ${110 + dy}H192Q232 ${128 + dy} 224 210Z`, o.top, o.topD, { s: 9, tex: knit(who, 90, 100, 140, 110) }),
    g({ transform: `translate(${lap ? 154 : 160} ${64 + dy})` }, g({ class: 'tcd-head' }, solid(k, 'M-13 28H13V54H-13Z', o.skin, o.skinD), solid(k, furry([[-48, 8], [-42, -26], [0, -42], [42, -26], [48, 8], [32, 36], [-32, 36]], 20, 9, 0), o.hair, I.plum, { s: 8 }),
      line('M-32 2q-3 14 4 24M-14 0q-4 16 1 30M6 -1q4 16 -1 32M25 1q5 13 0 24', 2.6, I.brickLight, { opacity: 0.55 }), line('M-36 -20Q0 -6 36 -20', 7, I.ochre), line('M-36 -20Q0 -6 36 -20', 2, I.ochreLight))),
    solid(k, 'M34 240V150Q36 122 66 122Q96 122 100 146Q160 132 220 146Q224 122 254 122Q284 122 286 150V240Z', o.chair, o.chairD, { s: 11, tex: g({}, p([[130, 176], [190, 176], [160, 198], [100, 200], [220, 200]].map(([x, y]) => ell(x, y, 5)).join(''), I.plum), line('M246 160l4 36M258 156l3 44M270 162l2 32', 2.4, I.cream)) }),
    throwCloth(k, color, 'M112 138Q160 130 208 138L212 188H108Z', 'M112 190v11M126 190v11M140 190v11M154 190v11M168 190v11M182 190v11M196 190v11M208 190v11'));
}
const VIEW = ['back', 'side', 'front', 'side'], DIM = { back: [320, 236], side: [300, 320], front: [320, 300] };
export function figure({ seat = 0, mood = 'calm', lap = false, color, view = VIEW[seat], size } = {}) {
  if (view === 'side' && seat % 2 === 0) view = 'front';
  if (view === 'back' && seat !== 0) view = 'front';
  const [w, t] = DIM[view], k = sheet(w, t, { size }, 'tcd-figure'), draw = { back: backView, side: sideView, front: frontView }[view](k, seat, mood, lap, color);
  return k.add(view === 'side' && seat === 3 ? g({ transform: 'translate(300 0) scale(-1 1)' }, draw) : draw);
}

// ---------- pieces ----------
const PAW = 'M50 48C64 48 80 66 76 80C73 91 60 86 50 86C40 86 27 91 24 80C20 66 36 48 50 48Z' + ell(20, 46, 10, 13) + ell(38, 26, 11, 14) + ell(62, 26, 11, 14) + ell(80, 46, 10, 13);
const PILLOW = 'M8 8Q50 17 92 8Q99 3 97 14Q86 50 95 90Q99 99 88 96Q50 86 12 96Q1 99 5 88Q14 50 4 14Q1 3 8 8Z';
const SLUMP = 'M4 44Q22 36 40 46Q60 34 82 42Q99 38 97 54Q92 72 98 88Q100 99 88 97Q50 91 12 98Q0 100 3 88Q9 70 2 54Q0 46 4 44Z';
export function cushion({ n = 1, state = 'up', size } = {}) {
  const k = sheet(100, 100, { size }, 'tcd-cushion tcd-' + state), off = state === 'cancelled';
  if (state === 'spent') return k.add(p(PILLOW, I.plum, { opacity: 0.35 }), line(PILLOW, 2, I.creamDark, { 'stroke-dasharray': '5 6', opacity: 0.6 }), g({ opacity: 0.4 }, word(String(n), 50, 28, 44, I.creamDark, { middle: true })));
  const [a, b] = off ? [I.fur, I.furDark] : state === 'back' ? [I.plumLight, I.plumMid] : n > 5 ? [I.brick, I.brickDark] : n > 2 ? [I.ochre, I.ochreDark] : [I.sage, I.sageDark], d = off ? SLUMP : PILLOW;
  const tassel = [[8, off ? 48 : 12, 225], [92, off ? 46 : 12, -45], [92, 92, 45], [8, 92, 135]].map(([x, y, r]) => g({ transform: `translate(${x} ${y}) rotate(${r})` }, line('M0 0H9M7 -3L12 -5M8 0H13M7 3L12 5', 2.4, I.ochreLight)));
  const kids = [p(d, I.plum, { transform: 'translate(3 5)', opacity: 0.35 })];
  if (state === 'best') kids.push(p(PILLOW, 'none', { stroke: I.ochreLight, 'stroke-width': 13, 'stroke-linejoin': 'round' }), line(PILLOW, 7, I.cream));
  kids.push(tassel, solid(k, d, a, b, { s: 6, w: 2.6 }));
  if (state === 'back') kids.push(line('M18 20Q50 27 82 20Q76 50 81 81Q50 74 19 81Q24 50 18 20Z', 1.8, I.cream, { 'stroke-dasharray': '4 3.4' }), at(25, 24, 0.5, p(PAW, I.cream)));
  else if (off) kids.push(line('M13 50L87 91M87 50L13 91', 6, I.plum, { opacity: 0.9 }), line('M13 50L87 91M87 50L13 91', 3, I.brickLight), g({ transform: 'translate(50 51) skewX(-8) scale(1 .72)' }, word(String(n), 0, 0, 54, I.cream, { middle: true, shadow: I.plum })));
  else {
    kids.push(line('M15 17Q50 24 85 17Q79 50 84 84Q50 77 16 84Q21 50 15 17Z', 1.6, I.cream, { 'stroke-dasharray': '4 3.4', opacity: 0.85 }), word(String(n), 50, 23, 50, I.cream, { middle: true, shadow: I.plum, drop: 6 }));
  }
  return k.add(...kids);
}
export function cardsLeft({ left = [1, 2, 3, 4, 5, 6, 7], rows = 1, size } = {}) {
  const cols = rows === 2 ? 4 : 7, k = sheet(cols * 38, rows * 38, { size }, 'tcd-left');
  for (let i = 0; i < 7; i++) {
    const n = i + 1, x = (i % cols) * 38 + 19 + (rows === 2 && i > 3 ? 19 : 0), y = Math.floor(i / cols) * 38 + 19;
    if (!left.includes(n)) k.add(p(ell(x, y, 11), I.plum, { opacity: 0.55 }), line(ell(x, y, 11), 1.6, I.creamDark, { opacity: 0.45, 'stroke-dasharray': '3 4' }));
    else k.add(p(ell(x + 1.5, y + 2.5, 17), I.plum, { opacity: 0.6 }), p(ell(x, y, 17), I.cream, { stroke: I.plum, 'stroke-width': 2 }), line(ell(x, y, 13.6), 1.2, I.ochreDark), word(String(n), x, y - 9.5, 19, I.plum, { middle: true }));
  }
  return k.svg;
}
export function paw({ size, on = true } = {}) { const k = sheet(100, 100, { size }, 'tcd-paw'); return k.add(on ? [p(PAW, I.plum, { transform: 'translate(3 4)' }), p(PAW, I.ochreLight, { stroke: I.plum, 'stroke-width': 4 })] : line(PAW, 3.5, I.creamDark, { opacity: 0.55, 'stroke-dasharray': '6 6' })); }
export function bell({ size } = {}) {
  const k = sheet(100, 100, { size }, 'tcd-bell');
  return k.add(solid(k, ell(50, 82, 9), I.brick, I.brickDark), solid(k, 'M50 14Q76 18 76 48Q76 64 88 76Q50 84 12 76Q24 64 24 48Q24 18 50 14Z', I.ochreLight, I.ochreDark, { s: 9 }), line('M35 36Q38 26 46 24', 4, I.cream), line('M44 14Q44 5 50 5Q56 5 56 14', 4), line('M4 34Q0 46 5 58M96 34Q100 46 95 58', 3.4, I.ochreLight));
}

// ---------- the room ----------
export const SIGN = { x: 1030, y: 30, w: 368, h: 104 };
export const SEATS = [
  { chair: { x: 570, y: 632, w: 300, h: 221 }, card: { x: 936, y: 758 }, info: { x: 466, y: 764 } },
  { chair: { x: 22, y: 276, w: 296, h: 316 }, card: { x: 372, y: 446 }, info: { x: 168, y: 650 } },
  { chair: { x: 596, y: 12, w: 248, h: 233 }, card: { x: 908, y: 178 }, info: { x: 496, y: 150 } },
  { chair: { x: 1122, y: 276, w: 296, h: 316 }, card: { x: 1068, y: 446 }, info: { x: 1272, y: 650 } },
];
export const CAT_SIZE = 178;
// the rug lies in perspective: u and v run from -1 to 1
const rug = (u, v) => { const z = 1 - 0.13 * v; return [720 + u * 266 / z, -1396 + 1846 / z]; };
export function catSpot(steps = [0, 0, 0, 0]) { const v = steps[0] - steps[2], [x, y] = rug((steps[3] - steps[1]) * 0.52, v * 0.52); return { x: f1(x), y: f1(y + 14), scale: 1 + v * 0.07 }; }
const quad = (a, b = a) => poly([rug(-a, -b), rug(a, -b), rug(a, b), rug(-a, b)]);
const disc = (u, v, r, n = 28) => poly(Array.from({ length: n }, (_, i) => rug(u + r * Math.cos(i / n * 6.2832), v + r * Math.sin(i / n * 6.2832))));

export function background({ size } = {}) {
  const k = sheet(1440, 848, { size, slice: 'xMidYMid slice' }, 'tcd-background'), seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const glow = k.id + 'l', dark = k.id + 'd', turn4 = (f) => [[0, 1], [-1, 0], [0, -1], [1, 0]].map(([x, y]) => f((a, b) => rug(x * a - y * b, y * a + x * b)));
  k.defs.append(h('radialGradient', { id: glow, gradientUnits: 'userSpaceOnUse', cx: 215, cy: 150, r: 900 }, h('stop', { offset: 0, 'stop-color': I.ochreLight, 'stop-opacity': 0.75 }), h('stop', { offset: 0.35, 'stop-color': I.ochre, 'stop-opacity': 0.28 }), h('stop', { offset: 1, 'stop-color': I.ochre, 'stop-opacity': 0 })),
    h('radialGradient', { id: dark, gradientUnits: 'userSpaceOnUse', cx: 640, cy: 380, r: 960 }, h('stop', { offset: 0.5, 'stop-color': I.plum, 'stop-opacity': 0 }), h('stop', { offset: 1, 'stop-color': I.plum, 'stop-opacity': 0.75 })));
  const rows = [168, 196, 230, 270, 317, 371, 433, 503, 582, 670, 768, 880];
  const sprig = (x, y) => `M${x} ${y + 14}Q${x + 2} ${y} ${x} ${y - 14}M${x} ${y + 4}Q${x - 12} ${y + 2} ${x - 12} ${y - 9}M${x} ${y + 4}Q${x + 12} ${y + 2} ${x + 12} ${y - 9}`;
  k.add(
    // wall and floor
    p('M0 0H1440V170H0Z', I.plumMid), line(seq(48, (i) => sprig(30 + (i % 24) * 60 + (i > 23 ? 30 : 0), i > 23 ? 106 : 38)).join(''), 3, I.plumLight, { opacity: 0.6 }),
    p('M0 142H1440V170H0Z', I.creamDark), line('M0 142H1440M0 150H1440', 2.4),
    p('M0 168H1440V848H0Z', '#8A5238'), rows.slice(0, -1).map((y, i) => p(`M0 ${y}H1440V${rows[i + 1]}H0Z`, i % 2 ? '#7C4732' : '#905A3C')),
    line(rows.map((y, i) => `M0 ${y}H1440` + seq(5, (j) => { const x = (i * 211 + j * 330) % 1500; return `M${x} ${y}V${rows[i + 1] || 900}`; }).join('')).join(''), 2.6, I.plum, { opacity: 0.7 }),
    p('M0 168H1440V848H0Z', k.grain), p('M0 168H1440V178H0Z', I.plum, { opacity: 0.45 }),
    // a mouse who has seen it all before
    p('M978 168V150Q978 134 992 134Q1006 134 1006 150V168Z', I.plum), solid(k, 'M984 168Q982 150 992 148Q1002 150 1000 168Z', I.fur, I.furDark, { s: 3, w: 1.6 }), p(ell(985, 149, 5) + ell(999, 149, 5), I.brickLight, { stroke: I.plum, 'stroke-width': 1.6 }), p(ell(989, 156, 1.6) + ell(995, 156, 1.6), I.plum),
    // the sampler on the wall
    p(box(1018, 24, 404, 128, 6), I.plum, { opacity: 0.5 }), solid(k, box(1012, 14, 404, 134, 6), I.ochre, I.ochreDark, { s: 5 }), solid(k, box(1024, 25, 380, 112, 3), I.cream, I.creamDark, { s: 3, w: 2.4 }),
    line(box(1031, 32, 366, 98, 2), 2, I.brick, { 'stroke-dasharray': '7 5' }),
    // fireplace
    solid(k, box(58, 26, 316, 170, 4), I.brick, I.brickDark, { s: 10, tex: line(seq(8, (r) => `M58 ${46 + r * 20}H374` + seq(9, (c) => `M${70 + c * 38 + (r % 2) * 19} ${46 + r * 20}v20`).join('')).join(''), 2.4, I.brickDark) }),
    solid(k, 'M118 198V92Q216 40 314 92V198Z', '#26101F', '#26101F', { s: 0 }),
    g({ class: 'tcd-flame' }, p('M146 194Q134 150 160 126Q162 146 174 146Q172 104 208 78Q206 112 228 122Q240 112 238 98Q270 128 262 154Q272 150 274 140Q294 170 282 194Z', I.brick), p('M164 194Q156 164 176 150Q182 160 190 158Q190 128 212 112Q212 136 230 146Q240 144 242 136Q258 160 252 194Z', I.ochre), p('M188 194Q184 174 200 166Q206 170 210 150Q230 170 228 194Z', I.cream)),
    limb(k, 'M150 194L280 184', 13, I.ochreDark, I.plumMid), limb(k, 'M156 184L284 196', 13, I.ochreDark, I.plumMid),
    solid(k, box(36, 12, 360, 24, 4), I.creamDark, I.ochreDark, { s: 5 }), solid(k, 'M26 224L58 194H374L408 224Z', I.fur, I.furDark, { s: 5 }),
    // light from the fire
    p('M0 0H1440V848H0Z', `url(#${glow})`),
    // rug
    p(quad(1.02), I.plum, { opacity: 0.45, transform: 'translate(10 12)' }),
    line(seq(41, (i) => { const u = -1 + i / 20, [a, b] = rug(u, -1), [c, d] = rug(u, 1); return `M${f1(a)} ${f1(b)}l${i % 2 ? 2 : -2} -9M${f1(c)} ${f1(d)}l${i % 3 - 1} 13`; }).join(''), 3.4, I.cream),
    p(quad(1), I.cream), p(quad(0.965), I.sageDark), p(quad(0.86), I.cream), p(quad(0.835), I.brick),
    turn4((m) => seq(16, (i) => p(poly([m(0.95, -0.9 + i * 0.12 - 0.05), m(0.875, -0.9 + i * 0.12), m(0.95, -0.9 + i * 0.12 + 0.05)]), i % 2 ? I.ochreLight : I.sageLight))),
    turn4((m) => p(poly([m(0.81, 0), m(0.7, -0.13), m(0.73, 0), m(0.7, 0.13)]), I.ochreLight)),
    line(seq(3, (i) => { const c = (i - 1) * 0.52, a = rug(-0.52, c), b = rug(0.52, c), d = rug(c, -0.52), e = rug(c, 0.52); return `M${a.map(f1).join(' ')}L${b.map(f1).join(' ')}M${d.map(f1).join(' ')}L${e.map(f1).join(' ')}`; }).join(''), 4, I.ochreLight, { 'stroke-dasharray': '10 9' }),
    seq(9, (i) => { const u = (i % 3 - 1) * 0.52, v = (Math.floor(i / 3) - 1) * 0.52, mid = i === 4, r = mid ? 0.23 : 0.17, n = mid ? 28 : 4, [x, y] = rug(u, v); return g({}, p(disc(u, v, r, n), I.plum), p(disc(u, v, r * 0.88, n), mid ? I.ochre : I.creamDark), p(disc(u, v, r * 0.7, n), mid ? I.cream : I.brickDark), g({ transform: `translate(${f1(x)} ${f1(y)}) scale(${mid ? 0.56 : 0.32} ${mid ? 0.48 : 0.27}) translate(-50 -56)` }, p(PAW, mid ? I.brick : I.creamDark))); }),
    line(seq(66, (i) => { const v = -0.985 + i * 0.0303, a = rug(-1, v), b = rug(1, v); return `M${f1(a[0])} ${f1(a[1])}H${f1(b[0])}`; }).join(''), 1.5, I.plum, { opacity: 0.2 }), line(quad(1), 3),
    // bottom left: wool, and what became of it
    p(ell(150, 838, 130, 14), I.plum, { opacity: 0.4 }), line('M196 806Q262 838 300 806T352 822Q378 842 400 818', 5), line('M196 806Q262 838 300 806T352 822Q378 842 400 818', 2.6, I.brickLight),
    [[84, 770, 30, I.ochre, I.ochreDark], [134, 760, 34, I.brick, I.brickDark], [182, 774, 28, I.sage, I.sageDark]].map(([x, y, r, a, b]) => g({}, solid(k, ell(x, y, r), a, b, { s: 7 }), line(`M${x - r * 0.7} ${y - 4}Q${x} ${y - r} ${x + r * 0.7} ${y - 8}M${x - r * 0.8} ${y + 6}Q${x} ${y - r * 0.4} ${x + r * 0.8} ${y + 4}`, 2, b))),
    solid(k, 'M44 778H222L206 842H60Z', I.creamDark, I.ochreDark, { s: 8, tex: line(seq(4, (r) => `M40 ${790 + r * 14}H226`).join('') + seq(12, (c) => `M${50 + c * 16} 778V846`).join(''), 2.4, I.ochreDark) }), line('M94 744L70 716M118 738L142 706', 5), p(ell(70, 716, 5) + ell(142, 706, 5), I.cream, { stroke: I.plum, 'stroke-width': 2 }),
    // bottom right: the very expensive cat bed nobody sleeps in, and its box, which somebody does
    p(ell(1240, 836, 190, 14), I.plum, { opacity: 0.4 }), solid(k, 'M1062 800Q1062 764 1142 762Q1222 764 1222 800Q1222 838 1142 840Q1062 838 1062 800Z', I.plumLight, I.plumMid, { s: 8 }), solid(k, ell(1142, 790, 56, 17), I.cream, I.creamDark, { s: 5 }), line('M1206 800Q1224 806 1226 816', 2.4), solid(k, 'M1218 814L1238 812L1242 834L1220 836Z', I.ochreLight, I.ochre, { s: 2, w: 2 }), line('M1225 822l8 0M1225 828l10 -1', 2),
    solid(k, 'M1262 768L1392 760L1386 840L1272 844Z', I.ochreDark, '#7A4A1E', { s: 9 }), p('M1262 768L1286 750L1404 744L1392 760Z', '#4A2A18', { stroke: I.plum, 'stroke-width': 3 }), line('M1262 768L1244 790M1392 760L1416 778', 9, I.plum), line('M1262 768L1244 790M1392 760L1416 778', 4, I.ochre), g({ transform: 'translate(1312 784) rotate(-3) scale(.44)' }, p(PAW, I.plum)), strands('M1290 752l-4 -8M1312 750l2 -9M1340 748l6 -7M1364 747l-1 -9', I.furLight),
    p('M0 0H1440V848H0Z', `url(#${dark})`), p('M0 0H1440V848H0Z', k.grain, { opacity: 0.5 }));
  return k.svg;
}

export function phoneBackground({ color = I.sage, lap = false } = {}) {
  const k = sheet(430, 932, { slice: 'xMidYMax slice' }, 'tcd-phone'), seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  k.add(p('M0 0H430V932H0Z', I.plumMid), g({ opacity: 0.16 }, seq(66, (i) => { const r = Math.floor(i / 6), x = (i % 6) * 84 - 20 + (r % 2) * 42, y = r * 84 - 10; return at(x, y, 0.36, g({ transform: `rotate(${r % 2 ? 14 : -14} 50 50)` }, p(PAW, I.cream))); })), p('M0 0H430V932H0Z', k.grain),
    p('M0 0H240Q120 220 0 380Z', I.ochre, { opacity: 0.13 }),
    solid(k, 'M-20 950V846Q-10 806 40 804H390Q440 806 450 846V950Z', I.brick, I.brickDark, { s: 10 }),
    solid(k, 'M44 950Q34 812 118 800Q200 798 214 846Q230 798 312 800Q396 812 386 950Z', color, I.plumMid, { s: 12, tex: line(seq(12, (i) => `M${20 + i * 36} 780V950`).join('') + seq(5, (i) => `M20 ${822 + i * 28}H410`).join(''), 4, I.cream, { opacity: 0.35 }) }),
    line('M214 846Q210 890 214 932', 3));
  if (lap) k.add(at(80, 658, 1.35, catParts(k, 'curl')));
  return k.svg;
}

// ---------- box art ----------
export function coverArt({ size } = {}) {
  const k = sheet(400, 400, { size, slice: 'xMidYMid slice' }, 'tcd-cover'), seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const reach = (x, y, r, who, m) => g({ transform: `translate(${x} ${y}) rotate(${r}) scale(${1.5 * m} 1.5)` }, limb(k, 'M0 14L0 90', 24, WHO[who].top, WHO[who].topD), solid(k, box(-16, 10, 32, 13, 5), I.cream, I.creamDark, { s: 3 }), hand(k, 0, 0, WHO[who], 0, 1));
  return k.add(p('M0 0H400V400H0Z', I.brick), seq(12, (i) => p(poly([[200, 214], ...[-0.13, 0.13].map((a) => [200 + 420 * Math.cos(i * 0.5236 + a), 214 + 420 * Math.sin(i * 0.5236 + a)])]), I.ochre)),
    p(ell(200, 230, 150, 142), I.plum), p(ell(200, 230, 143, 135), I.ochreLight), p(ell(200, 230, 132, 124), I.sageDark), p('M0 0H400V400H0Z', k.grain),
    word('THE', 200, 13, 27, I.cream, { middle: true, shadow: I.plum, gap: 16, drop: 9 }), word('CAT', 200, 46, 104, I.cream, { middle: true, shadow: I.plum, gap: 18, drop: 6 }),
    reach(46, 214, 62, 0, 1), reach(354, 214, -62, 3, -1), reach(58, 296, 100, 2, 1), reach(342, 296, -100, 1, -1),
    p(ell(202, 318, 92, 12), I.plum, { opacity: 0.5 }), at(96, 128, 1.05, catParts(k, 'sit')),
    p('M0 326Q100 316 200 324T400 320V400H0Z', I.plum), line('M0 333Q100 323 200 331T400 327', 2.4, I.ochreLight, { 'stroke-dasharray': '8 6' }), word('DECIDES', 200, 341, 47, I.ochreLight, { middle: true, gap: 13, shadow: '#1F0E1C' }));
}
