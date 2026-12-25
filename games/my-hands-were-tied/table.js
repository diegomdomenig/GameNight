// My Hands Were Tied: the shared table. A 1955 town square, printed in four inks, 1440x848 and scaled to fit.
//
// How it works: every phase lists the things on stage ("actors") with put(key, place, look, draw). reconcile() compares the
// list with what is already there: new things come in, old things leave, things that moved travel, things that changed are swapped.
// beat(ms) splits a step into moments, so that a reveal can build up. Everything is drawn from the view alone.
import { h } from '/public/client.js';
import * as A from './art.js';

const { C, F, kit, mix } = A, { make, put: nest, SHAPE, circ, box, poly, shadeOf } = kit;
const W = 1440, H = 848, FENCE = 592, GROUND = 614;
const GREEN = '#2E7D4F', RED = '#C22A20', ORANGE = '#C8601A', BLUE = C.blue;
const colX = (seat) => 186 + 357 * seat, and = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
const some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
// Usual length of each step, so that a faster test clock also speeds up the moments inside a step
const NOMINAL = { intro: 9000, termOpen: 3600, posters: 8000, 'count/ballots': 5000, 'count/points': 5000, 'count/tie': 4500, 'count/winner': 5000, 'issueReveal/promise': 3800, 'issueReveal/result': 5000, 'verdictReveal/paddles': 3600, 'verdictReveal/envelope': 6500, law: 6000, termEnd: 9000, 'memoirOpen/box': 3000, 'memoirOpen/lies': 6000, 'memoirOpen/guesses': 7000, purses: 4000, hustings: 15000, vote: 60000, manifesto: 75000, govern: 75000, excuse: 25000, verdict: 40000, memoirGuess: 60000 };

// ------------------------------------------------------------------ extra drawings, in the same hand as art.js
const token = (k, p, x, y, q, edge = C.ink) => h('path', { d: SHAPE[p.shape], fill: p.color, stroke: edge, 'stroke-width': 1.8, 'stroke-linejoin': 'round', transform: `translate(${x} ${y}) scale(${q})` });
// The enamel street sign that always says what is happening. 760x104
const titleSign = (o) => make(760, 104, o, (k) => [k.f(box(10, 12, 748, 92, 13), C.ink, { opacity: 0.28 }), k.p(box(3, 3, 748, 92, 13), o.color || BLUE, { s: 0 }), k.f(box(3, 3, 748, 92, 13), k.dots(shadeOf(o.color || BLUE), 9, 1.2), { opacity: 0.5 }), k.l(box(12, 12, 730, 74, 8), 2.8, C.white), k.f(circ(28, 49, 5) + circ(726, 49, 5), C.white),
  k.t(o.title, 377, o.sub ? 51 : 64, o.sub ? 40 : 46, { fill: C.white, max: 660, sp: 0.6 }), o.sub ? k.t(o.sub, 377, 78, 23, { font: F.type, fill: '#FFE08A', max: 660 }) : null], 'title-sign');
// One question for the town with its two answers, large enough to read from the sofa. 460x240
function issueBoard(o) {
  const { issue } = o;
  return make(460, 240, o, (k) => [k.l('M56 -420L56 10M404 -420L404 10', 4.4, C.kraft), k.f(box(8, 12, 452, 230, 5), C.ink, { opacity: 0.28 }), k.p(box(1, 4, 452, 230, 5), C.white, { s: 0 }), k.f(box(8, 11, 438, 66), C.ink), k.wrap(issue.text, 227, 43, 27, 420, { fill: C.white, lines: 2, lh: 1.05 }), k.f(circ(56, 9, 4) + circ(404, 9, 4), C.ink),
    [0, 1].map((side) => { const x = 9 + side * 220, bg = side ? C.pink : C.sky, clip = box(x, 81, 216, 82, 3); return h('g', { class: 'side-' + side }, k.f(clip, bg), h('g', { 'clip-path': k.clip(clip) }, kit.rays(k, x + 108, 172, 190, 12, mix(bg, C.white, 0.42)), k.fade(x, 81, 216, 44, side ? C.red : C.teal, 8, 0.5), ['S1', 'S2'].includes(A.ISSUE_SLOT[issue.id]) ? null : k.f(`M${x} 150Q${x + 108} 143 ${x + 216} 150V166H${x}Z`, side ? '#E8C27A' : '#E9D6A4'), nest(A.issuePrint({ issue: issue.id, side, frame: false, bg: 'none', bare: true }), x + 48, 74, 120, 90)), k.l(clip, 2.4), k.wrap(issue.sides[side], x + 108, 190, 25, 204, { lines: 2, lh: 0.96 })); }), k.l('M227 84L227 222', 2.2, C.ink, { 'stroke-dasharray': '2 6' })], 'issue-board');
}
// A campaign button: "this candidate promises this side". 60x60
const badge = (p, o) => make(60, 60, o, (k) => [k.f(circ(33, 35, 27), C.ink, { opacity: 0.35 }), k.p(circ(29, 29, 27), p.color, { s: 6, step: 4 }), k.p(circ(29, 29, 19), C.white, { s: 0, line: 1.8 }), token(k, p, 15.5, 15, 1.13), k.l('M10 21C13 13 18 9 24 7', 3, C.white)], 'badge');
// One promise as a bill to be pasted up. 264x316
const pledge = (o) => make(264, 316, o, (k) => [k.f(poly(9, 10, 262, 7, 264, 316, 11, 316), C.ink, { opacity: 0.3 }), k.p(poly(2, 3, 256, 2, 257, 308, 3, 309), C.white, { s: 0 }), nest(A.issuePrint({ issue: o.issue, side: o.side }), 11, 11, 238, 178), k.wrap(o.label, 130, 232, 37, 240, { lines: 2, lh: 1 }), k.l('M16 274L242 274', 2), o.small ? null : k.t(`${o.name} promised this`, 130, 297, 19, { font: F.type, weight: 400, max: 226 }),
  o.result ? h('g', { transform: 'translate(20 92) rotate(-11 110 40) scale(.7)' }, kit.stampArt(k, ...A.STAMPS[o.result])) : null, k.f(circ(11, 10, 3) + circ(248, 10, 3), C.ink)], 'pledge');
// A typed card with a few lines. w x h
const memo = (w, hh, lines, o = {}) => make(w, hh, o, (k) => {
  const list = lines.map((l) => (typeof l === 'string' ? { t: l, size: o.size || 21, font: F.type } : l)), tall = list.reduce((n, l) => n + l.size * 1.16, 0); let y = (hh - 6 - tall) / 2;
  return [k.f(box(7, 9, w - 8, hh - 8, 3), C.ink, { opacity: 0.28 }), k.p(box(1, 1, w - 8, hh - 8, 3), o.bg || C.white, { s: 0 }), list.map((l) => { y += l.size * 1.16; return k.t(l.t, w / 2 - 3, y - l.size * 0.24, l.size, { max: w - 28, fill: l.fill, font: l.font }); })];
}, 'memo');
// What the town knows about somebody, on the poster of anybody who is not promising anything just now. 200x146
function reputation(p, terms) {
  const r = p.record, broken = r.confessed + r.excused;
  const facts = [`Kept ${r.kept}, broke ${broken}`, r.caught && `Caught lying: ${r.caught}`, r.believed && `Never checked: ${r.believed}`, r.vindicated && `Tied indeed: ${r.vindicated}`].filter(Boolean);
  if (facts.length < 3) facts.push(!r.excused ? 'Made no excuses' : r.caught ? 'Blames the envelope' : 'Never caught lying');
  return make(200, 146, {}, (k) => [k.f(box(2, 2, 194, 140), C.cream), k.f(box(2, 2, 194, 140), k.dots(C.stone, 9, 1.5)), k.t(p.terms ? (p.terms > 1 ? `MAYOR ${p.terms} TIMES` : 'MAYOR ONCE') : terms ? 'NEVER MAYOR' : 'NEW IN TOWN', 99, 34, 22, { max: 182 }), k.l('M14 44L184 44', 2),
    (p.terms ? facts : ['No promise broken.', 'No promise kept.', ['Very tall hat.', 'Fine moustache.', 'Lovely feather.', 'Jolly good beret.'][p.seat]]).map((t, i, all) => k.t(t, 99, (all.length > 3 ? 66 : 72) + i * (all.length > 3 ? 22 : 28), 19, { font: F.type, max: 184, weight: 400 }))]);
}
// Speech: three pictures in turn, or a few words. 190x120, tail at the lower left
const bubble = (o) => make(190, 120, o, (k) => { const d = 'M16 4H172Q186 4 186 18V76Q186 90 172 90H60L22 114L34 90H16Q4 90 4 76V18Q4 4 16 4Z'; return [k.f(d, C.ink, { opacity: 0.28, transform: 'translate(6 7)' }), k.p(d, C.white, { s: 0 }), o.text ? k.wrap(o.text, 95, 47, 24, 164, { font: F.type, lines: 2, lh: 1.05 }) : h('g', { class: 'cyc' }, o.promises.map((q) => k.wrap(q.label + '!', 95, 47, 25, 166, { lines: 3, lh: 1 })))]; }, 'bubble');
// The printing press. 260x216
const press = (o) => make(260, 216, o, (k) => [k.f('M10 206L250 206L262 216L30 216Z', C.ink, { opacity: 0.28 }), k.p(box(30, 96, 200, 112, 4), C.red, { s: 12, step: 7 }), k.p(box(18, 194, 224, 16, 3), C.ink, { s: 0 }), k.p('M44 96L56 24L204 24L216 96Z', C.grey, { s: 9 }), k.p(box(48, 10, 164, 18, 4), C.gold, { s: 4 }), k.t('POMP PRESS', 130, 184, 25, { fill: C.white, max: 170, sp: 1 }),
  [92, 168].map((x) => h('g', { transform: `translate(${x} 66)` }, h('g', { class: 'roll' }, k.p(circ(0, 0, 25), C.stone, { s: 0 }), k.p(circ(0, 0, 8), C.ink, { s: 0 }), k.l('M0 -25L0 -12M0 25L0 12M-25 0L-12 0M25 0L12 0', 4)))), k.p(poly(66, 104, 194, 104, 206, 154, 54, 154), C.ink, { s: 0 }), h('g', { class: 'sheet' }, k.p(poly(76, 108, 184, 108, 194, 150, 66, 150), C.white, { s: 0 }), k.l('M82 118L170 118M80 128L180 128M78 138L160 138', 3, '#B9B29A')),
  h('g', { transform: 'translate(234 120)' }, h('g', { class: 'roll' }, k.l(circ(0, 0, 32), 11), k.l(circ(0, 0, 32), 5, C.gold), k.l('M0 -32L0 32M-32 0L32 0', 5), k.p(circ(0, -32, 7), C.red, { s: 0 }))), k.l('M42 108L42 150', 5, C.white)], 'press');
