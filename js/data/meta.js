/* Meta progression: talents, pets, mounts, cosmetics */
(function () {
  'use strict';
  const RL = window.RL;

  /* ============================ TALENTS ============================ */
  RL.TALENT_BRANCHES = [
    {
      id: 'might', name: 'Might', icon: 'sword', color: '#ff8a5c',
      nodes: [
        { id: 'm1', name: 'Sharpened Steel', icon: 'sword', max: 5, desc: '+3% Attack per rank.', mods: { atkPct: 0.03 } },
        { id: 'm2', name: 'Killer Instinct', icon: 'target', max: 5, desc: '+2% Crit Chance per rank.', mods: { crit: 0.02 } },
        { id: 'm3', name: 'Heavy Blows', icon: 'axe', max: 5, desc: '+10% Crit Damage per rank.', mods: { critDmg: 0.10 } },
        { id: 'm4', name: 'Giant Slayer', icon: 'skull', max: 5, desc: '+4% damage to bosses per rank.', mods: { bossDmg: 0.04 } },
        { id: 'm5', name: 'Bloodlust', icon: 'heart', max: 5, desc: '+1.5% Lifesteal per rank.', mods: { lifesteal: 0.015 } },
        { id: 'm6', name: 'Warlord', icon: 'crown', max: 1, desc: '+12% Attack and +15% Crit Damage.', mods: { atkPct: 0.12, critDmg: 0.15 } }
      ]
    },
    {
      id: 'guard', name: 'Guard', icon: 'shield', color: '#63e6d2',
      nodes: [
        { id: 'g1', name: 'Tempered Hide', icon: 'armor', max: 5, desc: '+4% maximum Health per rank.', mods: { hpPct: 0.04 } },
        { id: 'g2', name: 'Iron Wall', icon: 'shield', max: 5, desc: '+4% Defense per rank.', mods: { defPct: 0.04 } },
        { id: 'g3', name: 'Evasion', icon: 'wind', max: 5, desc: '+1.2% Dodge per rank.', mods: { dodge: 0.012 } },
        { id: 'g4', name: 'Recovery', icon: 'heart', max: 5, desc: '+1.5 Health regen per rank.', mods: { regen: 1.5 } },
        { id: 'g5', name: 'Barbed Armor', icon: 'crown', max: 5, desc: '+2 Thorns per rank.', mods: { thorns: 2 } },
        { id: 'g6', name: 'Unbroken', icon: 'shield', max: 1, desc: '+20% max Health, +10% Defense, start battles shielded.', mods: { hpPct: 0.2, defPct: 0.1, startShield: 0.1 } }
      ]
    },
    {
      id: 'fortune', name: 'Fortune', icon: 'coin', color: '#f0c274',
      nodes: [
        { id: 'f1', name: 'Prospector', icon: 'coin', max: 5, desc: '+6% Gold Find per rank.', mods: { gold: 0.06 } },
        { id: 'f2', name: 'Treasure Sense', icon: 'chest', max: 5, desc: '+4% Drop Find per rank.', mods: { find: 0.04 } },
        { id: 'f3', name: 'Fast Learner', icon: 'book', max: 5, desc: '+5% XP Gain per rank.', mods: { xp: 0.05 } },
        { id: 'f4', name: 'Lucky Star', icon: 'star', max: 5, desc: '+1 Luck per rank.', mods: { luck: 1 } },
        { id: 'f5', name: 'Haggler', icon: 'gem', max: 5, desc: '+3% Gem Find and 4% shop discount per rank.', mods: { gemFind: 0.03, shopDiscount: 0.04 } },
        { id: 'f6', name: 'Midas Touch', icon: 'crown', max: 1, desc: '+50% Gold, +25% Drop Find.', mods: { gold: 0.5, find: 0.25 } }
      ]
    },
    {
      id: 'swift', name: 'Swiftness', icon: 'wind', color: '#7cc9ff',
      nodes: [
        { id: 's1', name: 'Fleet Foot', icon: 'boots', max: 5, desc: '+0.4 Speed per rank.', mods: { spd: 0.4 } },
        { id: 's2', name: 'Quick Hands', icon: 'wind', max: 5, desc: '+3% attack speed per rank.', mods: { atkSpeed: 0.03 } },
        { id: 's3', name: 'Nimble', icon: 'target', max: 5, desc: '+0.8% Dodge per rank.', mods: { dodge: 0.008 } },
        { id: 's4', name: 'Opening Strike', icon: 'dagger', max: 5, desc: 'First hit deals +12% damage per rank.', mods: { firstStrike: 0.12 } },
        { id: 's5', name: 'Arcane Flow', icon: 'bolt', max: 5, desc: '-4% skill cooldown per rank.', mods: { skillCdr: 0.04 } },
        { id: 's6', name: 'Zephyr', icon: 'wind', max: 1, desc: '+20% attack speed and +2 Speed.', mods: { atkSpeed: 0.2, spd: 2 } }
      ]
    },
    {
      id: 'bond', name: 'Bond', icon: 'paw', color: '#9de07c',
      nodes: [
        { id: 'b1', name: 'Pack Training', icon: 'paw', max: 5, desc: '+8% pet damage per rank.', mods: { petDmg: 0.08 } },
        { id: 'b2', name: 'Beast Speed', icon: 'wind', max: 5, desc: '+6% pet attack speed per rank.', mods: { petSpeed: 0.06 } },
        { id: 'b3', name: 'Shared Vigor', icon: 'heart', max: 5, desc: '+3% max Health per rank.', mods: { hpPct: 0.03 } },
        { id: 'b4', name: 'Hunter\u2019s Bond', icon: 'target', max: 5, desc: '+1.5% Crit Chance per rank.', mods: { crit: 0.015 } },
        { id: 'b5', name: 'Wild Luck', icon: 'star', max: 5, desc: '+1 Luck per rank.', mods: { luck: 1 } },
        { id: 'b6', name: 'Soulbond', icon: 'heart', max: 1, desc: '+15% to all stats.', mods: { allPct: 0.15 } }
      ]
    }
  ];

  RL.TALENT_NODES = {};
  RL.TALENT_BRANCHES.forEach((b) => b.nodes.forEach((n, i) => { n.branch = b.id; n.index = i; n.branchColor = b.color; RL.TALENT_NODES[n.id] = n; }));
  RL.talent = (id) => RL.TALENT_NODES[id] || null;

  RL.talentUnlocked = function (profile, node) {
    if (node.index === 0) return true;
    const prev = RL.TALENT_BRANCHES.find((b) => b.id === node.branch).nodes[node.index - 1];
    return (profile.talents[prev.id] || 0) > 0;
  };

  RL.talentPoints = function (profile) {
    const spent = Object.values(profile.talents).reduce((a, b) => a + b, 0);
    return Math.max(0, profile.level - 1 - spent);
  };

  /* ============================ PETS ============================ */
  RL.PETS = [
    { id: 'cinder_fox', name: 'Cinder Fox', type: 'beast', rarity: 1, color: '#3a2330', accent: '#ff8a4a', price: { gems: 350 }, desc: 'A fox of living coals. Adds Attack and burns on hit.', bonus: { atkPct: 0.06, burn: 0.02 }, atk: 0.45, cd: 2.6 },
    { id: 'frost_hare', name: 'Frost Hare', type: 'beast', rarity: 1, color: '#26364a', accent: '#7cc9ff', price: { gems: 350 }, desc: 'Quick and cold. Adds Speed and Dodge.', bonus: { spd: 1, dodge: 0.015 }, atk: 0.35, cd: 2.2 },
    { id: 'moss_slime', name: 'Moss Slime', type: 'slime', rarity: 1, color: '#26382e', accent: '#9de07c', price: { gold: 9000 }, desc: 'A friendly blob. Adds Health and regeneration.', bonus: { hpPct: 0.05, regen: 2 }, atk: 0.3, cd: 3.4 },
    { id: 'grave_bat', name: 'Grave Bat', type: 'bat', rarity: 2, color: '#2c2340', accent: '#b97cff', price: { gems: 800 }, desc: 'Drains life for you. Adds Lifesteal.', bonus: { lifesteal: 0.02, crit: 0.01 }, atk: 0.5, cd: 2.4 },
    { id: 'ember_wisp', name: 'Ember Wisp', type: 'wraith', rarity: 2, color: '#3a2a34', accent: '#ffb35c', price: { gems: 900 }, desc: 'A mote of the old fire. Adds Attack and Crit.', bonus: { atkPct: 0.09, crit: 0.015 }, atk: 0.55, cd: 3.0 },
    { id: 'stone_pup', name: 'Stone Pup', type: 'golem', rarity: 2, color: '#33313a', accent: '#ffd18a', price: { gold: 26000 }, desc: 'A loyal little golem. Adds Defense and Thorns.', bonus: { defPct: 0.08, thorns: 2 }, atk: 0.4, cd: 3.2 },
    { id: 'storm_crow', name: 'Storm Crow', type: 'bat', rarity: 3, color: '#253348', accent: '#7ef9ff', price: { gems: 1800 }, desc: 'Strikes with lightning. Adds Speed and Luck.', bonus: { spd: 2, luck: 2 }, atk: 0.65, cd: 2.2, chain: true },
    { id: 'tiny_wyrm', name: 'Tiny Wyrm', type: 'dragon', rarity: 3, color: '#3a2430', accent: '#ff6a3d', price: { gems: 2600 }, desc: 'A wyrmling with a big appetite. Adds Attack.', bonus: { atkPct: 0.12, gold: 0.08 }, atk: 0.8, cd: 2.8 },
    { id: 'soul_lantern', name: 'Soul Lantern', type: 'wraith', rarity: 4, color: '#2c2440', accent: '#ff5f86', price: { gems: 4200 }, desc: 'A caged soul that hunts for you. Adds Luck and Drop Find.', bonus: { luck: 4, find: 0.12 }, atk: 0.7, cd: 2.4, lifesteal: 0.1 },
    { id: 'aurora_drake', name: 'Aurora Drake', type: 'dragon', rarity: 5, color: '#2a2444', accent: '#7ef9ff', price: { gems: 8000 }, desc: 'A shard of the aurora. Adds Attack and all Fortune.', bonus: { atkPct: 0.15, luck: 3, gold: 0.15, find: 0.15 }, atk: 0.95, cd: 2.2 }
  ];
  RL.pet = (id) => RL.PETS.find((p) => p.id === id) || null;

  /* ============================ MOUNTS ============================ */
  RL.MOUNTS = [
    { id: 'ashen_steed', name: 'Ashen Steed', type: 'beast', rarity: 1, color: '#332a33', accent: '#ffb35c', price: { gold: 14000 }, desc: 'A steady mount. +4% Health.', bonus: { hpPct: 0.04 } },
    { id: 'dire_wolf', name: 'Dire Wolf', type: 'beast', rarity: 2, color: '#2c3030', accent: '#9de07c', price: { gold: 42000 }, desc: '+2 Speed, +4% Attack.', bonus: { spd: 2, atkPct: 0.04 } },
    { id: 'frost_stag', name: 'Frost Stag', type: 'beast', rarity: 2, color: '#28384a', accent: '#7cc9ff', price: { gems: 1200 }, desc: '+3% Dodge, +2% Crit.', bonus: { dodge: 0.03, crit: 0.02 } },
    { id: 'cinder_drake', name: 'Cinder Drake', type: 'dragon', rarity: 3, color: '#3a2730', accent: '#ff6a3d', price: { gems: 2400 }, desc: '+8% Attack, +15% Gold Find.', bonus: { atkPct: 0.08, gold: 0.15 } },
    { id: 'void_manta', name: 'Void Manta', type: 'wraith', rarity: 4, color: '#2a2440', accent: '#b97cff', price: { gems: 4800 }, desc: '+10% Attack, +10% max Health.', bonus: { atkPct: 0.1, hpPct: 0.1 } },
    { id: 'emberfall_dragon', name: 'Emberfall Dragon', type: 'dragon', rarity: 5, color: '#3a2030', accent: '#ffb35c', price: { gems: 9500 }, desc: '+15% to all stats. The last of the great mounts.', bonus: { allPct: 0.15 } }
  ];
  RL.mount = (id) => RL.MOUNTS.find((m) => m.id === id) || null;

  /* ============================ COSMETICS ============================ */
  const C = [];
  const add = (o) => C.push(o);

  // hero skins — palette swaps, per hero
  const SKINS = {
    seren: [
      { id: 'seren_default', name: 'Ashen Warden', accent: '#ffb35c', color: '#2b2440', price: 0 },
      { id: 'seren_gilded', name: 'Gilded Warden', accent: '#ffd77a', color: '#3a2f26', price: { gold: 18000 } },
      { id: 'seren_frost', name: 'Frostguard', accent: '#8fe6ff', color: '#233444', price: { gems: 450 } }
    ],
    kael: [
      { id: 'kael_default', name: 'Emberblade', accent: '#ff6a3d', color: '#341f2c', price: 0 },
      { id: 'kael_void', name: 'Voidblade', accent: '#b97cff', color: '#241d38', price: { gems: 500 } },
      { id: 'kael_white', name: 'Whiteflame', accent: '#ffe9a8', color: '#3a3030', price: { gold: 24000 } }
    ],
    lyra: [
      { id: 'lyra_default', name: 'Frostweaver', accent: '#7cc9ff', color: '#22304a', price: 0 },
      { id: 'lyra_ember', name: 'Emberweaver', accent: '#ff8a4a', color: '#3a2430', price: { gems: 500 } },
      { id: 'lyra_aurora', name: 'Auroraweaver', accent: '#7ef9ff', color: '#1d3640', price: { gold: 26000 } }
    ],
    vex: [
      { id: 'vex_default', name: 'Nightshade', accent: '#b97cff', color: '#1e1830', price: 0 },
      { id: 'vex_blood', name: 'Bloodshade', accent: '#ff5f86', color: '#2c1824', price: { gems: 550 } },
      { id: 'vex_gold', name: 'Goldshade', accent: '#f0c274', color: '#2c2620', price: { gold: 30000 } }
    ],
    solenne: [
      { id: 'solenne_default', name: 'Dawnpriest', accent: '#ffe9a8', color: '#3a3048', price: 0 },
      { id: 'solenne_ember', name: 'Emberpriest', accent: '#ff9a6a', color: '#382832', price: { gems: 550 } },
      { id: 'solenne_void', name: 'Voidpriest', accent: '#c9a8ff', color: '#2a2344', price: { gold: 30000 } }
    ],
    bram: [
      { id: 'bram_default', name: 'Wildcaller', accent: '#9de07c', color: '#22302a', price: 0 },
      { id: 'bram_ash', name: 'Ashcaller', accent: '#ffb35c', color: '#332a24', price: { gems: 600 } },
      { id: 'bram_frost', name: 'Frostcaller', accent: '#7cc9ff', color: '#25313a', price: { gold: 32000 } }
    ]
  };
  for (const hero in SKINS) for (const s of SKINS[hero]) add({ id: s.id, kind: 'skin', hero: hero, name: s.name, accent: s.accent, color: s.color, price: s.price });

  // dice skins
  add({ id: 'dice_bone', kind: 'dice', name: 'Bone Dice', price: 0, style: 'bone', a: '#f6dfb2', b: '#c8995a', ink: '#3a2208' });
  add({ id: 'dice_obsidian', kind: 'dice', name: 'Obsidian Dice', price: { gold: 12000 }, style: 'obsidian', a: '#2e2a3c', b: '#151220', ink: '#f0c274' });
  add({ id: 'dice_ember', kind: 'dice', name: 'Ember Dice', price: { gems: 350 }, style: 'ember', a: '#ff9a5c', b: '#b8361c', ink: '#2a0e04' });
  add({ id: 'dice_frost', kind: 'dice', name: 'Frost Dice', price: { gems: 350 }, style: 'frost', a: '#c9f2ff', b: '#4a90c9', ink: '#0d2438' });
  add({ id: 'dice_star', kind: 'dice', name: 'Starforged Dice', price: { gems: 900 }, style: 'star', a: '#e7d4ff', b: '#6a3bc9', ink: '#1d0f38' });

  // board skins
  add({ id: 'board_ashen', kind: 'board', name: 'Ashen Road', price: 0, a: '#8f7b6a', b: '#4a3d38', accent: '#ffb35c' });
  add({ id: 'board_pine', kind: 'board', name: 'Hollow Pine', price: { gold: 16000 }, a: '#6b7a5c', b: '#33402f', accent: '#9de07c' });
  add({ id: 'board_sunken', kind: 'board', name: 'Sunken Vault', price: { gems: 400 }, a: '#557482', b: '#263a44', accent: '#63e6d2' });
  add({ id: 'board_ember', kind: 'board', name: 'Emberfall', price: { gems: 700 }, a: '#8a5a4a', b: '#3a1f24', accent: '#ff6a3d' });
  add({ id: 'board_void', kind: 'board', name: 'Void Marble', price: { gems: 1100 }, a: '#5a4a7a', b: '#241d38', accent: '#b97cff' });

  // trails
  add({ id: 'trail_ember', kind: 'trail', name: 'Ember Trail', price: 0, color: '#ff8a4a' });
  add({ id: 'trail_frost', kind: 'trail', name: 'Frost Trail', price: { gold: 9000 }, color: '#7cc9ff' });
  add({ id: 'trail_void', kind: 'trail', name: 'Void Trail', price: { gems: 300 }, color: '#b97cff' });
  add({ id: 'trail_gold', kind: 'trail', name: 'Gilded Trail', price: { gold: 30000 }, color: '#f0c274' });
  add({ id: 'trail_soul', kind: 'trail', name: 'Soul Trail', price: { gems: 800 }, color: '#7ef9ff' });

  // nameplates / titles
  add({ id: 'title_wanderer', kind: 'title', name: 'The Wanderer', price: 0, title: 'The Wanderer' });
  add({ id: 'title_gatekeeper', kind: 'title', name: 'Gatekeeper', price: { gold: 15000 }, title: 'Gatekeeper of Emberfall' });
  add({ id: 'title_mythbreaker', kind: 'title', name: 'Mythbreaker', price: { gems: 600 }, title: 'Mythbreaker' });
  add({ id: 'title_endless', kind: 'title', name: 'Endless', price: { gems: 1000 }, title: 'Walker of the Endless' });
  add({ id: 'title_emberlord', kind: 'title', name: 'Emberlord', price: { gems: 1800 }, title: 'Emberlord' });

  RL.COSMETICS = C;
  RL.cosmetic = (id) => C.find((c) => c.id === id) || null;
  RL.cosmeticsByKind = (kind) => C.filter((c) => c.kind === kind);
  RL.heroSkins = (hero) => C.filter((c) => c.kind === 'skin' && c.hero === hero);

  RL.FREE_COSMETICS = C.filter((c) => !c.price || (c.price.gold === 0 && c.price.gems === 0)).map((c) => c.id);

  RL.GEM_SHOP = [
    { id: 'g_gold1', name: 'Pouch of Gold', desc: '2,500 Gold', icon: 'coin', price: { gems: 100 }, grant: { gold: 2500 } },
    { id: 'g_gold2', name: 'Chest of Gold', desc: '15,000 Gold', icon: 'coin', price: { gems: 500 }, grant: { gold: 15000 }, badge: 'hot' },
    { id: 'g_ess1', name: 'Essence Vial', desc: '150 Essence', icon: 'essence', price: { gems: 120 }, grant: { essence: 150 } },
    { id: 'g_ess2', name: 'Essence Cask', desc: '900 Essence', icon: 'essence', price: { gems: 600 }, grant: { essence: 900 } },
    { id: 'g_key', name: 'Ember Key', desc: 'Skip a stage\u2019s boss (1 use)', icon: 'key', price: { gems: 250 }, grant: { item: 'key' } },
    { id: 'g_shard1', name: 'Shard Cache', desc: '60 Ember Shards', icon: 'shard', price: { gems: 300 }, grant: { shards: 60 } }
  ];
})();
