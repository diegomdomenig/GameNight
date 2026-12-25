'use strict';
// Mind the Chandelier: all rules. The shape of every view, action and event is in VIEWS.md.

const SEATS = [0, 1, 2, 3];
const CONFIG = {
  ROUNDS: 3, START_COINS: 20, HEIRLOOM_ESTIMATE: 4, LOT_ESTIMATES: [6, 8, 10, 12], FORGERIES: 2,
  POLICIES: [0, 1, 2, 2], SECOND_POLICY_COST: 2, ENVELOPES: 3, ENVELOPE_COINS: 5,
};
const TIME = {
  intro: 14000, deal: 10000, pitch: 15000, sold: 4000, open: 4000, folded: 2000,
  pins: 3500, candle: 4500, placed: 3000, question: 30000, questionBoth: 45000, restAfter: 10000, nextAfter: 1000,
  counts: 3000, hold: 1500, crash: 3000, truth: 4000, policy: 3500, pay: 4000,
  roundEnd: 14000, valueLot: 3200, valueHeirloom: 2200, award: 6000, perEnvelope: 1000, awardMax: 18000, purses: 9000,
  late: 30000, carryOn: 20000,
};
const GENTLE = { bid: 20000, tie: 15000, letter: 15000, insure: 25000, nominate: 40000, ropes: 20000 };
const ENVELOPE_PHASES = ['pitch', 'insure', 'nominate', 'question', 'ropes', 'roundEnd'];

const ESTATES = [
  { crest: 'stag', estate: 'of Crumbling Manor', heirloom: ["Grandmother's Gravy Boat", 'gravy boat', 'gravyboat'] },
  { crest: 'key', estate: 'of Upper Debt', heirloom: ["Uncle Osric's Fishing Trophy", 'fishing trophy', 'trophy'] },
  { crest: 'moth', estate: 'of Little Solvency', heirloom: ['The Family Barometer', 'barometer', 'barometer'] },
  { crest: 'anchor', estate: 'of Overdraft-on-Sea', heirloom: ["Great-Aunt Maud's Stuffed Pug", 'stuffed pug', 'pug'] },
];
const BASES = [['swan', 'Swan'], ['teapot', 'Teapot'], ['bust', 'Bust'], ['clock', 'Mantel Clock'], ['urn', 'Urn'], ['lute', 'Lute'],
  ['boot', 'Riding Boot'], ['tureen', 'Soup Tureen'], ['elephant', 'Elephant'], ['globe', 'Globe'], ['birdcage', 'Birdcage'], ['horse', 'Rocking Horse']];
const MATERIALS = [['porcelain', 'Porcelain', '#EDE6D6'], ['bronze', 'Bronze', '#9A6A3A'], ['jade', 'Jade', '#5E9C76'], ['marble', 'Marble', '#CFCBC4'],
  ['walnut', 'Walnut', '#6B4429'], ['silver', 'Silver', '#B9C0C6'], ['velvet', 'Velvet', '#7A2440'], ['amber', 'Amber', '#D98E2B'],
  ['pewter', 'Pewter', '#7F858A'], ['gilt', 'Gilt', '#D4AF50'], ['terracotta', 'Terracotta', '#B9623F'], ['crystal', 'Crystal', '#A9D3DC']];
const EXTRAS = [
  ['bishop', 'head', 'with the Head of a Bishop'], ['goose', 'head', 'with the Head of a Goose'], ['admiral', 'head', 'with the Head of an Admiral'],
  ['pug', 'head', 'with the Head of a Pug'], ['duchess', 'head', 'with the Head of a Duchess'], ['trout', 'head', 'with the Head of a Trout'],
  ['uncle', 'head', 'with the Head of a Disappointed Uncle'], ['itself', 'head', 'with the Head of a Smaller Version of Itself'],
  ['monocle', 'ornament', 'with a Monocle'], ['antlers', 'ornament', 'with Antlers'], ['moustache', 'ornament', 'with a Curly Moustache'],
  ['wheels', 'ornament', 'with Tiny Wheels'], ['wings', 'ornament', 'with Wings'], ['fez', 'ornament', 'with a Tasselled Fez'],
  ['pearls', 'ornament', 'with Far Too Many Pearls'], ['feet', 'ornament', 'with Human Feet']];
const COLLAPSES = ['sawdust', 'springs', 'wool', 'deflate'];
const LINES = ['In the family since Tuesday.', 'Admired by a king, briefly.', 'Survived two fires and one christening.', 'Won at cards from an archduke.',
  'The museum begged. I laughed.', 'It was hidden from the tax man in a well.', 'One of a pair. The other one exploded.', 'Napoleon sat next to it.',
  'My mother loved it more than me.', 'It has never been dropped on purpose.', 'The artist wept when he finished it. Loudly.', 'It hums a little when it rains.',
  'Three dukes have fought over it. Two were cousins.', 'It was a wedding gift. The marriage did not last. This did.', 'An expert looked at it and had to sit down.',
  'Found behind a wall we were not supposed to open.', 'It came with a certificate, which the dog ate.', 'It has been to Venice more often than I have.',
  'The butler refuses to dust it.', 'It was painted out of a very famous portrait.', 'I would keep it, but the roof is leaking.',
  'It is older than it looks, like all of us.', 'A countess once tried to swallow it.', 'You will notice it is looking at you. That is normal.'];
// [text, needs]: 'bought' only suits a piece that was paid for, 'lot' any piece but an heirloom, 'two' needs two different owners. All public facts.
const EXCUSES = [['I have grown attached to it.'], ['My doctor says I must avoid loud noises.'], ['Why would you pick mine? Look at the other one.', 'two'],
  ['I paid good money for it. You all saw.', 'bought'], ['I promised it to the neighbours.'], ['If it breaks, I will be brave. Eventually.'],
  ['It is the only thing that listens to me.'], ['I cannot discuss the insurance.'], ['Ask the person who sold it to me.', 'bought'],
  ['I am sweating because of the candles.'], ['Go ahead, smash it. See if I care.'], ['I was planning to retire on this.'], ['It would leave a mark on the carpet.'],
  ['I have already written it a poem.'], ['I would tell you the truth, but where is the fun in that?'], ['You will not get a coin out of it.'],
  ['Do it, and I will remember this at Christmas.'], ['My face always looks like this.'], ['I have nothing to hide except one thing.'], ['Think of what it would do to my mother.']];
