// The Last Dumpling, the private phone: one question, one tap.
import { brushText, bowl, dumpling, hand, phoneBackground, steamer } from './art.js';

export function mount(root, api) {
  const { h, token, players, you, act, sound } = api, me = players[you];
  const page = h('div.page'), left = h('span'), right = h('span');
  const scene = h('div.scene', phoneBackground());
  root.replaceChildren(scene, h('div.top', left, right), page);
  const brush = (cls, text, o) => h('div.brush.' + cls, brushText(text, o));
  const name = (seat) => h('span.name', token(players[seat], 28), h('b', players[seat].name));
  let key = '', update = null;
  let pick = null, pickRound = 0; // the cook's number, not sent yet
  let sent = null; // a grab on its way to the table

  const screens = {
    // the cook peeks and announces
    cook(v) {
      if (pickRound !== v.round) { pick = null; pickRound = v.round; }
      const go = h('button.go', { onclick: () => { if (pick != null) { sound('thud'); act({ type: 'claim', number: pick }); } } });
      const nums = []; for (let n = v.min; n <= v.max; n++) nums.push(h('button.num', { 'aria-label': String(n), onclick: () => { pick = n; sound('tap'); update(); } }, brushText(n, { fill: '#1b1a24', edge: null, weight: 17 })));
      page.replaceChildren(brush('title', 'You are the cook'),
        h('div.secret', h('div.pot', steamer({ state: 'peek' })), h('div.truth', h('span', 'There are'), brush('big', String(v.truth), { fill: '#ffd987' }), h('span', 'Only you know'))),
        h('p.ask', 'What do you tell the others?', h('small', 'You may lie.')),
        h('div.nums', nums), go);
      update = () => {
        nums.forEach((b, i) => b.setAttribute('aria-pressed', String(v.min + i === pick)));
        go.disabled = pick == null;
        go.replaceChildren(pick == null ? h('span', 'Tap a number') : brushText(`Say ${pick}!`, { fill: '#fbeccb' }));
      };
    },
    wait(v) {
      page.replaceChildren(h('p.who', name(v.cook), h('span', 'is peeking under the lid')), h('div.pot.large', steamer({ state: 'peek' })), h('p.say', 'Listen closely. It may be a lie.'));
    },
    grab(v) {
      const said = h('div.said', v.youCook ? h('span.name', 'You said') : h('span.name', token(players[v.cook], 28), h('b', `${players[v.cook].name} says`)), brush('claim', String(v.claim)),
        v.youCook && h('span.really', 'Really', brush('claim', String(v.truth), { fill: '#ffd987' })));
      const rows = []; for (let n = 1; n <= v.most; n++) rows.push(h('button.row', { 'aria-label': `Grab ${n}`, onclick: async () => {
        sent = n; sound('thud'); update();
        const r = await act({ type: 'grab', number: n });
        if (r && r.error && sent === n) { sent = null; update(); }
      } }, h('span.n', brushText(n, { fill: '#1b1a24', edge: null, weight: 17 })), h('span.d', Array.from({ length: n }, (_, i) => dumpling({ variant: (n * 2 + i) % 12 })))));
      const note = h('p.note');
      page.replaceChildren(said, brush('title', 'How many do you grab?'), note, h('div.rows', rows));
      update = (w) => {
        if (w) { v = w; if (v.mine === sent) sent = null; }
        const now = sent ?? v.mine;
        rows.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === now)));
        page.classList.toggle('chosen', now != null);
        note.textContent = now == null ? 'Tap one. Nobody sees it yet.' : 'You can still change it.';
      };
    },
    look(v) {
      page.replaceChildren(brush('title', 'Look at the table!'), h('p.say', `You grabbed ${v.mine}.`), h('div.fist', hand({ variant: you, state: 'show', count: v.mine, color: me.color })));
    },
    eat(v) {
      page.replaceChildren(brush('title', v.ate ? `You ate ${v.ate}!` : 'Too greedy!'),
        h('p.say', v.ate ? (v.enough ? 'There was enough for everybody.' : 'Too few, but you were not the greediest.') : `You grabbed ${v.mine} and get nothing.`),
        h('div.bowl', bowl({ count: v.ate, color: me.color, variant: you })), h('p.say.soft', 'Look at the table'));
    },
    end(v) {
      page.replaceChildren(h('p.say', `In ${v.rounds} rounds you ate`), brush('big', String(v.score), { fill: '#ffd987' }), h('p.say', v.score === 1 ? 'dumpling' : 'dumplings'), h('div.bowl', bowl({ count: Math.min(5, v.score), color: me.color, variant: you })));
    },
  };

  return {
    render(v) {
      left.textContent = `Round ${v.round} of ${v.rounds}`; right.textContent = `Total eaten: ${v.score}`;
      const kind = v.phase === 'claim' ? (v.youCook ? 'cook' : 'wait') : v.phase === 'hands' || v.phase === 'lid' ? 'look' : v.phase;
      const next = `${kind} ${v.round}`;
      if (next !== key) { key = next; sent = null; update = null; root.dataset.screen = kind; page.className = 'page is-' + kind; screens[kind](v); }
      if (update) update(v);
    },
    destroy() { root.replaceChildren(); },
  };
}
