'use strict';
// Four Traps for Uncle Reggie: all rules. The exact shape of every view, action and event is in VIEWS.md.

// ---------- the house ----------
const SEATS = [0, 1, 2, 3], HOURS = [1, 2, 3, 4, 5]; // hour 0 is 9pm, 5 is 2am
const HOUR_NAMES = ['9pm', '10pm', '11pm', 'midnight', '1am', '2am'], STRIKES = [9, 10, 11, 12, 1, 2];
const ROOMS = [
  ['bedroom', 'Bedroom', 0, 0], ['gallery', 'Gallery', 0, 1], ['observatory', 'Observatory', 0, 2],
  ['library', 'Library', 1, 0], ['dining', 'Dining Hall', 1, 1], ['conservatory', 'Conservatory', 1, 2],
  ['cellar', 'Cellar', 2, 0], ['kitchen', 'Kitchen', 2, 1],
].map(([id, name, floor, place]) => ({ id, name, floor, place }));
const ROOM = Object.fromEntries(ROOMS.map((r) => [r.id, r])), ROOM_IDS = ROOMS.map((r) => r.id);
const DOORS = ['bedroom-gallery', 'gallery-observatory', 'library-dining', 'dining-conservatory', 'cellar-kitchen', 'bedroom-library',
  'gallery-dining', 'observatory-conservatory', 'library-cellar', 'dining-cellar', 'dining-kitchen', 'conservatory-kitchen'];
const PLANS = [['cellar-kitchen', 'gallery-dining'], ['library-dining', 'cellar-kitchen'], ['dining-conservatory', 'cellar-kitchen'],
  ['library-dining', 'conservatory-kitchen'], ['dining-conservatory', 'library-cellar'], ['library-cellar', 'conservatory-kitchen']]; // bricked-up doors
const TEMPLATES = [[[1, 3], [1, 4], [2, 4], [3, 5]], [[1, 2], [2, 4], [3, 5], [1, 5]], [[1, 3], [2, 3], [2, 5], [4, 5]], [[1, 4], [1, 2], [2, 3], [4, 5]], [[1, 5], [2, 3], [3, 4], [2, 4]]];
const count = (list, x) => list.filter((y) => y === x).length;
const HABITS = [
  { id: 'neverBack', text: '{Name} never goes straight back to the room {he} just left.', ok: (r) => r.every((x, i) => i < 2 || x !== r[i - 2]) },
  { id: 'noCellar', text: '{Name} never sets foot in the Cellar. Spiders.', ok: (r) => !r.includes('cellar') },
  { id: 'noObservatory', text: '{Name} never sets foot in the Observatory. Heights.', ok: (r) => !r.includes('observatory') },
  { id: 'noGallery', text: '{Name} never sets foot in the Gallery. The portraits judge {him}.', ok: (r) => !r.includes('gallery') },
  { id: 'pudding', text: '{Name} always comes back to the Dining Hall exactly once, for more pudding.', ok: (r) => count(r.slice(1), 'dining') === 1 },
  { id: 'upstairs', text: '{Name} is always upstairs at 2am, in the Bedroom, Gallery or Observatory.', ok: (r) => ROOM[r[5]].floor === 0 },
  { id: 'library', text: '{Name} always visits the Library at least once, to look well read.', ok: (r) => r.slice(1).includes('library') },
  { id: 'kitchen', text: '{Name} always raids the Kitchen at least once.', ok: (r) => r.slice(1).includes('kitchen') },
];
const VICTIMS = [
  ['prudence', 'Aunt Prudence', 'she', 'Returned your wedding present and asked for the receipt.', 'Tall, black lace, tiny spectacles, enormous bun.'],
  ['barnaby', 'Cousin Barnaby', 'he', 'Has explained wine to you eleven times.', 'Round, velvet jacket, glass always in hand.'],
  ['hortensia', 'Great-Aunt Hortensia', 'she', "Calls everyone by the dog's name. The dog gets yours.", 'Huge fur collar, walking stick, lorgnette.'],
  ['crispin', 'Colonel Crispin', 'he', 'Every story starts with a war and ends with your haircut.', 'Moustache wider than his shoulders, medals.'],
  ['wilhelmina', 'Lady Wilhelmina', 'she', 'Leaves a review after every family dinner.', 'Thin, feathered hat, notebook.'],
  ['mortimer', 'Uncle Mortimer', 'he', 'Borrowed your ladder in 1998. Denies ladders exist.', 'Stooped, long scarf, bulging pockets.'],
  ['philippa', 'Cousin Philippa', 'she', 'Announces her diet, then eats yours.', 'Pearls, napkin tucked in, plate of cake.'],
  ['ignatius', 'Grand-Uncle Ignatius', 'he', 'Has changed his will nine times. Today.', 'Wild white eyebrows, nightcap, rolled-up will.'],
  ['reggie', 'Uncle Reggie', 'he', 'Owns the house, the village and, he says, your loyalty.', 'Top hat, gold waistcoat, cigar holder without smoke, monocle, very smug.'],
].map(([id, name, he, insult, look]) => ({ id, name, he, him: he === 'he' ? 'him' : 'her', his: he === 'he' ? 'his' : 'her', insult, look }));
const DEVICES = [['chandelier', 'Chandelier', 'above'], ['piano', 'Grand Piano', 'above'], ['moose', 'Stuffed Moose', 'above'], ['trapdoor', 'Trapdoor', 'below'],
  ['rug', 'Runaway Rug', 'below'], ['armour', 'Boxing-Glove Armour', 'side'], ['bookcase', 'Swinging Bookcase', 'side'], ['cannon', 'Champagne Cannon', 'side']].map(([id, name, from]) => ({ id, name, from }));
const INTRO = ['He walks. One door every hour.', 'You each set one trap. The first to catch him kills him.', 'You each know a bit of the truth. Say what you like about it.', 'Vote for the killer. It might be you.'];
const NIGHTS = 3, MIN_ROOMS = 4, RETRIES = 500;
const S = 1000;
const MS = { introCard: 7 * S, portrait: 7 * S, doors: 5 * S, setTrap: [75 * S, 45 * S], morning: [40 * S, 25 * S], testimony: [60 * S, 40 * S, 40 * S],
  flip: 9 * S, trail: 3 * S, thread: 1300, threadMany: 800, banner: 3 * S, hold: 2 * S, question: 20 * S, argue: 90 * S, more: 30 * S, ballot: 30 * S,
  ballots: 7 * S, dark: 3 * S, walk: 3500, ghostWalk: 2300, trap: 2800, freeze: 1500, kill: 3500, rise: 3500, point: 4 * S, natural: 5500, shake: 4 * S, truth: 3 * S, stamp: 1200, rest: 4500,
  scoreLine: 3500, scoresReady: 32 * S, award: 4 * S };