const QUESTIONS = [['What did your face do when you opened the letter?', 'bought'], ['Did you insure it? Quickly now.'], ['Would you swap it for the other one?', 'two'],
  ['Why did you pay that much?', 'bought'], ['Do you trust the person who sold it?', 'bought'], ['How sad would you be, out of ten?'], ['What did you insure instead?'],
  ['Who have you sent an envelope to?'], ['Which rope would you pull?'], ['If it is genuine, why are you smiling?', 'lot'], ['If it is a fake, why are you begging?', 'lot'],
  ['What is your favourite thing about it?'], ['Look at me and say it is real.', 'lot'], ['Who nominated it, do you think?'], ['What would you pay us to spare it?'],
  ['Where would you put it at home?'], ['Which of us do you trust least?'], ['What are you not telling us?'], ['Are you acting now, or were you acting before?'],
  ['Should the seller be worried?', 'bought']];
const NOTES = ['Pull the other rope.', 'Smash mine. Trust me.', 'Nominate someone else.', 'Keep what you know to yourself.', 'With thanks.', 'No reason at all.'];

// Once two pieces hang, two more notes can say plainly which one. They follow the six, so a note keeps its number.
const notesNow = (s) => (['question', 'ropes'].includes(s.phase) ? NOTES.concat(s.threat.map((id) => `Smash the ${find(s, id).short}.`)) : NOTES);

const consequence = (genuine, insured, e) => (genuine
  ? insured ? `If it survives to the end: ${e}. If it is smashed this round: you collect ${e}. You are safe. Do not look it.`
    : `If it survives to the end: ${e}. If it is smashed this round: 0. You want it spared.`
  : insured ? `If it survives: 0. If it is smashed this round: you collect ${e}. You want it smashed. Beg them not to.`
    : 'If it survives: 0. If it is smashed this round: 0. You have nothing to lose. Enjoy yourself.');

// ---------- helpers ----------
// Envelopes: once the last ropes are pulled there is nothing left to bribe for, so a late gift could only choose the winner.
const lastRound = (s) => s.round === CONFIG.ROUNDS;
const post = (s) => ENVELOPE_PHASES.includes(s.phase) && !(lastRound(s) && s.phase === 'roundEnd');
const lastCall = (s) => (!lastRound(s) ? null : ['fall', 'wreckage', 'roundEnd', 'valuation', 'awards', 'purses', 'results'].includes(s.phase)
  ? 'The last ropes are pulled. No more envelopes.' : 'Last round: no envelopes once the ropes are pulled.');
const word = (p) => (p.genuine ? 'genuine' : 'forgery');
const find = (s, id) => s.pieces.find((p) => p.id === id);
const standing = (s) => s.pieces.filter((p) => p.state === 'standing');
const ownedBy = (s, seat) => standing(s).filter((p) => p.owner === seat);
const currentLots = (s) => (s.round ? s.pieces.filter((p) => p.round === s.round) : []);
const currentLot = (s) => (['pitch', 'bid', 'tie', 'sold', 'letter'].includes(s.phase) ? currentLots(s)[s.turn] : null);
const allowed = (s, seat) => Math.min(CONFIG.POLICIES[s.round] || 0, ownedBy(s, seat).length);
const targets = (s, seat) => standing(s).filter((p) => p.owner !== seat).map((p) => p.id);
const bidders = (s) => { const seller = currentLot(s).seller; return [1, 2, 3].map((k) => (seller + k) % 4); };
const single = (s) => find(s, s.threat[0]).owner === find(s, s.threat[1]).owner;
// Coins this seat may still put in envelopes this round. A whole purse in one envelope would let a loser choose the winner.
const room = (s, seat) => CONFIG.ENVELOPE_COINS - s.envelopes.reduce((n, e) => n + (e.round === s.round && e.from === seat ? e.amount : 0), 0);
const voters = (s) => SEATS.filter((i) => !s.threat.some((id) => find(s, id).owner === i));

function waiting(s) {
  switch (s.phase) {
    case 'bid': return bidders(s).filter((i) => s.locks[i] == null).sort();
    case 'tie': return [currentLot(s).seller];
    case 'letter': return s.step === 'sealed' ? [s.sale.buyer] : [];
    case 'insure': return SEATS.filter((i) => s.locks[i] == null && allowed(s, i) > 0);
    case 'nominate': return SEATS.filter((i) => s.locks[i] == null && targets(s, i).length > 0);
    case 'ropes': return voters(s).filter((i) => s.locks[i] == null);
    default: return [];
  }
}
function money(s, seat, why, amount, extra) {
  s.coins[seat] += amount;
  s.ledger[seat].push({ round: s.round, why, amount, piece: (extra && extra.piece) || null, seat: extra && extra.seat != null ? extra.seat : null });
}
function enter(s, phase, step) { s.phase = phase; s.step = step || null; s.patience = 0; s.locks = [null, null, null, null]; s.ready = []; }
function gentle(s, ctx, phase, step) { enter(s, phase, step); ctx.timer(GENTLE[phase], 'gentle'); }

