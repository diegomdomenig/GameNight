// Follow My Lantern: all drawings. A night forest in felt and embroidery; the light comes from the lanterns and the moon, upper left.
import { h } from '/public/client.js';

export const C = {
  night: '#0F2220', moss: '#16302B', fern: '#2F5D4A', bark: '#4A3528', cream: '#F6EBCB', amber: '#FFC45C', amberDark: '#B9742A',
  ice: '#9AD8FF', iceDark: '#3F7FA8', coral: '#E8785A', ink: '#1B1410',
};
const TEAM = [{ c: C.amber, d: C.amberDark }, { c: C.ice, d: C.iceDark }];
const f1 = (n) => Math.round(n * 10) / 10;

// ---------- tools: every drawing is a string, wrapped once by h() ----------
let count = 0;
function rand(seed) { let a = (seed * 2654435761 + 12345) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hairs = (seed, n) => { const r = rand(seed); let d = ''; for (let i = 0; i < n; i++) d += `M${f1(r() * 64)} ${f1(r() * 64)}q${f1(r() * 6 - 3)} ${f1(r() * 6 - 3)} ${f1(r() * 10 - 5)} ${f1(r() * 10 - 5)}`; return d; };
const LIGHT = hairs(3, 60), DARK = hairs(8, 60);

export function kit() {
  const id = 'fml' + (++count), defs = [
    `<pattern id="${id}w" width="64" height="64" patternUnits="userSpaceOnUse"><path d="${LIGHT}" stroke="#fff" stroke-opacity=".13" fill="none"/><path d="${DARK}" stroke="#000" stroke-opacity=".17" fill="none"/></pattern>`];
  let n = 0;
  const k = {
    id, defs, wool: `url(#${id}w)`,
    clip(d) { const c = id + 'c' + n++; defs.push(`<clipPath id="${c}"><path d="${d}"/></clipPath>`); return `url(#${c})`; },
    glow(color, a = 0.8) { const c = id + 'g' + n++; defs.push(`<radialGradient id="${c}"><stop offset="0" stop-color="${color}" stop-opacity="${a}"/><stop offset=".45" stop-color="${color}" stop-opacity="${f1(a * 40) / 100}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`); return `url(#${c})`; },
    down(...stops) { const c = id + 'l' + n++; defs.push(`<linearGradient id="${c}" x2="0" y2="1">${stops.map((s, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${s}"/>`).join('')}</linearGradient>`); return `url(#${c})`; },
    // One cut piece of felt: soft shadow, wool, a lit upper edge, a blanket stitch round the rim
    felt(d, fill, { st = C.cream, so = 0.75, sw = 9, gap = 8, sh = 4, hi = 0.22 } = {}) {
      return `${sh ? `<path d="${d}" transform="translate(${f1(sh * 0.5)} ${sh})" opacity=".38"/>` : ''}<g clip-path="${k.clip(d)}"><path d="${d}" fill="${fill}"/><path d="${d}" fill="${k.wool}"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity="${hi}" stroke-width="7" transform="translate(1.5 2)"/><path d="${d}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="7" transform="translate(-1.5 -2)"/>${st ? `<path d="${d}" fill="none" stroke="${st}" stroke-opacity="${so}" stroke-width="${sw}" stroke-dasharray="1.7 ${gap}"/>` : ''}</g>`;
    },
  };
  return k;
}
const wrap = (k, w, t, body, cls, slice) => {
  const svg = h('svg', { viewBox: `0 0 ${w} ${t}`, class: 'fml-art ' + cls, 'aria-hidden': 'true', preserveAspectRatio: slice ? 'xMidYMid slice' : 'xMidYMid meet', style: { display: 'block', overflow: slice ? 'hidden' : 'visible' } });
  svg.innerHTML = `<defs>${k.defs.join('')}</defs>${body}`;
  return svg;
};
export const at = (x, y, s, body, more = '') => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})${more}">${body}</g>`;
const ell = (x, y, a, b = a) => `M${f1(x - a)} ${f1(y)}a${f1(a)} ${f1(b)} 0 1 1 ${f1(2 * a)} 0a${f1(a)} ${f1(b)} 0 1 1 ${f1(-2 * a)} 0Z`;
const box = (x, y, w, t, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + t - r}Q${x + w} ${y + t} ${x + w - r} ${y + t}H${x + r}Q${x} ${y + t} ${x} ${y + t - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const thread = (d, c, w = 2, dash = '6 4', o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${dash ? `stroke-dasharray="${dash}"` : ''} opacity="${o}"/>`;
const button = (x, y, r, c = C.cream, t = C.ink) => `<circle cx="${x + r * 0.1}" cy="${y + r * 0.18}" r="${r}" opacity=".4"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.72)}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="${f1(r * 0.13)}"/><path d="M${f1(x - r * 0.25)} ${f1(y - r * 0.25)}l${f1(r * 0.5)} ${f1(r * 0.5)}m0 ${f1(-r * 0.5)}l${f1(-r * 0.5)} ${f1(r * 0.5)}" stroke="${t}" stroke-width="${f1(r * 0.16)}" stroke-linecap="round"/>`;
// Smooth closed curve through points
function smooth(pts) { const n = pts.length; let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], e = pts[(i + 2) % n]; d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`; } return d + 'Z'; }
const leafD = (l, w) => `M0 0C${f1(l * 0.25)} ${-w} ${f1(l * 0.7)} ${-w} ${l} 0C${f1(l * 0.7)} ${w} ${f1(l * 0.25)} ${w} 0 0Z`;
const leaf = (k, x, y, l, w, a, c, st = C.cream) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})">${k.felt(leafD(l, w), c, { st: null, sh: 4, hi: 0.14 })}${thread(`M${f1(l * 0.12)} 0H${f1(l * 0.86)}`, st, 1.8, '6 4', 0.5)}</g>`;

