'use strict';
// Half a Horse: all rules. See VIEWS.md for the exact shape of every view, action and event.

const HOW_TO_PLAY = require('./meta.json').howToPlay;

const CONFIG = {
  SCENES: 8, START_SEAMS: [4, 5, 5, 6, 6, 7], SEAM_MIN: 3, SEAM_MAX: 8,
  WEAR_ON_HOLD: 2, SEAM_AFTER_RIP: 7, REST_GAIN: 1, STRUT_MIN: 1, STRUT_MAX: 5, NO_MUMBLING_MIN: 2,
  TOP_BILLING: 2, STAR_VEHICLE_BILLING: 4, START_TOMATOES: 1, MAX_TOMATOES: 2, ALONE_TOMATOES: 1,
  TOMATO_DAMAGE: 2, OVERRIPE_DAMAGE: 3, TOMATO_APPLAUSE: 2, DAMP: -1, STARCH: 2, PITY: 2, BENEFIT: 2, PET: 3,
  ROYAL_MULTIPLIER: 2, LOVE_MULTIPLIER: 2, CRITICS_FAME_MULTIPLIER: 2, FAME_FIRST: 6, FAME_SECOND: 3, PATRON: 5,
  HAGGLE_SECONDS: 45, MORE_TIME_SECONDS: 30, MORE_TIME_VOTES: 2, SCENE_CARD_SECONDS: 6, TALLY_SECONDS: 20,
  INTRO_SECONDS: 240, SAFETY_SECONDS: 240, MOTH_DAMAGE: 1,
};
const C = CONFIG;
const SEATS = [0, 1, 2, 3];
const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const BEASTS = ['horse', 'camel', 'cow', 'ostrich', 'crocodile', 'moose']; // the fixed listing order
const NAMES = ['Horse', 'Camel', 'Cow', 'Ostrich', 'Crocodile', 'Moose'];
const HATS = ['top hat', 'bonnet', 'bowler', 'beret'];
const TWISTS = {
  royal: ['Royal Visit', 'The Queen is watching. Your strut scores double.'],
  damp: ['Damp Costumes', 'It rained in the wardrobe. Every seam is 1 weaker this scene.'],
  love: ['Love Scene', 'If both halves strut the same number, it scores double.'],
  union: ['Union Rules', "The menders are on strike. Even last scene's costumes can be used again."],
  silent: ['Silent Film', 'No talking until the curtain rises. Gestures only. Notes still go out.'],
  star: ['Star Vehicle', `Top Billing pays ${C.STAR_VEHICLE_BILLING} each instead of ${C.TOP_BILLING}.`],
  critics: ["Critics' Night", 'Costumes that hold gain double fame. Fame pays at the end.'],
  starch: ['Extra Starch', 'Every seam is 2 stronger this scene.'],
  overripe: ['Overripe Tomatoes', 'Each tomato weakens a seam by 3 instead of 2.'],
  fruit: ['Free Fruit', 'Everyone picks up a tomato now. You can have 2 at most.'],
  pity: ['Pity the Fool', 'Alone on stage? Score 2, and still pick up your tomato.'],
  benefit: ['Benefit Night', 'Whoever has the least applause now scores 2 extra if their beast holds.'],
  mumbling: ['No Mumbling', 'No struts of 1 this scene. No seam goes below 4.'],
  pet: ["Director's Pet", null],
};
const petText = (who) => `The director adores ${who}. If it holds, each half scores ${C.PET} extra.`;
const DIRECTIONS = ['Promise something you may regret.', 'Somebody here wants your rear end.', 'Remember who left you alone last time.', 'Ask for 4. Settle for 3. Take 5.', 'A generous offer is still an offer from them.', 'Leave some slack. People have fruit.', 'Trust is just rehearsal.', 'Last chance to be reasonable.'];
const LONE = ['The understudy is also missing.', 'A brave solo.', 'Half the budget, half the {beast}.', 'The audience looks for the rest.', 'Nobody told the back.'];
const RIP = ['Artistic differences.', 'Two stars, one costume.', 'The seam had a point.', 'Somebody said three.'];
const HOLD = ['Almost convincing.', 'One animal, more or less.', 'The critics blinked first.', 'Teamwork, suspiciously.'];
const SCUFFLE = 'A short scuffle over who gets the head.';
const SILENT_SIGN = 'SHH. Gestures only until the curtain rises.';
const HONOURS = [
  ['poison', 'Poison Pen', 'Named one beast in a note, then climbed into another'], ['rear', 'Golden Rear', 'Most often the back end'],
  ['alone', 'Solo Artiste', 'Most often alone on stage'], ['ripped', 'Seam Ripper', 'Most costumes burst from the inside'],
  ['marksman', 'Fruit Marksman', 'Most tomatoes on beasts that ripped'], ['strutted', 'Show-off', 'Most strutting, wise or not'],
];

const sec = (n) => n * 1000;
const partnerOf = (s, b, seat) => { const [x, y] = s.beasts[b].owners; return x === seat ? y : x; };
const owns = (s, b, seat) => s.beasts[b].owners.includes(seat);
const strutMin = (s) => (s.twist === 'mumbling' ? C.NO_MUMBLING_MIN : C.STRUT_MIN);
const damage = (s) => (s.twist === 'overripe' ? C.OVERRIPE_DAMAGE : C.TOMATO_DAMAGE);
const twistSeam = (s) => (s.twist === 'damp' ? C.DAMP : s.twist === 'starch' ? C.STARCH : 0);
// The floor is two of the smallest struts (1 + 1, or 2 + 2 with No Mumbling), so a careful pair always holds. hidden: moth and tomatoes
const tonight = (s, b, hidden = 0) => Math.max(2 * strutMin(s), s.beasts[b].seam + twistSeam(s) - hidden);
// Whatever was whole last scene, held or ripped, is being mended: nobody may use it now (Union Rules: the menders strike).
// At most two costumes, and they share no owner, so everybody always has two of their three left.
const toMend = (s) => (s.twist === 'union' || !s.history.length ? [] : s.history[s.history.length - 1].pairs.map((p) => BEASTS.indexOf(p.beast)));
const most = (list) => Math.max(...list);

