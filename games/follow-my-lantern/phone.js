import * as art from './art.js';

const TEAMS = ['Moths', 'Hedgehogs'], NEED = 3;

export function mount(root, api) {
  const { h, token } = api;
  let players = api.players, view = null, key = '', paused = false, over = false;
  let round = 0, draft = '', chosen = [], busy = false, tried = '', refresh = null;

  const back = h('div.bg'), team = h('span.team'), count = h('span'), main = h('main');
  root.replaceChildren(back, h('div.page', h('header', team, count), main));

  // ---- small pieces ----
  const fit = (el, text, max, room) => { el.style.fontSize = Math.min(max, Math.floor(room / Math.max(text.length, 1))) + 'px'; return el; };
  const friend = (pose) => h('div.friend', { 'aria-hidden': 'true' }, (view.team ? art.hedgehog : art.moth)({ pose }));
  const partner = () => h('span.who', token(players[view.partner], 26), players[view.partner].name);
  const clue = () => fit(h('div.clue', view.clue), view.clue, 50, 500);
  const look = () => h('p.look', 'Look at the table');

  async function act(action) {
    if (busy) return;
    busy = true; if (refresh) refresh();
    try { const r = await api.act(action); if (!(r && r.error)) api.sound('bell'); } catch { /* the shell tells the player */ }
    busy = false; if (refresh) refresh();
  }
  const typed = () => draft.trim().replace(/[\u2018\u2019\u02bc]/g, "'"); // phones like to type curly apostrophes
  const sendClue = () => act({ type: 'clue', word: typed() });
  const sendPicks = () => act({ type: 'pick', picks: [...chosen] });

  // ---- the one with the lantern writes a word ----
  function writeClue() {
    const input = h('input', { type: 'text', maxlength: 16, placeholder: 'One word', 'aria-label': 'Your clue, one word', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'send', value: draft,
      oninput: () => { draft = input.value; input.classList.remove('ask'); } });
    const button = h('button.go', { type: 'submit', onpointerdown: (e) => e.preventDefault() }, art.lantern({ team: view.team, lit: false }), h('span', 'Light the lantern'));
    refresh = () => { button.disabled = busy; };
    return [
      h('h1', 'Lead your partner to these three'),
      h('div.own', view.own.map((i) => fit(h('div.felt.lit', view.words[i]), view.words[i], 32, 450))),
      h('div.not', h('b', 'Not these'), h('div', view.rivals.map((i) => h('span', view.words[i])))),
      h('form', { onsubmit: (e) => {
        e.preventDefault(); draft = input.value;
        if (typed()) return sendClue();
        input.classList.remove('ask'); void input.offsetWidth; input.classList.add('ask'); input.focus();
      } }, input, button),
    ];
  }

  // ---- the one who follows picks three words ----
  function pickWords() {
    const go = h('button.go', { onclick: sendPicks });
    const words = view.words.map((w, i) => fit(h('button.felt', { onclick: () => {
      if (chosen.includes(i)) chosen = chosen.filter((x) => x !== i);
      else if (chosen.length < NEED) chosen.push(i);
      else { go.classList.remove('ask'); void go.offsetWidth; go.classList.add('ask'); return; } // three are lit already: tap one to drop it
      api.sound('tap'); refresh();
    } }, w), w, 22, 225));
    refresh = () => {
      words.forEach((el, i) => { const on = chosen.includes(i); el.classList.toggle('lit', on); el.setAttribute('aria-pressed', on); el.disabled = busy; });
      const left = NEED - chosen.length;
      go.disabled = busy || left > 0;
      go.textContent = !left ? 'Follow the lantern' : left === NEED ? 'Pick three words' : left === 1 ? 'Pick one more' : 'Pick two more';
    };
    refresh();
    return [clue(), h('div.board', words), go];
  }

  // ---- nothing to do: say where to look ----
  function wait() {
    const giver = view.role === 'giver';
    if (view.phase === 'clue') return giver
      ? [h('h1', 'Your lantern is lit'), clue(), friend('happy'), look()]
      : [h('h1', partner(), ' is finding a word for you'), friend('think'), look()];
    if (view.phase === 'guess') {
      if (!view.clue) return [h('h1', 'No clue this time'), h('p', 'Time ran out.'), friend('oops'), look()];
      return giver
        ? [h('h1.big', 'Straight face!'), h('p', 'No hints.'), clue(), friend('think')]
        : [h('h1', 'You follow the lantern to'), h('div.own', (view.picks || []).map((i) => fit(h('div.felt.lit', view.words[i]), view.words[i], 32, 450))), friend('point'), look()];
    }
    return [h('h1.big', 'Look at the table'), friend('point')];
  }

  function score() {
    const total = h('p.total', TEAMS.map((name, t) => h('span', art.badge({ team: t }), h('span', name), h('b', view.scores[t]))));
    if (view.winners) {
      const tie = view.winners.length > 1, won = view.winners.includes(view.team);
      return [h('h1.big', tie ? 'A tie! Everyone wins' : won ? 'Your team wins!' : `The ${TEAMS[view.winners[0]]} win`), friend(won ? 'happy' : 'oops'), total];
    }
    const n = view.gain ? view.gain[view.team] : 0;
    return [h('h1', n ? 'Your team won' : 'Your team won nothing'), n ? h('div.gain', h('b', n), n === 1 ? ' point' : ' points') : null, friend(n ? 'happy' : 'oops'), total];
  }

  // What is written or chosen goes off by itself just before the time is up
  const watch = setInterval(() => {
    if (!view || !view.yourMove || paused || over || busy) return;
    const left = api.timeLeft();
    if (left === null || left > 2000) return;
    const now = view.phase === 'clue' ? typed() : chosen.length === NEED ? chosen.join() : '';
    if (!now || now === tried) return; // a refused word is not sent again until it changes
    tried = now;
    if (view.phase === 'clue') sendClue(); else if (view.phase === 'guess') sendPicks();
  }, 200);

  return {
    render(v, info = {}) {
      const first = !view;
      view = v; paused = !!info.paused; over = !!info.over; players = info.players || players;
      if (v.round !== round) { round = v.round; draft = ''; chosen = []; tried = ''; }
      if (first) {
        root.classList.add('team' + v.team);
        back.replaceChildren(art.phoneBack({ team: v.team }));
        team.replaceChildren(art.badge({ team: v.team }), v.teamName);
      }
      count.textContent = `Round ${v.round} of ${v.rounds}`;
      const now = JSON.stringify([v.phase, v.round, v.role, v.yourMove, v.clue, v.phase === 'guess' && v.picks, v.scores, v.gain, v.winners]);
      if (now === key) return; // nothing to redraw: what is being typed or chosen stays
      key = now; refresh = null;
      const kids = v.yourMove && v.phase === 'clue' ? writeClue() : v.yourMove && v.phase === 'guess' ? pickWords()
        : v.phase === 'score' || v.phase === 'over' ? score() : wait();
      main.className = v.yourMove ? 'do-' + v.phase : 'rest';
      main.replaceChildren(...kids.filter(Boolean));
    },
    destroy() { clearInterval(watch); },
  };
}
