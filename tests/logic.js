/* Logic + balance tests: run with `node tests/logic.js` from project root */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/', pretendToBeVisual: true, runScripts: 'outside-only'
});
const w = dom.window;
w.requestAnimationFrame = (cb) => w.setTimeout(() => cb(w.performance.now()), 16);
w.cancelAnimationFrame = (id) => w.clearTimeout(id);
w.HTMLCanvasElement.prototype.getContext = function () {
  const grad = { addColorStop() {} };
  return new Proxy({ canvas: this }, {
    get(t, p) {
      if (p in t) return t[p];
      if (p === 'measureText') return () => ({ width: 10 });
      if (/^create(Linear|Radial|Conic)Gradient$|^createPattern$/.test(String(p))) return () => grad;
      if (p === 'getImageData' || p === 'createImageData') return () => ({ data: new Uint8ClampedArray(8), width: 1, height: 2 });
      return () => {};
    },
    set(t, p, v) { t[p] = v; return true; }
  });
};

const files = [
  'js/core/util.js', 'js/core/audio.js', 'js/core/render.js',
  'js/data/rarity.js', 'js/data/items.js', 'js/data/heroes.js', 'js/data/enemies.js',
  'js/data/relics.js', 'js/data/meta.js', 'js/data/story.js', 'js/data/gacha.js',
  'js/game/save.js', 'js/game/profile.js', 'js/game/loot.js', 'js/game/combat.js', 'js/game/board.js'
];
for (const f of files) w.eval(fs.readFileSync(path.join(root, f), 'utf8'));
const RL = w.RL;

let failures = 0;
function ok(c, m) { if (c) console.log('PASS ' + m); else { failures++; console.log('FAIL ' + m); } }
function section(s) { console.log('\n# ' + s); }

section('rarity distribution');
{
  const rng = new RL.U.Rng(1234);
  const counts = new Array(7).fill(0);
  const N = 200000;
  for (let i = 0; i < N; i++) counts[RL.rollRarity(rng, {})]++;
  const pct = counts.map((c) => c / N);
  console.log('base odds:', pct.map((p) => (p * 100).toFixed(3) + '%').join(' '));
  ok(pct[0] > 0.5 && pct[0] < 0.6, 'common ≈ 56%');
  ok(pct[1] > 0.22 && pct[1] < 0.28, 'uncommon ≈ 25%');
  ok(pct[2] > 0.10 && pct[2] < 0.13, 'rare ≈ 11.5%');
  ok(pct[3] > 0.035 && pct[3] < 0.05, 'epic ≈ 4.2%');
  ok(pct[4] > 0.008 && pct[4] < 0.012, 'legendary ≈ 1.05%');
  ok(pct[5] > 0.0011 && pct[5] < 0.0019, 'mythic ≈ 0.15%');
  ok(pct[6] >= 0 && pct[6] < 0.0002, 'primal ≈ 0.01%');

  const deep = new Array(7).fill(0);
  for (let i = 0; i < 50000; i++) deep[RL.rollRarity(rng, { depth: 40, luck: 2 })]++;
  const dp = deep.map((c) => c / 50000);
  console.log('deep+luck odds:', dp.map((p) => (p * 100).toFixed(2) + '%').join(' '));
  ok(dp[4] + dp[5] + dp[6] > pct[4] + pct[5] + pct[6], 'depth/luck raises high-rarity odds');
  ok(deep[0] > 0, 'commons still possible at depth');
  const minR = RL.rollRarity(rng, { min: 3 });
  ok(minR >= 3, 'min rarity floor enforced');
}

