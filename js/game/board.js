/* Run state, board generation and board rendering */
(function () {
  'use strict';
  const RL = window.RL;
  const U = RL.U;
  const R = RL.Render;

  /* =====================================================================
     RUN
     ===================================================================== */
  const Run = (RL.Run = {});

  Run.start = function (profile, opts) {
    opts = opts || {};
    const rng = new U.Rng((opts.seed || (Date.now() ^ (Math.random() * 1e9))) >>> 0);
    const run = {
      id: U.uid('run'),
      mode: opts.mode || 'story',
      stageId: opts.stageId || null,
      chapterId: opts.chapterId || null,
      floor: opts.floor || 1,
      power: 1,
      seed: rng.seed,
      rng: rng,
      pos: 0,
      tiles: [],
      relics: [],
      buffs: [],
      potions: 3,
      gold: 0,
      gems: 0,
      xp: 0,
      shards: 0,
      kills: 0,
      loot: [],
      hp: 0,
      maxHp: 1,
      stats: null,
      mods: {},
      modifier: RL.MODIFIERS.calm,
      stage: null,
      bossDefeated: false,
      done: false,
      busy: false,
      startedAt: Date.now(),
      turns: 0,
      rollCount: 0,
      lastEvents: [],
      shopDiscount: 0,
      potionCap: 3,
      story: !!opts.stageId,
      endless: opts.mode === 'endless'
    };
    if (run.mode === 'story') {
      const st = RL.storyStage(opts.stageId);
      if (!st) return null;
      run.stage = st;
      run.power = st.power;
      run.modifier = RL.modifier(st.modifier);
      run.mods = run.modifier.mods || {};
    } else {
      run.power = opts.power || (run.floor + Math.max(1, Math.floor(profile.level * 0.6)));
      const mods = Object.keys(RL.MODIFIERS).filter((k) => k !== 'calm');
      const poolRng = new U.Rng(run.seed ^ 0xabcdef);
      run.modifier = RL.MODIFIERS[run.floor % 5 === 0 ? 'calm' : poolRng.pick(mods)];
      run.mods = run.modifier.mods || {};
    }
    run.stats = RL.Combat.runStats(profile, run);
    run.maxHp = run.stats.maxHp;
    run.potions = 3 + (run.stats.mods && run.stats.mods.potionBonus ? run.stats.mods.potionBonus : 0);
    run.potionCap = run.potions;
    run.hp = run.maxHp;
    Run.genBoard(run);
    return run;
  };

  Run.recalc = function (run, profile) {
    const prevMax = run.maxHp;
    run.stats = RL.Combat.runStats(profile, run);
    run.maxHp = run.stats.maxHp;
    if (run.hp > run.maxHp) run.hp = run.maxHp;
    if (prevMax > 0 && run.maxHp !== prevMax) run.hp = Math.round(run.hp * (run.maxHp / prevMax));
  };

  Run.genBoard = function (run) {
    const rng = run.rng;
    const size = run.mode === 'endless' ? 20 : (run.stage ? run.stage.tiles : 26);
    const tiles = [];
    for (let i = 0; i < size; i++) {
      tiles.push({ i: i, type: 'empty', done: false, seen: false, payload: null });
    }
    tiles[0].type = 'start'; tiles[0].done = true; tiles[0].seen = true;
    tiles[size - 1].type = 'boss'; tiles[size - 1].seen = true;
    const mid = [];
    const chestCount = (run.stage ? run.stage.chests : 2) + ((run.mods && run.mods.extraChest) || 0);
    for (let i = 0; i < chestCount; i++) mid.push('treasure');
    const restCount = Math.max(1, Math.round(size / 11));
    for (let i = 0; i < restCount; i++) mid.push('rest');
    mid.push('shop', 'shop', 'skillbook', 'skillbook');
    const elites = (run.stage ? run.stage.elite : 1) + (run.mode === 'endless' ? Math.floor(run.floor / 3) : 0);
    for (let i = 0; i < Math.max(1, elites); i++) mid.push('elite');
    const pool = ['enemy', 'enemy', 'enemy', 'enemy', 'enemy', 'enemy', 'buff', 'buff', 'debuff', 'minigame', 'minigame', 'event', 'event', 'event', 'secret'];
    while (mid.length < size - 2) mid.push(rng.pick(pool));

    // shuffle deterministically but keep some rhythm
    const shuffled = rng.shuffle(mid);
    let mi = 0;
    for (let i = 1; i < size - 1; i++) {
      tiles[i].type = shuffled[mi++ % shuffled.length];
    }
    // guarantee a rest before boss and no shop/rest at index 1
    tiles[size - 2].type = 'rest';
    if (tiles[1].type === 'shop' || tiles[1].type === 'rest') tiles[1].type = 'enemy';
    // spread elites not on adjacent boss
    run.tiles = tiles;
    run.pos = 0;
    run.boardFloor = run.floor;
  };

  Run.currentTile = (run) => run.tiles[run.pos] || run.tiles[0];
  Run.canRoll = (run) => !run.done && !run.busy && run.tiles[run.pos] && run.tiles[run.pos].done;

  Run.rollSteps = function (run) {
    let steps = run.rng.int(1, 6);
    const min = (run.stats.mods && run.stats.mods.diceMin) || 0;
    if (steps < min) steps = min;
    return steps;
  };

  /* ---------- enemy composition ---------- */
  Run.enemiesFor = function (run, tile) {
    const rng = run.rng;
    const power = run.power + (run.mode === 'endless' ? Math.max(0, run.floor - 1) * 0.7 : 0);
    const extra = (run.mods && run.mods.extraEnemy) || 0;
    if (tile.type === 'boss') {
      if (run.mode === 'story' && !run.stage.boss) {
        /* non-boss stages end on an elite guardian drawn from the local pool */
        const guardian = RL.makeUnit(rng.pick(RL.ENEMY_POOL(power)), power + 0.6, { elite: true });
        guardian.name = guardian.name.replace(/^Elite /, '') + ' Guardian';
        return [guardian];
      }
      const bossId = run.mode === 'story' ? (run.stage.boss || 'b_warden') : RL.BOSSES[run.floor % RL.BOSSES.length].id;
      const def = RL.boss(bossId);
      const unit = RL.makeUnit(def, run.stage ? (run.stage.bossPower || power + 1) : power + 1, { boss: true });
      unit.mods = Object.assign({}, unit.mods, {});
      const list = [unit];
      if (run.mode === 'endless' && run.floor >= 10) list.push(RL.makeUnit(rng.pick(RL.ENEMY_POOL(power)), power * 0.7, { elite: true }));
      return list;
    }
    const def = rng.pick(RL.ENEMY_POOL(power));
    if (tile.type === 'elite') {
      return [RL.makeUnit(def, power + 0.5, { elite: true })];
    }
    const count = 1 + extra + (rng.chance(0.35) ? 1 : 0);
    const out = [];
    for (let i = 0; i < count; i++) out.push(RL.makeUnit(rng.pick(RL.ENEMY_POOL(power)), power, {}));
    return out;
  };

  Run.battleCtx = function (run) {
    const mods = run.mods || {};
    return {
      power: run.power,
      enemyHpBonus: mods.enemyHp || 0,
      enemySpeed: mods.enemySpeed || 0,
      enemyDodge: mods.enemyDodge || 0,
      enemyThorns: mods.enemyThorns || 0,
      enemyRevive: mods.enemyRevive || 0,
      enemyBurn: mods.enemyBurn || 0,
      enemyChill: mods.enemyChill || 0
    };
  };

  Run.onBattleEnd = function (run, profile, tile, result) {
    if (!result.win) {
      run.hp = 0;
      return { win: false };
    }
    run.hp = Math.max(1, Math.round(result.hp));
    run.kills += result.kills || 0;
    const units = run._lastUnits || [];
    const ctx = {
      power: run.power,
      luck: run.stats.luck,
      find: run.stats.find,
      goldFind: run.stats.gold,
      xpFind: run.stats.xp,
      level: Math.max(1, Math.round(run.power + profile.level * 0.55)),
      extraLoot: (run.stats.mods && run.stats.mods.extraLoot) || 0
    };
    const gold = units.reduce((a, u) => a + RL.Loot.goldFor(run.rng, u, ctx), 0) + Math.round(run.power * 8);
    const xp = units.reduce((a, u) => a + RL.Loot.xpFor(u, ctx), 0);
    const items = RL.Loot.battleDrops(run.rng, units, ctx);
    run.gold += gold;
    run.xp += xp;
    for (const it of items) { run.loot.push(it); RL.Profile.addItem(profile, it); }
    const heal = (run.stats.mods && run.stats.mods.healOnWin) || 0;
    if (heal) run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * heal));
    RL.Profile.track(profile, 'battlesWon', 1);
    const pow = tile.type === 'boss' ? 1 : 0;
    if (tile.type === 'elite') RL.Profile.track(profile, 'elitesKilled', 1);
    if (tile.type === 'boss') {
      RL.Profile.track(profile, 'bossesKilled', 1);
      run.bossDefeated = true;
    }
    RL.Profile.track(profile, 'enemiesKilled', (result.kills || units.length) + pow);
    return { win: true, gold: gold, xp: xp, items: items, result: result };
  };

  Run.openChest = function (run, profile) {
    const ctx = {
      power: run.power,
      luck: run.stats.luck,
      find: run.stats.find,
      goldFind: run.stats.gold,
      level: Math.max(1, Math.round(run.power + profile.level * 0.5))
    };
    const chest = RL.Loot.chest(run.rng, ctx);
    run.gold += chest.gold;
    run.gems += chest.gems;
    if (chest.potion) run.potions = Math.min(run.potionCap + 2, run.potions + 1);
    for (const it of chest.items) { run.loot.push(it); RL.Profile.addItem(profile, it); }
    RL.Profile.track(profile, 'chestsOpened', 1);
    return chest;
  };

  Run.shopFor = function (run, profile) {
    const discount = (run.stats.mods && run.stats.mods.shopDiscount) || 0;
    const stock = RL.Loot.shopStock(run.rng, Math.max(1, Math.round(run.power + profile.level * 0.4)), { luck: run.stats.luck, count: 3 });
    const apply = (price) => Math.max(1, Math.round(price * (1 - Math.min(0.5, discount))));
    stock.items.forEach((it) => { it.price = apply(it.price); });
    stock.potion.price = apply(stock.potion.price);
    stock.reroll.price = apply(stock.reroll.price);
    stock.heal = { price: apply(90 + run.power * 12), amount: 0.28 };
    return stock;
  };

  Run.buyShopItem = function (run, profile, shop, item) {
    if (run.gold < item.price) return { ok: false, reason: 'Not enough Gold' };
    run.gold -= item.price;
    shop.items.splice(shop.items.indexOf(item), 1);
    run.loot.push(item); RL.Profile.addItem(profile, item);
    return { ok: true, item: item };
  };

  Run.buyPotion = function (run, shop) {
    if (run.potions >= run.potionCap + 2) return { ok: false, reason: 'Belt is full' };
    if (run.gold < shop.potion.price) return { ok: false, reason: 'Not enough Gold' };
    run.gold -= shop.potion.price;
    run.potions++;
    return { ok: true };
  };

  Run.buyHeal = function (run, shop) {
    if (run.gold < shop.heal.price) return { ok: false, reason: 'Not enough Gold' };
    if (run.hp >= run.maxHp) return { ok: false, reason: 'Already at full Health' };
    run.gold -= shop.heal.price;
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * shop.heal.amount));
    return { ok: true };
  };

  Run.BUFFS = [
    { id: 'b_atk', name: 'Ember Fury', icon: 'flame', desc: '+18% Attack for this run.', mods: { atkPct: 0.18 } },
    { id: 'b_hp', name: 'Stone Skin', icon: 'armor', desc: '+18% max Health for this run.', mods: { hpPct: 0.18 } },
    { id: 'b_crit', name: 'Hunter\u2019s Eye', icon: 'target', desc: '+8% Crit Chance for this run.', mods: { crit: 0.08 } },
    { id: 'b_dodge', name: 'Wind Step', icon: 'wind', desc: '+7% Dodge for this run.', mods: { dodge: 0.07 } },
    { id: 'b_spd', name: 'Quickblood', icon: 'boots', desc: '+2 Speed for this run.', mods: { spd: 2 } },
    { id: 'b_life', name: 'Crimson Vow', icon: 'heart', desc: '+7% Lifesteal for this run.', mods: { lifesteal: 0.07 } },
    { id: 'b_gold', name: 'Golden Path', icon: 'coin', desc: '+30% Gold Find for this run.', mods: { gold: 0.30 } },
    { id: 'b_find', name: 'Seeker', icon: 'gem', desc: '+20% Drop Find for this run.', mods: { find: 0.2 } },
    { id: 'b_regen', name: 'Mending Aura', icon: 'heart', desc: '+6 Health regen for this run.', mods: { regen: 6 } },
    { id: 'b_def', name: 'Ironhide', icon: 'shield', desc: '+25% Defense for this run.', mods: { defPct: 0.25 } }
  ];

  Run.buffChoices = function (run) {
    const pool = run.rng.shuffle(Run.BUFFS.filter((b) => !run.buffs.find((x) => x.id === b.id))).slice(0, 2);
    return pool;
  };

  Run.applyBuff = function (run, profile, buff) {
    run.buffs.push(buff);
    Run.recalc(run, profile);
    if (buff.mods.hpPct) run.hp = Math.min(run.maxHp, Math.round(run.hp + run.maxHp * 0.1));
  };

  Run.applyRelic = function (run, profile, relic) {
    run.relics.push(relic);
    Run.recalc(run, profile);
    run.potions = Math.min(run.potionCap + 2, run.potions + ((relic.mods && relic.mods.potionBonus) || 0));
  };

  Run.relicChoices = function (run) {
    return RL.relicChoices(run.rng, 3, run, run.stats ? run.stats.luck : 0);
  };

  Run.debuffFor = function (run) {
    const opts = [
      { id: 'd_hp', name: 'Blood Toll', desc: 'Lose 15% of current Health.', icon: 'heart' },
      { id: 'd_gold', name: 'Pilfered Purse', desc: 'Lose 25% of run Gold.', icon: 'coin' },
      { id: 'd_fight', name: 'Ambush', desc: 'Fight an elite for a chance at loot.', icon: 'skull' },
      { id: 'd_curse', name: 'Cursed Mark', desc: 'Lose 10% Attack for this run, gain 2 Gems.', icon: 'venom' }
    ];
    return run.rng.shuffle(opts).slice(0, 3);
  };

  Run.applyDebuff = function (run, profile, choice) {
    if (choice.id === 'd_hp') {
      run.hp = Math.max(1, run.hp - Math.round(run.hp * 0.15));
      return { text: 'You lose ' + Math.round(run.hp * 0) + ' Health.' };
    }
    if (choice.id === 'd_gold') {
      const lost = Math.round(run.gold * 0.25);
      run.gold -= lost;
      return { text: 'Lost ' + U.fmt(lost) + ' Gold.' };
    }
    if (choice.id === 'd_curse') {
      run.buffs.push({ id: 'curse_' + Date.now(), name: 'Cursed Mark', icon: 'venom', desc: '-10% Attack', mods: { atkPct: -0.10 } });
      run.gems += 2;
      Run.recalc(run, profile);
      return { text: 'Gained 2 Gems.' };
    }
    return { text: 'Fight!' };
  };

  Run.EVENTS = [
    {
      id: 'shrine', title: 'Shrine of Ash', text: 'A little shrine stands unburnt in the middle of the road. Someone still leaves offerings.',
      choices: [
        { id: 'pray', label: 'Pray', desc: 'Heal 30% Health.' },
        { id: 'take', label: 'Take the offerings', desc: 'Gain Gold, but lose 10% Health.' },
        { id: 'leave', label: 'Walk on', desc: 'Nothing happens.' }
      ]
    },
    {
      id: 'merchant', title: 'The Dying Merchant', text: 'A merchant pinned under a cart waves you over. His wares are still in one piece.',
      choices: [
        { id: 'help', label: 'Help him', desc: 'Lose 200 Gold, gain a potion and 20% Health.' },
        { id: 'rob', label: 'Rob him', desc: 'Gain a random item. Lose 12% Health.' },
        { id: 'leave', label: 'Leave', desc: 'Nothing happens.' }
      ]
    },
    {
      id: 'chest', title: 'The Locked Chest', text: 'A chest bound in chains. The lock is old, but the chains are not.',
      choices: [
        { id: 'force', label: 'Force it open', desc: 'Lose 10% Health, gain a random item.' },
        { id: 'leave', label: 'Leave it', desc: 'Nothing happens.' }
      ]
    },
    {
      id: 'wisp', title: 'Caged Wisp', text: 'A wisp of living fire beats against a glass jar. It looks at you.',
      choices: [
        { id: 'free', label: 'Free it', desc: 'Heal 25% Health and gain 1 Luck this run.' },
        { id: 'drain', label: 'Drain it', desc: 'Gain +10% Attack this run.' }
      ]
    },
    {
      id: 'coin', title: 'The Whispering Coin', text: 'A gold coin lies in the road, whispering a name that is almost yours.',
      choices: [
        { id: 'take', label: 'Take it', desc: 'Gain 150 Gold and +1 Luck this run.' },
        { id: 'burn', label: 'Melt it', desc: 'Gain 60 XP.' }
      ]
    },
    {
      id: 'smith', title: 'Wandering Smith', text: 'A smith with no forge offers to sharpen what you carry. Her hands are very cold.',
      choices: [
        { id: 'sharpen', label: 'Let her work', desc: '+8% Attack and +8% Crit Damage this run.' },
        { id: 'pay', label: 'Pay for haste', desc: 'Lose 300 Gold, +3 Speed this run.' }
      ]
    }
  ];

  Run.pickEvent = function (run) { return run.rng.pick(Run.EVENTS); };

  Run.resolveEvent = function (run, profile, ev, choiceId) {
    const mod = (m) => { run.buffs.push({ id: 'e_' + Date.now() + '_' + Math.random(), name: ev.title, icon: 'star', desc: 'Event bonus', mods: m }); Run.recalc(run, profile); };
    const heal = (f) => { run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * f)); };
    const hurt = (f) => { run.hp = Math.max(1, run.hp - Math.round(run.maxHp * f)); };
    if (ev.id === 'shrine') {
      if (choiceId === 'pray') { heal(0.3); return { text: 'You feel the ash lift a little. +30% Health.' }; }
      if (choiceId === 'take') { const g = 150 + run.power * 40; run.gold += g; hurt(0.1); return { text: 'You pocket ' + U.fmt(g) + ' Gold. The shrine goes cold. -10% Health.' }; }
    }
    if (ev.id === 'merchant') {
      if (choiceId === 'help') {
        if (run.gold >= 200) {
          run.gold -= 200; run.potions++; heal(0.2);
          return { text: 'He presses a flask into your hand. +1 potion, +20% Health.' };
        }
        hurt(0.12); return { text: 'You have nothing to give. He curses you. -12% Health.' };
      }
      if (choiceId === 'rob') { const it = RL.Loot.itemFor(run.rng, { level: run.power, luck: run.stats.luck, power: run.power }); run.loot.push(it); RL.Profile.addItem(profile, it); hurt(0.12); return { text: 'You take ' + it.name + '. -12% Health.', item: it }; }
    }
    if (ev.id === 'chest') {
      if (choiceId === 'force') { const it = RL.Loot.itemFor(run.rng, { level: run.power, luck: run.stats.luck + 5, power: run.power }); run.loot.push(it); RL.Profile.addItem(profile, it); hurt(0.1); return { text: 'The lid gives. You find ' + it.name + '. -10% Health.', item: it }; }
    }
    if (ev.id === 'wisp') {
      if (choiceId === 'free') { heal(0.25); mod({ luck: 1 }); return { text: 'The wisp circles you once and settles on your shoulder. +25% Health, +1 Luck.' }; }
      if (choiceId === 'drain') { mod({ atkPct: 0.1 }); return { text: 'The light goes into your hands. +10% Attack.' }; }
    }
    if (ev.id === 'coin') {
      if (choiceId === 'take') { run.gold += 150; mod({ luck: 1 }); return { text: 'The coin is warm. +150 Gold, +1 Luck.' }; }
      if (choiceId === 'burn') { run.xp += 60; return { text: 'It screams briefly. +60 XP.' }; }
    }
    if (ev.id === 'smith') {
      if (choiceId === 'sharpen') { mod({ atkPct: 0.08, critDmg: 0.08 }); return { text: 'Your weapon hums. +8% Attack, +8% Crit Damage.' }; }
      if (choiceId === 'pay') {
        if (run.gold >= 300) { run.gold -= 300; mod({ spd: 3 }); return { text: 'She works fast. +3 Speed.' }; }
        return { text: 'You cannot afford it. She shrugs.' };
      }
    }
    return { text: 'Nothing happens.' };
  };

  Run.minigame = function (run) {
    const stake = Math.max(20, Math.round(run.gold * 0.15));
    return {
      title: 'Dice Altar',
      text: 'A stone altar with two worn dice. The stake is ' + U.fmt(stake) + ' Gold. Roll 7 or higher to double it.',
      stake: stake
    };
  };

  Run.playMinigame = function (run, stake) {
    if (run.gold < stake) return { ok: false, reason: 'Not enough Gold' };
    run.gold -= stake;
    const a = run.rng.int(1, 6), b = run.rng.int(1, 6);
    const total = a + b;
    if (total >= 7) { const win = stake * 2; run.gold += win; return { ok: true, a: a, b: b, total: total, win: win, won: true }; }
    return { ok: true, a: a, b: b, total: total, win: 0, won: false };
  };

  Run.rest = function (run, profile, mode) {
    if (mode === 'heal') {
      run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.35));
      return { text: 'You rest by the fire. +35% Health.' };
    }
    if (mode === 'train') {
      run.buffs.push({ id: 'rest_atk_' + Date.now(), name: 'Drilled', icon: 'sword', desc: '+10% Attack', mods: { atkPct: 0.1 } });
      Run.recalc(run, profile);
      return { text: 'You drill until dawn. +10% Attack.' };
    }
    run.gold += 200 + run.power * 30;
    return { text: 'You sell scraps by the fire. +' + U.fmt(200 + run.power * 30) + ' Gold.' };
  };

  Run.secret = function (run, profile) {
    const roll = run.rng.next();
    if (roll < 0.3) {
      const it = RL.Loot.itemFor(run.rng, { level: run.power + 2, luck: run.stats.luck + 10, power: run.power, minRarity: 2 });
      run.loot.push(it); RL.Profile.addItem(profile, it);
      return { kind: 'item', item: it, text: 'A hidden cache! ' + it.name };
    }
    if (roll < 0.55) { const g = 300 + run.power * 60; run.gold += g; return { kind: 'gold', text: 'A buried purse. +' + U.fmt(g) + ' Gold.' }; }
    if (roll < 0.75) { const gems = 10 + Math.round(run.power * 0.8); run.gems += gems; return { kind: 'gems', text: 'A shard of raw gemstone. +' + gems + ' Gems.' }; }
    if (roll < 0.9) { run.hp = run.maxHp; return { kind: 'heal', text: 'A hot spring. Health fully restored.' }; }
    return Run.pickEvent(run) ? { kind: 'event' } : { kind: 'none' };
  };

  Run.starsFor = function (run) {
    const pct = run.hp / run.maxHp;
    if (pct >= 0.75) return 3;
    if (pct >= 0.35) return 2;
    return 1;
  };

  Run.finish = function (run, profile, win) {
    if (run.finished) return run.summary;
    run.finished = true;
    run.done = true;
    const summary = {
      win: !!win, mode: run.mode, floor: run.floor,
      gold: run.gold, gems: run.gems, xp: run.xp, shards: run.shards,
      loot: run.loot.slice(), kills: run.kills, stars: 0,
      firstClear: false, stage: run.stage ? run.stage.id : null,
      relicCount: run.relics.length, duration: Date.now() - run.startedAt
    };
    if (win && run.mode === 'story') {
      const st = run.stage;
      const first = !RL.Profile.stageCleared(profile, st.id);
      summary.firstClear = first;
      const pct = first ? 1 : 0.3;
      const gems = Math.round(st.gems * pct) + (run.gems || 0);
      const gold = Math.round(st.gold * (first ? 1 : 0.6)) + run.gold;
      const xp = Math.round(st.xp * (first ? 1 : 0.5)) + run.xp;
      summary.gems = gems; summary.gold = gold; summary.xp = xp;
      const bonus = [];
      // guaranteed first-clear item
      if (first) {
        const it = RL.Loot.itemFor(run.rng, { level: st.power + 1, rarity: Math.min(4, 2 + (st.boss ? 1 : 0)), luck: run.stats.luck, power: st.power });
        summary.loot.push(it); RL.Profile.addItem(profile, it); bonus.push(it);
      }
      summary.stars = Run.starsFor(run);
      RL.Profile.clearStage(profile, st.id, summary.stars);
      RL.Profile.addCurrency(profile, { gold: gold, gems: gems });
      RL.Profile.addXp(profile, xp);
      RL.Profile.track(profile, 'runsCompleted', 1);
      RL.Profile.track(profile, 'wins', 1);
    } else if (win && run.mode === 'endless') {
      const floor = run.floor;
      const gems = Math.round(12 + floor * 3 + (floor % 5 === 0 ? 40 : 0));
      const shards = 2 + Math.floor(floor / 2);
      summary.gems += gems; summary.shards = shards;
      RL.Profile.addCurrency(profile, { gold: run.gold, gems: gems, shards: shards });
      RL.Profile.addXp(profile, run.xp + 20 * floor);
      RL.Profile.setStatMax(profile, 'endlessBest', floor);
      RL.Profile.track(profile, 'endlessRuns', 0);
      RL.Profile.track(profile, 'runsCompleted', 1);
      summary.floorsCleared = floor;
    } else {
      // defeat or retire: keep a portion of run gold, no clear bonus
      const gold = Math.round(run.gold * 0.5);
      RL.Profile.addCurrency(profile, { gold: gold, gems: run.gems });
      RL.Profile.addXp(profile, Math.round(run.xp * 0.5));
      RL.Profile.track(profile, 'losses', 1);
      summary.gold = gold;
      summary.gems = run.gems;
      summary.xp = Math.round(run.xp * 0.5);
      if (run.mode === 'endless') {
        RL.Profile.setStatMax(profile, 'endlessBest', Math.max(0, run.floor - 1));
        RL.Profile.track(profile, 'runsCompleted', 1);
      }
    }
    if (run.mode === 'endless') {
      RL.Profile.track(profile, 'endlessRuns', 1);
      if (!profile.endless) profile.endless = { best: 0, runs: 0, floor: 0 };
      profile.endless.runs = (profile.endless.runs || 0) + 1;
    }
    RL.Save.flush();
    run.summary = summary;
    return summary;
  };

  /* =====================================================================
     BOARD RENDERING
     ===================================================================== */
  const Board = (RL.Board = function (opts) {
    this.o = opts || {};
    this.canvas = this.o.canvas;
    this.run = this.o.run;
    this.profile = this.o.profile;
    this.ctx = null;
    this.w = 0; this.h = 0;
    this.raf = 0;
    this.dead = false;
    this.t = 0;
    this.rollAnim = null;
    this.tokenPos = 0;
    this.tokenX = 0; this.tokenY = 0;
    this.trail = [];
    this.lastTime = 0;
    this.diceFace = 1;
    this.hover = -1;
    this.tileRects = [];
    this.layout();
    this.loopBound = this.loop.bind(this);
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame(this.loopBound);
    this.resizeHandler = () => { this.layout(); };
    window.addEventListener('resize', this.resizeHandler);
  });

  Board.prototype.layout = function () {
    const f = R.fit(this.canvas);
    this.ctx = f.ctx; this.w = f.w; this.h = f.h;
    const tiles = this.run.tiles;
    const n = tiles.length;
    const cols = Math.min(7, Math.max(5, Math.ceil(Math.sqrt(n * 0.9))));
    const rows = Math.ceil(n / cols);
    const m = Math.max(14, this.w * 0.04);
    const cellW = (this.w - m * 2) / cols;
    const cellH = (this.h - m * 2) / rows;
    const size = Math.min(cellW * 0.78, cellH * 0.78, 46);
    this.tileSize = size;
    this.cols = cols;
    this.rows = rows;
    this.tileRects = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols);
      let col = i % cols;
      if (row % 2 === 1) col = cols - 1 - col;
      const x = m + (col + 0.5) * cellW;
      const y = m + (rows - 1 - row + 0.5) * cellH;
      this.tileRects.push({ x: x, y: y, r: size / 2, i: i });
    }
    const cur = this.tileRects[this.run.pos] || this.tileRects[0];
    if (cur && !this.rollAnim) { this.tokenX = cur.x; this.tokenY = cur.y; }
  };

  Board.prototype.destroy = function () {
    this.dead = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resizeHandler);
  };

  Board.prototype.refresh = function () { /* layout may change with board size */ this.layout(); };

  Board.prototype.loop = function (t) {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.loopBound);
    if (document.hidden) { this.lastTime = t; return; }
    let dt = (t - this.lastTime) / 1000;
    this.lastTime = t;
    if (dt > 0.1) dt = 0.1;
    this.update(dt);
    this.render();
  };

  Board.prototype.update = function (dt) {
    if (this.rollAnim && RL.Settings.get('skipAnim')) dt *= 3;
    this.t += dt;
    if (this.rollAnim) {
      const ra = this.rollAnim;
      ra.t += dt;
      if (ra.phase === 'dice') {
        this.diceFace = 1 + Math.floor(Math.random() * 6);
        if (ra.t >= 0.65) {
          ra.phase = 'show';
          ra.t = 0;
          this.diceFace = ra.steps;
          RL.Audio.sfx('coin');
        }
      } else if (ra.phase === 'show') {
        if (ra.t >= 0.35) { ra.phase = 'move'; ra.t = 0; ra.moved = 0; }
      } else if (ra.phase === 'move') {
        const seg = 0.13;
        if (ra.t >= seg) {
          ra.t = 0;
          ra.moved++;
          const idx = ra.from + ra.moved * ra.dir;
          this.run.pos = idx;
          this.tokenPos = idx;
          const tr = this.tileRects[idx];
          if (tr) {
            this.trail.push({ x: this.tokenX, y: this.tokenY, life: 0, color: this.trailColor() });
            this.tokenX = tr.x; this.tokenY = tr.y;
          }
          RL.Audio.sfx('step');
          RL.U.haptic(8);
        }
        if (ra.moved >= ra.steps) {
          this.rollAnim = null;
          if (ra.resolve) ra.resolve();
        }
      }
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life += dt;
      if (this.trail[i].life > 0.6) this.trail.splice(i, 1);
    }
  };

  Board.prototype.trailColor = function () {
    const c = RL.Profile.cosmetic(this.profile, 'trail');
    return (c && c.color) || '#ff8a4a';
  };

  Board.prototype.rollDice = function () {
    const run = this.run;
    if (this.rollAnim || run.done) return Promise.resolve(null);
    const steps = RL.Run.rollSteps(run);
    const from = run.pos;
    const maxIdx = run.tiles.length - 1;
    const dir = 1;
    let realSteps = Math.min(steps, maxIdx - from);
    const self = this;
    return new Promise((resolve) => {
      self.rollAnim = {
        phase: 'dice', t: 0, steps: Math.max(1, realSteps), from: from, dir: dir, moved: 0,
        resolve: () => resolve({ steps: realSteps, tile: run.tiles[run.pos], index: run.pos })
      };
      RL.Audio.sfx('dice');
      RL.U.haptic(16);
    });
  };

  Board.prototype.moveTo = function (index) {
    const tr = this.tileRects[index];
    if (tr) { this.tokenX = tr.x; this.tokenY = tr.y; }
  };

  Board.prototype.tileState = function (i) {
    const run = this.run;
    const tile = run.tiles[i];
    if (tile.done) return 'done';
    if (i === run.pos) return 'current';
    if (i === run.pos + 1 || i <= run.pos + 6) return 'next';
    return 'far';
  };

  Board.prototype.render = function () {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.w, h = this.h;
    ctx.clearRect(0, 0, w, h);
    const skin = RL.Profile.cosmetic(this.profile, 'board') || { a: '#8f7b6a', b: '#4a3d38', accent: '#ffb35c' };

    // board background
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    g.addColorStop(0, 'rgba(40,30,48,.6)');
    g.addColorStop(1, 'rgba(8,6,14,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // path
    ctx.lineCap = 'round';
    for (let i = 0; i < this.tileRects.length - 1; i++) {
      const a = this.tileRects[i], b = this.tileRects[i + 1];
      if (!a || !b) continue;
      const done = this.run.tiles[i].done;
      ctx.strokeStyle = done ? 'rgba(240,194,116,.28)' : 'rgba(255,255,255,.09)';
      ctx.lineWidth = Math.max(3, this.tileSize * 0.12);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      const midX = (a.x + b.x) / 2;
      ctx.bezierCurveTo(midX, a.y, midX, b.y, b.x, b.y);
      ctx.stroke();
    }

    // tiles
    for (let i = 0; i < this.tileRects.length; i++) {
      this.drawTile(ctx, i, skin);
    }

    // trail
    for (const tr of this.trail) {
      const p = 1 - tr.life / 0.6;
      ctx.globalAlpha = p * 0.7;
      ctx.fillStyle = tr.color;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 3 * p + 1, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // token
    const pulse = 1 + Math.sin(this.t * 3) * 0.05;
    const tx = this.rollAnim && this.rollAnim.phase === 'move' ? this.tokenX : (this.tokenRects ? this.tokenX : this.tokenX);
    ctx.save();
    ctx.shadowColor = '#ff8a4a'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#1a1224';
    ctx.beginPath(); ctx.arc(tx, this.tokenY - this.tileSize * 0.18, this.tileSize * 0.44 * pulse, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = skin.accent; ctx.lineWidth = 2.2; ctx.stroke();
    const hero = RL.hero(this.profile.hero);
    const sk = RL.Profile.skinForHero(this.profile, this.profile.hero);
    R.creature(ctx, hero.sprite, tx, this.tokenY - this.tileSize * 0.16, this.tileSize / 52, sk ? sk.color : hero.color, sk ? sk.accent : hero.accent, this.t, 1);
    ctx.restore();

    // dice overlay
    if (this.rollAnim) {
      const ra = this.rollAnim;
      if (ra.phase === 'dice' || ra.phase === 'show') {
        const cx = w * 0.5, cy = h * 0.5;
        const sc = ra.phase === 'show' ? 1 + Math.sin(Math.min(1, ra.t * 4) * Math.PI) * 0.12 : 1;
        const ds = Math.min(w, h) * 0.16 * sc;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 20;
        const dg = ctx.createLinearGradient(-ds / 2, -ds / 2, ds / 2, ds / 2);
        dg.addColorStop(0, skin.a); dg.addColorStop(1, skin.b);
        ctx.fillStyle = dg;
        R.roundRect(ctx, -ds / 2, -ds / 2, ds, ds, ds * 0.18); ctx.fill();
        ctx.strokeStyle = skin.accent; ctx.lineWidth = 2; ctx.stroke();
        R.text(ctx, String(this.diceFace), 0, ds * 0.18, { size: ds * 0.52, weight: 800, align: 'center', color: '#2a1704', font: 'Georgia, serif' });
        ctx.restore();
      }
    }

    // legend for current tile
    const tile = this.run.tiles[this.run.pos];
    if (tile && !this.rollAnim) {
      const label = Board.TILE_NAMES[tile.type] || tile.type;
      R.text(ctx, label.toUpperCase(), w / 2, h - 6, { size: 9, weight: 700, align: 'center', color: 'rgba(240,194,116,.6)' });
    }
  };

  Board.TILE_NAMES = {
    empty: 'Road', start: 'Camp', enemy: 'Foe', elite: 'Elite', boss: 'Boss', treasure: 'Treasure',
    shop: 'Merchant', buff: 'Boon', debuff: 'Trial', minigame: 'Dice Altar', rest: 'Campfire',
    event: 'Event', skillbook: 'Relic', secret: 'Secret'
  };
  Board.TILE_COLORS = {
    enemy: '#e05a6a', elite: '#ff8a4a', boss: '#ff4d6d', treasure: '#f0c274', shop: '#63e6d2',
    buff: '#6fe0a1', debuff: '#b97cff', minigame: '#7cc9ff', rest: '#ffb35c', event: '#a86bff',
    skillbook: '#ffd77a', secret: '#7ef9ff', start: '#8d82a6', empty: '#6d6284'
  };

  Board.prototype.drawTile = function (ctx, i, skin) {
    const tr = this.tileRects[i];
    if (!tr) return;
    const tile = this.run.tiles[i];
    const state = this.tileState(i);
    const r = this.tileSize * 0.42;
    const col = Board.TILE_COLORS[tile.type] || '#8d82a6';
    const isBoss = tile.type === 'boss';
    const isCurrent = state === 'current';
    const bob = isCurrent ? Math.sin(this.t * 3) * 2 : 0;
    const x = tr.x, y = tr.y + bob;

    // halo
    if (isCurrent || isBoss) {
      ctx.save();
      ctx.globalAlpha = isCurrent ? 0.55 + Math.sin(this.t * 3) * 0.15 : 0.35;
      const hg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
      hg.addColorStop(0, col); hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, 6.2832); ctx.fill();
      ctx.restore();
    }

    // tile base
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, -r, 0, r);
    if (state === 'done') { g.addColorStop(0, 'rgba(48,40,58,.85)'); g.addColorStop(1, 'rgba(24,20,32,.9)'); }
    else if (isCurrent) { g.addColorStop(0, '#3c2e52'); g.addColorStop(1, '#1e1629'); }
    else { g.addColorStop(0, '#2b2238'); g.addColorStop(1, '#171120'); }
    ctx.fillStyle = g;
    R.roundRect(ctx, -r, -r, r * 2, r * 2, r * 0.34); ctx.fill();
    ctx.strokeStyle = state === 'done' ? 'rgba(255,255,255,.08)' : Combat_hexA(col, isCurrent ? 0.95 : 0.45);
    ctx.lineWidth = isCurrent ? 2 : 1.2;
    ctx.stroke();
    // inner bevel
    ctx.strokeStyle = 'rgba(255,255,255,.05)';
    R.roundRect(ctx, -r * 0.82, -r * 0.82, r * 1.64, r * 1.64, r * 0.28); ctx.stroke();

    if (state === 'done') {
      ctx.globalAlpha = 0.55;
      drawIcon(ctx, tile.type, 0, 0, r * 0.95, col);
      ctx.globalAlpha = 1;
      // check
      ctx.strokeStyle = 'rgba(111,224,161,.75)';
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(r * 0.42, r * 0.44); ctx.lineTo(r * 0.55, r * 0.57); ctx.lineTo(r * 0.8, r * 0.25); ctx.stroke();
    } else {
      drawIcon(ctx, tile.type, 0, 0, r * 0.95, col);
    }
    if (isBoss) {
      ctx.strokeStyle = 'rgba(255,77,109,.65)';
      ctx.lineWidth = 1.4;
      R.roundRect(ctx, -r * 1.08, -r * 1.08, r * 2.16, r * 2.16, r * 0.4); ctx.stroke();
    }
    ctx.restore();
  };

  function Combat_hexA(hex, a) { return RL.Combat.hexA(hex, a); }

  function drawIcon(ctx, type, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.4, s * 0.075);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const S = s;
    switch (type) {
      case 'enemy':
      case 'elite': {
        const skull = (ox) => {
          ctx.beginPath();
          ctx.arc(ox, -S * 0.06, S * 0.2, Math.PI * 0.95, Math.PI * 2.05);
          ctx.lineTo(ox + S * 0.16, S * 0.16);
          ctx.quadraticCurveTo(ox, S * 0.28, ox - S * 0.16, S * 0.16);
          ctx.closePath(); ctx.stroke();
          ctx.beginPath(); ctx.arc(ox - S * 0.07, -S * 0.07, S * 0.035, 0, 6.2832); ctx.fill();
          ctx.beginPath(); ctx.arc(ox + S * 0.07, -S * 0.07, S * 0.035, 0, 6.2832); ctx.fill();
        };
        skull(0);
        if (type === 'elite') { ctx.beginPath(); ctx.moveTo(-S * 0.34, -S * 0.3); ctx.lineTo(-S * 0.2, -S * 0.44); ctx.lineTo(-S * 0.12, -S * 0.28); ctx.stroke(); }
        break;
      }
      case 'boss': {
        ctx.beginPath();
        ctx.moveTo(-S * 0.3, S * 0.14); ctx.lineTo(-S * 0.3, -S * 0.16); ctx.lineTo(-S * 0.12, -S * 0.02);
        ctx.lineTo(0, -S * 0.28); ctx.lineTo(S * 0.12, -S * 0.02); ctx.lineTo(S * 0.3, -S * 0.16); ctx.lineTo(S * 0.3, S * 0.14);
        ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, S * 0.05, S * 0.05, 0, 6.2832); ctx.fill();
        break;
      }
      case 'treasure': {
        R.roundRect(ctx, -S * 0.26, -S * 0.06, S * 0.52, S * 0.32, 3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-S * 0.26, -S * 0.06); ctx.quadraticCurveTo(0, -S * 0.32, S * 0.26, -S * 0.06); ctx.stroke();
        ctx.fillRect(-S * 0.035, S * 0.03, S * 0.07, S * 0.1);
        break;
      }
      case 'shop': {
        ctx.beginPath();
        ctx.moveTo(-S * 0.2, -S * 0.1); ctx.lineTo(S * 0.2, -S * 0.1);
        ctx.lineTo(S * 0.16, S * 0.24); ctx.lineTo(-S * 0.16, S * 0.24); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -S * 0.1, S * 0.15, Math.PI, 0); ctx.stroke();
        break;
      }
      case 'buff': {
        ctx.beginPath(); ctx.moveTo(-S * 0.22, S * 0.14); ctx.lineTo(0, -S * 0.24); ctx.lineTo(S * 0.22, S * 0.14); ctx.stroke();
        break;
      }
      case 'debuff': {
        ctx.beginPath(); ctx.moveTo(-S * 0.22, -S * 0.14); ctx.lineTo(0, S * 0.24); ctx.lineTo(S * 0.22, -S * 0.14); ctx.stroke();
        break;
      }
      case 'minigame': {
        R.roundRect(ctx, -S * 0.26, -S * 0.26, S * 0.52, S * 0.52, S * 0.1); ctx.stroke();
        ctx.beginPath(); ctx.arc(-S * 0.09, -S * 0.09, S * 0.035, 0, 6.2832); ctx.fill();
        ctx.beginPath(); ctx.arc(S * 0.09, S * 0.09, S * 0.035, 0, 6.2832); ctx.fill();
        break;
      }
      case 'rest': {
        ctx.beginPath(); ctx.moveTo(-S * 0.24, S * 0.22); ctx.lineTo(S * 0.24, S * 0.22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-S * 0.14, S * 0.22); ctx.lineTo(-S * 0.08, -S * 0.02); ctx.lineTo(S * 0.08, -S * 0.02); ctx.lineTo(S * 0.14, S * 0.22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -S * 0.02); ctx.quadraticCurveTo(S * 0.14, -S * 0.18, 0, -S * 0.3); ctx.quadraticCurveTo(-S * 0.14, -S * 0.18, 0, -S * 0.02); ctx.stroke();
        break;
      }
      case 'event': {
        ctx.font = '800 ' + Math.round(S * 0.46) + 'px Georgia, serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, S * 0.02);
        break;
      }
      case 'skillbook': {
        R.roundRect(ctx, -S * 0.16, -S * 0.24, S * 0.32, S * 0.48, 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -S * 0.24); ctx.lineTo(0, S * 0.24); ctx.stroke();
        break;
      }
      case 'secret': {
        ctx.beginPath(); ctx.moveTo(-S * 0.26, 0); ctx.quadraticCurveTo(0, -S * 0.26, S * 0.26, 0); ctx.quadraticCurveTo(0, S * 0.26, -S * 0.26, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, S * 0.07, 0, 6.2832); ctx.fill();
        break;
      }
      case 'start': {
        ctx.beginPath(); ctx.moveTo(-S * 0.06, S * 0.22); ctx.lineTo(-S * 0.06, -S * 0.26); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-S * 0.06, -S * 0.26); ctx.lineTo(S * 0.2, -S * 0.16); ctx.lineTo(-S * 0.06, -S * 0.02); ctx.stroke();
        break;
      }
      default: {
        ctx.beginPath(); ctx.arc(0, 0, S * 0.14, 0, 6.2832); ctx.stroke();
      }
    }
    ctx.restore();
  }
  Board.drawIcon = drawIcon;
})();
