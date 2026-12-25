'use strict';
// The example rounds of the lesson. The snap labels follow the beats in script.md.
// Edited: which signs come up, the secret wants and the drawn envelopes. Everything else comes out of the rules.
const ANA = 0, BEN = 1, CLEO = 2, DOV = 3;
// One issue from every pair, as in a real game: fountain, goose, volcano in election 1
const DEAL = [[21, 1, 10], [15, 7, 11], [17, 13, 19], [5, 3, 24]];
// [side, coins] per issue. Fountain: gravy 0, tea 1. Goose: knight 0, deport 1. Volcano: lid 0, tickets 1.
const WANTS = [
  [[1, 2], [1, 3], [1, 1]],   // Ana: tea, deport, tickets
  [[0, 1], [0, 3], [0, 2]],   // Ben: gravy, knight, lid
  [[1, 3], [0, 1], [1, 2]],   // Cleo: tea, knight, tickets
  [[0, 2], [1, 1], [0, 3]],   // Dov: gravy, deport, lid
];

module.exports = (t) => {
  const phase = (name, step) => { const v = t.table(); if (v.phase !== name || (step !== undefined && v.step !== step)) throw new Error(`Expected ${name} ${step || ''}, but it is ${v.phase} ${v.step}`); };
  const to = (name, step) => { for (let k = 0; k < 40; k++) { const v = t.table(); if (v.phase === name && (step === undefined || v.step === step)) return; t.wait(); } phase(name, step); };
  const slips = (list) => t.edit((s) => { s.slips = list; });
  const verdicts = (by) => { for (const [seat, say] of Object.entries(by)) t.act(+seat, { type: 'verdict', say }); };
  const ready = () => { for (const p of [ANA, BEN, CLEO, DOV]) t.act(p, { type: 'ready', on: true }); };
  const vote = (list) => list.forEach((who, seat) => t.act(seat, { type: 'vote', for: who }));

  // ---------- election 1, up to the goose envelope. snap is off in the replay ----------
  function firstElection(snap) {
    t.game(12).edit((s) => { s.deal = DEAL.map((x) => x.slice()); s.interests[0] = WANTS.map((w) => w.map(([side, value]) => ({ side, value }))); });
    snap('intro');
    ready(); snap('sign-fountain');
    t.wait(); snap('sign-goose');
    t.wait(); snap('sign-volcano');
    to('manifesto'); snap('promise-open');
    t.act(ANA, { type: 'draft', pick: [1, 0, 1] }); snap('promise-ana-chosen');
    t.act(ANA, { type: 'manifesto', sides: [1, 0, 1] }); snap('promise-ana-sealed');
    t.act(BEN, { type: 'manifesto', sides: [0, 0, 0] }).act(CLEO, { type: 'manifesto', sides: [1, 1, 1] }).act(DOV, { type: 'manifesto', sides: [1, 1, 1] });
    phase('posters'); snap('posters');
    t.wait(); phase('hustings'); snap('campaign');
    ready(); phase('vote'); snap('vote-open');
    t.act(BEN, { type: 'draft', pick: ANA }); snap('vote-ben-chose-ana');
    vote([CLEO, ANA, ANA, BEN]); phase('count', 'ballots'); snap('count-ballots');
    t.wait(); phase('count', 'points'); snap('count-points');
    t.wait(); phase('count', 'winner'); snap('count-ana-mayor');
    t.wait(); phase('govern'); slips(['blank', 'bribe', 'tape']); snap('govern-ana-envelopes');
    t.act(ANA, { type: 'draft', pick: ['keep', null, null] }); snap('govern-ana-keeps-fountain');
    t.act(ANA, { type: 'draft', pick: ['keep', null, 'excuse'] }); snap('govern-ana-volcano-red-tape');
    t.act(ANA, { type: 'draft', pick: ['keep', 'excuse', 'excuse'] }); snap('govern-ana-blames-goose');
    t.act(ANA, { type: 'govern', choices: ['keep', 'excuse', 'excuse'] });
    phase('issueReveal', 'promise'); snap('fountain-promise');
    t.wait(); snap('fountain-kept');
    t.wait(); phase('law'); snap('fountain-law-tea');
    t.wait(); snap('goose-promise');
    t.wait(); snap('goose-broken');
    t.wait(); phase('excuse'); snap('goose-excuse-open');
    t.act(ANA, { type: 'phrase', k: 0 }); snap('goose-excuse-phrase');
    t.act(ANA, { type: 'done' }); phase('verdict'); snap('goose-verdict-open');
  }
  // The volcano is the same in both games: really Red Tape, and Cleo doubts it
  function volcano(snap) {
    t.wait(); phase('issueReveal', 'promise'); snap('volcano-promise');
    t.wait(); snap('volcano-broken');
    t.wait(); snap('volcano-excuse-open');
    t.act(ANA, { type: 'phrase', k: 0 }); snap('volcano-excuse-phrase');
    t.act(ANA, { type: 'done' }); snap('volcano-verdict-open');
    t.act(CLEO, { type: 'draft', pick: 'inquire' }); snap('volcano-verdict-cleo-inquires');
    verdicts({ [BEN]: 'believe', [CLEO]: 'inquire', [DOV]: 'believe' });
    phase('verdictReveal', 'paddles'); snap('volcano-paddles');
    t.wait(); snap('volcano-opened-red-tape');
    t.wait(); phase('law'); snap('volcano-law-lid');
  }
  const on = (label) => t.snap(label), off = () => {};

  // ---------- game A: everybody believes the goose lie ----------
  firstElection(on);
  verdicts({ [BEN]: 'believe', [CLEO]: 'believe', [DOV]: 'believe' });
  phase('verdictReveal', 'paddles'); t.snap('goose-paddles-all-believe');
  t.wait().snap('goose-sealed');
  t.wait().snap('goose-law-deported');
  volcano(off);
  t.wait(); phase('termEnd'); t.snap('election-1-over');

  // Elections 2 to 4, quickly: promises, votes, envelopes, choices, and who inquires
  function election(plan) {
    to('manifesto');
    for (const p of t.table().waiting.slice()) t.act(p, { type: 'manifesto', sides: t.phone(p).interests.map((w) => w.side) });
    to('hustings'); ready(); vote(plan.votes); to('govern'); slips(plan.slips);
    if (t.table().mayor !== plan.mayor) throw new Error('Wrong mayor');
    t.act(plan.mayor, { type: 'govern', choices: plan.choices });
    while (t.table().phase !== 'termEnd') {
      const v = t.table();
      if (v.phase === 'excuse') t.act(plan.mayor, { type: 'phrase', k: 0 }).act(plan.mayor, { type: 'done' });
      else if (v.phase === 'verdict') verdicts(Object.fromEntries([0, 1, 2, 3].filter((p) => p !== plan.mayor).map((p) => [p, (plan.inquire[v.current.i] || []).includes(p) ? 'inquire' : 'believe'])));
      else t.wait();
    }
  }
  t.wait().snap('election-2-ana-rests');
  to('manifesto'); t.snap('election-2-promise-open');
  election({ mayor: BEN, votes: [BEN, CLEO, BEN, BEN], slips: ['bribe', 'tape', 'blank'], choices: ['excuse', 'excuse', 'keep'], inquire: { 0: [DOV] } });
  election({ mayor: CLEO, votes: [CLEO, CLEO, ANA, CLEO], slips: ['blank', 'bribe', 'tape'], choices: ['keep', 'keep', 'excuse'], inquire: {} });
  election({ mayor: ANA, votes: [DOV, ANA, ANA, ANA], slips: ['bribe', 'blank', 'tape'], choices: ['excuse', 'keep', 'excuse'], inquire: { 0: [DOV] } });
  t.wait(); phase('memoirGuess'); t.snap('memoirs-guess-open');
  t.act(DOV, { type: 'draft', pick: ANA }).snap('memoirs-dov-names-ana');
  t.act(ANA, { type: 'guess', who: BEN }).act(BEN, { type: 'guess', who: ANA }).act(CLEO, { type: 'guess', who: BEN }).act(DOV, { type: 'guess', who: ANA });
  phase('memoirOpen', 'box'); t.snap('memoirs-box');
  while (t.wait().table().step === 'slips') { const m = t.table().memoirs, x = m.slips[m.slips.length - 1]; t.snap(`memoirs-slip-${x.key}-${x.result}`); }
  phase('memoirOpen', 'lies'); t.snap('memoirs-lies');
  t.wait().snap('memoirs-guesses');
  while (t.wait().table().phase === 'purses') { const c = t.table().purses.columns; t.snap(`purses-${c[c.length - 1].key}`); }
  t.snap('statue');

  // ---------- game B: the same election again, but Dov inquires about the goose ----------
  firstElection(off);
  t.act(DOV, { type: 'draft', pick: 'inquire' }).snap('replay-goose-dov-inquires');
  verdicts({ [BEN]: 'believe', [CLEO]: 'believe', [DOV]: 'inquire' });
  t.snap('replay-goose-paddles');
  t.wait().snap('replay-goose-opened-bribe');
  t.wait().snap('replay-goose-law-deported');
  volcano(on);
};
