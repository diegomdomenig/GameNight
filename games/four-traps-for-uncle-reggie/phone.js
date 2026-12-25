// The private phone: a note passed under the table. Every surface is a drawing from art.js, measured to fit (see skin()).
import * as A from './art.js';

const { PAL } = A, INK = PAL.ink || '#1C1524', GOLD = '#F6C45A';
const ANIMAL = ['Fox', 'Raven', 'Moth', 'Toad'], BRASS = '#D9A648';
const signed = (n) => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n);
const total = (n) => `${n < 0 ? '\u2212' : ''}${Math.abs(n)} ${Math.abs(n) === 1 ? 'point' : 'points'}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Pictures of the rooms are drawn once and then used like photographs
const pictures = {};
const roomURL = (id, wide) => (pictures[id + !!wide] ||= A.asURL(A.roomPicture(id, { fine: 0, crop: !wide })));

export function mount(root, api) {
  const { h, token, you } = api;
  let v = null, players = api.players, ui = {}, uiKey = '', sig = '', shownId = '', width = 0, busy = false, busyTimer = 0, live = [], mid = null, talk = null;
    A.useArtCSS();
  const paper = h('div.paper'), box = h('div.ft');
  root.replaceChildren(box);

  // ---------- surfaces ----------
  const stock = new Map();
  const paint = (el) => {
    const w = el.offsetWidth, hh = el.offsetHeight; if (!w || !hh) return;
    const key = `${el.kind}|${w}|${hh}`; if (el.painted === key) return; el.painted = key;
    if (stock.size > 160) stock.clear();
    if (!stock.has(key)) stock.set(key, el.make(w, hh));
    const s = stock.get(key).cloneNode(true); s.classList.add('bg');
    const old = [...el.children].find((c) => c.classList.contains('bg')); if (old) old.replaceWith(s); else el.prepend(s);
  };
  const ro = new ResizeObserver((list) => { for (const e of list) { if (e.target === root) { const w = root.clientWidth; if (w && w !== width) { width = w; if (v) draw(false); } } else paint(e.target); } });
  // skin(el, 'a name for the look', (w, h) => drawing) puts a drawing of exactly the right size behind an element
  const skin = (el, kind, make) => { el.kind = kind; el.make = make; el.classList.add('skin'); if (el.isConnected) paint(el); else ro.observe(el); return el; };
  const ink = (el, tone = 'paper', color = null) => skin(el, `ink ${tone} ${color}`, (w, hh) => A.inkBox({ w, h: hh, tone, color }));
  const card = (el, color, seed = 1) => skin(el, `card ${color} ${seed}`, (w, hh) => A.noteCard({ w: w - 4, h: hh - 5, color, seed }));
  const wob = (n, i) => Math.sin(n * 12.9 + i * 7.3) * 1.1;
  const outline = (el) => skin(el, 'outline', (w, hh) => h('svg', { width: w, height: hh, viewBox: `0 0 ${w} ${hh}`, class: 'over' }, h('path', { d: `M1.5 ${1.5 + wob(w, 1)}Q${w / 2} ${2 + wob(w, 2)} ${w - 1.5} 1.5Q${w - 2 + wob(hh, 3)} ${hh / 2} ${w - 1.5} ${hh - 1.5}Q${w / 2} ${hh - 2 + wob(w, 4)} 1.5 ${hh - 1.5}Q${2 + wob(hh, 5)} ${hh / 2} 1.5 1.5Z`, fill: 'none', stroke: INK, 'stroke-width': 2.6, 'stroke-linejoin': 'round' })));
  const ruled = (el, seed) => skin(el, 'ruled' + seed, (w, hh) => h('svg', { width: w, height: hh, viewBox: `0 0 ${w} ${hh}` }, h('path', { d: `M2 ${hh - 1.5}Q${w * 0.3} ${hh - 2.5 + wob(seed, 1)} ${w * 0.6} ${hh - 1.5}T${w - 2} ${hh - 2 + wob(seed, 2)}`, fill: 'none', stroke: '#A8865A', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: 0.75 })));

  // ---------- words ----------
  const short = () => (root.clientHeight || 700) < 660; // small phones get the shorter question and smaller drawings
  const fit = (small, big) => Math.min(short() ? small : big, width - 56);
  const hourName = (i) => v.house.hours[i].name, room = (id) => v.house.rooms.find((r) => r.id === id).name;
  const place = (t) => `${room(t.room)}, ${hourName(t.hour)}`;
  const who = (seat, size = 20) => h('span.who', token(players[seat], size), ' ', h('b', players[seat].name));
  const rich = (text) => text.split(/\{p(\d)\}/).map((t, i) => (i % 2 ? who(Number(t)) : t));
  const and = (parts) => parts.flatMap((p, i) => (i ? [i === parts.length - 1 ? ' and ' : ', ', p] : [p]));
  const plain = (t) => /^[A-Za-z0-9 .,'!?£+×&:…-]*$/.test(t);
  // The one big line: hand lettering in one or two lines. Lines with a player's name are set in the serif, which knows every alphabet
  function head(text, { size = 30, color = INK, room: W = width - 44, tag = 'h2.head' } = {}) {
    if (typeof text !== 'string') return h('h2.head.serif', { style: { color } }, text);
    if (/\{p\d\}/.test(text) || !plain(text)) return h('h2.head.serif', { style: { color } }, rich(text));
    const wide = (t) => Number(A.lettering(t, { size: 10 }).getAttribute('width')) / 10 - 0.3, lines = (list, s) => h(tag, { 'aria-label': text }, list.map((t) => A.lettering(t, { size: s, color })));
    const one = W / wide(text); if (one >= size * 0.72) return lines([text], Math.min(size, one));
    const words = text.split(' '); let best = null;
    for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(wide(a), wide(b)); if (!best || m < best.m) best = { m, list: [a, b] }; }
    return best ? lines(best.list, Math.min(size, W / best.m)) : lines([text], one);
  }
  const clock = (hour, w = 30) => A.clockFace(hourName(hour), { w });

  // ---------- controls ----------
  const sync = () => live.forEach((f) => f());
  const act = async (action) => {
    if (busy) return; busy = true; sync();
    const r = await api.act(action);
    if (r && r.error) { busy = false; sync(); } else { clearTimeout(busyTimer); busyTimer = setTimeout(() => { busy = false; sync(); }, 1500); } // normally the new view arrives first
  };
  let aiming = Promise.resolve();
  const go = (state, run, cls = '') => { // state() -> [words, may it be tapped, tone]
    const b = h('button.go' + cls, { type: 'button', onclick: () => { if (!busy && !b.disabled) run(); } }); let last = '';
    live.push(() => {
      const [text, ok, tone = 'gold'] = state(), key = `${text}|${ok}|${busy}|${tone}|${b.clientWidth}`; if (key === last) return; last = key;
      b.disabled = !ok || busy; b.setAttribute('aria-label', text);
      const dark = ok && (tone === 'wax' || tone === 'dark');
      b.replaceChildren(A.lettering(text, { size: 23, maxW: (b.clientWidth || width - 40) - 34, color: dark ? '#FFF3DC' : ok ? INK : '#6E5C50' })); b.painted = '';
      ink(b, ok ? tone : 'page');
    });
    return b;
  };
  const pick = (cls, isOn, run, ...kids) => { // one of several choices; stays marked until another is tapped
    const b = h('button.pick' + cls, { type: 'button', onclick: () => { run(); sync(); } }, ...kids, A.waxSeal({ w: 34, mark: 'tick', cls: 'chosen' })); let was = null;
    live.push(() => { const on = !!isOn(); if (on === was) return; const first = was === null; was = on; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); b.classList.toggle('stamped', on && !first); ink(b, on ? 'gold' : 'paper'); });
    return b;
  };
  const link = (cls, tone, run, ...kids) => ink(h('button.link' + cls, { type: 'button', onclick: run }, ...kids), tone);
  const page = (name) => { ui.page = name; draw(true); };
  const photo = (id, wide) => outline(h('span.photo', { style: { backgroundImage: roomURL(id, wide) } }));
  const roomPick = (id, isOn, run, wide) => pick('.room' + (wide ? '.wide' : ''), isOn, run, photo(id, wide), h('span.name', room(id)));

  // ---------- pieces used on several screens ----------
  const spare = (drawing) => h('div.spare', drawing); // a picture for the empty foot of a tall page; small phones have no room and leave it out
  const top = () => h('div.top', h('span', `Night ${v.night} of ${v.nights}${v.double ? ', double' : ''}`), h('span', total(v.score)));
  function post() { // sealed notes that wait for you
    const n = v.phase !== 'replay' && v.notes.find((x) => !x.opened); if (!n) return null; // too late to open one once the replay runs
    return link('.post', 'dark', () => page('seal' + n.from), A.envelope({ w: 58, color: players[n.from].color, mark: players[n.from].shape }), h('span', 'A sealed note from ', who(n.from), '. Open it.'));
  }
  const trapStrip = () => v.trap && h('div.trapline', A.trap(v.device.id, { w: 76, fine: 0 }),
    h('div', h('b', `Your trap: ${place(v.trap)}`), h('p', v.ditherLine || `You did it if ${v.victim.he} was there then and nobody got ${v.victim.him} earlier.`)));
  const strip = () => (short() ? null : trapStrip()); // on small phones your trap is only named in the list of hours, so that nothing scrolls
  const factLine = (f) => [f.kind === 'route' ? clock(f.hour, 34) : A.icon('trap', { w: 36 }), h('span', rich(f.text))];

  function diary() {
    return ink(h('div.diary', v.diary.map((d) => ruled(h('div.row.' + d.status, clock(d.hour, 28), h('span.hour', cap(hourName(d.hour))),
      h('span.what', d.status === 'certain' ? h('b', room(d.rooms[0])) : d.status === 'maybe' ? d.rooms.map((r, i) => [i ? h('i', i === d.rooms.length - 1 ? ' or ' : ', ') : null, h('span.one', room(r))]) : h('i', 'No idea'),
        d.from != null ? h('small', 'sealed by ', who(d.from, 16)) : null),
      d.status === 'certain' ? A.icon('tick', { w: 30, cls: 'sign' }) : A.icon('ask', { w: 26, cls: 'sign' }),
      d.traps.map((t) => h('span.set', A.icon('trap', { w: 24 }), h('span', t.mine ? h('b', 'Your trap') : [who(t.seat, 16), "'s trap"], `: ${room(t.room)}`, t.from != null ? [' (from ', who(t.from, 16), ')'] : null)))), d.hour + 1))), 'paper');
  }
  function peek(kids) { // a face-down card with your seal; it turns only while held
    const p = players[you], b = h('button.peek', { type: 'button', 'aria-label': 'Hold to peek at your choice' },
      h('span.flip', skin(h('span.back'), 'back' + p.color, (w, hh) => A.noteCard({ w: w - 4, h: hh - 5, side: 'back', sealed: true, color: p.color, mark: p.shape })), card(h('span.face', h('span', kids)), p.color, 3)), h('span.hint', 'Hold the card to peek'));
    let since = 0, timer = 0; const show = () => { clearTimeout(timer); since = Date.now(); b.classList.add('open'); }, hide = () => { clearTimeout(timer); timer = setTimeout(() => b.classList.remove('open'), Math.max(0, 900 - (Date.now() - since))); };
    b.onpointerdown = show; b.onpointerup = b.onpointercancel = b.onpointerleave = hide; b.oncontextmenu = (e) => e.preventDefault();
    b.onclick = (e) => { if (e.detail === 0) { show(); setTimeout(hide, 1500); } };
    return b;
  }
  const locked = (title, sub, kids) => ({ cls: 'wait', kids: [top(), post(), h('div.middle', A.innocent(you, { w: fit(222, 310), color: players[you].color }), head(title, { size: 34 }), h('p.lead', sub), peek(kids))] });
  const lookUp = (title, sub, ...more) => ({ night: true, cls: 'wait', kids: [v.victim ? top() : null, post(), h('div.middle', A.peekers({ w: fit(270, 330), look: [0, -1] }), head(title, { size: 34, color: GOLD }), sub ? h('p.lead', sub) : null, more)] });

  // ---------- the screens ----------
  const S = {
    intro() {
      const p = players[you];
      return { cls: 'wait', kids: [h('div.middle', A.heirPortrait(you, { w: fit(170, 236), color: p.color, state: 'spot', look: [0, -1] }), head('Look up at the big screen', { size: 34 }), h('p.lead', 'You are ', who(you, 24), `. Your portrait on the big screen is the ${ANIMAL[you]}.`), h('p.soft', 'The family is gathering. One of them will not see the morning.'))],
        foot: [go(() => (v.ready ? ['Wait, show me the story', true, 'paper'] : ['Skip the story', true]), () => act({ type: 'ready', on: !v.ready }))], note: v.ready ? 'It skips when all four agree.' : null };
    },
    nightIntro() {
      const doors = v.step === 'doors';
      return { night: true, cls: 'wait', kids: [top(), h('div.middle', A.victimPortrait(v.victim.id, { h: fit(236, 320), wire: true, cls: 'is-swinging' }), head(v.victim.name, { size: 34, color: GOLD }), h('p.lead', doors ? v.habit.text : v.victim.insult), h('p.soft', doors ? 'One thing is certain. Remember it.' : 'Look up. Meet the victim.'))] };
    },
    setTrap() {
      if (v.locked) return locked('Your trap is set', 'Look up and look innocent.', [h('b', place(v.trap)), h('br'), `The ${v.device.name}`]);
      const { him } = v.victim, part = (kind) => { const s = v.scraps[kind];
        return skin(h('section.scrap.' + kind, h('h3', clock(s.hour, 32), `${cap(hourName(s.hour))}: ${short() ? '' : v.victim.he + ' is '}in one of these`),
          h('div.rooms', s.rooms.map((r) => roomPick(r, () => ui.trap && ui.trap.hour === s.hour && ui.trap.room === r, () => { ui.trap = { hour: s.hour, room: r }; const mine = ui.trap; aiming = aiming.then(() => (ui.trap === mine && !busy ? api.act({ type: 'aim', ...mine }) : null)); })))), 'scrap ' + kind, (w, hh) => A.scrap({ kind, w: w - 4, h: hh - 6 })); };
      return { kids: [top(), head(short() ? 'Set your trap' : `Where will you catch ${him}?`), h('p.soft', v.habit.text), part('torn'), part('smudged'),
        h('div.device', A.trap(v.device.id, { w: 92 }), h('p', h('b', `Your trap: the ${v.device.name}. `), short() ? 'Two rooms: easier to hit. Three rooms: earlier, and the earliest trap wins.' : 'A choice of two is easier to hit. A choice of three is earlier, and the earliest trap wins.'))],
        foot: [go(() => (ui.trap ? [`Set it: ${place(ui.trap)}`, true] : ['Tap a room', false]), async () => { const t = ui.trap; await aiming; act({ type: 'setTrap', ...t }); })] };
    },
    morning() {
      const { he } = v.victim, rival = v.facts[0].about, others = [0, 1, 2, 3].filter((i) => i !== you && i !== rival);
      return { kids: [top(), head(v.ready ? 'Keep a straight face' : short() ? 'What you know' : 'Three things you know for certain'),
        h('div.facts', v.facts.map((f, i) => card(h('div.fact', factLine(f)), f.kind === 'trap' ? players[f.about].color : BRASS, i + 1))),
        trapStrip(), h('p.tip', h('b', `Dead or alive, ${he} walks until 2am. `), `A late sighting does not mean ${he} was still alive.`),
        v.night === 1 ? h('p.tip', 'Nobody has been told who did it. Not even the killer. ', who(others[0], 18), ' or ', who(others[1], 18), ' knows your trap. ', who(rival, 18), ' does not.') : null, spare(A.victimPortrait(v.victim.id, { h: 200, state: 'dead' }))],
        foot: [go(() => (v.ready ? ['Let me read it again', true, 'paper'] : ['Got it', true]), () => act({ type: 'ready', on: !v.ready }))], note: v.ready ? 'Waiting for the others.' : null };
    },
    testimony() {
      if (v.locked) return locked('Pinned', v.round === 1 ? 'Look up. Practise your innocent face.' : 'Look up. No going back now.', rich(v.statement.text));
      const mine = v.pins.find((p) => p.seat === you && p.kind !== 'none'), truths = [...v.facts, { fact: 3, kind: 'trap', about: you, hour: v.trap.hour, room: v.trap.room, text: `My trap: ${place(v.trap)}.` }];
      if (ui.page === 'route' || ui.page === 'trap') return builder(ui.page);
      return { kids: [top(), post(), head(v.round === 1 ? (short() ? 'What will you say?' : 'What will you tell the family?') : 'Stick to your story, or change it?'), mine ? h('p.soft', 'Before, you said: ', h('b', rich(mine.text))) : null,
        h('h3.label', A.icon('tick', { w: 26 }), 'Tell the truth'), h('div.stack', truths.map((f) => pick('.line', () => ui.fact === f.fact, () => { ui.fact = f.fact; }, factLine(f)))),
        h('h3.label', A.icon('hush', { w: 26 }), 'Or tell a lie, or make a guess'), h('div.pair', link('.lie', 'paper', () => page('route'), A.icon('route', { w: 50 }), h('span', `Where ${v.victim.he} was`)), link('.lie', 'paper', () => page('trap'), A.icon('trap', { w: 50 }), h('span', 'Whose trap'))), spare(A.heir(you, { h: 200, color: players[you].color, mood: 'sly' }))],
        foot: [go(() => (ui.fact == null ? ['Choose what to say', false] : ['Pin it up', true]), () => { const f = truths[ui.fact]; act({ type: 'testify', kind: f.kind, hour: f.hour, room: f.room, ...(f.kind === 'trap' ? { about: f.about } : {}) }); })] };
    },
    board() {
      const own = v.statement || v.pins.find((p) => p.seat === you && p.round === v.round), text = own ? own.text : null;
      const reading = v.step === 'flip' && own && own.kind !== 'none';
      return lookUp(reading ? 'Read yours out loud' : 'Look at the table', reading ? 'Sound as if you mean it.' : v.step === 'flip' ? 'Four statements. Listen to how they are read.' : 'Red threads show what cannot both be true. Who looks worried?', text ? card(h('div.say', rich(text)), players[you].color, 1) : null, h('div.dark', trapStrip()));
    },
    question() {
      const q = v.question, me = q.seat === you;
      return { kids: [top(), post(), me ? h('p.kicker', 'Everyone is looking at you') : null,
        me ? head(q.text) : h('div.face', A.heirPortrait(q.seat, { w: 96, color: players[q.seat].color, state: 'spot', mood: 'shock' }), h('div', head(['Look up. Watch ', who(q.seat, 24), "'s face."]), h('p.soft', 'Let them answer alone.'))),
        me ? h('p.tip', "The truth, a lie, or \"I don't know\". All allowed.") : null, diary(), strip(), spare(A.victimPortrait(v.victim.id, { h: 200, state: 'dead' }))],
        foot: me ? [go(() => ['I have answered', true], () => act({ type: 'answered' }))] : null };
    },
    argue() {
      if (ui.page === 'note' && v.canNote) return sendNote();
      const sent = v.noteSent;
      talk = h('p.tip.talk'); prompt();
      return { kids: [top(), post(), head(v.ready ? 'Ready when the others are' : v.round === 1 ? (short() ? 'Who is lying?' : 'Who do you believe?') : short() ? 'Who is to blame?' : 'Who are you going to blame?'), talk, diary(), strip(),
        sent ? h('p.tip', A.icon('note', { w: 30 }), h('span', 'Your seal is used. ', who(sent.to, 18), ' has your fact: ', h('b', rich(v.facts[sent.fact].text)))) : null, spare(h('div.rivals', [0, 1, 2, 3].filter((i) => i !== you).map((i) => A.heirPortrait(i, { h: 200, color: players[i].color, mood: 'sly' }))))],
        foot: [v.canNote ? link('.seal', 'wax', () => page('note'), A.waxSeal({ w: 34, color: players[you].color, mark: players[you].shape }), h('span', short() ? 'Secret fact' : 'Send one true fact in secret')) : null,
          go(() => (v.ready ? ['Wait, I have more to say', true, 'paper'] : ['Done talking', true]), () => act({ type: 'ready', on: !v.ready }))], note: v.canNote ? null : v.ready ? 'You can still talk.' : 'Tap when you have heard enough.', two: v.canNote };
    },
    ballot() {
      if (v.locked) { const b = v.ballot;
        return locked('Sealed', 'Look up. Admit nothing.', b.choice === 'accuse' ? ['You blamed ', who(b.seat, 22)] : b.choice === 'natural' ? 'You blamed nobody. Natural Causes.' : 'You confessed.'); }
      if (ui.page === 'diary') return { kids: [top(), post(), head('What you know'), diary(), strip()], foot: [go(() => ['Back to the vote', true], () => page(null))] };
      const k = v.ifKiller, words = { natural: ['Nobody did it', 'All four missed'], confess: ['It was me', 'Own up now'] };
      return { kids: [top(), post(), head(`Who killed ${v.victim.him}?`, { size: 32 }), h('div.stack.vote', v.ballotOptions.map((o) => {
          const same = () => ui.vote && ui.vote.choice === o.choice && ui.vote.seat === o.seat;
          return pick('.line', same, () => { ui.vote = { choice: o.choice, seat: o.seat }; }, o.choice === 'accuse' ? A.heirPortrait(o.seat, { w: 44, color: players[o.seat].color }) : A.icon(o.choice === 'natural' ? 'tomb' : 'hush', { w: 44 }),
            h('span.main', o.choice === 'accuse' ? [who(o.seat, 22), o.same ? h('small', 'Same trap as yours') : null] : [h('b', words[o.choice][0]), h('small', words[o.choice][1])]), h('span.pts', h('b', signed(o.right)), h('small', 'right')), h('span.pts', h('b', signed(o.wrong)), h('small', 'wrong'))); })),
        h('p.tip', `If it was you, blaming others earns nothing. ${v.night > 1 ? 'Keep quiet and you get' : 'You get'} ${signed(k.nobody)} if nobody blames you, ${signed(k.one)} if one person does, ${k.more} if more.`), spare(A.ballotBox({ h: 190 }))],
        foot: [link('.book', 'paper', () => page('diary'), A.icon('diary', { w: 40 }), h('span', 'What', h('br'), 'you know')), go(() => (ui.vote ? ['Seal my vote', true] : ['Tap one', false]), () => act({ type: 'ballot', choice: ui.vote.choice, ...(ui.vote.choice === 'accuse' ? { seat: ui.vote.seat } : {}) }))] };
    },
    replay: () => lookUp('Look at the mansion', 'This is what really happened.', h('div.dark', trapStrip())),
    scores() {
      const r = v.result; if (!r) return lookUp('Look at the table', 'Points are being handed out. Some are being taken away.');
      const seats = (list) => and(list.map((s) => who(s, 22))), them = r.killers.length ? ['It was ', seats(r.killers), '.'] : 'Nobody did it.', blamed = r.accused == null ? null : who(r.accused, 22);
      const why = { hidClean: 'You did it, and nobody noticed.', hidOne: ['You did it. ', seats(r.accusers), ' noticed.'], hidMany: ['You did it. ', seats(r.accusers), ' noticed.'], ownedUp: 'You did it, and you owned up.', caught: ['You blamed ', blamed, '. Correct!'], blamed: ['You blamed ', blamed, '. ', them],
        naturalRight: 'All four traps missed, and you knew.', naturalWrong: ['You said nobody did it. ', them], falseConfess: ['You confessed, but it was not you. ', them], noVote: ['You did not vote. ', them] }[r.code] || r.reason;
      const partner = r.killer && r.accused != null && r.killers.includes(r.accused) ? h('p.soft', who(r.accused, 20), ' did it too, but a killer\'s own vote earns nothing.') : null;
      const last = v.night === v.nights;
      return { cls: 'wait', kids: [h('div.top', h('span', `Night ${v.night} of ${v.nights}`)), h('div.middle', A.heir(you, { w: fit(140, 220), color: players[you].color, mood: r.points > 0 ? 'smug' : r.points < 0 ? 'wince' : 'shock' }), h('div.big', { 'aria-label': `${r.points} points` }, A.lettering(String(r.points > 0 ? '+' + r.points : r.points), { size: fit(82, 110), color: '#8E2F4C', weight: 20 })),
        r.times > 1 && (r.base || r.fine) ? h('p.soft', `${signed(r.base + r.fine)} × ${r.times}, because all points count double tonight`) : null, h('p.lead', why), partner, r.fine ? h('p.soft', 'Your false trap got ', seats(r.framed), ` blamed: ${signed(r.fine)}.`) : null, h('p.total', 'You now have ', h('b', total(r.total))),
        h('p.soft', r.lies ? `${r.lies === 1 ? 'One LIE stamp' : 'Two LIE stamps'}. The fewest wins a tie.${v.night === 1 ? ' A wrong guess or saying nothing counts as a lie.' : ''}` : 'You pinned no lies. Nobody will believe that.'))],
        foot: [go(() => (v.ready ? ['Waiting for the others', false] : [last ? 'Read the will' : 'Next night', true]), () => act({ type: 'ready', on: true }))] };
    },
    awards: () => lookUp('Look at the table', 'First, some honours. Then the will.'),
    final() {
      const f = v.final, nth = ['', '1st', '2nd', '3rd', '4th'][f.place], ids = { Shameless: 'shameless', Bloodhound: 'bloodhound', 'Mostly Harmless': 'harmless' };
      return { cls: 'wait', night: !f.winner, kids: [h('div.middle', A.heirPortrait(you, { w: fit(150, 220), color: players[you].color, state: f.winner ? 'spot' : 'calm', mood: f.winner ? 'smug' : 'wince' }),
        head(f.winner ? (f.shared ? 'You share the house' : 'The house is yours!') : `You came ${nth}`, { size: 38, color: f.winner ? INK : GOLD }),
        h('p.lead', `${total(f.total)}, ${f.lies === 0 ? 'no lies' : f.lies === 1 ? '1 lie' : f.lies + ' lies'}`), h('p.soft', f.winner ? 'Look up. Uncle Reggie would be furious.' : 'Look up. You get the umbrella stand.'),
        f.awards.length ? h('div.prizes', f.awards.map((a) => h('div', A.award(ids[a] || 'shameless', { w: 86 }), h('b', a)))) : null)] };
    },
  };

  function builder(kind) { // a lie, put together piece by piece: the sentence grows at the top
    const d = ui.lie ||= {}, { he } = v.victim, gap = (x) => (x ? h('b', x) : h('span.gap', { 'aria-label': 'not chosen yet' })), full = () => d.hour != null && d.room && (kind === 'route' || d.about != null);
    const say = card(h('div.say'), players[you].color, 1), text = h('span'); say.append(text);
    live.push(() => { const hr = d.hour == null ? null : hourName(d.hour), rm = d.room && room(d.room);
      text.replaceChildren(...(kind === 'route' ? ['At ', gap(hr), ` ${he} was in the `, gap(rm), '.'] : [...(d.about === you ? [h('b', 'My')] : d.about == null ? [gap(null), "'s"] : [who(d.about), "'s"]), ' trap: ', gap(rm), ', ', gap(hr), '.'])); });
    const price = h('p.tip.price'); if (kind === 'trap') live.push(() => { const foe = d.about != null && d.about !== you; price.replaceChildren(...(foe ? ['If this is false, ', who(d.about, 18), ` is innocent and someone else blames them, you lose ${v.double ? 2 : 1}.`] : ['A lie about your own trap costs no points.'])); });
    return { cls: 'build', kids: [top(), say, kind === 'trap' ? price : null,
      kind === 'trap' ? h('div.people', [0, 1, 2, 3].map((s) => pick('.person', () => d.about === s, () => { d.about = s; }, token(players[s], 24), h('span', s === you ? 'My own' : players[s].name)))) : null,
      h('div.hours', v.house.hours.slice(1).map((x) => pick('.hourpick', () => d.hour === x.hour, () => { d.hour = x.hour; }, clock(x.hour, 26), h('span', x.name)))),
      h('div.house', v.house.rooms.map((r) => roomPick(r.id, () => d.room === r.id, () => { d.room = r.id; }, r.floor === 2)))],
      foot: [link('.back', 'paper', () => page(null), h('span', 'Back')), go(() => (full() ? ['Pin it up', true] : ['Fill the gaps', false]), () => act({ type: 'testify', kind, hour: d.hour, room: d.room, ...(kind === 'trap' ? { about: d.about } : {}) }))] };
  }
  function sendNote() {
    const n = ui.note ||= {}, rivals = [0, 1, 2, 3].filter((i) => i !== you), warn = h('p.tip.warn');
    live.push(() => { const f = n.fact != null && v.facts[n.fact], own = f && f.kind === 'trap' && f.about === n.to; warn.replaceChildren(...(own ? ['That is ', who(n.to, 18), "'s own trap. They know. Lovely as a threat."] : ['You get one a night, and it cannot be called back.'])); });
    return { kids: [top(), head('Send one true fact in secret'), h('p.soft', 'Everyone sees who wrote to whom. Nobody sees what.'),
      h('div.stack', v.facts.map((f) => pick('.line', () => n.fact === f.fact, () => { n.fact = f.fact; }, factLine(f)))), h('h3.label', 'To whom?'),
      h('div.people.three', rivals.map((s) => pick('.person', () => n.to === s, () => { n.to = s; }, token(players[s], 26), h('span', players[s].name)))), warn],
      foot: [link('.back', 'paper', () => page(null), h('span', 'Back')), go(() => (n.fact != null && n.to != null ? ['Seal and send', true, 'wax'] : ['Choose both', false]), () => act({ type: 'note', fact: n.fact, to: n.to }))] };
  }
  function sealPage(n) { // the wax must be broken by its owner; nothing of the note is on the page before that
    const p = players[n.from];
    if (!n.opened) return { night: true, cls: 'wait', kids: [top(), h('div.middle', h('p.lead', 'From ', who(n.from, 24)), h('button.bigseal', { type: 'button', 'aria-label': 'Break the seal', onclick: (e) => { e.currentTarget.classList.add('cracking'); act({ type: 'openNote', from: n.from }); } }, A.waxSeal({ w: fit(200, 250), color: p.color, mark: p.shape })), head('Tap to break the seal', { color: GOLD }), h('p.soft', 'Tilt your phone away from the others first.'))], foot: [go(() => ['Not now', true, 'dark'], () => page(null))] };
    return { cls: 'wait', kids: [top(), h('div.middle', A.envelope({ w: 170, open: true, color: p.color }), h('p.lead', 'From ', who(n.from, 24), '. Guaranteed true.'), card(h('div.say.large', rich(n.text)), p.color, 1), h('p.soft', 'It is now among the things you know.'))], foot: [go(() => ['Hide it', true], () => page(null))] };
  }
  // Something to say aloud, for whoever is stuck. The same for everybody, so it gives nothing away
  function prompt() {
    if (!talk) return;
    const { he } = v.victim, list = ['Ask who agrees with you.', 'Ask someone whose trap they know.', 'Offer a swap: one fact each.', `Say where ${he} was at midnight. Sound sure.`, 'Ask the quietest person what they think.'], left = api.timeLeft();
    const t = 'Try this: ' + list[Math.floor((left == null ? 0 : left) / 20000 + v.round) % list.length]; if (talk.textContent !== t) talk.textContent = t;
  }
  const beat = setInterval(() => { if (talk && v && v.phase === 'argue') prompt(); }, 1000);

  // ---------- drawing ----------
  function draw(fresh) {
    const keep = !fresh && mid ? mid.scrollTop : 0;
    ro.disconnect(); live = []; talk = null; width = root.clientWidth || width || 360;
    const from = /^seal(\d)$/.exec(ui.page || ''), n = from && v.phase !== 'replay' && v.notes.find((x) => x.from === Number(from[1]));
    const s = n ? sealPage(n) : (S[v.phase] || (() => lookUp('Look at the table')))();
    mid = h('div.mid', s.kids);
    const foot = s.foot && h('div.foot' + (s.two ? '.two' : ''), s.note ? h('p.after', s.note) : null, s.foot);
    box.className = `ft ${foot ? '' : 'footless '}${s.night ? 'night' : 'day'} ${s.cls || ''} ${v.phase}${fresh ? ' fresh' : ''}`;
    skin(paper, s.night ? 'night' : 'day', (w, hh) => A.phonePaper({ w, h: hh, tone: s.night ? 'night' : 'day' }));
    box.replaceChildren(paper, mid, ...(foot ? [foot] : []));
    sync(); ro.observe(root); [paper, ...box.querySelectorAll('.skin')].forEach((el) => { paint(el); ro.observe(el); });
    sync(); mid.scrollTop = keep;
  }
  return {
    render(view, info) {
      players = (info && info.players) || players;
      const now = JSON.stringify([view, players.map((p) => [p.name, p.color, p.shape])]); if (now === sig) return; // nothing on this phone changed, so nothing moves under a finger
      v = view; sig = now; busy = false; clearTimeout(busyTimer);
      const key = `${v.night}|${v.phase}|${v.round}`; if (key !== uiKey) { uiKey = key; ui = {}; }
      if (v.phase === 'setTrap' && !ui.trap && v.aim) ui.trap = v.aim;
      if (ui.page === 'note' && !v.canNote) ui.page = null;
      const id = `${key}|${v.locked}|${v.phase === 'board' ? v.step === 'flip' : v.step}|${ui.page}`, fresh = id !== shownId; shownId = id;
      draw(fresh);
    },
    destroy() { clearInterval(beat); clearTimeout(busyTimer); ro.disconnect(); },
  };
}