const key = (h1, r1, h2, r2) => h1 + r1 + '|' + h2 + r2;
const isOpen = (plan, a, b) => { const d = DOORS.find((x) => x === a + '-' + b || x === b + '-' + a); return !!d && !PLANS[plan].includes(d); };
const neighbours = (plan, room) => ROOM_IDS.filter((b) => isOpen(plan, room, b));
// Every legal route for a floor plan and habit. Pure, so it is remembered outside the saved state.
const memo = new Map();
function legal(plan, habit) {
  const k = plan + habit; if (memo.has(k)) return memo.get(k);
  const next = Object.fromEntries(ROOM_IDS.map((r) => [r, neighbours(plan, r)])), rule = HABITS.find((h) => h.id === habit).ok;
  let routes = [['dining']];
  for (let i = 0; i < 5; i++) routes = routes.flatMap((r) => next[r[i]].map((x) => [...r, x]));
  routes = routes.filter(rule);
  const pairs = new Set();
  for (const r of routes) for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) pairs.add(key(a, r[a], b, r[b]));
  const out = { routes, pairs }; memo.set(k, out); return out;
}
const pairOk = (s, a, b) => legal(s.plan, s.habit).pairs.has(key(a.hour, a.room, b.hour, b.room));
function doorsAllow(plan, a, b) { // is there any walk of the right number of doors, habit aside?
  let at = new Set([a.room]);
  for (let i = 0; i < Math.abs(b.hour - a.hour); i++) at = new Set([...at].flatMap((r) => neighbours(plan, r)));
  return at.has(b.room);
}

// ---------- making a night ----------
function combos(list, n) { return n === 0 ? [[]] : list.flatMap((x, i) => combos(list.slice(i + 1), n - 1).map((c) => [x, ...c])); }
function makeScraps(plan, habit, route, torn, smudged, rng) {
  const { pairs } = legal(plan, habit), ok = (a, b) => pairs.has(key(torn, a, smudged, b)), good = [];
  for (const d of combos(ROOM_IDS.filter((r) => r !== route[torn]), 2)) for (const e of ROOM_IDS) {
    if (e === route[smudged]) continue;
    const T = [route[torn], ...d], M = [route[smudged], e];
    if (T.every((a) => M.some((b) => ok(a, b))) && M.every((b) => T.some((a) => ok(a, b)))) good.push([T, M]);
  }
  if (!good.length) return null;
  const [T, M] = rng.pick(good);
  return { torn: { hour: torn, rooms: rng.shuffle(T) }, smudged: { hour: smudged, rooms: rng.shuffle(M) } };
}
function generate(plan, habit, rng) { // null if this habit cannot be made to work
  const routes = legal(plan, habit).routes.filter((r) => new Set(r).size >= MIN_ROOMS);
  if (!routes.length) return null;
  for (let tries = 1; tries <= RETRIES; tries++) {
    const route = rng.pick(routes), scraps = rng.shuffle(rng.pick(TEMPLATES)).map(([t, m]) => makeScraps(plan, habit, route, t, m, rng));
    if (scraps.every(Boolean)) return { route, scraps, tries };
  }
  return null;
}
function killersOf(route, traps) {
  const hits = traps.map((t, seat) => ({ seat, hour: t.hour, hit: route[t.hour] === t.room })).filter((x) => x.hit), first = Math.min(...hits.map((x) => x.hour));
  return hits.filter((x) => x.hour === first).map((x) => x.seat);
}
const HOUR_PAIRS = combos(HOURS, 2);
function dealFacts(route, traps, rng) {
  const loop = rng.shuffle(SEATS), watches = []; loop.forEach((x, i) => { watches[x] = loop[(i + 1) % 4]; });
  const killers = killersOf(route, traps), options = SEATS.map((i) => HOUR_PAIRS.filter((p) => !p.includes(traps[i].hour)));
  const fine = SEATS.map((i) => options[i].map((p) => (p.includes(traps[watches[i]].hour) ? (killers.includes(watches[i]) ? 3 : 1) : 0)));
  let best = Infinity, deals = [];
  const seen = [0, 0, 0, 0, 0, 0], chosen = [];
  (function go(i, pen) {
    if (pen > best) return;
    if (i === 4) { if (HOURS.some((h) => !seen[h])) return; if (pen < best) { best = pen; deals = []; } deals.push(chosen.slice()); return; }
    options[i].forEach((p, k) => { if (seen[p[0]] > 1 || seen[p[1]] > 1) return; seen[p[0]]++; seen[p[1]]++; chosen[i] = p; go(i + 1, pen + fine[i][k]); seen[p[0]]--; seen[p[1]]--; });
  })(0, 0);
  const deal = rng.pick(deals);
  const facts = SEATS.map((i) => [{ kind: 'trap', about: watches[i], room: traps[watches[i]].room, hour: traps[watches[i]].hour }, ...deal[i].map((hour) => ({ kind: 'route', hour, room: route[hour] }))]);
  return { watches, facts };
}

// ---------- words. {p0} to {p3} stand for players; the screens put in the names ----------
const P = (seat) => `{p${seat}}`, cap = (t) => t[0].toUpperCase() + t.slice(1), both = (seats) => seats.map(P).join(' and ');
const victimOf = (s) => VICTIMS.find((v) => v.id === s.victims[s.night - 1]);
const say = (s, t) => { const v = victimOf(s); return t.replace(/\{(Name|he|him|his|He)\}/g, (_, k) => (k === 'Name' ? v.name : k === 'He' ? cap(v.he) : v[k])); };
const place = (x) => `${ROOM[x.room].name}, ${HOUR_NAMES[x.hour]}`;
function sentence(s, x, seat) {
  if (x.kind === 'none') return `${P(seat)} says nothing. Loudly.`;
  if (x.kind === 'route') return say(s, `At ${HOUR_NAMES[x.hour]} {he} was in the ${ROOM[x.room].name}.`);
  return x.about === seat ? `My trap: ${place(x)}.` : `${P(x.about)}'s trap: ${place(x)}.`;
}