// A number on a price tag. 150x130
const tag = (n, o = {}) => make(150, 130, o, (k) => [k.f(box(9, 11, 140, 118, 8), C.ink, { opacity: 0.28 }), k.p(box(2, 2, 140, 118, 8), o.color || C.yellow, { s: 6 }), k.l(box(10, 10, 124, 102, 5), 2), k.t(n, 72, o.label ? 80 : 88, 74, { font: F.gothic, weight: 400, max: 118, fill: n < 0 ? RED : C.ink }), o.label ? k.t(o.label, 72, 105, 18, { font: F.type, max: 118 }) : null], 'tag');
// A strip that says who gets what. 330x62
const chip = (o) => { const w = o.w || 330; return make(w, 62, {}, (k) => [k.f(box(7, 9, w - 8, 52, 4), C.ink, { opacity: 0.3 }), k.p(box(1, 1, w - 8, 52, 4), o.color || C.white, { s: 0 }), h('g', { transform: 'translate(8 6) scale(.68)' }, o.heart ? h('g', { transform: 'scale(1.4) translate(2 3)' }, kit.heartArt(k)) : kit.coinArt(k)), k.t(o.big, 82, 39, 34, { font: F.gothic, weight: 400, fill: o.bad ? RED : GREEN, max: 54 }), k.t(o.text, (w + 96) / 2, 35, 23, { max: w - 138 })], 'chip'); };
// A verdict large enough for the far end of the sofa. 230x64
const plate = (say) => make(230, 64, {}, (k) => [k.f(box(7, 9, 222, 54, 4), C.ink, { opacity: 0.3 }), k.p(box(1, 1, 222, 54, 4), say === 'inquire' ? C.yellow : C.sky, { s: 0 }), h('g', { transform: 'translate(10 6) scale(.92)' }, kit.iconArt(k, say)), k.t(say.toUpperCase(), 137, 40, 33, { max: 154 })], 'plate');
// The excuse, typed and stamped. 520x250
const excuseNote = (o) => make(520, 250, o, (k) => [k.f(poly(12, 14, 512, 8, 518, 246, 18, 250), C.ink, { opacity: 0.28 }), k.p(poly(4, 6, 504, 2, 508, 238, 8, 242), C.white, { s: 0 }), k.p(poly(196, -12, 316, -16, 318, 12, 198, 16), C.red, { s: 3 }), k.t('OFFICE OF THE MAYOR, LOWER POMP', 256, 44, 19, { font: F.type, sp: 1, max: 460 }), k.l('M34 56L476 54', 2.2),
  k.t('My hands were tied by', 256, 92, 29, { font: F.type, weight: 400 }), k.wrap(String(o.phrase).toUpperCase(), 256, 142, 48, 450, { font: F.type, lines: 2, lh: 1 }), k.l('M34 200L300 199', 1.6, C.ink, { 'stroke-dasharray': '3 5' }), k.t(`Signed, Mayor ${o.name}`, 36, 224, 20, { font: F.type, weight: 400, anchor: 'start', max: 270 }), h('g', { transform: 'translate(384 196) rotate(-6) scale(.34)' }, kit.stampArt(k, 'OFFICIAL', RED))], 'excuse-note');
// Who is ready, as a row of buttons. 460x74
const readyRow = (players, on, text, o = {}) => make(460, 74, o, (k) => [k.f(box(8, 10, 450, 62, 5), C.ink, { opacity: 0.3 }), k.p(box(1, 1, 450, 62, 5), C.white, { s: 0 }), players.map((p, i) => [h('g', { opacity: on[i] ? 1 : 0.4 }, token(k, p, 14 + i * 46, 14, 1.45)), on[i] ? k.l(`M${24 + i * 46} 34L${31 + i * 46} 43L${46 + i * 46} 18`, 6, GREEN) : null]), k.t(text, 324, 41, 24, { max: 232 })]);
// A suspect's file for the last guess. 276x396
const suspect = (p, seat, list, o) => make(276, 396, o, (k) => [k.f(box(9, 12, 266, 384, 4), C.ink, { opacity: 0.32 }), k.p(poly(2, 20, 2, 2, 120, 2, 134, 20), C.kraft, { s: 0 }), k.p(box(2, 18, 266, 370, 3), C.kraft, { s: 8 }), k.p(box(12, 28, 246, 350, 2), C.white, { s: 0 }), k.f(box(12, 28, 246, 104), mix(kit.full(p.color), C.white, 0.5)), nest(A.candidate({ seat, color: p.color, shape: p.shape, crop: 'head', mood: 'sly' }), 16, 30, 100, 100), k.l('M12 132L258 132', 2.2), token(k, p, 126, 38, 1.2), k.wrap(p.name, 188, 96, 30, 136, { lines: 1 }),
  k.t(list.length ? `${some(list.length, 'EXCUSE', 'EXCUSES')} NEVER CHECKED` : 'NO UNCHECKED EXCUSES', 135, 162, 19, { max: 230, fill: RED }), list.length ? (list.length > 4 ? [...list.slice(0, 3), `and ${list.length - 3} more`] : list).map((t, i) => [h('g', { transform: `translate(20 ${176 + i * 39}) scale(.62)` }, k.p(box(0, 0, 44, 30, 2), C.kraft, { s: 0, line: 2.4 }), k.l('M0 0L22 17L44 0', 2.2), k.f(circ(22, 16, 6), C.red)), k.wrap(t, 154, 188 + i * 39, 21, 204, { font: F.type, lines: 2, lh: 0.94, weight: 400 })]) : k.wrap(o.rec.excused ? 'All of them opened.' : 'Never needed one. Suspiciously tidy.', 135, 236, 24, 200, { font: F.type, lines: 3, weight: 400 }),
  list.length < 4 ? [k.l('M26 312L244 312', 1.6, C.ink, { 'stroke-dasharray': '3 5' }), [`Kept ${o.rec.kept}, broke ${o.rec.excused + o.rec.confessed}`, `Caught lying: ${o.rec.caught}`].map((t, i) => k.t(t, 26, 338 + i * 26, 20, { font: F.type, weight: 400, anchor: 'start', max: 218 }))] : null,
  o.sealed ? h('g', { transform: 'translate(140 254) rotate(-8) scale(.38)' }, kit.stampArt(k, 'SEALED', GREEN)) : null], 'suspect');
// Head, name and tally of believed lies. 270x150
const tallyCard = (p, seat, n, o) => make(270, 150, o, (k) => [k.f(box(8, 10, 260, 140, 4), C.ink, { opacity: 0.32 }), k.p(box(1, 1, 260, 140, 4), C.white, { s: 0 }), k.f(box(8, 8, 108, 126), mix(kit.full(p.color), C.white, 0.45)), nest(A.candidate({ seat, color: p.color, shape: p.shape, crop: 'head', nose: o.nose || 0, mood: o.mood || 'calm' }), 10, 24, 104, 104), k.l(box(8, 8, 108, 126), 2.2), token(k, p, 124, 14, 0.95), k.t(p.name, 202, 34, 25, { max: 104 }), k.l('M126 46L250 46', 2), n ? [k.t(n, 154, 104, 52, { font: F.gothic, weight: 400, fill: RED }), nest(A.lieTally({ n }), 178, 58, 84, 42)] : k.t('none', 190, 90, 26, { font: F.type, weight: 400 }), k.t(n ? 'believed ' + (n === 1 ? 'lie' : 'lies') : 'believed lies', 188, 128, 18, { font: F.type, weight: 400 })], 'tally-card');
// The file on one sealed envelope. 560x400
const dossier = (r, p, no, total) => make(560, 400, {}, (k) => [k.f(box(10, 13, 548, 386, 4), C.ink, { opacity: 0.32 }), k.p(poly(2, 24, 2, 2, 190, 2, 208, 24), C.kraft, { s: 0 }), k.t(`${no} of ${total}`, 96, 20, 18, { font: F.type }), k.p(box(2, 22, 548, 366, 3), C.kraft, { s: 9 }), k.p(box(14, 34, 524, 342, 2), C.white, { s: 0 }), k.t(`TERM ${r.term}, MAYOR ${p.name.toUpperCase()}`, 276, 74, 32, { max: 490 }), k.l('M30 88L522 88', 2.4),
  nest(A.issuePrint({ issue: r.id, side: r.promise }), 30, 104, 172, 129), k.t('promised', 368, 128, 23, { font: F.type, weight: 400 }), k.wrap(r.promiseName, 368, 176, 36, 310, { lines: 2, lh: 1 }), k.l('M30 250L522 250', 1.6, C.ink, { 'stroke-dasharray': '3 5' }),
  r.outcome === 'excused' ? [k.t(r.phrase ? 'My hands were tied by' : 'My hands were tied,', 276, 288, 26, { font: F.type, weight: 400 }), k.wrap(r.phrase ? r.phrase.toUpperCase() : 'in their own words', 276, 334, 38, 480, { font: F.type, lines: 1 })] : [k.t(r.outcome === 'kept' ? 'and kept the promise.' : 'and owned up to breaking it.', 276, 320, 30, { font: F.type, weight: 400 })]], 'dossier');
const guessCard = (g, players) => make(276, 150, {}, (k) => { const p = players[g.seat], q = Number.isInteger(g.guess) ? players[g.guess] : null; return [k.f(box(8, 10, 266, 140, 4), C.ink, { opacity: 0.32 }), k.p(box(1, 1, 266, 140, 4), C.white, { s: 0 }), token(k, p, 14, 12, 1.1), k.t(g.guess == null ? `${p.name} made no guess` : `${p.name} named`, 152, 34, 21, { font: F.type, max: 206, weight: 400 }), q ? [k.f(box(12, 48, 84, 84), mix(kit.full(q.color), C.white, 0.45)), nest(A.candidate({ seat: g.guess, color: q.color, shape: q.shape, crop: 'head', mood: 'sly' }), 14, 50, 80, 80), k.l(box(12, 48, 84, 84), 2.2), token(k, q, 106, 76, 1.15)] : null, k.t(g.guess == null ? '...' : q ? q.name : 'NOBODY', q ? 200 : 134, 102, 36, { max: q ? 118 : 230 })]; }, 'guess');
// Three quarters of a page of the town ledger: the name at the head of a column. 290x86
const heading = (p, open) => make(290, 86, {}, (k) => [nest(A.purse({ color: p.color, shape: p.shape, open }), 2, 0, 90, 85), k.t(p.name, 186, 56, 36, { max: 176 })]);
const ledgerRow = (label, n) => make(270, 39, {}, (k) => [k.t(label, 4, 28, 23, { font: F.type, anchor: 'start', weight: 400, max: 196 }), k.t(n < 0 ? '\u2212' + -n : n ? '+' + n : '0', 264, 30, 29, { font: F.gothic, weight: 400, anchor: 'end', fill: n < 0 ? RED : n ? C.ink : '#8A8677' })]);
const rival = (p, seat, s, o) => make(230, 270, o, (k) => [k.f(poly(9, 11, 228, 8, 230, 270, 11, 270), C.ink, { opacity: 0.3 }), k.p(poly(2, 3, 222, 2, 223, 262, 3, 263), C.white, { s: 0 }), k.f(box(9, 9, 206, 124), mix(kit.full(p.color), C.white, 0.45)), nest(A.candidate({ seat, color: p.color, shape: p.shape, crop: 'head', mood: s.place === 4 ? 'sad' : 'calm' }), 50, 11, 122, 122), k.l('M9 133L215 133', 2.4), token(k, p, 16, 142, 1.15), k.t(p.name, 130, 167, 29, { max: 150 }), k.t(s.score, 76, 240, 68, { font: F.gothic, weight: 400, fill: s.score < 0 ? RED : C.ink, max: 110 }), k.t(['', '1st', '2nd', '3rd', '4th'][s.place], 172, 214, 34, { fill: RED }), k.t('coins', 172, 242, 20, { font: F.type, weight: 400 })], 'rival');
const sunburst = (o) => make(700, 700, o, (k) => [kit.rays(k, 350, 350, 340, 16, C.yellow), k.f(circ(350, 350, 150), C.white, { opacity: 0.75 })], 'sunburst');