// ---------- scenes ----------
function startScene(s, n, ctx) {
  Object.assign(s, { phase: 'scene', scene: n, twist: s.twists[n - 1], pet: null, benefit: [], moth: null, notes: [null, null, null, null], orders: [null, null, null, null], show: null, last: null });
  s.mending = toMend(s); const inUse = [0, 1, 2, 3, 4, 5].filter((b) => !s.mending.includes(b)); // neither the Pet nor the moth may land on a costume nobody can wear
  if (s.twist === 'fruit') s.players.forEach((p) => { p.tomatoes = Math.min(C.MAX_TOMATOES, p.tomatoes + 1); });
  if (s.twist === 'pet') { const low = Math.min(...inUse.map((b) => s.beasts[b].fame)); s.pet = ctx.rng.pick(inUse.filter((b) => s.beasts[b].fame === low)); }
  if (s.twist === 'benefit') { const low = Math.min(...s.players.map((p) => p.applause)); s.benefit = SEATS.filter((i) => s.players[i].applause === low); }
  if (s.moths && n > 1) { const beast = ctx.rng.pick(inUse); s.moth = { beast, seat: ctx.rng.pick(SEATS.filter((i) => !owns(s, beast, i))) }; }
  ctx.emit('scene', { scene: n, twist: s.twist || 'opening' });
  ctx.timer(sec(C.SCENE_CARD_SECONDS), 'haggle');
}
function startHaggle(s, ctx) {
  Object.assign(s, { phase: 'haggle', done: [false, false, false, false], moreVotes: [] });
  ctx.emit('haggle', { silent: s.twist === 'silent' }); ctx.timer(sec(C.HAGGLE_SECONDS), 'candle');
}
function startNotes(s, ctx, why) { s.phase = 'notes'; ctx.emit('bell', { why }); ctx.timer(sec(C.SAFETY_SECONDS), 'notes'); }
function startOrders(s, ctx) { s.phase = 'orders'; ctx.emit('delivered', null); ctx.timer(sec(C.SAFETY_SECONDS), 'orders'); }