// ---------- small stitched emblems, drawn round 0 0, about 40 wide ----------
const miniMoth = (c = C.amber, d = '#6B3E17') => `<g stroke="${d}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M0 -4C-9 -20 -23 -16 -21 -4C-20 4 -9 6 0 4C-10 5 -15 12 -10 16C-5 18 -1 12 0 6C1 12 5 18 10 16C15 12 10 5 0 4C9 6 20 4 21 -4C23 -16 9 -20 0 -4Z" fill="${c}"/><path d="M-2 -10Q-4 -18 -9 -20M2 -10Q4 -18 9 -20" fill="none"/><path d="${ell(0, 0, 4, 11)}" fill="${C.cream}"/></g><circle cx="-13" cy="-6" r="3" fill="${d}"/><circle cx="13" cy="-6" r="3" fill="${d}"/>`;
const miniHog = (c = C.iceDark, d = '#17384D') => `<path d="M-20 12L-23 5L-18 4L-21 -4L-15 -4L-15 -12L-9 -9L-6 -17L-1 -11L5 -16L7 -8L13 -9L12 -1L16 12Z" fill="${c}" stroke="${d}" stroke-width="2" stroke-linejoin="round"/><path d="M4 12C2 2 8 -4 13 -1C17 2 20 5 23 8C24 11 21 13 17 13Z" fill="${C.cream}" stroke="${d}" stroke-width="2" stroke-linejoin="round"/><circle cx="23" cy="8" r="2.8" fill="${C.ink}"/><circle cx="13" cy="5" r="1.9" fill="${C.ink}"/><path d="M-10 14v3M8 14v3" stroke="${d}" stroke-width="4" stroke-linecap="round"/>`;
const snail = (cap = false) => `<path d="M-20 14C-8 9 8 10 20 14C27 14 28 5 24 1C20 -1 17 3 16 8L-18 13Z" fill="#CDBF98" stroke="#4C4A3C" stroke-width="1.8" stroke-linejoin="round"/><path d="${ell(-1, 1, 14, 13)}" fill="#8C8468" stroke="#4C4A3C" stroke-width="1.8"/><path d="M-1 1C2 -3 7 1 4 6C-1 11 -10 7 -9 -1C-7 -9 4 -10 9 -4" fill="none" stroke="#4C4A3C" stroke-width="1.8" stroke-dasharray="4 2.6"/><path d="M20 6q2 2 4 0" fill="none" stroke="#4C4A3C" stroke-width="1.6" stroke-linecap="round"/>${cap ? `<path d="M18 1C20 -8 29 -10 34 -3L27 2Z" fill="${C.coral}" stroke="#4C2A20" stroke-width="1.4"/><circle cx="35" cy="-2" r="3" fill="${C.cream}"/>` : ''}`;

