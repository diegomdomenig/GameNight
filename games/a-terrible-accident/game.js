'use strict';
// A Terrible Accident: all rules. See VIEWS.md for what the screens receive.
// Everything the table may show tonight lives in s.tonight, which only ever receives facts once they are public.

const K = {
  nights: 5, size: 6, burstAt: 4, guardCap: 3,
  // Tuned by simulation (see VIEWS.md, Decisions). The SPEC began with kegMix 5, 9, 12, 10, minGoodMatches 8 and boatKegs 3, and nearly the whole harbour burnt.
  kegMix: [12, 7, 5, 12], maxCluster: 3, maxStartChain: 6, minGoodMatches: 11, goodChain: 3, maxShuffles: 5000,
  startCoins: 10, startMatches: 3, stashValue: 10, stashMaxKegs: 2,
  policyValues: [4, 5, 7, 8], newValues: [4, 5, 6, 7, 8], insuredPer: 2, fair: [7, 15],
  holdCost: 2, minClaim: 1, votesNeeded: 2,
  fine: 2, // the SPEC said 3: then never striking and always accusing was the best plan (VIEWS.md, Decisions 13)
  giftMax: 5, // for one giver in one night, all gifts together
  firstGuardNight: 2, firstGiftNight: 2, boatKegs: 1, boatMaxKegs: 2,
  minSlips: 4, maxExtensions: 4,
  getAway: 5, // paid after the Confession for every match whose owner was not convicted that night. Without it, never striking was the best strategy (audit/balance.md)
};
const MS = {
  intro: 180000, lantern: 45000, dusk: 195000, deliveries: 3200, noDeliveries: 2200, hush: 1600, origins: 2400, wave: 1700, lateWave: 1100, report: 6500,
  quiet: 7000, wake: 8000, slowClaims: 12000, claims: 180000, envelope: 2400, perClaim: 900, hearing: 60000, more: 30000, verdict: 180000,
  ballot: 1900, dock: 2800, truth: 6000, noTrial: 4000, payout: 4000, dawn: 5000, dawnNew: 7000,
  drawer: 2600, held: 3400, empty: 3000, confDusk: 1800, confOrders: 5000, confWave: 800, stamp: 2600, chest: 2000, open: 2600, getAway: 2000,
};
const N = K.size * K.size, SEATS = [0, 1, 2, 3], ACTS = ['deliver', 'strike', 'guard'];
const TRADES = [{ trade: 'Tea', emblem: 'teapot' }, { trade: 'Rope', emblem: 'knot' }, { trade: 'Candles', emblem: 'candle' }, { trade: 'Pickles', emblem: 'jar' }];
const RESERVE = [2, 3, 3, 1, 2, 2, 1, 2, 1, 2, 3, 2, 3, 0, 3, 0, 3, 1, 2, 1, 2, 3, 1, 2, 3, 2, 0, 2, 1, 3, 1, 0, 0, 3, 2, 1];
const TEXT = {
  cards: ['A match blows up any warehouse with a keg. Four kegs need no match. The neighbours get a keg each.', 'You are insured. Secretly. Fires pay.', `Claim fast and look guilty, or wait and lose ${K.holdCost} coins.`, `Vote for the culprit. Wrong accusers pay. A match you get away with earns ${K.getAway} coins at the end.`],
  quiet: ['NOTHING HAPPENS. Citizens deeply suspicious.', 'HARBOUR STILL THERE. Insurers weep with joy.', 'GUNPOWDER BEHAVES ITSELF. Experts baffled.', 'FOUR MERCHANTS SLEEP WELL. Or say they do.', 'CAT SEEN ON ROOF. Cat released without charge.', 'NIGHT WATCHMAN FINISHES HIS BOOK. The butler did it.', 'SHORTAGE OF EXPLOSIONS. Children disappointed.', 'PEACE AT LAST. Nobody expects it to last.'],
  fizzled: ['MATCH FOUND, FIRE NOT. Somebody is very annoyed.', 'GUARD TREADS ON SPARK. Demands new boot.', 'ARSON ATTEMPT GOES OUT. So does arsonist.', 'DAMP NIGHT FOR CRIME. Guard modest about it.'],
  accident: ['A GENUINE ACCIDENT. Inspector asks how to spell it.', 'TOO MANY KEGS. Mathematics blamed.', 'NOBODY GUILTY. City disappointed.', 'IT JUST WENT OFF, say several people at once.'],
  arson: ['BOOM. Merchants shocked, shocked.', 'HARBOUR SMALLER THAN YESTERDAY.', 'WAREHOUSE LOST. Paperwork already filled in.', 'INSPECTOR FINDS MATCH. Everyone was at home.', 'FOUR ALIBIS, ALL IDENTICAL.', 'WITNESSES HEAR BANG, THEN COUNTING.', 'INSURANCE FIRM ASKS TO LIE DOWN.', 'SMOKE SEEN. Eye contact not seen.'],
  guilty: ['The soot was a clue.', 'The matchbox had your name on it.', 'Caught, with eyebrows missing.', 'Even your own mother suspected.', 'The claims go in the bin.'],
  innocent: ['Innocent! And now rather better off.', 'Truly at home in bed. How dull.', 'The court apologises, in coins.', 'Wrong merchant. Pay up.', 'Not guilty. Just looks like that.'],
  noTrial: ['Case closed. Badly.', 'The jury could not agree on lunch either.', 'Nobody tried. Somebody relieved.', 'Justice has gone home.'],
  gift: ['How generous.', 'No reason given.', 'Purely out of friendship.', 'The inspector raises an eyebrow.'],
  blank: ['Blank form. Tap it. Look busy.', 'Form 12B: nothing to see here.', 'This slip is blank. Frown at it.', 'Complaint about the smell. Optional.', 'Reserved for future disasters.', 'Pretend this one is difficult.'],
};
const WHY = { full: 'Full enough already', matches: 'No matches left', empty: 'Nothing to burn', guards: 'Guards arrive on night 2', again: 'Guarded last night', rubble: 'Only rubble here' };

const label = (w) => 'ABCDEF'[w % K.size] + (Math.floor(w / K.size) + 1);
const spot = (w) => ({ w, label: label(w) });
const NEAR = [], AROUND = []; // 4 neighbours; and the square itself plus the 8 around it
for (let w = 0; w < N; w++) {
  const x = w % K.size, y = Math.floor(w / K.size), inside = (a, b) => a >= 0 && b >= 0 && a < K.size && b < K.size;
  NEAR.push([[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]].filter(([a, b]) => inside(a, b)).map(([a, b]) => b * K.size + a));
  const list = []; for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (inside(a, b)) list.push(b * K.size + a);
  AROUND.push(list);
}

