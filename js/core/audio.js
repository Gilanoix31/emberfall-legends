/* Emberfall Legends — procedural audio (WebAudio, no files) */
(function () {
  'use strict';
  const RL = window.RL;

  const A = (RL.Audio = {
    ctx: null,
    master: null,
    sfxGain: null,
    musicGain: null,
    ready: false,
    enabled: true,
    _musicOn: false,
    _timer: null,
    _nextNote: 0,
    _step: 0
  });

  A.init = function () {
    if (A.ctx) return A.ctx;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      A.ctx = new Ctx();
      A.master = A.ctx.createGain();
      A.master.gain.value = 0.9;
      A.master.connect(A.ctx.destination);

      A.sfxGain = A.ctx.createGain();
      A.sfxGain.gain.value = 0.55;
      A.sfxGain.connect(A.master);

      A.musicGain = A.ctx.createGain();
      A.musicGain.gain.value = 0.0;
      A.musicGain.connect(A.master);

      // soft echo bus for atmosphere
      A.delay = A.ctx.createDelay(1.0);
      A.delay.delayTime.value = 0.34;
      A.fb = A.ctx.createGain();
      A.fb.gain.value = 0.28;
      A.wet = A.ctx.createGain();
      A.wet.gain.value = 0.22;
      A.delay.connect(A.fb); A.fb.connect(A.delay);
      A.delay.connect(A.wet); A.wet.connect(A.master);

      A.ready = true;
      document.addEventListener('visibilitychange', () => {
        if (!A.ctx) return;
        if (document.hidden) A.ctx.suspend();
        else A.ctx.resume();
      });
      return A.ctx;
    } catch (e) { console.warn('audio init failed', e); return null; }
  };

  A.unlock = function () {
    A.init();
    if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume();
  };

  function tone(freq, dur, type, vol, when, glideTo, dest) {
    if (!A.ready || !A.ctx) return;
    const t0 = when == null ? A.ctx.currentTime : when;
    const o = A.ctx.createOscillator();
    const g = A.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol || 0.2), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(dest || A.sfxGain);
    if (!dest) g.connect(A.delay);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, when) {
    if (!A.ready || !A.ctx) return;
    const t0 = when == null ? A.ctx.currentTime : when;
    const len = Math.max(1, Math.floor(A.ctx.sampleRate * dur));
    const buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = A.ctx.createBufferSource();
    src.buffer = buf;
    const f = A.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(filterFreq || 1800, t0);
    f.frequency.exponentialRampToValueAtTime(300, t0 + dur);
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(A.sfxGain);
    src.start(t0);
  }

  const SFX = {
    click: () => { tone(720, 0.05, 'triangle', 0.09); },
    tap: () => { tone(420, 0.04, 'sine', 0.07); },
    back: () => { tone(360, 0.07, 'triangle', 0.08, null, 260); },
    error: () => { tone(180, 0.12, 'sawtooth', 0.08); tone(140, 0.16, 'sawtooth', 0.06, A.ctx ? A.ctx.currentTime + 0.08 : 0); },
    hit: () => { noise(0.12, 0.16, 1400); tone(110, 0.1, 'sine', 0.12); },
    hurt: () => { noise(0.14, 0.2, 900); tone(80, 0.16, 'sine', 0.14); },
    crit: () => { noise(0.18, 0.26, 3600); tone(880, 0.1, 'square', 0.05, null, 320); },
    heal: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'sine', 0.08, (A.ctx ? A.ctx.currentTime : 0) + i * 0.05)); },
    coin: () => { tone(1180, 0.06, 'triangle', 0.09); tone(1560, 0.09, 'triangle', 0.07, A.ctx ? A.ctx.currentTime + 0.06 : 0); },
    dice: () => { for (let i = 0; i < 4; i++) noise(0.03, 0.06, 2600, (A.ctx ? A.ctx.currentTime : 0) + i * 0.045); },
    step: () => { tone(240, 0.05, 'sine', 0.05); },
    buy: () => { tone(660, 0.08, 'triangle', 0.08); tone(990, 0.12, 'triangle', 0.07, A.ctx ? A.ctx.currentTime + 0.07 : 0); },
    equip: () => { tone(300, 0.1, 'square', 0.05, null, 520); },
    levelup: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.09, (A.ctx ? A.ctx.currentTime : 0) + i * 0.075)); },
    unlock: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'sine', 0.08, (A.ctx ? A.ctx.currentTime : 0) + i * 0.06)); },
    victory: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.42, 'triangle', 0.09, (A.ctx ? A.ctx.currentTime : 0) + i * 0.09)); },
    defeat: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.09, (A.ctx ? A.ctx.currentTime : 0) + i * 0.16)); },
    loot: (rarity) => {
      const base = [523, 587, 659, 698, 784, 880, 988, 1046];
      const n = 2 + Math.min(6, rarity || 0);
      const t = A.ctx ? A.ctx.currentTime : 0;
      for (let i = 0; i < n; i++) tone(base[(i + (rarity || 0)) % base.length], 0.22, 'triangle', 0.075, t + i * 0.045);
    },
    chest: () => { noise(0.3, 0.18, 900); tone(220, 0.2, 'sawtooth', 0.05, null, 440); tone(660, 0.3, 'triangle', 0.08, A.ctx ? A.ctx.currentTime + 0.18 : 0); },
    skill: () => { tone(180, 0.25, 'sawtooth', 0.07, null, 620); noise(0.2, 0.14, 2400); },
    shield: () => { tone(300, 0.2, 'sine', 0.08, null, 520); },
    boss: () => { tone(60, 0.9, 'sawtooth', 0.12, null, 42); noise(0.7, 0.16, 500); },
    page: () => { noise(0.06, 0.05, 3000); }
  };

  A.sfx = function (name, arg) {
    if (!RL.Settings || !RL.Settings.get('sfx')) return;
    if (!A.ready) { A.init(); if (!A.ready) return; }
    const f = SFX[name];
    if (f) { try { f(arg); } catch (e) {} }
  };

  /* ---------------- ambient music ---------------- */
  const SCALE = [0, 3, 5, 7, 10]; // minor pentatonic
  const ROOT = 110; // A2
  function noteFreq(semi) { return ROOT * Math.pow(2, semi / 12); }

  A.startMusic = function () {
    if (!A.ready) A.init();
    if (!A.ready || A._musicOn) return;
    A._musicOn = true;
    const g = A.musicGain;
    g.gain.cancelScheduledValues(A.ctx.currentTime);
    g.gain.setTargetAtTime(0.16, A.ctx.currentTime, 1.2);

    // drone pad
    [0, 7, 12].forEach((semi, i) => {
      const o = A.ctx.createOscillator();
      const og = A.ctx.createGain();
      const lfo = A.ctx.createOscillator();
      const lg = A.ctx.createGain();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.value = noteFreq(semi - 12);
      og.gain.value = i === 0 ? 0.13 : 0.05;
      lfo.frequency.value = 0.05 + i * 0.017;
      lg.gain.value = 0.035;
      lfo.connect(lg); lg.connect(og.gain);
      o.connect(og); og.connect(g);
      o.start(); lfo.start();
      A._drone = A._drone || [];
      A._drone.push(o, lfo);
    });

    A._nextNote = A.ctx.currentTime + 0.5;
    A._step = 0;
    if (A._timer) clearInterval(A._timer);
    A._timer = setInterval(scheduleMusic, 400);
  };

  function scheduleMusic() {
    if (!A.ready || !A._musicOn) return;
    const now = A.ctx.currentTime;
    if (A._nextNote < now - 0.5) A._nextNote = now + 0.05;
    while (A._nextNote < now + 1.2) {
      const step = A._step++;
      const bar = Math.floor(step / 8);
      // sparse melodic motif, rests included
      if (step % 2 === 0 || Math.random() < 0.22) {
        const deg = (step * 3 + bar * 2) % SCALE.length;
        const oct = ((step + bar) % 5 === 0) ? 12 : 0;
        const f = noteFreq(SCALE[deg] + oct);
        tone(f, 1.4, 'sine', 0.035, A._nextNote, null, A.musicGain);
        if (step % 8 === 0) tone(f / 2, 2.6, 'triangle', 0.03, A._nextNote, null, A.musicGain);
      }
      if (step % 4 === 2) {
        // soft low pulse
        tone(noteFreq(-12), 0.8, 'sine', 0.05, A._nextNote, null, A.musicGain);
      }
      A._nextNote += 0.52;
    }
  }

  A.stopMusic = function () {
    A._musicOn = false;
    if (A._timer) { clearInterval(A._timer); A._timer = null; }
    if (A.ready) {
      A.musicGain.gain.setTargetAtTime(0.0001, A.ctx.currentTime, 0.4);
    }
    if (A._drone) { A._drone.forEach((o) => { try { o.stop(); } catch (e) {} }); A._drone = null; }
  };

  A.setMusicEnabled = function (on) {
    if (on) A.startMusic(); else A.stopMusic();
  };
})();