// ---------- setting up ----------
function init(ctx) {
  const rng = ctx.rng, C = CONFIG;
  const pieces = SEATS.map((i) => ({ id: 'H' + i, kind: 'heirloom', name: ESTATES[i].heirloom[0], short: ESTATES[i].heirloom[1], base: ESTATES[i].heirloom[2],
    material: null, tint: null, extra: null, extraKind: null, estimate: C.HEIRLOOM_ESTIMATE, round: 0, lot: 0, seller: null, owner: i, price: null, unsold: false,
    state: 'standing', genuine: true, open: { truth: true, insured: null }, read: true, collapse: 'sawdust', line: null }));
  const bases = rng.shuffle(BASES), materials = rng.shuffle(MATERIALS), extras = rng.shuffle(EXTRAS), lines = rng.shuffle(LINES);
  const L = rng.shuffle(C.LOT_ESTIMATES), shifts = rng.shuffle([0, 1, 2, 3]).slice(0, C.ROUNDS), first = rng.int(4);
  for (let r = 1, n = 0; r <= C.ROUNDS; r++) {
    const fakes = rng.shuffle(SEATS).slice(0, C.FORGERIES);
    for (let t = 0; t < 4; t++, n++) {
      const seat = (first + r - 1 + t) % 4, b = bases[n], m = materials[n], x = extras[n];
      pieces.push({ id: 'L' + (n + 1), kind: 'lot', name: `The ${m[1]} ${b[1]} ${x[2]}`, short: b[1].toLowerCase(), base: b[0],
        material: m[0], tint: m[2], extra: x[0], extraKind: x[1], estimate: L[(seat + shifts[r - 1]) % 4], round: r, lot: t + 1,
        seller: seat, owner: null, price: null, unsold: false, state: 'lot', genuine: !fakes.includes(seat),
        open: { truth: false, insured: null }, read: false, collapse: rng.pick(COLLAPSES), line: lines[n] });
    }
  }
  const s = { phase: 'intro', step: null, patience: 0, round: 0, turn: 0, first, coins: SEATS.map(() => C.START_COINS), pieces,
    locks: [null, null, null, null], ready: [], tied: [], price: 0, sale: null, policies: [[], [], [], []], signed: [false, false, false, false],
    pins: [], tie: null, threat: [], sessions: [], session: 0, restWhen: 0, excuse: null, questions: [null, null, null, null],
    excuses: rng.shuffle(EXCUSES.map((_, i) => i)), pulls: [], pulledBy: [null, null, null, null], falling: [], items: [],
    envelopes: [], sentThisRound: [0, 0, 0, 0], ledger: [[], [], [], []], history: [], order: [], tapped: [], awards: null, purses: null,
    bank: { insurance: 0, ropes: 0, premiums: 0 } };
  ctx.timer(TIME.intro, 'step');
  return s;
}

