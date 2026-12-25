// My Hands Were Tied: the private screen. A form from the town hall: one question, big pasted bills, one red bar to seal it.
// The view decides everything. Only unsent choices live here (st), and they are thrown away when the phase number n changes.
// The phone makes no sounds of its own and never says what a reveal is about to show: a glance at it must prove nothing.
import * as A from './art.js';

const READY_AFTER = 3000; // THAT IS MY EXCUSE wakes up after this
const LEAD = 1400;        // the statue rises first, then the phones talk (the shell has already waited 2.6 s)
const FLASH = 2600;       // how long a sealed choice stays in the open before it is covered
const ORD = ['', '1st', '2nd', '3rd', '4th'];
const PART_ICON = { laws: 'law', elections: 'election', bribes: 'bribe', inquiries: 'inquiry', memoirs: 'memoir', pension: 'pension', hearts: 'heart' };
const PARTS = [['laws', 'Laws'], ['elections', 'Elections'], ['bribes', 'Bribes'], ['inquiries', 'Inquiries'], ['memoirs', 'Best guess'], ['pension', 'Pension']];
// While these are on, the purse on the phone already knows more than the table has shown
const QUIET = ['count', 'issueReveal', 'verdictReveal', 'law', 'memoirOpen', 'purses', 'statue'];