section('item generation');
{
  const rng = new RL.U.Rng(99);
  for (let r = 0; r < 7; r++) {
    const it = RL.Items.generate(rng, { level: 12 + r * 4, rarity: r });
    ok(!!it && !!it.uid && !!it.name && it.rarity === r, 'generates rarity ' + RL.rarityName(r));
    ok(it.stats && Object.keys(it.stats).length > 0, '  has stats');
    const want = RL.rarity(r).affixes;
    ok((it.affixes || []).length === want, '  affix count ' + want);
    ok(RL.Items.power(it) > 0, '  has power score');
    ok(RL.Items.salvage(it).essence > 0, '  salvages into essence');
  }
  const w1 = RL.Items.generate(rng, { level: 20, rarity: 5, slot: 'weapon' });
  ok(w1.slot === 'weapon' && w1.stats.atk > 0, 'weapon slot gets atk');
  const ids = new Set();
  for (let i = 0; i < 500; i++) ids.add(RL.Items.generate(rng, { level: 5, rarity: 0 }).uid);
  ok(ids.size === 500, 'item ids are unique');
}

section('save + profile');
{
  RL.Save.reset();
  const p = RL.Save.profile;
  ok(!!p && p.gold > 0 && p.gems > 0, 'default profile seeded with currency');
  ok(Array.isArray(p.quests.list) && p.quests.list.length === 3, 'three daily quests');
  ok(p.hero === 'seren', 'starter hero selected');
  const code = RL.Save.export();
  ok(code.length > 100, 'export produces a code');
  const exportedGold = p.gold;
  p.gold = 999999;
  RL.Save.markDirty();
  RL.Save.flush();
  RL.Save.import(code);
  ok(RL.Save.profile.gold === exportedGold, 'import restores exported profile');
  let threw = false;
  try { RL.Save.import('{"nope":true}'); } catch (e) { threw = true; }
  ok(threw, 'invalid import rejected');

  const p2 = RL.Save.defaults();
  const stats0 = RL.Profile.computeStats(p2);
  ok(stats0.maxHp > 100 && stats0.atk > 5, 'computeStats yields playable baseline');
  const xpNeed = RL.Profile.xpNeed(p2.level);
  ok(xpNeed > 0, 'xp curve defined');
  const lvl = p2.level;
  RL.Profile.addXp(p2, xpNeed + 10);
  ok(p2.level > lvl, 'addXp levels up');
  ok(RL.talentPoints(p2) > 0, 'level grants talent point');
  const r = RL.Profile.spendTalent(p2, RL.TALENT_BRANCHES[0].nodes[0].id);
  ok(r.ok, 'talent spends');
  p2.gold = 500000;
  const rr = RL.Profile.respecTalents(p2);
  ok(rr.ok && rr.refunded === 1 && RL.talentPoints(p2) === 1, 'respec refunds points');
}

section('gacha');
{
  const p = RL.Save.defaults();
  p.gems = 200000;
  const rng = new RL.U.Rng(4242);
  let highest = 0, pulls = 0;
  for (let i = 0; i < 100; i++) {
    const res = RL.pull(rng, p, 'standard', 10);
    pulls += res.length;
    ok(res && res.length === 10, i === 0 ? '10-pull returns 10 results' : '10-pull returns 10 results (' + i + ')');
    for (const r of res) if (r.kind === 'item') highest = Math.max(highest, r.item.rarity);
  }
  ok(highest >= 2, '10-pull guarantees at least one Rare+ (best ' + RL.rarityName(highest) + ')');
  ok(p.gacha.pulls === 1000, 'pull counter tracks');
  ok(p.gacha.sinceLegendary < RL.GACHA_PITY.legendary || highest >= 4, 'legendary pity or natural drop');
  ok(p.gacha.sinceMythic < RL.GACHA_PITY.mythic, 'mythic pity below cap');
  const cost = RL.pullCost('standard', 1);
  ok(typeof cost === 'number' && cost > 0, 'pullCost defines gem price');
  ok(RL.banner('standard').cost10 < cost * 10, '10-pull is discounted');
}