// ---------------------------------------------------------------- the blast (pure). Rubble is -1 kegs.
function burnWaves(kegs, first, guarded) {
  const k = kegs.slice(), waves = [], savedAll = [];
  let now = first.slice().sort((a, b) => a - b);
  while (now.length) {
    for (const w of now) k[w] = -1;
    const saved = [], thrown = [];
    for (const w of now) for (const n of NEAR[w]) if (k[n] >= 0) {
      if (guarded && guarded.has(n) && k[n] >= K.guardCap) { if (!savedAll.includes(n)) { savedAll.push(n); saved.push(n); } } else k[n]++;
      thrown.push([w, n]);
    }
    waves.push({ burn: now, thrown, saved, kegs: k.slice() });
    now = []; for (let w = 0; w < N; w++) if (k[w] >= K.burstAt && !(guarded && guarded.has(w))) now.push(w);
  }
  return { waves, kegs: k };
}
// The same waves for a single match, without the details: phones ask for this for every square.
function chain(kegs, w) {
  const k = kegs.slice(), out = []; let now = [w];
  while (now.length) {
    for (const x of now) { k[x] = -1; out.push(x); }
    const later = [];
    for (const x of now) for (const n of NEAR[x]) if (k[n] >= 0 && ++k[n] === K.burstAt) later.push(n);
    now = later.sort((a, b) => a - b);
  }
  return out;
}
let lastKey = '', lastChains = []; // pure results, remembered only to spare the Mac
function chains(kegs) { const key = kegs.join(); if (key !== lastKey) { lastChains = kegs.map((k, w) => (k > 0 ? chain(kegs, w) : null)); lastKey = key; } return lastChains; }

// orders: [{act, w}] by seat. Returns every stage of the night.
function resolve(kegs, orders) {
  const raw = kegs.slice(), guarded = new Set(), struck = [], count = {};
  for (const o of orders) { if (!o) continue; if (o.act === 'deliver') { raw[o.w]++; count[o.w] = (count[o.w] || 0) + 1; } else if (o.act === 'guard') guarded.add(o.w); else if (o.act === 'strike') struck.push(o.w); }
  const calm = raw.slice(), saved = [];
  for (const w of guarded) if (calm[w] > K.guardCap) { calm[w] = K.guardCap; saved.push(w); }
  saved.sort((a, b) => a - b);
  const first = []; for (let w = 0; w < N; w++) if (!guarded.has(w) && calm[w] >= 0 && (struck.includes(w) || calm[w] >= K.burstAt)) first.push(w);
  const b = burnWaves(calm, first, guarded);
  return {
    deliveries: Object.keys(count).map(Number).sort((x, y) => x - y).map((w) => ({ w, n: count[w] })), raw, calm, saved,
    origins: first.map((w) => ({ w, kegs: calm[w] })), matches: struck.length, fizzled: struck.filter((w) => guarded.has(w)).length,
    waves: b.waves, end: b.kegs, burnt: [].concat(...b.waves.map((x) => x.burn)),
  };
}

// ---------------------------------------------------------------- setting up
function harbourFine(kegs) {
  const seen = new Set();
  for (let w = 0; w < N; w++) {
    if (kegs[w] !== 3 || seen.has(w)) continue;
    const todo = [w]; let size = 0; seen.add(w);
    while (todo.length) { const c = todo.pop(); size++; for (const n of NEAR[c]) if (kegs[n] === 3 && !seen.has(n)) { seen.add(n); todo.push(n); } }
    if (size > K.maxCluster) return false;
  }
  let good = 0;
  for (let w = 0; w < N; w++) if (kegs[w] > 0) { const n = chain(kegs, w).length; if (n > K.maxStartChain) return false; if (n >= K.goodChain) good++; }
  return good >= K.minGoodMatches;
}
function makeHarbour(rng) {
  const mix = [].concat(...K.kegMix.map((n, kegs) => Array(n).fill(kegs)));
  for (let i = 0; i < K.maxShuffles; i++) { const kegs = rng.shuffle(mix); if (harbourFine(kegs)) return kegs; }
  return RESERVE.slice();
}
function bestMatch(kegs, stash, policies) {
  let best = 0;
  for (let w = 0; w < N; w++) if (kegs[w] > 0) { const c = chain(kegs, w); if (!c.includes(stash)) best = Math.max(best, policies.reduce((t, p) => t + (c.includes(p.w) ? p.value : 0), 0)); }
  return best;
}
function dealPapers(kegs, rng) {
  const all = [...Array(N).keys()];
  for (let tries = 0; tries < 500; tries++) {
    const stashes = rng.shuffle(all.filter((w) => kegs[w] <= K.stashMaxKegs)).slice(0, 4), insured = Array(N).fill(0);
    const policies = SEATS.map((i) => rng.shuffle(all.filter((w) => w !== stashes[i] && insured[w] < K.insuredPer)).slice(0, K.policyValues.length)
      .map((w, j) => { insured[w]++; return { w, value: K.policyValues[j], isNew: false }; }));
    if (SEATS.every((i) => { const b = bestMatch(kegs, stashes[i], policies[i]); return b >= K.fair[0] && b <= K.fair[1]; })) return { stashes, policies };
  }
  return null;
}
function setUp(rng) { for (;;) { const kegs = makeHarbour(rng), p = dealPapers(kegs, rng); if (p) return { kegs, ...p }; } }

const freshNight = (night, boat) => ({ night, kind: null, boat, deliveries: null, saved: [], origins: null, burnt: [], report: null, headline: null, envelopes: null, gifts: [], ballots: null, trial: null, payments: null });

function init(ctx) {
  const d = setUp(ctx.rng), decks = {};
  for (const k of ['quiet', 'fizzled', 'accident', 'arson', 'guilty', 'innocent', 'noTrial', 'gift']) decks[k] = ctx.rng.shuffle(TEXT[k].map((_, i) => i));
  ctx.timer(MS.intro, 'intro');
  return {
    phase: 'intro', night: 1, names: ctx.players.map((p) => p.name), kegs: d.kegs, burntOn: Array(N).fill(null), decks,
    coins: SEATS.map(() => K.startCoins), matches: SEATS.map(() => K.startMatches), stashes: d.stashes, policies: d.policies, claims: [[], [], [], []], reports: [[], [], [], []],
    books: SEATS.map(() => ({ start: K.startCoins, claims: 0, gifts: 0, fines: 0, stash: 0, getAway: 0 })),
    ready: [false, false, false, false], orders: [null, null, null, null], filing: [null, null, null, null], votes: [null, null, null, null],
    slow: false, awake: false, extensions: 0, frames: [], f: -1, tonight: freshNight(1, []), history: [], log: [], replay: null, getAwayPaid: [], stashesShown: [], drawer: null, result: null,
  };
}

