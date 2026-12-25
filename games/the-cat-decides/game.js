'use strict';
// The Cat Decides. Everybody plays one card; the highest number nobody else played calls the cat one step closer.
const CONFIG = {
  CARDS: 7, HANDS: 3, STEPS: 2,
  // how long each thing stays on the table, in milliseconds
  MS: { deal: 4000, pick: 45000, last: 3000, flip: 2800, cancel: 2800, call: 2600, move: 2800, yawn: 3400, lap: 5000 },
};
const SEATS = [0, 1, 2, 3];
const opposite = (seat) => (seat + 2) % 4;
const fullHand = () => Array.from({ length: CONFIG.CARDS }, (_, i) => i + 1);

// ---------- the one rule ----------
// Which seats cancel out, and who calls the cat (null: nobody)
function judge(cards) {
  const cancelled = SEATS.filter((i) => cards.some((c, j) => j !== i && c === cards[i]));
  const alone = SEATS.filter((i) => !cancelled.includes(i));
  return { cancelled, caller: alone.length ? alone.reduce((a, b) => (cards[b] > cards[a] ? b : a)) : null };
}
// steps[seat]: how many steps the cat is towards that seat. Opposite seats never both have some.
function stepTowards(steps, seat) {
  const next = steps.slice(), far = opposite(seat);
  if (next[far] > 0) next[far]--; else next[seat]++;
  return next;
}

// ---------- the course of a round ----------
const waiting = (s) => (s.phase === 'pick' ? SEATS.filter((i) => s.picks[i] == null) : []);
const lapsOf = (s) => SEATS.map((i) => s.laps.filter((x) => x === i).length);

function go(s, phase, ctx) { s.phase = phase; ctx.timer(CONFIG.MS[phase], phase); }
function deal(s, ctx) {
  s.hand++; s.round = 0; s.left = SEATS.map(fullHand);
  clearCards(s); ctx.emit('deal', { hand: s.hand }); go(s, 'deal', ctx);
}
function clearCards(s) { s.picks = [null, null, null, null]; s.cancelled = []; s.caller = null; s.lap = null; }
function nextRound(s, ctx) {
  s.round++; clearCards(s);
  if (s.round < CONFIG.CARDS) return go(s, 'pick', ctx);
  s.picks = s.left.map((l) => l[0]); go(s, 'last', ctx); // one card each: no choice left
}
function flip(s, ctx) {
  s.left = s.left.map((l, i) => l.filter((c) => c !== s.picks[i]));
  ctx.emit('flip', { cards: s.picks }); go(s, 'flip', ctx);
}
function cancel(s, ctx) { s.cancelled = judge(s.picks).cancelled; ctx.emit('cancel', { seats: s.cancelled }); go(s, 'cancel', ctx); }
function call(s, ctx) { s.caller = judge(s.picks).caller; ctx.emit('call', { seat: s.caller }); go(s, 'call', ctx); }
function move(s, ctx) {
  const seat = s.caller, steps = stepTowards(s.steps, seat);
  if (steps[seat] < CONFIG.STEPS) { s.steps = steps; ctx.emit('move', { seat }); return go(s, 'move', ctx); }
  s.steps = [0, 0, 0, 0]; s.lap = seat; s.laps.push(seat); ctx.emit('lap', { seat }); go(s, 'lap', ctx);
}
function finish(s, ctx) {
  if (s.round < CONFIG.CARDS) return nextRound(s, ctx);
  if (s.hand < CONFIG.HANDS) return deal(s, ctx);
  const w = result(s).winners; s.phase = 'end'; clearCards(s); s.lap = w.length === 1 ? w[0] : null;
  ctx.clearTimer(); ctx.emit('end', { winners: w });
}

function result(s) {
  if (!s.laps.length) return { headline: 'The cat wins', detail: 'It sat on nobody. You all share the win with the cat.', winners: SEATS.slice() };
  const laps = lapsOf(s), most = Math.max(...laps), tied = SEATS.filter((i) => laps[i] === most);
  const winner = s.laps.filter((i) => tied.includes(i)).pop(); // of those level, the one it sat on last
  const n = most === 1 ? '1 lap' : most + ' laps';
  return { headline: `The cat chose ${s.names[winner]}`, detail: tied.length > 1 ? `Level on ${n}, but it sat on ${s.names[winner]} last.` : `${n}. Nobody had more.`, winners: [winner] };
}