// ---------- lantern: round and amber, or square and blue; 120 x 160, held at 60 10 ----------
export function lanternS(k, team, lit = true) {
  const { c, d } = TEAM[team], glass = lit ? c : '#4D5A55', metal = '#3A2A22', o = { st: null, sh: 3 };
  const frame = `<path d="M40 42C36 4 84 4 80 42" fill="none" stroke="#1B1410" stroke-width="8"/><path d="M40 42C36 4 84 4 80 42" fill="none" stroke="#A9865A" stroke-width="4"/>`;
  const flame = lit ? `<ellipse cx="60" cy="93" rx="22" ry="26" fill="${k.glow('#FFFFFF', 1)}"/><path d="M60 68C74 84 74 104 60 110C46 104 48 84 60 68Z" fill="#FFF9DF"/><path d="M60 84C67 92 66 103 60 107C54 103 54 92 60 84Z" fill="${team ? '#CDEBFF' : '#FFDF8E'}"/>` : `<path d="M60 108V94q5 -3 2 -8" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`;
  const body = team
    ? k.felt(box(24, 52, 72, 80, 7), glass, { st: C.cream, so: lit ? 0.9 : 0.4, sh: 3 }) + flame + `<path d="M43 53V131M77 53V131" stroke="${d}" stroke-width="4" opacity=".75"/>`
    : k.felt(ell(60, 92, 43, 41), glass, { st: C.cream, so: lit ? 0.9 : 0.4, sh: 3 }) + flame + `<path d="M46 54Q24 92 46 130M74 54Q96 92 74 130" fill="none" stroke="${d}" stroke-width="4" opacity=".75"/>`;
  const caps = team ? k.felt('M20 54L38 36H82L100 54Z', metal, o) + k.felt(box(18, 129, 84, 14, 4), metal, o) : k.felt('M34 56C36 38 84 38 86 56Z', metal, o) + k.felt(box(34, 128, 52, 14, 6), metal, o);
  return (lit ? `<circle cx="60" cy="92" r="105" fill="${k.glow(c, 0.62)}"/>` : '') + frame + body + caps + thread(team ? 'M28 136H92' : 'M42 135H78', '#D5B27C', 2, '5 4');
}

