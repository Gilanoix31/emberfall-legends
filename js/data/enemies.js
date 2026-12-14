/* Enemies and bosses */
(function () {
  'use strict';
  const RL = window.RL;

  const E = [
    // --- tier 1
    { id: 'rat', name: 'Ashen Rat', type: 'beast', color: '#3a2c33', accent: '#ff8a5c', tier: 1, base: { hp: 100, atk: 9, def: 1, spd: 4.6 } },
    { id: 'slime', name: 'Cinder Slime', type: 'slime', color: '#3b2233', accent: '#ff7a4a', tier: 1, base: { hp: 125, atk: 8, def: 2, spd: 3.8 }, trait: 'split' },
    { id: 'bat', name: 'Grave Bat', type: 'bat', color: '#2a2036', accent: '#c58aff', tier: 1, base: { hp: 88, atk: 10, def: 1, spd: 6.2 } },
    { id: 'husk', name: 'Hollow Husk', type: 'skull', color: '#2e2a2a', accent: '#ffd18a', tier: 1, base: { hp: 115, atk: 9.5, def: 3, spd: 4.2 } },
    // --- tier 2
    { id: 'stalker', name: 'Pine Stalker', type: 'beast', color: '#26302a', accent: '#9de07c', tier: 2, base: { hp: 175, atk: 14, def: 3, spd: 5.6 } },
    { id: 'lurker', name: 'Bog Lurker', type: 'slime', color: '#23343a', accent: '#63e6d2', tier: 2, base: { hp: 205, atk: 13, def: 4, spd: 4.4 }, trait: 'venom' },
    { id: 'archer', name: 'Bone Archer', type: 'skull', color: '#2d2a30', accent: '#ffb35c', tier: 2, base: { hp: 165, atk: 16, def: 2, spd: 6.0 }, trait: 'ranged' },
    { id: 'wisp', name: 'Marsh Wisp', type: 'wraith', color: '#25314a', accent: '#7cc9ff', tier: 2, base: { hp: 150, atk: 15, def: 2, spd: 6.4 }, trait: 'chill' },
    // --- tier 3
    { id: 'sentinel', name: 'Iron Sentinel', type: 'golem', color: '#33303a', accent: '#ffb35c', tier: 3, base: { hp: 310, atk: 20, def: 8, spd: 4.8 }, trait: 'armored' },
    { id: 'wraith', name: 'Fen Wraith', type: 'wraith', color: '#2a2340', accent: '#b97cff', tier: 3, base: { hp: 275, atk: 23, def: 5, spd: 6.2 }, trait: 'drain' },
    { id: 'thornback', name: 'Thornback', type: 'beast', color: '#2c2a22', accent: '#c9d96a', tier: 3, base: { hp: 340, atk: 21, def: 9, spd: 5.2 }, trait: 'thorns' },
    { id: 'cultist', name: 'Ember Cultist', type: 'mage', color: '#332236', accent: '#ff6a3d', tier: 3, base: { hp: 280, atk: 24, def: 4, spd: 6.4 }, trait: 'burn' },
    // --- tier 4
    { id: 'egolem', name: 'Ember Golem', type: 'golem', color: '#3a2530', accent: '#ff6a3d', tier: 4, base: { hp: 520, atk: 32, def: 12, spd: 4.9 }, trait: 'armored' },
    { id: 'dknight', name: 'Drowned Knight', type: 'knight', color: '#26313a', accent: '#63e6d2', tier: 4, base: { hp: 470, atk: 35, def: 10, spd: 5.4 }, trait: 'shield' },
    { id: 'nightmare', name: 'Nightmare', type: 'wraith', color: '#2a1f40', accent: '#b97cff', tier: 4, base: { hp: 430, atk: 38, def: 7, spd: 7.0 }, trait: 'stun' },
    { id: 'drake', name: 'Cinder Drake', type: 'dragon', color: '#3a2230', accent: '#ff8a4a', tier: 4, base: { hp: 560, atk: 36, def: 11, spd: 5.8 }, trait: 'burn' },
    // --- tier 5
    { id: 'wyrm', name: 'Ashen Wyrm', type: 'dragon', color: '#31222d', accent: '#ffb35c', tier: 5, base: { hp: 760, atk: 48, def: 15, spd: 6.0 }, trait: 'burn' },
    { id: 'herald', name: 'Void Herald', type: 'mage', color: '#241f3a', accent: '#b97cff', tier: 5, base: { hp: 690, atk: 52, def: 12, spd: 6.6 }, trait: 'drain' },
    { id: 'titan', name: 'Cinder Titan', type: 'golem', color: '#3a2a24', accent: '#ff6a3d', tier: 5, base: { hp: 920, atk: 46, def: 18, spd: 4.6 }, trait: 'armored' },
    { id: 'reaper', name: 'Pale Reaper', type: 'wraith', color: '#2c2634', accent: '#ff5f86', tier: 5, base: { hp: 720, atk: 54, def: 11, spd: 7.2 }, trait: 'execute' },
    { id: 'venomdrake', name: 'Venom Drake', type: 'dragon', color: '#233028', accent: '#9de07c', tier: 5, base: { hp: 800, atk: 47, def: 14, spd: 6.1 }, trait: 'venom' }
  ];

  RL.ENEMIES = E;
  RL.enemy = (id) => E.find((e) => e.id === id) || E[0];

  RL.BOSSES = [
    { id: 'b_warden', name: 'The Charred Warden', type: 'boss', color: '#3a2430', accent: '#ff8a4a', tier: 3, base: { hp: 1250, atk: 26, def: 10, spd: 5.0 }, trait: 'enrage', title: 'Keeper of the First Gate' },
    { id: 'b_thistle', name: 'Mother Thistle', type: 'beast', color: '#2a3226', accent: '#9de07c', tier: 4, base: { hp: 1800, atk: 34, def: 12, spd: 5.6 }, trait: 'summon', title: 'Root of the Hollow Pine' },
    { id: 'b_king', name: 'The Drowned King', type: 'wraith', color: '#243040', accent: '#63e6d2', tier: 4, base: { hp: 2350, atk: 42, def: 14, spd: 5.4 }, trait: 'drain', title: 'Sovereign of the Sunken Vault' },
    { id: 'b_avatar', name: 'Emberfall Avatar', type: 'dragon', color: '#3a2030', accent: '#ff6a3d', tier: 5, base: { hp: 3900, atk: 62, def: 20, spd: 6.0 }, trait: 'enrage', title: 'The Last Flame' },
    { id: 'b_void', name: 'The Hollow Star', type: 'boss', color: '#241d3a', accent: '#b97cff', tier: 5, base: { hp: 4200, atk: 64, def: 20, spd: 6.4 }, trait: 'stun', title: 'Endless Anomaly' },
    { id: 'b_twin', name: 'Twin Cinders', type: 'knight', color: '#332232', accent: '#ffb35c', tier: 5, base: { hp: 3600, atk: 58, def: 17, spd: 6.2 }, trait: 'shield', title: 'Two Who Burned Together' }
  ];
  RL.boss = (id) => RL.BOSSES.find((b) => b.id === id) || RL.BOSSES[0];

  RL.TRAITS = {
    armored: { name: 'Armored', desc: '+35% Defense', mods: { defPct: 0.35 } },
    enrage: { name: 'Enrage', desc: '+45% Attack below 50% Health', mods: { enrage: 0.45 } },
    burn: { name: 'Cinder Touch', desc: 'Attacks may burn', mods: { burnOnHit: 0.3 } },
    chill: { name: 'Cold Touch', desc: 'Attacks may chill', mods: { chillOnHit: 0.3 } },
    venom: { name: 'Venomous', desc: 'Attacks may poison', mods: { venomOnHit: 0.35 } },
    drain: { name: 'Drain', desc: 'Heals for 20% of damage dealt', mods: { lifesteal: 0.2 } },
    thorns: { name: 'Thorned Hide', desc: 'Reflects 8% of damage taken', mods: { thornsPct: 0.08 } },
    shield: { name: 'Bulwark', desc: 'Starts with a shield', mods: { startShield: 0.25 } },
    stun: { name: 'Terror', desc: 'Attacks may stun', mods: { stunOnHit: 0.15 } },
    ranged: { name: 'Marksman', desc: '+15% Crit Chance', mods: { crit: 0.15 } },
    split: { name: 'Split', desc: 'Splits on death into a lesser slime', mods: { split: 1 } },
    summon: { name: 'Hive Mother', desc: 'Summons a minion every 8s', mods: { summon: 8 } },
    execute: { name: 'Reap', desc: 'Deals +80% damage below 35% Health', mods: { execute: 0.8 } }
  };

  /** Scale an enemy/boss for a given power level (1..∞). */
  RL.makeUnit = function (def, power, opts) {
    opts = opts || {};
    const p = Math.max(1, power);
    const elite = opts.elite ? 1.5 : 1;
    const hpScale = (1 + (p - 1) * 0.50) * elite;
    const atkScale = (1 + (p - 1) * 0.42) * (opts.elite ? 1.15 : 1) * (opts.boss ? 1.15 : 1);
    const defScale = (1 + (p - 1) * 0.10) * (opts.elite ? 1.2 : 1);
    const trait = RL.TRAITS[def.trait] || null;
    const mods = Object.assign({}, trait ? trait.mods : {});
    return {
      id: def.id,
      name: (opts.elite ? 'Elite ' : '') + def.name,
      sprite: def.type,
      color: opts.color || def.color,
      accent: opts.accent || def.accent,
      boss: !!def.boss || !!opts.boss,
      elite: !!opts.elite,
      tier: def.tier,
      maxHp: Math.round(def.base.hp * hpScale),
      atk: def.base.atk * atkScale,
      def: def.base.def * defScale,
      spd: def.base.spd,
      crit: 0.05,
      critDmg: 0.5,
      dodge: 0.01,
      mods: mods,
      trait: def.trait || null,
      title: def.title || ''
    };
  };

  RL.ENEMY_POOL = function (power) {
    // pick enemies whose tier roughly matches the power band
    const tier = Math.min(5, Math.max(1, Math.ceil(power / 5)));
    let pool = E.filter((e) => Math.abs(e.tier - tier) <= 1);
    if (!pool.length) pool = E;
    return pool;
  };
})();
