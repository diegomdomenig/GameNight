'use strict';
// The example nights for the lesson. Seats: 0 Ana, 1 Ben, 2 Cleo, 3 Dov. Hours: 1 = 10pm, 2 = 11pm, 3 = midnight, 4 = 1am, 5 = 2am.
// Aunt Prudence walks: Dining Hall, Kitchen, Conservatory, Observatory, Gallery, Bedroom.
const SEED = 344; // with this seed the game itself deals the morning facts the story needs, and puts its question to Ana
const ALL = [0, 1, 2, 3];
const NIGHT = {
  plan: 0, habit: 'noCellar', habits: ['noCellar'], victims: ['prudence', 'crispin', 'reggie'],
  route: ['dining', 'kitchen', 'conservatory', 'observatory', 'gallery', 'bedroom'],
  scraps: [
    { torn: { hour: 2, rooms: ['kitchen', 'conservatory', 'dining'] }, smudged: { hour: 4, rooms: ['gallery', 'dining'] } },
    { torn: { hour: 1, rooms: ['library', 'kitchen', 'conservatory'] }, smudged: { hour: 4, rooms: ['kitchen', 'gallery'] } },
    { torn: { hour: 1, rooms: ['conservatory', 'library', 'kitchen'] }, smudged: { hour: 3, rooms: ['observatory', 'gallery'] } },
    { torn: { hour: 3, rooms: ['gallery', 'observatory', 'kitchen'] }, smudged: { hour: 5, rooms: ['bedroom', 'library'] } },
  ],
  devices: ['piano', 'rug', 'moose', 'cannon'],
};
const TRAPS = [[2, 'conservatory'], [4, 'gallery'], [1, 'library'], [3, 'gallery']];
const place = (hour, room) => ({ hour, room });
const saw = (hour, room) => ({ type: 'testify', kind: 'route', hour, room });
const trapOf = (about, hour, room) => ({ type: 'testify', kind: 'trap', about, hour, room });
const blame = (seat) => ({ type: 'ballot', choice: 'accuse', seat });
const NOBODY = { type: 'ballot', choice: 'natural' }, CONFESS = { type: 'ballot', choice: 'confess' };