// ---------- the two animals; 220 x 240; both drawn with the lantern on the right, the moth is mirrored at the end ----------
const tube = (d, c, w = 15) => `<path d="${d}" fill="none" stroke="${C.ink}" stroke-opacity=".6" stroke-width="${w + 4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.8" stroke-dasharray="4 5"/>`;
const hand = (x, y, c) => `<circle cx="${x}" cy="${y}" r="10.5" fill="${c}" stroke="${C.ink}" stroke-opacity=".6" stroke-width="2"/>`;
const FREE = { think: ['M80 160C46 182 48 142 84 134', 86, 133], point: ['M82 156C60 156 44 142 24 124', 22, 122], happy: ['M82 156C58 152 44 126 38 96', 38, 94], oops: ['M80 160C44 170 42 136 66 118', 68, 117] };
function limbs(k, team, pose, lantern, c) {
  const [d, x, y] = FREE[pose], up = pose === 'happy', hx = 176, hy = up ? 96 : 138;
  const finger = pose === 'point' ? tube('M22 122L8 112', c, 6) : '';
  const other = lantern ? tube(`M138 156C156 ${up ? 154 : 172} 172 ${up ? 134 : 162} ${hx} ${hy + 4}`, c) + at(hx - 30, hy - 5, 0.5, lanternS(k, team, true)) + hand(hx, hy, c)
    : pose === 'happy' ? tube('M138 156C162 152 176 126 182 96', c) + hand(182, 94, c) : pose === 'oops' ? tube('M140 160C176 170 178 136 154 118', c) + hand(152, 117, c) : tube('M138 156C160 164 164 184 156 196', c) + hand(156, 197, c);
  return tube(d, c) + finger + hand(x, y, c) + other;
}
function face(pose, ex, ey, my, big) {
  const [a, b] = [110 - ex, 110 + ex], dark = `fill="${C.ink}"`;
  const eye = (x) => pose === 'happy' ? `<path d="M${x - 9} ${ey + 3}Q${x} ${ey - 10} ${x + 9} ${ey + 3}" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/>`
    : pose === 'oops' ? `<circle cx="${x}" cy="${ey}" r="${big + 3}" fill="#fff" stroke="${C.ink}" stroke-width="2.5"/><circle cx="${x}" cy="${ey + 1}" r="4.5" ${dark}/>`
      : `<ellipse cx="${x}" cy="${ey}" rx="${big}" ry="${big + 1.5}" ${dark}/><circle cx="${x + (pose === 'think' ? 2 : -3)}" cy="${ey - 4.5}" r="3.4" fill="#fff"/><circle cx="${x + 2.5}" cy="${ey + 4}" r="1.6" fill="#fff" opacity=".7"/>`;
  const mouth = { think: `M104 ${my + 2}q5 -4 9 0t7 -1`, point: `M101 ${my - 1}Q110 ${my + 9} 119 ${my - 1}`, happy: `M98 ${my - 2}Q110 ${my + 18} 122 ${my - 2}Z`, oops: ell(110, my + 4, 5.5, 6.5) }[pose];
  const solid = pose === 'happy' || pose === 'oops';
  const brow = pose === 'think' ? `<path d="M${a - 8} ${ey - 16}l14 -4M${b - 6} ${ey - 19}l14 3" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>` : pose === 'oops' ? `<path d="M${a - 9} ${ey - 15}l12 -7M${b + 9} ${ey - 15}l-12 -7" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>` : '';
  return eye(a) + eye(b) + brow + `<ellipse cx="${a - 9}" cy="${ey + 14}" rx="7" ry="4.5" fill="${C.coral}" opacity=".6"/><ellipse cx="${b + 9}" cy="${ey + 14}" rx="7" ry="4.5" fill="${C.coral}" opacity=".6"/><path d="${mouth}" fill="${solid ? '#7A2A26' : 'none'}" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const boots = (k, c) => k.felt(ell(90, 223, 17, 10), c, { st: null }) + k.felt(ell(130, 223, 17, 10), c, { st: null });
const floor = `<ellipse cx="110" cy="230" rx="68" ry="9" opacity=".4"/>`;

export function mothS(k, pose = 'think', lantern = true) {
  const tilt = { think: 0, point: 4, happy: 16, oops: -14 }[pose], droop = { think: 0, point: 0, happy: -8, oops: 34 }[pose];
  const wing = `<g transform="rotate(${tilt} 108 140)">${k.felt('M104 146C60 146 30 170 40 200C50 224 92 212 106 178Z', '#C9803A', { gap: 7 })}${k.felt('M106 122C78 62 20 54 10 92C2 134 42 164 104 156Z', '#E5A148', { gap: 7 })}${thread('M96 126C76 98 50 84 28 84M98 138C70 124 46 120 22 122', '#7A4518', 2.4, '7 5', 0.8)}${k.felt(ell(44, 106, 17), '#7A4518', { st: C.amber, sh: 2 })}${button(44, 106, 9)}${k.felt(ell(66, 188, 10), '#7A4518', { st: null, sh: 2 })}</g>`;
  let barbs = ''; for (let i = 0; i < 7; i++) { const t = i / 7, x = 94 - 26 * t - 8 * t * t, y = 62 - 44 * t; barbs += `M${f1(x)} ${f1(y)}l-11 ${f1(-1 + 4 * t)}M${f1(x)} ${f1(y)}l5 -10`; }
  const horn = `<g transform="rotate(${-droop} 94 62)"><path d="M94 62Q74 40 62 16${barbs}" fill="none" stroke="${C.ink}" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/><path d="M94 62Q74 40 62 16${barbs}" fill="none" stroke="#F0C98A" stroke-width="3.6" stroke-linecap="round"/></g>`;
  const flip = (s) => `<g transform="translate(220 0) scale(-1 1)">${s}</g>`;
  const fluff = smooth(Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.2832, r = i % 2 ? 1 : 0.8; return [110 + Math.cos(a) * 41 * r, 139 + Math.sin(a) * 17 * r]; }));
  return `<g transform="translate(220 0) scale(-1 1)">${floor}${wing}${flip(wing)}${horn}${flip(horn)}${boots(k, '#7A3E2C')}
    ${k.felt(ell(110, 174, 37, 47), '#F0C98A', { st: null })}<g clip-path="${k.clip(ell(110, 174, 37, 47))}"><path d="M66 166Q110 184 154 166V180Q110 198 66 180ZM66 196Q110 214 154 196V210Q110 228 66 210Z" fill="#A65F2A" opacity=".85"/></g>
    ${k.felt(ell(110, 92, 43, 39), C.cream, { st: '#C9803A', gap: 7 })}${k.felt('M94 58C96 42 104 50 106 40C112 50 120 42 126 58C116 66 104 66 94 58Z', C.cream, { st: null, sh: 0 })}${k.felt(fluff, '#FFF6DE', { st: null })}
    ${face(pose, 18, 92, 111, 10)}${limbs(k, 0, pose, lantern, '#D9954A')}</g>`;
}

export function hedgehogS(k, pose = 'think', lantern = true) {
  const spikes = (rx, ry, n, cy, dep) => { const p = []; for (let i = 0; i <= n * 2; i++) { const a = 2.62 + (i / (n * 2)) * 4.18, r = i % 2 ? 1 : dep; p.push(`${f1(110 + Math.cos(a) * rx * r)} ${f1(cy + Math.sin(a) * ry * r)}`); } return 'M' + p.join('L') + 'L150 222H70Z'; };
  const puff = pose === 'oops' ? 1.07 : 1;
  const spines = k.felt(spikes(96 * puff, 116 * puff, 17, 132, 0.84), '#2C4656', { st: null }) + k.felt(spikes(82 * puff, 98 * puff, 15, 132, 0.83), '#42667B', { st: null, sh: 3 }) + k.felt(spikes(67, 80, 13, 132, 0.84), '#648DA3', { st: null, sh: 3 });
  const ear = (x) => k.felt(ell(x, 80, 14), '#C79A6C', { st: null }) + `<circle cx="${x}" cy="81" r="7" fill="${C.coral}" opacity=".7"/>`;
  const scarf = k.felt('M66 142Q110 166 154 142L156 157Q110 182 64 157Z', C.iceDark, { st: C.ice, gap: 5 }) + k.felt('M92 164L88 200L108 201L108 166Z', C.iceDark, { st: C.ice, gap: 5 }) + thread('M90 203v7M97 203v7M104 203v7', C.ice, 2.6, '');
  return `${floor}${spines}${leaf(k, 142, 46, 34, 10, -38, '#7FA05A')}${button(66, 62, 10, C.coral)}${boots(k, '#2C4656')}
    ${k.felt(ell(110, 180, 41, 41), '#E8D3A6', { st: null })}${ear(74)}${ear(146)}
    ${k.felt(smooth([[110, 70], [148, 82], [160, 112], [140, 142], [110, 150], [80, 142], [60, 112], [72, 82]]), C.cream, { st: '#A87C50', gap: 7 })}
    <path d="M82 76Q96 92 110 74Q124 92 138 76Q110 58 82 76Z" fill="#648DA3"/>
    ${face(pose, 24, 104, 131, 9)}<ellipse cx="110" cy="118" rx="10" ry="8" fill="${C.ink}"/><ellipse cx="107" cy="115" rx="3.5" ry="2.2" fill="#fff" opacity=".8"/>
    ${scarf}${limbs(k, 1, pose, lantern, '#C79A6C')}`;
}

// ---------- forest pieces ----------
export function mushroom(k, x, y, s, c = C.coral) {
  return at(x, y, s, `<circle cy="-46" r="105" fill="${k.glow(c, 0.42)}"/>${k.felt('M-12 0C-8 -20 -10 -34 -12 -46H12C10 -34 8 -20 14 0Q0 6 -12 0Z', '#F3D9B4', { st: null })}${k.felt('M-46 -42C-44 -96 44 -96 46 -42Q0 -26 -46 -42Z', c, { gap: 7 })}${button(-14, -66, 8)}<circle cx="14" cy="-58" r="6" fill="${C.cream}"/><circle cx="29" cy="-49" r="4" fill="${C.cream}"/>`);
}
export function trunk(k, x, y, w, t, c, st = '#A9865A') {
  const d = `M${x - w * 0.95} ${y}C${x - w * 0.5} ${y - 34} ${x - w * 0.52} ${y - 120} ${x - w * 0.46} ${y - t}H${x + w * 0.46}C${x + w * 0.52} ${y - 120} ${x + w * 0.5} ${y - 34} ${x + w * 0.98} ${y}Q${x} ${y + 24} ${x - w * 0.95} ${y}Z`;
  const r = rand(Math.round(x + w)); let g = ''; for (let i = -1; i < 2; i++) g += `M${f1(x + i * w * 0.24)} ${y - t}` + `q${f1(r() * 16 - 8)} ${f1(t * 0.25)} 0 ${f1(t * 0.5)}t${f1(i * 6)} ${f1(t * 0.42)}`;
  return k.felt(d, c, { st, so: 0.5, sw: 14, gap: 12 }) + thread(g, C.ink, 3, '16 9', 0.45);
}
export function fern(k, x, y, s, a, c = C.fern) { let out = ''; for (let i = 1; i < 7; i++) { const l = 44 - i * 5, yy = -i * 22; out += leaf(k, 0, yy, l, 8, -24, c) + `<g transform="translate(0 ${yy}) scale(-1 1)">${k.felt(leafD(l, 8), c, { st: null, sh: 3, hi: 0.14 })}</g>`; } return at(x, y, s, `<path d="M0 0V-150" stroke="${C.moss}" stroke-width="5"/>${out}`, ` rotate(${a})`); }
const spool = (k) => k.felt(box(-30, -58, 60, 52, 4), C.coral, { st: null }) + thread('M-29 -48H29M-29 -38H29M-29 -28H29M-29 -18H29', '#8E3B28', 2.4, '') + k.felt(ell(0, -60, 40, 11), '#C89B62', { st: null }) + k.felt(ell(0, -4, 42, 11), '#C89B62', { st: null }) + `<ellipse cy="-61" rx="9" ry="3"/>` + thread('M29 -22C60 -10 50 14 84 8', C.coral, 3, '');
const needle = `<path d="M0 0L-5 -120Q0 -136 5 -120Z" fill="#B9C6C4" stroke="#50605E" stroke-width="1.5"/><path d="M0 -112V-124" stroke="#16302B" stroke-width="3" stroke-linecap="round"/><path d="M0 -118C34 -150 46 -92 24 -70S50 -20 74 -34" fill="none" stroke="${C.ice}" stroke-width="3" stroke-linecap="round"/>`;
const sock = (k) => k.felt('M-13 0H13V38Q14 48 30 52Q38 64 22 68Q-8 70 -13 48Z', '#C9D3C0', { st: null }) + `<path d="M-13 10H13M-13 20H13" stroke="${C.coral}" stroke-width="5"/><path d="M0 -12V6" stroke="#C89B62" stroke-width="6" stroke-linecap="round"/>`;
export function canopy(k, x, y, n, seed, spread, drop) { const r = rand(seed), tones = ['#1C3F35', '#24503F', C.fern, '#3B6F52']; let out = ''; for (let i = 0; i < n; i++) { const q = i / n; out += leaf(k, x + (r() - 0.5) * spread, y + (1 - q) * drop * r() - 20, 70 + r() * 40, 20 + r() * 9, 40 + r() * 100, tones[Math.min(3, Math.floor(q * 3 + r() * 1.3))]); } return out; }
export function moon(k, x, y, r) { return `<circle cx="${x}" cy="${y}" r="${r * 4}" fill="${k.glow('#DCE9C9', 0.42)}"/>${k.felt(ell(x, y, r), '#F0E8C8', { st: '#A89B70', gap: 8 })}<circle cx="${x + r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.17}" opacity=".13"/><circle cx="${x + r * 0.35}" cy="${y + r * 0.42}" r="${r * 0.12}" opacity=".13"/>${at(x - r * 0.3, y + r * 0.15, r / 60, k.felt(box(-15, -14, 30, 28, 3), '#D9CB9A', { st: null, sh: 1 }) + thread('M-15 -14H15V14H-15Z', '#6F6442', 2.5, '5 4'))}`; }
export function stars(seed, n, w, t) { const r = rand(seed); let d = ''; for (let i = 0; i < n; i++) { const x = r() * w, y = r() * t, s = 2 + r() * 3.5; d += `M${f1(x - s)} ${f1(y)}h${f1(2 * s)}M${f1(x)} ${f1(y - s)}v${f1(2 * s)}`; } return `<path d="${d}" stroke="${C.cream}" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>`; }
const flies = (k, list) => { const g = k.glow('#FFE9A6', 0.9); return list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="${g}"/><circle cx="${x}" cy="${y}" r="2.6" fill="#FFF6D0"/>`).join(''); };

