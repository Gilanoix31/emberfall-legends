/* Player profile: stats, progression, inventory, quests, achievements */
(function () {
  'use strict';
  const RL = window.RL;
  const U = RL.U;

  const P = (RL.Profile = {});

  P.xpNeed = (level) => Math.round(95 * Math.pow(level, 1.42));

  P.heroBase = function (p) {
    const h = RL.hero(p.hero);
    const lvl = p.level;
    const asc = (p.heroes[p.hero] && p.heroes[p.hero].asc) || 0;
    const ascMult = 1 + asc * 0.05;
    const s = {
      hp: (h.base.hp + h.growth.hp * (lvl - 1)) * ascMult,
      atk: (h.base.atk + h.growth.atk * (lvl - 1)) * ascMult,
      def: (h.base.def + h.growth.def * (lvl - 1)) * ascMult,
      spd: h.base.spd + h.growth.spd * (lvl - 1),
      crit: h.base.crit,
      critDmg: h.base.critDmg,
      dodge: h.base.dodge,
      lifesteal: h.base.lifesteal,
      luck: h.base.luck,
      regen: h.base.regen + (h.growth.regen || 0) * (lvl - 1)
    };
    return s;
  };

  P.talentMods = function (p) {
    const out = {};
    for (const id in p.talents) {
      const node = RL.talent(id);
      if (!node) continue;
      const rank = p.talents[id] || 0;
      for (const k in node.mods) out[k] = (out[k] || 0) + node.mods[k] * rank;
    }
    return out;
  };

  P.computeStats = function (p) {
    const hero = RL.hero(p.hero);
    const s = P.heroBase(p);
    const flat = { atk: 0, hp: 0, def: 0, spd: 0, crit: 0, critDmg: 0, dodge: 0, lifesteal: 0, luck: 0, regen: 0, thorns: 0, gold: 0, xp: 0, find: 0, gemFind: 0, burn: 0, chill: 0, venom: 0 };
    // gear
    for (const slot of RL.Items.SLOTS) {
      const it = p.gear[slot.id];
      if (!it) continue;
      const gs = RL.Items.totalStats(it);
      for (const k in gs) if (k in flat) flat[k] += gs[k]; else flat[k] = (flat[k] || 0) + gs[k];
    }
    // talents
    const tm = P.talentMods(p);
    // hero passive
    const pm = (hero.passive && hero.passive.mods) || {};
    // pet
    const petBonus = {};
    if (p.pet && p.pets[p.pet]) {
      const pet = RL.pet(p.pet);
      const rank = p.pets[p.pet].rank || 1;
      const m = 1 + (rank - 1) * 0.25;
      if (pet) for (const k in pet.bonus) petBonus[k] = (petBonus[k] || 0) + pet.bonus[k] * m;
    }
    // mount
    const mountBonus = {};
    if (p.mount && p.mounts[p.mount]) {
      const m = RL.mount(p.mount);
      if (m) for (const k in m.bonus) mountBonus[k] = (mountBonus[k] || 0) + m.bonus[k];
    }

    const mods = {};
    [tm, pm, petBonus, mountBonus].forEach((m) => {
      for (const k in m) {
        if (k.endsWith('Pct')) mods[k] = (mods[k] || 0) + m[k]; // keep pct separate
        else mods[k] = (mods[k] || 0) + m[k];
      }
    });

    // endless blessings (bought with Ember Shards)
    const bless = (p.flags && p.flags.endlessUpgrades) || null;
    if (bless) {
      mods.hpPct = (mods.hpPct || 0) + (bless.hp || 0) * 0.04;
      mods.atkPct = (mods.atkPct || 0) + (bless.atk || 0) * 0.04;
      mods.find = (mods.find || 0) + (bless.find || 0) * 0.05;
      mods.luck = (mods.luck || 0) + (bless.find || 0) * 0.5;
    }

    const allPct = (mods.allPct || 0);
    const out = {
      maxHp: (s.hp + flat.hp) * (1 + (mods.hpPct || 0) + allPct),
      atk: (s.atk + flat.atk) * (1 + (mods.atkPct || 0) + allPct),
      def: (s.def + flat.def) * (1 + (mods.defPct || 0) + allPct),
      spd: s.spd + flat.spd + (mods.spd || 0),
      crit: U.clamp(s.crit + flat.crit + (mods.crit || 0), 0, 0.75),
      critDmg: s.critDmg + flat.critDmg + (mods.critDmg || 0),
      dodge: U.clamp(s.dodge + flat.dodge + (mods.dodge || 0), 0, 0.5),
      lifesteal: U.clamp(s.lifesteal + flat.lifesteal + (mods.lifesteal || 0), 0, 0.35),
      luck: s.luck + flat.luck + (mods.luck || 0),
      regen: s.regen + flat.regen + (mods.regen || 0),
      thorns: (flat.thorns || 0) + (mods.thorns || 0),
      thornsPct: (mods.thornsPct || 0),
      gold: (flat.gold || 0) + (mods.gold || 0),
      xp: (flat.xp || 0) + (mods.xp || 0),
      find: (flat.find || 0) + (mods.find || 0),
      gemFind: (mods.gemFind || 0),
      burn: (flat.burn || 0) + (mods.burn || 0),
      chill: (flat.chill || 0) + (mods.chill || 0),
      venom: (flat.venom || 0) + (mods.venom || 0),
      atkSpeed: (mods.atkSpeed || 0),
      skillCdr: (mods.skillCdr || 0),
      bossDmg: (mods.bossDmg || 0),
      shopDiscount: (mods.shopDiscount || 0),
      petDmg: (mods.petDmg || 0),
      petSpeed: (mods.petSpeed || 0),
      firstStrike: (mods.firstStrike || 0),
      startShield: (mods.startShield || 0),
      critHeal: (mods.critHeal || 0),
      potionBonus: (mods.potionBonus || 0),
      mods: mods
    };
    out.maxHp = Math.round(out.maxHp);
    out.atk = Math.round(out.atk);
    out.def = Math.round(out.def);
    out.spd = U.round(out.spd, 2);
    out.regen = U.round(out.regen, 1);
    out.thorns = Math.round(out.thorns);
    return out;
  };

  P.power = function (p) {
    const s = P.computeStats(p);
    return Math.round(
      s.atk * 3.1 + s.maxHp * 0.34 + s.def * 2.3 + s.spd * 9 +
      s.crit * 1100 + s.critDmg * 420 + s.dodge * 900 + s.lifesteal * 1000 +
      s.luck * 8 + s.regen * 5 + s.thorns * 3 + (s.gold + s.find + s.xp) * 100
    );
  };

  P.attackInterval = function (stats, extraSpeed) {
    const spd = Math.max(0, stats.spd);
    return Math.max(0.55, 2.45 / (1 + spd * 0.042)) / (1 + (stats.atkSpeed || 0) + (extraSpeed || 0));
  };

  P.heroSkillCdr = function (p) { return 1 / (1 + (P.computeStats(p).skillCdr || 0)); };

  /* ---------- currency ---------- */
  P.addCurrency = function (p, reward, opts) {
    opts = opts || {};
    let changed = false;
    if (reward.gold) { p.gold += reward.gold; changed = true; if (opts.track !== false) P.track(p, 'goldEarned', reward.gold); }
    if (reward.gems) { p.gems += reward.gems; changed = true; if (opts.track !== false) P.track(p, 'gemsEarned', reward.gems); }
    if (reward.essence) { p.essence += reward.essence; changed = true; if (opts.track !== false) P.track(p, 'essenceEarned', reward.essence); }
    if (reward.shards) { p.shards += reward.shards; changed = true; if (opts.track !== false) P.track(p, 'shardsEarned', reward.shards); }
    if (reward.keys) { p.keys = (p.keys || 0) + reward.keys; changed = true; }
    if (changed) { RL.Save.markDirty(); U.bus.emit('wallet'); }
    return changed;
  };

  P.canAfford = function (p, cost) {
    return (p.gold >= (cost.gold || 0)) && (p.gems >= (cost.gems || 0)) && (p.essence >= (cost.essence || 0)) && (p.shards >= (cost.shards || 0));
  };

  P.spend = function (p, cost) {
    if (!P.canAfford(p, cost)) return false;
    if (cost.gold) p.gold -= cost.gold;
    if (cost.gems) p.gems -= cost.gems;
    if (cost.essence) p.essence -= cost.essence;
    if (cost.shards) p.shards -= cost.shards;
    RL.Save.markDirty(); U.bus.emit('wallet');
    return true;
  };

  /* ---------- xp / level ---------- */
  P.addXp = function (p, amount) {
    amount = Math.round(amount);
    if (amount <= 0) return { levels: 0, level: p.level };
    p.xp += amount;
    let levels = 0;
    const cap = 60;
    while (p.level < cap && p.xp >= P.xpNeed(p.level)) {
      p.xp -= P.xpNeed(p.level);
      p.level++;
      levels++;
      p.gold += 120 * p.level;
      p.gems += 20 + p.level * 4;
      p.stats.level = p.level;
    }
    if (p.level >= cap) p.xp = Math.min(p.xp, P.xpNeed(cap) - 1);
    if (levels) {
      p.stats.level = p.level;
      U.bus.emit('levelup', levels);
    }
    RL.Save.markDirty();
    P.checkAchievements(p);
    return { levels: levels, level: p.level };
  };

  /* ---------- inventory ---------- */
  P.addItem = function (p, item, opts) {
    opts = opts || {};
    if (!item) return { added: false };
    P.track(p, 'itemsFound', 1);
    const rar = item.rarity || 0;
    if (rar > (p.stats.highestRarity || 0)) p.stats.highestRarity = rar;
    if (rar === 3) P.track(p, 'epicFound', 1);
    if (rar === 4) P.track(p, 'legendaryFound', 1);
    if (rar === 5) P.track(p, 'mythicFound', 1);
    if (rar === 6) P.track(p, 'primalFound', 1);

    const limit = 160;
    if (p.inventory.length >= limit) {
      // salvage the weakest unlocked item if the new one is better
      let worst = null, worstP = Infinity;
      for (const it of p.inventory) { if (it.locked) continue; const pw = RL.Items.power(it); if (pw < worstP) { worstP = pw; worst = it; } }
      if (worst && RL.Items.power(item) > worstP) {
        const sv = RL.Items.salvage(worst);
        p.essence += sv.essence;
        p.inventory.splice(p.inventory.indexOf(worst), 1);
        P.track(p, 'itemsSalvaged', 1);
        p.inventory.push(item);
      } else {
        const sv = RL.Items.salvage(item);
        p.essence += sv.essence;
        P.track(p, 'itemsSalvaged', 1);
        RL.Save.markDirty();
        return { added: false, salvaged: true, essence: sv.essence };
      }
    } else {
      p.inventory.push(item);
    }
    RL.Save.markDirty();
    P.checkAchievements(p);
    return { added: true, item: item };
  };

  P.equip = function (p, item) {
    if (!item || !item.slot) return false;
    const prev = p.gear[item.slot];
    const idx = p.inventory.indexOf(item);
    if (idx >= 0) p.inventory.splice(idx, 1);
    p.gear[item.slot] = item;
    if (prev) p.inventory.push(prev);
    P.checkFullGear(p);
    RL.Save.markDirty(); U.bus.emit('gear');
    return true;
  };

  P.unequip = function (p, slot) {
    const it = p.gear[slot];
    if (!it) return false;
    p.gear[slot] = null;
    p.inventory.push(it);
    RL.Save.markDirty(); U.bus.emit('gear');
    return true;
  };

  P.autoEquip = function (p) {
    let changed = 0;
    for (const slot of RL.Items.SLOTS) {
      const best = RL.Items.bestForSlot(p.inventory, slot.id);
      if (!best) continue;
      const cur = p.gear[slot.id];
      if (!cur || RL.Items.power(best) > RL.Items.power(cur)) {
        P.equip(p, best);
        changed++;
      }
    }
    if (changed) { U.bus.emit('toast', { text: 'Equipped ' + changed + ' upgrade' + (changed > 1 ? 's' : ''), kind: 'good', icon: 'check' }); }
    return changed;
  };

  P.salvageItem = function (p, item) {
    if (!item || item.locked) return null;
    const idx = p.inventory.indexOf(item);
    if (idx < 0) return null;
    const sv = RL.Items.salvage(item);
    p.essence += sv.essence;
    p.gold += sv.gold;
    p.inventory.splice(idx, 1);
    P.track(p, 'itemsSalvaged', 1);
    RL.Save.markDirty(); U.bus.emit('wallet');
    return sv;
  };

  P.salvageAll = function (p, maxRarity) {
    let total = { essence: 0, gold: 0, count: 0 };
    const keep = [];
    for (const it of p.inventory) {
      const equippedPower = p.gear[it.slot] ? RL.Items.power(p.gear[it.slot]) : -1;
      if (!it.locked && it.rarity <= maxRarity && RL.Items.power(it) <= equippedPower + 40) {
        const sv = RL.Items.salvage(it);
        total.essence += sv.essence; total.gold += sv.gold; total.count++;
      } else keep.push(it);
    }
    p.inventory = keep;
    p.essence += total.essence; p.gold += total.gold;
    if (total.count) { P.track(p, 'itemsSalvaged', total.count); U.bus.emit('wallet'); RL.Save.markDirty(); }
    return total;
  };

  P.upgradeItem = function (p, item) {
    if (!item || (item.plus || 0) >= 10) return { ok: false, reason: 'Max level' };
    const cost = RL.Items.upgradeCost(item);
    if (!P.spend(p, cost)) return { ok: false, reason: 'Not enough Gold or Essence', cost: cost };
    item.plus = (item.plus || 0) + 1;
    const base = RL.Items.base(item.baseId);
    item.name = RL.Items.generate ? item.name.replace(/ \+\d+$/, '') + ' +' + item.plus : item.name + ' +1';
    item.power = RL.Items.power(item);
    P.track(p, 'itemsCrafted', 1);
    RL.Save.markDirty(); U.bus.emit('gear');
    return { ok: true, item: item, cost: cost };
  };

  P.reforgeItem = function (p, rng, item) {
    if (!item) return { ok: false };
    const cost = RL.Items.reforgeCost(item);
    if (!P.spend(p, cost)) return { ok: false, reason: 'Not enough Essence', cost: cost };
    const fresh = RL.Items.generate(rng, { level: item.lvl, slot: item.slot, rarity: item.rarity });
    item.affixes = fresh.affixes;
    item.stats = fresh.stats;
    item.name = fresh.name.replace(/ \+\d+$/, '') + (item.plus ? ' +' + item.plus : '');
    item.power = RL.Items.power(item);
    P.track(p, 'itemsCrafted', 1);
    RL.Save.markDirty(); U.bus.emit('gear');
    return { ok: true, item: item, cost: cost };
  };

  P.checkFullGear = function (p) {
    if (p.stats.fullGear) return;
    const all = RL.Items.SLOTS.every((s) => p.gear[s.id]);
    if (all) { p.stats.fullGear = 1; P.checkAchievements(p); }
  };

  /* ---------- heroes / pets / mounts / cosmetics ---------- */
  P.unlockHero = function (p, id, silent) {
    if (!p.heroes[id]) p.heroes[id] = { unlocked: false, asc: 0 };
    if (p.heroes[id].unlocked) return false;
    p.heroes[id].unlocked = true;
    RL.Save.markDirty();
    if (!silent) U.bus.emit('toast', { text: 'Hero unlocked: ' + RL.hero(id).name, kind: 'gold', icon: 'star' });
    return true;
  };

  P.ascendHero = function (p, id) {
    const h = p.heroes[id];
    if (!h || !h.unlocked) return { ok: false };
    if ((h.asc || 0) >= 10) return { ok: false, reason: 'Max ascension' };
    const cost = { essence: 300 + (h.asc || 0) * 240, gold: 2000 + (h.asc || 0) * 1600 };
    if (!P.spend(p, cost)) return { ok: false, reason: 'Not enough Essence or Gold', cost: cost };
    h.asc = (h.asc || 0) + 1;
    RL.Save.markDirty(); U.bus.emit('gear');
    return { ok: true, cost: cost };
  };

  P.spendTalent = function (p, id) {
    const node = RL.talent(id);
    if (!node) return { ok: false, reason: 'Unknown talent' };
    if (!RL.talentUnlocked(p, node)) return { ok: false, reason: 'Unlock the previous talent first' };
    const rank = p.talents[id] || 0;
    if (rank >= node.max) return { ok: false, reason: 'Already maxed' };
    if (RL.talentPoints(p) <= 0) return { ok: false, reason: 'No talent points - gain a level first' };
    p.talents[id] = rank + 1;
    RL.Save.markDirty(); U.bus.emit('gear');
    return { ok: true, rank: rank + 1 };
  };

  P.respecTalents = function (p) {
    const spent = Object.values(p.talents).reduce((a, b) => a + b, 0);
    if (!spent) return { ok: false, reason: 'Nothing to reset' };
    const cost = { gold: 2000 + p.level * 250 };
    if (!P.spend(p, cost)) return { ok: false, reason: 'Not enough Gold', cost: cost };
    p.talents = {};
    RL.Save.markDirty(); U.bus.emit('gear');
    return { ok: true, refunded: spent, cost: cost };
  };

  P.unlockPet = function (p, id) {
    if (p.pets[id]) {
      const gained = 120 + (RL.pet(id) ? RL.pet(id).rarity * 60 : 0);
      p.essence += gained;
      RL.Save.markDirty();
      return { duplicate: true, essence: gained };
    }
    p.pets[id] = { rank: 1 };
    if (!p.pet) p.pet = id;
    p.stats.petsOwned = Object.keys(p.pets).length;
    P.checkAchievements(p);
    RL.Save.markDirty();
    return { duplicate: false };
  };

  P.trainPet = function (p, id) {
    const st = p.pets[id];
    if (!st) return { ok: false };
    if ((st.rank || 1) >= 5) return { ok: false, reason: 'Max bond' };
    const cost = { essence: 200 * Math.pow(2, (st.rank || 1)), gold: 2500 * (st.rank || 1) };
    if (!P.spend(p, cost)) return { ok: false, reason: 'Not enough Essence or Gold', cost: cost };
    st.rank = (st.rank || 1) + 1;
    RL.Save.markDirty(); U.bus.emit('gear');
    return { ok: true, cost: cost, rank: st.rank };
  };

  P.unlockMount = function (p, id) {
    if (p.mounts[id]) return { duplicate: true };
    p.mounts[id] = { owned: true };
    if (!p.mount) p.mount = id;
    RL.Save.markDirty();
    return { duplicate: false };
  };

  P.cosmeticOwned = (p, id) => !!(p.cosmetics.owned && p.cosmetics.owned.includes(id));

  P.grantCosmetic = function (p, id) {
    if (!RL.cosmetic(id)) return false;
    if (P.cosmeticOwned(p, id)) return false;
    p.cosmetics.owned.push(id);
    p.stats.cosmeticsOwned = p.cosmetics.owned.length;
    P.checkAchievements(p);
    RL.Save.markDirty();
    return true;
  };

  P.buyCosmetic = function (p, id) {
    const c = RL.cosmetic(id);
    if (!c) return { ok: false, reason: 'Unknown item' };
    if (P.cosmeticOwned(p, id)) return { ok: false, reason: 'Already owned' };
    const price = c.price || 0;
    if (price === 0) { P.grantCosmetic(p, id); return { ok: true }; }
    if (!P.spend(p, price)) return { ok: false, reason: 'Not enough currency', cost: price };
    P.grantCosmetic(p, id);
    return { ok: true };
  };

  P.equipCosmetic = function (p, id) {
    const c = RL.cosmetic(id);
    if (!c || !P.cosmeticOwned(p, id)) return false;
    const eq = p.cosmetics.equipped;
    if (c.kind === 'skin') eq.skin[c.hero] = id;
    else if (c.kind === 'dice') eq.dice = id;
    else if (c.kind === 'board') eq.board = id;
    else if (c.kind === 'trail') eq.trail = id;
    else if (c.kind === 'title') eq.title = id;
    RL.Save.markDirty();
    return true;
  };

  P.skinForHero = function (p, heroId) {
    const eq = p.cosmetics.equipped.skin || {};
    const id = eq[heroId];
    const c = id && RL.cosmetic(id) ? RL.cosmetic(id) : null;
    if (c) return c;
    return RL.cosmetic(heroId + '_default') || null;
  };

  P.cosmetic = function (p, kind) {
    const eq = p.cosmetics.equipped;
    const id = kind === 'skin' ? null : eq[kind];
    if (id) return RL.cosmetic(id);
    if (kind === 'dice') return RL.cosmetic('dice_bone');
    if (kind === 'board') return RL.cosmetic('board_ashen');
    if (kind === 'trail') return RL.cosmetic('trail_ember');
    return null;
  };

  /* ---------- daily ---------- */
  P.ensureDaily = function (p) {
    const today = U.today();
    if (p.quests.date === today) return false;
    const pool = RL.DAILY_QUESTS.slice();
    const rng = new U.Rng(U.hashString(today + p.createdAt));
    const list = [];
    for (let i = 0; i < 3 && pool.length; i++) {
      const q = rng.pick(pool);
      pool.splice(pool.indexOf(q), 1);
      const scale = 1 + Math.min(3, p.level * 0.05);
      list.push({
        id: q.id,
        prog: 0,
        target: Math.max(1, Math.round(q.target * scale)),
        claimed: false
      });
    }
    p.quests.list = list;
    p.quests.date = today;
    p.quests.claimed = [];
    p.flags.dailyGift = false;
    RL.Save.markDirty();
    return true;
  };

  P.claimQuest = function (p, id) {
    const q = p.quests.list.find((x) => x.id === id);
    if (!q || q.claimed || q.prog < q.target) return { ok: false };
    const def = RL.quest(id);
    q.claimed = true;
    const scale = 1 + p.level * 0.08;
    const reward = {
      gems: Math.round(def.reward.gems * scale),
      gold: Math.round((def.reward.gold || 0) * scale)
    };
    P.addCurrency(p, reward);
    U.bus.emit('toast', { text: 'Quest complete: +' + reward.gems + ' Gems', kind: 'gold', icon: 'gem' });
    RL.Save.markDirty();
    return { ok: true, reward: reward };
  };

  /* ---------- tracking / achievements ---------- */
  P.track = function (p, metric, amount) {
    if (!metric) return;
    amount = amount == null ? 1 : amount;
    p.stats[metric] = (p.stats[metric] || 0) + amount;
    if (p.quests && p.quests.list) {
      for (const q of p.quests.list) {
        const def = RL.quest(q.id);
        if (!def || def.metric !== metric || q.claimed) continue;
        q.prog = Math.min(q.target, q.prog + amount);
        U.bus.emit('quests');
      }
    }
    P.checkAchievements(p);
    RL.Save.markDirty();
  };

  P.setStatMax = function (p, metric, value) {
    if (metric === 'endlessBest') {
      if (!p.endless) p.endless = { best: 0, runs: 0, floor: 0 };
      if ((p.endless.best || 0) >= value) return;
      p.endless.best = value;
      p.endless.floor = value;
      p.stats.endlessBest = value;
      P.checkAchievements(p);
      RL.Save.markDirty();
      return;
    }
    if ((p.stats[metric] || 0) >= value) return;
    p.stats[metric] = value;
    P.checkAchievements(p);
    RL.Save.markDirty();
  };

  P.checkAchievements = function (p) {
    if (!p.achievements) p.achievements = {};
    for (const a of RL.ACHIEVEMENTS) {
      if (p.achievements[a.id]) continue;
      let val = p.stats[a.metric];
      if (a.metric === 'petsOwned') val = Object.keys(p.pets).length;
      if (a.metric === 'cosmeticsOwned') val = p.cosmetics.owned.length;
      if (a.metric === 'level') val = p.level;
      if (a.metric === 'fullGear') val = p.stats.fullGear;
      if (a.metric === 'endlessBest') val = p.endless.best;
      if (a.metric === 'chapter1') val = p.stats.chapter1;
      if (a.metric === 'chapter2') val = p.stats.chapter2;
      if (a.metric === 'chapter3') val = p.stats.chapter3;
      if (a.metric === 'chapter4') val = p.stats.chapter4;
      if (a.metric === 'pulls') val = p.gacha.pulls;
      if ((val || 0) >= a.target) {
        p.achievements[a.id] = Date.now();
        if (a.reward && a.reward.gems) {
          p.gems += a.reward.gems;
          p.stats.gemsEarned = (p.stats.gemsEarned || 0) + a.reward.gems;
        }
        U.bus.emit('toast', { text: 'Achievement: ' + a.name + ' (+' + (a.reward.gems || 0) + ' Gems)', kind: 'gold', icon: 'star' });
        RL.Save.markDirty();
      }
    }
  };

  /* ---------- story ---------- */
  P.stageStars = (p, id) => (p.story.cleared[id] && p.story.cleared[id].stars) || 0;
  P.stageCleared = (p, id) => !!p.story.cleared[id];
  P.chapterUnlocked = function (p, chapterId) {
    const ch = RL.chapter(chapterId);
    if (!ch || !ch.unlock) return true;
    return RL.chapter(ch.unlock).stages.every((s) => P.stageCleared(p, s.id));
  };
  P.stageUnlocked = function (p, id) {
    const st = RL.storyStage(id);
    if (!st) return false;
    const ch = RL.chapter(st.chapter);
    if (!P.chapterUnlocked(p, ch.id)) return false;
    const idx = ch.stages.indexOf(st);
    if (idx === 0) return true;
    return P.stageCleared(p, ch.stages[idx - 1].id);
  };
  P.nextStage = function (p) {
    for (const ch of RL.CHAPTERS) {
      if (!P.chapterUnlocked(p, ch.id)) continue;
      for (const st of ch.stages) {
        if (!P.stageCleared(p, st.id)) return st;
      }
    }
    return null;
  };
  P.clearStage = function (p, id, stars) {
    const prev = p.story.cleared[id];
    const best = Math.max(prev ? prev.stars : 0, stars || 1);
    p.story.cleared[id] = { stars: best, at: Date.now() };
    const ch = RL.chapter(RL.storyStage(id).chapter);
    if (ch.stages.every((s) => P.stageCleared(p, s.id))) {
      const metric = 'chapter' + ch.numeral.replace('I', '1').replace('II', '2').replace('III', '3').replace('IV', '4');
      const map = { I: 'chapter1', II: 'chapter2', III: 'chapter3', IV: 'chapter4' };
      p.stats[map[ch.numeral]] = 1;
      if (ch.id === 'ch1') { P.unlockHero(p, 'kael', true); }
      if (ch.id === 'ch2') { P.unlockHero(p, 'lyra', true); }
      if (ch.id === 'ch3') { P.unlockHero(p, 'solenne', true); }
      U.bus.emit('chapter-clear', ch.id);
    }
    P.checkAchievements(p);
    RL.Save.markDirty();
    return best;
  };

  /* ---------- idle gift / catch-up ---------- */
  P.dailyGift = function (p) {
    if (p.flags.dailyGift) return null;
    p.flags.dailyGift = true;
    const reward = { gems: 120 + p.level * 4, gold: 800 + p.level * 120 };
    P.addCurrency(p, reward);
    RL.Save.markDirty();
    return reward;
  };

  P.weaponName = function (p) {
    const it = p.gear.weapon;
    return it ? it.name : 'Bare Hands';
  };
})();
