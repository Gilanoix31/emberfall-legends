/* Run relics — the draftable upgrades that shape each run */
(function () {
  'use strict';
  const RL = window.RL;

  const R = [
    // ---------- common ----------
    { id: 'ember_sigil', name: 'Ember Sigil', icon: 'flame', rarity: 0, desc: '+12% Attack.', mods: { atkPct: 0.12 } },
    { id: 'iron_oath', name: 'Iron Oath', icon: 'shield', rarity: 0, desc: '+15% maximum Health.', mods: { hpPct: 0.15 } },
    { id: 'plating', name: "Warden's Plating", icon: 'armor', rarity: 0, desc: '+18% Defense.', mods: { defPct: 0.18 } },
    { id: 'swift_boots', name: 'Swift Boots', icon: 'boots', rarity: 0, desc: '+2 Speed (faster attacks).', mods: { spd: 2 } },
    { id: 'hunter_mark', name: "Hunter's Mark", icon: 'target', rarity: 0, desc: '+6% Crit Chance.', mods: { crit: 0.06 } },
    { id: 'brutal_edge', name: 'Brutal Edge', icon: 'sword', rarity: 0, desc: '+28% Crit Damage.', mods: { critDmg: 0.28 } },
    { id: 'smoke_step', name: 'Smoke Step', icon: 'wind', rarity: 0, desc: '+5% Dodge.', mods: { dodge: 0.05 } },
    { id: 'blood_pact', name: 'Blood Pact', icon: 'heart', rarity: 0, desc: '+6% Lifesteal.', mods: { lifesteal: 0.06 } },
    { id: 'lucky_coin', name: 'Lucky Coin', icon: 'coin', rarity: 0, desc: '+3 Luck, +10% Gold Find.', mods: { luck: 3, gold: 0.10 } },
    { id: 'mending_charm', name: 'Mending Charm', icon: 'heart', rarity: 0, desc: '+5 Health regeneration per second.', mods: { regen: 5 } },
    { id: 'thorn_ring', name: 'Thorn Ring', icon: 'crown', rarity: 0, desc: 'Reflect 12% of damage taken.', mods: { thornsPct: 0.12 } },
    { id: 'greedy_hand', name: 'Greedy Hand', icon: 'coin', rarity: 0, desc: '+30% Gold Find.', mods: { gold: 0.30 } },
    { id: 'scholar_tome', name: "Scholar's Tome", icon: 'book', rarity: 0, desc: '+25% XP Gain.', mods: { xp: 0.25 } },
    { id: 'prospector', name: 'Prospector', icon: 'gem', rarity: 0, desc: '+18% Drop Find (better loot).', mods: { find: 0.18 } },
    { id: 'guardian', name: 'Guardian Angel', icon: 'shield', rarity: 0, desc: 'Take 10% less damage.', mods: { dmgReduction: 0.10 } },
    { id: 'potion_belt', name: 'Potion Belt', icon: 'potion', rarity: 0, desc: '+2 potions for this run.', mods: { potionBonus: 2 } },

    // ---------- rare ----------
    { id: 'first_blood', name: 'First Blood', icon: 'dagger', rarity: 1, desc: 'Your first attack each battle is a guaranteed critical.', mods: { firstStrikeCrit: 1 } },
    { id: 'executioner', name: 'Executioner', icon: 'axe', rarity: 1, desc: '+35% damage to foes below 35% Health.', mods: { executeBonus: 0.35, executeThreshold: 0.35 } },
    { id: 'burning_blade', name: 'Burning Blade', icon: 'flame', rarity: 1, desc: 'Attacks have a 25% chance to burn for 4s.', mods: { burnOnHit: 0.25 } },
    { id: 'frost_bite', name: 'Frost Bite', icon: 'frost', rarity: 1, desc: 'Attacks have a 25% chance to chill, slowing foes.', mods: { chillOnHit: 0.25 } },
    { id: 'venom_coat', name: 'Venom Coating', icon: 'venom', rarity: 1, desc: 'Attacks have a 25% chance to poison for 4s.', mods: { venomOnHit: 0.25 } },
    { id: 'double_strike', name: 'Double Strike', icon: 'swords', rarity: 1, desc: '20% chance to strike twice.', mods: { doubleChance: 0.2 } },
    { id: 'vampiric_crit', name: 'Vampiric Crit', icon: 'heart', rarity: 1, desc: 'Critical hits heal 5% of max Health.', mods: { critHeal: 0.05 } },
    { id: 'shield_core', name: 'Aegis Core', icon: 'shield', rarity: 1, desc: 'Start each battle with a 20% Health shield.', mods: { startShield: 0.20 } },
    { id: 'loot_magnet', name: 'Loot Magnet', icon: 'chest', rarity: 1, desc: 'Elites drop one extra item.', mods: { extraLoot: 1 } },
    { id: 'soul_harvest', name: 'Soul Harvest', icon: 'skull', rarity: 1, desc: 'Heal 8% of max Health when you kill a foe.', mods: { onKillHeal: 0.08 } },
    { id: 'momentum', name: 'Momentum', icon: 'wind', rarity: 1, desc: '+4% Attack for each foe killed this run.', mods: { momentum: 0.04 } },
    { id: 'lucky_dice', name: 'Lucky Dice', icon: 'dice', rarity: 1, desc: 'Your dice never roll below 3.', mods: { diceMin: 3 } },
    { id: 'thrifty', name: 'Thrifty', icon: 'coin', rarity: 1, desc: 'Shop prices -25%.', mods: { shopDiscount: 0.25 } },
    { id: 'fleet_foot', name: 'Fleet Foot', icon: 'wind', rarity: 1, desc: '+18% attack speed.', mods: { atkSpeed: 0.18 } },
    { id: 'pet_bond', name: 'Pack Bond', icon: 'paw', rarity: 1, desc: 'Pets deal +50% damage and attack faster.', mods: { petDmg: 0.5, petSpeed: 0.2 } },
    { id: 'glass_cannon', name: 'Glass Cannon', icon: 'gem', rarity: 1, desc: '+35% Attack, -15% maximum Health.', mods: { atkPct: 0.35, hpPct: -0.15 } },
    { id: 'fortress', name: 'Fortress', icon: 'armor', rarity: 1, desc: '+45% Defense, -1 Speed.', mods: { defPct: 0.45, spd: -1 } },

    // ---------- epic ----------
    { id: 'chain_lightning', name: 'Chain Lightning', icon: 'bolt', rarity: 2, desc: 'Every 4th attack arcs to another foe for 70% damage.', mods: { chainEvery: 4, chainMult: 0.7 } },
    { id: 'overwhelm', name: 'Overwhelm', icon: 'sword', rarity: 2, desc: 'Attacks deal bonus damage equal to 1.5% of the foe\u2019s max Health.', mods: { overwhelm: 0.015 } },
    { id: 'last_stand', name: 'Last Stand', icon: 'flame', rarity: 2, desc: '+45% Attack while below 40% Health.', mods: { lowHpAtk: 0.45, lowHpThreshold: 0.4 } },
    { id: 'second_wind', name: 'Second Wind', icon: 'heart', rarity: 2, desc: 'Revive once per battle at 35% Health.', mods: { reviveOnce: 1 } },
    { id: 'echo_sigil', name: 'Echo Sigil', icon: 'star', rarity: 2, desc: 'Skill cooldown -25%, skills may echo for 50% effect.', mods: { skillCdr: 0.25, echo: 0.25 } },
    { id: 'twin_fangs', name: 'Twin Fangs', icon: 'dagger', rarity: 2, desc: 'Skills strike an additional time.', mods: { extraHits: 1 } },
    { id: 'apotheosis', name: 'Apotheosis', icon: 'star', rarity: 2, desc: '+15% to all stats.', mods: { allPct: 0.15 } },
    { id: 'mirror_shield', name: 'Mirror Shield', icon: 'shield', rarity: 2, desc: 'Reflect 22% of damage taken.', mods: { thornsPct: 0.22 } },
    { id: 'ember_heart', name: 'Ember Heart', icon: 'flame', rarity: 2, desc: 'Heal 18% of max Health after every battle.', mods: { healOnWin: 0.18 } },
    { id: 'deadeye', name: 'Deadeye', icon: 'target', rarity: 2, desc: '+12% Crit Chance and +40% Crit Damage.', mods: { crit: 0.12, critDmg: 0.40 } },
    { id: 'titan_grip', name: "Titan's Grip", icon: 'armor', rarity: 2, desc: '+35% maximum Health and +15% Defense.', mods: { hpPct: 0.35, defPct: 0.15 } },
    { id: 'bloodmoon', name: 'Blood Moon', icon: 'heart', rarity: 2, desc: '+12% Lifesteal, +12% Attack.', mods: { lifesteal: 0.12, atkPct: 0.12 } },

    // ---------- legendary ----------
    { id: 'unbroken', name: 'Unbroken', icon: 'shield', rarity: 3, desc: 'Survive lethal damage once per battle with 1 Health.', mods: { unbroken: 1 } },
    { id: 'starfall', name: 'Starfall', icon: 'star', rarity: 3, desc: 'Every 6th attack calls a star, dealing 260% damage to all foes.', mods: { starfall: 6, starfallMult: 2.6 } },
    { id: 'crown_fallen', name: 'Crown of the Fallen', icon: 'crown', rarity: 3, desc: '+30% Attack, +20% Crit Damage, +10% Lifesteal.', mods: { atkPct: 0.30, critDmg: 0.2, lifesteal: 0.10 } },
    { id: 'gilded_age', name: 'Gilded Age', icon: 'coin', rarity: 3, desc: '+120% Gold Find and +60% Drop Find.', mods: { gold: 1.2, find: 0.6 } },
    { id: 'time_warp', name: 'Time Warp', icon: 'hourglass', rarity: 3, desc: '+30% attack speed, -15% skill cooldown.', mods: { atkSpeed: 0.3, skillCdr: 0.15 } },
    { id: 'inferno', name: 'Inferno', icon: 'flame', rarity: 3, desc: 'Attacks always burn for 6s and deal +20% damage to burning foes.', mods: { burnOnHit: 1, burnBonus: 0.2 } }
  ];

  RL.RELICS = R;
  RL.relic = (id) => R.find((r) => r.id === id) || R[0];

  RL.RELIC_WEIGHTS = [58, 27, 11, 4];

  RL.relicChoices = function (rng, count, run, luck) {
    const owned = (run && run.relics) || [];
    const ownedIds = owned.map((r) => r.id);
    const pool = R.filter((r) => !ownedIds.includes(r.id));
    const out = [];
    const local = pool.slice();
    for (let i = 0; i < count && local.length; i++) {
      const r = rng.weighted(local, (x) => RL.RELIC_WEIGHTS[x.rarity] * (1 + (luck || 0) * 0.02 * x.rarity));
      out.push(r);
      local.splice(local.indexOf(r), 1);
    }
    return out;
  };
})();
