'use strict';
// Ten Thousand Winters: all rules. See VIEWS.md for what the screens receive.

// ---------------------------------------------------------------- settings
const C = {
  CHAPTERS: 2, START_FLAMES: 5, MAX_FLAMES: 8, FLAME_CHANGE: [-3, -1, 0, 1], FINAL_MULTIPLIER: 2, UNFINISHED_COST: 2,
  MAX_STROKES: 7, MAX_STROKE_LENGTH: 2400, MIN_TOTAL_LINE: 250, MIN_LARGER_SIDE: 120, MAX_RAW_POINTS: 3000, RAW_STEP: 2,
  FIT_SIZE: 800, POINT_SPACING: 8, MAX_POINTS: 1200, MIN_STROKE_LENGTH: 12, SETTLE_SIZE: 840, SETTLE_MARGIN: 80,
  MIN_SURVIVING_LINE: 0.4, FLOOD: 0.3, FROST: 0.25, ROCKFALL: 0.25,
  SAND_STROKES: 2, SAND_CAP: 0.35, SAND_TRIM: 0.12, SPECK: 8,
  QUAKE_DROP: 160, QUAKE_GAP: 30, GLACIER_SCALE: 0.5, REPEAT_BLOCK: 3,
};
// Milliseconds. "late" is the extra patience after a guide clock before the game carries on without somebody.
const T = {
  chapterOpen: 10000, carve: 75000, grace: 30000, carveLate: 60000, grid: 7000, strike: 6000, warn: 6000, plead: 12000,
  choose: 20000, chooseLate: 40000, opening: 5000, uncover: 5000, first: 20000, firstLate: 40000,
  compare: 45000, afterMemory: 20000, compareLate: 60000,
  hush: 1500, rewind: 1600, rewindFinal: 2200, blocked: 900, word: 2600, vote: 1500, voteFinal: 2200,
  fire: 5000, fireFinal: 6500, ending: 8000, gallery: 25000,
};
const SEATS = [0, 1, 2, 3];

// ---------------------------------------------------------------- content
const FAMILIES = [
  ['Horse', 'Dog', 'Table', 'Bridge'], ['Sun', 'Daisy', 'Spider', 'Hedgehog'], ['Teapot', 'Elephant', 'Watering can', 'Swan'],
  ['Snake', 'River', 'Scarf', 'Smoke'], ['Mountain', 'Tent', 'Pizza slice', "Witch's hat"], ['Apple', 'Balloon', 'Bomb', 'Onion'],
  ['Doughnut', 'Wheel', 'Fried egg', 'Eye'], ['Lighthouse', 'Candle', 'Rocket', 'Bottle'], ['Mushroom', 'Umbrella', 'Tree', 'Lamp'],
  ['Lollipop', 'Magnifying glass', 'Tennis racket', 'Frying pan'], ['Bird', 'Aeroplane', 'Butterfly', 'Bat'], ['Fish', 'Whale', 'Submarine', 'Leaf'],
  ['Car', 'Tractor', 'Skateboard', 'Pram'], ['Sailing boat', 'Shark', 'Iron', 'Shoe'], ['House', 'Envelope', 'Present', 'Birdcage'],
  ['Television', 'Window', 'Chessboard', 'Calendar'], ['Ladder', 'Railway', 'Fence', 'Comb'], ['Mug', 'Bucket', 'Flowerpot', 'Basket'],
  ['Crown', 'Castle', 'Crocodile', 'Birthday cake'], ['Banana', 'Moon', 'Boomerang', 'Hammock'], ['Glasses', 'Bicycle', 'Binoculars', 'Scissors'],
  ['Snowman', 'Pear', 'Guitar', 'Vase'], ['Hammer', 'Axe', 'Anchor', 'Sword'], ['Lightning', 'Staircase', 'Star', 'Accordion'],
  ['Cat', 'Rabbit', 'Owl', 'Fox'], ['Octopus', 'Jellyfish', 'Hand', 'Chandelier'], ['Snail', 'Tortoise', 'Igloo', 'Helmet'],
  ['Kite', 'Mouse', 'Tadpole', 'Comet'], ['Chair', 'Bed', 'Sofa', 'Bath'], ['Pencil', 'Carrot', 'Ice cream', 'Feather'],
];
const DISASTERS = {
  flood: { name: 'Flood', kind: 'loss', text: 'Washes away the bottom third.', short: 'Bottom third gone' },
  frost: { name: 'Bitter Frost', kind: 'loss', text: 'Flakes off the top quarter.', short: 'Top quarter gone' },
  rockfall: { name: 'Rockfall', kind: 'loss', text: 'Punches a hole in the middle.', short: 'Hole in the middle' },
  sandstorm: { name: 'Sandstorm', kind: 'loss', text: 'Buries every dot and the shortest line or two.', short: 'Dots and short lines gone' },
  earthquake: { name: 'Earthquake', kind: 'move', text: 'Splits it down the middle and drops one half.', short: 'One half dropped' },
  landslide: { name: 'Landslide', kind: 'move', text: 'Tips it on its side.', short: 'Tipped on its side' },
  glacier: { name: 'Glacier', kind: 'move', text: 'Squashes it to half its height.', short: 'Half its height' },
  restorer: { name: 'Clumsy Restorer', kind: 'meddler', text: 'Redraws every line, badly, with a ruler.', short: 'Curves made straight' },
  descendant: { name: 'Proud Descendant', kind: 'meddler', text: 'Adds a smiling face, to help.', short: 'Smiling face added' },
  shepherd: { name: 'Bored Shepherd', kind: 'meddler', text: 'Adds four little legs.', short: 'Four legs added' },
};
const OF_KIND = (k) => Object.keys(DISASTERS).filter((d) => DISASTERS[d].kind === k);
const CHAPTER_LINES = ['Winter 1. Everyone is very optimistic.', 'Winter 5,000. Mistakes have been made.'];
const RESULT_LINES = ['Nobody. Nobody at all.', 'Only one. The fire shrinks.', 'Two of three. The fire holds.', 'All three! The fire leaps.'];
const RANKS = ['Cold Ash', 'Ember', 'Kindling', 'Kindling', 'Hearth', 'Hearth', 'Bonfire', 'Bonfire', 'Eternal Fire']; // by flames, 0 to 8

// ---------------------------------------------------------------- drawings
// A drawing is a list of strokes {kind:'carved'|'graffiti', xy:[x0,y0,x1,y1,...], f:'1131000'}.
// f has one digit per point: bit 1 = still there, bit 2 = not joined to the point before it.
const r1 = (n) => Math.round(n * 10) / 10;
const unpack = (d) => d.map((s) => ({ kind: s.kind, pts: Array.from(s.f, (c, i) => ({ x: s.xy[2 * i], y: s.xy[2 * i + 1], alive: (c & 1) === 1, brk: (c & 2) === 2 })) }));
const pack = (d) => d.map((s) => {
  const xy = new Array(s.pts.length * 2); let f = '';
  s.pts.forEach((p, i) => { xy[2 * i] = Math.round(p.x); xy[2 * i + 1] = Math.round(p.y); f += (p.alive ? 1 : 0) + (p.brk ? 2 : 0); });
  return { kind: s.kind, xy, f };
});
const lineLength = (xy) => { let n = 0; for (let i = 2; i < xy.length; i += 2) n += Math.hypot(xy[i] - xy[i - 2], xy[i + 1] - xy[i - 1]); return n; };
function boxOf(points) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of points) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
const rawBox = (strokes) => { const pts = []; for (const s of strokes) for (let i = 0; i < s.length; i += 2) pts.push({ x: s[i], y: s[i + 1] }); return boxOf(pts); };

function resample(xy, spacing) {
  const len = lineLength(xy), n = Math.max(2, Math.round(len / spacing) + 1), out = [];
  let seg = 2, done = 0, segLen = Math.hypot(xy[2] - xy[0], xy[3] - xy[1]);
  for (let k = 0; k < n; k++) {
    const want = (len * k) / (n - 1);
    while (seg + 2 < xy.length && done + segLen < want) { done += segLen; seg += 2; segLen = Math.hypot(xy[seg] - xy[seg - 2], xy[seg + 1] - xy[seg - 1]); }
    const t = segLen > 0 ? Math.min(1, Math.max(0, (want - done) / segLen)) : 0;
    out.push({ x: xy[seg - 2] + (xy[seg] - xy[seg - 2]) * t, y: xy[seg - 1] + (xy[seg + 1] - xy[seg - 1]) * t, alive: true, brk: false });
  }
  return out;
}
// raw: list of flat strokes in pad units. Returns the enlarged, centred, evenly sampled stone.
function normalise(raw, coarse) {
  const b = rawBox(raw), k = C.FIT_SIZE / Math.max(b.w, b.h, 1);
  const strokes = raw.map((s) => {
    const xy = s.map((v, i) => (i % 2 ? (v - b.cy) * k + 500 : (v - b.cx) * k + 500));
    if (lineLength(xy) >= C.MIN_STROKE_LENGTH) return xy;
    const c = rawBox([xy]), half = C.MIN_STROKE_LENGTH / 2;
    return [c.cx - half, c.cy, c.cx + half, c.cy];
  });
  const total = strokes.reduce((n, s) => n + lineLength(s), 0);
  const spacing = Math.max(coarse || C.POINT_SPACING, total / C.MAX_POINTS);
  return pack(strokes.map((xy) => ({ kind: 'carved', pts: resample(xy, spacing) })));
}
const countAlive = (d) => d.reduce((n, s) => { if (s.kind === 'carved') for (const c of s.f) n += c & 1; return n; }, 0);
const countAll = (d) => d.reduce((n, s) => n + (s.kind === 'carved' ? s.f.length : 0), 0);
function carvingProblem(raw) {
  const short = 'A little more, please. This is meant to last ten thousand years.';
  if (!raw.length) return short;
  const b = rawBox(raw), total = raw.reduce((n, s) => n + lineLength(s), 0);
  return total < C.MIN_TOTAL_LINE || Math.max(b.w, b.h) < C.MIN_LARGER_SIDE ? short : null;
}