// ---------- resolution, in the order the rules give ----------
function resolve(s, ctx) {
  const orders = s.orders, T = s.twist;
  const res = { beats: [], gains: [], beasts: [], players: [], record: null };
  const chips = [[], [], [], []], fruit = s.players.map((p) => p.tomatoes);
  const chosen = BEASTS.map((_, b) => SEATS.filter((i) => orders[i].beast === b));
  // 1: tomatoes leave hands
  const throws = SEATS.filter((i) => orders[i].tomato != null).map((seat) => { fruit[seat]--; const b = orders[seat].tomato; return { seat, b, hit: chosen[b].length === 2 }; });
  // 2 to 4: seams, seam test, head and rear
  const acts = [];
  chosen.forEach((seats, b) => {
    if (seats.length !== 2) return;
    const [x, y] = seats, sx = orders[x].strut, sy = orders[y].strut, coin = sx === sy;
    const head = coin ? (ctx.rng.chance(0.5) ? x : y) : sx > sy ? x : y, rear = head === x ? y : x; // rng.chance is used for this coin only
    const moth = s.moth && s.moth.beast === b ? C.MOTH_DAMAGE : 0, hits = throws.filter((t) => t.b === b).length;
    const before = tonight(s, b, moth), seam = tonight(s, b, moth + hits * damage(s)), total = sx + sy;
    acts.push({ b, head, rear, coin, moth, hits, before, seam, total, holds: total <= seam });
  });
  // 5 to 7: struts, Top Billing, twist bonuses
  const held = acts.filter((a) => a.holds), top = held.length ? most(held.map((a) => a.total)) : 0, best = held.filter((a) => a.total === top);
  const star = best.length === 1 ? best[0] : null, billing = T === 'star' ? C.STAR_VEHICLE_BILLING : C.TOP_BILLING;
  const chip = (seat, kind, points, text) => chips[seat].push({ kind, points, label: `+${points} ${text}` });
  for (const a of held) for (const i of [a.head, a.rear]) {
    const st = orders[i].strut;
    chip(i, 'strut', st, 'strut');
    if (T === 'royal') chip(i, 'royal', st * (C.ROYAL_MULTIPLIER - 1), 'Royal Visit');
    if (T === 'love' && a.coin) chip(i, 'love', st * (C.LOVE_MULTIPLIER - 1), 'Love Scene');
    if (a === star) chip(i, 'billing', billing, 'Top Billing');
    if (T === 'pet' && s.pet === a.b) chip(i, 'pet', C.PET, "Director's Pet");
    if (T === 'benefit' && s.benefit.includes(i)) chip(i, 'benefit', C.BENEFIT, 'Benefit Night');
  }
  // 8: tomato applause
  const good = throws.filter((t) => t.hit && !acts.find((a) => a.b === t.b).holds);
  good.forEach((t) => chip(t.seat, 'tomato', C.TOMATO_APPLAUSE, 'tomato'));
  // 9: alone on stage
  const alone = SEATS.filter((i) => chosen[orders[i].beast].length === 1);
  alone.forEach((i) => { if (T === 'pity') chip(i, 'pity', C.PITY, 'Pity the Fool'); fruit[i] = Math.min(C.MAX_TOMATOES, fruit[i] + C.ALONE_TOMATOES); });
  // 10 and 11: fame and wardrobe
  res.beasts = s.beasts.map((x, b) => {
    const a = acts.find((q) => q.b === b), fame = x.fame + (a && a.holds ? a.total * (T === 'critics' ? C.CRITICS_FAME_MULTIPLIER : 1) : 0);
    const seam = !a ? Math.min(C.SEAM_MAX, x.seam + C.REST_GAIN) : a.holds ? Math.max(C.SEAM_MIN, x.seam - C.WEAR_ON_HOLD) : C.SEAM_AFTER_RIP;
    const d = seam - x.seam;
    return { beast: BEASTS[b], name: NAMES[b], outcome: a ? (a.holds ? 'held' : 'ripped') : chosen[b].length ? 'half' : 'rested', fameFrom: x.fame, fameTo: fame, seamFrom: x.seam, seamTo: seam,
      note: a && !a.holds ? `re-sewn: ${seam}` : d > 0 ? `+${d}` : d < 0 ? String(d) : 'no change' };
  });
  res.gains = SEATS.map((i) => { const gained = chips[i].reduce((n, c) => n + c.points, 0); return { seat: i, from: s.players[i].applause, gained, to: s.players[i].applause + gained, chips: chips[i], alone: alone.includes(i), tomatoesFrom: s.players[i].tomatoes, tomatoesTo: fruit[i] }; });
  res.players = s.players.map((p, i) => ({ ...p, applause: res.gains[i].to, tomatoes: fruit[i],
    rear: p.rear + (acts.some((a) => a.rear === i) ? 1 : 0), alone: p.alone + (alone.includes(i) ? 1 : 0),
    ripped: p.ripped + (acts.some((a) => !a.holds && (a.head === i || a.rear === i)) ? 1 : 0), marksman: p.marksman + (good.some((t) => t.seat === i) ? 1 : 0),
    strutted: p.strutted + orders[i].strut, poison: p.poison + (s.notes[i].beast !== orders[i].beast && !s.notes[i].prompter ? 1 : 0) })); // only a promise the player made and broke in person

  // the show, one beat at a time
  const add = (kind, ms, data) => res.beats.push({ kind, ms, ...data }), id = (b) => ({ beast: BEASTS[b], name: NAMES[b] });
  const captions = { lone: ctx.rng.shuffle(LONE), rip: ctx.rng.shuffle(RIP), hold: ctx.rng.shuffle(HOLD) };
  add('rise', 2600, {});
  if (alone.length) add('loners', 2200 + 1300 * alone.length, { halves: alone.map((i, k) => { const b = orders[i].beast; return { seat: i, ...id(b), partner: partnerOf(s, b, i), strut: orders[i].strut, half: orders[i].strut >= 3 ? 'front' : 'rear', caption: captions.lone[k].replace('{beast}', NAMES[b].toLowerCase()) }; }) });
  const cast = (a) => ({ ...id(a.b), head: a.head, rear: a.rear, headStrut: orders[a.head].strut, rearStrut: orders[a.rear].strut, total: a.total });
  const inOrder = acts.slice().sort((p, q) => p.total - q.total || p.b - q.b);
  if (acts.length) add('parade', 2600 + 1200 * acts.length, { pairs: acts.map((a) => ({ ...cast(a), seam: tonight(s, a.b), coin: a.coin, caption: a.coin ? SCUFFLE : null })) });
  else add('empty', 2400, { caption: 'Not one whole animal. The orchestra plays louder.' });
  const moth = acts.find((a) => a.moth);
  if (moth) add('moth', 2600, { ...id(moth.b), from: tonight(s, moth.b), to: moth.before });
  if (throws.length) add('tomatoes', 2000 + 700 * throws.length, { throws: throws.map((t) => ({ seat: t.seat, ...id(t.b), hit: t.hit })), damage: damage(s), seams: acts.filter((a) => a.hits).map((a) => ({ ...id(a.b), hits: a.hits, from: a.before, to: a.seam })) });
  inOrder.forEach((a) => {
    add('strain', 1000 + 450 * Math.min(a.total, a.seam + 1), { ...cast(a), seam: a.seam });
    add('verdict', 3000, { ...cast(a), seam: a.seam, holds: a.holds, over: Math.max(0, a.total - a.seam), caption: (a.holds ? captions.hold : captions.rip).pop() });
  });
  if (held.length) add('billing', 2800, { ...(star ? id(star.b) : { beast: null, name: null }), seats: star ? [star.head, star.rear] : [], points: star ? billing : 0, why: star ? (held.length === 1 ? 'only' : 'biggest') : 'tie' });

  res.record = { scene: s.scene, twist: T || 'opening', gains: res.gains.map((g) => g.gained),
    pairs: acts.map((a) => ({ ...cast(a), seam: a.seam, holds: a.holds, billing: a === star })), loners: alone.map((i) => ({ seat: i, ...id(orders[i].beast), partner: partnerOf(s, orders[i].beast, i), strut: orders[i].strut })),
    throws: throws.map((t) => ({ seat: t.seat, ...id(t.b), hit: t.hit, scored: good.includes(t) })) };
  return res;
}
function startCurtain(s, ctx) { s.show = { ...resolve(s, ctx), i: 0 }; s.phase = 'curtain'; beat(s, ctx); }
function beat(s, ctx) { const b = s.show.beats[s.show.i]; ctx.emit('beat', b); ctx.timer(b.ms, 'beat'); }
function startTally(s, ctx) {
  const r = s.show; // applied once, here
  s.beasts.forEach((b, i) => { b.fame = r.beasts[i].fameTo; b.seam = r.beasts[i].seamTo; });
  s.players = r.players; s.history.push(r.record);
  s.last = { gains: r.gains, wardrobe: r.beasts };
  Object.assign(s, { show: null, phase: 'tally', nexted: [false, false, false, false] });
  ctx.emit('tally', { gains: r.gains.map((g) => g.gained) }); ctx.timer(sec(C.TALLY_SECONDS), 'next');
}