// ---------- the evening, phase by phase ----------
function startRound(s, ctx) {
  s.round++; s.turn = 0; s.threat = []; s.pins = []; s.tie = null; s.items = []; s.falling = []; s.sale = null; s.sentThisRound = [0, 0, 0, 0];
  enter(s, 'deal'); ctx.emit('deal', { round: s.round }); ctx.timer(TIME.deal, 'step');
}
function startPitch(s, ctx) {
  enter(s, 'pitch'); s.sale = null; const p = currentLot(s);
  ctx.emit('lot', { piece: p.id, seller: p.seller }); ctx.timer(TIME.pitch, 'step');
}
function startBid(s, ctx) { gentle(s, ctx, 'bid'); ctx.emit('bidding', { piece: currentLot(s).id }); }
function endBid(s, ctx) {
  const high = Math.max(...bidders(s).map((i) => s.locks[i])), tied = bidders(s).filter((i) => s.locks[i] === high).sort();
  if (!high) return sell(s, null, 0, false, ctx);
  if (tied.length === 1) return sell(s, tied[0], high, false, ctx);
  gentle(s, ctx, 'tie'); s.tied = tied; s.price = high; ctx.emit('tie', { tied, price: high });
}
function sell(s, buyer, price, tied, ctx) {
  const p = currentLot(s);
  p.state = 'standing';
  if (buyer == null) { p.owner = p.seller; p.unsold = true; p.read = true; } else {
    p.owner = buyer; p.price = price;
    money(s, buyer, 'bought', -price, { piece: p.id, seat: p.seller }); money(s, p.seller, 'sold', price, { piece: p.id, seat: buyer });
  }
  s.sale = { piece: p.id, seller: p.seller, buyer, price, tied, unsold: buyer == null };
  enter(s, 'sold'); s.tied = []; ctx.emit('hammer', s.sale); ctx.timer(TIME.sold, 'step');
}
function nextLot(s, ctx) { s.turn++; if (s.turn < 4) startPitch(s, ctx); else { s.signed = [false, false, false, false]; gentle(s, ctx, 'insure'); ctx.emit('insure'); } }
function sign(s, seat, ids) {
  s.locks[seat] = ids; s.policies[seat] = ids.slice(); s.signed[seat] = true;
  if (ids.length > 1) { money(s, seat, 'premium', -CONFIG.SECOND_POLICY_COST, { piece: ids[1] }); s.bank.premiums += CONFIG.SECOND_POLICY_COST; }
}
// Pure, so it can be tested: which two pieces hang, and what the candle had to decide.
function drawThreat(noms, others, rng) {
  const count = {}; noms.forEach((id) => { if (id) count[id] = (count[id] || 0) + 1; });
  const num = (id) => (id[0] === 'H' ? 0 : 10) + Number(id.slice(1));
  const pins = Object.keys(count).map((piece) => ({ piece, count: count[piece] })).sort((a, b) => b.count - a.count || num(a.piece) - num(b.piece));
  const drawn = [], sure = []; let tie = null;
  const candle = (among, places) => { const picks = rng.shuffle(among).slice(0, places); drawn.push(...picks); tie = { among, places, picks }; };
  for (const c of [...new Set(pins.map((p) => p.count))]) {
    const level = pins.filter((p) => p.count === c).map((p) => p.piece), room = 2 - sure.length - drawn.length;
    if (room <= 0) break;
    if (level.length <= room) sure.push(...level); else candle(level, room);
  }
  if (sure.length + drawn.length < 2) candle(others.filter((id) => !count[id]), 2 - sure.length - drawn.length);
  const two = [...sure, ...drawn], level = (count[two[0]] || 0) === (count[two[1]] || 0);
  return { pins, tie, threat: level ? rng.shuffle(two) : two };
}
function startDraw(s, ctx) {
  const d = drawThreat(s.locks, standing(s).map((p) => p.id), ctx.rng);
  enter(s, 'draw', 'pins'); s.pins = d.pins; s.tie = d.tie; s.threat = d.threat;
  ctx.emit('pins', { pins: s.pins }); ctx.timer(TIME.pins, 'step');
}
function startQuestions(s, ctx) {
  const [a, b] = s.threat.map((id) => find(s, id));
  s.sessions = a.owner === b.owner ? [{ owner: a.owner, pieces: [a.id, b.id] }] : [a, b].map((p) => ({ owner: p.owner, pieces: [p.id] }));
  s.session = 0; startSession(s, ctx);
}
function startSession(s, ctx) {
  enter(s, 'question'); const q = s.sessions[s.session], about = q.pieces.map((id) => find(s, id));
  const suits = (need) => !need || (need === 'two' ? s.sessions.length > 1 : need === 'bought' ? about.every((p) => p.price != null) : about.every((p) => p.kind === 'lot'));
  const k = s.excuses.findIndex((i) => suits(EXCUSES[i][1]));
  s.excuse = EXCUSES[s.excuses.splice(k, 1)[0]][0];
  const asks = ctx.rng.shuffle(QUESTIONS.filter((x) => suits(x[1])));
  s.questions = SEATS.map((i) => (i === q.owner ? null : asks[i][0]));
  // A robot has nothing to say, so its session ends as soon as a person could have ended it.
  const robot = (ctx.players || []).some((p) => p.seat === q.owner && p.bot), full = robot ? TIME.restAfter : s.sessions.length > 1 ? TIME.question : TIME.questionBoth;
  s.restWhen = full - TIME.restAfter; // time left from which the owner may end it
  ctx.emit('question', { owner: q.owner, pieces: q.pieces }); ctx.timer(full, 'step');
}
function endSession(s, ctx) { s.session++; if (s.session < s.sessions.length) startSession(s, ctx); else { gentle(s, ctx, 'ropes'); ctx.emit('ropes'); } }
function startFall(s, ctx) {
  s.pulledBy = s.locks.slice(); s.pulls = s.threat.map((id) => s.pulledBy.filter((x) => x === id).length);
  s.falling = single(s) ? [s.threat[s.pulls[0] > s.pulls[1] ? 0 : 1]] : s.threat.filter((_, i) => s.pulls[i] > 0);
  enter(s, 'fall', 'counts'); ctx.emit('counts', { pulls: s.pulls }); ctx.timer(TIME.counts, 'step');
}
function wreckNext(s, ctx) {
  const last = s.items[s.items.length - 1];
  if (last && s.step === 'truth') {
    const p = find(s, last.piece); s.step = 'policy'; last.insured = p.open.insured = s.policies[p.owner].includes(p.id);
    ctx.emit('policy', last); return ctx.timer(TIME.policy, 'step');
  }
  if (last && s.step === 'policy') { s.step = 'pay'; payOut(s, last); ctx.emit('pay', last); return ctx.timer(TIME.pay, 'step'); }
  if (s.items.length === s.falling.length) return endRound(s, ctx);
  const p = find(s, s.falling[s.items.length]);
  p.open.truth = true; enter(s, 'wreckage', 'truth');
  s.items.push({ piece: p.id, owner: p.owner, estimate: p.estimate, truth: word(p), collapse: p.genuine ? null : p.collapse, insured: null, payment: null });
  ctx.emit('truth', s.items[s.items.length - 1]); ctx.timer(TIME.truth, 'step');
}
function payOut(s, item) {
  if (item.insured) {
    money(s, item.owner, 'insurance', item.estimate, { piece: item.piece }); s.bank.insurance += item.estimate;
    item.payment = { to: 'owner', seat: item.owner, amount: item.estimate };
  } else if (item.truth === 'genuine') {
    const who = SEATS.filter((i) => s.pulledBy[i] === item.piece), each = item.estimate / 2;
    who.forEach((i) => { money(s, i, 'rope', each, { piece: item.piece }); s.bank.ropes += each; });
    item.payment = { to: 'pullers', each, pullers: who.length };
  } else item.payment = { to: 'nobody' };
}
function endRound(s, ctx) {
  s.policies = [[], [], [], []]; s.signed = [false, false, false, false];
  s.history.push({ round: s.round, lots: currentLots(s).map((p) => p.id), pins: s.pins, pulls: s.threat.map((piece, i) => ({ piece, pulls: s.pulls[i] })),
    fell: s.items, envelopes: s.envelopes.filter((e) => e.round === s.round).length });
  enter(s, 'roundEnd'); ctx.emit('roundEnd', { round: s.round }); ctx.timer(TIME.roundEnd, 'step');
}
function valueNext(s, ctx) {
  if (s.phase !== 'valuation') {
    enter(s, 'valuation');
    s.order = standing(s).sort((a, b) => a.estimate - b.estimate || a.round - b.round || a.lot - b.lot || a.owner - b.owner).map((p) => p.id);
  }
  if (s.tapped.length === s.order.length) return startAward(s, 'swindle', ctx);
  const p = find(s, s.order[s.tapped.length]); p.open.truth = true;
  const item = { piece: p.id, owner: p.owner, truth: word(p), worth: p.genuine ? p.estimate : 0, collapse: p.genuine ? null : p.collapse };
  s.tapped.push(item); ctx.emit('valued', item); ctx.timer(p.kind === 'lot' ? TIME.valueLot : TIME.valueHeirloom, 'step');
}
const awardTime = (s, step) => (step === 'envelopes' ? Math.min(TIME.awardMax, TIME.award + TIME.perEnvelope * s.envelopes.length) : TIME.award);
function startAward(s, step, ctx) {
  if (!s.awards) {
    let swindle = null, disaster = null;
    for (const p of s.pieces) if (!p.genuine && p.price && (!swindle || p.price > swindle.price)) swindle = { piece: p.id, seller: p.seller, buyer: p.owner, price: p.price, round: p.round };
    for (const h of s.history) for (const f of h.fell) if (f.insured && (!disaster || f.estimate > disaster.amount)) disaster = { piece: f.piece, owner: f.owner, amount: f.estimate, round: h.round };
    s.awards = { swindle, disaster, envelopes: s.envelopes.map((e) => ({ round: e.round, when: e.when, from: e.from, to: e.to, amount: e.amount, note: e.note })) };
  }
  enter(s, 'awards', step); ctx.emit('award', { step });
  ctx.timer(awardTime(s, step), 'step');
}
function startPurses(s, ctx) {
  const rows = SEATS.map((seat) => { const good = ownedBy(s, seat).filter((p) => p.genuine), treasures = good.reduce((n, p) => n + p.estimate, 0);
    return { seat, coins: s.coins[seat], treasures, genuine: good.length, total: s.coins[seat] + treasures }; });
  s.purses = rows; enter(s, 'purses'); ctx.emit('purses'); ctx.timer(TIME.purses, 'step');
}
const beats = (a, b) => a.total > b.total || (a.total === b.total && a.genuine > b.genuine);
const placed = (s) => s.purses.map((r) => ({ ...r, place: 1 + s.purses.filter((o) => beats(o, r)).length }));
const winners = (s) => placed(s).filter((r) => r.place === 1).map((r) => r.seat);