// ---------------------------------------------------------------- disasters
const graffiti = (xy) => ({ kind: 'graffiti', pts: resample(xy, C.POINT_SPACING) });
const EFFECTS = {
  flood(d, m) { m.killSorted(Math.floor(C.FLOOD * m.n), (p) => -p.y, (g, killed) => g.y >= Math.min(...killed.map((p) => p.y))); },
  frost(d, m) { m.killSorted(Math.floor(C.FROST * m.n), (p) => p.y, (g, killed) => g.y <= Math.max(...killed.map((p) => p.y))); },
  rockfall(d, m) {
    const ax = m.live.reduce((n, p) => n + p.x, 0) / m.n, ay = m.live.reduce((n, p) => n + p.y, 0) / m.n;
    let pool = []; for (const s of d) if (s.kind === 'carved') { const a = s.pts.filter((p) => p.alive); if (a.length >= C.SPECK) pool = pool.concat(a); }
    if (!pool.length) pool = m.live;
    let hit = pool[0], best = Infinity;
    for (const p of pool) { const q = (p.x - ax) ** 2 + (p.y - ay) ** 2; if (q < best) { best = q; hit = p; } }
    const ox = hit.x, oy = hit.y, dist = (p) => (p.x - ox) ** 2 + (p.y - oy) ** 2;
    m.killSorted(Math.floor(C.ROCKFALL * m.n), dist, (g, killed) => dist(g) <= Math.max(...killed.map(dist)));
  },
  sandstorm(d, m) {
    let budget = Math.min(Math.floor(C.SAND_CAP * m.n), m.limit);
    const list = d.filter((s) => s.kind === 'carved').map((s, i) => ({ i, a: s.pts.filter((p) => p.alive) })).filter((s) => s.a.length)
      .sort((p, q) => p.a.length - q.a.length || p.i - q.i);
    const bury = (s) => { s.a.forEach((p) => { p.alive = false; }); budget -= s.a.length; s.gone = true; };
    for (const s of list) if (s.a.length < C.SPECK && s.a.length <= budget) bury(s);
    let big = 0;
    for (const s of list) {
      if (s.gone || s.a.length < C.SPECK) continue;
      if (big === C.SAND_STROKES || s.a.length > budget) break;
      bury(s); big++;
    }
    if (!big) for (const s of list) {
      if (s.gone) continue;
      const each = Math.floor(C.SAND_TRIM * s.a.length);
      for (let k = 0; k < each && budget > 0; k++) { s.a[k].alive = false; budget--; }
      for (let k = 0; k < each && budget > 0; k++) { s.a[s.a.length - 1 - k].alive = false; budget--; }
    }
  },
  earthquake(d, m) {
    const sorted = (key) => m.live.map((p) => p[key]).sort((a, b) => a - b);
    const mid = (v) => (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2);
    const xs = sorted('x'), at = (q) => xs[Math.round(q * (xs.length - 1))];
    const across = at(0.9) - at(0.1) < 60, fault = mid(across ? sorted('y') : xs);
    for (const s of d) {
      let before = null;
      for (const p of s.pts) {
        const far = (across ? p.y : p.x) > fault;
        if (before !== null && before !== far) p.brk = true;
        before = far;
        if (far && across) p.x += C.QUAKE_DROP;
        else if (far) { p.y += C.QUAKE_DROP; p.x += C.QUAKE_GAP; }
      }
    }
  },
  landslide(d) { for (const s of d) for (const p of s.pts) { const x = p.x; p.x = 1000 - p.y; p.y = x; } },
  glacier(d, m) {
    const b = m.box();
    for (const s of d) for (const p of s.pts) { if (b.h < 200) p.x = b.cx + (p.x - b.cx) * C.GLACIER_SCALE; else p.y = b.cy + (p.y - b.cy) * C.GLACIER_SCALE; }
  },
  restorer(d) {
    for (const s of d) {
      const n = s.pts.length; if (s.kind !== 'carved' || n < 4) continue;
      const at = [0, Math.round((n - 1) / 3), Math.round((2 * (n - 1)) / 3), n - 1], a = at.map((i) => ({ x: s.pts[i].x, y: s.pts[i].y }));
      for (let k = 0; k < 3; k++) for (let i = at[k]; i <= at[k + 1]; i++) {
        const t = at[k + 1] === at[k] ? 0 : (i - at[k]) / (at[k + 1] - at[k]);
        s.pts[i].x = a[k].x + (a[k + 1].x - a[k].x) * t; s.pts[i].y = a[k].y + (a[k + 1].y - a[k].y) * t;
      }
    }
  },
  descendant(d, m) {
    const { cx, cy } = boxOf(m.live), smile = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; smile.push(u * u * (cx - 90) + 2 * u * t * cx + t * t * (cx + 90), u * u * (cy + 20) + 2 * u * t * (cy + 130) + t * t * (cy + 20)); }
    d.push(graffiti([cx - 50, cy - 70, cx - 50, cy - 30]), graffiti([cx + 50, cy - 70, cx + 50, cy - 30]), graffiti(smile));
  },
  shepherd(d, m) {
    const b = boxOf(m.live), w = Math.max(200, b.w), x0 = b.cx - w / 2;
    for (const q of [0.15, 0.38, 0.62, 0.85]) { const x = x0 + w * q; d.push(graffiti([x, b.y1 - 10, x, b.y1 + 120, x + 25, b.y1 + 120])); }
  },
};
function settle(d) {
  const alive = []; for (const s of d) for (const p of s.pts) if (p.alive) alive.push(p);
  if (!alive.length) return;
  let b = boxOf(alive); const side = Math.max(b.w, b.h);
  if (side > C.SETTLE_SIZE) {
    const k = C.SETTLE_SIZE / side;
    for (const s of d) for (const p of s.pts) { p.x = b.cx + (p.x - b.cx) * k; p.y = b.cy + (p.y - b.cy) * k; }
    b = boxOf(alive);
  }
  const lo = C.SETTLE_MARGIN, hi = 1000 - C.SETTLE_MARGIN, nudge = (a, z) => (a < lo ? lo - a : z > hi ? hi - z : 0);
  const dx = nudge(b.x0, b.x1), dy = nudge(b.y0, b.y1);
  if (dx || dy) for (const s of d) for (const p of s.pts) { p.x += dx; p.y += dy; }
}
function applyDisaster(packed, id) {
  const d = unpack(packed), live = [];
  for (const s of d) if (s.kind === 'carved') for (const p of s.pts) if (p.alive) live.push(p);
  const n = live.length, limit = Math.max(0, n - Math.ceil(C.MIN_SURVIVING_LINE * countAll(packed)));
  const m = {
    live, n, limit,
    box: () => boxOf(d.flatMap((s) => s.pts.filter((p) => p.alive))),
    killSorted(count, key, hitsGraffiti) { // ties fall in stroke order, then point order, because sort is stable
      const killed = live.map((p) => [key(p), p]).sort((a, b) => a[0] - b[0]).slice(0, Math.min(count, limit)).map((e) => e[1]);
      if (!killed.length) return;
      for (const s of d) if (s.kind === 'graffiti') { const doomed = s.pts.filter((p) => p.alive && hitsGraffiti(p, killed)); doomed.forEach((p) => { p.alive = false; }); }
      killed.forEach((p) => { p.alive = false; });
    },
  };
  if (n) EFFECTS[id](d, m);
  settle(d);
  return pack(d);
}
// The missing parts of one stroke, ready to draw: each piece also takes in the surviving point on either side.
function goldOf(stroke) {
  let f = ''; const dead = (i) => i >= 0 && i < stroke.f.length && !(stroke.f[i] & 1);
  for (let i = 0; i < stroke.f.length; i++) f += dead(i) || dead(i - 1) || dead(i + 1) ? (i > 0 && !dead(i) && !dead(i - 1) ? 3 : 1) : 0;
  return { kind: 'gold', xy: stroke.xy, f };
}
const restore = (d, i) => d.map((s, k) => (k === i ? { ...s, f: '1'.repeat(s.f.length) } : s));
const missingPct = (s) => { let n = 0; for (const c of s.f) n += !(c & 1); return n ? Math.max(1, Math.round((100 * n) / s.f.length)) : 0; };

// ---------------------------------------------------------------- setting up
let recentGames = []; // word families of the last 3 games, kept only while the server runs. Four would leave exactly 6 of the 30, and the sets would go round in a fixed cycle

function deal(rng) {
  const blocked = new Set(recentGames.flat());
  const fam = rng.shuffle(FAMILIES.map((_, i) => i).filter((i) => !blocked.has(i))).slice(0, 6);
  recentGames = [...recentGames, fam].slice(-C.REPEAT_BLOCK);
  const loss = rng.shuffle(OF_KIND('loss')), move = rng.shuffle(OF_KIND('move')), med = rng.shuffle(OF_KIND('meddler'));
  return [0, 1].map((c) => {
    const words = rng.shuffle(fam.slice(3 * c, 3 * c + 3).flatMap((i) => FAMILIES[i]));
    let secrets; do { secrets = rng.shuffle(words).slice(0, 4); } while (FAMILIES.some((f) => f.filter((w) => secrets.includes(w)).length > 2));
    return { words, secrets, deck: rng.shuffle([loss[2 * c], loss[2 * c + 1], move[c], med[c]]) };
  });
}
const newStone = () => ({ status: 'blank', rev: 0, raw: [], original: null, key: null, marks: [], survived: null });
const ch = (s) => s.chapters[s.chapter - 1];
const stones = (s) => s.stones[s.chapter - 1];
const covered = (s) => SEATS.filter((i) => stones(s)[i].status === 'covered');
const clockwise = (from) => [0, 1, 2, 3].map((k) => (from + k) % 4);
// A stone keeps only its original and the list of what happened to it; every later look is worked out from those, and remembered.
const looks = new Map();
function look(st, count, next) {
  let key = st.key, d = st.original;
  const ids = st.marks.slice(0, count).filter((m) => !m.blocked).map((m) => m.id);
  for (const id of next ? [...ids, next] : ids) {
    key += '>' + id; let v = looks.get(key);
    if (!v) { v = applyDisaster(d, id); looks.set(key, v); if (looks.size > 200) looks.delete(looks.keys().next().value); }
    d = v;
  }
  return d;
}
const current = (st) => look(st, st.marks.length);
function fingerprint(text) { let a = 5381, b = 52711; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = (Math.imul(a, 33) ^ c) | 0; b = (Math.imul(b, 31) + c) | 0; } return `${a >>> 0}.${b >>> 0}.${text.length}`; }
const readersOf = (seat) => clockwise(seat).slice(1);

// ---------------------------------------------------------------- the flow
function go(s, ctx, phase, ms) { s.phase = phase; s.late = false; ctx.timer(ms, phase); }

