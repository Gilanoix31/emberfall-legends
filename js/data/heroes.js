/* Heroes — base roster */
(function () {
  'use strict';
  const RL = window.RL;

  RL.HEROES = [
    {
      id: 'seren',
      name: 'Seren',
      title: 'The Ashen Warden',
      role: 'Bulwark',
      sprite: 'knight',
      color: '#2b2440',
      accent: '#ffb35c',
      unlock: { type: 'free' },
      base: { hp: 260, atk: 21, def: 11, spd: 6, crit: 0.04, critDmg: 0.45, dodge: 0.02, lifesteal: 0, luck: 0, regen: 2 },
      growth: { hp: 17, atk: 2.3, def: 1.15, spd: 0.22, regen: 0.12 },
      passive: { id: 'p_warden', name: 'Iron Resolve', desc: '+12% Defense and +10% maximum Health.', mods: { defPct: 0.12, hpPct: 0.10 } },
      skill: {
        name: 'Aegis Bash', icon: 'shield', cd: 9,
        desc: 'Deals 220% Attack to the nearest foe, stuns it for 1.5s and grants a shield equal to 18% of max Health.',
        effect: { kind: 'damage', mult: 2.2, target: 'single', status: 'stun', duration: 1.5, shield: 0.18 }
      },
      lore: 'Last of the Wardens who held the Ember Gate. She carries the gate\u2019s last coal in her shield.'
    },
    {
      id: 'kael',
      name: 'Kael',
      title: 'Emberblade',
      role: 'Berserker',
      sprite: 'berserker',
      color: '#341f2c',
      accent: '#ff6a3d',
      unlock: { type: 'gems', value: 600 },
      base: { hp: 235, atk: 27, def: 8, spd: 7, crit: 0.07, critDmg: 0.55, dodge: 0.025, lifesteal: 0.02, luck: 0, regen: 1 },
      growth: { hp: 13, atk: 3.1, def: 0.8, spd: 0.27 },
      passive: { id: 'p_ember', name: 'Cinder Blood', desc: '+10% Attack. Attacks have a 20% chance to burn for 8% Attack over 4s.', mods: { atkPct: 0.10, burn: 0.2 } },
      skill: {
        name: 'Cinder Cleave', icon: 'flame', cd: 8,
        desc: 'Sweeps all foes for 150% Attack and sets them burning for 5s (12% Attack per second).',
        effect: { kind: 'damage', mult: 1.5, target: 'all', status: 'burn', duration: 5, tick: 0.12 }
      },
      lore: 'A sellsword who walked out of the burning foundry with a blade that never cooled.'
    },
    {
      id: 'lyra',
      name: 'Lyra',
      title: 'Frostweaver',
      role: 'Arcanist',
      sprite: 'mage',
      color: '#22304a',
      accent: '#7cc9ff',
      unlock: { type: 'story', chapter: 'ch2' },
      base: { hp: 200, atk: 30, def: 6, spd: 7.5, crit: 0.06, critDmg: 0.5, dodge: 0.03, lifesteal: 0, luck: 1, regen: 1 },
      growth: { hp: 11, atk: 3.4, def: 0.65, spd: 0.3 },
      passive: { id: 'p_frost', name: 'Deep Chill', desc: '+8% Attack. Chilled enemies deal 15% less damage.', mods: { atkPct: 0.08, chill: 0.15 } },
      skill: {
        name: 'Glacial Nova', icon: 'frost', cd: 10,
        desc: 'Freezes all foes for 2s and deals 120% Attack to each.',
        effect: { kind: 'damage', mult: 1.2, target: 'all', status: 'freeze', duration: 2 }
      },
      lore: 'She read the winter out of an old ledger and has been cold ever since.'
    },
    {
      id: 'vex',
      name: 'Vex',
      title: 'Nightshade',
      role: 'Assassin',
      sprite: 'rogue',
      color: '#1e1830',
      accent: '#b97cff',
      unlock: { type: 'gems', value: 1400 },
      base: { hp: 205, atk: 29, def: 7, spd: 9, crit: 0.11, critDmg: 0.65, dodge: 0.045, lifesteal: 0.01, luck: 1, regen: 1 },
      growth: { hp: 11.5, atk: 3.3, def: 0.7, spd: 0.34 },
      passive: { id: 'p_night', name: 'Killer Instinct', desc: '+15% Crit Damage. Critical hits restore 3% Health.', mods: { critDmg: 0.15, critHeal: 0.03 } },
      skill: {
        name: 'Umbral Strike', icon: 'dagger', cd: 7,
        desc: 'Strikes the weakest foe for 380% Attack. Always critical. Executes non-boss foes below 12% Health.',
        effect: { kind: 'damage', mult: 3.8, target: 'weakest', guaranteedCrit: true, execute: 0.12 }
      },
      lore: 'A name whispered in the lower markets. Nobody has seen the face behind it twice.'
    },
    {
      id: 'solenne',
      name: 'Solenne',
      title: 'Dawnpriest',
      role: 'Oracle',
      sprite: 'priest',
      color: '#3a3048',
      accent: '#ffe9a8',
      unlock: { type: 'story', chapter: 'ch3' },
      base: { hp: 225, atk: 23, def: 9, spd: 6.5, crit: 0.05, critDmg: 0.45, dodge: 0.02, lifesteal: 0.01, luck: 2, regen: 5 },
      growth: { hp: 14, atk: 2.5, def: 0.9, spd: 0.24, regen: 0.22 },
      passive: { id: 'p_dawn', name: 'Daybreak', desc: '+8 Health regenerated per second. +8% Gold and Gem Find.', mods: { regen: 8, gold: 0.08, find: 0.08 } },
      skill: {
        name: 'Radiant Mend', icon: 'sun', cd: 11,
        desc: 'Heals 32% of max Health and scorches all foes for 90% Attack.',
        effect: { kind: 'heal', heal: 0.32, mult: 0.9, target: 'all' }
      },
      lore: 'The last light of a temple that burned from the inside out.'
    },
    {
      id: 'bram',
      name: 'Bram',
      title: 'Wildcaller',
      role: 'Ranger',
      sprite: 'ranger',
      color: '#22302a',
      accent: '#9de07c',
      unlock: { type: 'gems', value: 2000 },
      base: { hp: 240, atk: 25, def: 8, spd: 8, crit: 0.08, critDmg: 0.5, dodge: 0.03, lifesteal: 0.01, luck: 2, regen: 2 },
      growth: { hp: 13, atk: 2.9, def: 0.8, spd: 0.3 },
      passive: { id: 'p_wild', name: 'Pack Bond', desc: 'Your pet attacks 30% faster and deals 35% more damage. +1 Luck.', mods: { petSpeed: 0.3, petDmg: 0.35, luck: 1 } },
      skill: {
        name: 'Volley', icon: 'arrow', cd: 8,
        desc: 'Looses three arrows at the nearest foe, each for 110% Attack, and hastens your pet.',
        effect: { kind: 'volley', mult: 1.1, target: 'single', hits: 3 }
      },
      lore: 'He talks to the beasts of the Hollow Pine. They answer, which is the worrying part.'
    }
  ];

  RL.hero = (id) => RL.HEROES.find((h) => h.id === id) || RL.HEROES[0];
  RL.HERO_ROLE_ICON = { Bulwark: 'shield', Berserker: 'axe', Arcanist: 'staff', Assassin: 'dagger', Oracle: 'sun', Ranger: 'bow' };
})();