// ---------------------------------------------------------------- helpers
const draw = (s, k) => { const i = s.decks[k].shift(); s.decks[k].push(i); return TEXT[k][i]; };
const pay = (s, seat, n, book) => { s.coins[seat] += n; s.books[seat][book] += n; };
const unpaid = (s, seat) => s.claims[seat].filter((c) => c.status !== 'paid' && c.status !== 'torn');
const claimOut = (c) => ({ ...spot(c.w), night: c.night, original: c.original, value: c.value });
const byAge = (a, b) => a.night - b.night || a.w - b.w;
const gotAway = (l, seat) => l.orders[seat].act === 'strike' && l.convicted !== seat; // the one definition: stamps, coins and tie-break
const struckTonight = (s, seat) => !!s.orders[seat] && s.orders[seat].act === 'strike';

function whyNot(s, seat, act, w) {
  if (act === 'guard' && s.night < K.firstGuardNight) return WHY.guards;
  if (s.kegs[w] < 0) return WHY.rubble;
  if (act === 'guard' && s.log.length) { const o = lastLog(s).orders[seat]; if (o.act === 'guard' && o.w === w) return WHY.again; } // or a stash could be guarded for good
  if (act === 'deliver' && s.kegs[w] >= K.guardCap) return WHY.full;
  if (act === 'strike' && s.matches[seat] < 1) return WHY.matches;
  if (act === 'strike' && s.kegs[w] < 1) return WHY.empty;
  return null;
}
function mustStayHome(s, seat) { for (let w = 0; w < N; w++) for (const a of ACTS) if (!whyNot(s, seat, a, w)) return false; return true; }

// ---------------------------------------------------------------- step by step phases
function play(s, ctx, phase, frames) { s.phase = phase; s.frames = frames; s.f = -1; next(s, ctx); }
function next(s, ctx) {
  s.f++;
  if (s.f >= s.frames.length) { s.frames = []; s.f = -1; return AFTER[s.phase](s, ctx); }
  const fr = s.frames[s.f];
  ENTER[fr.kind](s, ctx, fr);
  ctx.timer(fr.ms, 'step');
}

function startDusk(s, ctx) {
  s.phase = 'dusk'; s.orders = [null, null, null, null]; s.slow = false;
  ctx.timer(MS.lantern, 'lantern'); ctx.emit('dusk', { night: s.night });
}
function startBlast(s, ctx) {
  const r = resolve(s.kegs, s.orders);
  SEATS.forEach((i) => { if (struckTonight(s, i)) s.matches[i]--; });
  s.log.push({ night: s.night, dusk: s.kegs.slice(), boat: s.tonight.boat, orders: s.orders.map((o) => ({ ...o })), blast: r, convicted: null, wronged: null, filed: [[], [], [], []], held: [[], [], [], []] });
  const frames = [{ kind: 'deliveries', ms: r.deliveries.length ? MS.deliveries : MS.noDeliveries }, { kind: 'hush', ms: MS.hush }];
  if (r.waves.length) {
    frames.push({ kind: 'origins', ms: MS.origins });
    r.waves.forEach((_, i) => frames.push({ kind: 'wave', wave: i + 1, ms: i < 6 ? MS.wave : MS.lateWave }));
    frames.push({ kind: 'report', ms: MS.report });
  }
  play(s, ctx, 'blast', frames);
}
const nightOf = (list, night) => list.find((x) => x.night === night);
const lastLog = (s) => s.log[s.log.length - 1];

