'use strict';
// The example nights of the A Terrible Accident lesson, played through the real rules.
// Night 1: Ana strikes a match, keeps quiet, and Cleo is blamed. Night 2: Ben's guard sees Dov. Night 3: two kegs, no match.
const at = (l) => 'ABCDEF'.indexOf(l[0]) + 6 * (l[1] - 1);
const order = (t, seat, act, l) => t.act(seat, { type: 'order', act, w: at(l) });
// One snap for each step: s1-deliveries, s1-hush, s1-origins, s1-wave1 ... s1-report; s1-envelope0 ... ; s1-ballot0 ..., s1-dock, s1-truth
const steps = (t, p, phase) => { while (t.table().phase === phase) { const s = t.table().step; t.snap(`${p}-${s.kind}${s.wave || ''}${['envelope', 'ballot', 'held', 'chest', 'open'].includes(s.kind) ? s.seat : ''}`); t.wait(); } };
const claims = (t, p, quiet = {}) => { // everybody claims everything, except the places named in quiet[seat]
  t.wait(); t.snap(p + '-claims');
  [0, 1, 2, 3].forEach((i) => { const file = t.phone(i).slips.filter((c) => !c.blank && !(quiet[i] || []).includes(c.label)).map((c) => c.id); t.act(i, { type: 'claims', file }); if (!i) t.snap(p + '-posted'); });
  steps(t, p, 'envelopes');
};
const vote = (t, p, votes) => { t.snap(p + '-hearing'); [0, 1, 2, 3].forEach((i) => t.act(i, { type: 'ready' })); t.snap(p + '-verdict'); votes.forEach((v, i) => { t.act(i, { type: 'vote', for: v }); if (i < 3) t.snap(`${p}-voted${i}`); }); steps(t, p, 'trial'); };
const toNight = (t, p) => { while (t.table().phase !== 'dusk') { const v = t.table(); if (v.phase === 'payout') t.snap(p + '-paid'); if (v.phase === 'dawn') t.snap(p + '-dawn'); t.wait(); } };

module.exports = (t) => {
  t.game(15);
  t.edit((s) => { // B3 holds one keg; C3 and D3 beside it hold three
    s.kegs = [1, 3, 0, 3, 0, 0, 3, 0, 2, 2, 0, 1, 0, 1, 3, 3, 0, 3, 1, 2, 0, 0, 3, 0, 2, 3, 3, 0, 1, 3, 1, 3, 2, 1, 3, 0];
    s.stashes = ['F1', 'E2', 'C1', 'F6'].map(at);
    const vals = [4, 5, 7, 8];
    s.policies = [['A5', 'B1', 'F5', 'C3'], ['A2', 'B4', 'C6', 'E6'], ['E1', 'A6', 'D3', 'B5'], ['C5', 'D1', 'B6', 'E4']].map((l) => l.map((x, i) => ({ w: at(x), value: vals[i], isNew: false })));
  });
  t.snap('intro');
  [0, 1, 2, 3].forEach((i) => t.act(i, { type: 'ready' }));
  t.snap('s1-dusk');
  order(t, 0, 'strike', 'B3'); t.snap('s1-sealed');
  order(t, 1, 'deliver', 'A4'); order(t, 2, 'deliver', 'D6'); order(t, 3, 'deliver', 'C1');
  steps(t, 's1', 'blast'); claims(t, 's1', { 0: ['C3'] }); vote(t, 's1', [2, 2, 1, 2]); toNight(t, 's1');

  t.edit((s) => { s.policies[2].find((p) => p.isNew).w = at('A2'); }); // Cleo's new insurance, far from the next fire
  t.snap('s2-dusk');
  order(t, 1, 'guard', 'E2'); t.snap('s2-ben'); order(t, 3, 'strike', 'E3'); t.snap('s2-dov');
  order(t, 0, 'deliver', 'A1'); order(t, 2, 'deliver', 'A3');
  steps(t, 's2', 'blast'); claims(t, 's2'); vote(t, 's2', [3, 3, 3, 1]); toNight(t, 's2');

  t.snap('s3-dusk');
  order(t, 0, 'deliver', 'E5'); order(t, 1, 'deliver', 'E5');
  order(t, 2, 'guard', 'C1'); order(t, 3, 'guard', 'F6');
  steps(t, 's3', 'blast'); claims(t, 's3'); toNight(t, 's3');

  // Nights 4 and 5: robots plot for everybody
  while (t.table().phase !== 'confession') { const ph = t.table().phase, open = [0, 1, 2, 3].filter((i) => ['dusk', 'claims', 'verdict'].includes(ph) && !t.phone(i).sealed); if (ph === 'claims' && !t.table().awake) t.wait(); else if (open.length) t.bot(open[open.length - 1]); else t.wait(); }
  while (t.table().phase === 'confession' && t.table().confession.night === 1) { const s = t.table().step; t.snap(`conf-${s.kind}${s.wave || ''}${s.stamp ? '-' + s.stamp.kind : ''}`); t.wait(); }
  t.until((v) => v.phase === 'stashes'); t.snap('crime');
  while (t.table().phase === 'stashes') { t.wait(); if (t.table().phase === 'stashes') { const v = t.table(); t.snap(`${v.step.kind}${v.step.seat}`); } }
  t.snap('end');
};