function openChapter(s, ctx, n) {
  s.chapter = n; s.strikes = 0; s.shown = 2; s.strike = null; s.open = null; s.carveStage = null;
  ctx.emit('chapter', { chapter: n });
  go(s, ctx, 'chapterOpen', T.chapterOpen);
}
function startCarving(s, ctx) { s.unfinished = null; s.carveStage = 'clock'; go(s, ctx, 'carve', T.carve); ctx.emit('carving'); }
function handIn(s, seat, ctx) {
  const st = stones(s)[seat];
  st.original = normalise(st.raw); st.key = fingerprint(JSON.stringify(st.original)); st.raw = []; st.status = 'covered';
  ctx.emit('carved', { seat });
}
// Every stone nobody finished costs flames, and its disaster strikes the others all the same (see strikesNeeded):
// so the last stone of a chapter always takes all four, and leaving one empty is never the clever choice.
function loseUnfinished(s, ctx) {
  const seats = waiting(s), from = s.flames; if (!seats.length) return;
  for (const i of seats) { stones(s)[i].status = 'lost'; stones(s)[i].raw = []; ctx.emit('lost', { seat: i }); }
  const n = seats.length, cost = n * C.UNFINISHED_COST, to = s.flames = Math.max(0, from - cost);
  s.unfinished = {
    seats, change: -cost, from, to, line: n === 1 ? 'An empty stone feeds no fire.' : 'Empty stones feed no fire.',
    sum: `${n} unfinished stone${n === 1 ? '' : 's'}: ${flameSum(from, -cost, to)}`,
  };
  ctx.emit('unfinished', { seats: seats.slice(), from, to });
}
function carvingDone(s, ctx) {
  if (stones(s).some((st) => st.status === 'blank')) return;
  s.carveStage = null;
  if (s.flames === 0) return finish(s, ctx, false);
  if (!covered(s).length) return nextAfterChapter(s, ctx);
  go(s, ctx, 'grid', T.grid); ctx.emit('grid');
}
const strikesNeeded = (s) => 5 - covered(s).length; // before a stone may be read: 1 with four stones hidden, 4 with one
function strike(s, ctx) {
  s.unfinished = null;
  const id = ch(s).deck[s.strikes], left = covered(s), hits = [];
  for (const seat of left) {
    const st = stones(s)[seat], cloakers = SEATS.filter((i) => s.cloaks[i].state === 'placed' && s.cloaks[i].on === seat);
    const mark = { id, blocked: cloakers.length > 0, cloakers };
    st.marks.push(mark); hits.push({ seat, blocked: mark.blocked, cloakers });
  }
  for (const c of s.cloaks) if (c.state === 'placed') c.state = 'spent';
  s.strikes++; s.shown = Math.max(s.shown, s.strikes);
  s.strike = { id, number: s.strikes, hits, lastStone: s.strikes === 4, again: s.strikes < strikesNeeded(s) };
  go(s, ctx, 'strike', T.strike);
  ctx.emit('strike', { id, hits: hits.map((h) => ({ ...h })) });
}
function warn(s, ctx) { s.shown = Math.max(s.shown, s.strikes + 1); go(s, ctx, 'warn', T.warn); ctx.emit('warn', { id: ch(s).deck[s.strikes] }); }
function speak(s, ctx, index) {
  if (index === 0) s.plead = { order: clockwise(s.keeper).filter((i) => stones(s)[i].status === 'covered'), index: 0 };
  s.plead.index = index;
  if (index >= s.plead.order.length) { s.plead = null; s.choices = [null, null, null, null]; go(s, ctx, 'choose', T.choose); return ctx.emit('choose'); }
  go(s, ctx, 'plead', T.plead); ctx.emit('speaker', { seat: s.plead.order[index] });
}
function pickStone(s) {
  const open = covered(s), votes = s.choices.map((c) => (c ? c.stone : null)), count = (i) => votes.filter((v) => v === i).length;
  const top = Math.max(...open.map(count)), tied = open.filter((i) => count(i) === top);
  if (top === 0) return { stone: clockwise(s.keeper).find((i) => open.includes(i)), tied: [], decider: null };
  if (tied.length === 1) return { stone: tied[0], tied: [], decider: null };
  const decider = clockwise(s.keeper).find((i) => tied.includes(votes[i]));
  return { stone: votes[decider], tied, decider };
}
function closeChoosing(s, ctx) {
  const r = pickStone(s); s.cloaks.forEach((c) => { c.returned = false; });
  s.choices.forEach((c, i) => {
    if (!c || c.cloak == null) return;
    if (c.cloak === r.stone) s.cloaks[i] = { state: 'ready', on: null, returned: true };
    else s.cloaks[i] = { state: 'placed', on: c.cloak, returned: false };
  });
  s.opening = { votes: s.choices.map((c) => (c ? c.stone : null)), stone: r.stone, tied: r.tied, decider: r.decider, keeper: s.keeper };
  s.choices = null; s.keeper = (s.keeper + 1) % 4;
  go(s, ctx, 'opening', T.opening);
  ctx.emit('opening', { stone: s.opening.stone, votes: s.opening.votes.slice(), tied: r.tied.length > 0 });
}
function uncover(s, ctx, seat) {
  const st = stones(s)[seat]; st.status = 'open'; st.survived = countAlive(current(st)) / countAll(st.original);
  s.open = {
    seat, number: s.readings.length + 1, final: s.chapter === C.CHAPTERS && covered(s).length === 0,
    first: [null, null, null, null], firstLocked: [], votes: [null, null, null, null], memory: null, gold: null, stroke: null, step: 0,
  };
  s.opening = null; s.strike = null;
  go(s, ctx, 'uncover', T.uncover); ctx.emit('uncover', { seat, final: s.open.final });
}
function firstGuesses(s, ctx) { go(s, ctx, 'firstGuess', T.first); }
function compare(s, ctx) {
  const o = s.open, st = stones(s)[o.seat], anything = current(st).some((k) => k.kind === 'carved' && k.f.split('').some((c) => !(c & 1)));
  o.memory = !s.memories[o.seat] ? 'none' : anything ? 'thinking' : 'kept';
  go(s, ctx, 'compare', T.compare); ctx.emit('guesses');
}
function answerMemory(s, ctx, stroke) {
  const o = s.open, st = stones(s)[o.seat];
  if (stroke == null) { o.memory = 'kept'; return ctx.emit('memory', { seat: o.seat, used: false }); }
  o.memory = 'used'; o.stroke = stroke; o.gold = goldOf(current(st)[stroke]); s.memories[o.seat] = false;
  ctx.emit('memory', { seat: o.seat, used: true });
}
const stepsOf = (s) => {
  const o = s.open, marks = stones(s)[o.seat].marks;
  return [{ kind: 'hush' }, ...marks.map((m, i) => ({ kind: 'rewind', mark: i })).reverse(), { kind: 'word' }, ...readersOf(o.seat).map((seat) => ({ kind: 'vote', seat }))];
};
function revealStep(s, ctx, i) {
  const o = s.open, steps = stepsOf(s); o.step = i;
  if (i >= steps.length) return score(s, ctx);
  const p = steps[i], st = stones(s)[o.seat], word = ch(s).secrets[o.seat], big = o.final;
  let ms = T[p.kind];
  if (p.kind === 'rewind') ms = st.marks[p.mark].blocked ? T.blocked : big ? T.rewindFinal : T.rewind;
  if (p.kind === 'vote' && big) ms = T.voteFinal;
  go(s, ctx, 'reveal', ms);
  if (p.kind === 'hush') ctx.emit('hush', { final: big });
  if (p.kind === 'rewind') ctx.emit('rewind', { id: st.marks[p.mark].id, blocked: st.marks[p.mark].blocked });
  if (p.kind === 'word') ctx.emit('word', { word });
  if (p.kind === 'vote') ctx.emit('vote', { seat: p.seat, word: o.votes[p.seat], right: o.votes[p.seat] === word });
}
// The last stone counts double, and if nobody at all reads it the fire goes out, however high it burns.
const flameMath = (from, correct, final) => { const change = final && !correct ? -from : C.FLAME_CHANGE[correct] * (final ? C.FINAL_MULTIPLIER : 1) || 0; return { change, to: Math.max(0, Math.min(C.MAX_FLAMES, from + change)) }; };
function flameSum(from, change, to) {
  const f = (n) => `${n} flame${n === 1 ? '' : 's'}`, sum = `${from} ${change > 0 ? '+' : '-'} ${Math.abs(change)}`;
  if (!change) return `still ${f(to)}`;
  return from + change === to ? `${sum} = ${f(to)}` : change > 0 ? `${sum}, but the fire holds only ${C.MAX_FLAMES}` : `${sum}, so no flames are left`;
}
function sumLine(from, correct, final, change, to) {
  if (final && !correct) return 'None right on the last stone: the fire goes out';
  return `${correct} right${final && change ? ', counted double' : ''}: ${flameSum(from, change, to)}`;
}
function score(s, ctx) {
  const o = s.open, st = stones(s)[o.seat], word = ch(s).secrets[o.seat], from = s.flames;
  const correct = readersOf(o.seat).filter((i) => o.votes[i] === word).length, { change, to } = flameMath(from, correct, o.final);
  s.flames = to; st.status = 'read';
  s.readings.push({
    number: o.number, chapter: s.chapter, seat: o.seat, word, final: o.final, first: o.first, votes: o.votes, correct, change, from, to,
    disasters: st.marks.map((m) => ({ id: m.id, blocked: m.blocked })), survived: Math.round(st.survived * 100), memory: o.memory === 'used',
    line: RESULT_LINES[correct] + (o.final && correct && change ? ' Counted double.' : ''), sum: sumLine(from, correct, o.final, change, to),
    extra: change > 0 && from + change > C.MAX_FLAMES ? 'The fire can hold no more.' : null,
  });
  go(s, ctx, 'fire', o.final ? T.fireFinal : T.fire); ctx.emit('fire', { from, to, correct, final: o.final });
}
function afterFire(s, ctx) {
  s.open = null;
  if (s.flames === 0) return finish(s, ctx, false);
  if (covered(s).length) return strike(s, ctx);
  nextAfterChapter(s, ctx);
}
function nextAfterChapter(s, ctx) {
  s.open = null; s.strike = null;
  if (s.chapter < C.CHAPTERS) return openChapter(s, ctx, s.chapter + 1);
  finish(s, ctx, s.flames > 0 && s.readings.length > 0);
}
function finish(s, ctx, win) {
  s.win = win; s.awards = awards(s); s.open = null; s.strike = null; s.plead = null;
  go(s, ctx, 'ending', T.ending); ctx.emit('ending', { win, flames: s.flames });
}
function gallery(s, ctx, page) {
  if (page > s.chapter) { s.phase = 'awards'; ctx.clearTimer(); return ctx.emit('awards'); }
  s.page = page; s.ready = []; go(s, ctx, 'gallery', T.gallery); ctx.emit('gallery', { page });
}
const rank = (s) => (s.win ? RANKS[s.flames] : RANKS[0]);
function awards(s) {
  const out = [], plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const best = (key, title, value, detail, least) => {
    const v = SEATS.map(value), top = Math.max(...v.filter((n) => n != null), -1);
    if (top < least) return;
    out.push({ key, title, seats: SEATS.filter((i) => v[i] != null && Math.abs(v[i] - top) < 1e-9), value: Math.round(top), detail: detail(Math.round(top)) });
  };
  const right = (f) => s.readings.reduce((n, r) => n + f(r), 0);
  best('sturdiest', 'Sturdiest Carver', (i) => { const l = s.stones.map((c) => c[i]).filter((t) => t.survived != null); return l.length ? (100 * l.reduce((n, t) => n + t.survived, 0)) / l.length : null; }, (n) => `${n} percent of the drawing survived`, 0);
  best('clearest', 'Clearest Carver', (i) => right((r) => (r.seat === i ? r.correct : 0)), (n) => `${plural(n, 'right answer')} received`, 1);
  best('reader', 'Best Reader', (i) => right((r) => (r.votes[i] === r.word ? 1 : 0)), (n) => `${plural(n, 'right answer')} given`, 1);
  best('cloaked', 'Most Cloak-Worthy', (i) => s.stones.reduce((n, c) => n + c[i].marks.reduce((k, m) => k + m.cloakers.length, 0), 0), (n) => `sheltered by ${plural(n, 'Cloak')}`, 1);
  best('trusted', 'Should Have Trusted Yourself', (i) => right((r) => (r.first[i] === r.word && r.votes[i] !== r.word ? 1 : 0)), (n) => `right first, then wrong, ${n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'}`, 1);
  const none = SEATS.filter((i) => !out.some((a) => a.seats.includes(i)));
  if (none.length) out.push({ key: 'excuse', title: 'Keeper of the Good Excuse', seats: none, value: null, detail: 'it was the weather' });
  return out;
}