module.exports = (t) => {
  const snap = (label) => label && t.snap(label);
  const allReady = () => ALL.forEach((i) => t.act(i, { type: 'ready', on: true }));
  const is = (phase, step) => { const v = t.table(); return v.phase === phase && (step === undefined || v.step === step); };
  const want = (phase, step) => { if (!is(phase, step)) throw new Error(`Expected ${phase} ${step || ''}, got ${t.table().phase} ${t.table().step}`); };
  const pass = (phase) => { while (is(phase)) t.wait(); };

  // From the first screen to the moment the traps are set, with the night above
  function begin(name) {
    t.game(SEED); snap(name && 'intro-walk');
    for (const card of ['intro-traps', 'intro-truth', 'intro-vote']) { t.wait(); snap(name && card); }
    t.wait(); want('nightIntro', 'portrait');
    t.edit((s) => Object.assign(s, JSON.parse(JSON.stringify(NIGHT))));
    snap(name && 'night1-portrait'); t.wait(); snap(name && 'night1-doors'); t.wait(); want('setTrap');
    snap(name && 'traps-empty');
  }
  // Four statements, then every step of the board. Labels: <name>-blank, -ana-pinned, -flip, -trail, -threads1, -hold
  function state(list, name) {
    want('testimony'); snap(name && name + '-blank');
    list.forEach((a, i) => { t.act(i, a); if (i === 0) snap(name && name + '-ana-pinned'); }); want('board', 'flip');
    let threads = 0;
    while (is('board')) { const step = t.table().step; snap(name && `${name}-${step}${step === 'threads' ? ++threads : ''}`); t.wait(); }
  }
  // The replay, one snap for each beat that is not a stamp (stamps: only the last), then the four score cards
  function reveal(name, short) {
    want('replay', 'ballots'); let stamps = 0;
    while (is('replay')) {
      const { type, hour } = t.table().replay.beat;
      if (type === 'stamp') { if (++stamps === 8) snap(name && !short && name + '-stamps'); }
      else if (!short || ['ballots', 'natural', 'shake', 'point'].includes(type)) snap(name && `${name}-${type}${hour && ['walk', 'trap'].includes(type) ? hour : ''}`);
      t.wait();
    }
    for (let k = 1; is('scores', 'count'); k++) { snap(name && `${name}-score${k}`); t.wait(); }
    want('scores', 'ready'); snap(name && name + '-scores');
  }

  // ---------- 1. The whole first night ----------
  begin('main');
  t.act(0, { type: 'aim', ...place(...TRAPS[0]) }); t.snap('traps-ana-aims');
  t.act(0, { type: 'setTrap', ...place(...TRAPS[0]) }); t.snap('traps-ana-set');
  [1, 2, 3].forEach((i) => t.act(i, { type: 'setTrap', ...place(...TRAPS[i]) }));
  want('morning'); t.snap('morning'); allReady();
  const FIRST = [saw(2, 'kitchen'), saw(5, 'bedroom'), trapOf(2, 1, 'library'), saw(2, 'conservatory')];
  state(FIRST, 'first');
  want('question'); t.snap('question'); t.act(t.table().question.seat, { type: 'answered' });
  want('argue'); t.snap('argue1'); allReady();
  state([trapOf(3, 2, 'kitchen'), trapOf(2, 1, 'library'), trapOf(0, 2, 'conservatory'), trapOf(1, 4, 'gallery')], 'second');
  want('argue'); t.snap('argue2'); allReady();
  want('ballot'); t.snap('vote-empty');
  t.act(0, blame(3)); t.act(1, blame(3)); t.act(2, blame(0)); t.snap('vote-three-in'); t.act(3, blame(0));
  reveal('main'); allReady();

  // ---------- 2. The second night: Dov did it, is cornered, and owns up ----------
  // Scraps, walk and facts are the game's own. killer: the one who picks the right room
  function lateNight(killer) {
    pass('nightIntro'); want('setTrap');
    const s = t.state();
    ALL.forEach((i) => { const k = i === killer ? 'torn' : 'smudged', { hour, rooms } = s.scraps[i][k]; t.act(i, { type: 'setTrap', ...place(hour, rooms.find((r) => (r === s.route[hour]) === (i === killer))) }); });
    want('morning'); allReady();
  }
  const fact = (i, n) => { const { kind, about, hour, room } = t.phone(i).facts[n]; return kind === 'trap' ? trapOf(about, hour, room) : saw(hour, room); };
  const talk = () => { if (is('question')) t.act(t.table().question.seat, { type: 'answered' }); want('argue'); allReady(); };
  want('nightIntro', 'portrait'); t.snap('night2-portrait');
  lateNight(3); state(ALL.map((i) => fact(i, i === 1 ? 2 : 1))); talk(); // Ben saw him at 1am, Cleo knows Dov's trap
  state(ALL.map((i) => fact(i, 0))); talk();
  want('ballot'); t.snap('night2-vote');
  t.act(3, CONFESS); t.snap('night2-dov-owns-up'); [0, 1, 2].forEach((i) => t.act(i, blame(3)));
  reveal('night2', true); allReady();

  // ---------- 3. The third night: Uncle Reggie, double points. Ana did it and nobody notices ----------
  want('nightIntro', 'portrait'); t.snap('night3-portrait');
  lateNight(0); state(ALL.map((i) => fact(i, i === 1 ? 2 : 1))); talk(); state(ALL.map((i) => fact(i, i === 1 ? 0 : 2))); talk(); // Ben keeps quiet about 10pm, so nobody can tell
  want('ballot'); t.snap('night3-vote');
  ALL.forEach((i) => t.act(i, NOBODY));
  reveal('night3', true); allReady();
  pass('awards'); want('final'); t.snap('final');

  // ---------- 4. The first night again, with a deal between Ana and Cleo ----------
  function deal(name, cleo) {
    begin(); TRAPS.forEach((x, i) => t.act(i, { type: 'setTrap', ...place(...x) })); allReady();
    state(FIRST); t.act(t.table().question.seat, { type: 'answered' }); snap(name === 'deal' && 'deal-argue'); allReady();
    state([trapOf(0, 4, 'dining'), trapOf(2, 1, 'library'), trapOf(0, 4, 'dining'), trapOf(1, 4, 'gallery')], name === 'deal' ? 'deal-second' : null); allReady();
    want('ballot'); snap(name + '-vote');
    t.act(2, cleo); snap(name + '-cleo-votes'); t.act(0, blame(1)); t.act(1, NOBODY); t.act(3, NOBODY);
    reveal(name, true);
  }
  deal('deal', blame(0));  // Cleo breaks it: Ana is blamed by one
  deal('kept', NOBODY);    // Cleo keeps it: Ana is blamed by nobody

  // ---------- 5. The first night again, but Ana and Ben both choose the Kitchen: all four miss ----------
  begin();
  [[2, 'kitchen'], [4, 'kitchen'], TRAPS[2], TRAPS[3]].forEach((x, i) => t.act(i, { type: 'setTrap', ...place(...x) })); t.snap('miss-morning'); allReady();
  state([saw(5, 'bedroom'), saw(5, 'bedroom'), trapOf(2, 1, 'library'), saw(2, 'conservatory')]); t.act(t.table().question.seat, { type: 'answered' }); allReady();
  state([trapOf(0, 2, 'kitchen'), trapOf(2, 1, 'library'), saw(3, 'observatory'), trapOf(3, 3, 'gallery')]); allReady();
  want('ballot'); t.snap('miss-vote');
  t.act(0, blame(3)); t.act(1, blame(3)); t.act(2, NOBODY); t.act(3, NOBODY);
  reveal('miss');
};
