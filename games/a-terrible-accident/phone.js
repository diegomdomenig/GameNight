// A Terrible Accident: the private phone. Cream paper when you must decide, moonlight and a shut leather folder when you must not.
// Everything is drawn from the view; unsent choices live in L and are only dropped when the phase or the night changes.
import * as A from './art.js';

const DO = { deliver: 'Add a keg', strike: 'Strike a match', guard: 'Post a guard' };
const DID = { deliver: 'You added a keg to', strike: 'You struck a match at', guard: 'You posted a guard at' };
const PLAN = { deliver: 'Add a keg to', strike: 'Strike a match at', guard: 'Post a guard at' };
const OPEN_MS = 8000; // the folder shuts itself this long after the last touch
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const place = (n) => ['', '1st', '2nd', '3rd', '4th'][n];
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `\u2212${-n}` : '0');
const around = (w) => { const x = w % 6, y = Math.floor(w / 6), out = []; for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (a >= 0 && b >= 0 && a < 6 && b < 6) out.push(b * 6 + a); return out; };

export function mount(root, api) {
  const { h, token, you } = api;
  let people = api.players, view = null, L = {}, screen = null, busy = false, folderTimer = 0, papersEl = null, sheetEl = null, sheetDraw = null;
  const me = () => people[you], name = (s) => people[s].name, who = (s) => ({ seat: s, color: people[s].color, shape: people[s].shape });

  // ---------- small tools
  // Redraws a part only when what it shows has changed, so nothing is swapped under a finger and no choice is lost
  const fill = (el, key, make) => { const k = JSON.stringify(key); if (el.drawn === k) return el; el.drawn = k; el.replaceChildren(...[make()].flat(3).filter((x) => x != null && x !== false)); return el; };
  const btn = (cls, onclick, ...kids) => h('button' + cls, { type: 'button', onclick }, h('span.in', ...kids));
  const say = (b, text, on = true) => { fill(b.firstChild, text, () => (Array.isArray(text) ? [h('small', text[0]), text[1]] : text)); b.disabled = !on; };
  const person = (s, size = 18) => h('span.person', token(people[s], size), h('b', name(s)));
  // Names have up to 14 letters: big and wide if they fit, otherwise in the slimmer book type
  const fit = (text, px, max) => { const wide = px / (Math.max(4, text.length) * 0.76); return wide >= 14 ? { fontSize: Math.min(max, Math.floor(wide)) + 'px' } : { fontFamily: 'var(--body)', fontSize: Math.max(13, Math.min(17, Math.floor(px / (text.length * 0.6)))) + 'px' }; };
  async function act(action) {
    if (busy || !view) return { error: 'busy' };
    busy = true; root.classList.add('is-busy');
    try { return (await api.act({ ...action, night: view.night })) || {}; } finally { busy = false; root.classList.remove('is-busy'); }
  }

  const paper = h('div.back.back-paper', A.phoneBack()), night = h('div.back.back-night', A.phoneBack({ night: true })), holder = h('div.holder');
  root.append(night, paper, holder);
  // A double tap must not press what appears under the finger: a new screen, or the one behind a slip, is deaf for a moment
  let deaf = 0; const hush = () => { deaf = Date.now() + 450; };
  root.addEventListener('click', (e) => { if (Date.now() < deaf) { e.stopPropagation(); e.preventDefault(); } }, true);
  const top = () => (root.parentElement ? Math.max(0, root.parentElement.getBoundingClientRect().top) : 0) + 'px';

  // ---------- the map: 36 squares, live at dusk, still inside the papers
  function harbour(onTap) {
    const cells = Array.from({ length: 36 }, (_, w) => h(onTap ? 'button.sq' : 'div.sq', onTap ? { type: 'button', onclick: () => onTap(w) } : { role: 'img' }));
    return { el: h('div.map', cells), draw(squares, { sel = null, burn = [], watch = [], plus = null } = {}) {
      for (const q of squares) {
        const el = cells[q.w], o = { label: q.label, kegs: q.kegs, rubble: q.rubble, policy: q.policy ? q.policy.value : 0, isNew: !!(q.policy && q.policy.isNew), stash: q.stash, burn: burn.includes(q.w), selected: sel === q.w };
        el.classList.toggle('watch', watch.includes(q.w)); el.classList.toggle('dim', burn.length > 0 && !o.burn && !o.selected); el.classList.toggle('is-sel', o.selected);
        if (onTap) el.setAttribute('aria-pressed', o.selected);
        fill(el, [o, plus === q.w], () => { el.setAttribute('aria-label', `${q.label}, ${q.rubble ? 'rubble' : plural(q.kegs, 'keg')}${o.policy ? `, insured for ${o.policy}` : ''}${q.stash ? ', your stash' : ''}`); return [A.mapCell(o), plus === q.w && h('span.plus', A.plusOne({ w: 40 }))]; });
      }
    } };
  }

  // ---------- my papers
  const note = (kind, ...kids) => h('div.note', A.icon({ kind, w: 34 }), h('p', ...kids));
  const cards = (v, cls = '') => h('div.cards' + cls, v.policies.map((p) => A.policyCard({ label: p.label, value: p.value, kegs: v.squares[p.w].kegs, variant: p.w, state: p.isNew ? 'new' : 'live', title: `If ${p.label} burns: ${p.value} coins` })));
  // Once tonight's plans are carried out, tonight no longer counts
  const forNights = (v) => { const now = ['intro', 'dusk', 'dawn'].includes(v.phase), left = v.nights - v.night + (now ? 1 : 0); return !v.matches ? 'left' : left < 1 ? 'left over, and worthless' : now && left === 1 ? 'for tonight' : `for ${now ? plural(left, 'night') : plural(left, 'more night')}`; };
  const keep = (v) => h('div.keep',
    h('div.thing', A.chest({ state: v.stash.standing ? 'closed' : 'ash', ...who(you), w: 76 }), v.stash.standing
      ? h('p', h('em.good', 'Keep'), ' ', h('b.big', v.stash.label), h('br'), `standing: ${v.rules.stashValue} coins at the end`)
      : h('p', h('b', `Your stash is ash since night ${v.stash.burntOn}.`), ' Keep a straight face.')),
    h('div.thing', A.matchbox({ matches: v.matches, w: 70 }), h('p', h('b.big', v.matches), ` ${v.matches === 1 ? 'match' : 'matches'}`, h('br'), forNights(v))));
  const saw = (r, tonight) => {
    const seen = r.saw.map((x) => [person(x.seat), ` struck a match at ${x.label}. `]);
    return note('eye', `Your guard at ${r.label} saw `, seen.length ? h('span', 'this: ', seen) : 'nobody.', seen.length > 0 && tonight && h('i', 'True, but only you can see it. Tell them, or sell your silence.'));
  };
  const STATUS = { new: 'burnt tonight', held: 'kept quiet', filed: 'claimed, not paid yet', paid: 'paid', torn: 'torn up' };
  function papers(v) {
    const now = v.reports.filter((r) => r.night === v.night), old = v.reports.filter((r) => r.night !== v.night), done = v.phase === 'dusk' ? PLAN : DID;
    const o = v.order, live = v.claims.filter((c) => ['new', 'held', 'filed'].includes(c.status)), paid = v.claims.filter((c) => c.status === 'paid'), torn = v.claims.filter((c) => c.status === 'torn');
    const sent = Object.fromEntries((v.slips || []).filter((c) => c.filed != null).map((c) => [c.id, c])); // posted, but the envelopes are still shut
    const hideCoins = ['trial', 'final', 'stashes'].includes(v.phase);
    return [
      (o || now.length > 0 || v.vote != null) && h('section', h('h3', 'Tonight'),
        o && (o.act === 'home' ? note('home', 'You stay at home. Honestly.') : note(o.act, done[o.act], ' ', h('b.big', o.label))),
        now.map((r) => saw(r, true)), v.vote != null && note('vote', 'You voted for ', v.vote === 'nobody' ? h('b', 'nobody') : person(v.vote))),
      live.length > 0 && h('section', h('h3', 'Your claims'), live.map((c) => { const p = sent[c.id], worth = p && !p.filed ? p.hold : c.value; return h('div.claim', h('b.big', c.label), h('span', p ? (p.filed ? 'claimed, in the envelope' : 'kept quiet') : c.night === v.night && c.status === 'new' ? 'burnt tonight' : c.status === 'new' ? `burnt on night ${c.night}` : STATUS[c.status]), h('b.sum', worth < c.original && h('s', c.original), A.coin({ w: 26 }), worth)); }), live.some((c) => (sent[c.id] ? !sent[c.id].filed : c.status === 'held')) && !v.noVote && ['dusk', 'claims', 'hearing', 'verdict'].includes(v.phase) && h('p.small', 'Convicted? You lose these too.')),
      h('section', h('h3', 'Insured: burn, and get paid'), v.policies.length ? cards(v) : h('p', 'No insurance left. Nothing is left to insure.')),
      h('section', keep(v)),
      v.phase !== 'dusk' && (() => { const m = harbour(); m.draw(v.squares); return h('section', h('h3', 'The harbour now'), m.el); })(),
      h('section.sums', !hideCoins && h('p', A.coin({ w: 26 }), h('b' + (v.coins < 0 ? '.debt' : ''), signed(v.coins).replace('+', '')), v.coins < 0 ? ' coins. You owe people.' : v.coins === 1 ? ' coin' : ' coins'),
        paid.length > 0 && h('p', `Claims paid so far: ${paid.reduce((t, c) => t + c.value, 0)} (${list(paid.map((c) => c.label))})`), torn.length > 0 && h('p', `Torn up: ${list(torn.map((c) => c.label))}`)),
      old.length > 0 && h('section', h('h3', 'Earlier nights'), old.slice().reverse().map((r) => h('div.old', h('small', `Night ${r.night}`), saw(r, false)))),
    ];
  }
  const canOpen = (v) => !['intro', 'blast', 'trial', 'final', 'confession', 'stashes', 'result'].includes(v.phase) || (v.phase === 'intro' && v.ready);
  function shutLater() { clearTimeout(folderTimer); folderTimer = setTimeout(closePapers, OPEN_MS); const f = papersEl && papersEl.querySelector('.fuse'); if (f) f.replaceChildren(h('i.rope', h('b'))); }
  function openPapers() {
    if (papersEl || !view || !canOpen(view)) return;
    closeSheet();
    const body = h('div.inside');
    papersEl = h('div.papers', { style: { top: top(), '--leather': A.mix(me().color, A.C.ink, 0.34) }, onpointerdown: shutLater },
      h('div.leather', h('header', h('h2', 'My papers'), btn('.shut', closePapers, 'Shut')), h('div.fuse', { 'aria-hidden': 'true' }), body));
    body.addEventListener('scroll', shutLater, { passive: true });
    papersEl.body = body; root.append(papersEl); hush(); holder.inert = true; drawPapers(); shutLater();
  }
  const drawPapers = () => { if (papersEl) fill(papersEl.body, [view.phase, view.slips, view.order, view.vote, view.reports, view.policies, view.stash, view.claims, view.coins, view.matches, view.squares.map((q) => [q.kegs, q.rubble])], () => papers(view)); };
  function closePapers() { clearTimeout(folderTimer); if (!papersEl) return; hush(); papersEl.remove(); papersEl = null; holder.inert = !!sheetEl; }

  // ---------- a slip of paper from below, for the two things that cannot be taken back
  function openSheet(draw) { closePapers(); closeSheet(); sheetDraw = draw; sheetEl = h('div.veil2', { style: { top: top() }, onclick: (e) => { if (e.target === sheetEl) closeSheet(); } }, h('div.slipup', { role: 'dialog' })); root.append(sheetEl); holder.inert = true; const el = sheetEl; el.inert = true; setTimeout(() => { el.inert = false; }, 450); draw(el.firstChild, view); } // the pause: a double tap on the envelope must not post it
  function closeSheet() { if (sheetEl) { sheetEl.remove(); hush(); } sheetEl = null; sheetDraw = null; holder.inert = !!papersEl; }

  function giftSheet() {
    L.gift = L.gift || { to: null, amount: 1 };
    openSheet((el, v) => {
      if (!v.giftsOpen) return closeSheet();
      const g = L.gift, others = [0, 1, 2, 3].filter((s) => s !== you), again = () => sheetDraw && sheetDraw(sheetEl.firstChild, view);
      g.amount = Math.max(1, Math.min(g.amount, v.giftMax));
      fill(el, [g, v.giftMax, v.coins], () => v.giftMax < 1 ? [h('h2', v.coins > 0 ? 'Enough generosity for one night.' : 'You cannot afford friends.'), h('p', v.coins > 0 ? `${v.rules.giftMax} coins a night is the limit. You gave them all.` : v.coins < 0 ? `You owe ${-v.coins}.` : 'You have no coins to give.'), btn('.go', closeSheet, 'Back')] : [
        h('h2', g.to == null ? 'Who gets your coins?' : 'How many coins?'), h('p', `You have ${plural(v.coins, 'coin')}. Tonight you may give away ${v.giftMax}.`),
        h('div.faces', others.map((s) => h('button.face' + (g.to === s ? '.on' : ''), { type: 'button', 'aria-pressed': String(g.to === s), onclick: () => { g.to = s; again(); } }, A.portrait({ ...who(s), w: 72 }), h('span.corner', token(people[s], 20)), h('span.nm', { style: fit(name(s), 96, 18) }, name(s))))),
        h('div.amounts', Array.from({ length: v.rules.giftMax }, (_, i) => i + 1).map((n) => h('button.amount' + (g.amount === n ? '.on' : ''), { type: 'button', disabled: n > v.giftMax, 'aria-label': plural(n, 'coin'), 'aria-pressed': String(g.amount === n), onclick: () => { g.amount = n; again(); } }, A.coin({ value: n, w: 48 })))),
        h('p.small', 'Everyone will see. No taking it back.'),
        h('div.pair', btn('.plain', closeSheet, 'Keep them'), h('button.go', { type: 'button', disabled: g.to == null, onclick: async () => { const { to, amount } = g, r = await act({ type: 'gift', to, amount }); if (!r.error) { L.gift = null; closeSheet(); api.toast(`You gave ${name(to)} ${plural(amount, 'coin')}. How generous.`); } } }, h('span.in', g.to == null ? 'Give' : `Give ${plural(g.amount, 'coin')}`)))]);
    });
  }
  function postSheet() {
    openSheet((el, v) => {
      if (v.phase !== 'claims' || v.sealed) return closeSheet();
      const real = v.slips.filter((c) => !c.blank), file = real.filter((c) => !L.quiet[c.id]), hush = real.filter((c) => L.quiet[c.id]);
      const line = (a, k) => (a.length ? `${list(a.map((c) => c.label))}: ${plural(a.reduce((t, c) => t + c[k], 0), 'coin')}` : 'Nothing');
      fill(el, [file.map((c) => c.id), hush.map((c) => c.id)], () => [h('h2', 'Post it? There is no taking it back.'),
        h('dl.sums2', h('dt', 'Everyone will see'), h('dd', line(file, 'file')), h('dt', 'Only you will know'), h('dd', line(hush, 'hold'))), h('p.small', v.noVote ? 'There is no vote tonight, so everything you claim now is paid.' : 'If you are convicted tonight, you lose all of this.'),
        h('div.pair', btn('.plain', closeSheet, 'Not yet'), btn('.go', async () => { const r = await act({ type: 'claims', file: file.map((c) => c.id) }); if (!r.error) closeSheet(); }, 'Post it'))]);
    });
  }

  // ---------- screens. Each is built once and returns {el, night?, draw(view)}
  const tool = (kind, label, onclick) => h('button.tool', { type: 'button', onclick, 'aria-label': label }, A.icon({ kind, w: 30 }), h('span', label));
  const folderBtn = () => h('button.folder', { type: 'button', onclick: openPapers }, h('span.tab', 'Open my papers'), A.folder({ ...who(you), name: name(you) }));

  // Nothing to decide: a picture, one sentence, perhaps a button, and the shut folder
  const COVERS = {
    intro: { art: () => A.vignette({ kind: 'home', ...who(you) }), title: 'Fold them away. Trust nobody.', line: 'Now look at the table. It begins when everyone has read theirs.' },
    dusk: { art: () => A.vignette({ kind: 'sealed', ...who(you) }), title: 'Sealed. Look innocent.', line: 'The table only counts the plans. Yours is in your papers.' },
    blast: { art: () => A.vignette({ kind: 'eyes' }), title: 'Eyes on the harbour.', line: 'Look up at the table. Act surprised.' },
    quiet: { art: () => A.newspaper({ headline: 'READ THE BIG ONE.', sub: 'This copy is for wrapping fish.', picture: 'cat' }), cls: 'news', title: 'Nothing burnt.', line: 'Look at the table. Your papers may have news.' },
    claims: { art: () => A.vignette({ kind: 'posted' }), title: 'Posted. Sigh wearily.', line: 'What you claimed is in your papers.' },
    envelopes: { art: () => h('div.fan', [-13, -4, 5, 14].map((r, i) => h('span', { style: { transform: `rotate(${r}deg)` } }, A.envelope({ state: 'sealed', ...who(i) })))), title: 'Watch their faces.', line: 'The envelopes open on the table, one by one.' },
    hearing: { art: () => A.inspector(), cls: 'inspector', title: 'Talk. Lie. Blame somebody.', line: '' },
    verdict: { art: () => A.vignette({ kind: 'voted', colors: people.map((p) => p.color) }), title: 'Voted. Avoid eye contact.', line: 'The ballots open on the table when all four are in.' },
    trial: { art: () => A.gavel(), title: 'Look up. Justice is happening.', line: 'Or something like it.' },
    payout: { art: () => A.coinHeap({ coins: 40 }), cls: 'heap', title: 'Counting coins.', line: 'Look at the table. The insurance pays, through its teeth.' },
    dawn: { art: () => A.vignette({ kind: 'home', ...who(you) }), title: 'Good morning. Check your papers.', line: 'If your insurance burnt, the firm has sent you more. We have no idea why.' },
    final: { art: () => A.drawer({ state: 'open' }), title: 'The last night is over. So are the secrets.', line: 'Look up at the table.' },
    confession: { art: () => A.vignette({ kind: 'finale' }), title: 'Look up. The harbour is talking.', line: 'It saw everything. Everything.' },
    stashes: { art: () => A.chest({ state: 'closed', ...who(you) }), title: 'Fingers crossed.', line: 'Now the table pays for clever crimes, and opens four secret stashes.' },
  };
  function cover(phase) {
    const c = COVERS[phase] || COVERS.blast, line = h('p.line', c.line), row = h('div.row'), foot = h('div.foot');
    const el = h('div.cover', h('div.words', h('h1', c.title), line), h('div.art' + (c.cls ? '.' + c.cls : ''), c.art()), row, foot);
    return { el, night: true, draw(v) {
      const gifts = v.giftsOpen && ['dusk', 'hearing'].includes(phase);
      if (phase === 'hearing') { if (L.ready !== v.ready) hush(); if (L.ready && !v.ready && !L.unready) L.more = true; if (v.ready) L.more = false; L.unready = false; L.ready = v.ready;
        fill(line, [v.ready, L.more], () => (v.ready ? 'Ready. Keep staring at them.' : L.more ? 'More time was asked for. Tap again when you are ready.' : 'Who struck a match tonight? The clues are on the table. You vote when all four are ready, or when time is up.')); }
      fill(row, [gifts, v.ready], () => [
        phase === 'hearing' && (v.ready ? btn('.plain', () => { L.unready = true; act({ type: 'ready', on: false }); }, 'Not ready after all') : btn('.go', () => act({ type: 'ready' }), 'Ready to vote')),
        (phase === 'verdict' || (phase === 'dusk' && !v.stayHome)) && btn('.plain', () => act({ type: 'undo' }), 'Change my mind'), gifts && btn('.plain', giftSheet, 'Give coins')]);
      row.hidden = !row.childNodes.length;
      fill(foot, canOpen(v), () => canOpen(v) && folderBtn()); foot.hidden = !canOpen(v); el.classList.toggle('bare', !canOpen(v));
    } };
  }

  function intro() {
    const body = h('div.first');
    return { el: h('div.sheetful', h('div.words', h('h1', 'These are your secrets. Read them.')), body, btn('.go', () => act({ type: 'ready' }), 'I have read them')), draw(v) {
      fill(body, [v.policies, v.stash, v.rules.getAway], () => [h('section', h('h3', 'Insured. If one burns, you get its coins.'), cards(v)), h('section', h('h3', 'Your stash, and your matches'), keep(v), h('p', `Every match you get away with pays ${v.rules.getAway} coins at the end.`))]);
    } };
  }

  function dusk() {
    const title = h('h1'), m = harbour((w) => { L.sel = w; const no = view.squares[w].no; if (L.act && no[L.act]) L.act = null; again(); }), text = h('div.preview'), acts = h('div.acts'), seal = btn('.go.seal', () => L.sel != null && L.act && act({ type: 'order', act: L.act, w: L.sel }), ''), tools = h('div.tools'), under = h('div.under', text, acts, seal);
    const again = () => draw(view);
    function draw(v) {
      const q = L.sel == null ? null : v.squares[L.sel], b = q && q.match, burning = q && b && (!L.act || L.act === 'strike');
      title.classList.toggle('ask', !q); title.textContent = !q ? 'Your secret plan:\ntap a warehouse' : !L.act ? `What about ${q.label}?` : `${PLAN[L.act]} ${q.label}?`;
      fill(tools, v.giftsOpen, () => [v.giftsOpen && tool('give', 'Give', giftSheet), tool('papers', 'Papers', openPapers)]);
      m.draw(v.squares, { sel: L.sel, burn: burning ? b.burns : [], watch: q && L.act === 'guard' ? around(L.sel).filter((w) => !v.squares[w].rubble) : [], plus: L.act === 'deliver' ? L.sel : null });
      const fresh = v.policies.filter((p) => p.isNew);
      fill(text, [L.sel, L.act, v.squares.map((x) => x.kegs), v.night, v.matches, v.stash], () => {
        if (!q) return [
          h('p.key', A.icon({ kind: 'policy', w: 26 }), h('span', h('b', 'Gold: insured.'), ' If it burns, you get the coins.')),
          v.stash.standing ? h('p.key', A.icon({ kind: 'stash', w: 26 }), h('span', h('b', `Green: your stash, ${v.stash.label}.`), ` Keep it standing for ${v.rules.stashValue} coins.`)) : h('p.key', A.icon({ kind: 'ash', w: 26 }), h('span', h('b', 'Your stash is ash.'), ' Keep a straight face.')),
          v.newTonight ? h('p.key', A.icon({ kind: 'guard', w: 26 }), h('span', h('b', 'New tonight:'), ' guards, and gifts of coins.')) : v.night === v.nights ? h('p.key', A.icon({ kind: 'strike', w: 26 }), h('span', h('b', 'The last night.'), ' Leftover matches are worthless.')) : h('p.key', A.icon({ kind: 'strike', w: 26 }), h('span', h('b', `${plural(v.matches, 'match', 'matches')} left.`), v.matches ? ` Each one you get away with pays ${v.rules.getAway} at the end.` : ' You are officially harmless.')),
          (v.newTonight || v.night === v.nights) && h('p.key.roomy', A.icon({ kind: 'strike', w: 26 }), h('span', h('b', `${plural(v.matches, 'match', 'matches')} left.`), v.matches ? ` Get away with it: ${v.rules.getAway} coins at the end.` : ' You are officially harmless.')),
          fresh.length > 0 && h('p.key', A.icon({ kind: 'papers', w: 26 }), h('span', h('b', 'New insurance: '), fresh.map((p) => `${p.label}, ${p.value} coins`).join('; ')))];
        if (L.act === 'deliver') return [h('p.lead', `${q.label} will hold ${plural(q.kegs + 1, 'keg')}.`), h('p', q.kegs + 2 >= v.rules.burstAt ? 'Then it is full. One more keg tonight, or from a blast, and it blows up without a match.' : 'More kegs, bigger trouble. Nobody sees who brought it.')];
        if (L.act === 'guard') return [h('p.lead', `${q.label} cannot blow up tonight.`), h('p', `Only you will know who strikes inside the dotted line.${v.night < v.nights ? ' Tomorrow he must move.' : ''}`)];
        if (q.rubble) return [h('p.lead', `${q.label} is only rubble.`), h('p', 'Tap a warehouse that is still standing.')];
        if (!b) return [h('p.lead', `${q.label} is empty.`), h('p', 'A match does nothing here. It needs a keg.')];
        const labels = b.burns.map((w) => v.squares[w].label);
        return [h('p.lead', `A match burns ${b.burns.length}: ${labels.length < 7 ? labels.join(' ') : labels.slice(0, 5).join(' ') + ' and more'}`),
          h('p.gain', b.coins ? h('b', A.coin({ w: 22 }), `${plural(b.coins, 'coin')} for you`) : h('span', 'Nothing in it for you.'), b.stash ? h('b.bad', 'STASH BURNS TOO') : v.stash.standing && h('span', 'Your stash: safe')), h('p.small', L.act === 'strike' ? `Other matches can change this. Get away with it: +${v.rules.getAway} coins.` : "Other people's kegs, guards and matches can change this.")];
      });
      under.classList.toggle('idle', !q || q.rubble); acts.hidden = seal.hidden = !q || q.rubble;
      if (q) fill(acts, [q.no, L.act, v.matches], () => Object.keys(DO).map((k) => h('button.act' + (L.act === k ? '.on' : ''), { type: 'button', disabled: !!q.no[k], 'aria-pressed': String(L.act === k), onclick: () => { L.act = k; again(); } }, A.icon({ kind: k, w: 30 }), h('span', q.no[k] ? h('small', q.no[k]) : [h('b', DO[k]), k === 'strike' && h('small', `${v.matches} left`)]))));
      if (q) say(seal, L.act ? [`${PLAN[L.act]} ${q.label}`, 'Seal it'] : 'Now choose what to do here', !!L.act);
    }
    return { el: h('div.sheetful.dusk', h('header', title, tools), m.el, under), draw };
  }

  function stayHome() {
    return { el: h('div.sheetful.home', h('div.words', h('h1', 'Nothing left for you to do tonight.'), h('p.line', 'No warehouse will have you. Go to bed.')), h('div.art', A.vignette({ kind: 'home', ...who(you) })), btn('.go', () => act({ type: 'order', act: 'home' }), 'Stay home')), draw() {} };
  }

  function claims() {
    const rows = h('div.slips'), count = h('p.small.count'), seal = h('button.go.env', { type: 'button', onclick: postSheet }, h('span.in'));
    const el = h('div.sheetful.claims', h('header', h('div', h('h1', 'Claim it now, or keep quiet?')), h('div.tools', tool('papers', 'Papers', openPapers))), h('p.line', 'Claims pay in full, but everyone sees them. Quiet ones stay secret and lose 2 coins.'), rows, count, seal);
    function draw(v) {
      el.querySelector('h1').textContent = v.noVote ? 'No match, no vote. Claim it all?' : 'Claim it now, or keep quiet?';
      el.children[1].textContent = v.noVote ? `An accident! Every claim made now is paid. Quiet ones still lose ${v.rules.holdCost} coins.` : `Claims pay in full, but everyone sees them. Quiet ones stay secret and lose ${v.rules.holdCost} coins.`;
      if (rows.childNodes.length !== v.slips.length) rows.replaceChildren(...v.slips.map(() => h('div.slip')));
      v.slips.forEach((c, i) => fill(rows.children[i], [c.id, c.file, !!L.quiet[c.id]], () => {
        const quiet = !!L.quiet[c.id], pick = (on) => () => { L.quiet[c.id] = on; draw(view); };
        const half = (on, cls, word, sub, click) => h('button.half' + cls + (on ? '.on' : ''), { type: 'button', 'aria-pressed': String(on), onclick: click }, h('b', word), h('small', sub));
        return [h('p', c.blank ? h('i', c.line) : [h('b', c.label), c.night === v.night ? ' burnt tonight' : ` burnt on night ${c.night}`]),
          h('div.switch', half(!quiet, '.now', 'Claim now', c.blank ? 'no coins' : plural(c.file, 'coin'), pick(false)), half(quiet, '.hush', 'Keep quiet', c.blank ? 'no coins' : `${plural(c.hold, 'coin')} ${v.night === v.nights ? 'at the end' : 'later'}`, pick(true)))];
      }));
      count.textContent = v.slips.length > 4 || rows.scrollHeight > rows.clientHeight + 12 ? `${v.slips.length} forms: slide the pile to see them all.` : 'Blank forms do nothing. Tap them anyway.';
      fill(seal.firstChild, v.awake, () => [A.envelope({ state: v.awake ? 'open' : 'plain', slip: false, w: 58 }), v.awake ? 'Seal the envelope' : h('span', 'The ink is drying', h('small', 'Read your papers first'))]); seal.disabled = !v.awake;
    }
    return { el, draw };
  }

  function verdict() {
    const faces = h('div.faces.vote'), seal = btn('.go', () => L.vote != null && act({ type: 'vote', for: L.vote }), ''), others = [0, 1, 2, 3].filter((s) => s !== you);
    const choose = (x) => () => { L.vote = x; draw(view); };
    function draw(v) {
      fill(faces, L.vote, () => [others.map((s) => h('button.face' + (L.vote === s ? '.on' : ''), { type: 'button', 'aria-pressed': String(L.vote === s), onclick: choose(s) }, h('span.pic', A.merchant({ ...who(s), mood: L.vote === s ? 'shocked' : 'calm', shape: false })), h('span.corner', token(people[s], 24)), h('span.nm', { style: fit(name(s), 96, 21) }, name(s)), L.vote === s && h('span.mark', A.stamp({ text: 'ACCUSED' })))),
        h('button.none' + (L.vote === 'nobody' ? '.on' : ''), { type: 'button', 'aria-pressed': String(L.vote === 'nobody'), onclick: choose('nobody') }, h('span.pic', A.nobody()), h('span', h('b', 'Nobody'), h('small', 'I am not sure')))]);
      say(seal, L.vote == null ? 'Choose one' : [L.vote === 'nobody' ? 'Accuse nobody' : `Accuse ${name(L.vote)}`, 'Seal my vote'], L.vote != null);
    }
    const el = h('div.sheetful.verdict', h('header', h('h1', 'Who struck a match tonight?'), h('div.tools', tool('papers', 'Papers', openPapers))), faces, h('p.rule'), seal);
    return { el, draw(v) { fill(el.querySelector('.rule'), v.rules.fine, () => [h('b', 'Right:'), ` they pay you ${v.rules.fine}. `, h('b', 'Wrong:'), ` you pay them ${v.rules.fine}. Only if they go on trial, which takes two votes.`]); draw(v); } };
  }

  function result() {
    const el = h('div.sheetful.result');
    return { el, draw(v) {
      const r = v.result, b = r.books, tie = r.won && r.winners.length > 1;
      fill(el, r, () => [h('div.top', h('div.pic', A.merchantFull({ ...who(you), mood: r.won ? 'smug' : r.place === 4 ? 'sad' : 'shifty' })), h('div', h('h1', r.won ? (tie ? 'You share the win.' : 'You win. Very respectable.') : `You finished ${place(r.place)}.`), h('p.coins' + (r.coins < 0 ? '.debt' : ''), A.coin({ w: 44 }), signed(r.coins).replace('+', '')))),
        h('dl.books', [['Start', b.start], ['Claims paid', b.claims], ['Gifts', b.gifts], ['Fines', b.fines], ['Got away with it', b.getAway], ['Stash', b.stash]].map(([k, x], i) => [h('dt', k), h('dd' + (x < 0 ? '.debt' : ''), i ? signed(x) : x)]), h('dt.total', 'Total'), h('dd.total', signed(r.coins).replace('+', ''))),
        h('p', r.struck ? `You struck ${plural(r.struck, 'match', 'matches')} and got away with ${r.unpunished === r.struck ? (r.struck === 1 ? 'it' : 'all of them') : r.unpunished || 'none'}.` : 'You never struck a match. Astonishing.', r.wrongful > 0 && ` Put on trial while innocent: ${r.wrongful === 1 ? 'once' : r.wrongful + ' times'}.`)]);
    } };
  }

  // ---------- which screen
  const BUILD = { intro, dusk, stayHome, claims, verdict, result };
  function pick(v) {
    if (v.phase === 'intro') return v.ready ? 'cover' : 'intro';
    if (v.phase === 'dusk') return v.sealed ? 'cover' : v.stayHome ? 'stayHome' : 'dusk';
    if (v.phase === 'claims' || v.phase === 'verdict') return v.sealed ? 'cover' : v.phase;
    return v.phase === 'result' ? 'result' : 'cover';
  }
  function render(v, info) {
    people = (info && info.players) || api.players;
    const at = v.phase + v.night;
    if (L.at !== at) { closePapers(); closeSheet(); L = { at, sel: null, act: null, quiet: {}, vote: null, gift: null }; }
    view = v;
    if (v.phase === 'dusk' && v.order && v.order.w != null) { L.sel = v.order.w; L.act = v.order.act; } // so that a change of mind starts from the old plan
    if (v.phase === 'verdict' && v.vote != null) L.vote = v.vote;
    const kind = pick(v), id = kind + v.phase;
    if (!screen || screen.id !== id) {
      if (papersEl) closePapers(); if (sheetEl) closeSheet();
      screen = kind === 'cover' ? cover(v.phase) : BUILD[kind](); screen.id = id;
      root.classList.toggle('at-night', !!screen.night); holder.replaceChildren(screen.el); hush();
      if (root.parentElement) root.parentElement.scrollTop = 0;
    }
    screen.draw(v); drawPapers(); if (sheetDraw) sheetDraw(sheetEl.firstChild, v);
  }
  return { render, destroy() { clearTimeout(folderTimer); } };
}