const ENTER = {
  deliveries(s, ctx) { const r = lastLog(s).blast; s.kegs = r.raw.slice(); s.tonight.deliveries = r.deliveries.map((d) => ({ ...spot(d.w), n: d.n })); ctx.emit('deliveries', { deliveries: s.tonight.deliveries }); },
  hush(s, ctx) { const r = lastLog(s).blast; s.kegs = r.calm.slice(); s.tonight.saved = r.saved.map(spot); ctx.emit('hush', { match: r.matches > 0, saved: s.tonight.saved }); },
  origins(s, ctx) { const r = lastLog(s).blast; s.tonight.origins = r.origins.map((o, i) => ({ ...spot(o.w), kegs: o.kegs, flag: i + 1 })); ctx.emit('origins', { origins: s.tonight.origins }); },
  wave(s, ctx, fr) {
    const v = lastLog(s).blast.waves[fr.wave - 1];
    s.kegs = v.kegs.slice();
    for (const w of v.burn) { s.burntOn[w] = s.night; s.tonight.burnt.push({ ...spot(w), wave: fr.wave }); }
    const saved = v.saved.filter((w) => !s.tonight.saved.some((x) => x.w === w)).map(spot); s.tonight.saved.push(...saved); // saved from the deliveries already? Then the room knows
    ctx.emit('wave', { wave: fr.wave, burnt: v.burn.map(spot), thrown: v.thrown.map(([from, to]) => ({ from, to })), saved });
  },
  report(s, ctx) { const r = lastLog(s).blast; s.tonight.report = { matches: r.matches, fizzled: r.fizzled }; s.tonight.kind = r.matches ? 'arson' : 'accident'; ctx.emit('report', { ...s.tonight.report, burnt: s.tonight.burnt.length }); },
  quiet(s, ctx) {
    const r = lastLog(s).blast; s.tonight.report = { matches: r.matches, fizzled: r.fizzled }; s.tonight.kind = 'quiet';
    s.tonight.headline = draw(s, r.fizzled ? 'fizzled' : 'quiet'); ctx.emit('quiet', { headline: s.tonight.headline, fizzled: r.fizzled });
  },
  envelope(s, ctx, fr) { const e = { seat: fr.seat, claims: lastLog(s).filed[fr.seat].map((c) => ({ ...c })) }; s.tonight.envelopes.push(e); ctx.emit('envelope', e); },
  ballot(s, ctx, fr) { const b = { seat: fr.seat, vote: s.votes[fr.seat] }; s.tonight.ballots.push(b); ctx.emit('ballot', b); },
  noTrial(s, ctx) { s.tonight.trial = { accused: null, votes: 0, guilty: null, line: draw(s, 'noTrial'), torn: [], fines: [] }; ctx.emit('noTrial', { line: s.tonight.trial.line }); },
  dock(s, ctx, fr) { s.tonight.trial = { accused: fr.seat, votes: s.votes.filter((v) => v === fr.seat).length, guilty: null, line: null, torn: [], fines: [] }; ctx.emit('dock', { accused: fr.seat, votes: s.tonight.trial.votes }); },
  truth(s, ctx, fr) {
    const t = s.tonight.trial, a = fr.seat, guilty = struckTonight(s, a), log = lastLog(s);
    t.guilty = guilty; t.line = draw(s, guilty ? 'guilty' : 'innocent');
    if (guilty) { log.convicted = a; t.torn = unpaid(s, a).sort(byAge).map((c) => { const out = { ...claimOut(c), filed: c.status === 'filed' }; c.status = 'torn'; return out; }); } else log.wronged = a;
    for (const v of SEATS) if (s.votes[v] === a) { const [from, to] = guilty ? [a, v] : [v, a]; pay(s, from, -K.fine, 'fines'); pay(s, to, K.fine, 'fines'); t.fines.push({ from, to, coins: K.fine }); }
    ctx.emit('truth', { accused: a, guilty, line: t.line, torn: t.torn, fines: t.fines });
  },
  paid(s, ctx) {
    s.tonight.payments = SEATS.map((seat) => {
      const list = s.claims[seat].filter((c) => c.status === 'filed').sort(byAge), total = list.reduce((t, c) => t + c.value, 0);
      for (const c of list) c.status = 'paid';
      if (total) pay(s, seat, total, 'claims');
      return { seat, claims: list.map(claimOut), total };
    }).filter((p) => p.claims.length);
    ctx.emit('paid', { payments: s.tonight.payments });
  },
  dawn(s, ctx) {
    const { rng } = ctx, quiet = s.tonight.kind === 'quiet';
    s.night++;
    const boat = quiet ? rng.shuffle([...Array(N).keys()].filter((w) => s.kegs[w] >= 0 && s.kegs[w] <= K.boatMaxKegs)).slice(0, K.boatKegs).sort((a, b) => a - b) : [];
    for (const w of boat) s.kegs[w]++;
    for (const i of SEATS) {
      s.policies[i].forEach((p) => { p.isNew = false; });
      for (let n = s.claims[i].filter((c) => c.night === s.night - 1).length; n > 0; n--) {
        const mine = s.policies[i].map((p) => p.w), open = [...Array(N).keys()].filter((w) => s.kegs[w] >= 0 && w !== s.stashes[i] && !mine.includes(w));
        const roomy = open.filter((w) => s.policies.filter((list) => list.some((p) => p.w === w)).length < K.insuredPer), from = roomy.length ? roomy : open;
        if (from.length) s.policies[i].push({ w: rng.pick(from), value: rng.pick(K.newValues), isNew: true });
      }
    }
    s.tonight = freshNight(s.night, boat.map(spot));
    ctx.emit('dawn', { night: s.night, boat: s.tonight.boat, newTonight: s.night === K.firstGuardNight });
  },
  drawer(s, ctx) { s.drawer = []; ctx.emit('drawer'); },
  empty() {},
  held(s, ctx, fr) {
    const list = unpaid(s, fr.seat).sort(byAge), total = list.reduce((t, c) => t + c.value, 0);
    for (const c of list) c.status = 'paid';
    pay(s, fr.seat, total, 'claims');
    const p = { seat: fr.seat, claims: list.map(claimOut), total }; s.drawer.push(p); ctx.emit('held', p);
  },
  confDusk(s, ctx, fr) { const l = nightOf(s.log, fr.night); s.replay = { night: fr.night, kegs: l.dusk.slice(), orders: null, burnt: [], stamps: [] }; ctx.emit('confessNight', { night: fr.night }); },
  confOrders(s, ctx, fr) {
    const l = nightOf(s.log, fr.night), guards = l.orders.filter((o) => o.act === 'guard').map((o) => o.w);
    s.replay.kegs = l.blast.calm.slice();
    s.replay.orders = l.orders.map((o, seat) => (o.act === 'home' ? { seat, act: 'home', w: null, label: null, fizzled: false } : { seat, act: o.act, ...spot(o.w), fizzled: o.act === 'strike' && guards.includes(o.w) }));
    ctx.emit('confessOrders', { night: fr.night, orders: s.replay.orders });
  },
  confWave(s, ctx, fr) { const v = nightOf(s.log, fr.night).blast.waves[fr.wave - 1]; s.replay.kegs = v.kegs.slice(); for (const w of v.burn) s.replay.burnt.push({ ...spot(w), wave: fr.wave }); ctx.emit('confessWave', { wave: fr.wave, burnt: v.burn.map(spot) }); },
  stamp(s, ctx, fr) { if (fr.stamp) s.replay.stamps.push(fr.stamp); ctx.emit('stamp', { stamp: fr.stamp }); },
  chest(s, ctx, fr) { const w = s.stashes[fr.seat]; s.stashesShown.push({ seat: fr.seat, ...spot(w), open: false, standing: null, burntOn: null, coins: null }); ctx.emit('chest', { seat: fr.seat, ...spot(w) }); },
  open(s, ctx, fr) {
    const c = s.stashesShown[s.stashesShown.length - 1], standing = s.kegs[c.w] >= 0;
    Object.assign(c, { open: true, standing, burntOn: s.burntOn[c.w], coins: standing ? K.stashValue : 0 });
    if (standing) pay(s, fr.seat, K.stashValue, 'stash');
    ctx.emit('chestOpen', { ...c });
  },
};