// ---------- the testimony board: public knowledge only ----------
const START = { hour: 0, room: 'dining' };
function findThreads(s, pins) {
  const out = [], alone = {}, add = (a, b, label, round) => out.push({ id: a.id + '-' + (b ? b.id : 'start'), a: a.id, b: b ? b.id : null, label, seats: [...new Set(b ? [a.seat, b.seat] : [a.seat])], round });
  pins.forEach((p, i) => {
    if (p.kind === 'route' && !pairOk(s, START, p)) { alone[p.id] = true; add(p, null, doorsAllow(s.plan, START, p) ? 'NOT WITH THAT HABIT' : 'NO WAY THROUGH', p.round); }
    for (const q of pins.slice(0, i)) {
      if (p.kind !== q.kind || p.kind === 'none') continue;
      const self = p.seat === q.seat, sameHour = p.hour === q.hour;
      if (p.kind === 'trap') { if (p.about === q.about && (p.room !== q.room || !sameHour)) add(q, p, self ? 'CHANGED THEIR STORY' : 'TWO DIFFERENT TRAPS', p.round); continue; }
      if (sameHour ? p.room === q.room : alone[p.id] || alone[q.id] || pairOk(s, p, q)) continue;
      add(q, p, self ? 'CHANGED THEIR STORY' : sameHour ? 'TWO PLACES AT ONCE' : doorsAllow(s.plan, q, p) ? 'NOT WITH THAT HABIT' : 'NO WAY THROUGH', p.round);
    }
  });
  return out;
}
function groupClash(s, pins, threads) {
  const route = pins.filter((p) => p.kind === 'route'), ids = new Set(route.map((p) => p.id));
  return !threads.some((t) => ids.has(t.a)) && !legal(s.plan, s.habit).routes.some((r) => route.every((p) => r[p.hour] === p.room));
}
function gather(pins, same, base) { // stacks identical claims
  const out = [];
  for (const p of pins) { let c = out.find((x) => same(x, p)); if (!c) out.push(c = { ...base(p), seats: [], pins: [] }); if (!c.seats.includes(p.seat)) c.seats.push(p.seat); c.pins.push(p.id); }
  return out;
}
const routeClaims = (pins) => gather(pins.filter((p) => p.kind === 'route'), (c, p) => c.hour === p.hour && c.room === p.room, (p) => ({ hour: p.hour, room: p.room })).sort((a, b) => a.hour - b.hour);
const trapClaims = (pins) => gather(pins.filter((p) => p.kind === 'trap'), (c, p) => c.about === p.about && c.hour === p.hour && c.room === p.room, (p) => ({ about: p.about, hour: p.hour, room: p.room }));
function trail(s, pins) {
  const claims = routeClaims(pins), links = [], dot = (c) => ({ hour: c.hour, room: c.room }); let from = [START];
  for (const h of HOURS) {
    const to = claims.filter((c) => c.hour === h); if (!to.length) continue;
    for (const a of from) for (const b of to) links.push({ from: dot(a), to: dot(b), kind: !pairOk(s, a, b) ? 'broken' : b.hour - a.hour === 1 ? 'door' : 'gap' });
    from = to;
  }
  return links;
}
function chooseQuestion(s, rng) {
  const pins = s.pins, asked = (list) => { const low = Math.min(...list.map((i) => s.asked[i])); return rng.pick(list.filter((i) => s.asked[i] === low)); };
  const of = (i) => pins.find((p) => p.seat === i && p.round === 1), quiet = SEATS.filter((i) => of(i).kind === 'none'), n = SEATS.map((i) => s.threads.filter((t) => t.seats.includes(i)).length), top = Math.max(...n);
  const seat = asked(quiet.length ? quiet : top ? SEATS.filter((i) => n[i] === top) : SEATS), pin = of(seat);
  const free = HOURS.find((h) => !pins.some((p) => p.kind === 'route' && p.hour === h)) || 3, h = pin.kind === 'route' && top && n[seat] ? pin.hour : free, at = HOUR_NAMES[h];
  if (pin.kind === 'none') return { seat, kind: 'quiet', hour: h, about: null, text: say(s, `${P(seat)}, you have been very quiet. Where was {he} at ${at}?`) };
  if (!n[seat]) return { seat, kind: 'calm', hour: h, about: null, text: say(s, `Where was {he} at ${at}, ${P(seat)}? You look like you know.`) };
  if (pin.kind === 'route') return { seat, kind: 'route', hour: h, about: null, text: say(s, `Where was {he} at ${at}, ${P(seat)}? Not everything here agrees with you.`) };
  return { seat, kind: 'trap', hour: null, about: pin.about, text: pin.about === seat ? `Tell us again about your trap, ${P(seat)}.` : `How exactly do you know about ${P(pin.about)}'s trap, ${P(seat)}?` };
}

// ---------- scoring ----------
const REASONS = { hidClean: 'Hid it. Nobody suspected.', hidOne: 'Hid it. One accuser.', hidMany: 'Hid it. Not very well.', ownedUp: 'Owned up.', caught: 'Caught the killer.', blamed: 'Blamed the innocent.',
  naturalRight: 'Rightly blamed nobody.', naturalWrong: 'Blamed nature. It was murder.', falseConfess: "Confessed to someone else's murder.", noVote: 'Forgot to vote.' };
const POINTS = { hidClean: 5, hidOne: 2, hidMany: 0, ownedUp: 2, caught: 3, blamed: -1, naturalRight: 3, naturalWrong: 0, falseConfess: -2, noVote: 0 };
function scoreNight(killers, ballots, night, framed = [[], [], [], []]) { // framed: for each player, the innocents who were blamed after this player pinned a false trap on them
  const times = night === NIGHTS ? 2 : 1;
  return SEATS.map((seat) => {
    const b = ballots[seat], accusers = SEATS.filter((i) => ballots[i].choice === 'accuse' && ballots[i].seat === seat), killer = killers.includes(seat);
    const code = killer ? (b.choice === 'confess' ? 'ownedUp' : ['hidClean', 'hidOne'][accusers.length] || 'hidMany')
      : b.choice === 'accuse' ? (killers.includes(b.seat) ? 'caught' : 'blamed') : b.choice === 'natural' ? (killers.length ? 'naturalWrong' : 'naturalRight') : b.choice === 'confess' ? 'falseConfess' : 'noVote';
    return { seat, killer, accused: b.choice === 'accuse' ? b.seat : null, accusers, code, reason: REASONS[code], base: POINTS[code], framed: framed[seat], fine: framed[seat].length ? FINE : 0, times, points: (POINTS[code] + (framed[seat].length ? FINE : 0)) * times };
  });
}
function standings(totals, lies) { // the fewest lies win a tie
  const top = Math.max(...totals), tied = SEATS.filter((i) => totals[i] === top), least = Math.min(...tied.map((i) => lies[i])), winners = tied.filter((i) => lies[i] === least);
  return { winners, tied, tieBreak: tied.length > 1 ? (winners.length < tied.length ? 'lies' : 'shared') : null };
}
const isTrue = (route, traps, p) => p.kind !== 'none' && (p.kind === 'route' ? route[p.hour] === p.room : traps[p.about].room === p.room && traps[p.about].hour === p.hour); // saying nothing counts as a lie
const FINE = -1; // the price of framing, once a night: you pinned a false trap on an innocent rival, and somebody else blamed them
const frames = (s, killers, p) => p.kind === 'trap' && p.about !== p.seat && !killers.includes(p.about) && !isTrue(s.route, s.traps, p) && s.ballots.some((b, i) => i !== p.seat && b && b.choice === 'accuse' && b.seat === p.about);

// ---------- the replay, written out as a list of beats and shown one at a time ----------
function makeBeats(s) {
  const r = s.route, v = victimOf(s), killers = killersOf(r, s.traps), out = [], beat = (type, ms, data) => out.push({ type, ms, ...data });
  beat('ballots', MS.ballots); beat('dark', MS.dark);
  let dead = false;
  for (const h of HOURS) {
    beat('walk', dead ? MS.ghostWalk : MS.walk, { hour: h, from: r[h - 1], to: r[h], ghost: dead });
    const set = gather(SEATS.filter((i) => s.traps[i].hour === h).map((i) => ({ seat: i, id: i, room: s.traps[i].room })), (c, p) => c.room === p.room, (p) => ({ room: p.room }));
    for (const t of set.sort((a, b) => (a.room === r[h]) - (b.room === r[h]))) {
      const data = { hour: h, room: t.room, seats: t.seats, devices: t.seats.map((i) => DEVICES.find((d) => d.id === s.devices[i])) }, who = both(t.seats), many = t.seats.length > 1;
      if (t.room !== r[h]) {
        const result = r[h - 1] === t.room ? 'justMissed' : r[h + 1] === t.room ? 'tooEarly' : 'nowhere';
        beat('trap', MS.trap, { ...data, result, ghost: dead, caption: result === 'justMissed' ? `JUST MISSED. ${who} ${many ? 'are' : 'is'} livid.` : result === 'tooEarly' ? `TOO EARLY. ${cap(v.he)} steps over it and tuts.` : `NOWHERE NEAR. Lovely effort, ${who}.` });
      } else if (dead) beat('trap', MS.trap, { ...data, result: 'tooLate', ghost: true, caption: `TOO LATE, ${who}. ${cap(v.he)} is already dead.` });
      else {
        dead = true; beat('freeze', MS.freeze, { hour: h, room: t.room });
        beat('kill', MS.kill, data); beat('rise', MS.rise, { hour: h, room: t.room });
        beat('point', MS.point, { hour: h, room: t.room, seats: killers, caption: many ? `A JOINT EFFORT: ${who}.` : `${who} GOT ${v.him.toUpperCase()}!` });
      }
    }
  }
  if (!dead) { beat('natural', MS.natural, { hour: 5, room: r[5], caption: say(s, '{He} counts four wrecked traps, sits down, and laughs {himself} quietly to death.').replace('{himself}', v.him + 'self') }); beat('shake', MS.shake, { hour: 5, room: r[5], caption: 'NATURAL CAUSES. You should all be ashamed.' }); }
  beat('truth', MS.truth);
  for (const p of s.pins) beat('stamp', MS.stamp, { pin: p.id, seat: p.seat, verdict: isTrue(r, s.traps, p) ? 'TRUE' : 'LIE', framed: frames(s, killers, p) ? p.about : null });
  beat('rest', MS.rest);
  return out;
}

