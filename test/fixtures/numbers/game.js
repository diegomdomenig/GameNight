'use strict';
const waiting = (s) => (s.phase === 'pick' ? [0, 1, 2, 3].filter((i) => s.picks[i] == null) : []);
function reveal(s, ctx) { s.phase = 'reveal'; const c = s.picks.map((p) => s.picks.filter((q) => q === p).length); let best = -1; s.picks.forEach((p, i) => { if (p && c[i] === 1 && (best < 0 || p > s.picks[best])) best = i; }); s.best = best; if (best >= 0) s.scores[best] += s.picks[best]; ctx.emit('reveal'); ctx.timer(4000, 'next'); }
module.exports = {
  init(ctx) { ctx.timer(20000, 'pick'); return { phase: 'pick', round: 1, picks: [null, null, null, null], scores: [0, 0, 0, 0], best: -1 }; },
  action(s, seat, a, ctx) {
    if (a.type !== 'pick' || seat < 0) return 'You cannot do that.';
    if (s.phase !== 'pick' || s.picks[seat] != null) return 'You have already picked.';
    if (!Number.isInteger(a.n) || a.n < 1 || a.n > 5) return 'Pick a number from 1 to 5.';
    s.picks[seat] = a.n; if (!waiting(s).length) reveal(s, ctx);
  },
  timeout(s, name, ctx) { if (s.phase === 'pick') { s.picks = s.picks.map((p) => p == null ? 0 : p); return reveal(s, ctx); } if (s.round === 3) { s.phase = 'end'; return; } s.round++; s.phase = 'pick'; s.picks = [null, null, null, null]; ctx.timer(20000, 'pick'); },
  table: (s) => ({ phase: s.phase, waiting: waiting(s), round: s.round, scores: s.scores, picks: s.phase === 'pick' ? null : s.picks, best: s.best }),
  phone: (s, i) => ({ phase: s.phase, yourMove: waiting(s).includes(i), mine: s.picks[i], score: s.scores[i] }),
  over(s) { if (s.phase !== 'end') return null; const m = Math.max(...s.scores), winners = m ? [0, 1, 2, 3].filter((i) => s.scores[i] === m) : []; return { headline: winners.length ? 'The loneliest number wins' : 'Nobody scored', detail: s.scores.join(' to '), winners }; },
  bot: (v, seat, rng) => ({ type: 'pick', n: rng.range(1, 5) }),
};