const AFTER = {
  blast(s, ctx) { // the show is over: private papers catch up with what everybody saw
    const log = lastLog(s);
    for (const i of SEATS) {
      const o = s.orders[i];
      if (o.act === 'guard') s.reports[i].push({ night: s.night, ...spot(o.w), saw: SEATS.filter((j) => j !== i && struckTonight(s, j) && AROUND[o.w].includes(s.orders[j].w)).map((j) => ({ seat: j, ...spot(s.orders[j].w) })) });
      for (const p of s.policies[i].filter((q) => s.kegs[q.w] < 0).sort((a, b) => a.w - b.w)) s.claims[i].push({ id: 'c' + (s.claims[i].length + 1), w: p.w, night: s.night, original: p.value, value: p.value, status: 'new' });
      s.policies[i] = s.policies[i].filter((p) => s.kegs[p.w] >= 0);
    }
    if (!log.blast.waves.length) return play(s, ctx, 'quiet', [{ kind: 'quiet', ms: MS.quiet }]);
    s.phase = 'claims'; s.filing = [null, null, null, null]; s.awake = false; s.slow = false; ctx.timer(MS.wake, 'wake'); ctx.emit('claims');
  },
  quiet: endNight,
  envelopes(s, ctx) {
    if (s.tonight.kind === 'accident') { s.tonight.headline = draw(s, 'accident'); return startPayout(s, ctx); }
    s.tonight.headline = draw(s, 'arson'); s.phase = 'hearing'; s.ready = [false, false, false, false]; s.extensions = 0;
    ctx.timer(MS.hearing, 'hearing'); ctx.emit('hearing', { headline: s.tonight.headline });
  },
  trial: startPayout,
  payout: endNight,
  dawn: startDusk,
  final(s, ctx) {
    const frames = [];
    for (const l of s.log) {
      const n = l.night;
      frames.push({ kind: 'confDusk', night: n, ms: MS.confDusk }, { kind: 'confOrders', night: n, ms: MS.confOrders });
      l.blast.waves.forEach((_, i) => frames.push({ kind: 'confWave', night: n, wave: i + 1, ms: MS.confWave }));
      const stamps = SEATS.filter((i) => l.orders[i].act === 'strike').map((i) => ({ kind: gotAway(l, i) ? 'gotAway' : 'caught', seat: i, ...spot(l.orders[i].w), fizzled: l.orders.some((o) => o.act === 'guard' && o.w === l.orders[i].w), coins: gotAway(l, i) ? K.getAway : 0 }));
      if (l.wronged != null) stamps.push({ kind: 'innocent', seat: l.wronged, w: null, label: null, fizzled: false, coins: 0 });
      for (const stamp of stamps.length ? stamps : [null]) frames.push({ kind: 'stamp', night: n, stamp, ms: MS.stamp });
    }
    play(s, ctx, 'confession', frames);
  },
  confession(s, ctx) {
    s.replay = null;
    // Paid here and not stamp by stamp, because the Mac's Next night button skips stamps.
    s.getAwayPaid = SEATS.map((seat) => { const n = s.log.filter((l) => gotAway(l, seat)).length; return { seat, matches: n, coins: n * K.getAway }; }).filter((p) => p.matches);
    for (const p of s.getAwayPaid) pay(s, p.seat, p.coins, 'getAway');
    if (s.getAwayPaid.length) ctx.emit('getAway', { paid: s.getAwayPaid });
    const poorFirst = SEATS.slice().sort((a, b) => s.coins[a] - s.coins[b] || a - b);
    play(s, ctx, 'stashes', [].concat(...poorFirst.map((seat, i) => [{ kind: 'chest', seat, ms: MS.chest + (i === 0 && s.getAwayPaid.length ? MS.getAway : 0) }, { kind: 'open', seat, ms: MS.open }])));
  },
  stashes(s, ctx) { s.phase = 'result'; s.result = finalResult(s); ctx.clearTimer(); ctx.emit('result', { winners: s.result.winners }); },
};

function openEnvelopes(s, ctx) {
  const log = lastLog(s);
  for (const i of SEATS) for (const c of unpaid(s, i).sort(byAge)) {
    if (s.filing[i].includes(c.id)) { c.status = 'filed'; log.filed[i].push(claimOut(c)); } else { c.status = 'held'; c.value = Math.max(K.minClaim, c.value - K.holdCost); log.held[i].push(claimOut(c)); }
  }
  s.tonight.envelopes = [];
  play(s, ctx, 'envelopes', SEATS.map((seat) => ({ kind: 'envelope', seat, ms: MS.envelope + MS.perClaim * log.filed[seat].length })));
}
function startVerdict(s, ctx) { s.phase = 'verdict'; s.votes = [null, null, null, null]; ctx.timer(MS.verdict, 'verdict'); ctx.emit('verdict'); }
function whoIsTried(votes) {
  const n = SEATS.map((i) => votes.filter((v) => v === i).length), top = Math.max(...n);
  return top >= K.votesNeeded && n.filter((x) => x === top).length === 1 ? n.indexOf(top) : null;
}
function startTrial(s, ctx) {
  const a = whoIsTried(s.votes); s.tonight.ballots = [];
  play(s, ctx, 'trial', [...SEATS.map((seat) => ({ kind: 'ballot', seat, ms: MS.ballot })), ...(a == null ? [{ kind: 'noTrial', ms: MS.noTrial }] : [{ kind: 'dock', seat: a, ms: MS.dock }, { kind: 'truth', seat: a, ms: MS.truth }])]);
}
function startPayout(s, ctx) { const n = s.claims.flat().filter((c) => c.status === 'filed').length; play(s, ctx, 'payout', [{ kind: 'paid', ms: MS.payout + Math.min(6, n) * 500 }]); }
function endNight(s, ctx) {
  s.history.push(s.tonight);
  if (s.night < K.nights) return play(s, ctx, 'dawn', [{ kind: 'dawn', ms: s.night + 1 === K.firstGuardNight ? MS.dawnNew : MS.dawn }]);
  const holders = SEATS.filter((i) => unpaid(s, i).length);
  play(s, ctx, 'final', [{ kind: 'drawer', ms: MS.drawer }, ...(holders.length ? holders.map((seat) => ({ kind: 'held', seat, ms: MS.held })) : [{ kind: 'empty', ms: MS.empty }])]);
}

function finalResult(s) {
  const rows = SEATS.map((seat) => {
    const struck = s.log.filter((l) => l.orders[seat].act === 'strike');
    return { seat, coins: s.coins[seat], struck: struck.length, unpunished: struck.filter((l) => gotAway(l, seat)).length, wrongful: s.log.filter((l) => l.wronged === seat).length, books: { ...s.books[seat] } };
  }).sort((a, b) => b.coins - a.coins || b.unpunished - a.unpunished || a.seat - b.seat);
  const same = (a, b) => a.coins === b.coins && a.unpunished === b.unpunished;
  rows.forEach((r) => { r.place = 1 + rows.findIndex((x) => same(x, r)); });
  const winners = rows.filter((r) => r.place === 1).map((r) => r.seat).sort((a, b) => a - b);
  return { ranking: rows, winners, tieBreak: winners.length < rows.filter((r) => r.coins === rows[0].coins).length };
}
function over(s) {
  if (s.phase !== 'result') return null;
  const { ranking, winners, tieBreak } = s.result, w = ranking[0], names = winners.map((i) => s.names[i]), who = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  const headline = winners.length > 1 ? `${who} share the fortune` : tieBreak ? `${who} wins the tie, having got away with more` : w.struck === 0 ? `${who} never struck a match and got rich anyway`
    : w.unpunished < w.struck ? `${who} was caught, and still came out richest` : w.wrongful ? `${who} was wrongly accused all the way to the bank`
    : w.coins - ranking[1].coins <= 2 ? `${who} wins by a whisker, slightly singed` : w.unpunished >= 3 ? `${who} struck ${w.struck} matches and was home all night`
    : !w.books.stash ? `${who} lost the stash and still came out richest` : `${who} got away with everything`;
  return { headline, detail: ranking.map((r) => `${s.names[r.seat]} ${r.coins}`).join(', '), winners };
}