// ---------- the flow of a game ----------
const LOCK = ['setTrap', 'testimony', 'ballot'], none4 = () => [null, null, null, null], off4 = () => [false, false, false, false], zero4 = () => [0, 0, 0, 0];
const readyPhase = (s) => ['intro', 'morning', 'argue'].includes(s.phase) || (s.phase === 'scores' && s.step === 'ready');
const waiting = (s) => (LOCK.includes(s.phase) ? SEATS.filter((i) => !s.locked[i]) : s.phase === 'question' ? [s.question.seat] : s.phase !== 'intro' && readyPhase(s) ? SEATS.filter((i) => !s.ready[i]) : []);
const timed = (s, list) => list[Math.min(s.night, list.length) - 1];
function go(s, ctx, phase, step, ms) { s.phase = phase; s.step = step; if (ms) ctx.timer(ms, step && phase !== 'replay' ? phase + ':' + step : phase); } // timer names reach phones too, so a replay beat is not named there

function startNight(s, ctx) {
  const { rng } = ctx, habits = rng.shuffle(HABITS.map((h) => h.id).filter((h) => !s.habits.includes(h)));
  let made; for (const h of habits) { made = generate(s.plan, h, rng); if (made) { s.habit = h; s.habits.push(h); break; } }
  Object.assign(s, { route: made.route, scraps: made.scraps, devices: rng.shuffle(DEVICES).slice(0, 4).map((d) => d.id), traps: none4(), aims: none4(), dithered: off4(), pointed: off4(), facts: none4(), watches: null,
    pins: [], threads: [], shown: 0, clash: false, trailRound: 0, question: null, notes: [], ballots: none4(), result: null, beats: [], beat: -1, locked: off4(), ready: off4(), round: 0, moreUsed: false });
  go(s, ctx, 'nightIntro', 'portrait', MS.portrait); ctx.emit('night', { night: s.night, victim: s.victims[s.night - 1] });
}
function testimony(s, ctx, round) {
  s.round = round; s.locked = off4(); s.drafts = none4();
  go(s, ctx, 'testimony', null, round === 2 ? MS.testimony[2] : timed(s, MS.testimony.slice(0, 2))); ctx.emit('testimony', { round });
}
function board(s, ctx) {
  SEATS.forEach((i) => s.pins.push({ id: `r${s.round}s${i}`, round: s.round, seat: i, ...(s.drafts[i] || { kind: 'none' }) }));
  s.drafts = none4(); s.shown = s.threads.length; s.threads = s.threads.concat(findThreads(s, s.pins).filter((t) => t.round === s.round));
  go(s, ctx, 'board', 'flip', MS.flip); ctx.emit('flip', { round: s.round });
}
function nextThread(s, ctx) {
  const fresh = s.threads.filter((t) => t.round === s.round).length;
  if (s.shown < s.threads.length) { const t = s.threads[s.shown++]; go(s, ctx, 'board', 'threads', fresh > 5 ? MS.threadMany : MS.thread); return ctx.emit('thread', t); }
  if (s.step !== 'banner' && groupClash(s, s.pins, s.threads)) { s.clash = true; go(s, ctx, 'board', 'banner', MS.banner); return ctx.emit('groupClash'); }
  go(s, ctx, 'board', 'hold', MS.hold);
}
function argue(s, ctx) { s.ready = off4(); s.moreUsed = false; go(s, ctx, 'argue', null, MS.argue); ctx.emit('argue', { round: s.round }); }
function replay(s, ctx) {
  s.ballots = s.ballots.map((b) => b || { choice: 'none', seat: null });
  s.beats = makeBeats(s); s.beat = -1;
  const killers = killersOf(s.route, s.traps), lies = SEATS.map((i) => s.pins.filter((p) => p.seat === i && !isTrue(s.route, s.traps, p)).length);
  const framed = SEATS.map((i) => SEATS.filter((j) => s.pins.some((p) => p.seat === i && p.about === j && frames(s, killers, p))));
  s.result = { killers, lies, lines: scoreNight(killers, s.ballots, s.night, framed) };
  s.phase = 'replay'; nextBeat(s, ctx);
}
function nextBeat(s, ctx) {
  const b = s.beats[++s.beat]; if (!b) return scores(s, ctx);
  go(s, ctx, 'replay', b.type, b.ms); const { ms, type, ...data } = b; ctx.emit(type, data);
}
function scores(s, ctx) { // totals change here, once, one plaque at a time
  const { killers, lies, lines } = s.result;
  SEATS.forEach((i) => { s.lies[i] += lies[i]; s.caught[i] += lines[i].code === 'caught' ? 1 : 0; s.missed[i] += s.route[s.traps[i].hour] === s.traps[i].room ? 0 : 1; });
  s.history.push({ night: s.night, victim: victimOf(s).name, killers, route: s.route.slice(), traps: s.traps.map((t) => ({ ...t })), points: lines.map((l) => l.points), reasons: lines.map((l) => l.reason), lies });
  s.order = SEATS.slice().sort((a, b) => lines[a].points - lines[b].points || a - b); s.counted = 0; s.ready = off4();
  countOne(s, ctx);
}
function countOne(s, ctx) {
  const line = s.result.lines[s.order[s.counted++]]; s.totals[line.seat] += line.points;
  go(s, ctx, 'scores', 'count', MS.scoreLine); ctx.emit('scoreLine', { seat: line.seat, points: line.points, total: s.totals[line.seat] });
}
function awardsOf(s) {
  const give = (id, name, why, list) => { const n = Math.max(...list); return n < 1 ? null : { id, name, why, seats: SEATS.filter((i) => list[i] === n), count: n }; };
  return [give('harmless', 'Mostly Harmless', 'Most traps nobody walked into', s.missed), give('bloodhound', 'Bloodhound', 'Most killers caught', s.caught), give('shameless', 'Shameless', 'Most LIE stamps', s.lies)].filter(Boolean);
}
function award(s, ctx) {
  const list = awardsOf(s); s.phase = 'awards';
  if (s.awarded < list.length) { const a = list[s.awarded++]; go(s, ctx, 'awards', a.id, MS.award); return ctx.emit('award', a); }
  go(s, ctx, 'final', null); ctx.clearTimer(); ctx.emit('final', { winners: standings(s.totals, s.lies).winners });
}

