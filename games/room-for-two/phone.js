import * as art from './art.js';

const MAX = 24;

export function mount(root, api) {
  const { h, token, you } = api;
  let players = api.players, key = '', view = null, paused = false, over = false;
  let round = 0, draft = '', first = null, busy = false, autoSent = false, input = null, refresh = null;

  const color = players[you].color;
  const count = h('span'), points = h('span'), main = h('main');
  root.replaceChildren(h('div.bg', art.phoneBg()), h('div.page', h('header', count, points), main));

  // ---- small pieces ----
  const me = (state) => h('div.me', { 'aria-hidden': 'true' }, art.animal(you, { state, color }));
  const paper = (cls, ...kids) => { const s = art.sign({ variant: 'small' }); s.setAttribute('preserveAspectRatio', 'none'); return h('div.paper' + cls, s, h('div.words', ...kids)); };
  const who = (seat) => h('span.who', token(players[seat], 26), players[seat].name);
  const lookUp = () => h('p.look', 'Look up at the table');

  async function act(action) {
    if (busy) return false;
    busy = true; if (refresh) refresh();
    let r; try { r = await api.act(action); } catch { r = { error: true }; }
    busy = false; if (refresh) refresh();
    return !(r && r.error);
  }

  // ---- write: the one thing you do ----
  function write() {
    const fit = () => { input.style.fontSize = Math.max(20, Math.min(34, 400 / Math.max(draft.length, 11))) + 'px'; };
    const send = async () => {
      draft = input.value;
      if (!draft.trim()) { field.classList.remove('ask'); void field.offsetWidth; field.classList.add('ask'); input.focus(); return; }
      if (await act({ type: 'answer', text: draft.trim() })) { api.sound('thud'); if (input) input.blur(); }
    };
    input = h('input', { type: 'text', maxlength: MAX, placeholder: 'Write here', 'aria-label': 'Your answer', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send',
      oninput: () => { draft = input.value; fit(); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } } });
    input.value = draft; fit();
    const field = h('label.case', art.suitcase({ state: 'open', text: '\u200b', seat: you, color }), input); // zero-width text: an empty sheet, no moth
    const button = h('button.go', { onclick: send, onpointerdown: (e) => e.preventDefault() }, 'Pack it');
    refresh = () => { button.disabled = busy; };
    return [paper('.question', h('h1', view.question)), field, button, me('think')];
  }

  // ---- your answer, packed ----
  function packed(title) {
    return [paper('.note', h('h1', title), lookUp()),
      h('div.case.packed', art.suitcase({ state: 'open', text: view.mine || '', seat: you, color })), me('idle')];
  }

  // ---- same thing? ----
  function same() {
    if (!view.pairs.length) return packed('All four are open');
    const can = (a, b) => view.pairs.some((p) => p.includes(a) && p.includes(b));
    const tags = view.groups.filter((g) => view.pairs.some((p) => p.includes(g.seats[0]))).map((g) => {
      const id = g.seats[0];
      return { id, el: h('button.tag', { onclick: () => {
        if (first === id) first = null;
        else if (first === null) { first = id; api.sound('tap'); }
        else { const a = first; first = null; act({ type: 'same', a, b: id }); }
        refresh();
      } }, g.text) };
    });
    refresh = () => tags.forEach(({ id, el }) => {
      el.classList.toggle('on', first === id); el.setAttribute('aria-pressed', first === id);
      el.disabled = busy || (first !== null && first !== id && !can(first, id));
    });
    refresh();
    return [paper('.note', h('h1', 'Do two of these mean the same?'), h('p', 'Tap both. If not, just wait.')), h('div.tags', tags.map((t) => t.el))];
  }

  function vote() {
    const v = view.vote, texts = h('div.two', h('div.tag', v.texts[0]), h('div.tag', v.texts[1]));
    if (!view.yourMove) return [paper('.note', h('h1', v.by === you ? 'You asked: same thing?' : `You said ${v.mine ? 'yes' : v.mine === false ? 'no' : 'nothing'}`), lookUp()), texts, me('idle')];
    const yes = h('button.go.yes', { onclick: () => act({ type: 'vote', yes: true }) }, 'Yes'), no = h('button.go.no', { onclick: () => act({ type: 'vote', yes: false }) }, 'No');
    refresh = () => { yes.disabled = no.disabled = busy; }; refresh();
    return [paper('.note', h('h1', 'Is this the same thing?'), h('p', who(v.by), ' thinks so')), texts, h('div.choice', yes, no), me('think')];
  }

  // ---- what happened to you ----
  function fate() {
    const mates = view.with.map(who);
    const [title, line, pic] = {
      pair: ['You are on board!', ['With ', ...mates, '. One point.'], 'happy'],
      crowd: ['Too heavy!', [`${view.with.length + 1} of you wrote the same. No point.`], 'shock'],
      alone: ['Left in the rain', ['Nobody else wrote that. No point.'], 'wet'],
      blank: ['An empty suitcase', ['You wrote nothing. No point.'], 'wet'],
    }[view.fate];
    const scene = view.fate === 'pair'
      ? h('div.scene.pair', art.animal(you, { state: 'link', color }), art.animal(view.with[0], { state: 'link', color: players[view.with[0]].color, flip: true }))
      : h('div.scene', view.fate === 'crowd' ? null : art.cloud(), art.animal(you, { state: pic, color }));
    return [paper('.note', h('h1', title), h('p', ...line)), view.mine ? h('div.tag.mine', view.mine) : null, scene];
  }

  // A typed but unsent answer packs itself just before the time is up
  const watch = setInterval(() => {
    if (!view || view.phase !== 'write' || !view.yourMove || paused || over || autoSent || busy || !draft.trim()) return;
    const left = api.timeLeft();
    if (left !== null && left < 1500) { autoSent = true; act({ type: 'answer', text: draft.trim() }); }
  }, 200);

  return {
    render(v, info = {}) {
      view = v; paused = !!info.paused; over = !!info.over; players = info.players || players;
      if (v.round !== round) { round = v.round; draft = ''; first = null; autoSent = false; }
      if (v.phase !== 'same') first = null;
      count.textContent = `Question ${v.round} of ${v.rounds}`;
      points.textContent = `${v.score} ${v.score === 1 ? 'point' : 'points'}`;
      const now = JSON.stringify([v.phase === 'reveal' || v.phase === 'board' ? 'look' : v.phase === 'end' ? 'score' : v.phase, v.round, v.yourMove, v.mine, v.pairs, v.vote && v.vote.mine]);
      if (now === key) return; // nothing to redraw: what is being typed or picked stays
      key = now; input = null; refresh = null;
      const kids = v.phase === 'write' ? (v.yourMove ? write() : packed('Packed!'))
        : v.phase === 'same' ? same() : v.phase === 'vote' ? vote()
        : v.phase === 'score' || v.phase === 'end' ? fate() : packed(v.mine ? 'Your answer' : 'You wrote nothing');
      main.className = v.phase; main.replaceChildren(...kids.filter(Boolean));
    },
    destroy() { clearInterval(watch); },
  };
}
