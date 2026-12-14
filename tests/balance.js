/* Progression balance probe: node tests/balance.js */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true, runScripts: 'outside-only' });
const w = dom.window;
w.requestAnimationFrame = (cb) => w.setTimeout(() => cb(w.performance.now()), 16);
w.cancelAnimationFrame = (id) => w.clearTimeout(id);
w.HTMLCanvasElement.prototype.getContext = function () {
  const grad = { addColorStop() {} };
  return new Proxy({ canvas: this }, {
    get(t, p) { if (p in t) return t[p]; if (p === 'measureText') return () => ({ width: 10 }); if (/^create(Linear|Radial|Conic)Gradient$|^createPattern$/.test(String(p))) return () => grad; return () => {}; },
    set(t, p, v) { t[p] = v; return true; }
  });
};
for (const f of ['js/core/util.js', 'js/core/audio.js', 'js/core/render.js', 'js/data/rarity.js', 'js/data/items.js', 'js/data/heroes.js', 'js/data/enemies.js', 'js/data/relics.js', 'js/data/meta.js', 'js/data/story.js', 'js/data/gacha.js', 'js/game/save.js', 'js/game/profile.js', 'js/game/loot.js', 'js/game/combat.js', 'js/game/board.js']) w.eval(fs.readFileSync(path.join(root, f), 'utf8'));
const RL = w.RL;
const rng = new RL.U.Rng(2024);

function geared(level, rarityAvg) {
  const p = RL.Save.defaults();
  p.level = level;
  p.xp = 0;
  const tal = RL.talentPoints(p);
  for (const b of RL.TALENT_BRANCHES) for (const n of b.nodes) {
    for (let i = 0; i < n.max; i++) {
      if (RL.talentPoints(p) <= 0) break;
      RL.Profile.spendTalent(p, n.id);
    }
  }
  for (const slot of RL.Items.SLOTS) {
    const r = Math.max(0, Math.min(6, Math.round(rarityAvg + (rng.next() - 0.5) * 2)));
    const it = RL.Items.generate(rng, { level: level + 1, rarity: r, slot: slot.id });
    p.gear[slot.id] = it;
  }
  /* pick the default hero's signature weapon bonus */
  const hero = RL.hero('seren');
  p.hero = hero.id;
  return p;
}

function fight(p, run, tile) {
  const stats = RL.Profile.computeStats(p);
  const canvas = w.document.createElement('canvas');
  const c = RL.Combat.create({ canvas, stats, maxHp: stats.maxHp, heroHp: stats.maxHp, hero: RL.hero(p.hero), enemies: RL.Run.enemiesFor(run, tile), potions: 3, speed: 3, run, onEnd() {} });
  c.intro = 0;
  for (let s = 0; s < 7200 && !c.ended; s++) {
    if (c.hero.hp < c.hero.maxHp * 0.45 && c.potions > 0) c.usePotion();
    c.simulate(1 / 30);
  }
  return { win: !!c.win, time: c.time, hp: c.hero.hp, maxHp: c.hero.maxHp, stats };
}

function probe(stage, levelOffset, rarityAvg, n) {
  let wins = 0, times = 0, hpFrac = 0;
  for (let i = 0; i < n; i++) {
    const p = geared(Math.max(1, stage.power + levelOffset), rarityAvg);
    const run = RL.Run.start(p, { mode: 'story', stageId: stage.id, seed: 900 + i });
    const tile = run.tiles[run.tiles.length - 1];
    const r = fight(p, run, tile);
    if (r.win) wins++;
    times += r.time;
    hpFrac += Math.max(0, r.hp / r.maxHp);
  }
  return { wins, n, avg: times / n, hp: hpFrac / n };
}

console.log('Boss-stage win rates (geared to stage level)\n');
for (const ch of RL.CHAPTERS) {
  for (const st of ch.stages) {
    if (!st.boss) continue;
    for (const [off, rar] of [[0, 1.2], [2, 2.2], [4, 3.0]]) {
      const r = probe(st, off, rar, 25);
      console.log(`${st.id} +${off} lvl ${String(st.power + off).padStart(2)} r${rar.toFixed(1)}  ${String(r.wins).padStart(2)}/${r.n}  avg ${r.avg.toFixed(1)}s  hp ${(r.hp * 100).toFixed(0)}%`);
    }
  }
}
console.log('\nTrash fights at chapter starts (fresh-ish level)\n');
for (const ch of RL.CHAPTERS) {
  const st = ch.stages[0];
  const p = geared(st.power + 1, 1.6);
  const run = RL.Run.start(p, { mode: 'story', stageId: st.id, seed: 5 });
  const tile = run.tiles.find((t) => t.type === 'enemy' || t.type === 'elite');
  const r = fight(p, run, tile);
  console.log(`${st.id} ${st.name.padEnd(22)} ${r.win ? 'win ' : 'LOSS'} ${r.time.toFixed(1)}s hp ${Math.round(r.hp)}/${Math.round(r.maxHp)}`);
}
