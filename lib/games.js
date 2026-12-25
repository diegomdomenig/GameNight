'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = process.env.GN_GAMES ? path.resolve(process.env.GN_GAMES) : path.join(__dirname, '..', 'games');

const REQUIRED_META = ['slug', 'title', 'tagline', 'genre', 'mode', 'energy', 'minutes', 'order', 'colors', 'howToPlay'];
const REQUIRED_FUNCS = ['init', 'action', 'timeout', 'table', 'phone', 'over', 'bot'];
const REQUIRED_FILES = ['meta.json', 'game.js', 'table.js', 'phone.js', 'table.css', 'phone.css', 'cover.svg'];

function check(slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) return { problems: ['no such game'] };
  const dir = path.join(ROOT, slug), problems = [];
  for (const f of REQUIRED_FILES) if (!fs.existsSync(path.join(dir, f))) problems.push('missing ' + f);
  if (problems.length) return { problems };
  let meta, game;
  try {
    meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
    for (const k of REQUIRED_META) if (meta[k] == null) problems.push('meta.json lacks ' + k);
    if (meta.slug !== slug) problems.push('meta.json slug does not match its folder');
    game = require(path.join(dir, 'game.js'));
    for (const k of REQUIRED_FUNCS) if (typeof game[k] !== 'function') problems.push('game.js lacks ' + k + '()');
  } catch (err) { problems.push(String((err && err.message) || err)); }
  return { meta, game, problems };
}

function list() {
  if (!fs.existsSync(ROOT)) return [];
  return fs.readdirSync(ROOT).filter((s) => /^[a-z0-9-]+$/.test(s) && fs.existsSync(path.join(ROOT, s, 'meta.json')))
    .map((slug) => ({ slug, ...check(slug) }))
    .sort((a, b) => ((a.meta && a.meta.order) || 99) - ((b.meta && b.meta.order) || 99));
}
module.exports = { list, check, ROOT };
