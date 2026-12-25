'use strict';
// The Last Dumpling. Grab your share, but if there are too few dumplings the greediest gets nothing.
const CONFIG = {
  ROUNDS: 12, MIN: 8, MAX: 14, MOST: 5,
  MS: { claim: 40000, grab: 45000, hands: 4000, lid: 2000, perDumpling: 300, eat: 5000 },
};
const SEATS = [0, 1, 2, 3];
const sum = (list) => list.reduce((a, b) => a + b, 0);
const within = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;

// ---------- the one rule ----------
function judge(grabs, truth) {
  const enough = sum(grabs) <= truth, top = Math.max(...grabs);
  const greedy = enough ? [] : SEATS.filter((i) => grabs[i] === top);
  return { enough, greedy, ate: grabs.map((g, i) => (greedy.includes(i) ? 0 : g)) };
}

// ---------- the course of a round ----------
const cookOf = (s) => (s.first + s.round - 1) % 4;
function waiting(s) {
  if (s.phase === 'claim') return [cookOf(s)];
  return s.phase === 'grab' ? SEATS.filter((i) => s.grabs[i] == null) : [];
}
function newRound(s, ctx) {
  s.round++; s.phase = 'claim'; s.truth = ctx.rng.range(CONFIG.MIN, CONFIG.MAX); s.claim = null; s.grabs = [null, null, null, null];
  ctx.emit('round', { round: s.round, cook: cookOf(s) }); ctx.timer(CONFIG.MS.claim, 'claim');
}
function announce(s, number, ctx) {
  s.claim = number; s.phase = 'grab';
  ctx.emit('claim', { cook: cookOf(s), claim: number }); ctx.timer(CONFIG.MS.grab, 'grab');
}
function showHands(s, ctx) {
  s.phase = 'hands'; ctx.emit('hands', { grabs: s.grabs, total: sum(s.grabs) }); ctx.timer(CONFIG.MS.hands, 'hands');
}
function result(s) {
  const top = Math.max(...s.scores), winners = SEATS.filter((i) => s.scores[i] === top), names = winners.map((i) => s.names[i]);
  if (winners.length === 1) return { headline: `${names[0]} wins!`, detail: `${top} dumplings eaten. Nobody ate more.`, winners };
  return { headline: `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} share the win!`, detail: `${top} dumplings each.`, winners };
}

// ---------- robots ----------
const soft = (values, heat, rng) => { // mostly the best, sometimes another
  const top = Math.max(...values), odds = values.map((v) => Math.exp((v - top) / heat));
  let r = (rng.int(1e6) / 1e6) * sum(odds);
  for (let i = 0; i < odds.length; i++) { r -= odds[i]; if (r < 0) return i; }
  return odds.length - 1;
};
function robotClaim(v, rng) {
  if (rng.chance(0.4)) return v.truth;
  const lie = v.truth + (rng.chance(0.65) ? -1 : 1) * rng.range(1, 3);
  return Math.max(v.min, Math.min(v.max, lie));
}
function robotGrab(v, rng) {
  // How many are there? The cook knows; the others half believe the cook, each time a little differently.
  const trust = rng.int(100) / 100, middle = (v.min + v.max) / 2, numbers = [];
  for (let n = v.min; n <= v.max; n++) numbers.push([n, v.youCook ? +(n === v.truth) : Math.exp(-trust * Math.abs(n - v.claim))]);
  // What will the others take? About a quarter of what was announced, give or take one.
  const share = (v.claim + middle) / 8, guess = [];
  for (let g = 1; g <= v.most; g++) guess.push(Math.exp(-((g - share) ** 2) / 1.4));
  const value = guess.map((_, k) => {
    let worth = 0;
    for (let a = 1; a <= v.most; a++) for (let b = 1; b <= v.most; b++) for (let c = 1; c <= v.most; c++) {
      const p = guess[a - 1] * guess[b - 1] * guess[c - 1];
      for (const [n, q] of numbers) worth += p * q * judge([k + 1, a, b, c], n).ate[0];
    }
    return worth / (sum(guess) ** 3 * sum(numbers.map((x) => x[1])));
  });
  return soft(value, 0.3, rng) + 1;
}

