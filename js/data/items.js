/* Items, affixes and loot generation */
(function () {
  'use strict';
  const RL = window.RL;
  const U = RL.U;

  const I = (RL.Items = {});

  I.SLOTS = [
    { id: 'weapon', name: 'Weapon', icon: 'sword' },
    { id: 'helm', name: 'Helm', icon: 'helm' },
    { id: 'armor', name: 'Armor', icon: 'armor' },
    { id: 'boots', name: 'Boots', icon: 'boots' },
    { id: 'ring', name: 'Ring', icon: 'ring' },
    { id: 'amulet', name: 'Amulet', icon: 'amulet' }
  ];
  I.slot = (id) => I.SLOTS.find((s) => s.id === id) || I.SLOTS[0];
  I.slotName = (id) => I.slot(id).name;

  I.BASES = {
    weapon: [
      { id: 'w_blade', name: 'Worn Blade', lvl: 1, stats: { atk: 11 } },
      { id: 'w_iron', name: 'Iron Sword', lvl: 3, stats: { atk: 16, crit: 0.01 } },
      { id: 'w_axe', name: 'Hunting Axe', lvl: 6, stats: { atk: 24, critDmg: 0.08 } },
      { id: 'w_staff', name: 'Oak Staff', lvl: 9, stats: { atk: 31, burn: 0.03 } },
      { id: 'w_dagger', name: 'Twin Daggers', lvl: 12, stats: { atk: 38, spd: 2, crit: 0.02 } },
      { id: 'w_saber', name: 'Silver Saber', lvl: 15, stats: { atk: 48, crit: 0.025 } },
      { id: 'w_ember', name: 'Emberbrand', lvl: 18, stats: { atk: 60, burn: 0.05 } },
      { id: 'w_frost', name: 'Frostfang', lvl: 22, stats: { atk: 74, chill: 0.05 } },
      { id: 'w_doom', name: 'Doomcleaver', lvl: 26, stats: { atk: 92, critDmg: 0.18 } },
      { id: 'w_star', name: 'Starfall Edge', lvl: 31, stats: { atk: 114, crit: 0.04, spd: 2 } }
    ],
    helm: [
      { id: 'h_cap', name: 'Leather Cap', lvl: 1, stats: { hp: 26, def: 2 } },
      { id: 'h_iron', name: 'Iron Helm', lvl: 4, stats: { hp: 42, def: 5 } },
      { id: 'h_hood', name: 'Hunter Hood', lvl: 8, stats: { hp: 62, def: 7, spd: 1 } },
      { id: 'h_runed', name: 'Runed Crown', lvl: 13, stats: { hp: 90, def: 10, crit: 0.015 } },
      { id: 'h_warlord', name: 'Warlord Helm', lvl: 19, stats: { hp: 126, def: 14, atk: 12 } },
      { id: 'h_cinders', name: 'Crown of Cinders', lvl: 26, stats: { hp: 172, def: 18, burn: 0.04 } }
    ],
    armor: [
      { id: 'a_garb', name: "Traveler's Garb", lvl: 1, stats: { hp: 48, def: 4 } },
      { id: 'a_chain', name: 'Chainmail', lvl: 5, stats: { hp: 82, def: 8 } },
      { id: 'a_scale', name: 'Scale Armor', lvl: 9, stats: { hp: 124, def: 12, dodge: 0.008 } },
      { id: 'a_plate', name: 'Warden Plate', lvl: 14, stats: { hp: 176, def: 17, thorns: 2 } },
      { id: 'a_robe', name: 'Runeweave Robe', lvl: 19, stats: { hp: 232, def: 21, crit: 0.02 } },
      { id: 'a_ember', name: 'Emberguard', lvl: 26, stats: { hp: 310, def: 28, burn: 0.04 } }
    ],
    boots: [
      { id: 'b_worn', name: 'Worn Boots', lvl: 1, stats: { spd: 2, dodge: 0.005 } },
      { id: 'b_swift', name: 'Swift Striders', lvl: 5, stats: { spd: 4, dodge: 0.012 } },
      { id: 'b_greaves', name: 'Iron Greaves', lvl: 10, stats: { spd: 6, def: 6, hp: 40 } },
      { id: 'b_wind', name: 'Windwalkers', lvl: 16, stats: { spd: 9, dodge: 0.022 } },
      { id: 'b_tread', name: 'Volcanic Treads', lvl: 23, stats: { spd: 12, dodge: 0.028, burn: 0.03 } }
    ],
    ring: [
      { id: 'r_copper', name: 'Copper Ring', lvl: 2, stats: { atk: 6, crit: 0.01 } },
      { id: 'r_vigor', name: 'Band of Vigor', lvl: 7, stats: { hp: 55, regen: 2 } },
      { id: 'r_sapph', name: 'Sapphire Ring', lvl: 12, stats: { atk: 20, crit: 0.022 } },
      { id: 'r_ember', name: 'Ring of Embers', lvl: 18, stats: { atk: 34, burn: 0.05 } },
      { id: 'r_abyss', name: 'Signet of the Abyss', lvl: 25, stats: { atk: 52, crit: 0.035, lifesteal: 0.03 } }
    ],
    amulet: [
      { id: 'm_bone', name: 'Bone Charm', lvl: 2, stats: { hp: 34, luck: 1 } },
      { id: 'm_fang', name: 'Wolf Fang', lvl: 7, stats: { atk: 14, critDmg: 0.08 } },
      { id: 'm_moon', name: 'Moon Pendant', lvl: 12, stats: { hp: 90, regen: 3 } },
      { id: 'm_locket', name: 'Ember Locket', lvl: 18, stats: { atk: 30, lifesteal: 0.02, burn: 0.04 } },
      { id: 'm_heart', name: 'Heart of the Deep', lvl: 25, stats: { hp: 210, def: 14, luck: 2 } }
    ]
  };

  I.ALL_BASES = [];
  for (const slot in I.BASES) for (const b of I.BASES[slot]) { b.slot = slot; b.icon = I.slot(slot).icon; I.ALL_BASES.push(b); }
  I.base = (id) => I.ALL_BASES.find((b) => b.id === id);

  I.AFFIXES = [
    { k: 'atk', flat: true, min: 3, max: 9, per: 0.10, weight: 10, prefix: 'Keen' },
    { k: 'hp', flat: true, min: 16, max: 46, per: 0.10, weight: 10, prefix: 'Vital' },
    { k: 'def', flat: true, min: 2, max: 7, per: 0.09, weight: 8, prefix: 'Bulwark' },
    { k: 'spd', flat: true, min: 1, max: 3, per: 0.04, weight: 6, prefix: 'Swift' },
    { k: 'crit', min: 0.008, max: 0.024, per: 0.012, weight: 6, prefix: 'Cruel' },
    { k: 'critDmg', min: 0.05, max: 0.14, per: 0.012, weight: 6, prefix: 'Brutal' },
    { k: 'dodge', min: 0.006, max: 0.018, per: 0.012, weight: 5, prefix: 'Elusive' },
    { k: 'lifesteal', min: 0.008, max: 0.022, per: 0.01, weight: 4, prefix: 'Sanguine' },
    { k: 'luck', flat: true, min: 1, max: 4, per: 0.02, weight: 3, prefix: 'Fated' },
    { k: 'regen', flat: true, min: 1, max: 4, per: 0.05, weight: 5, prefix: 'Mending' },
    { k: 'thorns', flat: true, min: 1, max: 4, per: 0.05, weight: 3, prefix: 'Barbed' },
    { k: 'gold', min: 0.03, max: 0.09, per: 0.002, weight: 3, prefix: 'Gilded' },
    { k: 'xp', min: 0.03, max: 0.09, per: 0.002, weight: 3, prefix: 'Sage' },
    { k: 'find', min: 0.02, max: 0.06, per: 0.002, weight: 3, prefix: 'Seeking' },
    { k: 'burn', min: 0.03, max: 0.07, per: 0.004, weight: 2, prefix: 'Cinder' },
    { k: 'chill', min: 0.03, max: 0.07, per: 0.004, weight: 2, prefix: 'Frostbound' },
    { k: 'venom', min: 0.03, max: 0.07, per: 0.004, weight: 2, prefix: 'Venomous' }
  ];

  I.SUFFIX = ['of the Emberfall', 'of the Abyss', 'of Cinders', 'of the Deep', 'of the Fallen', 'of Eternal Night', 'of the Ashen Crown'];

  /* ---------- generation ---------- */
  I.generate = function (rng, o) {
    o = o || {};
    const level = Math.max(1, Math.round(o.level || 1));
    const rarityIdx = o.rarity != null ? o.rarity : RL.rollRarity(rng, { luck: o.luck || 0, depth: o.depth || 0, bonus: o.bonus || 0 });
    const rar = RL.rarity(rarityIdx);
    const slotId = o.slot || rng.pick(I.SLOTS).id;
    const pool = I.BASES[slotId].filter((b) => b.lvl <= level + 1);
    const base = pool.length ? pool[Math.max(0, pool.length - 1 - Math.floor(Math.pow(rng.next(), 1.7) * Math.min(3, pool.length)))] : I.BASES[slotId][0];

    const item = {
      uid: U.uid('it'),
      baseId: base.id,
      slot: slotId,
      rarity: rarityIdx,
      lvl: Math.max(base.lvl, level),
      stats: {},
      affixes: [],
      plus: 0,
      locked: false,
      createdAt: Date.now()
    };

    const lvlScale = 1 + (item.lvl - 1) * 0.115;
    for (const k in base.stats) {
      const v = base.stats[k];
      item.stats[k] = isPct(k) ? U.round(v * (1 + (item.lvl - 1) * 0.012) * (1 + (rar.mult - 1) * 0.55), 4) : Math.round(v * lvlScale * (1 + (rar.mult - 1) * 0.5));
    }

    const count = rar.affixes;
    const used = Object.assign({}, item.stats);
    let prefix = null;
    const weights = I.AFFIXES.map((a) => (a.k === 'burn' && slotId === 'weapon' ? a.weight * 1.6 : a.weight));
    for (let i = 0; i < count; i++) {
      let pool = I.AFFIXES.filter((a) => !used[a.k]);
      if (!pool.length) pool = I.AFFIXES;
      const aff = rng.weighted(pool, (a) => (used[a.k] && !isPct(a.k) && a.k !== 'crit' && a.k !== 'dodge' && a.k !== 'lifesteal' ? a.weight * 0.25 : a.weight));
      let v = rng.range(aff.min, aff.max);
      v = isPct(aff.k) ? v * (1 + (item.lvl - 1) * aff.per) * (1 + (rar.mult - 1) * 0.35) : v * (1 + (item.lvl - 1) * aff.per) * (1 + (rar.mult - 1) * 0.4);
      v = isPct(aff.k) ? U.round(v, 4) : Math.max(1, Math.round(v));
      const existing = item.affixes.find((a) => a.k === aff.k);
      if (existing) { existing.v += v; }
      else item.affixes.push({ k: aff.k, v: v, name: aff.prefix });
      used[aff.k] = true;
      if (!prefix) prefix = aff.prefix;
    }

    const baseName = base.name;
    let name = rarityIdx >= 2 && prefix ? prefix + ' ' + baseName : baseName;
    if (rarityIdx >= 4) name += ' ' + rng.pick(I.SUFFIX);
    if (item.plus) name += ' +' + item.plus;
    item.name = name;
    item.power = I.power(item);
    return item;
  };

  function isPct(k) {
    return k === 'crit' || k === 'critDmg' || k === 'dodge' || k === 'lifesteal' || k === 'gold' || k === 'xp' || k === 'find' || k === 'burn' || k === 'chill' || k === 'venom';
  }
  I.isPct = isPct;

  I.totalStats = function (item) {
    if (!item) return {};
    const out = {};
    const mult = 1 + (item.plus || 0) * 0.09;
    for (const k in item.stats) out[k] = (out[k] || 0) + (isPct(k) ? item.stats[k] * (1 + (item.plus || 0) * 0.02) : item.stats[k] * mult);
    for (const a of item.affixes) out[a.k] = (out[a.k] || 0) + (isPct(a.k) ? a.v * (1 + (item.plus || 0) * 0.02) : a.v * mult);
    return out;
  };

  I.power = function (item) {
    if (!item) return 0;
    const s = I.totalStats(item);
    return Math.round(
      (s.atk || 0) * 2.2 + (s.hp || 0) * 0.26 + (s.def || 0) * 1.6 + (s.spd || 0) * 5 +
      (s.crit || 0) * 900 + (s.critDmg || 0) * 320 + (s.dodge || 0) * 800 +
      (s.lifesteal || 0) * 900 + (s.luck || 0) * 7 + (s.regen || 0) * 4 +
      (s.thorns || 0) * 3 + (s.gold || 0) * 120 + (s.xp || 0) * 120 + (s.find || 0) * 140 +
      ((s.burn || 0) + (s.chill || 0) + (s.venom || 0)) * 500
    );
  };

  I.salvage = function (item) {
    if (!item) return { essence: 0, gold: 0 };
    const rar = RL.rarity(item.rarity);
    const essence = Math.round(rar.salvage * (1 + item.lvl * 0.09) * (1 + (item.plus || 0) * 0.28));
    return { essence: essence, gold: Math.round(essence * 1.35) };
  };

  I.upgradeCost = function (item) {
    const rar = RL.rarity(item.rarity);
    const plus = item.plus || 0;
    return {
      gold: Math.round((45 + item.lvl * 16) * (plus + 1) * (0.75 + rar.mult)),
      essence: Math.round((12 + item.lvl * 3) * (plus + 1) * rar.mult)
    };
  };

  I.reforgeCost = function (item) {
    const rar = RL.rarity(item.rarity);
    return { essence: Math.round(60 * (item.rarity + 1) * (1 + item.lvl * 0.03)) };
  };

  I.compare = function (a, b) {
    return I.power(a) - I.power(b || null);
  };

  I.bestForSlot = function (items, slot) {
    let best = null, bp = -1;
    for (const it of items) {
      if (it.slot !== slot) continue;
      const p = I.power(it);
      if (p > bp) { bp = p; best = it; }
    }
    return best;
  };

  I.itemClass = (item) => RL.rarityClass(item.rarity);

  /* Shop offers */
  I.shopOffers = function (rng, level, count, opts) {
    const out = [];
    for (let i = 0; i < (count || 3); i++) {
      const it = I.generate(rng, { level: level + (opts && opts.levelBonus ? opts.levelBonus : 0), rarity: RL.rollRarity(rng, { luck: (opts && opts.luck) || 3, depth: 4 }) });
      it.price = Math.round((30 + it.lvl * 14) * (1 + it.rarity * 0.85) * (0.85 + rng.next() * 0.35));
      out.push(it);
    }
    return out;
  };
})();