// The same square, carried on past both edges, so that a wide screen is still full. 1920x1008, starting at -240, -160
const wings = () => make(1920, 1008, { viewBox: '-240 -160 1920 1008', style: { overflow: 'hidden' } }, (k) => {
  const lines = []; for (let i = -24; i <= 24; i++) lines.push(`M${720 + i * 58} 462L${720 + i * 210} 850`); for (let y = 474, d = 15; y < 850; y += d, d *= 1.28) lines.push(`M-240 ${y.toFixed(1)}H1680`);
  const hills = 'M-240 316C-160 280 -90 296 0 330L0 480L-240 480ZM1440 322C1520 292 1600 296 1680 330L1680 480L1440 480Z', green = 'M-240 352C-160 380 -80 380 0 366L0 478L-240 478ZM1440 366C1520 380 1600 372 1680 352L1680 478L1440 478Z';
  return [k.f(box(-240, -160, 1920, 640), C.sky), kit.rays(k, 720, 430, 1500, 22, mix(C.sky, C.white, 0.42)), k.f(box(-240, -160, 1920, 160), k.dots(C.teal, 14, 4)), k.fade(-252, 0, 1932, 250, C.teal, 14, 0.62), k.f(kit.cloudD(-120, 150, 0.7), C.white), k.f(kit.cloudD(1560, 176, 0.62), C.white), k.f(hills, '#A9CFA0'), k.f(hills, k.dots(C.teal, 9, 1.7)), k.f(green, C.grass), k.l('M-240 352C-160 380 -80 380 0 366M1440 366C1520 380 1600 372 1680 352', 2.6),
    kit.house(k, -92, 446, 54, 48, C.white, C.red), kit.house(k, 1494, 446, 54, 48, C.yellow, C.blue), [[-46, 448, 1, C.teal], [-120, 448, 0.9, C.orange, 1], [-170, 450, 1.1, C.teal], [1474, 448, 0.95, C.orange, 1], [1574, 448, 1.05, C.teal], [1626, 450, 0.9, C.grass, 1]].map(([x, y, q, c, r]) => kit.tree(k, x, y, q, c, r)),
    k.f(box(-240, 456, 1920, 392), '#EBCF97'), k.f(box(-240, 456, 1920, 20), C.stone), k.l('M-240 456H1680M-240 476H1680', 2.4), k.l(lines.join(''), 1.6, '#C9A868'), k.fade(-240, 640, 1920, 208, '#D0A45C', 15, 0.55, -1), nest(A.bunting({ span: 300, sag: 16 }), -290, 0, 300, 76), nest(A.bunting({ span: 300, sag: 16 }), 1430, 0, 300, 76)];
}, 'wings');
const wood = () => make(1920, 1008, { viewBox: '-240 0 1920 1008', style: { overflow: 'hidden' } }, (k) => [k.f(box(-240, 0, 1920, 1008), '#A9683C'), [0, 1, 2, 3, 4].map((i) => [k.f(box(-240, i * 212, 1920, 212), i % 2 ? '#B27143' : '#A9683C'), k.l(`M-240 ${i * 212}H1680`, 2.6, '#6E3F22')]), k.fade(-240, 560, 1920, 288, '#7B4526', 15, 0.6, -1)], 'wood');

// ------------------------------------------------------------------ how things come in, change and leave
const IN = {
  drop: [[{ transform: 'translateY(-760px) rotate(-3deg)' }, { transform: 'translateY(0) rotate(2.4deg)', offset: 0.55 }, { transform: 'rotate(-1.4deg)', offset: 0.76 }, { transform: 'none' }], 760, 'ease-out'],
  paste: [[{ transform: 'scaleY(0)', transformOrigin: '50% 0' }, { transform: 'scaleY(1.05)', offset: 0.75, transformOrigin: '50% 0' }, { transform: 'none', transformOrigin: '50% 0' }], 420, 'ease-out'],
  rise: [[{ transform: 'translateY(520px)' }, { transform: 'translateY(-14px)', offset: 0.75 }, { transform: 'none' }], 620, 'cubic-bezier(.2,.7,.3,1)'],
  tower: [[{ transform: 'translateY(620px)' }, { transform: 'none' }], 1800, 'cubic-bezier(.3,.5,.3,1)'],
  stamp: [[{ transform: 'scale(1.9)', opacity: 0 }, { transform: 'scale(.96)', opacity: 1, offset: 0.8 }, { transform: 'none', opacity: 1 }], 190, 'cubic-bezier(.6,0,.9,.6)'],
  pop: [[{ transform: 'scale(0)' }, { transform: 'scale(1.14)', offset: 0.65 }, { transform: 'none' }], 320, 'ease-out'],
  fade: [[{ opacity: 0 }, { opacity: 1 }], 350, 'ease'],
  left: [[{ transform: 'translateX(-1300px)' }, { transform: 'translateX(12px)', offset: 0.8 }, { transform: 'none' }], 520, 'ease-out'],
  right: [[{ transform: 'translateX(1000px)' }, { transform: 'translateX(-10px)', offset: 0.8 }, { transform: 'none' }], 520, 'ease-out'],
};
const OUT = {
  up: [[{ transform: 'none' }, { transform: 'translateY(16px)', offset: 0.25 }, { transform: 'translateY(-760px)' }], 520, 'ease-in'],
  down: [[{ transform: 'none' }, { transform: 'translateY(620px)' }], 420, 'ease-in'],
  fade: [[{ opacity: 1 }, { opacity: 0 }], 240, 'ease'],
  shrink: [[{ transform: 'none' }, { transform: 'scale(0)' }], 240, 'ease-in'],
  right: [[{ transform: 'none' }, { transform: 'translateX(1200px) rotate(8deg)' }], 420, 'ease-in'],
};

