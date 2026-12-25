'use strict';
// A game that misbehaves on request, so the tests can prove that the base survives it. Never shown on the shelf.
const open = (s) => [0, 1, 2, 3].filter((i) => !s.done[i]);
let booms = 0;
module.exports = {
  init: () => ({ done: [false, false, false, false], score: 0, pad: 0, bad: '', note: '' }),
  action(s, seat, a, ctx) {
    switch (a.type) {
      case 'done': if (s.done[seat]) return 'You are done already.'; s.done[seat] = true; return;
      case 'reset': s.done = [false, false, false, false]; return;
      case 'pad': s.pad = a.n; s.score++; return;
      case 'throw': s.score = 99; throw new Error('test: action threw');
      case 'bad': s.bad = a.part; return; // views or over() throw from now on
      case 'boom': booms = 0; ctx.timer(100, 'boom'); return; // the timeout throws the first two times
      case 'text': ctx.timer(50, 'text'); return;
      case 'timer': ctx.timer(a.ms, 'plain'); return;
      case 'empty': s.score = 99; return '';
      case 'later': setTimeout(() => { throw new Error('test: thrown later'); }, 5); return;
      default: return 'No.';
    }
  },
  timeout(s, name) {
    if (name === 'boom' && ++booms < 3) { s.score = 99; throw new Error('test: timeout threw'); }
    s.note = name; return name === 'text' ? 'a stray text' : undefined;
  },
  table(s) { if (s.bad === 'table') throw new Error('test: table view threw'); return { phase: 'play', waiting: open(s), score: s.score, note: s.note, pad: 'x'.repeat(s.pad) }; },
  phone(s, i) { if (s.bad === 'phone') throw new Error('test: phone view threw'); return { phase: 'play', yourMove: open(s).includes(i), mine: 'secret-of-seat-' + i }; },
  over(s) { if (s.bad === 'over') throw new Error('test: over threw'); return null; },
  // Seat 3 always tries a refused move, seat 2 throws, seat 1 is refused most of the time
  bot(v, seat, rng) { if (seat === 3) return { type: 'nonsense' }; if (seat === 2) throw new Error('test: robot threw'); return rng.chance(0.06) ? { type: 'done' } : { type: 'nonsense' }; },
};