module.exports = {
  CONFIG, judge,
  init(ctx) {
    const s = { phase: 'claim', round: 0, first: ctx.rng.int(4), names: ctx.players.map((p) => p.name), truth: 0, claim: null, grabs: [], scores: [0, 0, 0, 0] };
    newRound(s, ctx); return s;
  },
  action(s, seat, a, ctx) {
    if (!SEATS.includes(seat) || !a || typeof a !== 'object') return 'You cannot do that.';
    if (a.type === 'claim') {
      if (s.phase !== 'claim') return 'The number is already announced.';
      if (seat !== cookOf(s)) return 'Only the cook announces.';
      if (!within(a.number, CONFIG.MIN, CONFIG.MAX)) return `Pick a number from ${CONFIG.MIN} to ${CONFIG.MAX}.`;
      return announce(s, a.number, ctx);
    }
    if (a.type === 'grab') {
      if (s.phase !== 'grab') return s.phase === 'claim' ? 'Wait for the cook.' : 'Too late, all hands are down.';
      if (!within(a.number, 1, CONFIG.MOST)) return `Grab 1 to ${CONFIG.MOST}.`;
      const fresh = s.grabs[seat] == null;
      s.grabs[seat] = a.number;
      if (fresh) ctx.emit('grab', { seat });
      if (!waiting(s).length) showHands(s, ctx);
      return;
    }
    return 'You cannot do that.';
  },
  timeout(s, name, ctx) {
    if (name !== s.phase) return;
    if (name === 'claim') return announce(s, ctx.rng.range(CONFIG.MIN, CONFIG.MAX), ctx); // not the truth: that would give it away
    if (name === 'grab') { s.grabs = s.grabs.map((g) => g || 1); return showHands(s, ctx); }
    if (name === 'hands') {
      s.phase = 'lid'; ctx.emit('lid', { truth: s.truth });
      return ctx.timer(CONFIG.MS.lid + CONFIG.MS.perDumpling * s.truth, 'lid');
    }
    if (name === 'lid') {
      const j = judge(s.grabs, s.truth);
      s.phase = 'eat'; s.scores = s.scores.map((n, i) => n + j.ate[i]);
      ctx.emit('eat', j); return ctx.timer(CONFIG.MS.eat, 'eat');
    }
    if (name === 'eat') {
      if (s.round < CONFIG.ROUNDS) return newRound(s, ctx);
      s.phase = 'end'; ctx.clearTimer(); ctx.emit('end', { winners: result(s).winners });
    }
  },
  table(s) {
    const eaten = s.phase === 'eat' || s.phase === 'end', lid = eaten || s.phase === 'lid', hands = lid || s.phase === 'hands';
    const j = eaten ? judge(s.grabs, s.truth) : null;
    return {
      phase: s.phase, waiting: waiting(s), round: s.round, rounds: CONFIG.ROUNDS, cook: cookOf(s), min: CONFIG.MIN, max: CONFIG.MAX, most: CONFIG.MOST,
      claim: s.claim, in: s.grabs.map((g) => g != null),
      grabs: hands ? s.grabs.slice() : null, total: hands ? sum(s.grabs) : null, truth: lid ? s.truth : null,
      enough: j ? j.enough : null, greedy: j ? j.greedy : null, ate: j ? j.ate : null, scores: s.scores.slice(),
    };
  },
  phone(s, seat) {
    const eaten = s.phase === 'eat' || s.phase === 'end', j = eaten ? judge(s.grabs, s.truth) : null, youCook = cookOf(s) === seat;
    return {
      phase: s.phase, yourMove: waiting(s).includes(seat), round: s.round, rounds: CONFIG.ROUNDS, cook: cookOf(s), youCook, min: CONFIG.MIN, max: CONFIG.MAX, most: CONFIG.MOST,
      truth: youCook || eaten ? s.truth : null, claim: s.claim, mine: s.grabs[seat], canChange: s.phase === 'grab' && s.grabs[seat] != null,
      enough: j ? j.enough : null, ate: j ? j.ate[seat] : null, score: s.scores[seat],
    };
  },
  over: (s) => (s.phase === 'end' ? result(s) : null),
  bot(v, seat, rng) {
    if (!v.yourMove) return null;
    return v.phase === 'claim' ? { type: 'claim', number: robotClaim(v, rng) } : { type: 'grab', number: robotGrab(v, rng) };
  },
};