// ---------- robots ----------
// They know what everybody at the table can see: where the cat is and which cards are left.
function robotCard(v, seat, rng) {
  const S = CONFIG.STEPS, steps = v.steps, near = (i) => steps[i] === S - 1;
  const others = SEATS.filter((i) => i !== seat), danger = others.some(near);
  // a guess at the others: they save high cards until the cat is close to somebody
  const guess = others.map((i) => {
    const keen = near(i) ? 0.35 : danger || near(seat) ? 0.2 : 0.05, w = v.left[i].map((c) => Math.exp((keen - 0.3) * c)), sum = w.reduce((a, b) => a + b, 0);
    return v.left[i].map((c, k) => [c, w[k] / sum]);
  });
  const worth = (at) => SEATS.reduce((t, i) => t + (i === seat ? 3 : -1) * at[i], 0), now = worth(steps);
  const gain = [...SEATS.map((i) => { const at = stepTowards(steps, i); return at[i] < S ? worth(at) - now : (i === seat ? 10 : -5) - now; }), 0];
  const cards = [null, null, null, null];
  const value = v.hand.map((mine) => {
    let sum = 0; cards[seat] = mine;
    for (const [a, pa] of guess[0]) for (const [b, pb] of guess[1]) for (const [c, pc] of guess[2]) {
      cards[others[0]] = a; cards[others[1]] = b; cards[others[2]] = c;
      const who = judge(cards).caller; sum += pa * pb * pc * gain[who == null ? 4 : who];
    }
    return sum - 0.8 * mine; // a high card is worth keeping
  });
  const top = Math.max(...value), odds = value.map((x) => Math.exp((x - top) / 1.8)); // not always the same card
  let r = rng.int(1e6) / 1e6 * odds.reduce((a, b) => a + b, 0);
  for (let i = 0; i < odds.length; i++) { r -= odds[i]; if (r < 0) return v.hand[i]; }
  return v.hand[v.hand.length - 1];
}

module.exports = {
  CONFIG, judge, stepTowards,
  init(ctx) {
    const s = { phase: 'deal', hand: 0, round: 0, names: ctx.players.map((p) => p.name), left: [], picks: [], cancelled: [], caller: null, steps: [0, 0, 0, 0], lap: null, laps: [] };
    deal(s, ctx); return s;
  },
  action(s, seat, a, ctx) {
    if (!SEATS.includes(seat) || !a || a.type !== 'play') return 'You cannot do that.';
    if (s.phase !== 'pick') return 'Wait for the next round.';
    if (s.picks[seat] != null) return 'Your card is already down.';
    if (!Number.isInteger(a.card) || !s.left[seat].includes(a.card)) return 'You do not have that card.';
    s.picks[seat] = a.card; ctx.emit('down', { seat });
    if (!waiting(s).length) flip(s, ctx);
  },
  timeout(s, name, ctx) {
    if (name !== s.phase) return;
    if (name === 'deal') return nextRound(s, ctx);
    if (name === 'pick') { for (const i of waiting(s)) s.picks[i] = ctx.rng.pick(s.left[i]); return flip(s, ctx); } // too slow: any card
    if (name === 'last') return flip(s, ctx);
    if (name === 'flip') return judge(s.picks).cancelled.length ? cancel(s, ctx) : call(s, ctx);
    if (name === 'cancel') { if (judge(s.picks).caller != null) return call(s, ctx); ctx.emit('yawn'); return go(s, 'yawn', ctx); }
    if (name === 'call') return move(s, ctx);
    if (name === 'move' || name === 'yawn' || name === 'lap') return finish(s, ctx);
  },
  table(s) {
    const open = !['deal', 'pick', 'last', 'end'].includes(s.phase);
    return {
      phase: s.phase, waiting: waiting(s), hand: s.hand, hands: CONFIG.HANDS,
      steps: s.steps.slice(), lap: s.lap, laps: lapsOf(s), left: s.left.map((l) => l.slice()),
      down: s.picks.map((c) => c != null), cards: open ? s.picks.slice() : null, cancelled: s.cancelled.slice(), caller: s.caller,
    };
  },
  phone(s, seat) {
    const told = ['move', 'yawn', 'lap'].includes(s.phase);
    return {
      phase: s.phase, yourMove: waiting(s).includes(seat), hand: s.left[seat].slice(), mine: s.picks[seat],
      news: told ? (s.caller === seat ? (s.lap === seat ? 'lap' : 'step') : s.cancelled.includes(seat) ? 'cancelled' : 'none') : null,
      steps: s.steps.slice(), laps: lapsOf(s), left: s.left.map((l) => l.slice()),
    };
  },
  over: (s) => (s.phase === 'end' ? result(s) : null),
  bot: (v, seat, rng) => (v.yourMove ? { type: 'play', card: robotCard(v, seat, rng) } : null),
};