// ---------- finale ----------
function payouts(fames) { // fames in listing order; returns [{place, amount, beasts}]
  const values = [...new Set(fames.filter((f) => f > 0))].sort((a, b) => b - a);
  return [[1, C.FAME_FIRST], [2, C.FAME_SECOND]].filter(([p]) => values[p - 1]).map(([place, amount]) => ({ place, amount, beasts: fames.map((f, b) => (f === values[place - 1] ? b : -1)).filter((b) => b >= 0) }));
}
function startCall(s, ctx) {
  s.players.forEach((p) => { p.fromScenes = p.applause; });
  s.call = { pays: payouts(s.beasts.map((b) => b.fame)).reverse(), i: -1 };
  s.phase = 'call'; ctx.emit('call', { step: 'lineup' }); ctx.timer(6000, 'call');
}
function nextCall(s, ctx) {
  const c = s.call; c.i++;
  if (!c.pays.length && c.i === 0) { ctx.emit('call', { step: 'none' }); return ctx.timer(4000, 'call'); }
  if (c.i >= c.pays.length) return startPatrons(s, ctx);
  const pay = c.pays[c.i];
  pay.beasts.forEach((b) => s.beasts[b].owners.forEach((i) => { s.players[i].applause += pay.amount; s.players[i].fromBeasts += pay.amount; }));
  ctx.emit('call', { step: pay.place === 1 ? 'first' : 'second' }); ctx.timer(5000, 'call');
}
function startPatrons(s, ctx) {
  s.phase = 'patrons'; s.unveil = { order: SEATS.slice().sort((a, b) => s.players[a].applause - s.players[b].applause || a - b), i: -1 };
  ctx.emit('patrons', null); ctx.timer(2600, 'patron');
}
const paidBeasts = (s) => s.call.pays.flatMap((p) => p.beasts);
function nextPatron(s, ctx) {
  const u = s.unveil; u.i++;
  if (u.i >= 4) return startProgramme(s, ctx);
  const seat = u.order[u.i], p = s.players[seat], paid = paidBeasts(s).includes(p.patron);
  if (paid) { p.applause += C.PATRON; p.fromPatron = C.PATRON; }
  ctx.emit('patron', { seat, beast: BEASTS[p.patron], paid, points: paid ? C.PATRON : 0 }); ctx.timer(4200, 'patron');
}
function ranking(players) { // applause, then rear count, then tomatoes; equal on all three share a place
  const cmp = (a, b) => players[b].applause - players[a].applause || players[b].rear - players[a].rear || players[b].tomatoes - players[a].tomatoes;
  const order = SEATS.slice().sort((a, b) => cmp(a, b) || a - b);
  const place = [0, 0, 0, 0]; order.forEach((seat, k) => { place[seat] = k && cmp(order[k - 1], seat) === 0 ? place[order[k - 1]] : k + 1; });
  const winners = SEATS.filter((i) => place[i] === 1), level = SEATS.filter((i) => players[i].applause === players[order[0]].applause);
  let tieBreak = null;
  if (winners.length > 1) tieBreak = 'shared';
  else if (level.length > 1) tieBreak = level.filter((i) => players[i].rear === players[winners[0]].rear).length > 1 ? 'tomatoes' : 'rear';
  return { order, place, winners, tieBreak };
}
function startProgramme(s, ctx) {
  const r = ranking(s.players);
  r.bows = r.winners.map((seat) => { const mine = [0, 1, 2, 3, 4, 5].filter((b) => owns(s, b, seat)), top = most(mine.map((b) => s.beasts[b].fame)), b = ctx.rng.pick(mine.filter((x) => s.beasts[x].fame === top)); return { seat, beast: BEASTS[b], name: NAMES[b], partner: partnerOf(s, b, seat) }; });
  r.honours = HONOURS.map(([key, name, text]) => { const count = most(s.players.map((p) => p[key])); return { key, name, text, count, seats: SEATS.filter((i) => s.players[i][key] === count) }; }).filter((h) => h.count > 0);
  s.final = r; s.phase = 'programme'; ctx.emit('programme', { winners: r.winners });
}

// ---------- views ----------
function twistView(key, pet, preview) {
  if (!key) return { key: 'opening', name: 'Opening Night', text: 'No surprises yet. Those are up to you.' };
  const [name, text] = TWISTS[key];
  return { key, name, text: key === 'pet' ? petText(preview ? 'a beast to be named' : `the ${NAMES[pet]}`) : text };
}
const nextView = (s) => (s.scene >= C.SCENES ? { key: 'call', name: 'Curtain Call', text: `Fame pays: ${C.FAME_FIRST} to each owner of the most famous beast, ${C.FAME_SECOND} to each owner of the next.` } : twistView(s.twists[s.scene], null, true));
const waitingOf = (s) => (s.phase === 'intro' ? SEATS.filter((i) => !s.ready[i]) : s.phase === 'notes' || s.phase === 'orders' ? SEATS.slice() : []);
const beastsView = (s) => { // the twist counts only while its scene is being played
  const live = ['scene', 'haggle', 'notes', 'orders', 'curtain'].includes(s.phase);
  return s.beasts.map((x, b) => ({ beast: BEASTS[b], name: NAMES[b], owners: x.owners, seam: x.seam, tonight: live ? tonight(s, b) : x.seam, fame: x.fame, mending: live && s.mending.includes(b), pet: live && s.pet === b }));
};
const count = (list) => list.filter(Boolean).length;