// ---------- exports used by the screens ----------
export const lantern = ({ team = 0, lit = true } = {}) => { const k = kit(); return wrap(k, 120, 160, lanternS(k, team, lit), 'fml-lantern'); };
export const moth = ({ pose = 'think', lantern: l = true } = {}) => { const k = kit(); return wrap(k, 220, 240, mothS(k, FREE[pose] ? pose : 'think', l), 'fml-moth'); };
export const hedgehog = ({ pose = 'think', lantern: l = true } = {}) => { const k = kit(); return wrap(k, 220, 240, hedgehogS(k, FREE[pose] ? pose : 'think', l), 'fml-hedgehog'); };

// Always drawn as 1440 x 848 and sliced to fit whatever box it is given
export function forest() {
  const k = kit(), r = rand(5), W = 1440, H = 848;
  let far = '', mid = '', tufts = '';
  for (let i = 0; i < 17; i++) { const x = i * 90 + r() * 40 - 10, w = 16 + r() * 18; far += `<path d="M${f1(x - w)} 330Q${f1(x - w / 2)} 200 ${f1(x - w / 2)} -10H${f1(x + w / 2)}Q${f1(x + w / 2)} 200 ${f1(x + w)} 330Z" fill="#1A3A36" opacity="${f1(5 + r() * 4) / 10}"/>`; }
  for (const [x, w, y] of [[128, 50, 330], [350, 36, 290], [1130, 38, 290], [1268, 56, 336]]) mid += trunk(k, x, y, w, y + 20, '#21403A', '#5E8C74');
  for (let i = 0; i < 46; i++) { const a = r() * 6.28, q = 0.9 + r() * 0.35, x = 720 + Math.cos(a) * 610 * q, y = 530 + Math.sin(a) * 270 * q; if (y > 300 && y < 840) tufts += `M${f1(x)} ${f1(y)}l-7 -15M${f1(x)} ${f1(y)}l0 -19M${f1(x)} ${f1(y)}l8 -14`; }
  const clear = k.id + 'clr', edge = k.id + 'edge';
  k.defs.push(`<radialGradient id="${clear}" cx=".46" cy=".42" r=".62"><stop offset="0" stop-color="#3C6E57"/><stop offset=".55" stop-color="#28503F"/><stop offset="1" stop-color="#1A3A31"/></radialGradient><radialGradient id="${edge}" cx=".5" cy=".5" r=".72"><stop offset=".6" stop-color="#07110F" stop-opacity="0"/><stop offset="1" stop-color="#07110F" stop-opacity=".72"/></radialGradient>`);
  const ground = 'M-20 300C140 262 300 268 430 258C640 240 860 246 1010 260C1160 268 1300 258 1460 300V870H-20Z';
  const glade = smooth([[720, 262], [1050, 290], [1280, 400], [1330, 560], [1200, 740], [900, 812], [540, 812], [240, 742], [110, 560], [160, 400], [390, 290]]);
  return wrap(k, W, H, `
    <rect width="${W}" height="${H}" fill="${k.down('#17383B', '#142D2A', C.night)}"/>${stars(4, 60, W, 230)}${far}${moon(k, 243, 112, 56)}${mid}
    ${k.felt(ground, '#1B3D33', { st: '#5E8C74', so: 0.5, gap: 11, sw: 14, sh: 0 })}
    <path d="${glade}" fill="url(#${clear})"/><path d="${glade}" fill="${k.wool}"/>${thread(glade, '#7FB08F', 3, '15 11', 0.45)}${thread(tufts, '#5E9674', 3, '', 0.7)}
    ${fern(k, 150, 470, 1, -14)}${fern(k, 1300, 460, 1, 12)}
    ${trunk(k, 26, 600, 118, 640, C.bark)}${trunk(k, 1412, 610, 126, 650, C.bark)}
    ${k.felt(ell(42, 262, 27, 34), '#120C09', { st: '#A9865A', sh: 0 })}<circle cx="33" cy="258" r="7" fill="${C.amber}"/><circle cx="52" cy="258" r="7" fill="${C.amber}"/><circle cx="35" cy="259" r="3"/><circle cx="54" cy="259" r="3"/>
    <path d="M1360 236C1310 226 1280 240 1240 232" fill="none" stroke="${C.bark}" stroke-width="13" stroke-linecap="round"/>${at(1276, 246, 1, sock(k))}
    ${fern(k, 66, 612, 1, 10, '#3B6F52')}${fern(k, 1378, 600, 1, -12, '#3B6F52')}
    ${mushroom(k, 112, 560, 0.95)}${mushroom(k, 158, 576, 0.55)}${mushroom(k, 1330, 556, 0.8)}
    ${at(1262, 392, 0.55, spool(k))}${at(182, 392, 0.62, needle)}${at(1372, 580, 0.9, snail(true))}
    ${canopy(k, 40, 0, 26, 11, 330, 120)}${canopy(k, 1400, 0, 28, 23, 340, 130)}
    ${fern(k, 520, 878, 0.55, -20, '#24503F')}${fern(k, 560, 880, 0.6, 6, '#24503F')}${fern(k, 900, 880, 0.6, -8, '#24503F')}${fern(k, 940, 878, 0.55, 18, '#24503F')}
    <rect width="${W}" height="${H}" fill="url(#${edge})"/>${flies(k, [[330, 200], [96, 700], [1180, 214], [1300, 660], [1060, 836], [388, 836], [1204, 330]])}`, 'fml-forest', true);
}

