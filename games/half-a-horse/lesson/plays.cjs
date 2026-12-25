'use strict';
// The example rounds of the Half a Horse lesson
const say = (t, p, scene, notes) => { [0, 1, 2, 3].forEach((i) => t.act(i, { type: 'doneTalking', on: true, scene })); if (p) t.snap(p + '-notes'); notes.forEach(([beast, iTake, youTake], i) => { t.act(i, { type: 'sendNote', beast, iTake, youTake, scene }); if (p && !i) t.snap(p + '-ana-posted'); }); };
const locks = (t, scene, orders) => orders.forEach(([beast, strut, tomato], i) => { t.act(i, { type: 'lockOrder', beast, strut, tomato: tomato || null, scene }); if (i < 2) t.snap(`s${scene}-locked-${i}`); });
// One snap for each beat of the curtain: s1-rise, s1-loners, s1-parade, s1-strain1, s1-verdict1 ...
const show = (t, p) => { const seen = {}; while (t.table().phase === 'curtain') { const v = t.table(), k = v.beats[v.beat].kind; seen[k] = (seen[k] || 0) + 1; t.snap(`${p}-${k}${/strain|verdict/.test(k) ? seen[k] : ''}`); t.wait(); } t.snap(p + '-tally'); };
module.exports = (t) => {
  t.game(11);
  t.edit((s) => { // horse camel cow ostrich crocodile moose
    [[1, 2, 5], [0, 2, 6], [0, 1, 4], [2, 3, 7], [0, 3, 5], [1, 3, 6]].forEach(([a, b, seam], i) => Object.assign(s.beasts[i], { owners: [a, b], seam }));
    const first = [null, 'critics', 'mumbling'], rest = s.twists.filter((x) => x && !first.includes(x) && x !== 'silent'); s.twists = [...first, ...rest].slice(0, 8); });
  t.edit((s) => { [0, 1, 4, 2].forEach((b, i) => { s.players[i].patron = b; }); });
  t.snap('intro'); [0, 1, 2, 3].forEach((i) => t.act(i, { type: 'gotIt' }));
  t.snap('s1-card'); t.wait(); t.snap('s1-talk');
  say(t, 's1', 1, [['camel', 3, 3], ['moose', 2, 4], ['camel', 3, 3], ['moose', 4, 2]]);
  t.snap('s1-orders'); locks(t, 1, [['camel', 3], ['moose', 3], ['camel', 3], ['moose', 4]]); show(t, 's1');
  [0, 1, 2, 3].forEach((i) => t.act(i, { type: 'next', scene: 1 }));
  t.snap('s2-card'); t.wait(); t.snap('s2-talk');
  say(t, null, 2, [['cow', 2, 3], ['cow', 3, 2], ['horse', 3, 3], ['ostrich', 4, 4]]);
  t.snap('s2-orders'); locks(t, 2, [['cow', 2], ['horse', 3], ['horse', 3], ['ostrich', 4]]); show(t, 's2');
  [0, 1, 2, 3].forEach((i) => t.act(i, { type: 'next', scene: 2 }));
  t.snap('s3-card'); t.wait(); t.snap('s3-talk');
  say(t, null, 3, [['cow', 2, 2], ['moose', 4, 4], ['ostrich', 4, 4], ['moose', 4, 4]]);
  t.snap('s3-orders'); locks(t, 3, [['cow', 2, 'moose'], ['moose', 4], ['ostrich', 4], ['moose', 4]]); show(t, 's3');
  t.until((v) => v.phase === 'tally' && v.scene === 8); t.until((v) => v.phase === 'call'); t.snap('call-lineup');
  while (t.table().phase === 'call') { t.wait(); if (t.table().phase === 'call') t.snap('call-' + t.table().step); }
  t.snap('patrons'); while (t.table().phase === 'patrons') { t.wait(); if (t.table().phase === 'patrons') t.snap('patrons' + t.table().now + '-' + t.table().portraits.filter((p) => !p.covered).length); }
  t.snap('end');
};
