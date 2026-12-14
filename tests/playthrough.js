/* End-to-end playthrough in jsdom: node tests/playthrough.js */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.resolve(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failures++; };

function mockCtx(canvas) {
  const grad = { addColorStop() {} };
  return new Proxy({ canvas }, {
    get(t, p) {
      if (p in t) return t[p];
      if (p === 'measureText') return () => ({ width: 10 });
      if (/^create(Linear|Radial|Conic)Gradient$|^createPattern$/.test(String(p))) return () => grad;
      if (p === 'getImageData' || p === 'createImageData') return () => ({ data: new Uint8ClampedArray(8), width: 1, height: 2 });
      return () => {};
    },
    set(t, p, v) { t[p] = v; return true; }
  });
}

(async () => {
  const vc = new VirtualConsole();
  const messages = [];
  vc.on('jsdomError', (e) => messages.push('jsdomError: ' + e.message));
  vc.on('error', (...a) => messages.push('console.error: ' + a.map(String).join(' ')));
  vc.on('warn', (...a) => messages.push('console.warn: ' + a.map(String).join(' ')));

  const dom = await JSDOM.fromURL(process.env.GAME_URL || 'http://127.0.0.1:8123/', {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.HTMLCanvasElement.prototype.getContext = function () { return this.__c || (this.__c = mockCtx(this)); };
      w.requestAnimationFrame = (cb) => w.setTimeout(() => cb(w.performance.now()), 16);
      w.cancelAnimationFrame = (id) => w.clearTimeout(id);
      w.navigator.vibrate = () => true;
      w.scrollTo = () => {};
    }
  });
  const w = dom.window;
  const doc = w.document;
  await new Promise((r) => w.addEventListener('load', r, { once: true }));
  await sleep(700);
  const RL = w.RL;
  RL.Settings.set('skipAnim', true);
  RL.Settings.set('speed', 3);
  RL.Settings.set('haptics', false);

  const game = RL.Save.profile;
  const gold0 = game.gold;
  const view = () => RL.Router.currentName();

  RL.Router.go('stages', { id: RL.CHAPTERS[0].id }); await sleep(50);
  doc.querySelector('[data-stage]').click(); await sleep(50);
  const begin = doc.querySelector('[data-begin]');
  ok(!!begin, 'stage briefing opens');
  begin.click(); await sleep(120);
  ok(view() === 'board', 'run starts on the board');

  const clickAnyModal = () => {
    const modal = doc.querySelector('.modal-backdrop');
    if (!modal) return false;
    const candidate = modal.querySelector('[data-ev2], .pick-card, [data-sheet-close], .sheet-actions .btn, .btn-primary, .btn');
    if (candidate) { candidate.click(); return true; }
    const close = modal.querySelector('.sheet-close, [data-close]');
    if (close) { close.click(); return true; }
    return false;
  };

  let guard = 0;
  let sawCombat = false;
  let sawSheet = false;
  while (guard++ < 120) {
    const v = view();
    if (v === 'result') break;
    if (v === 'lobby') break;
    if (v === 'combat') {
      sawCombat = true;
      const cv = RL.Views.combat;
      if (cv.combat) {
        const c = cv.combat;
        if (c.hero && c.hero.hp < c.hero.maxHp * 0.55 && c.potions > 0) c.usePotion();
        if (c.skillCd <= 0) c.useSkill();
      }
      await sleep(260);
      continue;
    }
    if (v === 'board') {
      if (doc.querySelector('.modal-backdrop')) {
        sawSheet = true;
        clickAnyModal();
        await sleep(120);
        continue;
      }
      const roll = doc.querySelector('#roll');
      if (!roll) { await sleep(80); continue; }
      if (roll.disabled) { await sleep(80); continue; }
      roll.click();
      await sleep(950);
      continue;
    }
    await sleep(80);
  }

  ok(sawCombat, 'playthrough entered combat');
  ok(view() === 'result', 'stage run reaches the result screen (ended on ' + view() + ')');
  ok(!!doc.querySelector('.screen'), 'result screen rendered');
  const p = RL.Save.profile;
  const summary = RL.Game.summary;
  const shown = doc.body.textContent;
  ok(/Victory|Defeat|Retreat|Cleared|Fallen/i.test(shown), 'result screen shows an outcome');
  ok(p.story.cleared[RL.CHAPTERS[0].stages[0].id] || !RL.Game.summary || RL.Game.summary.win === false, 'stage clear recorded when won');
  if (RL.Game.summary && RL.Game.summary.win) {
    ok(RL.Profile.stageCleared(p, RL.CHAPTERS[0].stages[0].id), 'profile marks stage cleared');
    ok((p.story.cleared[RL.CHAPTERS[0].stages[0].id].stars || 0) >= 1, 'stars awarded');
    ok(p.gold > gold0, 'run pays gold');
  }
  console.log('summary: ' + JSON.stringify(RL.Game.summary && { win: RL.Game.summary.win, gold: RL.Game.summary.gold, gems: RL.Game.summary.gems, xp: RL.Game.summary.xp, stars: RL.Game.summary.stars, first: RL.Game.summary.firstClear, loot: (RL.Game.summary.loot || []).length }));

  const errors = messages.filter((m) => !/Not implemented|Could not parse CSS|css parsing/i.test(m));
  if (errors.length) { console.log('--- messages ---'); errors.slice(0, 20).forEach((m) => console.log(m)); }
  ok(errors.length === 0, 'no console errors during the playthrough (' + errors.length + ')');
  console.log(failures ? '\nFAILURES: ' + failures : '\nPLAYTHROUGH PASS');
  dom.window.close();
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('HARNESS CRASH', e); process.exit(2); });