// ---------------------------------------------------------------- moves
const waiting = (s) => {
  switch (s.phase) {
    case 'carve': return SEATS.filter((i) => stones(s)[i].status === 'blank');
    case 'plead': return [s.plead.order[s.plead.index]];
    case 'choose': return SEATS.filter((i) => !s.choices[i]);
    case 'firstGuess': return SEATS.filter((i) => i !== s.open.seat && !s.open.firstLocked.includes(i));
    case 'compare': return s.open.memory === 'thinking' ? [s.open.seat] : SEATS.filter((i) => i !== s.open.seat && s.open.votes[i] == null);
    default: return [];
  }
};
const LATE = { choose: 'chooseLate', firstGuess: 'firstLate', compare: 'compareLate' };
function cleanStrokes(list) {
  if (!Array.isArray(list)) return null;
  if (list.length > C.MAX_STROKES) return null;
  const out = [];
  for (const s of list) {
    if (!Array.isArray(s) || s.length < 2 || s.length % 2 || s.length > 2 * C.MAX_RAW_POINTS) return null;
    if (!s.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1000)) return null;
    let xy = s.map(r1); if (xy.length === 2) xy = [...xy, ...xy];
    let len = 0; // one stroke ends by itself after 2,400 units
    for (let i = 2; i < xy.length; i += 2) {
      const d = Math.hypot(xy[i] - xy[i - 2], xy[i + 1] - xy[i - 1]);
      if (len + d > C.MAX_STROKE_LENGTH) { const t = (C.MAX_STROKE_LENGTH - len) / d; xy = [...xy.slice(0, i), r1(xy[i - 2] + (xy[i] - xy[i - 2]) * t), r1(xy[i - 1] + (xy[i + 1] - xy[i - 1]) * t)]; break; }
      len += d;
    }
    const thin = xy.slice(0, 2), end = xy.length - 2; // drop crowded points, always keeping the last
    for (let i = 2; i < end; i += 2) if (Math.hypot(xy[i] - thin[thin.length - 2], xy[i + 1] - thin[thin.length - 1]) >= C.RAW_STEP) thin.push(xy[i], xy[i + 1]);
    out.push([...thin, xy[end], xy[end + 1]]);
  }
  return out;
}
function saveCarving(s, seat, a) {
  const st = stones(s)[seat], strokes = cleanStrokes(a.strokes);
  if (a.chapter !== s.chapter) return 'That carving belongs to another winter.';
  if (!Number.isSafeInteger(a.revision) || a.revision < 1) return 'That carving did not arrive properly.';
  if (!strokes) return 'That carving did not arrive properly.';
  if (a.revision === st.rev && JSON.stringify(strokes) === JSON.stringify(st.raw)) return; // the same message twice does no harm
  if (a.revision <= st.rev) return 'A newer carving is already saved.';
  st.rev = a.revision; st.raw = strokes;
}
function wordProblem(s, seat, word) {
  if (typeof word !== 'string' || !ch(s).words.includes(word)) return 'Pick one of the words on the table.';
  if (crossed(s, word)) return 'That word is already crossed off.';
  if (ch(s).secrets[seat] === word) return 'Not that one. You know why.';
  return null;
}
const crossed = (s, word) => s.readings.some((r) => r.chapter === s.chapter && r.word === word);

const MOVES = {
  saveStrokes(s, seat, a) {
    if (s.phase !== 'carve' || stones(s)[seat].status !== 'blank') return 'Your stone is out of your hands now.';
    return saveCarving(s, seat, a);
  },
  finishCarving(s, seat, a, ctx) {
    if (s.phase !== 'carve' || stones(s)[seat].status !== 'blank') return 'Your stone is out of your hands now.';
    if (a.strokes !== undefined) { const bad = saveCarving(s, seat, a); if (bad) return bad; }
    const problem = carvingProblem(stones(s)[seat].raw); if (problem) return problem;
    handIn(s, seat, ctx); carvingDone(s, ctx);
  },
  begged(s, seat, a, ctx) {
    if (s.phase !== 'plead' || waiting(s)[0] !== seat) return 'It is not your turn to beg.';
    speak(s, ctx, s.plead.index + 1);
  },
  choose(s, seat, a, ctx) {
    if (s.phase !== 'choose') return 'There is nothing to vote on now.';
    const open = covered(s), cloak = a.cloak === undefined ? null : a.cloak;
    if (!Number.isInteger(a.stone) || !open.includes(a.stone)) return 'Pick a stone that is still hidden.';
    if (cloak !== null) {
      if (!Number.isInteger(cloak) || !open.includes(cloak)) return 'A Cloak only shields a stone that is still hidden.';
      if (cloak === seat) return 'You cannot cloak your own stone.';
      if (s.cloaks[seat].state !== 'ready') return 'Your Cloak is already used.';
    }
    const isNew = !s.choices[seat];
    s.choices[seat] = { stone: a.stone, cloak }; s.cloaks[seat].returned = false;
    if (isNew) ctx.emit('locked', { seat });
    if (!waiting(s).length) closeChoosing(s, ctx);
  },
  firstGuess(s, seat, a, ctx) {
    if (s.phase !== 'firstGuess' || seat === s.open.seat) return 'You cannot guess now.';
    if (s.open.firstLocked.includes(seat)) return 'Your first guess is locked.';
    const bad = wordProblem(s, seat, a.word); if (bad) return bad;
    s.open.first[seat] = a.word; s.open.firstLocked.push(seat); ctx.emit('locked', { seat });
    if (!waiting(s).length) compare(s, ctx);
  },
  memory(s, seat, a, ctx) {
    if (s.phase !== 'compare' || seat !== s.open.seat) return 'You cannot use a Memory now.';
    if (s.open.memory !== 'thinking') return s.memories[seat] ? 'You have already answered.' : 'Your Memory is already used.';
    if (a.stroke !== null) {
      const now = current(stones(s)[seat]);
      if (!Number.isInteger(a.stroke) || a.stroke < 0 || a.stroke >= now.length || now[a.stroke].kind !== 'carved') return 'Pick one of your own lines.';
      if (!missingPct(now[a.stroke])) return 'That line is still there.';
    }
    answerMemory(s, ctx, a.stroke);
    if (ctx.timeLeft() < T.afterMemory) ctx.timer(T.afterMemory, 'compare');
  },
  finalVote(s, seat, a, ctx) {
    if (s.phase !== 'compare' || seat === s.open.seat) return 'You cannot answer now.';
    if (s.open.memory === 'thinking') return 'Waiting for the carver.';
    const bad = wordProblem(s, seat, a.word); if (bad) return bad;
    const isNew = s.open.votes[seat] == null;
    s.open.votes[seat] = a.word; if (isNew) ctx.emit('locked', { seat });
    if (!waiting(s).length) revealStep(s, ctx, 0);
  },
  ready(s, seat, a, ctx) {
    if (s.phase !== 'gallery') return 'Not just now.';
    if (s.ready.includes(seat)) return 'The others are still looking.';
    s.ready.push(seat); if (s.ready.length === 4) gallery(s, ctx, s.page + 1);
  },
};

// ---------------------------------------------------------------- views
const disaster = (id) => ({ id, ...DISASTERS[id] });
const markView = (m) => ({ ...disaster(m.id), blocked: m.blocked, cloakers: m.cloakers });
const isReading = (s) => ['uncover', 'firstGuess', 'compare', 'reveal', 'fire'].includes(s.phase);
const isEnd = (s) => ['ending', 'gallery', 'awards'].includes(s.phase);
const beforeGrid = (s) => s.phase === 'chapterOpen' || s.phase === 'carve';
const locked = (s) => {
  if (s.phase === 'choose') return SEATS.filter((i) => s.choices[i]);
  if (s.phase === 'firstGuess') return SEATS.filter((i) => s.open.firstLocked.includes(i));
  if (s.phase === 'compare') return SEATS.filter((i) => s.open.votes[i] != null);
  return [];
};
const shownDrawing = (s) => { const d = current(stones(s)[s.open.seat]); return s.open.memory === 'used' ? restore(d, s.open.stroke) : d; };
// What is left on the stone, and nothing else: before the reveal no screen may even receive where the lost parts were,
// how many lines there were, or which grooves the carver did not cut.
function remains(d) {
  const out = [];
  for (const s of d) {
    let run = null;
    for (let i = 0; i < s.f.length; i++) {
      if (!(s.f[i] & 1)) { run = null; continue; }
      if (!run || s.f[i] & 2) out.push(run = { kind: 'carved', xy: [], f: '' });
      run.xy.push(s.xy[2 * i], s.xy[2 * i + 1]); run.f += '1';
    }
  }
  return out;
}
const guessList = (seat, words) => readersOf(seat).map((i) => ({ seat: i, word: words[i] }));

// The last stone of the game: known already while the disaster strikes it.
const isFinal = (s) => !!(s.open && s.open.final) || (s.phase === 'strike' && s.chapter === C.CHAPTERS && s.strike.lastStone);
// What this reading can do to the fire. `need` is how many right answers keep it alive.
function stakesView(s) {
  if (!(s.phase === 'opening' || (s.phase === 'strike' && s.strike.lastStone) || (isReading(s) && s.phase !== 'fire'))) return null;
  const final = isFinal(s), changes = [0, 1, 2, 3].map((n) => flameMath(s.flames, n, final).change), need = [0, 1, 2, 3].find((n) => flameMath(s.flames, n, final).to > 0);
  const ranks = final ? [0, 1, 2, 3].map((n) => RANKS[flameMath(s.flames, n, final).to]) : null; // so that playing safe openly gives up the higher rank
  return { final, changes, ranks, need, line: need === 0 ? null : need === 1 ? 'If nobody reads this one, the fire goes out.' : `We need at least ${need} right, or the fire goes out.` };
}
const carveNote = { cost: C.UNFINISHED_COST, warning: `An unfinished stone costs ${C.UNFINISHED_COST} flame${C.UNFINISHED_COST === 1 ? '' : 's'} and spares the others nothing.` };

