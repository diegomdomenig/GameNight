// Runs in every page of a lesson before anything else: time stands still until the film asks for the next frame.
(() => {
  window.__real = { setTimeout: window.setTimeout.bind(window) };
  let T = window !== window.parent && window.parent.__clock ? window.parent.__clock.now : 0, id = 1, dirty = true; const timers = new Map(), frames = new Map(), known = new WeakMap(), START = 1.8e12;
  window.setTimeout = (fn, ms = 0, ...a) => { const k = id++; timers.set(k, { at: T + Math.max(1, Number(ms) || 0), fn: () => typeof fn === 'function' && fn(...a), k }); return k; };
  window.setInterval = (fn, ms = 0, ...a) => { const k = id++, every = Math.max(10, Number(ms) || 0); timers.set(k, { at: T + every, every, fn: () => fn(...a), k }); return k; };
  window.clearTimeout = window.clearInterval = (k) => { timers.delete(k); };
  window.requestAnimationFrame = (fn) => { const k = id++; frames.set(k, fn); return k; };
  window.cancelAnimationFrame = (k) => { frames.delete(k); };
  performance.now = () => T; Date.now = () => START + T;
  AbortSignal.timeout = () => new AbortController().signal;
  const settle = () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });
  const oops = (e) => { console.error(e && e.stack || String(e)); };
  new MutationObserver(() => { dirty = true; }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  let slow = 0;
  window.__clock = {
    get now() { return T; },
    async to(t) {
      for (;;) { let next = null; for (const x of timers.values()) if (x.at <= t && (!next || x.at < next.at || (x.at === next.at && x.k < next.k))) next = x;
        if (!next) break;
        T = Math.max(T, next.at); if (next.every) next.at += next.every; else timers.delete(next.k);
        try { const r = next.fn(); if (r && r.catch) r.catch(oops); } catch (e) { oops(e); } await settle(); }
      const dt = t - T; T = t;
      if (frames.size) { const list = [...frames.values()]; frames.clear(); for (const f of list) try { f(T); } catch (e) { oops(e); } await settle(); }
      let moving = false, ambient = false;
      for (const a of document.getAnimations ? document.getAnimations() : []) {
        let k = known.get(a);
        if (!k) { if (a.playState !== 'running' && a.playState !== 'finished') continue; if (a.playState === 'finished') continue; a.pause(); k = { t: Number(a.currentTime) || 0, last: T, rate: a.playbackRate || 1 }; known.set(a, k); a.currentTime = k.t; moving = true; continue; }
        if (k.done || a.playState !== 'paused') continue;
        const end = a.effect ? a.effect.getComputedTiming().endTime : 0; k.t += (T - k.last) * k.rate; k.last = T;
        if (k.t >= end) { k.done = true; try { a.finish(); } catch {} moving = true; } else { if (end === Infinity) { ambient = true; if (slow % 3 === 0) a.currentTime = k.t; } else { a.currentTime = k.t; moving = true; } }
      }
      slow++; if (moving) await settle();
      const out = dirty || moving || (ambient && slow % 3 === 1); dirty = false; return out;
    },
  };
  // Sound goes into one recording of the whole film instead of the loudspeaker
  const film = () => { let w = window; while (w !== w.parent) w = w.parent; return w.__film; };
  class FakeAudio {
    constructor() { this.state = 'running'; }
    get out() { return film(); } get currentTime() { return T / 1000; } get sampleRate() { return this.out.ctx.sampleRate; } get destination() { return this.out.bus; }
    resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); }
  }
  for (const m of ['createOscillator', 'createGain', 'createBuffer', 'createBufferSource', 'createBiquadFilter', 'createDelay', 'createWaveShaper', 'createDynamicsCompressor', 'createStereoPanner', 'createConvolver']) FakeAudio.prototype[m] = function (...a) { return this.out.ctx[m](...a); };
  if (window !== window.parent) { window.AudioContext = window.webkitAudioContext = FakeAudio; }
  // The game pages believe that they talk to the Game Night server
  if (window !== window.parent) {
    window.EventSource = class { constructor(url) { this.url = url; this.readyState = 1; window.__line = this; } addEventListener(n, f) { if (n === 'ping') { clearInterval(window.__ping); window.__ping = setInterval(() => f({ data: 'film' }), 4000); } } close() {} };
    window.__feed = (d) => window.__line && window.__line.onmessage({ data: JSON.stringify(d) });
    const get = window.fetch.bind(window); window.__acts = [];
    window.fetch = (u, o) => { if (String(u).startsWith('/api/')) { if (o && o.body && /act$/.test(u)) window.__acts.push(JSON.parse(o.body).action); return Promise.resolve(new Response('{"ok":true}', { headers: { 'Content-Type': 'application/json' } })); } return get(u, o); };
  }
  // Same noise in every pass of the film
  let s = 12345; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
})();