// The next thing that happens when nobody has to act.
function step(s, ctx) {
  switch (s.phase) {
    case 'intro': return startRound(s, ctx);
    case 'deal': return startPitch(s, ctx);
    case 'pitch': return startBid(s, ctx);
    case 'sold':
      if (s.sale.unsold) return nextLot(s, ctx);
      gentle(s, ctx, 'letter', 'sealed'); return ctx.emit('letter', { stage: 'sealed', buyer: s.sale.buyer });
    case 'letter':
      if (s.step !== 'open') return nextLot(s, ctx);
      s.step = 'folded'; ctx.emit('letter', { stage: 'folded', buyer: s.sale.buyer }); return ctx.timer(TIME.folded, 'step');
    case 'draw':
      if (s.step === 'pins' && s.tie) { s.step = 'candle'; ctx.emit('candle', { among: s.tie.among, picks: s.tie.picks }); return ctx.timer(TIME.candle, 'step'); }
      if (s.step !== 'placed') { s.step = 'placed'; ctx.emit('placed', { threat: s.threat }); return ctx.timer(TIME.placed, 'step'); }
      return startQuestions(s, ctx);
    case 'question': return endSession(s, ctx);
    case 'fall':
      if (s.step === 'counts') { s.step = 'hold'; ctx.emit('hold'); return ctx.timer(TIME.hold, 'step'); }
      if (s.step === 'hold') { s.step = 'crash'; s.falling.forEach((id) => { find(s, id).state = 'smashed'; }); ctx.emit('crash', { pieces: s.falling }); return ctx.timer(TIME.crash, 'step'); }
      return wreckNext(s, ctx);
    case 'wreckage': return wreckNext(s, ctx);
    case 'roundEnd': return s.round < CONFIG.ROUNDS ? startRound(s, ctx) : valueNext(s, ctx);
    case 'valuation': return valueNext(s, ctx);
    case 'awards': return s.step === 'swindle' ? startAward(s, 'disaster', ctx) : s.step === 'disaster' ? startAward(s, 'envelopes', ctx) : startPurses(s, ctx);
    case 'purses': enter(s, 'results'); ctx.clearTimer(); return ctx.emit('results');
    default: return undefined;
  }
}
// A gentle phase moves on once nobody is left to wait for.
function settle(s, ctx) {
  if (waiting(s).length) return;
  if (s.phase === 'bid') endBid(s, ctx);
  else if (s.phase === 'insure') { gentle(s, ctx, 'nominate'); ctx.emit('nominate'); }
  else if (s.phase === 'nominate') startDraw(s, ctx);
  else if (s.phase === 'ropes') startFall(s, ctx);
}
function carryOn(s, ctx) {
  const rng = ctx.rng, late = waiting(s);
  if (s.phase === 'tie') return sell(s, rng.pick(s.tied), s.price, true, ctx);
  if (s.phase === 'letter') { find(s, s.sale.piece).read = true; return nextLot(s, ctx); }
  for (const i of late) {
    if (s.phase === 'bid') s.locks[i] = 0;
    else if (s.phase === 'insure') sign(s, i, [rng.pick(ownedBy(s, i)).id]);
    else if (s.phase === 'nominate') s.locks[i] = rng.pick(targets(s, i));
    else if (s.phase === 'ropes') s.locks[i] = rng.pick(s.threat);
  }
  settle(s, ctx);
}
function timeout(s, name, ctx) {
  if (!GENTLE[s.phase] || (s.phase === 'letter' && s.step !== 'sealed')) return void step(s, ctx);
  if (s.patience === 0) { s.patience = 1; ctx.emit('gutter', { seats: waiting(s) }); ctx.timer(TIME.late, 'gentle'); }
  else if (s.patience === 1) { s.patience = 2; ctx.timer(TIME.carryOn, 'gentle'); }
  else carryOn(s, ctx);
}