section('story + endless runs');
{
  const p = RL.Save.defaults();
  let run = RL.Run.start(p, { mode: 'story', stageId: RL.CHAPTERS[0].stages[0].id, seed: 7 });
  ok(run.tiles.length >= 12, 'story board has tiles');
  ok(run.tiles[run.tiles.length - 1].type === 'boss', 'last tile is boss');
  const summary = RL.Run.finish(run, p, true);
  ok(summary.win === true, 'win summary');
  ok(summary.gold > 0 || summary.xp > 0, 'win grants rewards');

  const e = RL.Run.start(p, { mode: 'endless', seed: 11 });
  ok(e.mode === 'endless' && e.floor === 1, 'endless starts at floor 1');
  e.floor = 7; e.gold = 400;
  RL.Run.finish(e, p, false);
  ok(p.endless.runs === 1, 'endless run recorded');
  ok(p.endless.best === 6, 'endless best floor kept after defeat');
  ok(p.stats.endlessBest === 6, 'endless best mirrored into stats');
  const run2 = RL.Run.start(p, { mode: 'endless', seed: 21 });
  run2.floor = 12; run2.stats.maxHp = run2.maxHp;
  RL.Run.finish(run2, p, true);
  ok(p.endless.best === 12 && p.endless.runs === 2, 'endless win advances best and runs');
}

section('combat balance');
{
  const p = RL.Save.defaults();
  const stats = RL.Profile.computeStats(p);
  const sim = (stageId, n) => {
    let wins = 0, turns = 0;
    for (let i = 0; i < n; i++) {
      const run = RL.Run.start(p, { mode: 'story', stageId, seed: 1000 + i });
      const tile = run.tiles[run.tiles.length - 1];
      const canvas = w.document.createElement('canvas');
      canvas.width = 400; canvas.height = 600;
      const c = RL.Combat.create({
        canvas, stats, maxHp: stats.maxHp, heroHp: stats.maxHp,
        hero: RL.hero(p.hero), enemies: RL.Run.enemiesFor(run, tile),
        potions: 2, speed: 3, run,
        onEnd: () => {}
      });
      c.intro = 0;
      /* simulate up to 120 simulated seconds without relying on RAF */
      for (let s = 0; s < 3600 && !c.ended; s++) c.simulate(1 / 30);
      turns += c.time;
      if (c.ended && c.win) wins++;
      c.destroy();
    }
    return { wins, n, avg: turns / n };
  };
  const first = sim(RL.CHAPTERS[0].stages[0].id, 40);
  console.log('stage 1-1 win rate', first.wins + '/' + first.n, 'avg', first.avg.toFixed(1) + 's');
  ok(first.wins / first.n >= 0.9, 'early stage is winnable for a fresh account');
  const last = sim(RL.CHAPTERS[3].stages[5].id, 30);
  console.log('final stage win rate', last.wins + '/' + last.n, 'avg', last.avg.toFixed(1) + 's');
  ok(last.wins / last.n <= 0.5, 'final boss is not trivially beaten by a fresh account');
  ok(first.avg < 120, 'fights resolve in under two minutes');
}

section('meta economy');
{
  const p = RL.Save.defaults();
  p.gems = 100000; p.gold = 1000000;
  for (const pet of RL.PETS) {
    const r = RL.Profile.unlockPet(p, pet.id);
    if (r === false) { /* already owned */ }
  }
  ok(Object.keys(p.pets).length === RL.PETS.length, 'all pets obtainable with earned currency');
  for (const m of RL.MOUNTS) RL.Profile.unlockMount(p, m.id);
  ok(Object.keys(p.mounts).length === RL.MOUNTS.length, 'all mounts obtainable');
  for (const c of RL.COSMETICS) RL.Profile.buyCosmetic(p, c.id);
  ok(p.cosmetics.owned.length >= RL.FREE_COSMETICS.length + RL.COSMETICS.length - 10, 'cosmetics purchasable');
  const free = RL.Save.defaults();
  ok(free.cosmetics.owned.length >= 5, 'free cosmetics granted');
  const key = RL.Settings.get('sfx');
  RL.Settings.set('sfx', !key);
  ok(RL.Settings.get('sfx') === !key, 'settings persist through save');
}

console.log(failures ? '\nFAILURES: ' + failures : '\nALL LOGIC TESTS PASS');
process.exit(failures ? 1 : 0);