// ---------------------------------------------------------------- moves
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isSeat = (x) => Number.isInteger(x) && x >= 0 && x <= 3;
const allIn = (list) => list.every((x) => x != null);

function giftsOpen(s) { return s.night >= K.firstGiftNight && (s.phase === 'dusk' || s.phase === 'hearing'); }

const giftLeft = (s, seat) => K.giftMax - s.tonight.gifts.reduce((t, g) => t + (g.from === seat ? g.amount : 0), 0); // tonight's gifts are public

const MOVES = {
  ready(s, seat, a, ctx) {
    if (s.phase !== 'intro' && s.phase !== 'hearing') return 'There is nothing to be ready for just now.';
    if (has(a, 'on') && typeof a.on !== 'boolean') return 'That was not a valid move.';
    s.ready[seat] = a.on !== false;
    if (s.ready.every(Boolean)) { if (s.phase === 'intro') startDusk(s, ctx); else startVerdict(s, ctx); }
  },
  order(s, seat, a, ctx) {
    if (s.phase !== 'dusk') return 'The night has moved on.';
    if (a.act === 'home') { if (!mustStayHome(s, seat)) return 'You cannot stay home while there is mischief to be done.'; } else {
      if (!ACTS.includes(a.act)) return 'Add a keg, strike a match or post a guard.';
      if (!Number.isInteger(a.w) || a.w < 0 || a.w >= N) return 'Choose a warehouse on the map.';
      const why = whyNot(s, seat, a.act, a.w); if (why) return why + '.';
    }
    const first = !s.orders[seat];
    s.orders[seat] = { act: a.act, w: a.act === 'home' ? null : a.w };
    if (first) ctx.emit('sealed', { sealed: s.orders.filter(Boolean).length });
    if (allIn(s.orders)) startBlast(s, ctx);
  },
  undo(s, seat) {
    if (s.phase === 'dusk') { if (!s.orders[seat]) return 'You have not sealed anything yet.'; s.orders[seat] = null; return; }
    if (s.phase === 'verdict') { if (s.votes[seat] == null) return 'You have not voted yet.'; s.votes[seat] = null; return; }
    return 'Too late to take that back.';
  },
  claims(s, seat, a, ctx) {
    if (s.phase !== 'claims') return 'The claims office is closed.';
    if (!s.awake) return 'The ink is still drying. One moment.';
    if (s.filing[seat]) return; // already posted: a repeat is ignored
    if (!Array.isArray(a.file) || a.file.length > 60) return 'That was not a valid envelope.';
    const mine = unpaid(s, seat).map((c) => c.id);
    if (!a.file.every((id) => mine.includes(id)) || new Set(a.file).size !== a.file.length) return 'That claim is not yours.';
    s.filing[seat] = a.file.slice(); if (s.slow) ctx.emit('sealed', { sealed: s.filing.filter(Boolean).length }); // see sealedCount
    if (allIn(s.filing)) openEnvelopes(s, ctx);
  },
  gift(s, seat, a, ctx) {
    if (!giftsOpen(s)) return s.night < K.firstGiftNight ? 'Gifts start on night 2.' : 'You can only give coins at dusk or during the hearing.';
    if (!isSeat(a.to) || a.to === seat) return 'Choose another merchant.';
    if (!Number.isInteger(a.amount) || a.amount < 1 || a.amount > K.giftMax) return `Give 1 to ${K.giftMax} coins.`;
    if (a.amount > s.coins[seat]) return 'You do not have that many coins.';
    const left = giftLeft(s, seat); if (a.amount > left) return left ? `You may give ${left} more tonight, not ${a.amount}.` : 'That is enough generosity for one night.';
    pay(s, seat, -a.amount, 'gifts'); pay(s, a.to, a.amount, 'gifts');
    const g = { from: seat, to: a.to, amount: a.amount, ending: draw(s, 'gift'), when: s.phase };
    s.tonight.gifts.push(g); ctx.emit('gift', g);
  },
  vote(s, seat, a, ctx) {
    if (s.phase !== 'verdict') return 'There is no vote just now.';
    if (a.for !== 'nobody' && !isSeat(a.for)) return 'Choose a merchant, or Nobody.';
    if (a.for === seat) return 'You cannot vote for yourself, however sorry you are.';
    const first = s.votes[seat] == null;
    s.votes[seat] = a.for; if (first) ctx.emit('sealed', { sealed: s.votes.filter((v) => v != null).length });
    if (allIn(s.votes)) startTrial(s, ctx);
  },
};
const TABLE_MOVES = { // optional buttons on the Mac
  more(s, a, ctx) { if (s.phase !== 'hearing') return 'There is no hearing just now.'; if (s.extensions >= K.maxExtensions) return 'The judge has heard enough.'; s.extensions++; s.ready = [false, false, false, false]; ctx.timer((ctx.timeLeft() || 0) + MS.more, 'hearing'); },
  voteNow(s, a, ctx) { if (s.phase !== 'hearing') return 'There is no hearing just now.'; startVerdict(s, ctx); },
  next(s, a, ctx) {
    if (s.phase !== 'confession') return 'Nothing to skip just now.';
    const n = s.replay.night, i = s.frames.findIndex((f) => f.night > n);
    s.f = (i < 0 ? s.frames.length : i) - 1; next(s, ctx);
  },
};
function action(s, seat, a, ctx) {
  if (seat === -1) return has(TABLE_MOVES, a.type) ? TABLE_MOVES[a.type](s, a, ctx) : 'That needs a phone.';
  if (!isSeat(seat) || !has(MOVES, a.type)) return 'You cannot do that.';
  if (has(a, 'night') && a.night !== s.night) return 'That night is over.';
  return MOVES[a.type](s, seat, a, ctx);
}