export function mount(root, api) {
  const P = api.players, calm = !!api.reducedMotion, { tone, noise } = api;
  const nm = (s) => P[s].name, NM = (s) => P[s].name.toUpperCase();

  // ---------- sound: everything is wood, paper, brass and one goose
  const S = {
    knock: () => { tone(190, 0.12, { type: 'sine', slide: 90, volume: 0.35 }); noise(0.05, { freq: 900, volume: 0.2 }); tone(520, 0.25, { type: 'sawtooth', slide: 430, volume: 0.02, delay: 0.1 }); },
    paper: () => noise(0.22, { freq: 2600, slide: 900, volume: 0.22, q: 0.8 }),
    tap: () => { tone(300, 0.07, { volume: 0.16 }); noise(0.05, { freq: 1700, volume: 0.16 }); },
    stamp: () => { tone(110, 0.22, { type: 'sine', slide: 42, volume: 0.5 }); noise(0.09, { freq: 320, volume: 0.4 }); },
    heartUp: () => { tone(784, 0.5, { type: 'sine', volume: 0.16 }); tone(1175, 0.7, { type: 'sine', volume: 0.14, delay: 0.12 }); },
    heartDown: () => tone(392, 0.5, { slide: 130, volume: 0.2 }),
    tear: () => { noise(0.34, { freq: 1400, slide: 4200, volume: 0.34, q: 0.7 }); noise(0.12, { freq: 5200, volume: 0.14, delay: 0.24 }); },
    wax: () => { tone(140, 0.3, { type: 'sine', slide: 70, volume: 0.4 }); noise(0.24, { freq: 400, volume: 0.12 }); },
    coin: () => { tone(1568, 0.12, { type: 'sine', volume: 0.12 }); tone(2093, 0.2, { type: 'sine', volume: 0.1, delay: 0.06 }); },
    honk: () => { tone(330, 0.2, { type: 'sawtooth', slide: 250, volume: 0.14 }); tone(664, 0.18, { type: 'square', slide: 490, volume: 0.05 }); tone(300, 0.26, { type: 'sawtooth', slide: 220, volume: 0.14, delay: 0.26 }); },
    roll: (sec = 2) => { const n = Math.round(sec / 0.05); for (let i = 0; i < n; i++) noise(0.06, { freq: 260 + (i % 2) * 40, volume: 0.05 + (0.2 * i) / n, delay: i * 0.05, q: 1.4 }); },
    law: () => { for (let i = 0; i < 9; i++) noise(0.05, { freq: 1900, volume: 0.09 + i * 0.012, delay: i * 0.055, q: 0.7 }); noise(1.1, { freq: 6200, volume: 0.2, delay: 0.52, q: 0.4 }); },
    brass: (notes, step = 0.14) => notes.forEach((f, i) => { const last = i === notes.length - 1 ? 0.7 : step * 1.5; tone(f, last, { type: 'sawtooth', volume: 0.08, delay: i * step }); tone(f * 1.006, last, { type: 'sawtooth', volume: 0.06, delay: i * step }); }),
    fanfare: () => S.brass([392, 392, 523, 659, 784]),
    grand: () => { S.brass([392, 523, 659, 784, 659, 784, 1047], 0.19); S.roll(1.6); },
    type: () => { for (let i = 0; i < 9; i++) noise(0.03, { freq: 3200, volume: 0.16, delay: i * 0.07 + (i % 3) * 0.012 }); tone(2100, 0.4, { type: 'sine', volume: 0.07, delay: 0.76 }); },
    bell: () => { tone(988, 0.9, { type: 'sine', volume: 0.18 }); tone(1976, 0.6, { type: 'sine', volume: 0.05 }); },
    wrong: () => { tone(220, 0.24, { type: 'sawtooth', volume: 0.08 }); tone(185, 0.4, { type: 'sawtooth', volume: 0.08, delay: 0.2 }); },
  };

  // ---------- the set
  const fenceArt = () => A.fence();
  const townEl = h('div.at', { style: { left: 0, top: 0 } }), deskEl = h('div.bureau'), world = h('div.world', h('div.at', { style: { left: '-240px', top: '-160px' } }, wings()), townEl, deskEl);
  const folk = h('div.folk'), dim = h('div.dim', A.spotlight({ foot: 606, r: 270 })), back = h('div.actors'), fence = h('div.railing', [-1440, 0, 1440].map((x) => h('div.at', { style: { left: x + 'px', top: '0' } }, fenceArt()))), crowd = h('div.crowd'), front = h('div.actors'), fx = h('div.actors');
  const next = h('button.next', { onclick: () => { next.disabled = true; setTimeout(() => { next.disabled = false; }, 900); api.act({ type: 'skip' }); } }, 'Next card');
  const stage = h('div.stage', world, folk, dim, back, fence, crowd, front, fx, next);
  const windowEl = h('div.window', stage); root.append(windowEl); // the window clips the picture, so nothing can make the page scroll
  if (calm) stage.classList.add('calm');
  const fit = () => { const w = root.clientWidth, hh = root.clientHeight, s = Math.min(w / W, hh / H) || 1; stage.style.transform = `translate(${(w - W * s) / 2}px,${(hh - H * s) / 2}px) scale(${s})`; };
  const watch = new ResizeObserver(fit); watch.observe(root); fit();

  // Townspeople: some always crossing the square, and a crowd for the great occasions
  const pegArt = (i, q, o = {}) => make(56 * q, 100 * q, { viewBox: '-28 -92 56 100' }, (k) => [o.shadow ? k.f(circ(7, 3, 19, 5), C.ink, { opacity: 0.22 }) : null, kit.peg(k, 0, 0, 1, i, o)]);
  [[3, 47, 0], [6, 61, 18], [9, 53, 33], [12, 70, 9], [16, 58, 44], [21, 66, 27]].forEach(([i, sec, at], j) => folk.append(h('div.walker', { class: j % 2 ? 'west' : '', style: { animationDuration: sec + 's', animationDelay: -at + 's' } }, h('div.hop', { style: { animationDelay: -j * 0.13 + 's' } }, pegArt(i, 1.12, { flip: !!(j % 2), shadow: true })))));
  { const r = kit.dice(4242); for (let j = 0; j < 2; j++) for (let i = -3; i < 20; i++) { const x = 30 + i * 86 + j * 42 + r() * 20, q = 1.45 + j * 0.35; crowd.append(h('div.peg', { style: { left: x - 28 * q + 'px', top: 852 + j * 44 - r() * 14 - 92 * q + 'px', '--d': (-r() * 2).toFixed(2) + 's' } }, pegArt(Math.floor(r() * 30), q, { flip: x > 720 }))); } }

  let town = null, desk = null, deskKind = '';
  const laid = {}; // what stands in each place of the town on screen: "issue/side"
  function setTown(list, anim) {
    if (!town) { town = A.town({ laws: list }); townEl.append(town); list.forEach((l) => { laid[l.slot] = l.id + '/' + l.side; }); return; }
    const want = Object.fromEntries(list.map((l) => [l.slot, l]));
    for (const slot of Object.keys(A.SLOTS)) {
      const l = want[slot], now = l ? l.id + '/' + l.side : undefined;
      if (laid[slot] === now) continue;
      laid[slot] = now;
      const change = () => A.setLaw(town, slot, l && l.id, l && l.side);
      if (!anim || calm) { change(); continue; }
      const g = town.querySelector(`[data-slot="${slot}"]`), old = g.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: 220, easing: 'ease-in' });
      old.onfinish = () => { change(); g.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.1)', offset: 0.6 }, { transform: 'scaleY(.97)', offset: 0.82 }, { transform: 'scaleY(1)' }], { duration: 480, easing: 'ease-out' }); };
    }
  }
  function setDesk(kind) { if (kind === deskKind) return; deskKind = kind; deskEl.replaceChildren(h('div.at', { style: { left: '-240px', top: 0 } }, wood()), h('div.at', { style: { left: 0, top: 0 } }, desk = A.desk({ variant: kind }))); }
  const camera = (o) => { const { x = 0, y = 0, z = 1 } = o || {}; world.style.transform = `translate(${x}px,${y}px) scale(${z})`; };

  // ---------- actors
  const live = new Map(); let list, first = true;
  // cx, cy: the middle of the drawing. s size, r tilt, z order, back: behind the fence, ms: travel time
  const put = (key, o, look, draw) => list.push({ key, o, look: JSON.stringify(look === undefined ? null : look), draw });
  const place = (a, o) => { a.el.style.transform = `translate(${o.cx}px,${o.cy}px) translate(-50%,-50%) rotate(${o.r || 0}deg) scale(${o.s || 1})`; a.el.style.opacity = o.op == null ? 1 : o.op; a.el.style.zIndex = o.z || 1; a.el.style.transitionDuration = first || calm ? '0s' : (o.ms || 620) + 'ms'; a.idle.className = 'idle ' + (o.idle || ''); };
  const fadeIn = [[{ opacity: 0 }, { opacity: 1 }], 300, 'ease'], fadeOut = OUT.fade;
  function reconcile() {
    const keep = new Set(list.map((n) => n.key));
    for (const [key, a] of live) if (!keep.has(key)) {
      live.delete(key);
      if (first) { a.el.remove(); continue; }
      const [frames, ms, easing] = calm ? fadeOut : OUT[a.o.exit || 'fade'], go = a.body.animate(frames, { duration: ms, easing, fill: 'forwards' });
      go.onfinish = go.oncancel = () => a.el.remove(); setTimeout(() => a.el.remove(), ms + 400);
    }
    for (const n of list) {
      const { key, o } = n; let a = live.get(key);
      if (!a) {
        a = { idle: h('div'), body: h('div.body'), el: h('div.actor') }; a.el.append(a.body); a.body.append(a.idle); live.set(key, a);
        a.idle.append(n.draw()); a.o = o; a.look = n.look; place(a, o); (o.back ? back : front).append(a.el);
        if (!first) { const [frames, ms, easing] = calm ? fadeIn : o.from ? [[{ transform: `translate(${o.from[0]}px,${o.from[1]}px) scale(.3) rotate(-14deg)` }, { transform: `translate(${o.from[0] * 0.42}px,${o.from[1] * 0.42 - 90}px) scale(.8) rotate(8deg)`, offset: 0.55 }, { transform: 'none' }], 640, 'ease-in-out'] : IN[o.enter || 'pop']; a.body.animate(frames, { duration: ms, easing, delay: o.delay || 0, fill: 'backwards' }); if (o.sound) later(o.sound, (o.delay || 0) + (o.enter === 'drop' ? 380 : 60)); }
        continue;
      }
      const was = a.o; a.o = o; place(a, o);
      const layer = o.back ? back : front; if (a.el.parentNode !== layer) layer.append(a.el);
      if (a.look === n.look) continue;
      const before = JSON.parse(a.look); a.look = n.look;
      if (o.update) { o.update(a.idle.firstElementChild, JSON.parse(n.look), before); continue; }
      const swap = () => { a.idle.replaceChildren(n.draw()); if (o.changed && !first) o.changed(a.idle.firstElementChild, before, JSON.parse(a.look)); };
      if (first || calm || !o.swap) { swap(); continue; }
      if (o.swap === 'flip') { const one = a.body.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 170, easing: 'ease-in', delay: o.wait || 0 }); one.onfinish = () => { swap(); a.body.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1.06)', offset: 0.7 }, { transform: 'scaleX(1)' }], { duration: 210, easing: 'ease-out' }); }; }
      else { swap(); a.body.animate([{ transform: 'scale(.86)' }, { transform: 'scale(1.09)', offset: 0.55 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); }
    }
  }
  const shake = (key, px = 5) => { const a = live.get(key); if (a && !calm && !first) a.body.animate([0, -px, px, -px * 0.6, px * 0.4, 0].map((x) => ({ transform: `translate(${x}px,${Math.abs(x) / 2}px)` })), { duration: 260 }); };
  // A part of a drawing that already carries its own transform: animate its contents instead
  const within = (g, frames, opt) => { if (!g || calm || first) return; const w = h('g', { style: { transformBox: 'fill-box', transformOrigin: 'center' } }); w.append(...g.childNodes); g.append(w); w.animate(frames, opt); };
  // One-off flying things. path: [[x, y, scale, rotation, opacity], ...]
  function fly(art, path, ms, delay = 0) {
    if (calm || first) return;
    const el = h('div.actor', h('div', art)); el.style.zIndex = 60; fx.append(el);
    const go = el.animate(path.map(([x, y, s = 1, r = 0, op = 1]) => ({ transform: `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${r}deg) scale(${s})`, opacity: op })), { duration: ms, delay, easing: 'ease-in-out', fill: 'both' });
    const end = () => el.remove(); go.onfinish = end; go.oncancel = end; setTimeout(end, ms + delay + 600);
  }
  function confetti(x, y, n = 46, spread = 420) {
    const inks = [C.red, C.yellow, C.blue, C.white, C.teal];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d = spread * (0.35 + ((i * 37) % 60) / 90), dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.55 - 170, piece = h('div', { style: { width: '16px', height: '11px', background: inks[i % 5], border: `2px solid ${C.ink}` } }); fly(piece, [[x, y, 0.4, 0, 1], [x + dx, y + dy, 1, i * 50, 1], [x + dx * 1.25, y + dy + 470, 1, i * 130, 0]], 1900 + (i % 7) * 130, (i % 5) * 40); }
  }
  const coins = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { fly(A.coin({ width: 46 }), [[x0, y0, 0.5, 0, 1], [(x0 + x1) / 2, Math.min(y0, y1) - 110, 1.1, 180, 1], [x1, y1, 0.8, 360, 1]], 620, i * 130); later(S.coin, i * 130 + 520); } };

  // ---------- moments inside a step
  let stepKey = '', started = 0, pace = 1, wake = Infinity, alarm = null, fired = new Set(), forced = null, sounds = new Set(), view = null, info = null, flash = null;
  const later = (fn, ms) => { if (first || forced != null) return; const id = setTimeout(() => { sounds.delete(id); fn(); }, ms * pace); sounds.add(id); };
  const clockNow = () => (forced != null ? forced : performance.now() - started);
  function beat(ms, fn) {
    const t = clockNow(), at = ms * pace;
    if (t < at) { wake = Math.min(wake, at - t); return false; }
    if (fn && !fired.has(ms + String(fn))) { fired.add(ms + String(fn)); if (!first && (forced != null || t < at + 500)) queue.push(fn); }
    return true;
  }
  const queue = [];

  // ---------- things several scenes share
  const title = (v, text, sub, o = {}) => put('title', { cx: 720, cy: 58, z: 30, enter: 'drop', exit: 'up', swap: 'pop', sound: S.knock, ...o }, [text, sub, o.color], () => titleSign({ title: text, sub, color: o.color }));
  const player = (v, s) => v.players[s], term = (v) => v.history.find((e) => e.term === v.term);
  const nose = (v, seat) => { const e = term(v); if (!e || e.mayor !== seat) return 0; let n = e.issues.filter((q) => q.opened && q.slip && q.slip !== 'tape').length; const c = v.current; if (c && c.lie && !e.issues.some((q) => q.i === c.i) && !(v.phase === 'verdictReveal' && !beat(3000))) n++; return Math.min(3, n); };
  const shown = (v, seat) => { const c = v.current, p = player(v, seat); if (c && c.hearts && c.hearts.seat === seat && ((v.phase === 'issueReveal' && !beat(1500)) || (v.phase === 'verdictReveal' && !beat(4000)))) return c.hearts.from; return p.hearts; };
  const outcomes = (v) => { const out = [null, null, null], e = term(v), c = v.current; if (e) e.issues.forEach((q) => { out[q.i] = q.outcome; }); if (c && c.outcome && !(v.phase === 'issueReveal' && !beat(900))) out[c.i] = c.outcome; return out; };
  const promises = (v, seat) => { const e = v.posters && v.posters.find((q) => q.seat === seat); return e ? e.sides.map((side, i) => ({ issue: v.issues[i].id, side, label: v.issues[i].sides[side], uturn: e.uturn === i })) : []; };

  function posters(v, o = {}) {
    for (let s = 0; s < 4; s++) {
      const p = player(v, s), out = v.outgoing === s && v.mayor == null, isMayor = v.mayor === s, list = promises(v, s), res = isMayor ? outcomes(v) : null, mem = !out && (o.memo ? true : v.mayor != null && !isMayor);
      const look = { hearts: shown(v, s), state: out ? 'out' : o.state ? o.state(s) : '', mayor: isMayor, nose: nose(v, s), ready: !!(o.ready && o.ready(s)), mood: o.mood ? o.mood(s) : isMayor ? 'proud' : undefined, promises: mem ? [] : list.map((q, i) => ({ ...q, uturn: q.uturn && !(res && res[i]) ? 1 : undefined, result: (res && res[i]) || undefined })), rep: mem ? [p.terms, p.record] : null };
      put('poster' + s, { cx: 14 + 172 + 357 * s, cy: FENCE + 125, z: 2, enter: 'paste', exit: 'down', delay: s * 90, sound: S.paper, changed: posterChanged }, look, () => { const art = A.poster({ player: P[s], ...look }); return mem ? h('div', { style: { position: 'relative' } }, art, h('div', { style: { position: 'absolute', left: '131px', top: '94px' } }, reputation(p, v.term > 1))) : art; });
    }
  }
  function posterChanged(el, was, now) {
    const lost = was.hearts - now.hearts;
    if (lost > 0) { for (let i = now.hearts; i < was.hearts; i++) within(el.querySelector('.heart-' + i), [{ transform: 'scale(1.5) rotate(20deg)' }, { transform: 'scale(.7)' }, { transform: 'none' }], { duration: 520 }); S.heartDown(); }
    if (lost < 0) { for (let i = was.hearts; i < now.hearts; i++) within(el.querySelector('.heart-' + i), [{ transform: 'scale(0)' }, { transform: 'scale(1.9)', offset: 0.5 }, { transform: 'none' }], { duration: 640 }); S.heartUp(); }
    if (!was.ready && now.ready) within(el.querySelector('.ready'), [{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: 0.6 }, { transform: 'none' }], { duration: 300 });
    now.promises.forEach((q, i) => { const old = was.promises[i], g = el.querySelector('.promise-' + i); if (q.result && !(old && old.result)) within(g && g.querySelector('.result'), [{ transform: 'scale(2.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220 }); if (q.uturn && !(old && old.uturn)) within(g, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1.06)', offset: 0.7 }, { transform: 'none' }], { duration: 420 }); });
  }
  // The candidates in person, behind the fence, each above his or her own poster
  function person(v, s, o = {}) {
    const pose = o.pose || 'rest', pad = pose === 'paddle', look = { seat: s, pose, mood: o.mood || 'calm', mayor: !!o.mayor, nose: o.nose || 0, verdict: o.verdict || null, w: pad ? 209 : 170 };
    put('fig' + s, { cx: (o.cx || colX(s)) + (pad ? 20 * (o.s || 1) : 0), cy: GROUND - 112 * (o.s || 1), z: o.z || 3, s: o.s, back: true, enter: 'rise', exit: 'down', delay: o.delay || 0, idle: o.idle || (calm ? '' : ['bob a', 'bob b', 'bob c', 'bob d'][s]), swap: o.swap, sound: o.sound, r: o.r }, look, () => {
      const one = (mood) => A.candidate({ seat: s, color: P[s].color, shape: P[s].shape, pose, mood, mayor: look.mayor, nose: look.nose, verdict: look.verdict, width: look.w });
      return o.talk ? h('div.talk', one('talk'), one(o.talk)) : one(look.mood);
    });
  }
  const signAt = [[242, 130], [720, 130], [1198, 130]];
  function signs(v, o = {}) {
    v.issues.forEach((q, i) => put('sign' + i, { cx: signAt[i][0], cy: signAt[i][1], z: 5 + i, enter: 'drop', exit: 'up', delay: i * 120, sound: S.knock, idle: 'sway ' + 'abc'[i], ...(o.at ? o.at(i) : {}) }, q.id, () => issueBoard({ issue: q })));
    if (!v.posters) return;
    v.issues.forEach((q, i) => { for (const side of [0, 1]) v.posters.filter((p) => p.sides[i] === side).forEach((p, n) => { if (o.pins === false) return; put(`pin${p.seat}-${i}`, { cx: signAt[i][0] - 230 + 40 + side * 220 + n * 52, cy: 254, z: 12, enter: 'stamp', exit: 'up', delay: 500 + i * 1100 + p.seat * 130, sound: S.tap, ms: 900 }, 0, () => badge(P[p.seat], { width: 47 })); }); });
  }
  const bag = (v, cx, cy) => v.bag && put('bag', { cx, cy, z: 9, enter: 'right', exit: 'up', swap: 'pop' }, v.bag.opened.filter((e) => !(v.phase === 'verdictReveal' && e.i === v.current.i && !beat(3000))), () => A.bagPanel({ opened: v.bag.opened }));
  function pledges(v, at) {
    const e = v.posters.find((q) => q.seat === v.mayor), res = outcomes(v);
    v.issues.forEach((q, i) => { const o = at(i); if (o) put('pledge' + i, { enter: 'paste', exit: 'shrink', delay: i * 160, sound: S.paper, z: 6, ...o }, [q.id, e.sides[i], o.bare ? null : res[i], !!o.small], () => pledge({ small: o.small, issue: q.id, side: e.sides[i], label: q.sides[e.sides[i]], name: nm(v.mayor), result: o.bare ? null : res[i] })); });
  }
  const envelope = (v, i, o, state = 'sealed', slip) => put('env' + i, { z: 8, from: [720 - o.cx, -500], exit: 'shrink', idle: 'wobble', ...o }, [state, slip], () => A.envelope({ state, slip, width: 180 }));
  const caption = (v, o = {}) => { if (v.caption && !(v.phase === 'verdictReveal' && !beat(2600)) && !beat(v.phase === 'verdictReveal' ? 99999 : 15000)) put('caption', { cx: 720, cy: 553, z: 50, enter: 'left', exit: 'down', delay: 700, ...o }, v.caption, () => A.caption({ text: v.caption })); };
  const cheer = (on) => stage.classList.toggle('cheer', !!on);

  // ------------------------------------------------------------------ the scenes
  const SCENE = {
    intro(v) {
      put('logo', { cx: 720, cy: 70, z: 5, enter: 'drop', exit: 'up' }, 0, () => A.banner({ width: 900 }));
      v.cards.forEach((c, i) => { const d = i - v.index, far = Math.abs(d), way = Math.sign(d); put('card' + i, { cx: 720 + way * [0, 402, 590][far], cy: [418, 446, 470][far], s: [1, 0.7, 0.6][far], r: way * [0, 4, 8][far], z: 8 - far * 2, enter: 'rise', exit: 'down', delay: far * 150, sound: S.paper }, c.text, () => A.introCard({ n: i + 1, text: c.text, width: 400 })); });
      put('ready', { cx: 720, cy: 796, z: 9, enter: 'rise', exit: 'down' }, v.ready, () => readyRow(P, v.ready, `${v.ready.filter(Boolean).length} of 4 are ready`));
    },
    termOpen(v) {
      put('term', { cx: 720, cy: 62, z: 20, enter: 'drop', exit: 'up', sound: S.knock }, v.term, () => A.banner({ text: `TERM ${v.term} OF ${v.terms}`, width: 600 }));
      signs(v, { at: (i) => (i === v.step - 1 ? { cx: 720, cy: 338, s: 1.6, z: 9, delay: 250 } : { cx: i ? 1262 : 178, cy: 220, s: 0.72 }) });
      posters(v, { memo: true });
    },
    manifesto(v) {
      signs(v);
      const busy = v.waiting.length;
      title(v, 'WHAT WILL YOU PROMISE?', busy ? `Term ${v.term} of ${v.terms}. Promise anything. It need not be true.` : 'All posters are printed.', { cy: 324 });
      put('press', { cx: 720, cy: 506, back: true, z: 2, enter: 'rise', exit: 'down', idle: busy ? 'running' : '' }, 0, () => press({ width: 250 }));
      if (v.outgoing != null) { const x = colX(v.outgoing) - [62, 130, 0, 62][v.outgoing]; person(v, v.outgoing, { cx: x, mood: 'proud', delay: 300 }); put('say' + v.outgoing, { cx: x + 150, cy: 424, z: 4, back: true, enter: 'pop', delay: 1200 }, v.outgoing, () => bubble({ text: 'My vote is for sale.' })); }
      posters(v, { state: (s) => (v.waiting.includes(s) ? 'printing' : 'printed') });
    },
    posters(v) {
      signs(v); posters(v, { mood: () => 'talk' });
      title(v, 'HERE IS WHAT THEY PROMISE', 'Look for the buttons under each answer.', { cy: 324 });
      v.posters.forEach((p) => person(v, p.seat, { pose: 'wave', mood: 'grin', delay: 200 + p.seat * 120 }));
      if (v.outgoing != null) person(v, v.outgoing, { mood: 'proud' });
      fresh(v);
    },
    hustings(v) {
      const n = v.ready.filter(Boolean).length;
      signs(v); posters(v, { ready: (s) => v.ready[s] }); fresh(v);
      title(v, v.uturnsOpen ? 'CAMPAIGN! BEG, FLATTER, BARGAIN' : 'LAST WORDS!', v.line, { cy: 324, color: v.uturnsOpen ? BLUE : RED });
      put('count', { cx: 170, cy: 318, z: 11, enter: 'left', exit: 'fade', swap: 'pop' }, n, () => memo(272, 92, [{ t: `${n} of 4`, size: 38 }, 'ready to vote'], { size: 20 }));
      put('time', { cx: 1270, cy: 318, z: 11, enter: 'right', exit: 'fade' }, v.uturnsOpen, () => { const el = memo(272, 92, [{ t: '0:00', size: 38, fill: RED }, v.uturnsOpen ? 'left to flip a promise' : 'until the vote'], { size: 20 }); el.querySelector('text').classList.add('clock'); return el; });
      const mood = ['grin', 'talk', 'grin', 'sly'], pose = ['point', 'wave', 'wave', 'point'];
      for (let s = 0; s < 4; s++) {
        const run = s !== v.outgoing, hot = flash && flash.seat === s;
        person(v, s, run ? { cx: colX(s) - 62, pose: hot ? 'shrug' : pose[s], mood: hot ? 'sly' : mood[s], talk: hot ? null : mood[s] === 'talk' ? 'grin' : mood[s] } : { cx: colX(s) - 62, mood: 'proud' });
        put('say' + s, { cx: colX(s) + 88, cy: 422, z: 4, back: true, enter: 'pop', delay: 500 + s * 250 }, run ? promises(v, s).map((q) => [q.issue, q.side]) : 0, () => (run ? bubble({ promises: promises(v, s), width: 178 }) : bubble({ text: 'My vote is for sale.', width: 178 })));
      }
      if (flash) put('flash', { cx: 720, cy: 430, z: 45, r: -7, enter: 'stamp', exit: 'fade', sound: S.stamp }, flash.id, () => h('div.pile', A.stamp({ kind: 'uturn', width: 520 }), memo(480, 70, [{ t: `${nm(flash.seat)} changed a promise!`, size: 30 }], { bg: C.yellow })));
      else caption(v);
    },
    vote(v) {
      const n = 4 - v.waiting.length;
      signs(v); posters(v, { ready: (s) => !v.waiting.includes(s) }); fresh(v);
      title(v, 'VOTE! IN SECRET.', `${n} of 4 ballots are in the box.`, { cy: 324 });
      for (let s = 0; s < 4; s++) person(v, s, { mood: s === v.outgoing ? 'proud' : ['worry', 'calm', 'worry', 'calm'][s] });
      put('box', { cx: 720, cy: 500, z: 6, back: true, enter: 'drop', exit: 'down', sound: S.knock }, 0, () => A.ballotBox({ width: 200 }));
    },
    count(v) {
      const c = v.count, run = v.posters.map((p) => p.seat), at = v.step === 'winner' ? c.winner : null;
      posters(v);
      if (v.step === 'ballots') {
        const open = beat(1700, () => { S.paper(); S.tap(); });
        title(v, 'WHO VOTED FOR WHOM?', c.line || 'No more secrets.');
        c.ballots.forEach((b) => put('ballot' + b.seat, { cx: colX(b.seat), cy: 250, z: 14, r: [-1.5, 1, -0.8, 1.4][b.seat], from: [720 - colX(b.seat), 250], delay: b.seat * 110, exit: 'shrink', swap: 'flip', sound: S.tap }, open, () => { const el = A.ballot(open ? { voter: P[b.seat], candidate: b.for == null ? null : P[b.for], width: 340 } : { face: 'back', width: 340 }), t = open && b.for != null && el.querySelectorAll('text')[2]; if (t && nm(b.for).length > 7) { t.setAttribute('font-size', t.getAttribute('font-size') * 0.88); t.setAttribute('x', 166); } return el; }));
        for (let s = 0; s < 4; s++) person(v, s, { mood: open ? 'shock' : 'worry' });
        return;
      }
      const all = v.step !== 'points', hearts = all || beat(1700, S.heartUp), sum = all || beat(700), bonus = all || beat(3300);
      const n = v.numbers, most = Math.max(...c.totals.map((t) => t.votes));
      if (v.step === 'points') title(v, 'ADDING IT UP', `${n.votePoints} a vote, 1 a heart${c.totals.some((t) => t.fresh) ? `, ${n.freshFace} for a fresh face` : ''}`);
      c.totals.forEach((t, ti) => {
        const x = colX(t.seat); if (t.seat === at) return;
        const backers = c.ballots.filter((b) => b.for === t.seat);
        if (!at && at !== 0) {
          backers.forEach((b, k) => put(`ros${b.seat}`, { cx: x - 128 + k * 62, cy: 322, z: 10 + k, from: [colX(b.seat) - x, -70], delay: 100 + k * 140, sound: S.tap, exit: 'fade' }, 0, () => A.rosette({ color: P[b.seat].color, shape: P[b.seat].shape, text: '+' + n.votePoints, width: 78 })));
          if (hearts) put('plus' + t.seat, { cx: x - 60, cy: 228, z: 10, enter: 'left', delay: ti * 90 }, t.hearts, () => chip({ heart: true, big: '+' + t.hearts, text: 'for trust', w: 210 }));
          if (bonus && t.fresh) put('ff' + t.seat, { cx: x - 50, cy: 178, z: 13, enter: 'stamp', sound: S.stamp }, t.fresh, () => A.freshFace({ points: t.fresh, width: 250 }));
        }
        if (sum) { const now = t.votePoints + (hearts ? t.hearts : 0) + (bonus ? t.fresh : 0); put('sum' + t.seat, { cx: x + (at == null ? 104 : 0), cy: at == null ? 306 : 300, z: 14, swap: 'pop', exit: 'shrink' }, now, () => tag(now, { label: 'points' })); }
      });
      if (v.step === 'points') { const best = Math.max(...c.totals.map((t) => t.total)); for (let s = 0; s < 4; s++) { const t = c.totals.find((q) => q.seat === s); person(v, s, { mood: !t || s === v.outgoing ? 'calm' : bonus && t.total === best ? 'grin' : 'worry' }); } caption(v, { cy: 556 }); }
      if (v.step === 'tie') {
        const goose = c.tie.by === 'goose', among = c.tie.among || c.tie.seats;
        title(v, goose ? 'A TIE!' : 'A TIE!', goose ? 'The goose will decide.' : 'It goes to whoever has been mayor least.', { color: RED });
        for (let s = 0; s < 4; s++) person(v, s, { mood: c.tie.seats.includes(s) ? 'worry' : 'calm' });
        if (goose) { const stops = [0, 900, 1900, 2900].filter((ms, i) => ms === 0 || beat(ms, i === 3 ? S.honk : S.tap)).length - 1, seat = among[stops % among.length]; const mid = (colX(among[0]) + colX(among[among.length - 1])) / 2; put('goose', { cx: stops === 3 ? mid : colX(seat), cy: 512, z: 25, ms: 850, enter: 'left', exit: 'fade', idle: stops === 3 ? '' : 'waddle' }, stops === 3, () => A.goose({ pose: stops === 3 ? 'honk' : 'waddle', width: 190 })); }
      }
      if (at != null) {
        const x = colX(at), byGoose = c.tie && c.tie.by === 'goose', w = c.totals.find((t) => t.seat === at), rich = c.totals.filter((t) => t.votes === most && t.seat !== at).map((t) => t.seat);
        title(v, `MAYOR ${NM(at)}!`, c.line && !c.tie ? c.line : c.tie ? (byGoose ? `Level on ${w.total} points. The goose has spoken.` : `Level on ${w.total} points, but mayor less often.`) : w.votes < most ? `${and(rich.map(nm))} had more votes. ${nm(at)} had ${edge(w, c.totals.filter((t) => rich.includes(t.seat)))}.` : `${w.total} points. ${some(w.votes, 'vote')}.`, { color: RED });
        put('sun', { cx: x, cy: 420, z: 1, back: true, enter: 'pop', idle: 'turn' }, at, () => sunburst({ width: 620 }));
        for (let s = 0; s < 4; s++) person(v, s, s === at ? { pose: 'wave', mood: 'proud', mayor: true, s: 1.5, z: 6 } : { mood: c.pays.some((q) => q.seat === s) ? 'grin' : 'sad' });
        put('podium', { cx: x, cy: 540, z: 8, back: true, enter: 'rise', exit: 'down' }, 0, () => A.podium({ width: 250 }));
        if (byGoose) put('goose', { cx: x + (at === 3 ? -200 : 190), cy: 512, z: 25, ms: 900, exit: 'fade' }, 'honk', () => A.goose({ pose: 'honk', width: 190 }));
        c.pays.forEach((q, i) => { if (beat(1300 + i * 450, S.coin)) put('pay' + q.seat, { cx: colX(q.seat), cy: q.seat === at ? 190 : 190, z: 20, enter: 'pop', exit: 'fade' }, q.coins, () => chip({ big: '+' + q.coins, text: q.why === 'won' ? 'for winning' : 'backed the winner', w: 310 })); });
      }
    },
    govern(v) {
      const m = v.mayor;
      title(v, `MAYOR ${NM(m)} READS THREE ENVELOPES`, v.line, { cx: 712 });
      person(v, m, { cx: 146, s: 1.55, mayor: true, pose: 'rest', mood: 'worry', talk: 'sly', nose: nose(v, m) });
      pledges(v, (i) => ({ cx: 432 + i * 280, cy: 272 }));
      v.issues.forEach((q, i) => envelope(v, i, { cx: 432 + i * 280, cy: 486, s: 0.88, delay: 700 + i * 260, sound: S.paper, idle: 'wobble ' + 'abc'[i] }));
      bag(v, 1290, 236);
      put('hint', { cx: 1290, cy: 452, z: 9, enter: 'right', exit: 'fade', delay: 500 }, v.term > 1, () => memo(284, 150, v.term > 1 ? ['Everyone else:', 'check your post.', 'One of you may', 'know something.'] : ['3 of these 6', 'are in the', 'envelopes.'], { size: 24 }));
      posters(v); caption(v, { cy: 563 });
    },
    issueReveal(v) {
      const c = v.current, m = v.mayor, done = v.step === 'result', kind = done && c.outcome, color = { kept: GREEN, confessed: ORANGE, excused: RED }[kind];
      const hit = done && beat(120, () => { S.stamp(); shake('pledge' + c.i, 9); if (kind === 'kept') { S.bell(); confetti(640, 300, 30, 340); } });
      title(v, hit ? { kept: 'KEPT!', confessed: 'BROKEN, AND CONFESSED', excused: 'BROKEN!' }[kind] : `${NM(m)} PROMISED: ${c.promiseName}`, hit ? c.line || `${c.oppositeName} it is, then.` : 'And...?', { cx: 640, color: hit ? color : BLUE });
      person(v, m, { cx: 140, s: 1.55, mayor: true, nose: nose(v, m), ...(hit ? { kept: { pose: 'wave', mood: 'proud' }, confessed: { pose: 'shrug', mood: 'sad' }, excused: { pose: 'tied', mood: 'worry' } }[kind] : { mood: 'worry' }) });
      court(v, { cx: 640, cy: 338, s: 1.42, bare: true, idle: done ? '' : 'throb' }, { cx: 942, cy: 468, s: 1.3 });
      if (hit) { put('stamp', { cx: 640, cy: 268, z: 30, r: -9, enter: 'stamp', exit: 'fade' }, kind, () => A.stamp({ kind, width: 470 })); if (c.hearts && beat(1500)) put('hearts', { cx: 984, cy: 372, z: 32, enter: 'pop', exit: 'fade' }, c.hearts.delta, () => heartNote(c, m)); }
      bag(v, 1290, 236); posters(v); caption(v);
    },
    excuse(v) {
      const c = v.current, m = v.mayor;
      put('banner', { cx: 720, cy: 74, z: 20, enter: 'drop', exit: 'up', sound: S.knock }, 0, () => A.banner({ width: 760 }));
      title(v, `MAYOR ${NM(m)} WOULD LIKE TO EXPLAIN`, 'Everybody watch that face.', { cy: 190, s: 0.82 });
      person(v, m, { cx: 720, s: 1.52, mayor: true, pose: 'shrug', mood: 'worry', talk: 'worry', nose: nose(v, m), z: 5 });
      put('podium', { cx: 720, cy: 552, z: 8, back: true, enter: 'rise', exit: 'down' }, 0, () => A.podium({ width: 270 }));
      court(v, { cx: 168, cy: 250, s: 0.98 }, { cx: 168, cy: 506, s: 1 }, true);
      if (c.phrase) put('note', { cx: 1150, cy: 442, z: 16, r: 1.5, enter: 'drop', exit: 'up', swap: 'pop' }, c.phrase, () => excuseNote({ phrase: c.phrase, name: nm(m), width: 500 }));
      bag(v, 1290, 140); posters(v); caption(v);
    },
    verdict(v) { jury(v, (s) => (v.waiting.includes(s) ? null : 'sealed')); title(v, `DO YOU BELIEVE ${NM(v.mayor)}?`, v.bag && v.bag.bothTapesOut ? 'Both Red Tapes are out. So this one is...?' : 'One INQUIRE opens the envelope.'); evidence(v, { cx: 720, cy: 226, s: 1.25 }); bag(v, 1290, 140); caption(v, { cy: 560 }); },
    verdictReveal(v) {
      const c = v.current, m = v.mayor;
      if (v.step === 'paddles') {
        const order = [...c.verdicts].sort((a, b) => (a.say === 'inquire') - (b.say === 'inquire')), up = new Set();
        order.forEach((q, i) => { if (beat(800 + i * 700, () => { S.paper(); (q.say === 'inquire' ? S.wrong : S.tap)(); shake('fig' + q.seat, 4); })) up.add(q.seat); });
        jury(v, (s) => (up.has(s) ? c.verdicts.find((q) => q.seat === s).say : 'sealed'), 'flip');
        const nosy = c.verdicts.filter((q) => q.say === 'inquire').map((q) => nm(q.seat)), all = up.size === 3;
        title(v, !all ? 'THREE VERDICTS' : nosy.length ? `${and(nosy).toUpperCase()} ${nosy.length > 1 ? 'WANT' : 'WANTS'} TO SEE INSIDE` : 'EVERYBODY BELIEVES IT', all ? (nosy.length ? 'So we open it.' : 'So it stays shut.') : 'Believe, or inquire?', { color: all && nosy.length ? RED : BLUE });
        evidence(v, { cx: 720, cy: 226, s: 1.25 }); bag(v, 1290, 140); return;
      }
      if (!c.opened) return sealing(v);
      const torn = beat(2000, () => { S.tear(); const g = front.querySelector('.envelope.open .peeking'); within(g, [{ transform: 'translateY(150px)' }, { transform: 'translateY(-10px)', offset: 0.8 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' }); }), judged = beat(3000, () => { S.stamp(); shake('env' + c.i, 12); (c.lie ? S.honk : S.bell)(); });
      beat(0, () => S.roll(1.9));
      const d = c.hearts, heartLine = !d ? '' : c.lie ? (d.delta ? `${nm(m)} loses ${some(-d.delta, 'heart')}.` : `${nm(m)} has no trust left to lose.`) : d.delta ? `${nm(m)} gains ${some(d.delta, 'heart')}.` : `${nm(m)} already has every heart there is.`;
      title(v, judged ? c.line : torn ? 'WELL, WELL, WELL...' : 'OPENING THE ENVELOPE', judged ? (beat(4000) ? heartLine : '...') : 'Three, two, one...', { color: judged ? (c.lie ? RED : GREEN) : BLUE });
      jury(v, (s) => c.verdicts.find((q) => q.seat === s).say, null, judged ? (c.lie ? 'lie' : 'true') : '', true);
      envelope(v, c.i, { cx: 720, cy: 356, s: 2.1, z: 24, idle: torn ? '' : 'tremble', ms: 800 }, torn ? 'open' : 'sealed', torn ? c.slip : undefined);
      if (judged) put('stamp', { cx: 720, cy: 470, z: 30, r: -8, enter: 'stamp', exit: 'fade' }, c.lie, () => A.stamp({ kind: c.lie ? 'liar' : 'tied', width: 380 }));
      c.payments.forEach((q, i) => { const s = q.from == null ? q.to : q.from; if (beat(4500 + i * 480, () => (q.from == null ? coins(720, 380, colX(q.to), 540, q.coins) : coins(colX(q.from), 540, colX(q.to), 700, q.coins)))) put('pay' + s, { cx: colX(s) + [0, -120, 120, 0][s], cy: 562, z: 34, enter: 'pop', exit: 'fade' }, q, () => chip(q.from == null ? { big: '+' + q.coins, text: 'caught a lie', w: 240 } : { big: '\u2212' + q.coins, bad: true, text: `to ${nm(q.to)}`, w: 240 })); });
      bag(v, 1290, 140);
    },
    law(v) {
      const l = v.current.law, s = A.SLOTS[l.slot], high = s.y - s.h / 2 < 220, on = beat(700, () => { S.law(); confetti(720, high ? 260 : 380, 36, 380); });
      beat(0, S.paper);
      put('decree', { cx: 720, cy: high ? 500 : 88, z: 20, enter: high ? 'rise' : 'drop', exit: high ? 'down' : 'up', delay: 900 }, l.text, () => A.proclamation({ text: l.text, width: 900 }));
      if (on) cheer(true);
      posters(v); caption(v);
    },
    termEnd(v) {
      const q = v.summary, m = q.mayor;
      title(v, `MAYOR ${NM(m)}\u2019S TERM IS OVER`, `${q.kept} kept, ${q.broken} broken${q.caught ? `, ${q.caught} caught lying` : ''}.`, { cy: 66 });
      put('tip', { cx: 720, cy: 156, z: 20, enter: 'fade', delay: 900 }, 0, () => memo(560, 58, ['Hearts are public. Purses are not.'], { size: 25, bg: C.yellow }));
      person(v, m, { cx: 720, s: 0.98, mayor: true, pose: q.kept > q.broken ? 'wave' : 'shrug', mood: q.kept > q.broken ? 'proud' : 'sly', nose: nose(v, m) });
      put('podium', { cx: 720, cy: 578, z: 8, back: true, enter: 'rise', exit: 'down' }, 0, () => A.podium({ width: 156 }));
      posters(v); caption(v);
    },
    memoirGuess(v) {
      title(v, 'WHO GOT AWAY WITH THE MOST LIES?', `${4 - v.waiting.length} of 4 have named a name.`, { cx: 718, cy: 60 });
      for (let s = 0; s < 4; s++) { const mine = v.history.flatMap((e) => e.issues).filter((q) => q.mayor === s && q.outcome === 'excused' && !q.opened).map((q) => q.phrase || 'in their own words'), sealed = !v.waiting.includes(s); put('file' + s, { cx: 289 + 286 * s, cy: 332, z: 5, r: [-1, 0.8, -0.6, 1.2][s], enter: 'rise', exit: 'down', delay: 500 + s * 130, sound: S.paper, swap: 'pop' }, [mine, sealed], () => suspect(P[s], s, mine, { sealed, rec: v.players[s].record })); }
      put('chest', { cx: 718, cy: 664, z: 6, enter: 'rise', exit: 'fade', idle: 'rattle-box' }, 0, () => A.memoirsBox({ width: 290 }));
      caption(v, { cy: 808 });
    },
    memoirOpen(v) {
      const m = v.memoirs, row = (cy, s, o = {}) => m.lies.forEach((n, seat) => { const now = n - (o.hide === seat ? 1 : 0); put('tally' + seat, { cx: 289 + 286 * seat, cy, s, z: 5, enter: 'rise', exit: 'down', delay: seat * 80, swap: 'pop' }, [now, o.top && o.top.includes(seat)], () => tallyCard(P[seat], seat, now, { nose: o.top && o.top.includes(seat) ? 3 : 0, mood: o.top ? (o.top.includes(seat) ? 'sly' : 'calm') : 'calm' })); });
      const left = Math.max(0, m.total - m.slips.length);
      if (v.step === 'box' || v.step === 'slips') {
        const open = v.step === 'slips' || beat(900, S.wrong);
        title(v, 'THE MEMOIRS', m.total ? `${some(m.total, 'sealed envelope')}, open at last.` : 'Not one sealed envelope!', { cx: 718, cy: 58 });
        put('chest', { cx: v.step === 'box' ? 718 : 268, cy: v.step === 'box' ? 380 : 440, z: 4, s: v.step === 'box' ? 1.7 : 0.94, swap: 'pop', exit: 'down', idle: open ? '' : 'rattle-box' }, [open, v.step === 'box' ? m.total : left], () => A.memoirsBox({ open, count: v.step === 'box' ? m.total : left, width: 290 }));
        if (v.step === 'box') { row(740, 0.92); return; }
        const n = m.slips.length, r = m.slips[n - 1], big = r.outcome === 'excused', f = big ? [900, 2300, 3200, 3900] : [250, 700, 1250, 1300];
        put('file' + n, { cx: 666, cy: 322, s: 0.94, z: 8, from: [-400, 80], exit: 'right', sound: S.paper }, 0, () => dossier(r, P[r.mayor], n, m.total));
        const face = beat(f[1], big ? S.tear : S.paper), judged = beat(f[2], () => { S.stamp(); shake('slip' + n, 8); if (r.result === 'lie') S.honk(); });
        if (big && !face) beat(f[0], () => S.roll(1.2));
        if (beat(f[0])) put('slip' + n, { cx: 1092, cy: 312, z: 9, r: 3, from: [-820, 90], exit: 'right', swap: 'flip' }, face, () => A.slip({ type: r.slip, face: face ? 'front' : 'back', width: 226 }));
        if (judged) put('verdict' + n, { cx: 760, cy: 586, z: 20, r: -4, enter: 'stamp', exit: 'right' }, 0, () => A.stamp({ text: r.resultText, color: A.STAMPS[r.result][1], width: 430 }));
        row(744, 0.92, { hide: r.result === 'lie' && !beat(f[3]) ? r.mayor : null }); return;
      }
      const nobody = m.topLiars && !m.topLiars.length, named = v.step === 'guesses' || beat(1900, () => { S.stamp(); S.honk(); (m.topLiars || []).forEach((s) => shake('tally' + s, 9)); }), top = (named && m.topLiars) || [];
      const most = Math.max(...m.lies), caught = v.players.reduce((n, p) => n + p.record.caught, 0), refused = m.slips.filter((r) => r.result === 'refused').length;
      if (v.step === 'lies') {
        title(v, !named ? 'AND THE BIGGEST LIAR IS...' : nobody ? (caught ? 'NOBODY! EVERY LIE WAS CAUGHT' : 'NOBODY! WE ARE ALL SAINTS') : `${and(top.map(nm)).toUpperCase()} GOT AWAY WITH ${most}`, named ? (nobody ? (caught ? `${some(caught, 'lie')} told. Not one was believed.` : 'Nobody told a single lie.') : 'Lies believed by the whole town.') : 'Look innocent.', { cx: 718, cy: 60, color: named ? RED : BLUE });
        row(236, 1.04, { top }); top.forEach((s) => put('crown' + s, { cx: 289 + 286 * s, cy: 372, z: 20, r: -7, enter: 'stamp', exit: 'fade' }, 0, () => A.stamp({ text: 'TOP LIAR', width: 250 })));
        if (!named) { put('chest', { cx: 718, cy: 590, z: 4, s: 1.3, exit: 'down', idle: 'rattle-box' }, [true, 0], () => A.memoirsBox({ open: true, count: 0, width: 290 })); return; }
        // Out of the box come the culprits, larger than life. Or the only honest creature in town
        const wide = top.length > 2 ? 250 : 330;
        put('sun', { cx: 718, cy: 660, z: 1, enter: 'pop', exit: 'fade', idle: 'turn' }, 1, () => sunburst({ width: 760 }));
        if (nobody && refused && beat(3300, S.coin)) put('refused', { cx: 718, cy: 400, z: 22, r: -2, enter: 'stamp', exit: 'fade' }, refused, () => memo(520, 74, [{ t: `${some(refused, 'bribe')} politely refused!`, size: 32 }], { bg: C.yellow }));
        if (nobody) put('goose', { cx: 718, cy: 620, z: 6, enter: 'rise', exit: 'down' }, 1, () => A.goose({ pose: 'honk', width: 400 }));
        top.forEach((s, i) => put('liar' + s, { cx: 718 + (i - (top.length - 1) / 2) * (wide - 10), cy: 866 - wide * 0.66, z: 6, enter: 'rise', exit: 'down', delay: i * 160 }, 0, () => A.candidate({ seat: s, color: P[s].color, shape: P[s].shape, pose: 'shrug', mood: 'sly', nose: 3, width: wide }))); return;
      }
      title(v, nobody ? 'WHO GUESSED NOBODY?' : 'WHO SAW THROUGH IT?', `A right guess earns ${v.numbers.memoir} coins.`, { cx: 718, cy: 60 }); row(232, 1.04, { top });
      m.guesses.forEach((g, i) => { const cx = 289 + 286 * i; if (beat(500 + i * 650, S.paper)) put('guess' + i, { cx, cy: 430, s: 1.02, z: 8, r: [-1, 1, -1.4, 0.8][i], enter: 'drop', exit: 'up' }, 0, () => guessCard(g, P)); if (beat(3500 + i * 450, () => (g.correct ? coins(718, 760, cx, 600, g.coins) : S.tap()))) put('mark' + i, { cx, cy: 590, z: 12, enter: 'stamp', exit: 'fade' }, 0, () => (g.correct ? chip({ big: '+' + g.coins, text: 'a sharp eye', w: 270 }) : chip({ big: '0', bad: true, text: top.length === 1 && top[0] === g.seat ? 'said the liar' : g.guess == null ? 'no guess' : nobody ? 'too suspicious' : 'fooled', w: 270 }))); });
    },
    purses(v) {
      const q = v.purses, col = [270, 568, 868, 1166], last = q.columns[q.columns.length - 1], poured = beat(500), best = Math.max(...q.totals), why = { laws: 'The town chose your side.', elections: 'Winning, or backing the winner.', bribes: 'Lied, and got away with it.', inquiries: 'Lies caught, and apologies paid.', memoirs: v.memoirs.topLiars.length ? 'Knew who the top liar was.' : 'Knew that no lie was believed.', pension: 'Never mayor, so never blamed.', hearts: 'Every Trust heart is one more coin.' };
      title(v, last.label.toUpperCase(), why[last.key] || '', { cx: 718, cy: 797, s: 0.94, enter: 'rise', exit: 'down', color: BLUE });
      for (let s = 0; s < 4; s++) {
        put('head' + s, { cx: col[s], cy: 86, z: 5, enter: 'pop', delay: 500 + s * 90, exit: 'fade' }, 0, () => heading(P[s], true));
        q.columns.forEach((c, i) => { if (c !== last || poured) put(`row${s}-${i}`, { cx: col[s], cy: 184 + i * 39, z: 5, enter: 'fade', delay: s * 120, exit: 'fade' }, c.values[s], () => ledgerRow(c.label, c.values[s])); });
        const total = q.totals[s] - (poured ? 0 : last.values[s]), most = Math.max(24, ...q.totals), step = Math.min(9, 215 / most);
        put('stack' + s, { cx: col[s] + 78, cy: 582, z: 6, enter: 'fade', exit: 'down', update: (el, now) => pile(el, now[0], step) }, [total], () => { const el = h('div.stack'); pile(el, total, step, true); return el; });
        put('sum' + s, { cx: col[s] - 66, cy: 662, z: 7, swap: 'pop', exit: 'fade', enter: 'pop', delay: 400 }, [total, poured && total === best], () => tag(total, { label: 'coins', color: poured && total === best ? C.yellow : C.white }));
        if (poured && total === best) put('lead' + s, { cx: col[s] - 66, cy: 566, z: 8, enter: 'stamp', exit: 'fade', delay: 700, r: -6 }, 0, () => A.stamp({ text: 'AHEAD', color: GREEN, width: 130 }));
      }
    },
    statue(v) {
      const f = v.final, win = f.winners, lose = f.standings.filter((q) => !win.includes(q.seat)), up = beat(1900, () => { S.stamp(); S.honk(); confetti(720, 260, 60, 620); });
      put('banner', { cx: 720, cy: 76, z: 20, enter: 'drop', exit: 'up', sound: S.knock }, 0, () => A.banner({ text: `${and(win.map(nm)).toUpperCase()} ${win.length > 1 ? 'SHARE' : 'WINS'} LOWER POMP`, width: 840 }));
      put('sun', { cx: 720, cy: 420, z: 1, back: true, enter: 'fade', idle: 'turn' }, 0, () => sunburst({ width: 860 }));
      win.forEach((s, i) => { const q = f.standings.find((e) => e.seat === s), cx = 720 + (i - (win.length - 1) / 2) * 215, size = win.length > 2 ? 0.8 : 1; put('statue' + s, { cx, cy: 716 - 262 * size, s: size, z: 6, enter: 'tower' }, 0, () => A.statue({ seat: s, shape: P[s].shape, name: nm(s), text: `${some(q.kept, 'promise')} kept, ${q.broken} broken, ${some(q.liesBelieved, 'lie')} believed.` })); if (up) put('score' + s, { cx: cx + (win.length > 1 && i === 0 ? -170 : i === win.length - 1 ? 170 : 0), cy: win.length > 2 && i > 0 && i < win.length - 1 ? 200 : 330, z: 12, r: 6, enter: 'stamp' }, 0, () => tag(q.score, { label: 'coins' })); });
      const spots = win.length > 1 ? [180, 1260] : [170, 418, 1130, 1130];
      lose.forEach((q, i) => put('loser' + q.seat, { cx: win.length === 1 ? [376, 1052, 1294][i] : spots[i], cy: 520, z: 7, r: [-2, 1.6, -1.2][i], enter: 'rise', delay: 900 + i * 220 }, 0, () => rival(P[q.seat], q.seat, q, {})));
      if (f.tieBreak === 'hearts') put('tip', { cx: 720, cy: 168, z: 20, enter: 'fade', delay: 1500 }, 0, () => memo(520, 54, ['Level on coins. More hearts wins.'], { size: 24, bg: C.yellow }));
    },
  };
  // Why somebody wins with fewer votes: only what is true against every candidate who had more
  const edge = (w, rich) => and([rich.every((t) => w.hearts > t.hearts) && 'more trust', w.fresh && rich.some((t) => !t.fresh) && 'a fresh face'].filter(Boolean));
  const fresh = (v) => v.players.forEach((p) => { if (p.freshFace && p.running) put('ff' + p.seat, { cx: colX(p.seat) + (p.seat === 1 ? -74 : 74), cy: FENCE - 20, z: 6, enter: 'stamp', exit: 'fade', delay: 1500, r: -3 }, 0, () => A.freshFace({ points: v.numbers.freshFace, width: 200 })); });
  const heartNote = (c, m) => { const d = c.hearts.delta; return chip({ heart: true, big: d > 0 ? '+' + d : d < 0 ? '\u2212' + -d : '0', bad: d <= 0, text: d > 0 ? `for ${nm(m)}` : d < 0 ? `${nm(m)} pays` : 'no change', w: 270 }); };
  // The promise on trial and its envelope; the other two wait at the side
  function court(v, big, env, alone) {
    const c = v.current; let k = 0;
    pledges(v, (i) => (i === c.i ? { z: 10, ...big } : alone ? null : { cx: 1222 + 136 * k++, cy: 440, s: 0.46, z: 5, small: true })); k = 0;
    v.issues.forEach((q, i) => { if (i === c.i) envelope(v, i, { z: 12, ...env }); else if (!alone) { const cx = 1222 + 136 * k++; if (!term(v).issues.some((e) => e.i === i)) envelope(v, i, { cx, cy: 548, s: 0.5, idle: '' }); } });
  }
  function evidence(v, env) {
    const c = v.current; court(v, { cx: 140, cy: 196, s: 0.8 }, env, true);
    if (c.phrase) put('note', { cx: 424, cy: 214, s: 0.62, z: 9, r: -1.5, exit: 'up' }, c.phrase, () => excuseNote({ phrase: c.phrase, name: nm(v.mayor), width: 500 }));
  }
  // The three others with their paddles, and the mayor in the dock
  function jury(v, say, swap, mood, apart) {
    const m = v.mayor; posters(v, { ready: (s) => v.phase === 'verdict' && s !== m && !v.waiting.includes(s) });
    const at = (s) => colX(s) + (apart ? [0, -120, 120, 0][s] : 0); // the two in the middle step aside for the envelope
    for (let s = 0; s < 4; s++) {
      if (s === m) { person(v, s, { cx: at(s), s: 1.12, mayor: true, pose: 'tied', mood: mood === 'lie' ? 'shock' : mood === 'true' ? 'proud' : 'worry', nose: nose(v, s) }); continue; }
      const w = say(s); if (w && w !== 'sealed' && !(v.current.payments || []).some((q) => (q.from == null ? q.to : q.from) === s && beat(4500))) put('say' + s, { cx: at(s), cy: 560, z: 32, enter: 'pop', exit: 'fade' }, w, () => plate(w));
      const nosy = w === 'inquire', right = mood && (mood === 'lie') === nosy;
      person(v, s, { cx: at(s), pose: 'paddle', verdict: w, swap: swap || undefined, mood: !mood ? (nosy ? 'sly' : 'calm') : right ? 'grin' : mood === 'lie' ? 'shock' : 'sad', idle: mood === 'true' && nosy && !calm ? 'bow' : undefined });
    }
  }
  // Nobody asked: wax on the envelope, and into the box. Always exactly the same
  function sealing(v) {
    const c = v.current, wax = beat(900, () => { S.wax(); shake('env' + c.i, 6); }), box = beat(2700), gone = beat(3500, () => { S.stamp(); shake('chest', 6); });
    title(v, wax ? c.line : 'NOBODY INQUIRES', wax ? 'It stays shut until the Memoirs.' : 'Pass the wax.', { color: BLUE });
    jury(v, () => 'believe', null, '', true);
    if (box && !beat(6000)) put('chest', { cx: 720, cy: 470, z: 26, enter: 'rise', exit: 'down' }, 0, () => A.memoirsBox({ open: true, width: 300 }));
    envelope(v, c.i, { cx: 720, cy: gone ? 470 : box ? 300 : 320, s: gone ? 0.7 : box ? 1.1 : 2, z: 24, op: gone ? 0 : 1, idle: '' }, wax ? 'waxed' : 'sealed');
    bag(v, 1290, 140); caption(v);
  }
  // A growing pile of coins, or of red IOUs
  function pile(el, n, step, at) {
    const have = el.children.length, want = Math.min(60, Math.abs(n)), kind = n < 0 ? 'iou' : 'coin';
    if (el.dataset.kind !== kind) { el.replaceChildren(); el.dataset.kind = kind; }
    while (el.children.length > want) el.lastElementChild.remove();
    for (let i = el.children.length; i < want; i++) {
      const c = h('div.at', A.coinStack({ n: n < 0 ? -1 : 1, width: 90 })); el.append(c);
      if (!at && !first && !calm) { const delay = (i - have) * 60; c.animate([{ transform: 'translateY(-260px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-7px)', offset: 0.85 }, { transform: 'none' }], { duration: 240, delay, fill: 'backwards' }); later(S.coin, delay + 160); }
    }
    [...el.children].forEach((c, i) => { c.style.bottom = i * step + 'px'; c.style.left = ((i * 5) % 4) - 1.5 + 'px'; });
  }

  // ------------------------------------------------------------------ what just happened
  const EVENT = {
    seal: (d) => { S.tap(); if (view && view.phase === 'vote') { fly(A.ballot({ face: 'back', width: 120 }), [[colX(d.seat), 640, 0.6, 0, 1], [(colX(d.seat) + 720) / 2, 330, 1.1, 20, 1], [720, 410, 0.7, 0, 1], [720, 450, 0.3, 0, 0]], 700); later(() => { shake('box', 7); S.knock(); }, 600); } else shake('poster' + d.seat, 4); },
    ready: (d) => { if (d.on) S.tap(); },
    uturn: (d) => { S.paper(); flash = { ...d, id: Math.random(), until: performance.now() + 2600 }; },
    posters: S.fanfare, lastWords: S.bell, hustings: S.bell, polls: S.bell, points: S.tap,
    elected: (d) => { S.fanfare(); later(() => confetti(colX(d.seat), 300, 56, 460), 250); },
    drum: () => S.roll(2.6), spotlight: S.knock, phrase: S.type, verdictTime: S.bell, paddles: () => S.roll(0.8), termOpen: () => S.brass([392, 523, 659]), termEnd: () => S.brass([523, 440, 392, 523]), memoirs: S.bell, statue: S.grand,
  };

  function compose() {
    if (!view) return;
    clearTimeout(alarm); wake = Infinity; list = []; const v = view, desk = ['memoirGuess', 'memoirOpen', 'purses'].includes(v.phase);
    if (flash) { const rest = flash.until - performance.now(); if (rest <= 0 || v.phase !== 'hustings') flash = null; else wake = rest + 20; }
    stage.dataset.phase = v.phase; cheer(v.phase === 'termEnd' || v.phase === 'statue' || (v.phase === 'count' && v.step === 'winner'));
    const lawOn = v.phase !== 'law' || beat(700);
    setTown(lawOn ? v.town : v.town.slice(0, -1), !first && v.phase === 'law');
    if (desk) setDesk(v.phase === 'purses' ? 'ledger' : 'memoirs');
    if (v.phase === 'law' && v.current.law && !calm) { const s = A.SLOTS[v.current.law.slot], z = 1.42; camera(beat(4700) ? null : { z, x: Math.max(-1440 * z + 1440 - 90, Math.min(90, 720 - s.x * z)), y: Math.max(-FENCE * z + FENCE + 10, Math.min(0, 330 - (s.y - s.h / 2) * z)) }); }
    else camera(desk ? { y: -H } : null);
    dim.classList.toggle('on', v.phase === 'excuse' || (v.phase === 'verdictReveal' && v.step === 'envelope'));
    fence.classList.toggle('off', desk || v.phase === 'intro' || v.phase === 'statue'); crowd.classList.toggle('off', !(v.phase === 'intro' || v.phase === 'statue')); folk.classList.toggle('off', desk || v.phase === 'intro' || v.phase === 'statue');
    next.hidden = v.phase !== 'intro';
    SCENE[v.phase](v); reconcile();
    if (first) { queue.length = 0; } else queue.splice(0).forEach((fn) => fn());
    if (forced == null && wake < Infinity) alarm = setTimeout(compose, wake + 8);
    clockText();
  }
  function clockText() { const el = front.querySelector('.clock'), l = api.timeLeft && api.timeLeft(); if (el && l != null) { const s = Math.ceil(l / 1000); el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); } }
  const ticking = setInterval(clockText, 250);

  return {
    render(v, i) {
      if (!SCENE[v.phase]) return;
      info = i || {}; forced = info.at == null ? null : info.at;
      const key = [v.phase, v.step, v.term, v.current && v.current.i, v.memoirs && v.memoirs.slips.length, v.uturnsOpen].join('/'), t = info.timer;
      if (key !== stepKey) {
        stepKey = key; fired = new Set(); started = performance.now() - (t && t.running ? Math.max(0, t.dur - t.left) : first ? 1e7 : 0);
        const usual = NOMINAL[v.phase + '/' + v.step] || NOMINAL[v.phase] || (v.memoirs && v.memoirs.slips.length && v.memoirs.slips[v.memoirs.slips.length - 1].outcome !== 'excused' ? 2800 : 6000); pace = t && t.dur < usual * 0.7 ? t.dur / usual : 1;
      }
      view = v; stage.classList.toggle('paused', !!info.paused);
      if (!first) for (const e of info.events || []) if (EVENT[e.name]) EVENT[e.name](e.data || {});
      if (first) stage.classList.add('instant'); compose(); if (first) { stage.getBoundingClientRect(); requestAnimationFrame(() => stage.classList.remove('instant')); } first = false;
    },
    destroy() { clearTimeout(alarm); clearInterval(ticking); sounds.forEach(clearTimeout); watch.disconnect(); windowEl.remove(); },
  };
}