function openView(s) {
  const o = s.open, st = stones(s)[o.seat], word = ch(s).secrets[o.seat], fire = s.phase === 'fire';
  const steps = stepsOf(s), revealing = s.phase === 'reveal', step = revealing ? steps[o.step] : null;
  const past = (test) => fire || (revealing && steps.slice(0, o.step + 1).some(test));
  let at = st.marks.length;
  if (fire) at = 0; else if (revealing) at -= steps.slice(0, o.step + 1).filter((p) => p.kind === 'rewind').length;
  return {
    seat: o.seat, readers: readersOf(o.seat), number: o.number, final: o.final, marks: st.marks.map(markView),
    drawing: revealing || fire ? shownDrawing(s) : remains(shownDrawing(s)), gold: o.gold, memory: s.phase === 'uncover' || s.phase === 'firstGuess' ? null : o.memory,
    first: s.phase === 'uncover' || s.phase === 'firstGuess' ? null : guessList(o.seat, o.first),
    reveal: revealing || fire ? {
      step: fire ? 'done' : step.kind, index: fire ? steps.length : o.step, count: steps.length, states: [...st.marks.map((_, i) => look(st, i)), current(st)], at,
      undoing: step && step.kind === 'rewind' ? markView(st.marks[step.mark]) : null,
      word: past((p) => p.kind === 'word') ? word : null,
      votes: readersOf(o.seat).map((i) => (past((p) => p.kind === 'vote' && p.seat === i) ? { seat: i, shown: true, word: o.votes[i], right: o.votes[i] === word } : { seat: i, shown: false, word: null, right: null })),
    } : null,
  };
}
const stoneView = (s, seat) => {
  const st = stones(s)[seat], r = st.status === 'read' ? s.readings.find((q) => q.chapter === s.chapter && q.seat === seat) : null;
  return { seat, status: s.phase === 'carve' ? 'blank' : st.status, marks: st.marks.map(markView), word: r && r.word, correct: r ? r.correct : null, picture: r ? st.original : null };
};
const galleryView = (s) => s.stones.slice(0, s.chapter).map((list, c) => ({
  chapter: c + 1, line: CHAPTER_LINES[c],
  stones: list.map((st, seat) => {
    const r = s.readings.find((q) => q.chapter === c + 1 && q.seat === seat);
    return { seat, word: s.chapters[c].secrets[seat], status: r ? 'read' : st.original ? 'unread' : 'lost', number: r ? r.number : null, correct: r ? r.correct : null, survived: r ? r.survived : null,
      marks: st.marks.map(markView), original: st.original, ruin: st.original ? current(st) : null,
      label: r ? `${r.correct} of 3 read it` : st.original ? 'Never read' : 'Never finished' };
  }).sort((a, b) => (a.number || 99) - (b.number || 99) || a.seat - b.seat),
}));
const endingView = (s) => ({
  win: s.win, rank: rank(s), flames: s.flames, stonesRead: s.readings.length,
  line: s.win ? 'Ten thousand winters, and still warm.' : s.stones.flat().some((t) => t.original) ? 'The fire is out. The pictures were lovely, apparently.' : 'Nobody carved a thing. The fire got bored and left.',
});

function table(s) {
  const c = ch(s), left = covered(s);
  const lost = s.stones.flat().filter((t) => t.status === 'lost').length;
  return {
    phase: s.phase, waiting: waiting(s), locked: locked(s), late: s.late,
    chapter: s.chapter, chapters: C.CHAPTERS, chapterLine: CHAPTER_LINES[s.chapter - 1],
    flames: s.flames, maxFlames: C.MAX_FLAMES, keeper: s.keeper, final: isFinal(s), stakes: stakesView(s),
    unfinished: ['grid', 'ending'].includes(s.phase) ? s.unfinished : null,
    stonesRead: s.readings.length, stonesTotal: 2 * 4 - lost,
    disasters: c.deck.map((id, i) => (i < s.shown ? { slot: i + 1, state: i < s.strikes - (s.phase === 'strike' ? 1 : 0) ? 'past' : s.phase === 'strike' && i === s.strikes - 1 ? 'now' : 'coming', ...disaster(id) } : { slot: i + 1, state: 'hidden' })),
    words: beforeGrid(s) ? null : c.words.map((word) => { const r = s.readings.find((q) => q.chapter === s.chapter && q.word === word); return { word, crossed: !!r, carver: r ? r.seat : null }; }),
    stones: SEATS.map((i) => stoneView(s, i)),
    cloaksLeft: SEATS.filter((i) => s.cloaks[i].state !== 'spent'), memoriesLeft: SEATS.filter((i) => s.memories[i]),
    carve: s.phase === 'carve' ? { stage: s.carveStage, done: SEATS.filter((i) => stones(s)[i].status === 'covered'), ...carveNote } : null,
    strike: s.phase === 'strike' ? { ...disaster(s.strike.id), number: s.strike.number, hits: s.strike.hits, lastStone: s.strike.lastStone, again: s.strike.again, line: s.strike.lastStone ? 'One stone left. No vote. No mercy.' : s.strike.again ? 'An empty stone cannot be read: the next disaster strikes at once.' : null } : null,
    next: ['warn', 'plead', 'choose', 'opening'].includes(s.phase) ? disaster(c.deck[s.strikes]) : null,
    plead: s.phase === 'plead' ? { order: s.plead.order, index: s.plead.index, speaker: s.plead.order[s.plead.index] } : null,
    choose: s.phase === 'choose' ? { stones: left } : null,
    opening: s.phase === 'opening' ? s.opening : null,
    open: isReading(s) ? openView(s) : null,
    fire: s.phase === 'fire' ? s.readings[s.readings.length - 1] : null,
    history: s.readings,
    ending: isEnd(s) ? endingView(s) : null,
    gallery: s.phase === 'gallery' || s.phase === 'awards' ? { page: s.phase === 'awards' ? s.chapter + 1 : s.page, ready: s.phase === 'gallery' ? s.ready : [], pages: galleryView(s) } : null,
    awards: s.phase === 'awards' ? s.awards : null,
  };
}

function phone(s, seat) {
  const c = ch(s), st = stones(s)[seat], word = c.secrets[seat], hidden = ['blank', 'covered'].includes(st.status), carving = s.phase === 'carve';
  const reading = isReading(s), mine = reading && s.open.seat === seat, o = s.open, now = st.original && current(st);
  const knowsNext = !['grid', 'strike'].includes(s.phase);
  return {
    phase: s.phase, yourMove: waiting(s).includes(seat), waiting: waiting(s), locked: locked(s), late: s.late,
    chapter: s.chapter, flames: s.flames, final: !!(o && o.final), keeper: s.keeper, stakes: stakesView(s),
    cloak: { state: s.cloaks[seat].state, on: s.cloaks[seat].on, returned: s.cloaks[seat].returned }, memory: s.memories[seat],
    secret: s.phase !== 'chapterOpen' && !isEnd(s) && (hidden || mine || st.status === 'lost') ? { word, lookalikes: FAMILIES.find((f) => f.includes(word)).filter((w) => w !== word) } : null,
    stone: { status: st.status, marks: st.marks.map(markView) },
    preview: st.status === 'covered' && !carving && !isEnd(s) ? { now, after: knowsNext ? look(st, st.marks.length, c.deck[s.strikes]) : null, next: knowsNext ? disaster(c.deck[s.strikes]) : null } : null,
    carve: carving ? { stage: s.carveStage, done: st.status !== 'blank', strokes: st.raw, revision: st.rev, copyKey: `${s.tag}-${s.chapter}-${seat}`, maxStrokes: C.MAX_STROKES, maxStrokeLength: C.MAX_STROKE_LENGTH, ...carveNote } : null,
    disasters: c.deck.slice(0, s.shown).map(disaster),
    plead: s.phase === 'plead' ? { speaker: s.plead.order[s.plead.index], order: s.plead.order, yours: s.plead.order[s.plead.index] === seat } : null,
    choose: s.phase === 'choose' ? { stones: covered(s), cloakStones: s.cloaks[seat].state === 'ready' ? covered(s).filter((i) => i !== seat) : [], mine: s.choices[seat] } : null,
    reading: reading ? {
      role: mine ? 'carver' : 'reader', carver: o.seat, words: c.words.map((w) => ({ word: w, crossed: crossed(s, w) && !(s.phase === 'fire' && w === c.secrets[o.seat]), own: !mine && st.status !== 'read' && w === word })),
      firstGuess: o.first[seat], firstGuesses: s.phase === 'compare' ? guessList(o.seat, o.first) : null, vote: o.votes[seat],
      canVote: s.phase === 'compare' && !mine && o.memory !== 'thinking', carverThinking: s.phase === 'compare' && o.memory === 'thinking',
      picture: mine || s.phase === 'reveal' || s.phase === 'fire' ? null : remains(shownDrawing(s)), marks: stones(s)[o.seat].marks.map((m) => ({ id: m.id, blocked: m.blocked })),
    } : null,
    carver: mine && s.phase !== 'fire' ? {
      original: st.original, ruin: shownDrawing(s), memory: s.phase === 'compare' || s.phase === 'reveal' ? o.memory : null,
      options: s.phase === 'compare' && o.memory === 'thinking' ? now.map((k, i) => ({ stroke: i, missing: missingPct(k), gold: missingPct(k) ? goldOf(k) : null })).filter((_, i) => now[i].kind === 'carved') : null,
    } : null,
    gallery: s.phase === 'gallery' ? { page: s.page, ready: s.ready.includes(seat), readyCount: s.ready.length } : null,
    end: isEnd(s) ? {
      win: s.win, rank: rank(s), flames: s.flames, awards: s.phase === 'awards' ? s.awards.filter((a) => a.seats.includes(seat)) : null,
      stones: s.phase === 'awards' ? galleryView(s).map((g) => { const t = g.stones.find((x) => x.seat === seat); return { chapter: g.chapter, word: t.word, label: t.label, original: t.original }; }) : null,
    } : null,
  };
}