function timeout(s, name, ctx) {
  if (name === 'step') return next(s, ctx);
  if (name === 'intro') return startDusk(s, ctx);
  if (name === 'lantern') { s.slow = true; return ctx.timer(MS.dusk, 'dusk'); }
  if (name === 'dusk') { s.orders = s.orders.map((o) => o || { act: 'home', w: null }); return startBlast(s, ctx); }
  if (name === 'wake') { s.awake = true; ctx.emit('awake'); return ctx.timer(MS.slowClaims, 'slowClaims'); }
  if (name === 'slowClaims') { s.slow = true; return ctx.timer(MS.claims, 'claims'); }
  // Too slow: nothing that could look guilty is said for anybody. After an accident nobody can be blamed, so there everything is claimed. The same for all, or it would be a clue.
  if (name === 'claims') { s.filing = s.filing.map((f, i) => f || (s.tonight.kind === 'accident' ? unpaid(s, i).map((c) => c.id) : [])); return openEnvelopes(s, ctx); }
  if (name === 'hearing') return startVerdict(s, ctx);
  if (name === 'verdict') { s.votes = s.votes.map((v) => (v == null ? 'nobody' : v)); return startTrial(s, ctx); }
}

// ---------------------------------------------------------------- views
function waiting(s) {
  if (s.phase === 'intro') return SEATS.filter((i) => !s.ready[i]);
  // Who is still busy is a clue, so until people are properly slow everybody counts as busy.
  if (s.phase === 'dusk') return s.slow ? SEATS.filter((i) => !s.orders[i]) : SEATS.slice();
  if (s.phase === 'claims') return !s.awake ? [] : s.slow ? SEATS.filter((i) => !s.filing[i]) : SEATS.slice();
  if (s.phase === 'verdict') return SEATS.filter((i) => s.votes[i] == null);
  return [];
}
const FRAME_NAME = { confDusk: 'dusk', confOrders: 'orders', confWave: 'wave' };
function stepOut(s) {
  if (s.f < 0) return null;
  const f = s.frames[s.f], o = { kind: FRAME_NAME[f.kind] || f.kind };
  if (f.wave) o.wave = f.wave;
  if (f.seat != null) o.seat = f.seat;
  if (f.kind === 'stamp') o.stamp = f.stamp;
  return o;
}
// Envelopes: no progress at all until people are properly slow. A quick envelope looks like one without claims.
const sealedCount = (s) => (s.phase === 'dusk' ? s.orders : s.phase === 'claims' ? (s.slow ? s.filing : []) : s.phase === 'verdict' ? s.votes : []).filter((x) => x != null).length;
const merchants = (s) => SEATS.map((seat) => ({ seat, ...TRADES[seat], coins: s.coins[seat] }));
const RULES = { nights: K.nights, burstAt: K.burstAt, matchesEach: K.startMatches, holdCost: K.holdCost, fine: K.fine, stashValue: K.stashValue, giftMax: K.giftMax, getAway: K.getAway };

function table(s) {
  const top = Math.max(...s.coins), kegs = s.replay ? s.replay.kegs : s.kegs;
  const v = {
    phase: s.phase, waiting: waiting(s), night: s.night, nights: K.nights, step: stepOut(s), rules: { ...RULES },
    players: merchants(s), leaders: s.coins.every((c) => c === top) ? [] : SEATS.filter((i) => s.coins[i] === top),
    harbour: kegs.map((k, w) => ({ ...spot(w), kegs: Math.max(0, k), rubble: k < 0, burntOn: k < 0 ? s.burntOn[w] : null })),
    tonight: s.tonight, history: s.history, giftsOpen: giftsOpen(s), newTonight: s.night === K.firstGuardNight && (s.phase === 'dawn' || s.phase === 'dusk'),
    sealed: sealedCount(s), slow: (s.phase === 'dusk' || s.phase === 'claims') && s.slow,
  };
  if (s.phase === 'intro') v.cards = TEXT.cards;
  if (s.phase === 'intro' || s.phase === 'hearing') v.ready = s.ready.slice();
  if (s.phase === 'claims') v.awake = s.awake;
  if (s.phase === 'hearing') v.extensionsLeft = K.maxExtensions - s.extensions;
  if (s.phase === 'verdict') v.voted = s.votes.map((x) => x != null);
  if (s.phase === 'final') v.drawer = s.drawer;
  if (s.phase === 'confession') {
    v.confession = { ...s.replay }; delete v.confession.kegs;
    v.confession.record = nightOf(s.history, s.replay.night);
  }
  if (s.phase === 'stashes' || s.phase === 'result') { v.stashes = s.stashesShown; v.getAwayPaid = s.getAwayPaid; }
  if (s.phase === 'result') v.result = s.result;
  return v;
}

function phone(s, seat) {
  // While the table plays the blast, the phone keeps showing the harbour as it was at dusk: no spoilers.
  const during = s.phase === 'blast', kegs = during ? lastLog(s).dusk : s.kegs, dusk = s.phase === 'dusk';
  const mine = s.policies[seat], stash = s.stashes[seat], standing = kegs[stash] >= 0;
  const v = {
    phase: s.phase, yourMove: waiting(s).includes(seat), night: s.night, nights: K.nights, rules: { ...RULES }, players: merchants(s), coins: s.coins[seat], ...TRADES[seat],
    matches: s.matches[seat], policies: mine.map((p) => ({ ...spot(p.w), value: p.value, isNew: p.isNew })),
    stash: { ...spot(stash), standing, burntOn: standing ? null : s.burntOn[stash] },
    claims: s.claims[seat].map((c) => ({ id: c.id, ...claimOut(c), status: c.status })), reports: s.reports[seat],
    order: s.orders[seat] && !['intro', 'dawn', 'result'].includes(s.phase) ? { act: s.orders[seat].act, ...(s.orders[seat].w == null ? { w: null, label: null } : spot(s.orders[seat].w)) } : null,
    giftsOpen: giftsOpen(s), giftMax: giftsOpen(s) ? Math.max(0, Math.min(giftLeft(s, seat), s.coins[seat])) : 0, step: s.phase === 'confession' || s.phase === 'stashes' ? null : stepOut(s),
    squares: kegs.map((k, w) => {
      const p = mine.find((q) => q.w === w), q = { ...spot(w), kegs: Math.max(0, k), rubble: k < 0, policy: p ? { value: p.value, isNew: p.isNew } : null, stash: w === stash };
      if (dusk) {
        const c = chains(kegs)[w];
        q.match = c ? { burns: c, coins: mine.reduce((t, x) => t + (c.includes(x.w) ? x.value : 0), 0), stash: standing && c.includes(stash) } : null;
        q.no = { deliver: whyNot(s, seat, 'deliver', w), strike: whyNot(s, seat, 'strike', w), guard: whyNot(s, seat, 'guard', w) };
      }
      return q;
    }),
  };
  if (s.phase === 'intro' || s.phase === 'hearing') v.ready = s.ready[seat];
  if (dusk) { v.sealed = !!s.orders[seat]; v.stayHome = mustStayHome(s, seat); v.newTonight = s.night === K.firstGuardNight; }
  if (s.phase === 'claims') {
    const real = unpaid(s, seat).sort(byAge), sent = s.filing[seat];
    v.awake = s.awake; v.sealed = !!sent; v.noVote = s.tonight.kind === 'accident'; // public: the table has just said so
    v.slips = real.map((c) => ({ id: c.id, blank: false, ...spot(c.w), night: c.night, file: c.value, hold: Math.max(K.minClaim, c.value - K.holdCost), line: null, filed: sent ? sent.includes(c.id) : null }));
    for (let i = v.slips.length; i < K.minSlips; i++) v.slips.push({ id: 'blank' + i, blank: true, w: null, label: null, night: null, file: null, hold: null, line: TEXT.blank[(i + s.night + seat) % TEXT.blank.length], filed: null });
  }
  if (s.phase === 'hearing' || s.phase === 'verdict') v.evidence = s.tonight; // the same public record the table is showing
  if (s.phase === 'verdict') { v.sealed = s.votes[seat] != null; v.vote = s.votes[seat]; }
  if (s.phase === 'result') v.result = { ...s.result.ranking.find((r) => r.seat === seat), won: s.result.winners.includes(seat), winners: s.result.winners };
  return v;
}