function table(s) {
  const v = { phase: s.phase, waiting: waitingOf(s) };
  const pub = s.players.map((p, seat) => ({ seat, hat: HATS[seat], applause: p.applause, tomatoes: p.tomatoes }));
  const lead = most(pub.map((p) => p.applause));
  Object.assign(v, { scene: s.scene, scenes: C.SCENES, moths: s.moths, beasts: beastsView(s), players: pub, leaders: lead > 0 ? SEATS.filter((i) => pub[i].applause === lead) : [], history: s.history });
  if (s.phase === 'intro') { v.ready = count(s.ready); v.steps = HOW_TO_PLAY; return v; }
  if (['scene', 'haggle', 'notes', 'orders', 'curtain', 'tally'].includes(s.phase)) Object.assign(v, { twist: twistView(s.twist, s.pet), next: nextView(s), silent: s.twist === 'silent', benefit: s.benefit, tomatoDamage: damage(s) });
  if (s.phase === 'haggle') Object.assign(v, { direction: s.twist === 'silent' ? SILENT_SIGN : s.directions[s.scene - 1], done: count(s.done), moreTime: { used: s.moreUsed, votes: s.moreVotes.length, needed: C.MORE_TIME_VOTES } });
  if (s.phase === 'notes') v.sent = count(s.notes);
  if (s.phase === 'orders') v.locked = count(s.orders);
  if (s.phase === 'curtain') {
    v.beat = s.show.i; v.beats = s.show.beats.slice(0, s.show.i + 1);
    const t = v.beats.find((b) => b.kind === 'tomatoes'); if (t) t.throws.forEach((x) => { pub[x.seat].tomatoes--; });
  }
  if (s.phase === 'tally') { v.gains = s.last.gains; v.wardrobe = s.last.wardrobe; v.nexted = count(s.nexted); }
  if (s.phase === 'call') {
    const c = s.call, shown = c.pays.slice(0, Math.max(0, c.i + 1));
    v.step = c.i < 0 ? 'lineup' : !c.pays.length ? 'none' : c.pays[c.i].place === 1 ? 'first' : 'second';
    v.prizes = shown.map((p) => ({ place: p.place, amount: p.amount, beasts: p.beasts.map((b) => ({ beast: BEASTS[b], name: NAMES[b], fame: s.beasts[b].fame, owners: s.beasts[b].owners })), gains: SEATS.map((i) => p.amount * p.beasts.filter((b) => owns(s, b, i)).length) }));
  }
  if (s.phase === 'patrons' || s.phase === 'programme') {
    const u = s.unveil, paid = paidBeasts(s); v.now = Math.min(3, u.i);
    v.portraits = u.order.map((seat, k) => { if (k > u.i) return { seat, covered: true }; const b = s.players[seat].patron; return { seat, covered: false, beast: BEASTS[b], name: NAMES[b], paid: paid.includes(b), points: paid.includes(b) ? C.PATRON : 0 }; });
  }
  if (s.phase === 'programme') {
    const f = s.final;
    Object.assign(v, { winners: f.winners, tieBreak: f.tieBreak, bows: f.bows, honours: f.honours,
      final: f.order.map((seat) => { const p = s.players[seat]; return { seat, place: f.place[seat], applause: p.applause, fromScenes: p.fromScenes, fromBeasts: p.fromBeasts, fromPatron: p.fromPatron, rear: p.rear, tomatoes: p.tomatoes }; }) });
  }
  return v;
}