// ---------------------------------------------------------------- robots
// Rough pictures on a 100 by 100 grid. l line, s smooth curve, o circle, e ellipse, a arc (degrees), p petals, d dot.
const DOODLES = {
  Horse: 's 20 45 45 41 68 42 80 18 97 27 86 33|l 24 47 20 95|l 38 45 40 95|l 58 45 58 95|l 68 44 74 95|s 20 45 8 55 8 76|s 65 38 70 22 80 14',
  Dog: 'l 20 52 70 52|l 22 52 20 90|l 66 52 68 90|o 82 38 14|s 74 28 66 38 70 50|s 20 52 8 40 10 22|d 90 34', Table: 'l 5 30 95 30|l 5 38 95 38|l 14 38 14 90|l 86 38 86 90',
  Bridge: 'l 0 58 100 58|a 50 92 34 28 180 360|l 14 58 14 94|l 86 58 86 94|s 0 58 25 22 50 46 75 22 100 58', Sun: 'o 50 50 22|l 50 20 50 2|l 50 80 50 98|l 20 50 2 50|l 80 50 98 50|l 29 29 16 16|l 71 71 84 84',
  Daisy: 'o 50 26 7|p 50 26 11 25 7|s 50 51 48 75 50 98|s 50 82 62 68 72 70 50 84', Spider: 'o 50 50 15|s 5 18 25 30 50 50 75 30 95 18|s 0 46 25 40 50 50 75 40 100 46|s 2 76 22 56 50 50 78 56 98 76|s 16 96 28 68 50 52 72 68 84 96',
  Hedgehog: 's 10 75 15 46 40 28 70 38 85 60 100 72 80 78 10 75|l 11 60 4 45 20 44 19 25 36 31 42 12 53 28 67 16 70 36|d 86 66|l 30 76 30 86|l 65 78 65 88', Teapot: 'e 48 58 26 24|s 72 64 84 50 95 38|a 22 56 16 14 90 270|l 34 35 62 35|o 48 28 5',
  Elephant: 'e 42 45 30 22|o 78 38 14|s 90 42 97 60 92 84|l 22 60 22 92|l 38 67 38 92|l 58 64 58 92|s 72 28 62 38 72 50', 'Watering can': 'l 25 45 25 90 65 90 65 45 25 45|l 65 75 90 35|l 84 30 97 41|a 45 45 20 25 180 360|d 97 54|d 90 58',
  Swan: 's 10 62 25 84 62 86 80 64 48 62 10 62|s 76 66 60 46 78 28 72 10 60 12|l 60 12 48 18 60 20', Snake: 's 5 62 20 40 35 60 50 76 65 55 80 35 92 45|l 92 45 100 38|d 88 40', River: 's 20 0 35 25 20 50 40 75 25 100|s 50 0 65 25 50 50 72 75 60 100|s 34 30 41 36 48 30|s 36 66 44 72 52 66',
  Scarf: 's 10 20 35 30 60 20 85 30|s 10 40 35 50 60 40 85 50|l 85 30 85 50|l 10 20 10 40|l 86 34 98 36|l 86 42 98 44|l 86 49 98 52', Smoke: 's 50 98 40 80 58 62 42 42 62 22 50 4|s 66 90 58 75 74 58 60 40 78 24|s 34 88 26 70 40 55 26 38',
  Mountain: 'l 0 90 35 20 55 58 70 35 100 90|l 24 42 31 48 38 40 45 44', Tent: 'l 5 90 50 15 95 90 5 90|l 50 15 40 90|l 50 15 62 90', 'Pizza slice': 'l 10 18 50 95 90 18|s 10 18 50 6 90 18|o 40 35 6|o 62 38 6|o 50 60 6', "Witch's hat": 'e 50 85 48 8|l 25 79 48 10 62 20|l 48 10 75 79|l 28 70 72 70',
  Apple: 's 50 30 30 22 12 45 25 80 50 88 75 80 88 45 70 22 50 30|l 50 30 54 10|s 54 16 68 6 76 12 58 19', Balloon: 'e 50 35 27 33|l 50 69 45 75 55 75 50 69|s 50 75 44 85 55 92 48 100', Bomb: 'o 45 62 32|l 62 34 70 20|s 70 20 78 10 86 16|l 90 10 98 4|l 90 20 99 24', Onion: 's 50 10 45 30 18 50 25 80 50 88 75 80 82 50 55 30 50 10|s 50 30 38 55 48 86|s 50 30 62 55 52 86|l 45 88 42 97|l 54 88 58 97',
  Doughnut: 'o 50 50 42|o 50 50 15|d 28 40|d 70 30|d 66 74', Wheel: 'o 50 50 42|o 50 50 7|l 50 8 50 92|l 8 50 92 50|l 20 20 80 80|l 80 20 20 80', 'Fried egg': 's 50 8 80 15 92 45 78 70 85 90 50 88 20 92 10 60 18 30 50 8|o 50 48 15', Eye: 's 2 50 25 28 50 20 75 28 98 50 75 72 50 80 25 72 2 50|o 50 50 16|o 50 50 6',
  Lighthouse: 'l 35 95 42 35 58 35 65 95 35 95|l 42 35 42 20 58 20 58 35|l 40 20 50 8 60 20|l 64 26 95 15|l 64 32 95 40|l 39 65 61 65', Candle: 'l 38 95 38 40 62 40 62 95 38 95|l 50 40 50 32|s 50 32 40 22 50 4 60 22 50 32', Rocket: 's 35 75 35 40 50 5 65 40 65 75|l 35 75 65 75|l 35 55 18 82 35 75|l 65 55 82 82 65 75|o 50 40 7|l 42 80 50 98 58 80', Bottle: 'l 30 95 30 45 42 32 42 8 58 8 58 32 70 45 70 95 30 95|l 30 60 70 60|l 30 80 70 80',
  Mushroom: 'a 50 45 42 35 180 360|l 8 45 92 45|l 40 45 38 90 62 90 60 45|d 35 28|d 62 25', Umbrella: 'a 50 50 45 40 180 360|s 5 50 20 42 35 50 50 42 65 50 80 42 95 50|l 50 10 50 82|a 42 82 8 8 0 180', Tree: 's 40 60 15 55 12 30 35 10 65 10 88 30 85 55 60 60 40 60|l 43 60 42 95|l 57 60 58 95', Lamp: 'l 30 45 40 10 60 10 70 45 30 45|l 50 45 50 88|l 30 90 70 90',
  Lollipop: 'o 50 28 25|l 50 53 50 100|s 50 28 56 22 44 16 38 32 54 42', 'Magnifying glass': 'o 38 38 30|l 60 60 95 95|s 24 34 28 24 38 20', 'Tennis racket': 'e 50 32 24 30|l 50 62 50 98|l 40 6 40 58|l 60 6 60 58|l 28 24 72 24|l 28 42 72 42', 'Frying pan': 'o 32 50 30|l 62 47 100 43|l 62 54 100 50|o 32 50 22',
  Bird: 's 10 55 35 75 70 65 85 40|o 82 32 10|l 92 30 100 34 91 37|s 35 58 50 20 62 58|l 45 74 43 92|l 56 72 56 90', Aeroplane: 'e 50 50 45 8|l 55 45 40 8 30 8 40 45|l 55 56 40 95 30 95 40 56|l 10 46 2 28 14 28 20 45', Butterfly: 's 50 45 25 10 8 25 20 48 50 50|s 50 45 75 10 92 25 80 48 50 50|s 50 50 22 60 25 88 50 62|s 50 50 78 60 75 88 50 62|l 50 35 50 75|s 50 35 45 22 38 18|s 50 35 55 22 62 18', Bat: 's 45 40 25 25 0 40|s 0 40 15 48 22 62 35 52 50 66 65 52 78 62 85 48 100 40|s 100 40 75 25 55 40|l 45 40 43 28 50 36 57 28 55 40|d 46 47|d 54 47',
  Fish: 'e 42 50 35 20|l 76 50 96 32 96 68 76 50|d 22 45|s 40 38 48 50 40 62', Whale: 's 5 55 15 30 45 25 70 45 88 45|s 5 55 20 78 60 75 88 45|l 88 45 82 28 98 32 88 45|d 20 50|s 35 24 28 8 20 12|s 35 24 42 8 50 12', Submarine: 'e 50 60 45 18|l 42 43 42 30 60 30 60 43|l 52 30 52 14 62 14|o 30 60 6|o 50 60 6|o 70 60 6', Leaf: 's 10 90 15 45 50 15 90 8 85 45 55 82 10 90|l 2 98 80 18|l 35 65 30 42|l 35 65 60 68|l 55 45 52 26|l 55 45 76 46',
  Car: 'l 5 70 5 50 25 48 38 28 68 28 80 48 96 52 96 70 5 70|o 25 72 10|o 76 72 10|l 52 28 52 48|l 28 48 80 48', Tractor: 'o 28 65 26|o 80 78 12|l 48 62 90 62 90 42 52 42|l 52 42 52 12 22 12 22 40|l 78 42 78 22', Skateboard: 's 2 35 12 48 50 50 88 48 98 35|o 25 62 9|o 75 62 9', Pram: 'a 50 42 38 34 0 180|a 50 42 38 36 180 270|l 50 6 50 42|l 12 42 88 42 99 22|o 32 86 10|o 68 86 10',
  'Sailing boat': 'l 10 70 25 90 75 90 90 70 10 70|l 48 70 48 8|l 48 8 85 62 48 62|l 44 18 18 62 44 62', Shark: 's 2 55 30 38 65 42 90 52|s 2 55 30 72 65 66 90 52|l 35 38 48 12 56 40|l 90 52 99 30 96 74 90 52|d 14 52|l 28 48 28 62|l 33 48 33 62', Iron: 'l 5 85 95 85|s 5 85 15 50 45 42 90 42|l 90 42 95 85|s 40 42 45 22 75 20 85 42', Shoe: 's 8 30 10 82 50 82 95 82 92 62 60 55 42 30|l 8 30 42 30|l 8 90 95 90|l 50 42 40 50|l 58 52 48 60',
  House: 'l 15 45 15 95 85 95 85 45|l 5 48 50 8 95 48|l 42 95 42 68 58 68 58 95|l 25 55 38 55 38 66 25 66 25 55|l 72 28 72 10 80 10 80 34', Envelope: 'l 5 25 95 25 95 80 5 80 5 25|l 5 25 50 58 95 25', Present: 'l 14 38 86 38 86 92 14 92 14 38|l 50 38 50 92|l 14 62 86 62|s 50 38 25 8 20 30 50 38|s 50 38 75 8 80 30 50 38', Birdcage: 'a 50 45 35 38 180 360|l 15 45 15 92 85 92 85 45|l 35 12 35 92|l 50 7 50 92|l 65 12 65 92|o 50 4 4|s 40 60 50 70 60 58',
  Television: 'l 5 28 95 28 95 85 5 85 5 28|l 50 28 30 5|l 50 28 70 5|l 14 36 72 36 72 77 14 77 14 36|d 84 42|d 84 56', Window: 'l 18 8 82 8 82 92 18 92 18 8|l 50 8 50 92|l 18 50 82 50', Chessboard: 'l 12 12 86 12 86 86 12 86 12 12|l 30 12 30 86|l 49 12 49 86|l 68 12 68 86|l 12 30 86 30|l 12 49 86 49|l 12 68 86 68', Calendar: 'l 15 18 85 18 85 90 15 90 15 18|l 15 35 85 35|l 32 10 32 25|l 68 10 68 25|l 25 50 75 50|l 25 64 75 64|l 25 78 55 78',
  Ladder: 'l 32 2 28 98|l 68 2 72 98|l 32 18 68 18|l 31 36 69 36|l 30 54 70 54|l 30 72 71 72|l 29 88 71 88', Railway: 'l 42 5 12 95|l 58 5 88 95|l 38 20 62 20|l 32 38 68 38|l 25 56 75 56|l 18 75 82 75', Fence: 'l 0 40 100 40|l 0 70 100 70|l 12 92 12 25 18 15 24 25 24 92|l 43 92 43 25 49 15 55 25 55 92|l 74 92 74 25 80 15 86 25 86 92', Comb: 'l 5 30 95 30 95 42 5 42 5 30|l 12 42 12 78|l 27 42 27 78|l 42 42 42 78|l 57 42 57 78|l 72 42 72 78|l 87 42 87 78',
  Mug: 'l 18 20 20 88 65 88 67 20 18 20|a 67 50 20 18 270 450|s 32 14 28 8 34 2|s 48 14 44 8 50 2', Bucket: 'l 18 35 28 92 72 92 82 35|e 50 35 32 8|a 50 33 34 28 180 360', Flowerpot: 'l 22 55 30 95 70 95 78 55|l 16 42 84 42 84 55 16 55 16 42|l 50 42 50 24|p 50 14 5 12 5', Basket: 'l 12 45 22 90 78 90 88 45 12 45|a 50 45 36 38 180 360|l 15 60 85 60|l 19 75 81 75|l 38 45 40 90|l 62 45 60 90',
  Crown: 'l 90 85 10 85 5 25 28 55 50 12 72 55|l 72 55 95 25 90 85|l 11 72 89 72|d 5 18|d 50 6|d 95 18', Castle: 'l 5 95 5 25 15 25 15 35 25 35 25 25 35 25 35 50|l 35 50 65 50|l 65 50 65 25 75 25 75 35 85 35 85 25 95 25 95 95|l 5 95 95 95|a 50 95 10 22 180 360', Crocodile: 's 2 58 25 48 60 48 98 72|l 2 58 40 60|l 2 72 98 72|l 4 72 9 62 14 72 20 62 26 72 32 62 38 72|l 48 72 46 86|l 70 72 72 86|a 32 47 5 7 180 360', 'Birthday cake': 'l 15 50 85 50 85 90 15 90 15 50|s 15 62 26 70 38 62 50 70 62 62 74 70 85 62|l 32 50 32 28|l 50 50 50 28|l 68 50 68 28|d 50 19|d 32 19',
  Banana: 's 10 25 22 65 55 82 92 72|s 10 25 35 50 65 58 92 72|l 10 25 7 13', Moon: 's 62 5 25 15 12 50 25 85 62 95|s 62 5 42 28 40 50 42 72 62 95', Boomerang: 'l 8 88 15 95 52 42 92 22 88 10 40 28 8 88', Hammock: 'l 5 95 5 10|l 95 95 95 10|s 5 25 30 62 70 62 95 25|s 5 25 30 48 70 48 95 25|l 30 48 30 62|l 50 50 50 65|l 70 48 70 62',
  Glasses: 'o 25 50 18|o 75 50 18|a 50 48 8 6 180 360|l 7 46 0 30|l 93 46 100 30', Bicycle: 'o 22 68 20|o 78 68 20|l 22 68 40 38 70 38 50 68 22 68|l 50 68 36 28|l 78 68 68 25 80 22|l 28 27 44 27', Binoculars: 'o 25 75 18|o 75 75 18|l 12 62 22 15 38 15 42 68|l 88 62 78 15 62 15 58 68|l 40 40 60 40|l 43 72 57 72', Scissors: 'o 25 82 13|o 70 82 13|l 32 70 70 5|l 62 70 28 5|d 47 44',
  Snowman: 'o 50 72 25|o 50 30 17|l 33 14 67 14|l 40 14 40 0 60 0 60 14|l 25 62 5 48|l 75 62 95 48|d 50 32', Pear: 's 50 14 38 24 36 42 20 65 32 90 50 94 68 90 80 65 64 42 62 24 50 14|s 50 14 52 6 58 0', Guitar: 's 45 50 30 55 35 68 22 80 35 98 60 98 72 80 60 68 65 55 50 50 45 50|l 45 50 45 10|l 52 50 52 10|l 42 10 40 0 57 0 55 10|o 48 74 7', Vase: 's 35 10 42 28 22 55 38 95|s 65 10 58 28 78 55 62 95|l 35 10 65 10|l 38 95 62 95|s 26 48 50 54 74 48',
  Hammer: 'l 46 35 46 98 56 98 56 35|l 20 12 78 12 78 35 20 35 20 12', Axe: 'l 50 5 50 98|s 50 12 72 5 90 8|s 90 8 96 28 88 48|s 88 48 72 40 50 38', Anchor: 'o 50 12 8|l 50 20 50 92|l 28 34 72 34|s 8 60 20 88 50 94 80 88 92 60|l 2 70 8 60 18 68|l 82 68 92 60 98 70', Sword: 'l 45 68 45 15 50 2 55 15 55 68|l 28 68 72 68|l 50 68 50 90|o 50 95 4',
  Lightning: 'l 60 0 25 52 48 52 32 100 78 40 54 40 72 0 60 0', Staircase: 'l 5 95 5 75 28 75 28 55 50 55 50 35 72 35 72 15 95 15|l 95 15 95 95 5 95', Star: 'l 50 5 78 92 5 38|l 5 38 95 38 22 92 50 5', Accordion: 'l 5 20 22 20 22 85 5 85 5 20|l 78 20 95 20 95 85 78 85 78 20|l 22 20 31 28 40 20 50 28 60 20 69 28 78 20|l 22 85 31 77 40 85 50 77 60 85 69 77 78 85|l 31 28 31 77|l 50 28 50 77|l 69 28 69 77',
  Cat: 'o 50 55 32|l 24 36 22 8 42 24|l 58 24 78 8 76 36|d 38 50|d 62 50|l 30 62 2 58|l 70 62 98 58', Rabbit: 'o 50 68 26|s 40 44 28 10 38 2 48 42|s 52 42 62 2 72 10 60 44|d 42 64|d 58 64|l 46 76 46 84 54 84 54 76', Owl: 'e 50 55 32 40|o 38 40 10|o 62 40 10|l 46 50 50 58 54 50|l 22 30 20 10 36 19|l 78 30 80 10 64 19|s 34 70 50 78 66 70', Fox: 'l 50 95 12 50 5 10 25 32 75 32|l 75 32 95 10 88 50 50 95|d 35 52|d 65 52|l 44 84 56 84',
  Octopus: 'a 50 35 28 32 150 390|s 26 50 8 62 14 85|s 36 55 26 75 34 95|s 50 56 46 78 54 98|s 64 55 74 75 66 95|s 74 50 92 62 86 85|d 42 35', Jellyfish: 'a 50 42 38 36 180 360|s 12 42 25 48 38 42 50 48 62 42 75 48 88 42|s 25 48 18 65 30 80 22 98|s 42 48 36 65 47 80 40 98|s 58 48 52 65 64 80 57 98|s 75 48 68 65 80 80 74 98', Hand: 's 30 95 28 60 8 42 14 34 32 46|l 32 46 30 12 40 12 43 42|l 43 42 45 4 55 4 55 42|l 55 42 60 10 69 12 66 46|s 66 46 78 22 86 28 74 62 66 95', Chandelier: 'l 50 0 50 60|s 10 45 20 70 50 72 80 70 90 45|s 30 45 35 60 50 60 65 60 70 45|d 10 36|d 30 36|d 70 36|d 90 36',
  Snail: 's 17 55 25 25 55 20 72 45 60 70 38 68 32 48 48 40 56 52|s 5 82 50 82 80 78 90 48|l 5 82 30 74|l 90 48 84 32|l 90 48 98 32', Tortoise: 'a 48 62 36 36 180 360|l 10 62 86 62|s 84 58 98 42 100 58 86 64|l 24 62 22 80|l 70 62 72 80|l 48 26 36 62|l 48 26 62 62', Igloo: 'a 50 85 45 65 180 360|l 5 85 95 85|a 50 85 14 26 180 360|l 13 60 87 60|l 25 40 75 40|l 35 40 35 60|l 65 40 65 60', Helmet: 'a 48 55 40 42 180 360|l 8 55 8 80 30 80|l 88 55 40 55 30 80|l 48 13 48 40',
  Kite: 'l 55 2 85 30 50 68 28 28 55 2|l 55 2 50 68|l 28 28 85 30|s 50 68 35 78 45 88 28 100', Mouse: 's 12 68 35 42 70 42 82 72 12 72 12 68|o 38 34 11|s 82 70 96 62 92 40 100 30|d 26 60|l 12 68 0 62|l 12 70 0 76', Tadpole: 'e 26 45 22 18|s 47 48 62 60 78 42 98 55|d 16 42', Comet: 'o 22 75 17|l 24 56 80 4|l 34 60 92 24|l 40 72 97 46',
  Chair: 'l 28 5 28 95|l 28 50 72 50 72 95|l 28 5 36 5 36 50|l 28 28 36 28', Bed: 'l 5 30 5 90|l 95 50 95 90|l 5 72 95 72|s 5 58 40 54 95 58|e 20 50 12 6', Sofa: 'l 20 50 20 22 80 22 80 50|s 20 50 4 42 5 82 20 82|s 80 50 96 42 95 82 80 82|l 20 60 80 60|l 20 82 80 82|l 50 22 50 60', Bath: 's 5 45 12 82 50 84 88 82 95 45|l 0 45 100 45|l 22 82 18 94|l 78 82 82 94|l 88 45 88 25 78 25 78 30',
  Pencil: 'l 10 78 70 18 82 30 22 90|l 10 78 5 95 22 90 10 78|l 62 26 74 38', Carrot: 's 35 30 50 98 65 30|s 35 30 50 22 65 30|s 50 25 40 10 34 4|l 50 25 50 0|s 50 25 60 10 68 4|l 41 45 52 45|l 48 62 57 62', 'Ice cream': 'l 28 45 50 98 72 45|a 50 45 26 36 180 360|l 24 45 76 45|l 36 48 56 82|l 64 48 44 82', Feather: 's 15 98 45 55 85 5|s 28 78 22 40 50 15 85 5|s 28 78 62 70 82 40 85 5|l 42 58 34 42|l 55 44 72 46',
};
function doodleStroke(text) {
  const [kind, ...rest] = text.split(' '), v = rest.map(Number), out = [];
  const arc = (cx, cy, rx, ry, a0, a1) => { const n = Math.max(6, Math.round(Math.abs(a1 - a0) / 12)); for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; out.push(cx + rx * Math.cos(a), cy + ry * Math.sin(a)); } };
  if (kind === 'o') arc(v[0], v[1], v[2], v[2], 270, 630);
  else if (kind === 'e') arc(v[0], v[1], v[2], v[3], 270, 630);
  else if (kind === 'a') arc(...v);
  else if (kind === 'd') out.push(v[0] - 1, v[1], v[0] + 1, v[1]);
  else if (kind === 'p') for (let i = 0; i <= v[4] * 6; i++) { const a = (i / (v[4] * 6)) * Math.PI * 2, r = v[2] + (v[3] - v[2]) * Math.abs(Math.sin((a * v[4]) / 2)); out.push(v[0] + r * Math.cos(a), v[1] + r * Math.sin(a)); }
  else if (kind === 's') {
    const P = (i) => { const k = Math.max(0, Math.min(v.length / 2 - 1, i)); return [v[2 * k], v[2 * k + 1]]; };
    for (let i = 0; i < v.length / 2 - 1; i++) for (let k = 0; k < 6; k++) {
      const t = k / 6, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
      for (const j of [0, 1]) out.push(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t));
    }
    out.push(...P(v.length / 2 - 1));
  } else out.push(...v);
  return out;
}
const doodle = (word) => DOODLES[word].split('|').map((t) => doodleStroke(t).map((n) => Math.max(0, Math.min(1000, r1(n * 7.6 + 120)))));
function handDrawn(word, rng) { // the same picture by an unsteady hand
  const u = () => rng.int(2001) / 1000 - 1, tilt = u() * 0.09, wide = 1 + u() * 0.14, tall = 1 + u() * 0.14;
  let strokes = doodle(word);
  if (strokes.length > 4 && rng.chance(0.35)) strokes.splice(strokes.length - 1, 1);
  return strokes.map((s) => {
    const dx = u() * 16, dy = u() * 16, out = [];
    for (let i = 0; i < s.length; i += 2) {
      const x = (s[i] - 500) * wide + dx + u() * 5, y = (s[i + 1] - 500) * tall + dy + u() * 5;
      out.push(r1(Math.max(0, Math.min(1000, 500 + x - y * tilt))), r1(Math.max(0, Math.min(1000, 500 + y + x * tilt))));
    }
    return out;
  });
}
const mindsEye = {}; // a robot's idea of each word, coarse for speed
function alivePoints(d, most) {
  const out = []; for (const s of d) for (let i = 0; i < s.f.length; i++) if (s.f[i] & 1) out.push([s.xy[2 * i], s.xy[2 * i + 1]]);
  const step = Math.max(1, out.length / most), r = []; for (let i = 0; i < out.length; i += step) r.push(out[Math.floor(i)]); return r;
}
function unlike(a, b) {
  const one = (p, q) => { let sum = 0; for (const [x, y] of p) { let m = Infinity; for (const [u, v] of q) { const k = (x - u) ** 2 + (y - v) ** 2; if (k < m) m = k; } sum += Math.sqrt(m); } return sum / p.length; };
  return one(a, b) + one(b, a);
}
function guessWord(r, words, rng, blur) {
  const seen = alivePoints(r.picture, 70); let best = words[0], low = Infinity;
  for (const w of words) {
    let d = mindsEye[w] || (mindsEye[w] = normalise(doodle(w), 24));
    for (const m of r.marks) if (!m.blocked) d = applyDisaster(d, m.id);
    const noise = (rng.int(1001) + rng.int(1001) + rng.int(1001)) / 1500 - 1, k = unlike(seen, alivePoints(d, 70)) * (1 + noise * blur) + noise * blur * 90;
    if (k < low) { low = k; best = w; }
  }
  return best;
}
function bot(v, seat, rng) {
  if (!v.yourMove) return v.gallery && !v.gallery.ready ? { type: 'ready' } : null;
  if (v.phase === 'carve') {
    const strokes = handDrawn(v.secret.word, rng), base = { chapter: v.chapter, revision: v.carve.revision + 1 };
    if (!v.carve.strokes.length && rng.chance(0.3)) return { type: 'saveStrokes', ...base, strokes: strokes.slice(0, 2) };
    return { type: 'finishCarving', ...base, strokes };
  }
  if (v.phase === 'plead') return { type: 'begged' };
  if (v.phase === 'choose') {
    const { stones: list, cloakStones } = v.choose, others = list.filter((i) => i !== seat);
    let stone = rng.pick(list);
    if (v.preview) {
      const pain = 1 - countAlive(v.preview.after) / Math.max(1, countAlive(v.preview.now));
      stone = rng.chance(0.25 + 1.6 * pain) || !others.length ? seat : rng.pick(others);
    }
    const shelter = cloakStones.filter((i) => i !== stone);
    return { type: 'choose', stone, cloak: shelter.length && rng.chance(v.chapter === 1 ? 0.18 : 0.4) ? rng.pick(shelter) : null };
  }
  const r = v.reading, free = r.words.filter((w) => !w.crossed && !w.own).map((w) => w.word);
  if (v.phase === 'firstGuess') return { type: 'firstGuess', word: guessWord(r, free, rng, 0.6 + 0.06 * r.marks.length) };
  if (r.role === 'carver') {
    const best = v.carver.options.slice().sort((a, b) => b.missing - a.missing)[0];
    return { type: 'memory', stroke: best.missing >= 40 && rng.chance(v.chapter === 1 ? 0.35 : 0.75) ? best.stroke : null };
  }
  // Compare: weigh the three first guesses, look again, and now and then hold out on purpose as insurance.
  const said = r.firstGuesses.map((g) => g.word).filter((w) => free.includes(w));
  if (r.firstGuess && rng.chance(0.25)) return { type: 'finalVote', word: r.firstGuess };
  const twice = said.find((w, i) => said.indexOf(w) !== i);
  if (twice && rng.chance(0.75)) return { type: 'finalVote', word: twice };
  return { type: 'finalVote', word: guessWord(r, said.length ? [...new Set(said)] : free, rng, 0.45) };
}

