/* Loot generation: drops, chests, rewards */
(function () {
  'use strict';
  const RL = window.RL;
  const U = RL.U;

  const L = (RL.Loot = {});

  L.rarityFor = function (rng, ctx) {
    ctx = ctx || {};
    return RL.rollRarity(rng, {
      luck: (ctx.luck || 0) + (ctx.find || 0) * 10,
      depth: ctx.power || ctx.depth || 0,
      min: ctx.minRarity || 0,
      bonus: ctx.bonus || 0
    });
  };

  L.itemFor = function (rng, ctx) {
    ctx = ctx || {};
    const rar = ctx.rarity != null ? ctx.rarity : L.rarityFor(rng, ctx);
    return RL.Items.generate(rng, {
      level: Math.max(1, Math.round(ctx.level || 1)),
      rarity: rar,
      slot: ctx.slot,
      luck: ctx.luck || 0,
      depth: ctx.power || 0
    });
  };

  /** Drops after a battle. Returns array of items. */
  L.battleDrops = function (rng, units, ctx) {
    ctx = ctx || {};
    const out = [];
    let rolls = 1;
    for (const u of units) {
      if (u.boss) rolls += 2;
      else if (u.elite) rolls += 1;
    }
    if (ctx.extraLoot) rolls += ctx.extraLoot;
    const bossSide = units.some((u) => u.boss);
    const eliteSide = units.some((u) => u.elite);
    for (let i = 0; i < rolls; i++) {
      let chance = bossSide ? 1 : eliteSide ? 0.95 : 0.52;
      chance += Math.min(0.35, (ctx.find || 0) * 0.5);
      if (!rng.chance(chance)) continue;
      let rar = L.rarityFor(rng, ctx);
      let min = 0;
      if (bossSide) min = 2;
      else if (eliteSide) min = 1;
      if (rar < min) rar = min;
      out.push(L.itemFor(rng, Object.assign({}, ctx, { rarity: rar })));
    }
    return out;
  };

  L.goldFor = function (rng, unit, ctx) {
    ctx = ctx || {};
    const base = (unit.boss ? 160 : unit.elite ? 55 : 22) * Math.max(1, (unit.power || ctx.power || 1));
    const variance = 0.85 + rng.next() * 0.4;
    return Math.round(base * variance * (1 + (ctx.goldFind || 0)));
  };

  L.xpFor = function (unit, ctx) {
    ctx = ctx || {};
    const base = (unit.boss ? 120 : unit.elite ? 42 : 18) * Math.max(1, unit.power || ctx.power || 1);
    return Math.round(base * (1 + (ctx.xpFind || 0)));
  };

  L.chest = function (rng, ctx) {
    ctx = ctx || {};
    const power = Math.max(1, ctx.power || 1);
    const gold = Math.round((70 + power * 34) * (0.85 + rng.next() * 0.5) * (1 + (ctx.goldFind || 0)));
    const gems = rng.chance(0.22 + Math.min(0.2, (ctx.find || 0) * 0.3)) ? Math.round(4 + power * 1.4 + rng.next() * 6) : 0;
    const count = rng.chance(0.35) ? 2 : 1;
    const items = [];
    for (let i = 0; i < count; i++) {
      const rar = L.rarityFor(rng, { luck: ctx.luck, depth: power, bonus: 1, min: power >= 10 ? 1 : 0 });
      items.push(L.itemFor(rng, Object.assign({}, ctx, { rarity: rar, level: ctx.level || power })));
    }
    const potion = rng.chance(0.4) ? 1 : 0;
    return { gold: gold, gems: gems, items: items, potion: potion };
  };

  L.shopStock = function (rng, level, opts) {
    opts = opts || {};
    const items = RL.Items.shopOffers(rng, level, opts.count || 3, { luck: 4 + (opts.luck || 0), levelBonus: opts.levelBonus || 0 });
    const potion = { id: 'potion', name: 'Ember Flask', desc: 'Heals 35% of max Health.', price: 120 + level * 18 };
    const reroll = { id: 'reroll', name: 'Re-roll stock', desc: 'New wares for this shop.', price: 90 + level * 8 };
    return { items: items, potion: potion, reroll: reroll };
  };

  /* gold sparkle helper for UI */
  L.rewardText = function (r) {
    const parts = [];
    if (r.gold) parts.push(U.fmt(r.gold) + ' Gold');
    if (r.gems) parts.push(r.gems + ' Gems');
    if (r.essence) parts.push(U.fmt(r.essence) + ' Essence');
    if (r.shards) parts.push(r.shards + ' Shards');
    return parts.join(' · ');
  };
})();
