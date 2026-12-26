'use strict';
// Follow My Lantern. One rule: one word leads your partner to your team's three words.
const ROUNDS = 8, WORDS = 12, OWN = 3;
const T = { clue: 90000, guess: 60000, show: 6500, score: 7000 };
const TEAMS = [{ name: 'Moths', seats: [0, 2] }, { name: 'Hedgehogs', seats: [1, 3] }];

let loaded = null;
function dictionary() {
  if (!loaded) {
    const byWord = new Map();
    for (const e of require('./words.js')) if (!byWord.has(e.w)) byWord.set(e.w, e.t.map((x) => x.toLowerCase()));
    loaded = byWord;
  }
  return loaded;
}

const teamOf = (seat) => seat % 2;
const giverOf = (s, team) => TEAMS[team].seats[s.round % 2 ? 0 : 1];
const guesserOf = (s, team) => TEAMS[team].seats[s.round % 2 ? 1 : 0];
const bare = (w) => w.normalize('NFD').toLowerCase().replace(/[^\p{L}]/gu, '');

// A clue as it will be shown, or why it is refused
function checkClue(raw, words) {
  if (typeof raw !== 'string' || raw.length > 200) return { no: 'Write one word.' };
  const word = raw.normalize('NFC').trim().replace(/[\u2018\u2019]/g, "'").toLowerCase().normalize('NFC');
  if (/\s/.test(word)) return { no: 'Only one word, without spaces.' };
  if (word.length < 2) return { no: 'Your word needs at least 2 letters.' };
  if (word.length > 16) return { no: 'Your word can have 16 letters at most.' };
  if (!/^[\p{L}\p{M}'-]+$/u.test(word)) return { no: 'Only letters, a hyphen or an apostrophe.' };
  const a = bare(word);
  if (a.length < 2) return { no: 'Your word needs at least 2 letters.' };
  for (const w of words) {
    const b = bare(w);
    if (a === b || (b.length >= 4 && a.includes(b)) || (a.length >= 4 && b.includes(a))) return { no: `Too close to "${w}". Try another.` };
  }
  return { word };
}

function startRound(s, ctx) {
  s.round++;
  s.phase = 'clue'; s.turn = null;
  s.words = s.deck.splice(0, WORDS);
  s.owners = ctx.rng.shuffle(s.words.map((_, i) => (i < OWN ? 0 : i < 2 * OWN ? 1 : null)));
  s.clues = [null, null]; s.picks = [null, null]; s.gain = null;
  ctx.timer(T.clue, 'clue');
  ctx.emit('round', { round: s.round });
}
function toGuess(s, ctx) {
  if (!s.clues[0] && !s.clues[1]) return toScore(s, ctx);
  s.phase = 'guess';
  ctx.timer(T.guess, 'guess');
  ctx.emit('clues', {});
}
function toShow(s, team, ctx) {
  while (team < 2 && !s.picks[team]) team++;
  if (team > 1) return toScore(s, ctx);
  s.phase = 'show'; s.turn = team;
  ctx.timer(T.show, 'show');
  ctx.emit('show', { team });
}
function toScore(s, ctx) {
  s.phase = 'score'; s.turn = null; s.gain = [0, 0];
  for (const picks of s.picks) for (const i of picks || []) if (s.owners[i] !== null) s.gain[s.owners[i]]++;
  s.gain.forEach((n, t) => { s.scores[t] += n; });
  ctx.timer(T.score, 'score');
  ctx.emit('score', { gain: s.gain });
}
function finish(s, ctx) {
  const [a, b] = s.scores;
  s.phase = 'over'; s.winners = a === b ? [0, 1] : a > b ? [0] : [1];
  ctx.clearTimer();
  ctx.emit('over', { winners: s.winners });
}

function waiting(s) {
  if (s.phase === 'clue') return [0, 1].filter((t) => !s.clues[t]).map((t) => giverOf(s, t));
  if (s.phase === 'guess') return [0, 1].filter((t) => s.clues[t] && !s.picks[t]).map((t) => guesserOf(s, t));
  return [];
}
// Has this team's choice of words been lit yet?
const lit = (s, team) => s.phase === 'score' || s.phase === 'over' || (s.phase === 'show' && team <= s.turn);

module.exports = {
  ROUNDS, WORDS, OWN, checkClue,

  init(ctx) {
    const s = { phase: 'clue', round: 0, scores: [0, 0], winners: null, deck: ctx.rng.shuffle([...dictionary().keys()]).slice(0, ROUNDS * WORDS) };
    if (s.deck.length < ROUNDS * WORDS) throw new Error('words.js needs at least ' + ROUNDS * WORDS + ' different words');
    startRound(s, ctx);
    return s;
  },

  action(s, seat, a, ctx) {
    if (![0, 1, 2, 3].includes(seat)) return 'Please use your phone.';
    if (!a || typeof a !== 'object') return 'That was not a valid move.';
    const team = teamOf(seat);
    if (a.type === 'clue') {
      if (s.phase !== 'clue') return 'It is not time for a clue.';
      if (giverOf(s, team) !== seat) return 'Your partner holds the lantern this round.';
      if (s.clues[team]) return 'Your word is already sent.';
      const c = checkClue(a.word, s.words);
      if (c.no) return c.no;
      s.clues[team] = c.word;
      if (!waiting(s).length) toGuess(s, ctx);
      return;
    }
    if (a.type === 'pick') {
      if (s.phase !== 'guess') return 'It is not time to pick.';
      if (guesserOf(s, team) !== seat) return 'Your partner picks this round.';
      if (!s.clues[team]) return 'Your team has no clue this round.';
      if (s.picks[team]) return 'Your words are already sent.';
      const p = a.picks;
      if (!Array.isArray(p) || p.length !== OWN || !p.every((i) => Number.isInteger(i) && i >= 0 && i < WORDS) || new Set(p).size !== OWN) return 'Pick exactly three different words.';
      s.picks[team] = p.slice();
      if (!waiting(s).length) toShow(s, 0, ctx);
      return;
    }
    return 'That was not a valid move.';
  },

  timeout(s, name, ctx) {
    if (name !== s.phase) return;
    if (name === 'clue') toGuess(s, ctx);
    else if (name === 'guess') toShow(s, 0, ctx);
    else if (name === 'show') toShow(s, s.turn + 1, ctx);
    else if (name === 'score') { if (s.round >= ROUNDS) finish(s, ctx); else startRound(s, ctx); }
  },

  table(s) {
    const all = s.phase === 'score' || s.phase === 'over', open = s.phase !== 'clue';
    const picks = [0, 1].map((t) => (lit(s, t) ? s.picks[t] : null));
    let owners = null;
    if (all) owners = s.owners;
    else if (s.phase === 'show') owners = s.owners.map((o, i) => (picks.some((p) => p && p.includes(i)) ? o : 'dark'));
    return {
      phase: s.phase, waiting: waiting(s), round: s.round, rounds: ROUNDS, words: s.words,
      teams: TEAMS.map((t, i) => ({
        name: t.name, seats: t.seats, giver: giverOf(s, i), guesser: guesserOf(s, i), score: s.scores[i],
        clue: open ? s.clues[i] : null,
        ready: s.phase === 'clue' ? !!s.clues[i] : s.phase === 'guess' ? !!s.picks[i] : false,
      })),
      turn: s.turn, picks, owners, gain: s.gain, winners: s.winners,
    };
  },

  phone(s, seat) {
    const team = teamOf(seat), giver = giverOf(s, team) === seat;
    const secret = giver && (s.phase === 'clue' || s.phase === 'guess');
    const mine = (t) => s.owners.flatMap((o, i) => (o === t ? [i] : []));
    return {
      phase: s.phase, yourMove: waiting(s).includes(seat), round: s.round, rounds: ROUNDS,
      team, teamName: TEAMS[team].name, partner: (seat + 2) % 4, role: giver ? 'giver' : 'guesser', words: s.words,
      own: secret ? mine(team) : null, rivals: secret ? mine(1 - team) : null,
      clue: giver || s.phase !== 'clue' ? s.clues[team] : null,
      picks: lit(s, team) || !giver ? s.picks[team] : null,
      scores: s.scores, gain: s.gain, winners: s.winners,
    };
  },

  over(s) {
    if (s.phase !== 'over') return null;
    const [a, b] = s.scores;
    if (a === b) return { headline: 'A tie: all four win', detail: `${a} points each.`, winners: [0, 1, 2, 3] };
    const t = s.winners[0];
    return { headline: `The ${TEAMS[t].name} win`, detail: `${Math.max(a, b)} points to ${Math.min(a, b)}.`, winners: TEAMS[t].seats.slice() };
  },

  // The robots know only what their phone shows, plus the word associations.
  bot(v, seat, rng) {
    if (!v.yourMove) return null;
    const ties = (w) => dictionary().get(w) || [];
    if (v.role === 'giver') {
      const fits = (list, c) => list.filter((i) => ties(v.words[i]).includes(c)).length;
      let best = null, top = -Infinity;
      for (const c of rng.shuffle([...new Set(v.own.flatMap((i) => ties(v.words[i])))])) {
        if (checkClue(c, v.words).no) continue;
        const others = v.words.map((_, i) => i).filter((i) => !v.own.includes(i) && !v.rivals.includes(i));
        const value = fits(v.own, c) * 3 - fits(v.rivals, c) * 4 - fits(others, c);
        if (value > top) { top = value; best = c; }
      }
      return { type: 'clue', word: best || ['mystery', 'perhaps', 'whatever', 'anything', 'hm'].find((c) => !checkClue(c, v.words).no) || 'zzz' };
    }
    // Words that share the clue come first, then words close to things the clue makes you think of.
    const near = new Set();
    for (const t of dictionary().values()) if (t.includes(v.clue)) t.forEach((x) => near.add(x));
    const value = v.words.map((w) => {
      const t = ties(w);
      const sense = t.includes(v.clue) ? 100 : 12 * t.filter((x) => near.has(x)).length;
      return (rng.chance(0.12) ? 0 : sense) + rng.int(25);
    });
    return { type: 'pick', picks: value.map((_, i) => i).sort((x, y) => value[y] - value[x]).slice(0, OWN) };
  },
};
