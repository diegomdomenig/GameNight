// Half a Horse: the private screen. One question at a time, on paper, in the dressing room.
// The view decides everything. Only unsent choices live here (draft), and they are wiped the moment they are sent.
// No sounds on purpose: nobody may hear who got a note.
import * as A from './art.js';

const LOOK = { curtain: ['Look up!', 'See who turned up.'], tally: ['Look up!', 'See who earned what.'], programme: ['Look up!', 'Somebody is taking a bow.'], call: ['Look up!', 'Fame is paying out.'], patrons: ['Look up!', 'Your secret is coming out.'] };
const LEAD = 1800; // the big screen tells the result first, then the phones
const ORD = ['', '1st', '2nd', '3rd', '4th'];

export function mount(root, api) {
  const { h, token, act, toast, you } = api;
  let view = null, info = {}, key = '', sig = '', draft = {}, busy = false, down = false, late = false, wall = '', lead = null, leadDone = '', dead = false;

  // Paper, wood and gilt signs from art.js, used as stretchable nine-slice frames so every size keeps its cut corners
  const css = new XMLSerializer();
  const frames = Object.fromEntries(['paper', 'gold', 'plain', 'oxblood'].map((tone) => {
    const s = A.sign({ width: 200, height: 120, tone: tone === 'plain' ? 'paper' : tone }); if (tone === 'plain' || tone === 'oxblood') s.lastElementChild.remove(); // the printed line inside the edge s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    return ['--f-' + tone, `url("data:image/svg+xml,${encodeURIComponent(css.serializeToString(s))}")`];
  }));
  const back = h('div.hp-back', { 'aria-hidden': 'true' }), body = h('div.hp-body'), peek = h('div.hp-peek', { hidden: true, role: 'status' });
  const page = h('div.hp', { style: frames }, h('style', A.artCSS), back, body, peek);
  root.append(page);

  // ---------- small parts
  const player = (s) => (info.players || api.players)[s] || api.players[s];
  const name = (s) => player(s).name;
  const who = (s) => h('b.hp-who', token(player(s), 17), name(s));
  const mineOf = (k) => view.mine.find((b) => b.beast === k);
  const seamText = (b) => `Seam ${b.tonight}`;
  const tick = () => h('span.hp-tick', A.icon({ name: 'check', size: 28 }));
  const sign = (tone, ...kids) => h('div.hp-sign.' + tone, kids);
  const send = async (a) => {
    if (busy) return; busy = true; paint();
    const r = await act({ scene: view.scene, ...a }); // refusals are shown by the shell
    if (dead) return;
    if (r && r.error) { busy = false; paint(); } else setTimeout(() => { if (busy && !dead) { busy = false; paint(); } }, 2500);
  };
  const big = (text, on, tone = 'gold') => h('button.hp-big.' + tone, { onclick: on, disabled: !on || busy }, h('span', text));

  // The Patron (and a moth, if you know of one) show only while the button is pressed
  const secrets = () => {
    if (!view.patron) return null;
    const n = view.moth ? 2 : 1;
    const open = (e) => { if (e.button) return; e.preventDefault(); showPeek(true); };
    return h('button.hp-secret', { 'aria-label': 'Press and keep pressed to see my secrets', onpointerdown: open, oncontextmenu: (e) => e.preventDefault(),
      onkeydown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); showPeek(true); } }, onkeyup: () => showPeek(false), onblur: () => showPeek(false) },
      A.patronFrame({ kind: view.patron.beast, covered: true, size: 27, label: 'Covered portrait' }), h('span', n === 1 ? 'Hold: my secret' : 'Hold: 2 secrets'));
  };
  let peekAt = 0;
  function showPeek(on) {
    if (on === !peek.hidden) return;
    if (on) {
      if (!view || !view.patron) return;
      peekAt = Date.now();
      peek.replaceChildren(sign('paper', h('div.hp-peekrow', A.patronFrame({ kind: view.patron.beast, covered: false, size: 104 }),
        h('div', h('small', 'My secret Patron'), h('h2', view.patron.name), h('p', view.patron.text))),
        view.moth && h('div.hp-moth', A.moth({ size: 46 }), h('p', view.moth.text, ' Nobody else knows.'))));
    } else { peek.replaceChildren(); if (Date.now() - peekAt < 280) toast('Keep it pressed to look.'); }
    peek.hidden = !on;
  }

  const ask = (title, sub, kicker, tone = 'plain') => h('header.hp-ask', { class: title.length > 21 ? 'long' : '' }, sign(tone, kicker && h('small', kicker), h('h1', title), sub && h('p', sub)), secrets());
  const sceneText = () => `Scene ${view.scene} of ${view.scenes}`;
  const kick = () => sceneText() + (view.twist.key === 'opening' ? '' : ': ' + view.twist.name);
  const resting = (x) => (x.mending ? h('div.hp-slip', h('b.bad', 'Not this scene')) : null); // the card itself says MENDING
  const step = (n, title, note) => h('h2.hp-step', h('i', n), title, note && h('small', note));
  const twist = (cls = '') => h('div.hp-twist' + cls, h('span.hp-vig', A.vignette({ id: view.twist.key, kind: (view.mine.find((b) => b.pet) || view.beasts.find((b) => b.pet) || {}).name, size: 62 })), h('p', h('b', view.twist.name + '. '), view.twist.text));

  // Three costumes in a row, each with an optional slip of paper pinned under it
  const rail = (slip, { pick } = {}) => h('div.hp-rail', view.mine.map((b) => {
    const on = draft.beast === b.beast && !!pick, off = b.mending;
    const art = A.costumeCard({ kind: b.beast, partner: { seat: b.partner, name: name(b.partner) }, seam: b.seam, tonight: b.tonight, picked: on, mending: off });
    const s = slip && slip(b);
    return h('div.hp-peg', pick ? h('button.hp-card', { class: on ? 'on' : '', 'aria-pressed': String(on), disabled: off || busy, onclick: () => pick(b) }, art, on && tick()) : h('div.hp-card', art), s);
  }));
  const strutRow = (field, label) => h('div.hp-struts', { role: 'group', 'aria-label': label }, [1, 2, 3, 4, 5].map((n) => {
    const on = draft[field] === n, off = n < view.strutMin;
    return h('button.hp-strut', { class: on ? 'on' : '', 'aria-pressed': String(on), 'aria-label': `${label} ${n}`, disabled: off || busy, onclick: () => { draft[field] = n; paint(); } },
      A.strutIcon({ n, seat: field === 'you' && draft.beast ? mineOf(draft.beast).partner : you, size: 46, ground: false, label: null }), h('b', n));
  }));
  const poster = (pic, title, text, ...more) => h('div.hp-poster', h('div.hp-pic', pic), sign('paper', h('h1', title), text && h('p', text)), more);
  const foot = (...kids) => h('footer.hp-foot', kids);

  // ---------- screens. Each returns [wall, ...parts]
  const SCREENS = {
    intro: () => ['dressing',
      h('div.hp-patron', A.patronFrame({ kind: view.patron.beast, covered: false, size: 134 }), sign('paper', h('small', 'Your secret Patron'), h('h1', view.patron.name), h('p', view.patron.text), h('p.hp-dim', 'Not your costume. Keep quiet about it.'))),
      h('div', h('h2.hp-step', 'You are half of these three'), rail(), h('p.hp-tell', 'The hat and name show who has the other half.')),
      foot(h('p', 'Never show your phone. Lying about it is fine.'), big('Got it', () => send({ type: 'gotIt' })))],
    introDone: () => ['stage', poster(A.lookUp({ size: 230 }), 'Eyes on the stage', `${view.readyCount} of 4 are ready.`), h('div.hp-corner', secrets())],

    scene: () => ['stage', poster(A.lookUp({ size: 230 }), 'Look up!', view.scene === 1 ? 'The first scene is about to start.' : 'Something has changed.'), h('div.hp-corner', secrets())],

    haggle() {
      const hush = view.silent, m = view.moreTime, t = view.tomatoes;
      const open = view.mine.filter((b) => !b.mending), top = Math.max(...open.map((b) => b.tonight)), best = open.filter((b) => b.tonight === top), b = best[(view.scene + you) % best.length];
      const half = Math.max(view.strutMin, Math.min(5, Math.floor(b.tonight / 2))), more = Math.max(view.strutMin, Math.min(5, b.tonight - half));
      return ['dressing',
        ask(hush ? 'SHH! Hands only.' : 'Who shares with you?', hush ? 'Not a word till the curtain.' : 'Talk to them. Out loud!', sceneText()),
        rail((x) => resting(x) || h('div.hp-slip', h('b', `${x.tonight} to share`), h('span', x.pet ? 'Pet: +3 each' : x.fame ? `Fame ${x.fame}` : 'No fame yet'))),
        twist(),
        h('div.hp-try', hush ? h('p', 'Point at someone. Look hopeful.') : h('p', h('small', 'Stuck? Read this out'), `“${name(b.partner)}, share the ${b.name}? You ${more}, me ${half}.”`),
          h('span.hp-held', t ? Array.from({ length: t }, () => A.tomato({ size: 30 })) : A.tomato({ state: 'empty', size: 30 }), h('small', t === 1 ? 'You have 1' : t ? `You have ${t}` : 'You have none'))),
        foot(h('p', view.done ? `${view.doneCount} of 4 are done. You can still talk.` : m.available && m.asked ? 'More time: one more person must ask.' : m.available && m.votes ? 'Somebody wants more time. You too?' : view.doneCount ? `${view.doneCount} of 4 are done.` : 'Tap when you have said enough.'),
          h('div.hp-pair', big(view.done ? (hush ? 'Wait, more waving' : 'Wait, I have more to say') : hush ? 'Done waving' : 'Done talking', () => send({ type: 'doneTalking', on: !view.done }), view.done ? 'paper' : 'gold'),
            m.available && !m.asked && big('More time', () => send({ type: 'moreTime' }), 'paper')))];
    },

    note() {
      const b = draft.beast && mineOf(draft.beast), { me, you: them } = draft, sum = (me || 0) + (them || 0), full = b && me && them, over = b && sum > b.tonight;
      const missing = !b ? 'Pick a costume' : !me ? 'Pick your strut' : !them ? `Pick a strut for ${name(b.partner)}` : null;
      return ['dressing',
        ask('What do you promise?', 'Only words. You can break it.', kick()),
        rail(resting, { pick: (x) => { draft.beast = x.beast; paint(); } }),
        h('div.hp-line', h('span', 'I strut'), strutRow('me', 'I strut')),
        h('div.hp-line', h('span', 'You strut'), strutRow('you', 'You strut')),
        h('div.hp-letter', { class: over ? 'over' : '' }, b ? A.beastCameo({ kind: b.beast, size: 58 }) : A.envelope({ size: 58 }),
          b ? h('div', h('p', 'To ', who(b.partner), ': ', b.name, '.'), h('p', `You strut ${them || '...'}, I strut ${me || '...'}.`), h('p.hp-sum', full ? (over ? `${sum} on a seam of ${b.tonight}: would rip!` : `${sum} on a seam of ${b.tonight}: holds.`) : `Seam ${b.tonight} to share.`))
            : h('div', h('p', 'Your note writes itself here.'), h('p.hp-sum', 'The costume decides who gets it.'))),
        foot(h('p', 'Remember it. You will not see it again.'), big(missing || 'Post it', missing ? null : () => send({ type: 'sendNote', beast: b.beast, iTake: me, youTake: them })))];
    },
    noteSent: () => ['dressing', poster(A.innocent({ seat: you, size: 250 }), 'Posted.', 'Look innocent. All four notes arrive together.'), h('div.hp-corner', secrets())],

    order() {
      const b = draft.beast && mineOf(draft.beast), aim = draft.tomato && view.beasts.find((x) => x.beast === draft.tomato), out = view.mine.find((x) => x.mending), p = view.prompted;
      const missing = !b ? 'Pick a costume' : !draft.strut ? 'Pick a strut' : null, notes = Object.fromEntries(view.notes.map((n) => [n.beast, n]));
      const double = view.twist.key === 'royal';
      return ['dressing',
        ask('What will you really do?', [h('i', '1'), out ? `Climb into one, not the ${out.name}.` : view.notes.length ? 'Climb into one. This counts!' : 'No notes. Climb into one.'], kick(), 'oxblood'),
        p && h('div.hp-letter.hp-prompted', A.envelope({ size: 50 }), h('div', h('p', 'You were away, so the prompter wrote to ', who(p.to), `: ${p.name}. You strut ${p.youTake}, I strut ${p.iTake}.`))),
        rail((x) => { const n = notes[x.beast]; return n ? h('div.hp-slip.hp-mail', { 'aria-label': `Note from ${name(n.from)}` }, h('span', `“You strut ${n.youTake},`), h('span', `I strut ${n.theyTake}.”`), n.total > n.seam && h('b.bad', `${n.total}: would rip`)) : resting(x) || (view.notes.length ? h('div.hp-slip.none', 'no note') : null); },
          { pick: (x) => { draft.beast = x.beast; paint(); } }),
        h('div.hp-group', step(2, 'My strut', double ? 'scores double if it holds' : 'my score, if it holds'), strutRow('strut', 'My strut')),
        view.tomatoes > 0 ? h('div.hp-group', step(3, 'Tomato', 'scores 2 if both are in it and it rips'),
          h('div.hp-aims', { role: 'group', 'aria-label': 'Tomato' }, [null, ...view.beasts.filter((x) => !x.owners.includes(you))].map((x) => { const k = x && x.beast, on = (draft.tomato || null) === k, off = !!x && x.mending;
            return h('button.hp-aim', { class: on ? 'on' : '', 'aria-pressed': String(on), 'aria-label': x ? `Throw at the ${x.name}${off ? ', which is being mended' : ''}` : 'Keep the tomato', disabled: off || busy, onclick: () => { draft.tomato = k; paint(); } }, x ? A.beastCameo({ kind: k, size: 44, label: null }) : A.tomato({ size: 40, label: null }), h('span', x ? (x.name === 'Crocodile' ? 'Croc' : x.name) : 'Keep'), off && h('small', 'mending')); })))
          : h('p.hp-none', A.tomato({ state: 'empty', size: 30 }), 'No tomato to throw this scene.'),
        foot(h('p.hp-choice', b || draft.strut ? [b ? h('b', b.name) : 'No costume yet', draft.strut ? `, strut ${draft.strut}` : ', no strut yet', aim ? `, tomato at the ${aim.name}` : view.tomatoes ? ', keep the tomato' : ''] : 'Pick a costume, then a strut.'),
          big(missing || 'Lock in', missing ? null : () => send({ type: 'lockOrder', beast: b.beast, strut: draft.strut, tomato: draft.tomato || null })))];
    },
    // Blank on purpose: a phone held up by a liar must prove nothing
    locked: () => ['curtain', poster(A.icon({ name: 'lock', size: 150 }), 'Locked in', 'Say nothing. Or lie.'), h('div.hp-back-out', big('Change my mind', () => send({ type: 'unlockOrder' }), 'paper'), h('p', 'You would start again from an empty form.'))],

    look: () => { const [t, s] = LOOK[view.phase] || LOOK.curtain; return ['stage', poster(A.lookUp({ size: 250 }), t, s || null)]; },

    tally() {
      const v = view, ripped = !v.alone && !v.chips.some((c) => c.kind === 'strut'), pity = v.chips.some((c) => c.kind === 'pity');
      const why = v.alone ? (pity ? 'Alone on stage, and they pitied you.' : 'Alone on stage: 0.') : ripped ? 'Your costume ripped: 0.' : null;
      const tom = !v.alone ? null : v.tomatoes > v.tomatoesFrom ? 'You pick up a tomato to throw later.' : v.tomatoes >= 2 ? 'You have 2 tomatoes, the most you can carry.' : 'Threw one tomato, picked up one.';
      return ['dressing',
        h('div.hp-bill', h('div.hp-face', A.actor({ seat: you, mood: v.gained ? 'happy' : v.alone ? 'startled' : 'glum', size: 128 })),
          sign('paper', h('small', `${sceneText()}: your applause`), h('div.hp-gain', v.gained ? `+${v.gained}` : '0'), h('p.hp-total', `${v.applause} in all`),
            why && h('p.hp-why', why), v.chips.length > 0 && h('div.hp-chips', v.chips.map((c) => A.chip({ text: c.label, tone: c.kind === 'strut' ? 'gold' : 'paper' }))), tom && h('p', tom), !v.gained && v.scene === 1 && h('p.hp-dim', 'Nobody ever loses applause.'))),
        h('div.hp-corner', secrets()),
        foot(h('p', v.nexted ? 'Go on, complain to them.' : 'Finished shouting at each other?'), v.nexted ? h('div.hp-wait', `${v.nextedCount} of 4 are ready`) : big(v.scene >= v.scenes ? 'To the finale' : 'Next scene', () => send({ type: 'next' })))];
    },
    programme() {
      const v = view, row = (label, n) => h('div.hp-row', h('span', label), h('b', n));
      return ['stage', h('div.hp-bill', h('div.hp-face', A.actor({ seat: you, mood: v.won ? 'happy' : v.place === 4 ? 'glum' : 'sly', size: 128 })),
        sign('paper', h('small', 'Half a Horse: the programme'), h('h1', v.won ? (v.shared ? 'You share the win!' : 'You won!') : `You came ${ORD[v.place]}`), h('p', v.won ? 'Stand up and take a bow.' : 'Clap for the winner. Politely.'),
          h('div.hp-sums', row('Your scenes', v.fromScenes), row('Famous costumes', v.fromBeasts), row(`Patron: the ${v.patron.name}`, v.fromPatron), h('div.hp-row.all', h('span', 'Applause'), h('b', v.applause)))))];
    },
  };

  const pick = (v) => {
    if (v.phase === 'intro') return v.ready ? 'introDone' : 'intro';
    if (v.phase === 'notes') return v.sent ? 'noteSent' : 'note';
    if (v.phase === 'orders') return v.locked ? 'locked' : 'order';
    if (v.phase === 'tally' || v.phase === 'programme') return leadDone === v.phase + v.scene ? v.phase : 'look';
    return SCREENS[v.phase] ? v.phase : 'look';
  };

  function paint() {
    if (!view || dead) return;
    const name = pick(view), k = name + ':' + (view.scene || 0), fresh = k !== key;
    if (down && !fresh) { late = true; return; } // never swap a button out from under a finger
    if (fresh) { key = k; draft = {}; busy = false; showPeek(false); }
    late = false;
    const [w, ...parts] = SCREENS[name](), stamp = w + (view.silent ? '-sepia' : '');
    if (stamp !== wall) { wall = stamp; back.replaceChildren(A.phoneBackdrop({ variant: w, sepia: !!view.silent })); page.dataset.wall = w; }
    const focus = !fresh && body.contains(document.activeElement) ? [...body.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    body.className = `hp-body s-${name}${fresh ? ' enter' : ''}`;
    body.replaceChildren(...parts.flat().filter((x) => x instanceof Node));
    if (focus >= 0) { const b = body.querySelectorAll('button')[focus]; if (b) b.focus({ preventScroll: true }); }
    if (fresh) { const s = root.parentElement; if (s) s.scrollTop = 0; }
  }

  const press = () => { down = true; };
  const release = () => { down = false; showPeek(false); setTimeout(() => { if (late && !down) paint(); }, 40); };
  const hide = () => { down = false; showPeek(false); };
  root.addEventListener('pointerdown', press); addEventListener('pointerup', release); addEventListener('pointercancel', release); addEventListener('blur', hide); document.addEventListener('visibilitychange', hide);

  return {
    render(v, i) {
      info = i || {}; const s = JSON.stringify([v, (info.players || []).map((p) => p.name)]);
      if (s === sig) return; // nothing of ours changed
      sig = s; view = v; busy = false;
      if (v.phase === 'tally' || v.phase === 'programme') { const id = v.phase + v.scene; if (leadDone !== id && !lead) lead = setTimeout(() => { lead = null; leadDone = id; paint(); }, LEAD); }
      else { clearTimeout(lead); lead = null; leadDone = ''; }
      paint();
    },
    destroy() { dead = true; clearTimeout(lead); removeEventListener('pointerup', release); removeEventListener('pointercancel', release); removeEventListener('blur', hide); document.removeEventListener('visibilitychange', hide); },
  };
}