// ---------- actions ----------
const macNext = (s) => ['intro', 'deal', 'roundEnd', 'awards'].includes(s.phase);
const sceneTime = (s) => (s.phase === 'awards' ? awardTime(s, s.step) : TIME[s.phase]);
function can(s, seat) {
  const list = [], must = waiting(s).includes(seat);
  if (must) list.push({ bid: 'bid', tie: 'chooseBuyer', letter: 'openLetter', insure: 'insure', nominate: 'nominate', ropes: 'pull' }[s.phase]);
  if ((s.phase === 'intro' || s.phase === 'roundEnd') && !s.ready.includes(seat)) list.push('ready');
  if (s.phase === 'pitch' && currentLot(s).seller === seat) list.push('donePitch');
  if (s.phase === 'question' && s.sessions[s.session].owner === seat) list.push('rest');
  if (post(s) && s.sentThisRound[seat] < CONFIG.ENVELOPES) list.push('envelope');
  return list;
}
const REFUSE = {
  bid: 'You cannot bid now.', chooseBuyer: 'There is no tie for you to settle.', openLetter: 'There is no letter for you to open.', insure: 'You cannot insure anything now.',
  nominate: 'You cannot nominate now.', pull: 'You cannot pull a rope now.', ready: 'Nothing to agree to yet.', donePitch: 'You are not selling right now.', rest: 'Nobody is questioning you.',
};
function action(s, seat, a, ctx) {
  const type = a && a.type;
  if (seat === -1) {
    if (type === 'next' && macNext(s)) { // the second half of a double click must not skip the next scene
      return ctx.timeLeft() > sceneTime(s) - TIME.nextAfter ? 'One click is enough.' : void step(s, ctx);
    }
    if (type === 'carryOn' && s.patience === 2) return void carryOn(s, ctx);
    return 'That is not possible right now.';
  }
  if (!SEATS.includes(seat) || typeof type !== 'string') return 'You cannot do that.';
  if (type === 'envelope') return envelope(s, seat, a, ctx);
  if (!Object.prototype.hasOwnProperty.call(REFUSE, type)) return 'You cannot do that.';
  if (!can(s, seat).includes(type)) {
    const mine = { bid: 'bid', insure: 'insure', nominate: 'nominate', ropes: 'pull' }[s.phase];
    return mine === type && s.locks[seat] != null ? 'That is already sealed.' : REFUSE[type];
  }
  const seal = (what, value) => { s.locks[seat] = value; ctx.emit('sealed', { seat, what }); settle(s, ctx); };
  switch (type) {
    case 'ready':
      s.ready = [...s.ready, seat].sort(); if (s.ready.length === 4) step(s, ctx); return undefined;
    case 'rest': // the others get at least ten seconds of questions
      if (ctx.timeLeft() > s.restWhen) return 'Not yet. Let them ask you something first.';
      return void step(s, ctx);
    case 'donePitch': return void step(s, ctx);
    case 'bid':
      if (!Number.isInteger(a.amount) || a.amount < 0) return 'Bid a whole number of coins.';
      if (a.amount > s.coins[seat]) return 'You do not have that many coins.';
      return seal('bid', a.amount);
    case 'chooseBuyer':
      if (!Number.isInteger(a.seat) || !s.tied.includes(a.seat)) return 'Pick one of the tied bidders.';
      return void sell(s, a.seat, s.price, true, ctx);
    case 'openLetter':
      find(s, s.sale.piece).read = true; s.step = 'open'; s.patience = 0;
      ctx.emit('letter', { stage: 'open', buyer: seat }); return void ctx.timer(TIME.open, 'step');
    case 'insure': {
      const ids = a.pieces, mine = ownedBy(s, seat).map((p) => p.id);
      if (!Array.isArray(ids) || !ids.length) return 'Pick a piece to insure. It is free.';
      if (ids.length > CONFIG.POLICIES[s.round]) return s.round === 1 ? 'You can insure only one piece this round.' : 'You can insure two pieces at most.';
      if (!ids.every((id) => typeof id === 'string' && mine.includes(id))) return 'You can only insure a piece you own.';
      if (new Set(ids).size !== ids.length) return 'Pick two different pieces.';
      if (ids.length > 1 && s.coins[seat] < CONFIG.SECOND_POLICY_COST) return `Insuring a second piece costs ${CONFIG.SECOND_POLICY_COST} coins, and you do not have them.`;
      sign(s, seat, ids.slice()); return seal('policy', ids.slice());
    }
    case 'nominate':
      if (typeof a.piece !== 'string' || !targets(s, seat).includes(a.piece)) return 'Nominate a standing piece that belongs to someone else.';
      return seal('nomination', a.piece);
    case 'pull':
      if (typeof a.piece !== 'string' || !s.threat.includes(a.piece)) return 'Pull one of the two ropes.';
      return seal('rope', a.piece);
    default: return 'You cannot do that.';
  }
}
function envelope(s, seat, a, ctx) {
  if (!post(s)) return 'Too late. Your coins are safe.';
  if (s.sentThisRound[seat] >= CONFIG.ENVELOPES) return 'You have no envelopes left this round.';
  if (!Number.isInteger(a.to) || a.to < 0 || a.to > 3 || a.to === seat) return 'Choose another player.';
  if (!Number.isInteger(a.amount) || a.amount < 0) return 'Send a whole number of coins.';
  if (a.amount > s.coins[seat]) return 'You do not have that many coins.';
  if (a.amount > room(s, seat)) return room(s, seat) ? `Your envelopes can hold only ${room(s, seat)} more this round.` : `You have sent ${CONFIG.ENVELOPE_COINS} coins this round. Empty envelopes only.`;
  if (!Number.isInteger(a.note) || a.note < 0 || a.note >= notesNow(s).length) return 'Choose a note.';
  s.sentThisRound[seat]++;
  s.envelopes.push({ id: s.envelopes.length + 1, round: s.round, when: s.phase, from: seat, to: a.to, amount: a.amount, note: notesNow(s)[a.note] });
  if (a.amount) { money(s, seat, 'sent', -a.amount, { seat: a.to }); money(s, a.to, 'received', a.amount, { seat }); }
  ctx.emit('envelope', { wait: ctx.rng.range(3000, 8000) });
  return undefined;
}

// ---------- views ----------
function publicPiece(p) {
  const { id, kind, name, short, base, material, tint, extra, extraKind, estimate, round, lot, seller, owner, price, unsold, state } = p;
  return { id, kind, name, short, base, material, tint, extra, extraKind, estimate, round, lot, seller, owner, price, unsold, state,
    truth: p.open.truth ? word(p) : null, insured: p.open.insured, collapse: p.open.truth && !p.genuine ? p.collapse : null };
}
const board = (s) => s.pieces.filter((p) => p.round <= s.round).map(publicPiece);
// Coins anybody at the table could have counted: 20, sales, purchases and insurance paid out. Never the true purse.
const reckoned = (s, seat) => s.pieces.reduce((n, p) => n + (p.seller === seat ? p.price || 0 : 0) - (p.owner === seat ? p.price || 0 : 0)
  + (p.owner === seat && p.open.insured && !s.items.some((x) => x.piece === p.id && !x.payment) ? p.estimate : 0), CONFIG.START_COINS);
const sessionView = (s) => ({ index: s.session, of: s.sessions.length, owner: s.sessions[s.session].owner, pieces: s.sessions[s.session].pieces });
const lockedSeats = (s) => SEATS.filter((i) => s.locks[i] != null);

