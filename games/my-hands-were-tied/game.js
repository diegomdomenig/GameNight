'use strict';
// My Hands Were Tied: all rules. See VIEWS.md for what each screen receives.

// ---------- numbers: every on-screen number comes from here ----------
// Raised after the balance simulations (see VIEWS.md, Decisions): BRIBE 4 to 5, FRESH 3 to 5, APOLOGY 2 to 3.
const C = {
  TERMS: 4, ISSUES: 3, EVEN_SPLIT: 0.75,
  START_HEARTS: 3, MAX_HEARTS: 6,
  VOTE_POINTS: 3, HEART_POINTS: 1, FRESH: 5, FRESH_TERM: 3,
  WIN_COINS: 2, BACKED_COINS: 1,
  BAG: { tape: 2, bribe: 3, blank: 1 },
  BRIBE: 5, KEEP: 1, CONFESS: -1, CAUGHT: -2, VINDICATED: 1,
  REWARD: 2, APOLOGY: 3, LEAK_TERM: 2, MEMOIR: 3, PENSION: 4,
};
// Milliseconds. Choices have one generous timer (the spec's time plus its grace, and a little more).
const MS = {
  intro: 9000, sign: 3600, signsDone: 4400, manifestoFirst: 100000, manifesto: 75000, posters: 8000,
  hustings: 75000, lastWords: 15000, vote: 60000,
  ballots: 5000, points: 5000, goose: 4500, winner: 5000,
  governFirst: 100000, govern: 75000, promise: 3800, result: 5000, excuse: 25000, verdict: 40000, paddles: 3600, envelope: 6500,
  law: 6000, termEnd: 9000, guess: 60000,
  memoirOpen: 3000, slipQuick: 2800, slipLie: 6000, lies: 6000, guesses: 7000, purse: 4000,
};

const I = (slot, short, text, a, b, phrase, lawA, lawB) => ({ slot, short, text, sides: [a, b], phrase, laws: [lawA, lawB] });
// In the spec's order (its ISSUE 1 is id 1). Two in a row share a place in town.
const ISSUES = [
  I('S12', 'goose', 'The giant goose. It has opinions.', 'KNIGHT IT', 'DEPORT IT', 'goose regulations', 'the goose shall be addressed as SIR GOOSE.', 'the goose is GONE ABROAD. It kept the suitcase.'),
  I('S12', 'queue', 'The town queue. Nobody knows what it is for.', 'MAKE IT LONGER', 'SEND IT HOME', 'the Queue Preservation Act', 'the queue shall be LONGER. Please stand behind it.', 'the queue is SENT HOME. One man has asked to stay.'),
  I('S1', 'sun', 'The sun is too bright.', 'GIVE IT SUNGLASSES', 'BUILD A PARASOL', 'a solar planning dispute', 'the sun shall wear SUNGLASSES.', 'the sun shall stay behind a PARASOL.'),
  I('S1', 'cloud', 'A small cloud keeps following the postman.', 'ADOPT IT', 'FINE IT', 'cloud custody law', 'the cloud is ADOPTED. Its name is Trevor.', 'the cloud is FINED for loitering.'),
  I('S2', 'balloon', 'The town balloon needs a purpose.', 'MAKE IT A HOTEL', 'MAKE IT A JAIL', 'hot air quotas', 'the balloon is a HOTEL. Check out before landing.', 'the balloon is a JAIL. Escape is not advised.'),
  I('S2', 'pigeons', 'The pigeons have become too confident.', 'GIVE THEM UNIFORMS', 'CHARGE THEM RENT', 'an ancient pigeon treaty', 'pigeons shall fly in UNIFORM.', 'pigeons shall pay RENT, in advance.'),
  I('S3', 'hill', 'The next town has a taller hill.', 'MAKE OURS TALLER', 'FLATTEN IT', 'the gradient committee', 'our hill shall be TALLER, by two layers.', 'the hill is FLAT. Mind the former hill.'),
  I('S3', 'windmill', 'The windmill looks tired.', 'TURN IT BACKWARDS', 'LET IT SLEEP', 'wind paperwork', 'the windmill shall turn BACKWARDS.', 'the windmill shall SLEEP. Quiet, please.'),
  I('S4', 'lighthouse', 'Our lighthouse is 90 miles from the sea.', 'BUILD IT A SEA', 'TEACH IT TO DANCE', 'inland maritime law', 'the lighthouse shall have a SEA. A small one.', 'the lighthouse shall DANCE.'),
  I('S4', 'volcano', 'We have a volcano. It is quite small.', 'PUT A LID ON IT', 'SELL TICKETS', 'volcano insurance', 'the volcano shall wear a LID.', 'the volcano shall sell TICKETS.'),
  I('S5', 'clock', 'The town clock is always wrong.', 'ADD A 13TH HOUR', 'HIRE A SHOUTER', 'a shortage of Tuesdays', 'the day shall have a 13TH HOUR.', 'the time shall be SHOUTED.'),
  I('S5', 'flag', 'The town needs a flag it can be proud of.', 'PUT A SAUSAGE ON IT', 'PUT A TROMBONE ON IT', 'flag licensing', 'the flag shall bear a SAUSAGE.', 'the flag shall bear a TROMBONE.'),
  I('S6', 'door', 'The town hall door is boring.', 'MAKE IT TINY', 'MAKE IT REVOLVE', 'a hinge shortage', 'the town hall door shall be TINY. Mind your head.', 'the town hall door shall REVOLVE.'),
  I('S6', 'guard', 'The town hall guard keeps falling asleep.', 'GIVE HIM A BED', 'HIRE A CACTUS', 'cactus paperwork', 'the guard shall have a BED.', 'the town hall is guarded by a CACTUS.'),
  I('S7', 'cheese shop', 'The cheese shop can be smelled from space.', 'CROWN IT', 'BOARD IT UP', 'cheese fumes', 'the cheese shop is CROWNED.', 'the cheese shop is BOARDED UP. Do not sniff.'),
  I('S7', 'hat shop', 'The hat shop wants a decision about hats.', 'HATS COMPULSORY', 'HATS BANNED', 'hat safety inspectors', 'hats are COMPULSORY, or else.', 'hats are BANNED. Hair must be faced.'),
  I('S8', 'library', 'Nobody visits the library.', 'MAKE IT A DISCO', 'LEND ONLY SPOONS', 'unpaid library fines', 'the library is a DISCO. Dance quietly.', 'the library shall lend only SPOONS.'),
  I('S8', 'laundry', 'The laundry has shrunk everybody\u2019s trousers.', 'SHORTS FOR ALL', 'STRETCH THE LOT', 'a trouser embargo', 'there shall be SHORTS FOR ALL.', 'all trousers shall be STRETCHED.'),
  I('S9', 'band', 'The town band knows one song.', 'PLAY IT LOUDER', 'PAY THEM TO STOP', 'tuba bylaws', 'the one song shall be played LOUDER.', 'the band is PAID TO STOP. Thank you.'),
  I('S9', 'bench', 'The town bench faces a wall.', 'ADD ANOTHER WALL', 'GIVE IT WHEELS', 'bench zoning', 'the bench shall have ANOTHER WALL.', 'the bench shall have WHEELS.'),
  I('S10', 'fountain', 'The fountain has run out of water.', 'RUN IT ON GRAVY', 'RUN IT ON TEA', 'gravy pressure', 'the fountain shall run on GRAVY.', 'the fountain shall run on TEA.'),
  I('S10', 'pond', 'Something lives in the pond.', 'GIVE IT A JOB', 'FIND IT A FRIEND', 'pond confidentiality', 'the thing in the pond has a JOB. It starts on Monday.', 'the thing in the pond has a FRIEND.'),
  I('S11', 'plinth', 'The plinth is empty and people are talking.', 'STATUE OF A POTATO', 'STATUE OF A LEFT SHOE', 'potato copyright', 'the plinth shall honour a POTATO.', 'the plinth shall honour a LEFT SHOE.'),
  I('S11', 'founder', 'The founder\u2019s statue has lost its nose.', 'GIVE HIM A HUGE NOSE', 'TURN HIM AROUND', 'nose procurement', 'the founder shall have a HUGE NOSE.', 'the founder shall face the OTHER WAY.'),
].map((x, k) => ({ id: k + 1, key: x.short.replace(' ', '-'), ...x }));
const POOL = ['a missing comma', 'my horoscope', 'a very old map', 'the wrong kind of ink', 'a committee of cousins', 'damp', 'a clerical sneeze', 'the fine print', 'an urgent sandwich', 'a law from 1412', 'the insurance people', 'a haunted filing cabinet', 'insufficient bunting', 'a strongly worded letter', 'the moon', 'the budget for string', 'my predecessor', 'a form with no boxes', 'a sudden public holiday', 'the town otter'];
const HATS = ['top hat', 'bowler', 'feathered hat', 'beret'];
const INTRO = [
  { key: 'promise', title: 'PROMISE', text: 'Your phone shows what you secretly want. Promise the voters whatever you like.' },
  { key: 'vote', title: 'VOTE', text: `Vote for anyone but yourself. Back the winner: 1 coin. Never mayor all game: ${C.PENSION} coins.` },
  { key: 'envelopes', title: 'ENVELOPES', text: 'The mayor opens three secret envelopes. Some promises become impossible. Others pay well if broken.' },
];
const SLIPS = {
  tape: { name: 'RED TAPE', leak: 'RED TAPE', text: 'Silly paperwork. This promise must be broken.' },
  bribe: { name: 'BRIBE', leak: 'a BRIBE', text: `${C.BRIBE} coins if you blame Red Tape and nobody checks.` },
  blank: { name: 'BLANK', leak: 'BLANK', text: 'Nothing here. It is all up to you.' },
};
const PARTS = [['laws', 'Laws'], ['elections', 'Elections'], ['bribes', 'Bribes'], ['inquiries', 'Inquiries'], ['memoirs', 'Best guess'], ['pension', 'Clean Hands Pension'], ['hearts', 'Trust hearts']];