// ---------------------------------------------------------------- the module
module.exports = {
  init(ctx) {
    const s = {
      phase: 'chapterOpen', late: false, chapter: 1, flames: C.START_FLAMES, keeper: ctx.rng.int(4), chapters: deal(ctx.rng),
      stones: [SEATS.map(newStone), SEATS.map(newStone)], unfinished: null, cloaks: SEATS.map(() => ({ state: 'ready', on: null, returned: false })), memories: [true, true, true, true],
      strikes: 0, shown: 2, carveStage: null, strike: null, plead: null, choices: null, opening: null, open: null, readings: [], win: null, awards: null, page: 0, ready: [], away: [],
    };
    s.tag = ctx.rng.int(1000); // tells this game's carvings from those a phone still remembers from the last one; small, so that it gives no clue to the other random numbers
    openChapter(s, ctx, 1);
    return s;
  },
  action(s, seat, a, ctx) {
    if (seat === -1) {
      if (a.type !== 'next') return 'Please use your phone for that.';
      if (s.phase === 'ending') return gallery(s, ctx, 1);
      if (s.phase === 'gallery') return gallery(s, ctx, s.page + 1);
      return 'The stones will not be hurried.';
    }
    if (!SEATS.includes(seat) || !Object.hasOwn(MOVES, a.type)) return 'You cannot do that.';
    const no = MOVES[a.type](s, seat, a, ctx);
    if (typeof no !== 'string') s.away = s.away.filter((i) => i !== seat);
    return no;
  },
  timeout(s, name, ctx) {
    switch (s.phase) {
      case 'chapterOpen': return startCarving(s, ctx);
      case 'carve': {
        if (s.carveStage === 'clock') { s.carveStage = 'grace'; s.late = true; ctx.emit('lastTouches'); return ctx.timer(T.grace, 'carve'); }
        const slow = waiting(s);
        for (const i of slow) if (!carvingProblem(stones(s)[i].raw)) handIn(s, i, ctx);
        if (s.carveStage === 'grace' && waiting(s).length) { s.carveStage = 'waiting'; return ctx.timer(T.carveLate, 'carve'); }
        loseUnfinished(s, ctx);
        return carvingDone(s, ctx);
      }
      case 'grid': return strike(s, ctx);
      case 'strike': return s.strike.again ? strike(s, ctx) : s.strike.lastStone ? uncover(s, ctx, covered(s)[0]) : warn(s, ctx);
      case 'warn': return speak(s, ctx, 0);
      case 'plead': return speak(s, ctx, s.plead.index + 1);
      case 'opening': return uncover(s, ctx, s.opening.stone);
      case 'uncover': return firstGuesses(s, ctx);
      case 'reveal': return revealStep(s, ctx, s.open.step + 1);
      case 'fire': return afterFire(s, ctx);
      case 'ending': return gallery(s, ctx, 1);
      case 'gallery': return gallery(s, ctx, s.page + 1);
    }
    // Somebody who let a whole long wait go by gets only the guide clock from then on, until that phone moves again.
    const slow = waiting(s), others = s.phase === 'choose' ? 4 : 3, thinking = s.phase === 'compare' && s.open.memory === 'thinking';
    const given = !thinking && slow.length < others && slow.every((i) => s.away.includes(i));
    if (!s.late && !given) { // the guide clock ran out: name who is missing and wait a good while longer
      s.late = true;
      if (s.phase === 'compare' && s.open.memory === 'thinking') answerMemory(s, ctx, null);
      ctx.emit('late', { waiting: waiting(s) });
      return ctx.timer(T[LATE[s.phase]], s.phase);
    }
    s.away = SEATS.filter((i) => s.away.includes(i) || slow.includes(i));
    if (s.phase === 'choose') return closeChoosing(s, ctx);
    if (s.phase === 'firstGuess') return compare(s, ctx);
    if (s.phase === 'compare') { for (const i of waiting(s)) s.open.votes[i] = s.open.first[i]; return revealStep(s, ctx, 0); }
  },
  table, phone, bot,
  over(s) {
    if (s.phase !== 'awards') return null;
    const n = s.readings.length, stonesText = `${n} stone${n === 1 ? '' : 's'} read`;
    return s.win ? { headline: rank(s), detail: `Ten thousand winters, and still warm. ${stonesText}, ${s.flames} flame${s.flames === 1 ? '' : 's'} left.`, winners: [0, 1, 2, 3] }
      : { headline: 'Cold Ash', detail: `The fire is out. ${stonesText}.`, winners: [] };
  },
  _test: { C, T, FAMILIES, DISASTERS, DOODLES, normalise, applyDisaster, restore, goldOf, look, countAlive, countAll, carvingProblem, cleanStrokes, flameMath, sumLine, deal, doodle, handDrawn, pickStone, awards, unpack, forget: () => { recentGames = []; } },
};