// ---------------------------------------------------------------- the robot. It lies by holding claims, buying friends and accusing others.
function bot(v, seat, rng) {
  if (v.phase === 'intro') return { type: 'ready' };
  if (v.phase === 'dusk') return botOrder(v, seat, rng);
  if (v.phase === 'claims') {
    if (v.sealed) return { type: 'claims', file: [] };
    if (v.noVote) return { type: 'claims', file: v.slips.filter((c) => !c.blank).map((c) => c.id) };
    const guilty = !!v.order && v.order.act === 'strike', last = v.night === v.nights;
    return { type: 'claims', file: v.slips.filter((c) => !c.blank && !rng.chance(c.file <= 3 ? 0.03 : guilty ? (last ? 0.5 : 0.4) : 0.08)).map((c) => c.id) };
  }
  if (v.phase === 'verdict') return { type: 'vote', for: botVote(v, seat, rng) };
  return null;
}
function botVote(v, seat, rng) {
  const seen = v.reports.filter((r) => r.night === v.night).flatMap((r) => r.saw);
  if (seen.length && rng.chance(0.95)) return rng.pick(seen).seat;
  if (rng.chance(0.25)) return 'nobody';
  return SEATS.filter((i) => i !== seat).map((i) => ({ i, x: suspicion(v, i) + rng.int(2001) / 1000 })).sort((a, b) => b.x - a.x)[0].i;
}
function suspicion(v, i) {
  const e = (v.evidence.envelopes || []).find((x) => x.seat === i), filed = e ? e.claims.filter((c) => c.night === v.night) : [], hot = (v.evidence.origins || []).flatMap((o) => [o.w, ...NEAR[o.w]]);
  return 1 + filed.reduce((t, c) => t + c.value, 0) / 4 + (filed.some((c) => hot.includes(c.w)) ? 2 : 0);
}
function botOrder(v, seat, rng) {
  if (v.sealed) return { type: 'order', act: v.order.act, w: v.order.w };
  if (v.stayHome) return { type: 'order', act: 'home' };
  if (v.giftMax > 1 && v.coins > 6 && rng.chance(0.05)) return { type: 'gift', to: rng.pick(SEATS.filter((i) => i !== seat)), amount: rng.range(1, 2) };
  const q = v.squares, kegs = q.map((x) => (x.rubble ? -1 : x.kegs)), noise = (n) => rng.int(1000 * n) / 1000, left = v.nights - v.night;
  const worth = (m) => (m ? m.coins - (m.stash ? v.rules.stashValue : 0) : 0), best = Math.max(0, ...q.map((x) => worth(x.match)));
  const options = [];
  for (const x of q) {
    if (!x.no.strike && worth(x.match) > 0) options.push({ act: 'strike', w: x.w, x: worth(x.match) - 4.5 - (v.matches <= left ? 3.5 : 0) + noise(6) });
    if (!x.no.deliver && !(x.stash && x.kegs === 2) && (x.policy || NEAR[x.w].some((n) => q[n].policy))) {
      const k = kegs.slice(); k[x.w]++;
      const later = Math.max(0, ...[x.w, ...NEAR[x.w]].filter((n) => k[n] > 0).map((n) => { const c = chain(k, n); return v.policies.reduce((t, p) => t + (c.includes(p.w) ? p.value : 0), 0) - (c.includes(v.stash.w) ? v.rules.stashValue : 0); }));
      options.push({ act: 'deliver', w: x.w, x: (left ? 2.2 : 0.8) + Math.max(0, later - best) * (left ? 0.5 : 0) + (x.policy && x.kegs === 2 ? 1.5 : 0) + noise(3) });
    }
  }
  if (v.night >= K.firstGuardNight) {
    const danger = v.stash.standing && !q[v.stash.w].no.guard && q.some((x) => x.match && x.match.stash) && (q[v.stash.w].kegs >= 2 || NEAR[v.stash.w].some((n) => q[n].kegs === 3));
    if (danger) options.push({ act: 'guard', w: v.stash.w, x: 4.5 + noise(4) });
    const spy = rng.pick(q.filter((x) => !x.no.guard && x.kegs === 3).concat(q.filter((x) => !x.no.guard))); if (spy) options.push({ act: 'guard', w: spy.w, x: 1.6 + noise(4) });
  }
  if (!options.length) for (const x of q) for (const act of ACTS) if (!x.no[act]) options.push({ act, w: x.w, x: noise(1) });
  const o = options.sort((a, b) => b.x - a.x)[0];
  return { type: 'order', act: o.act, w: o.w };
}

module.exports = { init, action, timeout, table, phone, over, bot, K, MS, TEXT, WHY, RESERVE, NEAR, AROUND, label, resolve, chain, harbourFine, makeHarbour, dealPapers, setUp, bestMatch, whoIsTried, suspicion };