// ---------- helpers ----------
const SEATS = [0, 1, 2, 3], NONE = () => [null, null, null, null];
const issueOf = (s, i, term = s.term) => ISSUES[s.deal[term - 1][i] - 1];
const candidates = (s) => (s.term < 1 ? [] : SEATS.filter((p) => p !== s.outgoing));
const rivals = (s) => SEATS.filter((p) => p !== s.mayor);
const purse = (s, p) => ['laws', 'elections', 'bribes', 'inquiries', 'memoirs', 'pension'].reduce((n, k) => n + s.players[p].parts[k], 0);
const score = (s, p) => purse(s, p) + s.players[p].hearts;
const isLie = (r) => r.outcome === 'excused' && !r.opened && r.slip !== 'tape';
const lies = (s, shownOnly) => SEATS.map((p) => s.records.filter((r) => r.mayor === p && isLie(r) && (!shownOnly || r.shown)).length);
const sealedRecords = (s) => s.records.filter((r) => !r.opened);
const own = (o, k) => (typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
const isSeat = (x) => Number.isInteger(x) && x >= 0 && x <= 3;
function required(s) {
  switch (s.phase) {
    case 'manifesto': return candidates(s);
    case 'vote': case 'memoirGuess': return SEATS;
    case 'govern': case 'excuse': return [s.mayor];
    case 'verdict': return rivals(s);
    default: return [];
  }
}
const waiting = (s) => required(s).filter((p) => s.answers[p] == null);
function addHearts(s, p, d) {
  const from = s.players[p].hearts, to = Math.max(0, Math.min(C.MAX_HEARTS, from + d));
  s.players[p].hearts = to;
  return { seat: p, delta: to - from, from, to };
}
const pay = (s, p, part, coins) => { s.players[p].parts[part] += coins; };

// ---------- setting up ----------
let lastSet = null; // which of the two issues each place used last time, so two games in a row never repeat one
function chooseIssues(rng) {
  const coins = ISSUES.filter((_, k) => k % 2 === 0).map(() => rng.int(2));
  const set = lastSet ? lastSet.map((x) => 1 - x) : coins;
  lastSet = set;
  return set.map((x, k) => 2 * k + x + 1);
}
function makeInterests(rng) {
  for (;;) {
    const sides = Array.from({ length: C.ISSUES }, () => {
      const order = rng.shuffle(SEATS), out = NONE();
      const few = rng.chance(C.EVEN_SPLIT) ? 2 : 1, side = few === 2 ? 0 : rng.int(2);
      order.forEach((p, k) => { out[p] = k < few ? side : 1 - side; });
      return out;
    });
    if (new Set(SEATS.map((p) => sides.map((x) => x[p]).join(''))).size < 4) continue;
    return SEATS.map((p) => { const v = rng.shuffle([3, 2, 1]); return sides.map((x, i) => ({ side: x[p], value: v[i] })); });
  }
}
function drawSlips(rng) {
  return rng.shuffle(Object.keys(C.BAG).flatMap((k) => Array(C.BAG[k]).fill(k))).slice(0, C.ISSUES);
}

function init(ctx) {
  const rng = ctx.rng, ids = rng.shuffle(chooseIssues(rng));
  const s = {
    phase: 'intro', step: 1, n: 1, term: 0, names: ctx.players.map((p) => p.name),
    deal: [0, 1, 2, 3].map((t) => ids.slice(t * C.ISSUES, (t + 1) * C.ISSUES)),
    interests: [0, 1, 2, 3].map(() => makeInterests(rng)),
    players: SEATS.map(() => ({ hearts: C.START_HEARTS, terms: 0, parts: { laws: 0, elections: 0, bribes: 0, inquiries: 0, memoirs: 0, pension: 0 }, rec: { kept: 0, confessed: 0, excused: 0, believed: 0, caught: 0, vindicated: 0 } })),
    outgoing: null, mayor: null, promises: NONE(), uturns: NONE(), open: false, ready: [false, false, false, false],
    answers: NONE(), drafts: NONE(), swap: [false, false, false, false],
    slips: null, leak: null, decisions: null, cur: null, count: null, offers: null, payday: null,
    elections: [], records: [], town: [], pool: rng.shuffle(POOL), captions: [], caption: null, guesses: null, memo: 0,
  };
  ctx.timer(MS.intro, 'intro');
  return s;
}

// ---------- moving from phase to phase ----------
function enter(s, phase, step) {
  s.phase = phase; s.step = step === undefined ? null : step; s.n++; s.answers = NONE(); s.drafts = NONE(); s.caption = null;
}
function caption(s, key, text) { if (!s.captions.includes(key)) { s.captions.push(key); s.caption = text; } }
const sealedCaption = (s) => caption(s, 'sealed', 'Sealed. It opens after term 4. Remember that face.');

function openTerm(s, ctx) {
  s.outgoing = s.mayor; s.mayor = null; s.term++;
  s.promises = NONE(); s.uturns = NONE(); s.ready = [false, false, false, false];
  s.slips = null; s.leak = null; s.decisions = null; s.cur = null; s.count = null; s.payday = null;
  enter(s, 'termOpen', 1);
  ctx.emit('termOpen', { term: s.term }); ctx.emit('sign', { i: 0 });
  ctx.timer(MS.sign, 'termOpen');
}
function toHustings(s, ctx) {
  enter(s, 'hustings'); s.open = true; s.ready = [false, false, false, false];
  caption(s, 'hustings', 'Each candidate may flip one promise. Once. In public.');
  if (s.term === C.FRESH_TERM) caption(s, 'freshRule', `From now on, anyone who has never been mayor gets ${C.FRESH} extra points.`); // before the vote, while it still matters
  if (s.term === C.TERMS && s.players.some((p) => p.terms === 0)) caption(s, 'pension', `Never been mayor by the end? That pays ${C.PENSION} coins.`);
  ctx.emit('hustings'); ctx.timer(MS.hustings, 'uturns');
}
function toVote(s, ctx) { s.open = false; enter(s, 'vote'); ctx.emit('polls'); ctx.timer(MS.vote, 'vote'); }

function toCount(s, ctx) {
  const ballots = SEATS.map((p) => ({ seat: p, for: s.answers[p] != null ? s.answers[p] : s.drafts[p] }));
  const fresh = s.term >= C.FRESH_TERM;
  const totals = candidates(s).map((p) => {
    const votes = ballots.filter((b) => b.for === p).length, hearts = s.players[p].hearts * C.HEART_POINTS;
    const bonus = fresh && s.players[p].terms === 0 ? C.FRESH : 0;
    return { seat: p, votes, votePoints: votes * C.VOTE_POINTS, hearts, fresh: bonus, total: votes * C.VOTE_POINTS + hearts + bonus };
  });
  const top = Math.max(...totals.map((t) => t.total)), tied = totals.filter((t) => t.total === top).map((t) => t.seat);
  let winner = tied[0], tie = null;
  if (tied.length > 1) {
    const least = Math.min(...tied.map((p) => s.players[p].terms)), left = tied.filter((p) => s.players[p].terms === least);
    winner = left.length > 1 ? ctx.rng.pick(left) : left[0];
    tie = { seats: tied, by: left.length > 1 ? 'goose' : 'terms', among: left };
  }
  enter(s, 'count', 'ballots');
  s.count = { ballots, totals, tie, winner, pays: [] };
  if (s.term === C.FRESH_TERM) caption(s, 'fresh', `Fresh Face: never been mayor? ${C.FRESH} extra points.`);
  ctx.emit('ballots', { ballots }); ctx.timer(MS.ballots, 'count');
}
function nextCount(s, ctx) {
  const c = s.count;
  if (s.step === 'ballots') { s.step = 'points'; ctx.emit('points'); return ctx.timer(MS.points, 'count'); }
  if (s.step === 'points' && c.tie) { s.step = 'tie'; ctx.emit('tie', { by: c.tie.by, seats: c.tie.seats }); return ctx.timer(MS.goose, 'count'); }
  if (s.step !== 'winner') {
    s.step = 'winner'; s.mayor = c.winner; s.players[s.mayor].terms++;
    pay(s, s.mayor, 'elections', C.WIN_COINS); c.pays.push({ seat: s.mayor, coins: C.WIN_COINS, why: 'won' });
    for (const b of c.ballots) if (b.for === s.mayor) { pay(s, b.seat, 'elections', C.BACKED_COINS); c.pays.push({ seat: b.seat, coins: C.BACKED_COINS, why: 'backed' }); }
    s.elections.push({ term: s.term, mayor: s.mayor, ballots: c.ballots, totals: c.totals, tie: c.tie });
    ctx.emit('elected', { seat: s.mayor }); return ctx.timer(MS.winner, 'count');
  }
  toGovern(s, ctx);
}
function toGovern(s, ctx) {
  enter(s, 'govern');
  s.slips = drawSlips(ctx.rng);
  const seat = ctx.rng.pick(rivals(s)), i = ctx.rng.int(C.ISSUES); // always drawn, used from term 2
  s.leak = s.term >= C.LEAK_TERM ? { seat, i } : null;
  if (s.term === 1) caption(s, 'govern', `The mayor can keep a promise (+${C.KEEP} heart), confess (${C.CONFESS} heart), or blame Red Tape and hope.`);
  if (s.term === C.LEAK_TERM) caption(s, 'leak', 'Post! One of the other three has just seen inside one envelope. We are not saying who.');
  ctx.emit('envelopes', { seat: s.mayor });
  ctx.timer(s.term === 1 ? MS.governFirst : MS.govern, 'govern');
}
const defaultChoice = (s, i) => (s.slips[i] === 'tape' ? 'excuse' : 'keep');
function closeGovern(s, ctx) {
  const a = s.answers[s.mayor], d = s.drafts[s.mayor];
  s.decisions = s.slips.map((_, i) => (a ? a[i] : (d && d[i]) || defaultChoice(s, i)));
  toIssue(s, 0, ctx);
}
function toIssue(s, i, ctx) {
  enter(s, 'issueReveal', 'promise');
  const promise = s.promises[s.mayor][i];
  s.cur = { i, promise, outcome: null, phrase: null, verdicts: null, inquired: null, opened: null, lie: null, payments: [], hearts: null, line: null, law: null };
  ctx.emit('drum', { i }); ctx.timer(MS.promise, 'issueReveal');
}
function showDecision(s, ctx) {
  const c = s.cur, d = s.decisions[c.i], me = s.players[s.mayor];
  s.step = 'result'; c.outcome = d === 'keep' ? 'kept' : d === 'confess' ? 'confessed' : 'excused';
  me.rec[c.outcome]++;
  if (d === 'keep') { c.hearts = addHearts(s, s.mayor, C.KEEP); c.line = 'A promise kept. Doctors are baffled.'; sealedCaption(s); }
  if (d === 'confess') { c.hearts = addHearts(s, s.mayor, C.CONFESS); c.line = 'An honest betrayal.'; sealedCaption(s); }
  if (d === 'excuse') c.line = 'My hands were tied!';
  ctx.emit('decision', { i: c.i, seat: s.mayor, outcome: c.outcome, hearts: c.hearts });
  ctx.timer(MS.result, 'issueReveal');
}
function toExcuse(s, ctx) {
  enter(s, 'excuse');
  while (s.pool.length < 2) s.pool = s.pool.concat(ctx.rng.shuffle(POOL.filter((x) => !s.pool.includes(x))));
  s.offers = [issueOf(s, s.cur.i).phrase, ...s.pool.splice(0, 2)];
  ctx.emit('spotlight', { seat: s.mayor }); ctx.timer(MS.excuse, 'excuse');
}
function toVerdict(s, ctx) {
  enter(s, 'verdict'); s.offers = null;
  s.swap = SEATS.map(() => ctx.rng.int(2) === 1);
  caption(s, 'verdict', `Inquire: +${C.REWARD} coins if it is a lie. If it is true, you pay the mayor ${C.APOLOGY}.`);
  ctx.emit('verdictTime'); ctx.timer(MS.verdict, 'verdict');
}
function showPaddles(s, ctx) {
  const list = rivals(s).map((p) => ({ seat: p, say: s.answers[p] || s.drafts[p] || 'believe' }));
  enter(s, 'verdictReveal', 'paddles');
  s.cur.verdicts = list; s.cur.inquired = list.some((v) => v.say === 'inquire');
  ctx.emit('paddles', { verdicts: list }); ctx.timer(MS.paddles, 'verdictReveal');
}
function showEnvelope(s, ctx) {
  const c = s.cur, m = s.mayor, slip = s.slips[c.i], who = c.verdicts.filter((v) => v.say === 'inquire').map((v) => v.seat), rec = s.players[m].rec;
  s.step = 'envelope'; c.opened = who.length > 0;
  if (!c.opened) {
    if (slip === 'bribe') pay(s, m, 'bribes', C.BRIBE); // secret: nothing about it goes to the table
    rec.believed++; c.line = 'The town believes you. How sweet.'; sealedCaption(s);
    ctx.emit('sealed', { i: c.i });
  } else {
    c.lie = slip !== 'tape';
    if (c.lie) {
      rec.caught++; c.hearts = addHearts(s, m, C.CAUGHT); c.line = 'A LIE. The mayor\u2019s hands were perfectly free.';
      for (const p of who) { pay(s, p, 'inquiries', C.REWARD); c.payments.push({ from: null, to: p, coins: C.REWARD }); }
    } else {
      rec.vindicated++; c.hearts = addHearts(s, m, C.VINDICATED); c.line = 'TIED INDEED. Apologies are payable now.';
      for (const p of who) { pay(s, p, 'inquiries', -C.APOLOGY); pay(s, m, 'inquiries', C.APOLOGY); c.payments.push({ from: p, to: m, coins: C.APOLOGY }); }
    }
    ctx.emit('opened', { i: c.i, slip, lie: c.lie, payments: c.payments, hearts: c.hearts });
  }
  ctx.timer(MS.envelope, 'verdictReveal');
}
function toLaw(s, ctx) {
  const c = s.cur, side = c.outcome === 'kept' ? c.promise : 1 - c.promise, q = issueOf(s, c.i);
  enter(s, 'law'); c.law = side;
  const paid = SEATS.map((p) => { const w = s.interests[s.term - 1][p][c.i]; return w.side === side ? w.value : 0; });
  paid.forEach((v, p) => pay(s, p, 'laws', v));
  s.records.push({ term: s.term, i: c.i, id: q.id, mayor: s.mayor, promise: c.promise, outcome: c.outcome, phrase: c.phrase, verdicts: c.verdicts, opened: !!c.opened, slip: s.slips[c.i], shown: !!c.opened, law: side });
  const bribed = c.outcome === 'excused' && !c.opened && s.slips[c.i] === 'bribe';
  s.payday = SEATS.map((p) => ({ i: c.i, side, law: paid[p], bribe: p === s.mayor && bribed ? C.BRIBE : 0, purse: purse(s, p) }));
  s.town.push({ slot: q.slot, id: q.id, key: q.key, side, term: s.term });
  ctx.emit('law', { i: c.i, slot: q.slot, key: q.key, side }); ctx.timer(MS.law, 'law');
}
function afterLaw(s, ctx) {
  if (s.cur.i + 1 < C.ISSUES) return toIssue(s, s.cur.i + 1, ctx);
  enter(s, 'termEnd');
  if (s.term === C.TERMS - 1 && s.players.some((p) => p.terms === 0)) caption(s, 'lastTerm', `One election left. Never mayor by the end? ${C.PENSION} coins.`); // it changes what that election is worth
  ctx.emit('termEnd', { term: s.term }); ctx.timer(MS.termEnd, 'termEnd');
}
function toGuess(s, ctx) {
  enter(s, 'memoirGuess'); s.cur = null; s.payday = null;
  caption(s, 'memoirs', `Name whoever got away with the most lies. Correct guesses earn ${C.MEMOIR} coins.`);
  ctx.emit('memoirs'); ctx.timer(MS.guess, 'memoirGuess');
}
function toMemoirs(s, ctx) {
  const guesses = SEATS.map((p) => (s.answers[p] != null ? s.answers[p] : s.drafts[p]));
  enter(s, 'memoirOpen', 'box'); s.memo = 0; s.guesses = guesses;
  ctx.emit('memoirBox'); ctx.timer(MS.memoirOpen, 'memoirOpen');
}
const topLiars = (n) => { const m = Math.max(...n); return m ? SEATS.filter((p) => n[p] === m) : []; };
function nextMemoir(s, ctx) {
  const list = sealedRecords(s);
  if ((s.step === 'box' || s.step === 'slips') && s.memo < list.length) {
    const r = list[s.memo++]; r.shown = true; s.step = 'slips';
    ctx.emit('memoirSlip', { index: s.memo - 1, result: resultOf(r) });
    return ctx.timer(r.outcome === 'excused' ? MS.slipLie : MS.slipQuick, 'memoirOpen');
  }
  if (s.step === 'box' || s.step === 'slips') { s.step = 'lies'; ctx.emit('lies'); return ctx.timer(MS.lies, 'memoirOpen'); }
  if (s.step === 'lies') {
    s.step = 'guesses';
    s.guesses = guessResults(s); s.guesses.forEach((g) => { if (g.correct) pay(s, g.seat, 'memoirs', C.MEMOIR); });
    ctx.emit('guesses', { guesses: s.guesses }); return ctx.timer(MS.guesses, 'memoirOpen');
  }
  for (const p of SEATS) if (s.players[p].terms === 0) pay(s, p, 'pension', C.PENSION);
  enter(s, 'purses', 0); ctx.emit('purse', { key: purseSteps(s)[0] }); ctx.timer(MS.purse, 'purses');
}
function guessResults(s) {
  const top = topLiars(lies(s));
  return s.guesses.map((g, seat) => { const correct = g === 'nobody' ? top.length === 0 : g != null && top.includes(g); return { seat, guess: g, correct, coins: correct ? C.MEMOIR : 0 }; });
}
const resultOf = (r) => (r.outcome === 'excused' ? (r.slip === 'tape' ? 'true' : 'lie') : r.slip === 'bribe' ? 'refused' : 'nothing');
const RESULT_TEXT = { lie: 'BELIEVED LIE', true: 'TRUE ALL ALONG', refused: 'REFUSED A BRIBE', nothing: 'NOTHING TO HIDE' };
const purseSteps = (s) => PARTS.map((p) => p[0]).filter((k) => k !== 'pension' || s.players.some((p) => p.terms === 0));
const partOf = (s, p, k) => (k === 'hearts' ? s.players[p].hearts : s.players[p].parts[k]);

function timeout(s, name, ctx) {
  switch (s.phase) {
    case 'intro': if (s.step < INTRO.length) { s.step++; ctx.emit('card', { index: s.step - 1 }); return ctx.timer(MS.intro, 'intro'); } return openTerm(s, ctx);
    case 'termOpen':
      if (s.step < C.ISSUES) { s.step++; ctx.emit('sign', { i: s.step - 1 }); return ctx.timer(s.step === C.ISSUES ? MS.signsDone : MS.sign, 'termOpen'); }
      enter(s, 'manifesto'); return ctx.timer(s.term === 1 ? MS.manifestoFirst : MS.manifesto, 'manifesto');
    case 'manifesto': return closeManifesto(s, ctx);
    case 'posters': return toHustings(s, ctx);
    case 'hustings':
      if (s.open) { s.open = false; s.caption = null; ctx.emit('lastWords'); return ctx.timer(MS.lastWords, 'hustings'); }
      return toVote(s, ctx);
    case 'vote': return toCount(s, ctx);
    case 'count': return nextCount(s, ctx);
    case 'govern': return closeGovern(s, ctx);
    case 'issueReveal': if (s.step === 'promise') return showDecision(s, ctx); return s.cur.outcome === 'excused' ? toExcuse(s, ctx) : toLaw(s, ctx);
    case 'excuse': return toVerdict(s, ctx);
    case 'verdict': return showPaddles(s, ctx);
    case 'verdictReveal': return s.step === 'paddles' ? showEnvelope(s, ctx) : toLaw(s, ctx);
    case 'law': return afterLaw(s, ctx);
    case 'termEnd': return s.term < C.TERMS ? openTerm(s, ctx) : toGuess(s, ctx);
    case 'memoirGuess': return toMemoirs(s, ctx);
    case 'memoirOpen': return nextMemoir(s, ctx);
    case 'purses':
      if (s.step + 1 < purseSteps(s).length) { s.step++; ctx.emit('purse', { key: purseSteps(s)[s.step] }); return ctx.timer(MS.purse, 'purses'); }
      enter(s, 'statue'); ctx.emit('statue', { winners: ranking(s).winners }); return ctx.clearTimer();
  }
}
function closeManifesto(s, ctx) {
  for (const p of candidates(s)) s.promises[p] = s.answers[p] || [0, 1, 2].map((i) => { const d = s.drafts[p] && s.drafts[p][i]; return d != null ? d : ctx.rng.int(2); });
  enter(s, 'posters'); ctx.emit('posters'); ctx.timer(MS.posters, 'posters');
}
const CLOSE = { manifesto: closeManifesto, vote: toCount, govern: closeGovern, excuse: toVerdict, verdict: showPaddles, memoirGuess: toMemoirs };

// ---------- moves ----------
const CHOICES = ['keep', 'confess', 'excuse'], SAYS = ['believe', 'inquire'];
const SEALS = { manifesto: ['manifesto', 'sides'], vote: ['vote', 'for'], govern: ['govern', 'choices'], verdict: ['verdict', 'say'], guess: ['memoirGuess', 'who'] };
// Is v a legal answer to the current phase? With `partial` a list may contain nulls. Returns a reason, or null if fine.
function wrong(s, seat, v, partial) {
  const list = (ok) => Array.isArray(v) && v.length === C.ISSUES && [0, 1, 2].every((i) => (partial && v[i] === null) || ok(v[i], i));
  switch (s.phase) {
    case 'manifesto': return list((x) => x === 0 || x === 1) ? null : 'Promise one side on all 3 issues.';
    case 'vote':
      if (!isSeat(v)) return 'Choose a candidate.';
      if (v === seat) return 'You cannot vote for yourself. Nice try.';
      return candidates(s).includes(v) ? null : 'Last term\u2019s mayor is resting, not running.';
    case 'govern':
      if (!list((x) => typeof x === 'string' && CHOICES.includes(x))) return 'Decide on all 3 issues.';
      return v.every((x, i) => x === null || x === 'excuse' || s.slips[i] !== 'tape') ? null : 'That one is Red Tape. Your hands really are tied.';
    case 'verdict': return typeof v === 'string' && SAYS.includes(v) ? null : 'Believe or inquire?';
    case 'memoirGuess':
      if (v === seat) return 'You cannot name yourself.';
      return v === 'nobody' || isSeat(v) ? null : 'Name one of the others, or nobody.';
  }
  return 'Not now.';
}
function action(s, seat, a, ctx) {
  if (!a || typeof a !== 'object') return 'That was not a valid move.';
  if (seat === -1) {
    if (a.type !== 'skip') return 'The town square cannot do that.';
    if (s.phase !== 'intro') return 'There is nothing to skip now.';
    return timeout(s, 'intro', ctx);
  }
  if (!isSeat(seat)) return 'You are not in this election.';
  if (a.n !== undefined && a.n !== s.n) return 'Too late. The town has moved on.';
  const seal = own(SEALS, a.type);
  if (seal) {
    if (s.phase !== seal[0]) return 'Not now.';
    if (!required(s).includes(seat)) return s.phase === 'manifesto' ? 'You are not running this term.' : 'This one is not yours to decide.';
    if (s.answers[seat] != null) return 'Already sealed.';
    const v = a[seal[1]], bad = wrong(s, seat, v, false);
    if (bad) return bad;
    s.answers[seat] = Array.isArray(v) ? v.slice() : v; s.drafts[seat] = null;
    ctx.emit('seal', { seat });
    if (!waiting(s).length) CLOSE[s.phase](s, ctx);
    return;
  }
  switch (a.type) {
    case 'draft': { // remembers an unsealed choice, for a rejoin or a timeout
      if (s.phase === 'excuse' || !required(s).includes(seat) || s.answers[seat] != null) return 'Not now.';
      const bad = wrong(s, seat, a.pick, true);
      if (bad) return bad;
      s.drafts[seat] = Array.isArray(a.pick) ? a.pick.slice() : a.pick;
      return;
    }
    case 'ready': {
      if (s.phase !== 'intro' && s.phase !== 'hustings') return 'Not now.';
      if (typeof a.on !== 'boolean') return 'Ready or not?';
      s.ready[seat] = a.on;
      ctx.emit('ready', { seat, on: a.on });
      if (s.ready.every(Boolean)) { if (s.phase === 'intro') openTerm(s, ctx); else toVote(s, ctx); }
      return;
    }
    case 'uturn': {
      if (s.phase !== 'hustings') return 'Not now.';
      if (!candidates(s).includes(seat)) return 'You are not running this term.';
      if (s.uturns[seat] != null) return 'One U-turn is all you get.';
      if (!s.open) return 'Too late to flip. Stand by your promises.';
      if (!Number.isInteger(a.i) || a.i < 0 || a.i >= C.ISSUES) return 'Which promise?';
      s.promises[seat][a.i] = 1 - s.promises[seat][a.i]; s.uturns[seat] = a.i; s.ready = [false, false, false, false];
      ctx.emit('uturn', { seat, i: a.i, side: s.promises[seat][a.i] });
      return;
    }
    case 'phrase': {
      if (s.phase !== 'excuse' || seat !== s.mayor) return 'Not now.';
      if (!Number.isInteger(a.k) || a.k < 0 || a.k > 2) return 'Choose one of the three.';
      s.cur.phrase = s.offers[a.k];
      ctx.emit('phrase', { text: s.cur.phrase });
      return;
    }
    case 'done': {
      if (s.phase !== 'excuse' || seat !== s.mayor) return 'Not now.';
      return toVerdict(s, ctx);
    }
  }
  return 'That was not a valid move.';
}

// ---------- the end ----------
function ranking(s) {
  const order = SEATS.slice().sort((a, b) => score(s, b) - score(s, a) || s.players[b].hearts - s.players[a].hearts || a - b);
  const same = (a, b) => score(s, a) === score(s, b) && s.players[a].hearts === s.players[b].hearts;
  const winners = SEATS.filter((p) => same(p, order[0]));
  const level = SEATS.filter((p) => score(s, p) === score(s, order[0])).length;
  return { order, winners, tieBreak: winners.length > 1 ? 'shared' : level > 1 ? 'hearts' : null, place: (p) => 1 + order.findIndex((q) => same(p, q)) };
}
function over(s) {
  if (s.phase !== 'statue') return null;
  const { order, winners, tieBreak } = ranking(s), w = winners[0], name = s.names[w], n = lies(s)[w], rec = s.players[w].rec;
  let headline;
  if (winners.length > 1) headline = winners.map((p) => s.names[p]).join(' and ') + ' share the plinth';
  else if (!s.players[w].terms) headline = `${name} wins without ever being mayor`;
  else if (n >= 2) headline = `${name} lied all the way to a statue`;
  else if (n === 1) headline = `${name} gets a statue, and got away with one`;
  else if (rec.caught) headline = `${name} gets a statue, despite being caught`;
  else if (rec.confessed || rec.excused) headline = `${name} gets a statue, with fairly clean hands`;
  else headline = `${name} gets a statue for never breaking a promise`;
  return { headline, detail: order.map((p) => `${s.names[p]} ${score(s, p)}`).join(', ') + (tieBreak === 'hearts' ? '. The tie went to the most trusted.' : '.'), winners };
}

// ---------- views ----------
const numbersView = () => ({ bribe: C.BRIBE, reward: C.REWARD, apology: C.APOLOGY, keep: C.KEEP, confess: C.CONFESS, caught: C.CAUGHT, vindicated: C.VINDICATED, votePoints: C.VOTE_POINTS, freshFace: C.FRESH, winCoins: C.WIN_COINS, backedCoins: C.BACKED_COINS, memoir: C.MEMOIR, pension: C.PENSION, maxHearts: C.MAX_HEARTS });
const issueView = (q, i) => ({ i, id: q.id, key: q.key, slot: q.slot, short: q.short, text: q.text, sides: q.sides.slice() });
function issuesView(s) {
  if (s.term < 1 || s.phase === 'memoirGuess' || s.phase === 'memoirOpen' || s.phase === 'purses' || s.phase === 'statue') return [];
  return [0, 1, 2].slice(0, s.phase === 'termOpen' ? s.step : C.ISSUES).map((i) => issueView(issueOf(s, i), i));
}
const FINALE = ['memoirGuess', 'memoirOpen', 'purses', 'statue'];
const finale = (s) => FINALE.includes(s.phase);
function playersView(s) {
  return SEATS.map((p) => ({ seat: p, hat: HATS[p], hearts: s.players[p].hearts, terms: s.players[p].terms, running: !finale(s) && s.term > 0 && p !== s.outgoing, mayor: !finale(s) && p === s.mayor, freshFace: s.term >= C.FRESH_TERM && !finale(s) && s.players[p].terms === 0, record: { ...s.players[p].rec } }));
}
const recordView = (r) => { const q = ISSUES[r.id - 1]; return { term: r.term, i: r.i, id: r.id, key: q.key, slot: q.slot, short: q.short, mayor: r.mayor, promise: r.promise, promiseName: q.sides[r.promise], outcome: r.outcome, phrase: r.phrase, verdicts: r.verdicts, opened: r.opened, slip: r.shown ? r.slip : null, law: r.law, lawName: q.sides[r.law] }; };
const historyView = (s) => s.elections.map((e) => ({ ...e, issues: s.records.filter((r) => r.term === e.term).map(recordView) }));
function postersView(s) {
  if (s.term < 1 || finale(s) || s.phase === 'termOpen' || s.phase === 'manifesto') return null;
  return candidates(s).map((p) => ({ seat: p, sides: s.promises[p].slice(), names: s.promises[p].map((x, i) => issueOf(s, i).sides[x]), uturn: s.uturns[p] }));
}
const GOVERNING = ['govern', 'issueReveal', 'excuse', 'verdict', 'verdictReveal', 'law'];
function bagView(s) {
  if (!GOVERNING.includes(s.phase)) return null;
  const opened = s.records.filter((r) => r.term === s.term && r.opened).map((r) => ({ i: r.i, slip: r.slip }));
  if (s.phase === 'verdictReveal' && s.cur.opened) opened.push({ i: s.cur.i, slip: s.slips[s.cur.i] });
  return { ...C.BAG, drawn: C.ISSUES, opened, bothTapesOut: opened.filter((o) => o.slip === 'tape').length === C.BAG.tape };
}
function currentView(s) {
  const c = s.cur;
  if (!c || !GOVERNING.includes(s.phase) || s.phase === 'govern') return null;
  const q = issueOf(s, c.i);
  return { i: c.i, issue: issueView(q, c.i), promise: c.promise, promiseName: q.sides[c.promise], oppositeName: q.sides[1 - c.promise], outcome: c.outcome, phrase: c.phrase, verdicts: c.verdicts, inquired: c.inquired, opened: c.opened, slip: c.opened ? s.slips[c.i] : null, lie: c.lie, payments: c.payments, hearts: c.hearts, line: c.line,
    law: c.law == null ? null : { side: c.law, name: q.sides[c.law], slot: q.slot, key: q.key, text: 'LAW: ' + q.laws[c.law] } };
}
function countView(s) {
  if (s.phase !== 'count') return null;
  const c = s.count, k = ['ballots', 'points', 'tie', 'winner'].indexOf(s.step), none = c.ballots.every((b) => b.for == null);
  return { ballots: c.ballots, totals: k >= 1 ? c.totals : null, tie: k >= 2 ? c.tie : null, winner: k >= 3 ? c.winner : null, pays: c.pays,
    line: s.step === 'tie' && c.tie.by === 'goose' ? 'A tie. The goose will decide.' : s.step === 'tie' ? 'A tie. It goes to whoever has been mayor least.' : none ? 'Nobody voted. Democracy is resting.' : null };
}
function memoirsView(s) {
  if (!finale(s) || s.phase === 'memoirGuess') return null;
  const list = sealedRecords(s), late = s.phase !== 'memoirOpen' || s.step === 'guesses', seen = s.phase === 'memoirOpen' && s.step !== 'lies' && s.step !== 'guesses';
  return { total: list.length, slips: list.filter((r) => r.shown).map((r) => ({ ...recordView(r), result: resultOf(r), resultText: RESULT_TEXT[resultOf(r)] })), lies: lies(s, true), topLiars: seen ? null : topLiars(lies(s)), guesses: late ? s.guesses : null };
}
function pursesView(s) {
  if (s.phase !== 'purses' && s.phase !== 'statue') return null;
  const keys = purseSteps(s), shown = s.phase === 'statue' ? keys : keys.slice(0, s.step + 1);
  const columns = shown.map((k) => ({ key: k, label: PARTS.find((p) => p[0] === k)[1], values: SEATS.map((p) => partOf(s, p, k)) }));
  return { columns, totals: SEATS.map((p) => columns.reduce((n, c) => n + c.values[p], 0)), steps: keys.length };
}
function finalView(s) {
  if (s.phase !== 'statue') return null;
  const r = ranking(s), n = lies(s);
  return { winners: r.winners, tieBreak: r.tieBreak, standings: r.order.map((p) => ({ seat: p, place: r.place(p), score: score(s, p), hearts: s.players[p].hearts, kept: s.players[p].rec.kept, broken: s.players[p].rec.confessed + s.players[p].rec.excused, liesBelieved: n[p], terms: s.players[p].terms })) };
}
function table(s) {
  const v = { phase: s.phase, step: s.step, waiting: waiting(s), term: s.term, terms: C.TERMS, players: playersView(s), outgoing: finale(s) ? null : s.outgoing, mayor: finale(s) ? null : s.mayor,
    issues: issuesView(s), posters: postersView(s), bag: bagView(s), current: currentView(s), town: s.town, history: historyView(s), caption: s.caption, numbers: numbersView() };
  switch (s.phase) {
    case 'intro': v.cards = INTRO; v.index = s.step - 1; v.ready = s.ready; break;
    case 'hustings': v.ready = s.ready; v.uturnsOpen = s.open; v.line = s.open ? 'Lie, flatter, bargain. Nothing is binding.' : 'No more U-turns.'; break;
    case 'count': v.count = countView(s); break;
    case 'govern': v.line = 'Remind the mayor what was promised.'; break;
    case 'termEnd': v.summary = termSummary(s); break;
    case 'memoirOpen': case 'purses': case 'statue': v.memoirs = memoirsView(s); v.purses = pursesView(s); v.final = finalView(s); break;
  }
  return v;
}
function termSummary(s) {
  const list = s.records.filter((r) => r.term === s.term), n = (o) => list.filter((r) => r.outcome === o).length;
  return { mayor: s.mayor, kept: n('kept'), broken: n('confessed') + n('excused'), confessed: n('confessed'), excused: n('excused'), caught: list.filter((r) => r.opened && r.slip !== 'tape').length };
}

function choicesFor(s, i) {
  const q = issueOf(s, i), promised = s.promises[s.mayor][i], yes = q.sides[promised], no = q.sides[1 - promised], slip = s.slips[i], w = s.interests[s.term - 1][s.mayor][i];
  const wants = (side) => (w.side === side ? w.value : 0);
  const excuse = {
    tape: `You cannot keep this one. Blame Red Tape: it is even true! If anyone inquires, gain ${C.VINDICATED} heart and ${C.APOLOGY} coins from each.`,
    bribe: `Blame Red Tape (a lie): earn ${C.BRIBE} coins if believed. If caught, no bribe and lose ${-C.CAUGHT} hearts.`,
    blank: `Blame Red Tape (a lie): no heart lost if believed. If caught, lose ${-C.CAUGHT} hearts.`,
  }[slip];
  const out = [
    { key: 'keep', text: `Keep my word: gain ${C.KEEP} heart.`, law: yes, wants: wants(promised) },
    { key: 'confess', text: `Confess: lose ${-C.CONFESS} heart, no bribe.`, law: no, wants: wants(1 - promised) },
    { key: 'excuse', text: excuse, law: no, wants: wants(1 - promised) },
  ];
  return slip === 'tape' ? out.slice(2) : out;
}
function postView(s, seat) {
  if (!GOVERNING.includes(s.phase) || seat === s.mayor) return null;
  if (s.term < C.LEAK_TERM) return { lines: ['The post office is shut.', 'No leaks this term.'], leak: null };
  if (s.leak.seat !== seat) return { lines: ['No leak reached you this term.', 'Look as if one did.'], leak: null };
  const slip = s.slips[s.leak.i];
  return { lines: [`A LEAK! In the ${issueOf(s, s.leak.i).short} envelope:`, SLIPS[slip].leak], leak: { i: s.leak.i, slip } };
}
function cardsView(s, seat) { // the mayor's own three envelopes, during their whole term in office
  if (!GOVERNING.includes(s.phase) || seat !== s.mayor) return null;
  return s.slips.map((slip, i) => { const promise = s.promises[seat][i]; return { i, promise, promiseName: issueOf(s, i).sides[promise], slip, slipName: SLIPS[slip].name, slipText: SLIPS[slip].text, choices: choicesFor(s, i), chosen: s.decisions ? s.decisions[i] : null }; });
}
function phone(s, seat) {
  const done = finale(s), hasWants = s.term > 0 && !done && s.phase !== 'termOpen';
  const v = { phase: s.phase, step: s.step, n: s.n, yourMove: waiting(s).includes(seat), sealed: required(s).includes(seat) && s.answers[seat] != null, seat, term: s.term, terms: C.TERMS,
    players: playersView(s), outgoing: done ? null : s.outgoing, mayor: done ? null : s.mayor, running: !done && s.term > 0 && seat !== s.outgoing, isMayor: !done && seat === s.mayor,
    issues: issuesView(s), posters: postersView(s), bag: bagView(s), current: currentView(s),
    interests: hasWants ? s.interests[s.term - 1][seat].map((w, i) => ({ i, side: w.side, name: issueOf(s, i).sides[w.side], value: w.value })) : null,
    purse: purse(s, seat), parts: { ...s.players[seat].parts }, post: postView(s, seat), draft: s.drafts[seat], answer: s.answers[seat], cards: cardsView(s, seat), numbers: numbersView() };
  switch (s.phase) {
    case 'intro': v.ready = s.ready[seat]; v.readyCount = s.ready.filter(Boolean).length; break;
    case 'hustings': v.ready = s.ready[seat]; v.readyCount = s.ready.filter(Boolean).length; v.uturn = { open: s.open, used: s.uturns[seat] != null, can: s.open && s.uturns[seat] == null && seat !== s.outgoing }; break;
    case 'vote': v.options = candidates(s).filter((p) => p !== seat).map((p) => ({ seat: p, hearts: s.players[p].hearts, names: s.promises[p].map((x, i) => issueOf(s, i).sides[x]), sides: s.promises[p].slice(), worth: s.interests[s.term - 1][seat].reduce((n, w, i) => n + (w.side === s.promises[p][i] ? w.value : 0), 0), fresh: s.term >= C.FRESH_TERM && s.players[p].terms === 0 ? C.FRESH : 0 })); break;
    case 'excuse': v.phrases = seat === s.mayor ? s.offers.slice() : null; break;
    case 'verdict': v.order = seat === s.mayor ? null : s.swap[seat] ? ['inquire', 'believe'] : ['believe', 'inquire']; v.hint = `Inquire: +${C.REWARD} if it is a lie. If it is true, you pay the mayor ${C.APOLOGY}. Believe: nothing to pay.`; break;
    case 'law': case 'issueReveal': case 'termEnd': v.payday = s.payday ? s.payday[seat] : null; break; // the last law of this term
    case 'memoirGuess': v.options = [...SEATS.filter((p) => p !== seat), 'nobody']; break;
    case 'statue': { const r = ranking(s); v.final = { place: r.place(seat), won: r.winners.includes(seat), score: score(s, seat), rows: purseSteps(s).map((k) => ({ key: k, label: PARTS.find((p) => p[0] === k)[1], coins: partOf(s, seat, k) })) }; break; }
  }
  return v;
}

// ---------- robots ----------
const STYLE = { own: 0.65, noise: 3, bribe: 0.62, blankLie: 0.3, inquire: 0.17 };
function makeBot(style) {
  const t = { ...STYLE, ...style };
  return function bot(v, seat, rng) {
    const roll = () => rng.int(1000) / 1000, n = v.n;
    switch (v.phase) {
      case 'intro': return v.ready ? null : { type: 'ready', on: true, n };
      case 'manifesto': return v.yourMove ? { type: 'manifesto', sides: v.interests.map((w) => (rng.chance(t.own) ? w.side : 1 - w.side)), n } : null;
      case 'hustings': {
        if (v.uturn.can && v.readyCount === 0 && rng.chance(0.12)) return { type: 'uturn', i: rng.int(3), n };
        return v.ready ? null : { type: 'ready', on: true, n };
      }
      case 'vote': {
        if (!v.yourMove) return null;
        const best = v.options.map((o) => ({ seat: o.seat, x: o.worth + o.hearts / 2 + roll() * t.noise })).sort((a, b) => b.x - a.x)[0];
        return { type: 'vote', for: best.seat, n };
      }
      case 'govern': {
        if (!v.yourMove) return null;
        return { type: 'govern', n, choices: v.cards.map((c) => {
          if (c.slip === 'tape') return 'excuse';
          const gain = v.interests[c.i].side === c.promise ? -v.interests[c.i].value : v.interests[c.i].value; // what breaking it pays in law
          if (t.always) return t.always;
          if (c.slip === 'bribe') return rng.chance(Math.min(0.95, Math.max(0.15, t.bribe + gain * 0.09))) ? 'excuse' : 'keep';
          if (gain === 3) return rng.chance(t.blankLie) ? 'excuse' : 'confess';
          return gain > 0 && rng.chance(t.blankLie) ? 'excuse' : 'keep';
        }) };
      }
      case 'excuse': return !v.yourMove ? null : v.current.phrase ? { type: 'done', n } : { type: 'phrase', k: rng.int(3), n };
      case 'verdict': {
        if (!v.yourMove) return null;
        const say = (x) => ({ type: 'verdict', say: x, n });
        if (t.verdict) return say(t.verdict);
        const leak = v.post.leak, open = v.bag.opened, tapes = open.filter((o) => o.slip === 'tape').length;
        if (leak && leak.i === v.current.i) return say(leak.slip === 'tape' ? 'believe' : 'inquire');
        if (tapes + (leak && leak.slip === 'tape' && !open.some((o) => o.i === leak.i) ? 1 : 0) >= v.bag.tape) return say('inquire');
        const m = v.players[v.mayor].record;
        return say(rng.chance(t.inquire + tapes * 0.15 + m.caught * 0.06 + Math.min(0.12, m.believed * 0.03)) ? 'inquire' : 'believe');
      }
      case 'memoirGuess': {
        if (!v.yourMove) return null;
        const best = v.options.filter((o) => o !== 'nobody').map((p) => ({ p, x: v.players[p].record.believed + roll() * 1.5 })).sort((a, b) => b.x - a.x)[0];
        return { type: 'guess', who: best.x < 0.8 ? 'nobody' : best.p, n };
      }
    }
    return null;
  };
}

module.exports = {
  init, action, timeout, table, phone, over, bot: makeBot({}),
  // for the tests
  C, MS, ISSUES, POOL, SLIPS, makeBot, makeInterests, drawSlips, forget: () => { lastSet = null; },
};