function patch(seed) {
  const r = rand(seed + 1);
  if (Math.abs(Math.round(seed)) % 3 === 1) { const q = r() * 8; return { leaf: true, out: `M8 ${f1(66 + q)}C36 ${f1(18 - q / 2)} 90 10 142 11C200 12 234 30 252 ${f1(58 - q)}C236 104 190 120 128 119C70 119 30 104 8 ${f1(66 + q)}Z`, inn: 'M24 67C48 32 92 22 142 23C194 24 222 38 237 60C222 94 186 108 128 107C78 107 44 96 24 67Z' }; }
  const n = 12, js = Array.from({ length: n }, () => r()), make = (a, b, j) => smooth(js.map((v, i) => { const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), e = 0.62, m = 1 - v * j; return [130 + Math.sign(c) * Math.abs(c) ** e * a * m, 65 + Math.sign(s) * Math.abs(s) ** e * b * m]; }));
  return { out: make(122, 56, 0.09), inn: make(110, 45, 0.09) };
}
export function stone({ state = 'dark', seed = 0 } = {}) {
  const k = kit(), { out, inn, leaf: isLeaf } = patch(Number(seed) || 0);
  const s = { dark: ['#3E7259', '#D8CDA8', '#9CC4A6', '#5B5640'], own0: ['#E8973A', '#FFF1C6', '#FFF3CE', '#B9742A'], own1: ['#4C94C4', '#E4F4FF', '#E6F6FF', '#3F7FA8'], none: ['#3B4A45', '#A3A491', '#7D8F86', '#5E6153'], picked: ['#5A8F72', '#FBF3DA', '#FFFFFF', '#8A7F5C'] }[state] || [];
  const light = { own0: C.amber, own1: C.ice, picked: '#FFFDF0' }[state];
  const halo = light ? `<ellipse cx="130" cy="66" rx="168" ry="98" fill="${k.glow(light, state === 'picked' ? 0.5 : 0.95)}"/><path d="${out}" fill="none" stroke="${light}" stroke-width="${state === 'picked' ? 9 : 7}" stroke-linejoin="round"/>` : '';
  const veins = isLeaf ? thread('M2 70L24 67M237 60L250 58', s[2], 3, '', 0.8) : '';
  const mark = state === 'own0' ? at(226, 104, 0.95, `<circle r="25" fill="#7A3E12" stroke="${C.amber}" stroke-width="3"/>` + at(0, 1, 0.85, miniMoth())) : state === 'own1' ? at(226, 104, 0.95, k.felt(box(-24, -24, 48, 48, 7), '#1E4C69', { st: null, sh: 3 }) + `<path d="${box(-24, -24, 48, 48, 7)}" fill="none" stroke="${C.ice}" stroke-width="3"/>` + at(0, 1, 0.82, miniHog('#6FB2DB'))) : state === 'none' ? at(214, 108, 0.85, snail(true)) : '';
  return wrap(k, 260, 130, `${halo}${k.felt(out, s[0], { st: s[2], so: 0.8, gap: 9, sw: 12, sh: 5 })}${k.felt(inn, s[1], { st: null, sh: 1, hi: 0.35 })}${thread(inn, s[3], 2, '7 5', 0.8)}${veins}${mark}`, 'fml-stone fml-stone-' + state);
}