function table(s) {
  const lot = currentLot(s);
  const v = { phase: s.phase, waiting: waiting(s), patience: s.patience, next: macNext(s), round: s.round, rounds: CONFIG.ROUNDS,
    estates: SEATS.map((seat) => { const own = ownedBy(s, seat); return { seat, estate: ESTATES[seat].estate, crest: ESTATES[seat].crest, pieces: own.map((p) => p.id), paper: own.reduce((n, p) => n + p.estimate, 0), reckoned: reckoned(s, seat) }; }),
    pieces: board(s), lots: currentLots(s).map((p) => p.id), lot: lot ? lot.id : null, turn: s.turn, history: s.history, lastCall: lastCall(s) };
  switch (s.phase) {
    case 'intro': v.ready = s.ready; break;
    case 'deal': v.forgeries = CONFIG.FORGERIES; v.first = currentLots(s)[0].seller; break;
    case 'pitch': v.seller = lot.seller; break;
    case 'bid': v.seller = lot.seller; v.bidders = bidders(s); v.locked = lockedSeats(s); break;
    case 'tie': v.seller = lot.seller; v.tied = s.tied; v.price = s.price; break;
    case 'sold': v.sale = s.sale; break;
    case 'letter': v.sale = s.sale; v.buyer = s.sale.buyer; v.stage = s.step; break;
    case 'insure': v.signers = SEATS.filter((i) => allowed(s, i) > 0); v.locked = lockedSeats(s); v.allowed = CONFIG.POLICIES[s.round]; v.premium = CONFIG.SECOND_POLICY_COST; break;
    case 'nominate': v.locked = lockedSeats(s); break;
    case 'draw': v.step = s.step; v.pins = s.pins; v.needsCandle = !!s.tie; v.tie = s.step === 'pins' ? null : s.tie; v.threat = s.step === 'placed' ? s.threat : []; break;
    case 'question': v.threat = s.threat; v.session = sessionView(s); v.voters = voters(s); break;
    case 'ropes': v.threat = s.threat; v.voters = voters(s); v.locked = lockedSeats(s); v.single = single(s); break;
    case 'fall': v.step = s.step; v.threat = s.threat; v.pulls = s.pulls; v.falling = s.step === 'crash' ? s.falling : []; v.single = single(s); break;
    case 'wreckage': v.threat = s.threat; v.index = s.items.length - 1; v.of = s.falling.length; v.step = s.step; v.items = s.items; break;
    case 'roundEnd': v.ready = s.ready; v.last = s.history[s.history.length - 1]; break;
    case 'valuation': v.order = s.order; v.index = s.tapped.length - 1; v.tapped = s.tapped;
      v.worth = SEATS.map((i) => s.tapped.reduce((n, x) => n + (x.owner === i ? x.worth : 0), 0)); break;
    case 'awards': v.step = s.step; v.swindle = s.awards.swindle;
      if (s.step !== 'swindle') v.disaster = s.awards.disaster;
      if (s.step === 'envelopes') v.envelopes = s.awards.envelopes; break;
    case 'purses': v.purses = s.purses; break;
    case 'results': v.purses = placed(s); v.winners = winners(s); Object.assign(v, s.awards); break;
    default:
  }
  return v;
}

function phone(s, seat) {
  const wait = waiting(s), lot = currentLot(s), ask = can(s, seat);
  const unsoldLot = currentLots(s).find((p) => p.seller === seat && p.state === 'lot');
  const letters = (e) => ({ id: e.id, round: e.round, when: e.when, amount: e.amount, note: e.note });
  const v = { phase: s.phase, yourMove: wait.includes(seat), can: ask, patience: s.patience, round: s.round, rounds: CONFIG.ROUNDS,
    estate: ESTATES[seat].estate, crest: ESTATES[seat].crest, coins: s.coins[seat], waiting: wait,
    owned: ownedBy(s, seat).map((p) => { const insured = s.signed[seat] ? s.policies[seat].includes(p.id) : null, say = (x) => (p.read ? consequence(p.genuine, x, p.estimate) : null);
      return { ...publicPiece(p), truth: p.read ? word(p) : null, unread: !p.read, insured, consequence: say(insured === true), ifInsured: say(true), ifUninsured: say(false) }; }),
    sold: s.pieces.filter((p) => p.seller === seat && p.price != null).map((p) => ({ ...publicPiece(p), truth: word(p) })),
    pieces: board(s), lots: currentLots(s).map((p) => p.id), lot: lot ? lot.id : null, ledger: s.ledger[seat],
    myLot: unsoldLot ? { piece: unsoldLot.id, order: unsoldLot.lot, truth: word(unsoldLot), line: unsoldLot.line } : null,
    envelopes: { open: post(s), lastCall: lastCall(s), left: CONFIG.ENVELOPES - s.sentThisRound[seat], max: CONFIG.ENVELOPES, room: room(s, seat), limit: CONFIG.ENVELOPE_COINS, notes: notesNow(s),
      received: s.envelopes.filter((e) => e.to === seat).map((e) => ({ ...letters(e), from: e.from })),
      sent: s.envelopes.filter((e) => e.from === seat).map((e) => ({ ...letters(e), to: e.to })) } };
  switch (s.phase) {
    case 'intro': v.ready = s.ready.includes(seat); break;
    case 'roundEnd': v.ready = s.ready.includes(seat); v.pulled = s.pulledBy[seat]; break;
    case 'deal': case 'pitch': {
      if (s.phase === 'pitch') v.seller = lot.seller;
      const mine = currentLots(s).find((p) => p.seller === seat);
      v.selling = s.phase === 'pitch' && lot.seller === seat;
      v.yourLot = s.phase === 'deal' || v.selling ? { piece: mine.id, order: mine.lot, truth: word(mine), line: mine.line } : null; break;
    }
    case 'bid': v.role = lot.seller === seat ? 'seller' : 'bidder'; v.max = s.coins[seat]; v.locked = s.locks[seat]; break;
    case 'tie': v.seller = lot.seller; v.tied = s.tied; v.price = s.price; break;
    case 'sold': v.sale = s.sale; break;
    case 'letter': v.buyer = s.sale.buyer; v.stage = s.step;
      v.letter = s.sale.buyer === seat ? { piece: s.sale.piece, price: s.sale.price, truth: s.step === 'open' ? word(find(s, s.sale.piece)) : null } : null; break;
    case 'insure': v.allowed = allowed(s, seat); v.premium = CONFIG.SECOND_POLICY_COST; v.locked = s.locks[seat]; break;
    case 'nominate': v.targets = targets(s, seat); v.locked = s.locks[seat]; break;
    case 'draw': v.threat = s.step === 'placed' ? s.threat : []; break;
    case 'question': v.session = sessionView(s); v.voters = voters(s); v.role = v.session.owner === seat ? 'owner' : 'asker';
      v.excuse = v.role === 'owner' ? s.excuse : null; v.suggestion = s.questions[seat]; v.restWhen = s.restWhen; break;
    case 'ropes': v.threat = s.threat; v.single = single(s); v.role = voters(s).includes(seat) ? 'voter' : 'owner'; v.locked = s.locks[seat];
      v.ropes = v.role === 'voter' ? s.threat.map((id) => { const p = find(s, id); return { piece: id, owner: p.owner, pays: p.estimate / 2, truth: p.seller === seat || p.open.truth ? word(p) : null }; }) : []; break;
    case 'results': v.purses = placed(s); v.final = v.purses[seat]; v.winners = winners(s); break;
    default:
  }
  return v;
}