function phone(s, seat) {
  const v = { phase: s.phase, yourMove: waitingOf(s).includes(seat), you: seat, hat: HATS[seat] };
  if (['curtain', 'call', 'patrons'].includes(s.phase)) return v; // look up
  const me = s.players[seat], n = NAMES[me.patron];
  if (s.phase === 'programme') { const f = s.final; return Object.assign(v, { place: f.place[seat], applause: me.applause, won: f.winners.includes(seat), shared: f.winners.length > 1, fromScenes: me.fromScenes, fromBeasts: me.fromBeasts, fromPatron: me.fromPatron, patron: { beast: BEASTS[me.patron], name: n } }); }
  const patron = { beast: BEASTS[me.patron], name: n, text: `You score ${C.PATRON} if the ${n} ends first or second for fame.` };
  const all = beastsView(s);
  const mine = all.filter((b) => b.owners.includes(seat)).map((b) => { const partner = b.owners.find((i) => i !== seat); return { beast: b.beast, name: b.name, partner, seam: b.seam, tonight: b.tonight, fame: b.fame, pet: b.pet, mending: b.mending }; });
  if (s.phase === 'intro') return Object.assign(v, { patron, mine, ready: s.ready[seat], readyCount: count(s.ready), moths: s.moths });
  Object.assign(v, { scene: s.scene, scenes: C.SCENES, applause: me.applause, tomatoes: me.tomatoes });
  if (s.phase === 'tally') { const g = s.last.gains[seat]; return Object.assign(v, { patron, gained: g.gained, chips: g.chips, alone: g.alone, tomatoesFrom: g.tomatoesFrom, nexted: s.nexted[seat], nextedCount: count(s.nexted) }); }
  if (s.phase === 'orders' && s.orders[seat]) return Object.assign(v, { locked: true });
  Object.assign(v, { patron, twist: twistView(s.twist, s.pet), silent: s.twist === 'silent', mine, beasts: all, strutMin: strutMin(s), strutMax: C.STRUT_MAX, tomatoDamage: damage(s), standings: s.players.map((p) => p.applause), history: s.history,
    moth: s.moth && s.moth.seat === seat ? { beast: BEASTS[s.moth.beast], name: NAMES[s.moth.beast], text: `There is a moth in the ${NAMES[s.moth.beast]}. Its seam is really ${C.MOTH_DAMAGE} weaker.` } : null });
  if (s.phase === 'haggle') Object.assign(v, { done: s.done[seat], doneCount: count(s.done), moreTime: { available: !s.moreUsed, asked: s.moreVotes.includes(seat), votes: s.moreVotes.length } });
  if (s.phase === 'notes') v.sent = !!s.notes[seat];
  if (s.phase === 'orders') { const o = s.notes[seat]; v.prompted = o.prompter ? { to: partnerOf(s, o.beast, seat), beast: BEASTS[o.beast], name: NAMES[o.beast], iTake: o.iTake, youTake: o.youTake } : null; } // its owner has never seen it
  if (s.phase === 'orders') Object.assign(v, { locked: false, notes: SEATS.filter((i) => i !== seat && partnerOf(s, s.notes[i].beast, i) === seat).map((i) => { const o = s.notes[i]; return { from: i, beast: BEASTS[o.beast], name: NAMES[o.beast], theyTake: o.iTake, youTake: o.youTake, total: o.iTake + o.youTake, seam: tonight(s, o.beast) }; }) });
  return v;
}

// ---------- moves ----------
const flag = (x) => typeof x === 'boolean';
const strutOk = (s, n) => Number.isInteger(n) && n >= strutMin(s) && n <= C.STRUT_MAX;
const beastIndex = (x) => (typeof x === 'string' ? BEASTS.indexOf(x) : -1);
const late = 'The show has moved on.';
const mendText = (b) => `The ${NAMES[b]} is being mended this scene.`;
const strutText = (s) => `Struts go from ${strutMin(s)} to ${C.STRUT_MAX} this scene.`;

function action(s, seat, a, ctx) {
  if (a.scene != null && a.scene !== s.scene) return late;
  if (a.type === 'moths') { // the house setting: either the Mac or a phone, before the show only
    if (s.phase !== 'intro') return 'The moths are settled once the show begins.';
    if (!flag(a.on)) return 'Moths: on or off?';
    s.moths = a.on; return;
  }
  if (a.type === 'skip') {
    if (seat !== -1) return 'Only the Mac can do that.';
    if (s.phase === 'scene') return startHaggle(s, ctx);
    if (s.phase === 'tally') return afterTally(s, ctx);
    return 'This part cannot be skipped.';
  }
  if (!SEATS.includes(seat)) return 'Use your phone for that.';
  switch (a.type) {
    case 'gotIt':
      if (s.phase !== 'intro') return late;
      if (s.ready[seat]) return 'Eyes on the stage.';
      s.ready[seat] = true; ctx.emit('ready', { ready: count(s.ready) });
      if (s.ready.every(Boolean)) startScene(s, 1, ctx);
      return;
    case 'doneTalking':
      if (s.phase !== 'haggle') return late;
      if (!flag(a.on)) return 'Done, or still talking?';
      if (s.done[seat] === a.on) return a.on ? 'You are already done.' : 'You are still talking.';
      s.done[seat] = a.on; ctx.emit('done', { done: count(s.done) });
      if (s.done.every(Boolean)) startNotes(s, ctx, 'agreed');
      return;
    case 'moreTime':
      if (s.phase !== 'haggle') return late;
      if (s.moreUsed) return 'Extra time is used up for this game.';
      if (s.moreVotes.includes(seat)) return 'You have asked. One more person must ask too.';
      s.moreVotes.push(seat);
      if (s.moreVotes.length >= C.MORE_TIME_VOTES) { s.moreUsed = true; ctx.timer(Math.max(1, (ctx.timeLeft() || 0) + sec(C.MORE_TIME_SECONDS)), 'candle'); ctx.emit('moreTime', { seconds: C.MORE_TIME_SECONDS }); }
      return;
    case 'sendNote': {
      if (s.phase !== 'notes') return late;
      if (s.notes[seat]) return 'Your note is already posted.';
      const b = beastIndex(a.beast);
      if (b < 0 || !owns(s, b, seat)) return 'Pick one of your own three beasts.';
      if (s.mending.includes(b)) return mendText(b);
      if (!strutOk(s, a.iTake) || !strutOk(s, a.youTake)) return strutText(s);
      s.notes[seat] = { beast: b, iTake: a.iTake, youTake: a.youTake }; ctx.emit('note', { sent: count(s.notes) });
      if (s.notes.every(Boolean)) startOrders(s, ctx);
      return;
    }
    case 'lockOrder': {
      if (s.phase !== 'orders') return late;
      if (s.orders[seat]) return 'You are locked in. Take it back first.';
      const b = beastIndex(a.beast);
      if (b < 0 || !owns(s, b, seat)) return 'Pick one of your own three beasts.';
      if (s.mending.includes(b)) return mendText(b);
      if (!strutOk(s, a.strut)) return strutText(s);
      let t = null;
      if (a.tomato != null) {
        t = beastIndex(a.tomato);
        if (t < 0) return 'Pick a beast to aim at, or keep your tomato.';
        if (t === b) return 'You cannot hit the costume you are in.';
        if (owns(s, t, seat)) return 'Aim at a costume you are not half of: yours cannot be whole without you.';
        if (s.mending.includes(t)) return `${mendText(t)} Nobody is in it.`;
        if (s.players[seat].tomatoes < 1) return 'You have no tomato to throw.';
      }
      s.orders[seat] = { beast: b, strut: a.strut, tomato: t }; ctx.emit('lock', { locked: count(s.orders) });
      if (s.orders.every(Boolean)) startCurtain(s, ctx);
      return;
    }
    case 'unlockOrder':
      if (s.phase !== 'orders') return late;
      if (!s.orders[seat]) return 'You are not locked in.';
      s.orders[seat] = null; ctx.emit('unlock', { locked: count(s.orders) });
      return;
    case 'next':
      if (s.phase !== 'tally') return late;
      if (s.nexted[seat]) return 'Waiting for the others.';
      s.nexted[seat] = true;
      if (s.nexted.every(Boolean)) afterTally(s, ctx);
      return;
    default: return 'You cannot do that.';
  }
}
function afterTally(s, ctx) { if (s.scene >= C.SCENES) startCall(s, ctx); else startScene(s, s.scene + 1, ctx); }

