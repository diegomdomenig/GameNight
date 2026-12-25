'use strict';
// The example rounds of the Somebody's Heavy lesson. Seats: 0 Ana, 1 Ben, 2 Cleo, 3 Dov.
// One trip down two floors. The second lift is then played four ways: Ben throws, nobody throws, Ana searches Ben, Ana searches Cleo.
const SEED = 83; // Cleo's strand frays in every version of the trip, and later the doubled last trip lifts Cleo from third place to first
const STRANDS = [7, 5, 6, 4]; // 22 in all. Ana says 4, the others tell the truth, so the table says 19
const CLAIMS = [4, 5, 6, 4];
const IDOL = 5, URN = 4, DRUM = 3, MASK = 2;

module.exports = (t) => {
  let pre = '';
  const first = (label) => { if (!pre) t.snap(label); }; // the replays start the same way, so those moments are kept once
  const snap = (label) => t.snap(pre + label);
  const all = (f) => [0, 1, 2, 3].forEach((i) => t.act(i, f(i)));
  const done = () => all(() => ({ type: 'ready', on: true }));
  const reach = (floor, picks) => all((i) => ({ type: 'reach', relic: `${floor}-${picks[i]}` }));
  const vote = (votes) => all((i) => ({ type: 'vote', deeper: votes[i] }));
  const nothing = { type: 'nothing' };
  // The rope takes the strain, strand by strand, then two seconds of silence
  const strain = (name, keep) => { for (const step of ['ana', 'ben', 'cleo', 'dov', 'silence']) { keep(`${name}-${step}`); t.wait(); } };

  // From the fresh rope to the arguing before the second lift
  function trip() {
    t.game(SEED).edit((s) => { s.strands = STRANDS.slice(); });
    first('your-strand');
    all((i) => ({ type: 'post', claim: CLAIMS[i] })); first('four-numbers');
    t.wait(); first('down-to-floor-1'); t.wait(); first('who-takes-what');
    done(); first('reach-1');
    const pick = (i, r) => t.act(i, { type: 'reach', relic: `1-${r}` });
    pick(0, IDOL); first('reach-1-ana'); pick(3, IDOL); first('reach-1-dov'); pick(1, URN); pick(2, DRUM); first('grab-1-dark');
    t.wait(); first('grab-1-taken'); t.wait(); first('grab-1-crumbles'); t.wait(); first('grab-1-weight');
    t.wait(); first('deeper-or-up');
    done(); first('vote-1');
    t.act(0, { type: 'vote', deeper: true }); first('vote-1-ana'); [false, false, true].forEach((d, i) => t.act(i + 1, { type: 'vote', deeper: d })); first('vote-1-dark'); t.wait(); first('vote-1-count');
    t.wait(); first('down-to-floor-2'); t.wait(); first('floor-2-relics');
    done(); reach(2, [IDOL, URN, DRUM, MASK]); t.wait(); first('grab-2-taken'); t.wait(); first('grab-2-weight');
    t.wait(); done(); vote([false, false, false, true]); t.wait(); first('vote-2-count');
    t.wait(); first('argue-1');
    done(); first('throw-1');
    t.act(1, nothing); first('throw-1-ben'); [0, 2, 3].forEach((i) => t.act(i, nothing)); first('throw-1-dark'); t.wait(); first('nobody-threw'); t.wait();
    strain('lift-1', first);
    first('lift-1-holds'); t.wait(); first('strand-frays'); t.wait(); first('argue-2');
    done(); first('throw-2');
  }
  const daylight = () => { t.wait(); snap('daylight-light'); t.wait(); snap('daylight'); };

  // ---------- The round, step by step. Ben throws the Clay Urn, and the rope holds
  trip();
  t.act(1, { type: 'throw', relic: `1-${URN}` }); snap('throw-2-ben'); [0, 2, 3].forEach((i) => t.act(i, nothing)); snap('throw-2-dark');
  t.wait(); snap('ben-threw'); t.wait();
  strain('lift-2', snap);
  snap('lift-2-holds'); daylight();
  t.wait(); snap('confession-strands'); done(); snap('confession-hands'); done(); snap('confession-throws');
  done(); snap('trip-1-scores'); done(); snap('new-rope');

  // ---------- The rest of that evening, played by the robots
  t.until((v) => v.phase === 'scores' && v.expedition === 2); snap('trip-2-scores');
  t.until((v) => v.phase === 'deal' && v.expedition === 3); snap('last-trip');
  t.until((v) => v.expedition === 3 && ((v.phase === 'surface' && v.step === 'bags') || (v.phase === 'snap' && v.step === 'losses'))); snap('last-trip-bags');
  t.until((v) => v.phase === 'scores'); snap('last-trip-scores');
  t.until((v) => v.phase === 'final'); snap('winner');

  // ---------- The same second lift, but nobody throws
  pre = 'snap-'; trip();
  all(() => nothing); t.wait(); snap('nobody-threw'); t.wait();
  strain('lift', snap);
  snap('crack'); t.wait();
  for (const who of ['ana', 'ben', 'cleo', 'dov']) { snap(`truth-${who}`); t.wait(); }
  snap('sum'); t.wait(); snap('bags'); t.wait(); snap('losses');

  // ---------- The same second lift, but Ana searches Ben, the heaviest bag
  pre = 'search-'; trip();
  t.act(0, { type: 'search', target: 1 }); snap('ana-locked'); [1, 2, 3].forEach((i) => t.act(i, nothing)); t.wait(); snap('nothing-fell');
  t.wait(); snap('ana-names-ben'); t.wait(); snap('bag-opens'); t.wait(); snap('ben-pays'); t.wait();
  strain('lift', (label) => { if (label === 'lift-silence') snap(label); });
  snap('holds'); daylight();

  // ---------- The same second lift, but Ana searches Cleo, who is not the heaviest
  pre = 'wrong-'; trip();
  all((i) => (i === 0 ? { type: 'search', target: 2 } : nothing)); t.wait();
  t.wait(); snap('ana-names-cleo'); t.wait(); snap('bag-opens'); t.wait(); snap('ana-pays'); t.wait();
  strain('lift', () => {}); t.wait(); t.wait(); snap('daylight');
};