// Called when a timer runs out, and at once when everyone needed has answered.
function advance(s, ctx) {
  switch (s.step ? s.phase + ':' + s.step : s.phase) {
    case 'intro': if (s.card < INTRO.length - 1 && !s.ready.every(Boolean)) { s.card++; go(s, ctx, 'intro', null, MS.introCard); return ctx.emit('introCard', { card: s.card }); } return startNight(s, ctx);
    case 'nightIntro:portrait': go(s, ctx, 'nightIntro', 'doors', MS.doors); return ctx.emit('doors');
    case 'nightIntro:doors': s.locked = off4(); go(s, ctx, 'setTrap', null, timed(s, MS.setTrap)); return ctx.emit('setTrap');
    case 'setTrap':
      SEATS.forEach((i) => { if (s.traps[i]) return; const m = s.scraps[i].smudged; s.pointed[i] = !!s.aims[i]; s.traps[i] = s.aims[i] || { hour: m.hour, room: ctx.rng.pick(m.rooms) }; s.dithered[i] = true; });
      Object.assign(s, dealFacts(s.route, s.traps, ctx.rng)); s.aims = none4(); s.ready = off4();
      go(s, ctx, 'morning', null, timed(s, MS.morning)); return ctx.emit('morning', { victim: victimOf(s).id });
    case 'morning': return testimony(s, ctx, 1);
    case 'testimony': return board(s, ctx);
    case 'board:flip': s.trailRound = s.round; s.clash = false; go(s, ctx, 'board', 'trail', MS.trail); return ctx.emit('trail', { links: trail(s, s.pins) });
    case 'board:trail': case 'board:threads': case 'board:banner': return nextThread(s, ctx);
    case 'board:hold':
      if (s.round === 2) return argue(s, ctx);
      s.question = chooseQuestion(s, ctx.rng); s.asked[s.question.seat]++; go(s, ctx, 'question', null, MS.question); return ctx.emit('question', { seat: s.question.seat });
    case 'question': return argue(s, ctx);
    case 'argue': if (s.round === 1) return testimony(s, ctx, 2); s.locked = off4(); go(s, ctx, 'ballot', null, MS.ballot); return ctx.emit('ballot');
    case 'ballot': return replay(s, ctx);
    case 'scores:count': if (s.counted < 4) return countOne(s, ctx); go(s, ctx, 'scores', 'ready', MS.scoresReady); return ctx.emit('scoresReady');
    case 'scores:ready': if (s.night < NIGHTS) { s.night++; return startNight(s, ctx); } s.awarded = 0; return award(s, ctx);
    default: if (s.phase === 'replay') return nextBeat(s, ctx); if (s.phase === 'awards') return award(s, ctx);
  }
}

const isHour = (h) => Number.isInteger(h) && h >= 1 && h <= 5, isSeat = (x) => SEATS.includes(x), LATE = 'Not now. Look up at the mansion.';
const onScraps = (s, seat, hour, room) => ['torn', 'smudged'].some((k) => s.scraps[seat][k].hour === hour && s.scraps[seat][k].rooms.includes(room));
function act(s, seat, a, ctx) {
  if (seat === -1) {
    if (a.type !== 'moreTime') return 'The table cannot do that.';
    if (s.phase !== 'argue') return 'There is only more time to give while people argue.';
    if (s.moreUsed) return 'You have already had more time.';
    s.moreUsed = true; ctx.timer((ctx.timeLeft() || 0) + MS.more, 'argue'); return ctx.emit('moreTime');
  }
  if (!isSeat(seat)) return 'You are not one of the family.';
  const closed = (phase) => (s.phase !== phase ? LATE : s.locked[seat] ? 'You are already locked in.' : null);
  const lock = () => { s.locked[seat] = true; ctx.emit('lock', { seat }); if (s.locked.every(Boolean)) advance(s, ctx); };
  switch (a.type) {
    case 'aim': case 'setTrap': {
      const no = closed('setTrap'); if (no) return no;
      if (!isHour(a.hour) || typeof a.room !== 'string' || !onScraps(s, seat, a.hour, a.room)) return 'Choose one of the five places on your scraps.';
      if (a.type === 'aim') { s.aims[seat] = { hour: a.hour, room: a.room }; return; }
      s.traps[seat] = { hour: a.hour, room: a.room }; return lock();
    }
    case 'ready': {
      if (!readyPhase(s)) return LATE;
      if (typeof a.on !== 'boolean') return 'That was not a valid move.';
      if (s.ready[seat] === a.on) return;
      s.ready[seat] = a.on; ctx.emit('ready', { seat, on: a.on }); if (s.ready.every(Boolean)) advance(s, ctx); return;
    }
    case 'testify': {
      const no = closed('testimony'); if (no) return no;
      if (a.kind !== 'route' && a.kind !== 'trap') return 'Say where the victim was, or whose trap was where.';
      if (!isHour(a.hour)) return 'Choose an hour from 10pm to 2am.';
      if (typeof a.room !== 'string' || !ROOM_IDS.includes(a.room)) return 'Choose one of the eight rooms.';
      if (a.kind === 'trap' && !isSeat(a.about)) return 'Choose whose trap it was.';
      s.drafts[seat] = a.kind === 'trap' ? { kind: 'trap', about: a.about, hour: a.hour, room: a.room } : { kind: 'route', hour: a.hour, room: a.room }; return lock();
    }
    case 'answered': if (s.phase !== 'question') return LATE; if (s.question.seat !== seat) return 'Nobody asked you. Yet.'; return advance(s, ctx);
    case 'note': {
      if (s.night === 1) return 'Sealed notes start on the second night.';
      if (s.phase !== 'argue') return 'Sealed notes can only be sent while people argue.';
      if (s.notes.some((n) => n.from === seat)) return 'Your seal is used.';
      if (!Number.isInteger(a.fact) || a.fact < 0 || a.fact > 2) return 'Choose one of your three morning facts.';
      if (!isSeat(a.to) || a.to === seat) return 'Choose one of your rivals.';
      s.notes.push({ from: seat, to: a.to, fact: a.fact, round: s.round, opened: false }); return ctx.emit('note', { from: seat, to: a.to });
    }
    case 'openNote': { const n = ['replay', 'scores', 'awards', 'final'].includes(s.phase) ? null : s.notes.find((x) => x.to === seat && x.from === a.from); if (!n) return 'There is no such note.'; n.opened = true; return; }
    case 'ballot': {
      const no = closed('ballot'); if (no) return no;
      if (a.choice === 'accuse') { if (!isSeat(a.seat) || a.seat === seat) return 'Accuse one of your three rivals.'; }
      else if (a.choice === 'confess') { if (s.night === 1) return 'Nobody confesses on the first night.'; } else if (a.choice !== 'natural') return 'Choose one ballot.';
      s.ballots[seat] = { choice: a.choice, seat: a.choice === 'accuse' ? a.seat : null }; return lock();
    }
    default: return 'You cannot do that.';
  }
}