// The prompter covers for anybody who has wandered off: a fair note, then an order that honours it.
function promptNotes(s, ctx) {
  let n = 0;
  s.notes = s.notes.map((x, seat) => { if (x) return x; n++;
    const b = ctx.rng.pick([0, 1, 2, 3, 4, 5].filter((k) => owns(s, k, seat) && !s.mending.includes(k))), lo = strutMin(s), half = tonight(s, b) / 2, fit = (k) => Math.min(C.STRUT_MAX, Math.max(lo, k));
    return { beast: b, iTake: fit(Math.floor(half)), youTake: fit(Math.ceil(half)), prompter: true }; });
  ctx.emit('prompter', { count: n }); startOrders(s, ctx);
}
function promptOrders(s, ctx) {
  let n = 0;
  s.orders = s.orders.map((x, seat) => { if (x) return x; n++;
    return { beast: s.notes[seat].beast, strut: s.notes[seat].iTake, tomato: null }; }); // it keeps the promise, whoever wrote it
  ctx.emit('prompter', { count: n }); startCurtain(s, ctx);
}
function timeout(s, name, ctx) {
  switch (s.phase) {
    case 'intro': s.ready = [true, true, true, true]; return startScene(s, 1, ctx);
    case 'scene': return startHaggle(s, ctx);
    case 'haggle': return startNotes(s, ctx, 'candle');
    case 'notes': return promptNotes(s, ctx);
    case 'orders': return promptOrders(s, ctx);
    case 'curtain': s.show.i++; return s.show.i < s.show.beats.length ? beat(s, ctx) : startTally(s, ctx);
    case 'tally': return afterTally(s, ctx);
    case 'call': return nextCall(s, ctx);
    case 'patrons': return nextPatron(s, ctx);
  }
}

// ---------- setup ----------
function init(ctx) {
  const pairFor = ctx.rng.shuffle(PAIRS), seams = ctx.rng.shuffle(C.START_SEAMS);
  const beasts = BEASTS.map((_, b) => ({ owners: pairFor[b].slice(), seam: seams[b], fame: 0 }));
  let patrons;
  do patrons = SEATS.map((i) => ctx.rng.pick([0, 1, 2, 3, 4, 5].filter((b) => !beasts[b].owners.includes(i)))); while (new Set(patrons).size < 4);
  const deck = ctx.rng.shuffle(Object.keys(TWISTS)).slice(0, C.SCENES - 1);
  if (deck[0] === 'silent') [deck[0], deck[1]] = [deck[1], deck[0]];
  ctx.timer(sec(C.INTRO_SECONDS), 'intro');
  return {
    phase: 'intro', scene: 0, names: ctx.players.map((p) => p.name), moths: false, beasts,
    players: SEATS.map((i) => ({ applause: 0, tomatoes: C.START_TOMATOES, patron: patrons[i], rear: 0, alone: 0, ripped: 0, marksman: 0, strutted: 0, poison: 0, fromScenes: 0, fromBeasts: 0, fromPatron: 0 })),
    twists: [null, ...deck], twist: null, pet: null, benefit: [], moth: null, directions: ctx.rng.shuffle(DIRECTIONS),
    ready: [false, false, false, false], done: [false, false, false, false], nexted: [false, false, false, false], moreVotes: [], moreUsed: false,
    notes: [null, null, null, null], orders: [null, null, null, null], mending: [], show: null, last: null, history: [], call: null, unveil: null, final: null,
  };
}
function over(s) {
  if (s.phase !== 'programme') return null;
  const f = s.final, name = (i) => s.names[i], score = s.players[f.winners[0]].applause, second = f.order.find((i) => !f.winners.includes(i)), next = SEATS.filter((i) => second != null && f.place[i] === f.place[second]);
  const headline = f.winners.length === 1 ? `${name(f.winners[0])} takes the bow as the front half of the ${f.bows[0].name}` : `${f.winners.map(name).join(' and ')} take the bow together`;
  const why = f.tieBreak === 'rear' ? ' Level on applause, settled by time spent as the rear.' : f.tieBreak === 'tomatoes' ? ' Level on applause and rears, settled by spare tomatoes.' : '';
  return { headline, detail: `${score} applause${second == null ? '.' : `, with ${next.map(name).join(next.length > 2 ? ', ' : ' and ')} next on ${s.players[second].applause}.`}${why}`, winners: f.winners };
}