export function sign({ w = 760, h: t = 130 } = {}) {
  const k = kit(), r = rand(w), d = `M10 22Q${w * 0.3} 14 ${w * 0.5} 18T${w - 12} 20L${w - 6} ${t * 0.55}L${w - 14} ${t - 12}Q${w * 0.6} ${t - 5} ${w * 0.4} ${t - 9}T12 ${t - 12}L5 ${t * 0.5}Z`;
  let grain = ''; for (let i = 0; i < 6; i++) { const y = 32 + i * (t - 54) / 5; grain += `M${f1(26 + r() * 60)} ${f1(y)}Q${f1(w * 0.4)} ${f1(y + r() * 10 - 5)} ${f1(w - 30 - r() * 80)} ${f1(y + r() * 6 - 3)}`; }
  const rope = (x) => `<path d="M${x} 34V-30" stroke="${C.ink}" stroke-width="9"/><path d="M${x} 34V-30" stroke="#C9A877" stroke-width="6"/><path d="M${x} 34V-30" stroke="#7A5B36" stroke-width="6" stroke-dasharray="2.5 5"/>`;
  return wrap(k, w, t, `${rope(48)}${rope(w - 48)}${k.felt(d, C.bark, { st: '#D5B27C', so: 0.85, sw: 14, gap: 11, sh: 8 })}${thread(grain, C.ink, 2.4, '', 0.3)}${button(48, 38, 9, '#C9A877')}${button(w - 48, 38, 9, '#C9A877')}${leaf(k, w - 22, t - 16, 44, 13, -158, '#3B6F52')}${leaf(k, w - 20, t - 14, 34, 11, -118, C.fern)}`, 'fml-sign');
}