// ---------- views ----------
const houseView = (s) => ({ plan: s.plan + 1, rooms: ROOMS, doors: DOORS.map((id) => { const [a, b] = id.split('-'); return { id, a, b, open: !PLANS[s.plan].includes(id), kind: ROOM[a].floor === ROOM[b].floor ? 'door' : 'stairs' }; }),
  hours: HOUR_NAMES.map((name, i) => ({ hour: i, name, strikes: STRIKES[i] })) });
const habitView = (s) => (s.habit ? { id: s.habit, text: say(s, HABITS.find((h) => h.id === s.habit).text) } : null);
const pinView = (s, p) => ({ id: p.id, round: p.round, seat: p.seat, kind: p.kind, about: p.about ?? null, hour: p.hour ?? null, room: p.room ?? null, text: sentence(s, p, p.seat) });
const started = (s) => s.phase !== 'intro' && s.phase !== 'nightIntro';
const HINT = 'To catch a killer, find a trap that was in the same room as the victim at the same hour. Then check no earlier trap got there first.';
function titles(s) {
  const v = victimOf(s), q = s.question;
  switch (s.phase) {
    case 'intro': return ['The family gathers', INTRO[s.card]];
    case 'nightIntro': return [`Night ${s.night} of ${NIGHTS}: ${v.name}`, s.step === 'portrait' ? v.insult : habitView(s).text];
    case 'setTrap': return ['Set your traps', say(s, '{Name} is still at the pudding. {He} sets off at 9pm.')];
    case 'morning': return [`${v.name} found dead`, 'Where? When? Whose trap? Between the four of you, you know everything.'];
    case 'testimony': return [s.round === 1 ? 'First statements' : 'Second statements', 'Pin up one statement each. It may even be true.'];
    case 'board': return ['The testimony board', { flip: 'Four statements. Read them out loud.', trail: 'If it were all true, this was the walk.', threads: 'Red threads: these cannot both be true.', banner: 'These cannot all be true.', hold: s.threads.length || s.clash ? 'Somebody here is lying.' : 'No contradictions. How suspicious.' }[s.step]];
    case 'question': return ['One question', q.text];
    case 'argue': return [s.round === 1 ? 'Argue' : 'Last arguments', s.round === 1 ? 'Accuse, bargain, deny. One more statement follows.' : 'Your last chance to talk before the vote.'];
    case 'ballot': return ['The vote', 'Who did it? It may be you.'];
    case 'replay': return ['What really happened', s.beats[s.beat].caption || (s.step === 'kill' ? s.beats[s.beat].devices.map((d) => `The ${d.name}!`).join(' ') : '') || { ballots: 'The ballots are opened.', dark: 'Lights out. Back to 9pm.', truth: 'The true walk, in gold.', stamp: 'And who told the truth?', rest: 'Well. Now you know.', rise: say(s, '{He} would like a word.') }[s.step] || (s.step === 'walk' ? `${cap(HOUR_NAMES[s.beats[s.beat].hour])}. The ${ROOM[s.beats[s.beat].to].name}.` : '')];
    case 'scores': return [`Night ${s.night}: the reckoning`, s.night === NIGHTS ? 'Everything counts double tonight.' : 'Points for hiding well, and for hunting well.'];
    case 'awards': return ['The reading of the will', 'First, some honours.'];
    default: return ['The mansion has an owner', 'Do mind the chandelier.'];
  }
}
const MOST_BEATS = 16; // without stamps, for four separate traps and a kill. The true number would give away the ending, so it waits for the ghost
function replayView(s) {
  if (s.phase !== 'replay') return null;
  const past = s.beats.slice(0, s.beat + 1), is = (...t) => past.filter((b) => t.includes(b.type)), clean = ({ ms, ...b }) => b, walks = is('walk'), last = walks[walks.length - 1], dead = is('kill', 'natural').length > 0;
  return { beat: clean(s.beats[s.beat]), index: s.beat, count: is('point', 'shake').length ? s.beats.length : MOST_BEATS + s.beats.filter((b) => b.type === 'stamp').length, ballots: SEATS.map((i) => ({ from: i, choice: s.ballots[i].choice, to: s.ballots[i].seat })),
    hour: last ? last.hour : 0, room: last ? last.to : 'dining', walked: ['dining', ...walks.map((b) => b.to)], ghost: dead,
    sprung: is('trap', 'kill').map((b) => ({ hour: b.hour, room: b.room, seats: b.seats, devices: b.devices, result: b.type === 'kill' ? 'kill' : b.result })),
    killers: is('point', 'shake').length ? s.result.killers : null, route: is('truth').length ? s.route : null, stamps: is('stamp').map((b) => ({ pin: b.pin, seat: b.seat, verdict: b.verdict })) };
}
function finalView(s) {
  if (s.phase !== 'awards' && s.phase !== 'final') return null;
  const end = s.phase === 'final', st = standings(s.totals, s.lies);
  return { totals: s.totals, lies: s.lies, awards: awardsOf(s).slice(0, s.awarded), winners: end ? st.winners : null, tied: end ? st.tied : null, tieBreak: end ? st.tieBreak : null,
    order: end ? SEATS.slice().sort((a, b) => st.winners.includes(b) - st.winners.includes(a) || s.totals[b] - s.totals[a] || s.lies[a] - s.lies[b] || a - b) : null };
}
const boardOn = (s) => s.pins.length > 0 && !['awards', 'final'].includes(s.phase);
const scoresView = (s) => (s.phase !== 'scores' ? null : { times: s.night === NIGHTS ? 2 : 1, killers: s.result.killers, lines: s.order.slice(0, s.counted).map((i) => ({ ...s.result.lines[i], total: s.totals[i], lies: s.result.lies[i] })) });
const headerOf = (s) => { const [title, line] = titles(s), v = victimOf(s); return { night: s.night, nights: NIGHTS, double: s.night === NIGHTS, round: s.round, title, line, house: houseView(s), victim: s.phase === 'intro' ? null : v, habit: s.phase === 'intro' ? null : habitView(s) }; };

function table(s) {
  const drawn = s.pins.filter((p) => p.round <= s.trailRound), on = boardOn(s);
  return {
    phase: s.phase, step: s.step, waiting: waiting(s), ...headerOf(s),
    players: SEATS.map((i) => ({ seat: i, score: s.totals[i], lies: s.lies[i], done: LOCK.includes(s.phase) ? s.locked[i] : readyPhase(s) ? s.ready[i] : null })),
    intro: s.phase === 'intro' ? { card: s.card, cards: INTRO } : null,
    news: s.phase !== 'nightIntro' ? null : s.night === 2 ? 'New tonight: sealed notes and confessions' : s.night === 3 ? 'All points count double' : null,
    paper: s.phase === 'morning' ? { headline: `${victimOf(s).name.toUpperCase()} FOUND DEAD`, line: 'Family says how sad.', call: 'Where? When? Whose trap? Between the four of you, you know everything.', hint: s.night === 1 ? HINT : null } : null,
    board: on ? { pins: s.pins.map((p) => pinView(s, p)), claims: routeClaims(drawn), trapClaims: trapClaims(drawn), trail: trail(s, drawn), threads: s.threads.slice(0, s.shown), fresh: s.phase === 'board' ? s.round : null, clash: s.clash } : null,
    question: s.phase === 'question' ? s.question : null,
    notes: started(s) ? s.notes.map((n) => ({ from: n.from, to: n.to, round: n.round })) : [],
    moreTime: s.phase === 'argue' ? !s.moreUsed : null,
    replay: replayView(s), scores: scoresView(s), history: s.phase === 'scores' && s.step === 'count' ? s.history.slice(0, -1) : s.history, final: finalView(s),
  };
}

