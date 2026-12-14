/* Emberfall Legends — core utilities */
(function () {
  'use strict';
  const RL = (window.RL = window.RL || {});

  const U = (RL.U = {});

  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.inv = (a, b, v) => (b === a ? 0 : (v - a) / (b - a));
  U.round = (v, d) => { const p = Math.pow(10, d || 0); return Math.round(v * p) / p; };
  U.pct = (v, d) => (v * 100).toFixed(d == null ? 1 : d) + '%';
  U.uid = (() => { let n = 0; return (p) => (p || 'id') + '_' + (Date.now().toString(36)) + '_' + (++n).toString(36); })();
  U.now = () => Date.now();
  U.today = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  U.escape = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  U.fmt = (n) => {
    n = Number(n) || 0;
    const a = Math.abs(n);
    if (a >= 1e12) return (n / 1e12).toFixed(a >= 1e13 ? 0 : 1).replace(/\.0$/, '') + 'T';
    if (a >= 1e9) return (n / 1e9).toFixed(a >= 1e10 ? 0 : 1).replace(/\.0$/, '') + 'B';
    if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (a >= 1e4) return (n / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'K';
    return String(Math.floor(n));
  };
  U.fmtFull = (n) => Math.floor(Number(n) || 0).toLocaleString('en-US');
  U.plural = (n, s, p) => n + ' ' + (n === 1 ? s : (p || s + 's'));

  U.fmtTime = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    if (h > 0) return h + 'h ' + m + 'm';
    if (m > 0) return m + 'm ' + (s % 60) + 's';
    return s + 's';
  };

  /* ---------- deterministic RNG ---------- */
  U.hashString = (str) => {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };

  function Rng(seed) {
    this.seed = (seed >>> 0) || 1;
    this.s = this.seed;
  }
  Rng.prototype.next = function () {
    let t = (this.s += 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Rng.prototype.range = function (a, b) { return a + this.next() * (b - a); };
  Rng.prototype.int = function (a, b) { return Math.floor(this.range(a, b + 1)); };
  Rng.prototype.chance = function (p) { return this.next() < p; };
  Rng.prototype.pick = function (arr) { return arr[Math.floor(this.next() * arr.length)]; };
  Rng.prototype.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  Rng.prototype.weighted = function (items, weightFn) {
    let total = 0;
    const w = new Array(items.length);
    for (let i = 0; i < items.length; i++) { const x = Math.max(0, weightFn(items[i], i)); w[i] = x; total += x; }
    if (total <= 0) return items[0];
    let r = this.next() * total;
    for (let i = 0; i < items.length; i++) { r -= w[i]; if (r <= 0) return items[i]; }
    return items[items.length - 1];
  };
  U.Rng = Rng;
  U.rng = new Rng((Date.now() ^ 0x9e3779b9) >>> 0);

  /* ---------- collections ---------- */
  U.sum = (arr, fn) => arr.reduce((a, v, i) => a + (fn ? fn(v, i) : v), 0);
  U.groupBy = (arr, fn) => arr.reduce((m, v) => { const k = fn(v); (m[k] = m[k] || []).push(v); return m; }, {});
  U.uniq = (arr) => Array.from(new Set(arr));
  U.sortDesc = (arr, fn) => arr.slice().sort((a, b) => fn(b) - fn(a));

  U.deepClone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

  function deepMerge(base, over) {
    if (over == null) return base;
    if (Array.isArray(base) || Array.isArray(over)) return over;
    if (typeof base !== 'object') return over;
    const out = Object.assign({}, base);
    for (const k in over) {
      if (k in out && typeof out[k] === 'object' && out[k] !== null && typeof over[k] === 'object' && over[k] !== null && !Array.isArray(over[k])) {
        out[k] = deepMerge(out[k], over[k]);
      } else out[k] = over[k];
    }
    return out;
  }
  U.deepMerge = deepMerge;

  /* ---------- storage (localStorage with memory fallback) ---------- */
  const mem = {};
  U.store = {
    get(key) {
      try { const v = localStorage.getItem(key); return v == null ? mem[key] : v; } catch (e) { return mem[key]; }
    },
    set(key, val) {
      mem[key] = val;
      try { localStorage.setItem(key, val); return true; } catch (e) { return false; }
    },
    remove(key) {
      delete mem[key];
      try { localStorage.removeItem(key); } catch (e) {}
    }
  };

  /* ---------- events ---------- */
  function Emitter() { this.map = {}; }
  Emitter.prototype.on = function (evt, fn) { (this.map[evt] = this.map[evt] || []).push(fn); return () => this.off(evt, fn); };
  Emitter.prototype.off = function (evt, fn) { const a = this.map[evt]; if (a) this.map[evt] = a.filter((f) => f !== fn); };
  Emitter.prototype.emit = function (evt) {
    const a = this.map[evt];
    if (a) for (let i = 0; i < a.length; i++) { try { a[i].apply(null, Array.prototype.slice.call(arguments, 1)); } catch (e) { console.error(e); } }
  };
  U.Emitter = Emitter;
  U.bus = new Emitter();

  /* ---------- easing ---------- */
  U.ease = {
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outBack: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    outElastic: (t) => { const c = (2 * Math.PI) / 3; return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c) + 1; }
  };

  /* ---------- stats helpers ---------- */
  U.STAT_LABEL = {
    atk: 'Attack', hp: 'Health', def: 'Defense', spd: 'Speed', crit: 'Crit Chance',
    critDmg: 'Crit Damage', dodge: 'Dodge', lifesteal: 'Lifesteal', luck: 'Luck',
    regen: 'Regen', thorns: 'Thorns', gold: 'Gold Find', xp: 'XP Gain', find: 'Drop Find',
    burn: 'Burn', chill: 'Chill', venom: 'Venom', shield: 'Starting Shield'
  };
  U.STAT_CAP = { crit: 0.75, dodge: 0.5, lifesteal: 0.35 };

  U.statText = (k, v) => {
    if (k === 'atk' || k === 'hp' || k === 'def' || k === 'spd' || k === 'regen' || k === 'thorns') return '+' + U.round(v, 0) + ' ' + U.STAT_LABEL[k];
    if (k === 'crit' || k === 'critDmg' || k === 'dodge' || k === 'lifesteal' || k === 'burn' || k === 'chill' || k === 'venom' || k === 'gold' || k === 'xp' || k === 'find') {
      return '+' + U.pct(v, v < 0.1 ? 1 : 1) + ' ' + U.STAT_LABEL[k];
    }
    if (k === 'luck') return '+' + U.round(v, 1) + ' ' + U.STAT_LABEL[k];
    return '+' + U.round(v, 1) + ' ' + (U.STAT_LABEL[k] || k);
  };

  /* simple tween used by UI */
  U.tween = (from, to, dur, step, done) => {
    const t0 = performance.now();
    function frame(t) {
      const p = Math.min(1, (t - t0) / dur);
      step(from + (to - from) * U.ease.outCubic(p), p);
      if (p < 1) requestAnimationFrame(frame); else done && done();
    }
    requestAnimationFrame(frame);
  };

  U.sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* vibrate */
  U.haptic = (pattern) => {
    try {
      if (!RL.Settings || !RL.Settings.get('haptics')) return;
      if (navigator.vibrate) navigator.vibrate(pattern || 12);
    } catch (e) {}
  };

  /* clamp text */
  U.short = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + '…' : s || '');

  /* ---------- settings facade (save-backed) ---------- */
  RL.Settings = {
    defaults: {
      sfx: true, music: true, haptics: true, speed: 1, quality: 'auto',
      reduceMotion: false, autoSalvage: false, skipAnim: false,
      textSize: 'normal', showOdds: true
    },
    get(key) {
      const p = RL.Save && RL.Save.profile;
      if (p && p.settings && Object.prototype.hasOwnProperty.call(p.settings, key)) return p.settings[key];
      return this.defaults[key];
    },
    set(key, val) {
      const p = RL.Save && RL.Save.profile;
      if (!p) return false;
      p.settings[key] = val;
      try {
        if (key === 'reduceMotion') document.body.classList.toggle('reduce-motion', !!val);
        if (key === 'music' && RL.Audio) {
          if (RL.Audio.setMusicEnabled) RL.Audio.setMusicEnabled(!!val);
          else if (RL.Audio.toggleMusic) RL.Audio.toggleMusic(!!val);
        }
      } catch (e) {}
      RL.Save.markDirty();
      return true;
    },
    toggle(key) {
      const v = !this.get(key);
      this.set(key, v);
      return v;
    }
  };
})();