export function badge({ team = 0 } = {}) {
  const k = kit(), d = team ? box(6, 5, 68, 68, 10) : ell(40, 39, 35);
  return wrap(k, 80, 80, k.felt(d, team ? '#1E4C69' : '#7A3E12', { st: TEAM[team].c, so: 1, sw: 10, gap: 6 }) + `<path d="${d}" fill="none" stroke="${TEAM[team].c}" stroke-width="3"/>` + at(team ? 39 : 40, 40, 1.12, team ? miniHog('#6FB2DB') : miniMoth()), 'fml-badge');
}

export function phoneBack({ team = 0 } = {}) {
  const k = kit(), c = TEAM[team] ? TEAM[team].c : C.amber;
  return wrap(k, 390, 798, `<rect width="390" height="798" fill="${k.down('#17383B', '#132B28', C.night)}"/>${stars(9, 26, 390, 210)}
    <g opacity=".5">${trunk(k, 4, 740, 40, 760, '#1B3833', '#5E8C74')}${trunk(k, 392, 746, 46, 766, '#1B3833', '#5E8C74')}</g><rect width="390" height="798" fill="${k.wool}" opacity=".6"/>
    <ellipse cx="195" cy="800" rx="330" ry="210" fill="${k.glow(c, 0.3)}"/>${k.felt('M-10 744C80 722 150 738 210 734S340 720 400 742V810H-10Z', '#1B3D33', { st: '#5E8C74', so: 0.5, gap: 10, sh: 0 })}
    ${mushroom(k, 34, 772, 0.45)}${at(350, 764, 0.8, snail(true))}${canopy(k, 0, -34, 9, 11, 130, 40)}${canopy(k, 390, -34, 9, 23, 130, 40)}`, 'fml-phoneback', true);
}