const factView = (s, f, i) => ({ fact: i, kind: f.kind, about: f.about ?? null, hour: f.hour, room: f.room, text: sentence(s, f, -1) });
function diary(s, seat) {
  const known = {}, traps = [], secret = s.facts[seat] ? s.facts[seat].map((f) => [f, null]).concat(s.notes.filter((n) => n.to === seat && n.opened).map((n) => [s.facts[n.from][n.fact], n.from])) : [];
  if (s.traps[seat]) traps.push({ seat, ...s.traps[seat], from: null });
  for (const [f, from] of secret) { if (f.kind === 'route') { if (!known[f.hour]) known[f.hour] = { room: f.room, from }; } else if (!traps.some((t) => t.seat === f.about)) traps.push({ seat: f.about, hour: f.hour, room: f.room, from }); }
  const { torn, smudged } = s.scraps[seat];
  return HOUR_NAMES.map((_, h) => {
    const k = h === 0 ? { room: 'dining', from: null } : known[h], scrap = torn.hour === h ? torn : smudged.hour === h ? smudged : null;
    return { hour: h, status: k ? 'certain' : scrap ? 'maybe' : 'unknown', rooms: k ? [k.room] : scrap ? scrap.rooms : [], source: k ? (h === 0 ? 'public' : k.from == null ? 'fact' : 'note') : scrap ? (scrap === torn ? 'torn' : 'smudged') : null, from: k ? k.from : null,
      traps: traps.filter((t) => t.hour === h).map((t) => ({ seat: t.seat, room: t.room, mine: t.seat === seat, from: t.from })) };
  });
}
function ballotOptions(s, seat) { // same: this phone knows that rival's trap for certain, and it is the same room and hour as its own. If they did it, so did you, and a killer's vote earns nothing
  const x = s.night === NIGHTS ? 2 : 1, mine = s.traps[seat], opt = (choice, to, right, wrong, same = false) => ({ choice, seat: to, right: right * x, wrong: wrong * x, same });
  const known = [...s.facts[seat], ...s.notes.filter((n) => n.to === seat && n.opened).map((n) => s.facts[n.from][n.fact])], twin = (i) => known.some((f) => f.kind === 'trap' && f.about === i && f.hour === mine.hour && f.room === mine.room);
  return [...SEATS.filter((i) => i !== seat).map((i) => (twin(i) ? opt('accuse', i, 0, -1, true) : opt('accuse', i, 3, -1))), opt('natural', null, 3, 0), ...(s.night > 1 ? [opt('confess', null, 2, -2)] : [])];
}
function phone(s, seat) {
  const night = started(s) && !['awards', 'final'].includes(s.phase), secret = night && s.phase !== 'scores', trap = secret ? s.traps[seat] : null, x = s.night === NIGHTS ? 2 : 1, facts = secret && s.facts[seat], end = s.phase === 'final';
  const counted = s.phase === 'scores' && s.step === 'ready', line = counted ? s.result.lines[seat] : null, st = end ? standings(s.totals, s.lies) : null;
  const total = s.phase === 'scores' && !counted ? s.totals[seat] - (s.order.indexOf(seat) < s.counted ? s.result.lines[seat].points : 0) : s.totals[seat];
  return {
    phase: s.phase, step: s.phase === 'replay' ? null : s.step, yourMove: waiting(s).includes(seat), ...headerOf(s), ...(s.phase === 'replay' ? { line: 'Look at the mansion.' } : {}), you: seat, score: total,
    canReady: readyPhase(s), ready: readyPhase(s) ? s.ready[seat] : null, locked: LOCK.includes(s.phase) ? s.locked[seat] : null,
    scraps: secret ? s.scraps[seat] : null, device: secret ? DEVICES.find((d) => d.id === s.devices[seat]) : null, aim: s.phase === 'setTrap' && !trap ? s.aims[seat] : null,
    trap: trap || null, trapLine: trap ? say(s, `Your trap: ${place(trap)}. You are the killer if {he} was there then and no earlier trap caught {him}.`) : null, dithered: secret && s.phase !== 'setTrap' ? s.dithered[seat] : false,
    ditherLine: secret && s.phase !== 'setTrap' && s.dithered[seat] ? (s.pointed[seat] ? 'You dithered, so the butler set it where you were pointing.' : 'You dithered, so the butler set it for you.') : null,
    facts: facts ? facts.map((f, i) => factView(s, f, i)) : null, watchHint: s.phase === 'morning' && s.night === 1 ? 'Someone knows your trap. It is not the person you are watching.' : null,
    diary: secret ? diary(s, seat) : null, pins: secret ? s.pins.filter((p) => !(s.phase === 'board' && s.step === 'flip' && p.round === s.round)).map((p) => pinView(s, p)) : [], // new cards turn over on the table first
    statement: s.phase === 'board' && s.step === 'flip' ? (({ kind, about = null, hour = null, room = null, text }) => ({ kind, about, hour, room, text }))(pinView(s, s.pins.find((p) => p.seat === seat && p.round === s.round))) // your own card, to read aloud while it turns over
      : s.phase === 'testimony' && s.drafts[seat] ? { kind: s.drafts[seat].kind, about: s.drafts[seat].about ?? null, hour: s.drafts[seat].hour, room: s.drafts[seat].room, text: sentence(s, s.drafts[seat], seat) } : null,
    question: s.phase === 'question' ? s.question : null,
    notes: secret ? s.notes.filter((n) => n.to === seat).map((n) => ({ from: n.from, round: n.round, opened: n.opened, text: sentence(s, s.facts[n.from][n.fact], -1), ...(({ kind, about = null, hour, room }) => ({ kind, about, hour, room }))(s.facts[n.from][n.fact]) })) : [],
    canNote: s.phase === 'argue' && s.night > 1 && !s.notes.some((n) => n.from === seat), noteSent: secret ? s.notes.filter((n) => n.from === seat).map((n) => ({ to: n.to, fact: n.fact }))[0] || null : null,
    ballot: s.phase === 'ballot' ? s.ballots[seat] : null, ballotOptions: s.phase === 'ballot' ? ballotOptions(s, seat) : null, ifKiller: s.phase === 'ballot' ? { nobody: 5 * x, one: 2 * x, more: 0 } : null,
    result: line ? { points: line.points, base: line.base, times: line.times, reason: line.reason, code: line.code, framed: line.framed, fine: line.fine, killer: line.killer, killers: s.result.killers, accused: line.accused, accusers: line.accusers, total: s.totals[seat], lies: s.result.lies[seat] } : null,
    final: end ? { place: st.winners.includes(seat) ? 1 : 1 + SEATS.filter((i) => i !== seat && (st.winners.includes(i) || s.totals[i] > s.totals[seat])).length, winner: st.winners.includes(seat), shared: st.winners.length > 1 && st.winners.includes(seat), total: s.totals[seat], lies: s.lies[seat], awards: awardsOf(s).filter((a) => a.seats.includes(seat)).map((a) => a.name) } : null,
  };
}

