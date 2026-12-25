'use strict';
// Runs one game. Pure apart from the injected clock, so tests can run whole games instantly.

const crypto = require('crypto');
const clone = (x) => JSON.parse(JSON.stringify(x));

function makeRng(box) {
  // mulberry32; its single integer of state lives in box.s so a saved game resumes identically
  const float = () => {
    box.s = (box.s + 0x6d2b79f5) | 0;
    let t = Math.imul(box.s ^ (box.s >>> 15), 1 | box.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n) => Math.floor(float() * n);
  return {
    float,
    int, // 0 .. n-1
    range: (a, b) => a + int(b - a + 1), // a .. b inclusive
    chance: (p) => float() < p,
    pick: (list) => list[int(list.length)],
    shuffle: (list) => {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
  };
}

class Session {
  constructor({ game, slug, players, seed, clock, speed = 1, saved = null }) {
    this.game = game;
    this.slug = slug;
    this.players = players.map((p) => ({ seat: p.seat, name: p.name, color: p.color, shape: p.shape, bot: !!p.bot }));
    this.clock = clock || { now: () => Date.now(), set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h) };
    this.speed = speed;
    this.listeners = new Set();
    this.handle = null;
    this.pending = []; // events not yet sent
    this.eventId = 0;
    this.result = null;
    if (saved) {
      if (!saved.id || !saved.state || typeof saved.state !== 'object' || !saved.box || !Number.isInteger(saved.box.s)) throw new Error('the saved game is damaged');
      this.id = saved.id; this.state = saved.state; this.box = saved.box; this.eventId = saved.eventId || 0;
      this.paused = true; this.result = saved.result || null; this.timerInfo = null;
      if (saved.timerInfo) {
        const { name, dur, left } = saved.timerInfo, whole = dur > 0 ? Number(dur) : 30000;
        this.timerInfo = { name: String(name || 'timer'), dur: whole, left: left >= 0 && left != null ? Number(left) : whole, endsAt: null };
      }
      this.tryViews();
    } else {
      this.id = crypto.randomBytes(8).toString('hex'); // every screen sees it, so it must not give away the seed
      this.box = { s: seed | 0 };
      this.timerInfo = null; this.paused = false;
      try {
        this.state = game.init(this.ctx());
        if (!this.state || typeof this.state !== 'object') throw new Error(slug + ': init() must return a state object');
        this.state = clone(this.state);
        this.tryViews(); this.checkOver();
      } catch (err) { this.stopTimer(); throw err; }
    }
  }

  ctx() {
    const self = this;
    return {
      players: this.players.map((p) => ({ ...p })),
      rng: makeRng(this.box),
      timer: (ms, name) => self.setTimer(ms, name),
      clearTimer: () => self.stopTimer(),
      timeLeft: () => self.timeLeft(),
      emit: (name, data) => self.pending.push({ id: ++self.eventId, name, data: data === undefined ? null : clone(data) }),
    };
  }

  setTimer(ms, name) {
    this.stopTimer();
    if (!(ms > 0 && ms < Infinity)) throw new Error('timer needs a positive number of milliseconds');
    this.timerInfo = { n: (this.timerCount = (this.timerCount || 0) + 1), name: String(name || 'timer'), dur: ms / this.speed, left: ms / this.speed, endsAt: null };
    if (!this.paused) this.armTimer();
  }
  armTimer() {
    const t = this.timerInfo;
    if (!t) return;
    t.endsAt = this.clock.now() + t.left;
    this.handle = this.clock.set(() => this.fire(t), Math.min(t.left, 2 ** 31 - 1)); // the longest wait a computer timer can hold
  }
  stopTimer() {
    if (this.handle != null) this.clock.clear(this.handle);
    this.handle = null; this.timerInfo = null;
  }
  timeLeft() {
    const t = this.timerInfo;
    if (!t) return null;
    return t.endsAt == null ? t.left : Math.max(0, t.endsAt - this.clock.now());
  }
  fire(t) {
    if (this.timerInfo !== t || this.paused) return;
    this.handle = null;
    if (this.clock.now() - t.endsAt > 5000) { // the Mac was asleep: wait for people instead of moving on without them
      t.left = Math.min(t.dur, 10000); t.endsAt = null; return this.pause();
    }
    this.timerInfo = null;
    try { this.mutate((state, ctx) => { this.game.timeout(state, t.name, ctx); }); }
    catch (err) { // a bug in the game. Try again in a while, with other luck; until then people can still move
      this.box.s = (this.box.s + 1) | 0;
      this.setTimer(5000, t.name); this.notify(); throw err;
    }
  }

  // Applies fn to the state atomically. A returned string is a polite rejection; a throw is a bug. Both roll back.
  mutate(fn) {
    const before = JSON.stringify(this.state);
    const box = this.box.s, events = this.pending.length, eventId = this.eventId;
    const timer = this.timerInfo && { ...this.timerInfo, left: this.timeLeft(), endsAt: null };
    const undo = () => {
      this.state = JSON.parse(before); this.box.s = box; this.pending.length = events; this.eventId = eventId;
      this.stopTimer(); this.timerInfo = timer; if (timer && !this.paused) this.armTimer();
    };
    let out;
    try {
      out = fn(this.state, this.ctx());
      if (typeof out !== 'string') { JSON.stringify(this.state); this.tryViews(); this.checkOver(); }
    } catch (err) { undo(); throw err; }
    if (typeof out === 'string') { undo(); return out || 'That is not possible right now.'; }
    this.notify();
    return null;
  }

  // seat 0-3 is a player's phone, seat -1 is the shared table (a click on the Mac)
  act(seat, action) {
    if (this.result) return 'This game is over.';
    if (this.paused) return 'The game is paused.';
    if (!action || typeof action !== 'object' || typeof action.type !== 'string') return 'That was not a valid move.';
    return this.mutate((state, ctx) => this.game.action(state, seat, action, ctx));
  }

  // A move whose result cannot be shown must not stand, or every screen would be stuck
  tryViews() { this.game.table(this.state); for (const p of this.players) this.game.phone(this.state, p.seat); }

  checkOver() {
    const r = this.game.over(this.state);
    if (r) { this.result = clone(r); this.stopTimer(); }
  }
  pause() {
    if (this.paused || this.result) return;
    const t = this.timerInfo;
    if (t) { t.left = Math.max(1, this.timeLeft()); t.endsAt = null; }
    if (this.handle != null) this.clock.clear(this.handle);
    this.handle = null; this.paused = true; this.notify();
  }
  resume() { if (!this.paused) return; this.paused = false; this.armTimer(); this.notify(); }

  tableView() { return clone(this.game.table(this.state)); }
  phoneView(seat) { return clone(this.game.phone(this.state, seat)); }
  timerView() { const t = this.timerInfo; return t ? { n: t.n, name: t.name, dur: t.dur, left: Math.round(this.timeLeft()), running: !this.paused, step: t.dur * this.speed <= 9000 } : null; }
  takeEvents() { const e = this.pending; this.pending = []; return e; }
  save() {
    return { id: this.id, slug: this.slug, players: this.players, state: this.state, box: this.box, eventId: this.eventId, result: this.result,
      timerInfo: this.timerInfo && { name: this.timerInfo.name, dur: this.timerInfo.dur, left: this.timeLeft(), endsAt: null } };
  }
  notify() { for (const f of this.listeners) f(this); }
  dispose() { this.stopTimer(); this.listeners.clear(); }
}

module.exports = { Session, makeRng, clone };
