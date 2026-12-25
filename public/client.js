// Shared browser helpers for the shelf, the table and the phones.

// h('button.big#go', {onclick, disabled, style:{}}, 'text', child, [children]) builds an element; strings are always text, never markup.
export function h(spec, props, ...kids) {
  if (props instanceof Node || typeof props !== 'object' || Array.isArray(props)) { kids.unshift(props); props = null; }
  const [, tag, rest] = spec.match(/^([a-z0-9-]*)(.*)$/i);
  const svg = /^(svg|g|path|circle|rect|line|polyline|polygon|text|tspan|ellipse|defs|use|linearGradient|radialGradient|stop|clipPath|mask|pattern)$/.test(tag);
  const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag || 'div');
  for (const m of rest.matchAll(/([.#])([\w-]+)/g)) m[1] === '.' ? el.classList.add(m[2]) : (el.id = m[2]);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'style' && typeof v === 'object') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? el.style.setProperty(a, b) : (el.style[a] = b);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.classList.add(...String(v).split(/\s+/).filter(Boolean));
    else if (k === 'value' && !svg) el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (c) => { if (Array.isArray(c)) c.forEach(add); else if (c instanceof Node) el.append(c); else if (c != null && c !== false && c !== true) el.append(String(c)); };
  kids.forEach(add);
  return el;
}

const SHAPES = { circle: 'M12 2a10 10 0 1 0 .01 0z', square: 'M3 3h18v18H3z', triangle: 'M12 2 23 21H1z', diamond: 'M12 1 23 12 12 23 1 12z' };
// A player's own colour and shape, so nobody has to rely on colour alone
export function token(player, size = 24) {
  return h('svg.gn-token', { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true' },
    h('path', { d: SHAPES[player.shape], fill: player.color, stroke: 'rgba(0,0,0,.55)', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }));
}

export async function post(url, data) {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined });
    return await r.json();
  } catch { return { error: 'The Mac did not answer. Check the Wi-Fi.' }; }
}

// Reconnects by itself, including after a phone has been locked
export function listen(getUrl, onData, onStatus) {
  let es, seen = 0, failed = false, stopped = false;
  const open = () => {
    if (stopped) return;
    if (es) es.close();
    es = new EventSource(getUrl()); seen = Date.now(); failed = false;
    es.onmessage = (e) => { seen = Date.now(); failed = false; onStatus(true); onData(JSON.parse(e.data)); };
    es.addEventListener('ping', (e) => { seen = Date.now(); onStatus(true); post('/api/alive', { stream: e.data }); }); // tells the Mac that this screen is awake
    es.onerror = () => { failed = true; onStatus(false); };
  };
  const timer = setInterval(() => { if (Date.now() - seen > 20000 || es.readyState === 2) { onStatus(false); open(); } }, 3000);
  const wake = () => { if (document.visibilityState === 'visible' && (Date.now() - seen > 9000 || failed || es.readyState === 2)) open(); };
  document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake); addEventListener('online', open);
  open();
  return { reopen: open, stop() { stopped = true; clearInterval(timer); es.close(); } };
}

export function toast(text) {
  let t = document.getElementById('gn-toast');
  if (!t) document.body.append(t = h('div#gn-toast', { role: 'status' }));
  t.textContent = text; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2800);
}

// ---------- sound, all synthesised ----------
let ac = null, muted = false;
try { muted = localStorage.getItem('gn-muted') === '1'; } catch {}
export function unlockAudio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} }
export const isMuted = () => muted;
export function setMuted(m) { muted = m; try { localStorage.setItem('gn-muted', m ? '1' : '0'); } catch {} }
// tone(frequency, seconds, {type, volume, delay, slide}); slide is the final frequency
export function tone(freq, dur = 0.15, { type = 'triangle', volume = 0.2, delay = 0, slide = null } = {}) {
  if (muted || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
}
export function noise(dur = 0.2, { volume = 0.2, delay = 0, freq = 1200, slide = null, q = 1 } = {}) {
  if (muted || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + delay, n = Math.ceil(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + dur); f.Q.value = q;
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(ac.destination); s.start(t);
}
const run = (notes, step, o) => notes.forEach((f, i) => tone(f, step * 1.8, { ...o, delay: i * step }));
const CUES = {
  tap: () => tone(520, 0.06, { volume: 0.12 }), deal: () => noise(0.09, { freq: 2600, volume: 0.25 }), flip: () => { noise(0.07, { freq: 1800 }); tone(330, 0.08, { delay: 0.05, volume: 0.1 }); },
  coin: () => run([988, 1319], 0.07, { type: 'square', volume: 0.06 }), good: () => run([523, 659, 784], 0.09), bad: () => run([330, 262, 196], 0.13, { type: 'sawtooth', volume: 0.09 }),
  reveal: () => { noise(0.5, { freq: 300, slide: 3000, volume: 0.16 }); run([392, 587, 784], 0.12, {}); }, drum: () => { for (let i = 0; i < 14; i++) noise(0.07, { freq: 220, volume: 0.1 + i * 0.015, delay: i * 0.065 }); },
  bell: () => { tone(880, 1.2, { type: 'sine' }); tone(1760, 0.8, { type: 'sine', volume: 0.07 }); }, tick: () => tone(1200, 0.03, { type: 'square', volume: 0.05 }), thud: () => { tone(120, 0.25, { type: 'sine', slide: 45, volume: 0.45 }); noise(0.1, { freq: 200 }); },
  win: () => run([523, 659, 784, 1047, 784, 1047, 1319], 0.12, { volume: 0.2 }), lose: () => run([392, 370, 349, 330, 220], 0.22, { type: 'sawtooth', volume: 0.09 }),
};
export function sound(name) { if (CUES[name]) CUES[name](); }

export const clockText = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// Loads a game's stylesheet and one of its two screens; returns {render, close}
export async function loadGame(slug, part, root, api) {
  const css = h('link', { rel: 'stylesheet', href: `/games/${slug}/${part}.css` });
  const ready = new Promise((ok) => { css.onload = ok; css.onerror = ok; });
  document.head.append(css);
  let screen;
  try {
    // A weak connection can lose a file, and browsers remember the failure, so each new try uses a new address
    const get = (n) => import(`/games/${slug}/${part}.js${n ? '?try=' + Date.now() : ''}`).catch((e) => { if (n === 2) throw e; return new Promise((ok) => setTimeout(ok, 700)).then(() => get(n + 1)); });
    const [mod] = await Promise.all([get(0), ready]);
    root.replaceChildren(); root.className = `game game-${slug}`;
    screen = mod.mount(root, api);
  } catch (e) { css.remove(); throw e; }
  return { render: (view, info) => screen.render(view, info), close() { if (screen.destroy) screen.destroy(); css.remove(); root.replaceChildren(); root.className = ''; } };
}