export function mount(root, api) {
  const { h, token, act, toast, you } = api;
  let v = null, info = {}, st = {}, n = null, key = '', sig = '', busy = false, down = false, late = false, wall = '', dead = false, peekAt = 0;
  let line = Promise.resolve(), nextDraft = null, prints = new Map();
  const timers = new Set();
  const after = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); if (!dead) fn(); }, ms); timers.add(t); };

  const back = h('div.mh-back', { 'aria-hidden': 'true' }), body = h('div.mh-body'), peek = h('div.mh-peek', { hidden: true, role: 'status' });
  const page = h('div.mh', { style: { '--dots': A.dotsUrl('rgba(34,41,74,.16)', 7, 1), '--dotsw': A.dotsUrl('rgba(255,249,234,.3)', 7, 1.1) } }, back, body, peek);
  root.append(page);

  // ---------- small parts
  const player = (s) => (info.players || api.players)[s] || api.players[s];
  const name = (s) => player(s).name;
  const who = (s, size = 17) => h('b.mh-who', token(player(s), size), name(s));
  const coins = (x) => `${x} coin${Math.abs(x) === 1 ? '' : 's'}`;
  const signed = (x) => (x < 0 ? `\u2212${-x}` : `+${x}`);
  const minus = (x) => (x < 0 ? `\u2212${-x}` : String(x));
  const hearts = (x) => `${signed(x)} heart${Math.abs(x) === 1 ? '' : 's'}`;
  // Drawings are kept while a screen lasts, so a tap never redraws a picture
  const art = (id, make) => { if (!prints.has(id)) prints.set(id, make()); return prints.get(id); };
  const print = (id, i, side) => art(id, () => A.issuePrint({ issue: v.issues[i].id, side }));
  const person = (s, o = {}) => art(`p${s}${JSON.stringify(o)}`, () => A.candidate({ seat: s, color: player(s).color, shape: player(s).shape, ...o }));
  const head = (s, mood = 'calm') => person(s, { crop: 'head', mood, rosette: false });
  const ico = (id, nm) => art('i' + id + nm, () => A.icon({ name: nm }));
  const tick = () => h('span.mh-tick', A.icon({ name: 'tick' }));
  const panel = (cls, ...kids) => h('section.mh-panel' + cls, kids);
  const ask = (ink, strip, title, sub) => h('header.mh-ask', { class: 'ink-' + ink }, h('div.mh-strip', h('span', strip), v.term > 0 && h('span', `Term ${v.term} of ${v.terms}`)), h('h1', title), sub && h('p', sub));
  const bill = (cls, on, onclick, ...kids) => h('button.mh-bill' + cls, { class: on ? 'on' : '', 'aria-pressed': String(!!on), disabled: busy, onclick }, kids, on && tick());
  const big = (text, onclick, cls = '') => h('button.mh-big' + cls, { disabled: !onclick || busy, onclick }, text);
  const foot = (...kids) => h('footer.mh-foot', kids);
  const mayor = () => who(v.mayor);

  // ---------- sending. One message at a time, so a late draft can never land behind its seal
  const push = (a) => (line = line.then(() => (dead ? null : act(a))).catch(() => null));
  async function send(a) {
    if (busy) return;
    busy = true; nextDraft = null; paint();
    const num = v.n, r = await push({ ...a, n: num });
    if (dead) return;
    if (r && r.error) { if (v.n === num) delete st.flash; busy = false; paint(); }
    else after(2000, () => { if (busy && v.n === num) { busy = false; paint(); } });
  }
  function draft(pick) { // remembered by the Mac: it survives a reload and counts if time runs out
    const idle = nextDraft === null; nextDraft = { pick: Array.isArray(pick) ? pick.slice() : pick, n: v.n };
    if (idle) line = line.then(() => { const d = nextDraft; nextDraft = null; return d && !dead && v.n === d.n && v.yourMove ? act({ type: 'draft', ...d }) : null; }).catch(() => null);
    paint();
  }
  const seal = (a) => { st.flash = Date.now() + FLASH; after(FLASH + 30, paint); send(a); };

  // ---------- secrets: covered, and open only while a finger holds them
  const hold = (what, cls, label, ...kids) => h('button' + cls, { 'aria-label': label + '. Press and keep pressed to look.', 'data-hold': what,
    onpointerdown: (e) => { if (e.button) return; e.preventDefault(); show(what); },
    onkeydown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); show(what); } }, onkeyup: () => show(null), onblur: () => show(null) }, kids);
  const hasSecrets = () => !!(v.interests || v.post || v.cards || (v.term > 0 && !QUIET.includes(v.phase)));
  const dock = () => (hasSecrets() ? hold('mine', '.mh-dock', 'My secrets', ico('dock', 'peek'), h('span', v.isMayor && v.cards ? 'Hold: secrets and envelopes' : v.post ? 'Hold: secrets and post' : v.interests ? 'Hold: my secrets' : 'Hold: my purse')) : null);
  const cover = (what, text, label) => hold(what, '.mh-cover', label, art('cover' + what, () => A.peekCover({ text })));

  const wantRows = () => h('ul.mh-wants', v.interests.map((w) => h('li', A.issuePrint({ issue: v.issues[w.i].id, side: w.side }), h('b', w.name), h('span.mh-coin', A.coin({ value: w.value })))));
  const PEEKS = {
    mine() {
      const top = v.interests && v.interests.reduce((a, b) => (b.value > a.value ? b : a));
      return [
        v.interests && [h('h2', 'You secretly want'), wantRows(), h('p', 'You are paid when the town picks your side, whoever is mayor.')],
        v.phase === 'hustings' && h('p.mh-say', `Try: \u201cI vote for whoever promises ${top.name}.\u201d Or say the opposite.`),
        v.post && A.postCard({ lines: v.post.lines }),
        v.cards && v.phase !== 'govern' && [h('h2', 'Your three envelopes'), h('ul.mh-slips', v.cards.map((c) => h('li', A.slipPicture({ type: c.slip }), h('span', h('b', c.promiseName), h('small', `${c.slipName}. ${{ keep: 'You keep it.', confess: 'You confess.', excuse: 'You blame Red Tape.' }[c.chosen] || ''}`)))))],
        v.payday && v.phase !== 'law' && h('p.mh-say', `Last law: the town chose ${v.issues[v.payday.i].sides[v.payday.side]}. You got ${signed(v.payday.law)}${v.payday.bribe ? `, and the bribe: ${signed(v.payday.bribe)}` : ''}.`),
        !QUIET.includes(v.phase) && h('div.mh-purse', { class: v.purse < 0 ? 'owe' : '' }, A.icon({ name: 'coin' }), h('p', h('b', v.purse < 0 ? `You owe the town ${coins(-v.purse)}` : `Purse: ${coins(v.purse)}`), h('small', PARTS.filter(([k]) => v.parts[k]).map(([k, t]) => `${t} ${minus(v.parts[k])}`).join(', ') || 'Nothing in it yet.'))),
      ];
    },
    payday() {
      const p = v.payday, w = v.interests[p.i], c = v.cards && v.cards[p.i], law = v.issues[p.i].sides[p.side], yes = w.side === p.side;
      const extra = p.bribe ? 'They believed you. The bribe is yours.' : c && c.slip === 'bribe' && c.chosen === 'excuse' ? 'Caught: no bribe for you.' : c && c.slip === 'bribe' ? `You turned down ${coins(v.numbers.bribe)}. Nobody knows. Yet.` : null;
      return [h('h2', 'This law paid you'), h('div.mh-pay', h('b', signed(p.law)), h('span', yes ? ['The town chose ', h('b', law), '. So did you.'] : ['The town chose ', h('b', law), '. You wanted ', h('b', w.name), '.'])),
        p.bribe ? h('div.mh-pay', h('b', signed(p.bribe)), h('span', extra)) : extra && h('p', extra),
        h('div.mh-purse', { class: p.purse < 0 ? 'owe' : '' }, A.icon({ name: 'coin' }), h('p', h('b', p.purse < 0 ? `You owe the town ${coins(-p.purse)}` : `Purse: ${coins(p.purse)}`), p.purse < 0 && h('small', 'It happens to the best of us.')))];
    },
    sealed: () => [h('h2', v.phase === 'vote' ? 'Your vote' : v.phase === 'manifesto' ? 'Your promises' : v.phase === 'govern' ? 'Your decisions' : v.phase === 'verdict' ? 'Your verdict' : 'Your guess'), answer()],
  };
  function show(what) {
    if (what) {
      if (!v || !PEEKS[what]) return;
      peekAt = Date.now(); peek.replaceChildren(h('div.mh-sheet', PEEKS[what]())); peek.hidden = false;
    } else if (!peek.hidden) { peek.hidden = true; peek.replaceChildren(); if (Date.now() - peekAt < 280) toast('Keep it pressed to look.'); }
  }

  // What was sealed, in the player's own words
  function answer() {
    const a = v.answer, row = (...x) => h('p', x);
    if (v.phase === 'manifesto') return h('div.mh-answer', a.map((s, i) => row(h('b', v.issues[i].sides[s]))));
    if (v.phase === 'vote') return h('div.mh-answer', row('You voted for ', who(a)));
    if (v.phase === 'govern') return h('div.mh-answer', a.map((c, i) => row(h('b', v.cards[i].promiseName), ': ', { keep: 'kept', confess: 'broken, and I admit it', excuse: 'broken, blame Red Tape' }[c])));
    if (v.phase === 'verdict') return h('div.mh-answer', row('You chose ', h('b', a.toUpperCase())));
    return h('div.mh-answer', row('You named ', a === 'nobody' ? h('b', 'nobody') : who(a)));
  }
  // Sealed: the choice lies open for a moment, then goes under the same cover for everybody
  const sealedPage = (text, sub, pic, bg = 'paper') => [bg, h('div.mh-done', h('div.mh-stamp', A.stamp({ text: v.phase === 'vote' ? 'VOTED' : v.phase === 'manifesto' ? 'PRINTED' : 'SEALED', color: '#2E7D4F' })), panel('.mh-note', h('h1', text), h('p', sub)),
    st.flash > Date.now() ? h('div.mh-open', answer()) : hold('sealed', '.mh-dock.mh-mine', 'My choice', ico('mine', 'seal'), h('span', 'Hold: what I chose'))), h('div.mh-stand', pic), h('div.mh-low', dock())];

  // A poster that sends all eyes to the Mac
  const lookUp = (sub, pic, { title = 'Look up!', bg = 'paper', mid = null } = {}) => [bg, h('div.mh-bunt', { 'aria-hidden': 'true' }, art('bunt', () => A.bunting({ span: 480, flags: 9, sag: 12 }))),
    h('div.mh-look', h('h1', { 'data-t': title }, title), h('p', sub)), mid, h('div.mh-stand', { class: mid ? 'small' : '' }, pic), h('div.mh-low', dock())];

  const promiseRow = (id, i, side, label, flipped) => h('div.mh-prom', { class: flipped ? 'flipped' : '' }, print(id + i + side, i, side), h('b', label), flipped && h('i', 'U-TURN'));

  // ---------- screens. Each returns [wall, ...parts]
  const SCREENS = {
    intro: () => ['paper', h('div.mh-title', art('title', () => A.titleArt({ variant: 'stack' }))), panel('.mh-note', h('h1', 'Four elections. Most coins wins.'), h('p', 'You will promise things. You may not mean them. Never show anybody this phone.')),
      h('div.mh-stand.small', person(you, { pose: 'wave', mood: 'grin' })), foot(v.ready ? h('p.mh-wait', `You are ready. ${v.readyCount} of 4 so far. Look up!`) : [big('Got it', () => send({ type: 'ready', on: true }))])],

    termOpen: () => lookUp(v.term === 1 ? 'The town has three problems.' : 'The town has three new problems.', art('goose', () => A.goose({ pose: 'honk' }))),

    manifesto() {
      const pick = st.pick, left = pick.filter((x) => x === null).length;
      return ['paper', ask('teal', 'Your poster', 'What will you promise?', v.term === v.terms && !v.players[you].terms ? `If you are still not mayor after this vote, you get ${coins(v.numbers.pension)} at the end.` : v.term === 1 ? 'Your side wins: you are paid. A promise you never wanted pays if broken.' : 'Breaking a promise pays best if you never wanted it.'),
        h('div.mh-issues', v.issues.map((q, i) => { const w = v.interests[i]; return h('section.mh-issue', { role: 'group', 'aria-label': q.text }, h('h2', q.text), h('div.mh-two', [0, 1].map((side) =>
          bill('.mh-side', pick[i] === side, () => { pick[i] = side; draft(pick); }, h('span.mh-pic', print(`m${i}${side}`, i, side), w.side === side && h('span.mh-want', art('c' + i, () => A.coin({ value: w.value })), h('small', 'You want'))), h('b', q.sides[side]))))); })),
        foot(big(left ? `${left} promise${left > 1 ? 's' : ''} to go` : 'Print my poster', left ? null : () => seal({ type: 'manifesto', sides: pick.slice() })))];
    },
    manifestoDone: () => sealedPage('Your poster is ready.', 'Practise your honest face.', person(you, { pose: 'wave', mood: 'grin' })),
    resting: () => ['paper', ask('teal', 'Last term\u2019s mayor', 'You sit this one out.', 'But your vote is for sale. Say so, loudly.'), h('div.mh-mid', cover('mine', 'MY SECRETS', 'My secrets'), h('p.mh-under', 'Three new problems, and what you want.')), h('div.mh-stand', person(you, { pose: 'shrug', mood: 'sly' }))],

    posters: () => lookUp('Who is on your side?', person(you, { pose: 'point', mood: 'grin' })),

    hustings() {
      const u = v.uturn, mine = v.posters.find((p) => p.seat === you), q = st.flip, flipping = u.can && q !== undefined;
      if (flipping && q !== null) return ['paper', ask('red', 'U-turn', 'In front of everybody?', 'You only get one. It goes up on the Mac at once.'),
        h('div.mh-swap', h('div.mh-from', print('f' + q, q, mine.sides[q]), h('b', mine.names[q])), h('div.mh-arrow', ico('u', 'uturn'), h('span', 'becomes')), h('div.mh-to', print('t' + q, q, 1 - mine.sides[q]), h('b', v.issues[q].sides[1 - mine.sides[q]]))),
        foot(h('div.mh-pair', big('No, no', () => { delete st.flip; paint(); }, '.plain'), big('Do it', () => { const i = st.flip; delete st.flip; send({ type: 'uturn', i }); })))];
      if (flipping) return ['paper', ask('red', 'U-turn', 'Flip which promise?', 'Everybody will see it.'),
        h('div.mh-flips', mine.names.map((t, i) => bill('.mh-row', false, () => { st.flip = i; paint(); }, print('h' + i + mine.sides[i], i, mine.sides[i]), h('span', h('b', t), h('small', 'would become ', v.issues[i].sides[1 - mine.sides[i]]))))),
        foot(big('Keep them all', () => { delete st.flip; paint(); }, '.plain'))];
      const cleared = st.cleared != null && !v.ready;
      return ['paper', ask('blue', 'Campaign', u.open ? 'Get what you want. Out loud.' : 'Last words!', u.open ? 'Beg, flatter, bargain. Nothing is binding.' : 'No more U-turns. Then you vote.'),
        mine ? panel('.mh-mine-poster', h('h2', 'Your poster says'), mine.names.map((t, i) => promiseRow('h', i, mine.sides[i], t, mine.uturn === i)),
          u.can ? h('button.mh-flip', { disabled: busy, onclick: () => { st.flip = null; paint(); } }, ico('flip', 'uturn'), 'Flip a promise (once)') : h('p.mh-flat', u.used ? 'U-turn used.' : 'Too late to flip.'))
          : panel('.mh-mine-poster.mh-sale', head(you, 'sly'), h('div', h('h2', 'You are not running'), h('p', 'Your vote is for sale. What do they offer?'))),
        h('div.mh-mid', cover('mine', 'MY SECRETS', 'My secrets')), !mine && h('div.mh-stand.small.mh-spare', person(you, { pose: 'wave', mood: 'grin' })),
        foot(h('p', { class: cleared ? 'mh-alert' : '' }, cleared ? [who(st.cleared), ' changed a promise. Still ready?'] : v.ready ? `${v.readyCount} of 4 are ready. You can still talk.` : v.readyCount ? `${v.readyCount} of 4 are ready to vote.` : 'Finished talking?'),
          big(v.ready ? 'Wait, not yet' : 'Ready to vote', () => { delete st.cleared; send({ type: 'ready', on: !v.ready }); }, v.ready ? '.plain' : ''))];
    },

    vote() {
      const p = st.pick;
      return ['paper', ask('blue', 'Official ballot', 'Who gets your vote?', v.options.some((o) => o.fresh) ? `Fresh Face: ${v.numbers.freshFace} extra points in the count.` : 'Red numbers pay you, if kept. Big if.'),
        h('div.mh-cands', v.options.map((o) => bill('.mh-cand', p === o.seat, () => { st.pick = o.seat; draft(o.seat); },
          h('span.mh-face', head(o.seat, 'grin'), h('span.mh-hearts', { 'aria-label': `${o.hearts} Trust hearts` }, art('ht' + o.seat, () => A.heart()), o.hearts)),
          h('span.mh-info', h('span.mh-name', who(o.seat, 18)),
            o.names.map((t, i) => { const w = v.interests[i], good = w.side === o.sides[i]; return h('span.mh-line', { class: good ? 'good' : '' }, h('span', t), good && h('em', `+${w.value}`)); }),
            h('span.mh-worth', h('small', o.worth ? `${coins(o.worth)} if kept` : 'Worth nothing'), o.fresh > 0 ? art('ff' + o.seat, () => A.freshFace({ points: o.fresh })) : v.players[o.seat].terms > 0 && h('small.mh-past', `Kept ${v.players[o.seat].record.kept} of ${v.players[o.seat].terms * v.issues.length} before`)))))),
        foot(big(p == null ? 'Choose somebody' : `Vote for ${name(p)}`, p == null ? null : () => seal({ type: 'vote', for: p })))];
    },
    voteDone: () => sealedPage('Your vote is in.', 'Tell them anything you like.', art('box', () => A.ballotBox({ paper: true }))),

    count: () => lookUp('The votes are being counted.', art('box', () => A.ballotBox({ paper: true }))),

    // The mayor: three envelopes, one after the other, then a last look before sealing
    govern() {
      const pick = st.pick, at = st.at, c = v.cards[at], ready = pick.every(Boolean), nm = v.numbers;
      const tabs = h('nav.mh-tabs', v.cards.map((x, i) => h('button', { class: i === at ? 'on' : '', 'aria-label': `Envelope ${i + 1}`, disabled: busy, onclick: () => { st.at = i; paint(); } },
        art(`e${i}${st.open[i] ? 'o' : 's'}`, () => A.envelope({ state: st.open[i] ? 'open' : 'sealed' })), h('b', i + 1), pick[i] && tick())));
      if (at === 3) return ['office', ask('red', 'Office of the mayor', 'Seal all three?', 'Nothing can be changed after this.'),
        h('div.mh-flips', v.cards.map((x, i) => { const ch = x.choices.find((y) => y.key === pick[i]); return bill('.mh-row', false, () => { st.at = i; paint(); }, print(`g${i}${pick[i] === 'keep' ? x.promise : 1 - x.promise}`, i, pick[i] === 'keep' ? x.promise : 1 - x.promise),
          h('span', h('b', { keep: 'Keep my word', confess: 'Confess', excuse: x.slip === 'tape' ? 'Blame Red Tape (true)' : 'Blame Red Tape (a\u00a0lie)' }[pick[i]]), h('small', `${ch.law} becomes law.`)), h('i.mh-change', 'Change')); })),
        foot(big('Seal all three', () => seal({ type: 'govern', choices: pick.slice() })))];
      if (!st.open[at]) return ['office', ask('red', 'Office of the mayor', ['You promised ', h('mark', c.promiseName)], 'What does the envelope say?'), tabs,
        h('button.mh-letter', { disabled: busy, 'aria-label': `Open envelope ${at + 1}`, onclick: () => { st.open[at] = true; if (c.choices.length === 1) { pick[at] = c.choices[0].key; draft(pick); } else paint(); } },
          art('big' + at, () => A.envelope({ text: v.issues[at].short.toUpperCase() })), h('span', 'Tap to open')), h('p.mh-under', 'Keep it away from curious eyes.')];
      // Envelopes are settled in order: the most hearts there can be when this one opens decides which limits to mention
      const step = (x, i) => (pick[i] === 'confess' ? nm.confess : pick[i] === 'keep' ? nm.keep : x.slip === 'tape' ? nm.vindicated : 0); // a lie may be believed: no heart lost
      const most = v.cards.slice(0, at).reduce((k, x, i) => Math.max(0, Math.min(nm.maxHearts, k + step(x, i))), v.players[you].hearts);
      const gain = (x) => hearts(x) + (most >= nm.maxHearts ? ` (${nm.maxHearts} at most)` : ''), lose = (x) => (!most ? 'no heart to lose' : most < -x ? 'your last heart' : hearts(x));
      const say = { keep: ['Keep my word', null, gain(nm.keep)], confess: ['Confess', null, lose(nm.confess) + (c.slip === 'bribe' ? ', no bribe' : '')],
        excuse: c.slip === 'tape' ? ['Blame Red Tape (true)', `If anybody inquires: ${gain(nm.vindicated)}, and ${coins(nm.apology)} from each.`] : ['Blame Red Tape (a lie)', `Believed: ${c.slip === 'bribe' ? '+' + coins(nm.bribe) : 'no heart lost'}. Caught: ${lose(nm.caught)}.`] };
      const next = [0, 1, 2].find((i) => !pick[i]);
      return ['office', ask('red', 'Office of the mayor', ['You promised ', h('mark', c.promiseName)], null), tabs,
        h('div.mh-slip.' + c.slip, h('span', art('s' + at, () => A.slipPicture({ type: c.slip }))), h('div', h('h2', c.slipName), h('p', c.slipText))),
        h('div.mh-choices', c.choices.map((x) => bill('.mh-choice', pick[at] === x.key, () => { pick[at] = x.key; draft(pick); }, h('span.mh-act', h('b', (say[x.key] || [x.key])[0]), h('i', (say[x.key] || [])[2])), h('span.mh-act', h('span', 'Law: ', h('b', x.law)), x.wants > 0 && h('em', `+${coins(x.wants)}`)), (say[x.key] || [0, x.text])[1] && h('span', (say[x.key] || [0, x.text])[1])))),
        foot(big(!pick[at] ? 'Now what?' : ready ? 'Check all three' : `Next: envelope ${next + 1}`, pick[at] ? () => { st.at = ready ? 3 : next; paint(); } : null, pick[at] ? '.plain' : ''))];
    },
    governDone: () => sealedPage('It is done.', 'Now practise looking helpless.', person(you, { pose: 'tied', mood: 'worry', mayor: true }), 'office'),
    post: () => ['paper', ask('teal', 'Post office', 'Any post for you?', 'Read it with a very ordinary face.'), h('div.mh-post', art('post', () => A.postCard({ lines: v.post.lines }))), h('div.mh-stand', art('goose', () => A.goose({ pose: 'stand' }))),
      foot(h('p', 'Everybody gets a card. Say nothing.'), big('Seen it', () => { st.seen = true; paint(); }))],
    watch() {
      const m = v.posters.find((p) => p.seat === v.mayor);
      return ['paper', ask('red', 'The mayor decides', ['Look at ', mayor()], 'Is that a guilty face?'), panel('.mh-mine-poster', h('h2', 'Remind the mayor what was promised'), m.names.map((t, i) => promiseRow('w', i, m.sides[i], t, false))),
        h('div.mh-stand', person(v.mayor, { pose: 'tied', mood: 'worry', mayor: true })), h('div.mh-low', dock())];
    },

    issueReveal: () => (v.isMayor ? lookUp('Hold your face perfectly still.', person(you, { pose: 'tied', mood: 'worry', mayor: true })) : lookUp(['What did ', mayor(), ' do?'], art('env', () => A.envelope({})))),

    excuse() {
      const now = st.phrase != null ? v.phrases[st.phrase] : v.current.phrase, wait = Math.ceil((st.from + READY_AFTER - Date.now()) / 1000);
      return ['dusk', ask('red', 'Explain yourself', 'Say one sentence.', 'Look somebody in the eye. Tap an excuse to print it on the Mac.'),
        h('div.mh-excuses', h('h2', 'My hands were tied by...'), v.phrases.map((t, k) => bill('.mh-phrase', now === t, () => { st.phrase = k; push({ type: 'phrase', k, n: v.n }); paint(); }, h('b', t)))),
        h('div.mh-stand.small', person(you, { pose: 'shrug', mood: 'worry', mayor: true })),
        foot(big(wait > 0 ? 'Take your time...' : 'That is my excuse', wait > 0 ? null : () => send({ type: 'done' })))];
    },
    excuseWatch: () => lookUp(['Watch ', mayor(), ', not this phone.'], person(v.mayor, { pose: 'shrug', mood: 'worry', mayor: true }), { title: 'Really?', bg: 'dusk' }),

    verdict() {
      const p = st.pick, c = v.current, m = v.numbers;
      return ['paper', ask('plum', 'Your verdict', ['Is ', mayor(), ' lying?'], null),
        h('div.mh-case', print('v', c.i, c.promise), h('p', h('small', 'Promised, and broken'), h('b', c.promiseName), c.phrase ? h('span', `Tied by ${c.phrase}.`) : h('span', 'Excuse: you heard it.'))),
        v.bag.bothTapesOut && h('p.mh-out', 'Both Red Tapes are out. So...?'),
        h('div.mh-two.mh-verdicts', v.order.map((k) => bill('.mh-verdict', p === k, () => { st.pick = k; draft(k); }, ico('v', k), h('b', k.toUpperCase())))),
        h('dl.mh-terms', h('dt', 'Inquire'), h('dd', `Opens the envelope. A lie: ${signed(m.reward)} coins. The truth: you pay ${name(v.mayor)} ${m.apology}.`), h('dt', 'Believe'), h('dd', 'Costs nothing. One Inquire from anybody still opens it.')),
        h('div.mh-stand.small.mh-spare', person(v.mayor, { pose: 'tied', mood: 'worry', mayor: true })),
        foot(dock(), big(p ? `Seal: ${p.toUpperCase()}` : 'Believe or inquire?', p ? () => seal({ type: 'verdict', say: p }) : null))];
    },
    verdictDone: () => sealedPage('Your verdict is in.', 'Now stare at the mayor.', person(v.mayor, { pose: 'tied', mood: 'worry', mayor: true })),
    verdictMayor: () => lookUp('The other three are judging you.', person(you, { pose: 'tied', mood: 'worry', mayor: true }), { title: 'Keep still!' }),
    verdictReveal: () => lookUp(v.isMayor ? 'Hold your face perfectly still.' : 'Who wanted to see inside?', art('env', () => A.envelope({}))),

    law: () => lookUp('The town is changing. Then look here:', person(you, { pose: 'rest', mood: 'calm' }), { mid: h('div.mh-mid', cover('payday', 'WHAT IT PAID', 'What this law paid you')) }),
    termEnd: () => lookUp('Admire the town. You did this.', person(you, { pose: 'wave', mood: 'proud' })),

    memoirGuess() {
      const p = st.pick;
      return ['paper', ask('plum', 'The Memoirs', 'Who got away with the most lies?', `${signed(v.numbers.memoir)} coins if you are right. You cannot name yourself. If it is only you, hard luck.`),
        h('div.mh-guesses', v.options.map((o) => { const k = o === 'nobody' ? 0 : v.players[o].record.believed; return bill('.mh-guess', p === o, () => { st.pick = o; draft(o); }, o === 'nobody' ? art('saint', () => A.goose({ pose: 'stand' })) : head(o, 'sly'), o === 'nobody' ? h('b', 'Nobody') : h('span', { style: { fontSize: name(o).length > 9 ? '15px' : '18px' } }, who(o, 17)),
          h('small', o === 'nobody' ? 'No lie was believed' : k ? `${k} excuse${k > 1 ? 's' : ''} never checked` : v.players[o].record.excused ? 'Every excuse was checked' : 'Never made an excuse')); })),
        foot(big(p == null ? 'Name somebody' : `Seal: ${p === 'nobody' ? 'nobody' : name(p)}`, p == null ? null : () => seal({ type: 'guess', who: p })))];
    },
    guessDone: () => sealedPage('Your guess is in.', 'Now for the truth.', art('memo', () => A.memoirsBox({}))),
    memoirOpen: () => lookUp('The truth is coming out.', art('memoOpen', () => A.memoirsBox({ open: true, count: 5 }))),
    purses: () => lookUp('Coins are coming out.', art('purse', () => A.purse({ color: player(you).color, shape: player(you).shape, open: true }))),
    finale: () => lookUp('Somebody gets a statue.', art('goose', () => A.goose({ pose: 'honk' }))),
    statue() {
      const f = v.final, shared = f.won && info.over && info.over.winners.length > 1;
      return ['paper', h('div.mh-final', h('div.mh-bust', person(you, { pose: f.won ? 'wave' : 'rest', mood: f.won ? 'proud' : f.place === 4 ? 'sad' : 'calm', mayor: f.won })),
        panel('.mh-ledger', h('h1', shared ? 'You share the plinth!' : f.won ? 'They built you a statue!' : `You came ${ORD[f.place]}`), h('ul', f.rows.map((r) => h('li', ico('r' + r.key, PART_ICON[r.key]), h('span', r.label), h('b', { class: r.coins < 0 ? 'neg' : '' }, minus(r.coins)))), h('li.all', h('span', 'In all'), h('b', minus(f.score))))))];
    },
  };

  const which = () => {
    switch (v.phase) {
      case 'manifesto': return v.yourMove ? 'manifesto' : v.running ? 'manifestoDone' : 'resting';
      case 'vote': return v.yourMove ? 'vote' : 'voteDone';
      case 'govern': return v.isMayor ? (v.yourMove ? 'govern' : 'governDone') : st.seen ? 'watch' : 'post';
      case 'excuse': return v.isMayor ? 'excuse' : 'excuseWatch';
      case 'verdict': return v.isMayor ? 'verdictMayor' : v.yourMove ? 'verdict' : 'verdictDone';
      case 'memoirGuess': return v.yourMove ? 'memoirGuess' : 'guessDone';
      case 'statue': return Date.now() >= st.from + LEAD ? 'statue' : 'finale';
      default: return SCREENS[v.phase] ? v.phase : 'posters';
    }
  };
  // A new phase: forget everything unsent and start from what the Mac remembers
  function begin() {
    n = v.n; st = { from: Date.now() }; busy = false; prints = new Map(); show(null);
    const list = Array.isArray(v.draft) ? v.draft.slice() : [null, null, null];
    if (v.phase === 'manifesto') st.pick = list;
    else if (v.phase === 'govern' && v.isMayor) { st.pick = list; st.open = list.map(Boolean); st.at = list.every(Boolean) ? 3 : Math.max(0, list.findIndex((x) => !x)); }
    else st.pick = v.draft;
    if (v.phase === 'excuse' && v.isMayor) after(READY_AFTER + 30, paint);
    if (v.phase === 'statue') after(LEAD + 30, paint);
  }

  function paint() {
    if (!v || dead) return;
    if (down && v.n === n) { late = true; return; } // never swap a button out from under a finger
    late = false;
    if (v.n !== n) begin();
    const nm = which(), k = `${nm}/${v.n}/${st.at ?? ''}/${st.open ? st.open[st.at] : ''}/${st.flip === undefined ? '' : st.flip === null ? 'which' : 'sure'}`, fresh = k !== key; key = k;
    const [bg, ...parts] = SCREENS[nm]();
    if (bg !== wall) { wall = bg; back.replaceChildren(A.phonePaper({ variant: bg })); page.dataset.wall = bg; }
    const focus = !fresh && body.contains(document.activeElement) ? [...body.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    body.className = `mh-body s-${nm}${fresh ? ' enter' : ''}`;
    body.replaceChildren(...parts.flat().filter((x) => x instanceof Node));
    if (focus >= 0) { const b = body.querySelectorAll('button')[focus]; if (b) b.focus({ preventScroll: true }); }
    if (fresh && root.parentElement) root.parentElement.scrollTop = 0;
  }

  const press = () => { down = true; };
  const release = () => { down = false; show(null); after(40, () => { if (late && !down) paint(); }); };
  const menu = (e) => e.preventDefault();
  root.addEventListener('pointerdown', press); root.addEventListener('contextmenu', menu);
  addEventListener('pointerup', release); addEventListener('pointercancel', release); addEventListener('blur', release); document.addEventListener('visibilitychange', release);

  return {
    render(view, i) {
      info = i || {};
      const s = JSON.stringify([view, (info.players || []).map((p) => p.name), !!info.over]);
      if (s === sig) return; // nothing of ours changed
      const old = v; sig = s; v = view;
      if (old && old.n === v.n) {
        if (v.phase === 'hustings' && old.ready && !v.ready) { const by = v.posters.find((p) => p.uturn != null && p.seat !== you && old.posters.find((q) => q.seat === p.seat).uturn == null); if (by) st.cleared = by.seat; }
        if (v.phase !== 'hustings' || v.ready !== old.ready || v.uturn.used !== old.uturn.used) busy = false;
      } else show(null); // a secret must not stay open across a change of phase
      paint();
    },
    destroy() {
      dead = true; timers.forEach(clearTimeout);
      removeEventListener('pointerup', release); removeEventListener('pointercancel', release); removeEventListener('blur', release); document.removeEventListener('visibilitychange', release);
    },
  };
}
