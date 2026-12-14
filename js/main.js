/* Boot, global bindings, lifecycle */
(function () {
  'use strict';
  const RL = window.RL;
  const U = RL.U;
  const UI = RL.UI;

  const App = (RL.App = { booted: false, startedAt: Date.now(), lastTick: Date.now() });

  function $(id) { return document.getElementById(id); }

  function applySettings() {
    try {
      document.body.classList.toggle('reduce-motion', !!RL.Settings.get('reduceMotion'));
    } catch (e) {}
  }

  function unlockAudio() {
    try {
      RL.Audio.unlock();
      if (RL.Settings.get('music')) RL.Audio.startMusic();
    } catch (e) { /* audio is optional */ }
  }

  function boot() {
    if (App.booted) return;
    try {
      RL.Save.load();
    } catch (e) {
      console.error('save load failed', e);
      try { RL.Save.profile = RL.Save.defaults(); } catch (e2) {}
    }
    applySettings();
    try {
      const canvas = $('bg-canvas');
      if (canvas && RL.Render.BG) RL.Render.BG.init(canvas);
    } catch (e) { console.warn('background failed', e); }
    RL.Router.reset('lobby');
    App.booted = true;

    const bootEl = $('boot');
    if (bootEl) setTimeout(() => bootEl.classList.add('done'), 620);

    /* first gesture unlocks WebAudio (browser policy) */
    const onFirst = () => { unlockAudio(); };
    document.addEventListener('pointerdown', onFirst, { once: true, passive: true });
    document.addEventListener('touchstart', onFirst, { once: true, passive: true });
    document.addEventListener('keydown', onFirst, { once: true });

    console.log('Emberfall Legends booted');
  }

  /* back handling: closest sheet first, then screen stack */
  App.back = function () {
    try {
      if (RL.UI && RL.UI.closeTop()) return true;
    } catch (e) {}
    if (RL.Router.currentName() === 'lobby') return false;
    if (RL.Router.currentName() === 'board' || RL.Router.currentName() === 'combat') {
      const view = RL.Views[RL.Router.currentName()];
      if (view && view.leave) { try { view.leave(); } catch (e) {} }
      RL.Router.reset('lobby');
      return true;
    }
    if (RL.Router.back()) return true;
    RL.Router.home();
    return true;
  };

  /* exposed to the native Android host */
  window.emberfallBack = function () { return App.back(); };
  window.emberfallPause = function () { try { RL.Save.flush(); } catch (e) {} };
  window.emberfallResume = function () {
    try {
      if (RL.Profile.ensureDaily(RL.Save.profile) && RL.Router.currentName() === 'lobby') RL.Router.refresh();
    } catch (e) {}
  };

  /* global events */
  U.bus.on('wallet', () => { try { UI.refreshWallet(); } catch (e) {} });
  U.bus.on('levelup', (levels) => {
    try {
      RL.Audio.sfx('levelup');
      UI.toast('Level ' + RL.Save.profile.level + ' reached · +' + (levels || 1) + ' talent point' + ((levels || 1) > 1 ? 's' : ''), { kind: 'gold', icon: 'star' });
      if (RL.Router.currentName() === 'lobby' || RL.Router.currentName() === 'talents') RL.Router.refresh();
    } catch (e) {}
  });
  U.bus.on('quests', () => {
    if (RL.Router.currentName() === 'quests') {
      try { RL.Router.refresh(); } catch (e) {}
    }
  });
  U.bus.on('chapter-clear', (chapterId) => {
    try {
      const ch = RL.chapter(chapterId);
      if (ch) {
        RL.Audio.sfx('victory');
        UI.toast(ch.name + ' cleared', { kind: 'gold', icon: 'crown' });
      }
    } catch (e) {}
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      App.back();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      try { RL.Save.flush(); } catch (e) {}
    } else {
      try {
        const p = RL.Save.profile;
        if (p && RL.Profile.ensureDaily(p) && RL.Router.currentName() === 'lobby') RL.Router.refresh();
      } catch (e) {}
      App.lastTick = Date.now();
    }
  });

  /* accumulate play time without hammering storage */
  setInterval(() => {
    const p = RL.Save.profile;
    if (!p) return;
    const now = Date.now();
    const dt = Math.max(0, Math.min(5 * 60 * 1000, now - App.lastTick));
    App.lastTick = now;
    if (document.hidden || dt < 1000) return;
    p.playTime = (p.playTime || 0) + dt;
    RL.Save.markDirty();
  }, 30000);

  App.lastTick = Date.now();

  window.addEventListener('beforeunload', () => { try { RL.Save.flush(); } catch (e) {} });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