// ---------- robots ----------
// A robot sees only its phone. Its plan for the scene is worked out from the view the same way in notes and in orders,
// so it can keep (or knowingly break) the promise in a note without the phone having to show that note again.
function plan(v, seat) {
  let h = 2166136261; for (const n of [seat, v.scene, BEASTS.indexOf(v.patron.beast), ...v.standings, ...v.beasts.flatMap((b) => [b.seam, b.fame, b.owners[0]])]) h = Math.imul(h ^ (n + 7), 16777619);
  const mood = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 1640531527 | 0; const t = Math.imul(h ^ (h >>> 13), 3266489909); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  // Robots cannot talk, so public facts alone nudge everybody towards the same way of pairing up, as a haggle would.
  let g = v.scene * 7919; for (const b of v.beasts) g = Math.imul(g ^ (b.seam * 31 + b.fame + b.owners[1]), 16777619);
  const talk = (partner) => { const zero = seat === 0 ? partner : partner === 0 ? seat : 6 - seat - partner; const t = Math.imul(g ^ (zero * 40503), 2246822507); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };
  const trust = [0.5, 0.5, 0.5, 0.5];
  for (const r of v.history) {
    r.pairs.forEach((p) => { const mate = p.head === seat ? p.rear : p.rear === seat ? p.head : -1; if (mate >= 0) trust[mate] += p.holds ? 0.12 : -0.04; });
    r.loners.forEach((l) => { if (l.seat === seat) trust[l.partner] -= 0.15; });
  }
  for (const i of SEATS) trust[i] = Math.min(0.95, Math.max(0.15, trust[i]));
  const best = most(v.standings);
  const worth = (b) => trust[b.partner] * (b.tonight / 2 + 2 + (b.pet ? 3 : 0)) + b.fame * 0.04 - (v.standings[b.partner] === best && v.scene > 4 ? 0.6 : 0);
  const scored = v.mine.filter((b) => !b.mending).map((b) => ({ b, w: worth(b) + talk(b.partner) * 2.2 + mood() * 1.1 })).sort((x, y) => y.w - x.w), b = scored[0].b;
  const lo = v.strutMin, fit = (n) => Math.min(v.strutMax, Math.max(lo, n)), slack = mood() < 0.35 ? (mood() < 0.3 ? 2 : 1) : 0;
  const total = Math.max(2 * lo, Math.min(10, b.tonight - (b.tonight > 3 ? slack : 0))), generous = v.twist.key === 'love' || mood() < 0.6;
  const small = Math.max(lo, Math.floor(total / 2) - (total > 5 && mood() < 0.25 ? 1 : 0)), big = fit(total - small);
  return { trust, worth, beast: b.beast, iTake: generous ? small : big, youTake: generous ? big : small, lying: mood() < 0.2 };
}
function bot(v, seat, rng) {
  if (v.phase === 'intro') return v.ready ? null : { type: 'gotIt' };
  if (v.phase === 'haggle') return v.done ? null : { type: 'doneTalking', on: true, scene: v.scene };
  if (v.phase === 'tally') return v.nexted ? null : { type: 'next', scene: v.scene };
  // Everybody counts as "waiting" until the last note or order is in, so a finished robot answers with a move that is politely refused.
  if (v.phase === 'notes') { if (v.sent) return { type: 'sendNote', scene: v.scene }; const p = plan(v, seat); return { type: 'sendNote', scene: v.scene, beast: p.beast, iTake: p.iTake, youTake: p.youTake }; }
  if (v.phase !== 'orders') return null;
  if (v.locked) return { type: 'lockOrder', scene: v.scene };
  const p = plan(v, seat), options = v.mine.filter((b) => !b.mending).map((b) => {
    const note = v.notes.find((n) => n.beast === b.beast), promised = p.beast === b.beast;
    const odds = 0.25 + (note ? 0.5 * p.trust[b.partner] + 0.1 : 0) + (promised && !p.lying ? 0.35 * p.trust[b.partner] + 0.05 : 0) - (promised && p.lying ? 0.4 : 0);
    return { b, note, promised, w: odds * (4 + p.worth(b)) + rng.float() * 0.9 };
  }).sort((x, y) => y.w - x.w), pick = options[0], b = pick.b;
  let strut = pick.note && pick.promised ? Math.min(pick.note.youTake, Math.max(p.iTake, b.tonight - pick.note.theyTake)) : pick.note ? pick.note.youTake : pick.promised ? p.iTake : Math.floor(b.tonight / 2);
  if (rng.chance(0.14)) strut++; else if (rng.chance(0.16)) strut--;
  if (v.moth && v.moth.beast === b.beast) strut--;
  strut = Math.min(v.strutMax, Math.max(v.strutMin, strut));
  const rival = v.beasts.find((x) => !x.owners.includes(seat) && !x.owners.includes(b.partner)), aims = v.beasts.filter((x) => !x.owners.includes(seat) && !x.mending), eager = v.scene === v.scenes ? 0.8 : v.tomatoes > 1 ? 0.5 : 0.2;
  let tomato = null;
  if (v.tomatoes > 0 && !rival.mending && rng.chance(eager)) tomato = (rng.chance(0.85) ? rival : rng.pick(aims)).beast;
  return { type: 'lockOrder', scene: v.scene, beast: b.beast, strut, tomato };
}

module.exports = { init, action, timeout, table, phone, over, bot, CONFIG, BEASTS, TWISTS, payouts, ranking };