// ---------- robots: they see only their own phone ----------
function beliefs(v) { // how likely each player is to be the killer, from what this phone knows and what has been said
  const plan = v.house.plan - 1, me = v.you, sure = [...v.facts, ...v.notes], known = none4(), said = SEATS.map(() => []);
  known[me] = v.trap; sure.filter((f) => f.kind === 'trap').forEach((f) => { known[f.about] = f; });
  v.pins.forEach((p) => { if (p.kind === 'trap' && p.seat !== me && p.seat !== p.about) said[p.about].push(p); });
  const fits = (r) => ['torn', 'smudged'].every((k) => v.scraps[k].rooms.includes(r[v.scraps[k].hour])) && sure.every((f) => f.kind !== 'route' || r[f.hour] === f.room);
  const kill = zero4(); let natural = 0, sum = 0;
  for (const r of legal(plan, v.habit.id).routes) {
    if (!fits(r)) continue;
    let w = 1, alive = 1; v.pins.forEach((p) => { if (p.kind === 'route' && p.seat !== me) w *= r[p.hour] === p.room ? 2.5 : 1; });
    for (const h of HOURS) {
      const p = SEATS.map((i) => { const hits = (t) => t.hour === h && r[h] === t.room; return known[i] ? +hits(known[i]) : said[i].length ? 0.55 * said[i].filter(hits).length / said[i].length + 0.05 : 0.09; });
      p.forEach((x, i) => { kill[i] += w * alive * x; }); alive *= p.reduce((a, x) => a * (1 - x), 1);
    }
    natural += w * alive; sum += w;
  }
  return { kill: kill.map((x) => x / sum), natural: natural / sum };
}
function botStatement(v, rng) {
  const me = v.you, mine = v.pins.filter((p) => p.seat === me), fresh = (x) => !mine.some((p) => p.kind === x.kind && p.hour === x.hour && p.room === x.room && p.about === (x.about ?? null));
  const b = beliefs(v), say3 = (f) => ({ type: 'testify', kind: f.kind, hour: f.hour, room: f.room, ...(f.kind === 'trap' ? { about: f.about } : {}) }), guilty = b.kill[me] > 0.5;
  if (rng.chance(guilty ? 0.8 : 0.38)) { // a lie that fits the map, and the liar's own earlier pin where possible
    const plan = v.house.plan - 1, routes = legal(plan, v.habit.id).routes, own = mine.filter((p) => p.kind === 'route'), ok = routes.filter((r) => own.every((p) => r[p.hour] === p.room)), r = rng.pick(ok.length ? ok : routes);
    if (rng.chance(0.55)) { const h = guilty ? v.trap.hour : rng.pick(HOURS); if (!(guilty && r[h] === v.trap.room) && fresh({ kind: 'route', hour: h, room: r[h] })) return { type: 'testify', kind: 'route', hour: h, room: r[h] }; }
    const about = rng.pick(SEATS.filter((i) => i !== me)), h = rng.pick(HOURS);
    if (!mine.some((p) => p.kind === 'trap' && p.about === about)) return { type: 'testify', kind: 'trap', about, hour: h, room: r[h] };
  }
  const truths = v.facts.filter(fresh), trap = truths.find((f) => f.kind === 'trap');
  const quiet = truths.filter((f) => f.kind === 'route'); // knowing the killer is worth more when nobody else does
  return say3(trap && b.kill[trap.about] > 0.35 && rng.chance(0.5) ? trap : rng.pick(quiet.length ? quiet : truths.length ? truths : v.facts));
}
function botBallot(v, rng) {
  const b = beliefs(v), me = v.you, heat = v.pins.filter((p) => p.kind === 'trap' && p.about === me && p.hour === v.trap.hour && p.room === v.trap.room).length, hide = Math.max(0.3, 2.9 - 1.6 * heat);
  const worth = (o) => (o.choice === 'confess' ? 2 * b.kill[me] - 2 * (1 - b.kill[me]) : b.kill[me] * hide + (o.choice === 'natural' ? 3 * b.natural : (o.same ? 0 : 3 * b.kill[o.seat]) - Math.max(0, 1 - b.kill[me] - b.kill[o.seat]))) + rng.int(100) / 60;
  const o = v.ballotOptions.map((x) => [worth(x), x]).sort((a, c) => c[0] - a[0])[0][1];
  return o.choice === 'accuse' ? { type: 'ballot', choice: 'accuse', seat: o.seat } : { type: 'ballot', choice: o.choice };
}
function bot(v, seat, rng) {
  const sealed = v.notes.find((n) => !n.opened); if (sealed && v.phase !== 'replay') return { type: 'openNote', from: sealed.from };
  if (v.phase === 'setTrap' && v.yourMove) { const k = rng.chance(0.7) ? 'smudged' : 'torn'; return { type: 'setTrap', hour: v.scraps[k].hour, room: rng.pick(v.scraps[k].rooms) }; }
  if (v.phase === 'testimony' && v.yourMove) return botStatement(v, rng);
  if (v.phase === 'question' && v.yourMove) return { type: 'answered' };
  if (v.phase === 'ballot' && v.yourMove) return botBallot(v, rng);
  if (v.canNote && !v.ready && rng.chance(0.15)) { // share a fact with somebody it does not accuse
    const f = rng.pick(v.facts); return { type: 'note', fact: f.fact, to: rng.pick(SEATS.filter((i) => i !== seat && i !== f.about)) };
  }
  if (v.canReady && !v.ready) return { type: 'ready', on: true };
  return null;
}

const names = (s, seats) => { const n = seats.map((i) => s.names[i]); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; }; // a name may itself contain a comma
module.exports = {
  init(ctx) {
    const s = { phase: 'intro', step: null, names: ctx.players.map((p) => p.name), plan: ctx.rng.int(PLANS.length), victims: [...ctx.rng.shuffle(VICTIMS.slice(0, 8)).slice(0, 2).map((v) => v.id), 'reggie'], habits: [], habit: null,
      night: 1, round: 0, card: 0, totals: zero4(), lies: zero4(), caught: zero4(), missed: zero4(), asked: zero4(), history: [], ready: off4(), locked: off4(), traps: none4(), aims: none4(), drafts: none4(), pins: [], threads: [], notes: [],
      shown: 0, trailRound: 0, clash: false, question: null, moreUsed: false, awarded: 0, order: [], counted: 0 };
    ctx.timer(MS.introCard, 'intro'); ctx.emit('introCard', { card: 0 });
    return s;
  },
  action: act,
  timeout: (s, name, ctx) => { advance(s, ctx); },
  table, phone, bot,
  over(s) {
    if (s.phase !== 'final') return null;
    const { winners, tieBreak } = standings(s.totals, s.lies), order = finalView(s).order, detail = order.map((i) => `${s.names[i]} ${s.totals[i]}`).join(', ');
    return { headline: `${names(s, winners)} ${winners.length > 1 ? 'share' : 'inherits'} the mansion`, detail: tieBreak === 'lies' ? `${detail}. A tie, ${winners.length > 1 ? 'narrowed' : 'settled'} by who told fewer lies. The butler was counting.` : detail, winners };
  },
  rules: { ROOMS, ROOM_IDS, DOORS, PLANS, HABITS, VICTIMS, MS, SEATS, HOURS, legal, neighbours, generate, dealFacts, killersOf, findThreads, groupClash, trail, chooseQuestion, scoreNight, standings, makeBeats, isTrue, sentence, awardsOf, advance },
};