function over(s) {
  if (s.phase !== 'results') return null;
  const rows = placed(s), win = winners(s), sorted = rows.slice().sort((a, b) => a.place - b.place), top = sorted[0], gap = top.total - sorted[1].total;
  const paidTo = (seat) => s.history.reduce((n, h) => n + h.fell.reduce((m, f) => m + (f.insured && f.owner === seat ? f.estimate : 0), 0), 0), claims = paidTo(top.seat);
  const mostPaid = s.awards.disaster && s.awards.disaster.owner === top.seat && SEATS.every((i) => paidTo(i) <= claims), finest = rows.every((r) => r.treasures <= top.treasures); // a headline must be true
  const swindles = s.pieces.filter((p) => !p.genuine && p.price && p.seller === top.seat).length;
  const headline = win.length > 1 ? 'A fortune divided' : gap === 0 ? 'Good taste settles it' : gap === 1 ? 'Saved by a single coin'
    : claims >= 18 ? (mostPaid ? 'A most profitable disaster' : 'Saved by the insurers') : top.treasures >= 24 && finest ? 'The finest collection still standing'
    : swindles >= 2 ? 'Honesty was never for sale' : 'The last solvent aristocrat';
  return { headline, detail: `Final fortunes: ${sorted.map((r) => r.total).join(', ')}.${win.length === 1 && gap === 0 ? ' Level on wealth, so more genuine pieces wins.' : ''}${win.length === 1 && claims ? ` The winner collected ${claims} from the insurers.` : ''}`, winners: win };
}

// ---------- robots ----------
// They see only their phone. Each has a temperament that stays the same all game.
const STYLES = ['cautious', 'schemer', 'hoarder'];
function odds(v) { // chance that each piece is genuine, from what this seat may know: two forgeries per round
  const known = {}, p = {};
  v.pieces.concat(v.sold, v.owned).forEach((x) => { if (x.truth) known[x.id] = x.truth; });
  if (v.myLot) known[v.myLot.piece] = v.myLot.truth;
  for (let r = 0; r <= v.round; r++) {
    const lots = v.pieces.filter((x) => x.round === r), unknown = lots.filter((x) => !known[x.id]).length;
    const good = 4 - CONFIG.FORGERIES - lots.filter((x) => known[x.id] === 'genuine').length;
    lots.forEach((x) => { p[x.id] = known[x.id] ? (known[x.id] === 'genuine' ? 1 : 0) : good / unknown; });
  }
  return p;
}
function bot(v, seat, rng, style) {
  if (!v.yourMove) return v.can.includes('ready') ? { type: 'ready' } : v.can.includes('donePitch') ? { type: 'donePitch' } : v.can.includes('rest') ? { type: 'rest' } : null;
  const first = v.pieces.find((p) => p.id === 'L1'), temper = style || STYLES[(seat + (first ? first.name.length : 0)) % 3];
  const p = odds(v), piece = (id) => v.pieces.find((x) => x.id === id), noise = (n) => (rng.int(1001) / 500 - 1) * n;
  const best = (ids, score) => ids.map((id) => [id, score(piece(id))]).sort((a, b) => b[1] - a[1])[0][0];
  const wild = temper === 'random';
  if ((v.phase === 'insure' || v.phase === 'nominate' || v.phase === 'ropes') && v.can.includes('envelope') && rng.chance(0.07)) {
    const to = (seat + rng.range(1, 3)) % 4, keep = v.phase === 'insure' ? 2 : 0;
    return { type: 'envelope', to, amount: Math.max(0, Math.min(v.coins - keep, v.envelopes.room, rng.int(4))), note: v.phase === 'ropes' ? rng.range(3, 5) : rng.int(NOTES.length) };
  }
  switch (v.phase) {
    case 'bid': {
      if (wild) return { type: 'bid', amount: rng.int(Math.min(v.max, piece(v.lot).estimate) + 1) };
      const x = piece(v.lot), left = (CONFIG.ROUNDS - v.round) * 4 + 4 - x.lot; // keep something for later lots
      const rate = { cautious: 0.49, schemer: 0.46, hoarder: 0.54 }[temper];
      const value = x.estimate * (p[x.id] * rate + (temper === 'schemer' ? 0.16 : 0.15)) + noise(1.6);
      if (value < 3.5 && rng.chance(0.4)) return { type: 'bid', amount: 0 };
      return { type: 'bid', amount: Math.max(0, Math.min(v.max, Math.round(value), left > 3 ? Math.ceil(v.max * 0.7) : v.max)) };
    }
    case 'tie': return { type: 'chooseBuyer', seat: rng.pick(v.tied) };
    case 'letter': return { type: 'openLetter' };
    case 'insure': {
      const score = (x) => { const mine = v.owned.find((o) => o.id === x.id); if (wild) return noise(1);
        const like = mine.truth === 'genuine' ? { cautious: 1.05, schemer: 0.8, hoarder: 1 }[temper] : { cautious: 0.95, schemer: 1.3, hoarder: 1.1 }[temper];
        return x.estimate * like * (x.round === v.round ? 1.15 : 1) + noise(3); };
      const list = v.owned.map((x) => [x.id, score(x)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
      const second = list.length > 1 && v.allowed > 1 && v.coins >= v.premium + 3 && piece(list[1]).estimate >= 8 && rng.chance({ cautious: 0.45, schemer: 0.7, hoarder: 0.55, random: 0.5 }[temper]);
      return { type: 'insure', pieces: list.slice(0, second ? 2 : 1) };
    }
    case 'nominate': // likely to be genuine, worth a lot, and perhaps belonging to somebody who looks rich
      return { type: 'nominate', piece: best(v.targets, (x) => (wild ? noise(1) : x.estimate * (0.65 + 0.35 * p[x.id]) * (x.kind === 'heirloom' ? 1.15 : 1) + noise(4.5))) };
    case 'ropes': { // gain half if genuine and uninsured, and do not hand an insurer's cheque to a rival
      const score = (id) => { const x = piece(id), sure = x.kind === 'heirloom' ? 0.25 : 0.45, g = p[id];
        return wild ? noise(1) : g * (1 - sure) * x.estimate * 0.75 - sure * (1 - g) * x.estimate * 0.33 + noise(1.6); };
      return { type: 'pull', piece: best(v.threat, (x) => score(x.id)) };
    }
    default: return null;
  }
}

module.exports = { init, action, timeout, table, phone, over, bot, CONFIG, TIME, GENTLE, NOTES, QUESTIONS, EXCUSES, drawThreat, waiting, STYLES };
