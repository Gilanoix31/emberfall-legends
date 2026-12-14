/* Story chapters, modifiers, quests and achievements */
(function () {
  'use strict';
  const RL = window.RL;

  /* ============================ RUN MODIFIERS ============================ */
  RL.MODIFIERS = {
    calm: { id: 'calm', name: 'Clear Skies', desc: 'No special rules.', icon: 'sun', mods: {} },
    fog: { id: 'fog', name: 'Ashen Fog', desc: 'Foes gain +12% Dodge.', icon: 'wind', mods: { enemyDodge: 0.12 } },
    emberrain: { id: 'emberrain', name: 'Ember Rain', desc: 'Foes burn on hit. Burning foes take +20% damage.', icon: 'flame', mods: { enemyBurn: 1, burnBonus: 0.2 } },
    horde: { id: 'horde', name: 'Horde', desc: 'Battles have one extra foe.', icon: 'skull', mods: { extraEnemy: 1 } },
    greed: { id: 'greed', name: 'Gilded Hunt', desc: '+60% Gold Find, but foes have +20% Health.', icon: 'coin', mods: { goldBonus: 0.6, enemyHp: 0.2 } },
    noflask: { id: 'noflask', name: 'Dry Canteen', desc: 'No potions drop this run.', icon: 'potion', mods: { noPotions: 1 } },
    swift: { id: 'swift', name: 'Fleet Shadows', desc: 'Foes gain +2 Speed.', icon: 'wind', mods: { enemySpd: 2 } },
    brittle: { id: 'brittle', name: 'Brittle Bones', desc: 'Foes have -20% Health, but revive at 30% once.', icon: 'skull', mods: { enemyHp: -0.2, enemyRevive: 0.3 } },
    frenzy: { id: 'frenzy', name: 'Frenzy', desc: 'Foes gain +20% Attack Speed.', icon: 'bolt', mods: { enemySpeed: 0.2 } },
    mirrors: { id: 'mirrors', name: 'Mirror Hall', desc: 'Foes reflect 15% of damage taken.', icon: 'shield', mods: { enemyThorns: 0.15 } },
    burning_ground: { id: 'burning_ground', name: 'Burning Ground', desc: 'You lose 2% Health at the start of each tile.', icon: 'flame', mods: { groundBurn: 0.02 } },
    treasure: { id: 'treasure', name: 'Treasure Hunt', desc: 'Two extra treasure tiles, but the boss is stronger.', icon: 'chest', mods: { extraChest: 2, bossHp: 0.25 } },
    chill: { id: 'chill', name: 'Long Winter', desc: 'Foes chill on hit, slowing your attacks.', icon: 'frost', mods: { enemyChill: 1 } },
    bloodmoon: { id: 'bloodmoon', name: 'Blood Moon', desc: 'All healing +40%, all damage taken +15%.', icon: 'heart', mods: { healBonus: 0.4, dmgTaken: 0.15 } }
  };

  function stage(id, name, power, o) {
    o = o || {};
    return {
      id: id,
      name: name,
      power: power,
      desc: o.desc || '',
      modifier: o.modifier || 'calm',
      elite: o.elite || 0,
      boss: o.boss || null,
      bossPower: o.bossPower || power + 1,
      gems: o.gems != null ? o.gems : 30 + power * 6,
      gold: o.gold != null ? o.gold : 120 + power * 45,
      xp: o.xp != null ? o.xp : 40 + power * 14,
      chests: o.chests || 2,
      tiles: o.tiles || 26,
      pre: o.pre || null,
      post: o.post || null
    };
  }

  RL.CHAPTERS = [
    {
      id: 'ch1', name: 'Ashen Shore', numeral: 'I',
      subtitle: 'Where the first fire fell',
      tint: '#ff9a5c',
      desc: 'A burnt coastline of black sand and cargo that never arrived. Something still walks the tide.',
      unlock: null,
      stages: [
        stage('1-1', 'Black Sand', 1, { desc: 'The shore is warm underfoot.', tiles: 22, pre: ['The ember tide pulls back and leaves a path of glass.', 'Seren: "Stay close. The ash remembers footsteps."'] }),
        stage('1-2', 'Wreck of the Pale Gull', 2, { desc: 'A drowned hull, still full of things.', modifier: 'calm', chests: 3 }),
        stage('1-3', 'Cinder Pools', 3, { desc: 'The water boils in slow circles.', modifier: 'burning_ground' }),
        stage('1-4', 'The Salt Chapel', 4, { desc: 'An altar under a hundred years of salt.', modifier: 'fog', chests: 3 }),
        stage('1-5', 'Ashen Gate', 5, { desc: 'The old gate still stands. The warden does not.', modifier: 'horde', pre: ['Something enormous drags itself upright behind the gate.', 'Seren: "That is what is left of my order."'] }),
        stage('1-6', 'The Charred Warden', 6, { desc: 'A gatekeeper who never received the order to stand down.', modifier: 'frenzy', boss: 'b_warden', bossPower: 7, elite: 1, gems: 120, tiles: 30, post: ['The Warden crumbles into cinders, and the gate opens on a road of pines.', 'A shard of black glass remains in your hand. It is warm.'] })
      ]
    },
    {
      id: 'ch2', name: 'Hollow Pine', numeral: 'II',
      subtitle: 'A forest that listens',
      tint: '#9de07c',
      desc: 'Pines grow in rings around nothing. The animals watch, and do not run.',
      unlock: 'ch1',
      stages: [
        stage('2-1', 'The Listening Woods', 7, { desc: 'No birdsong. Only breathing.', modifier: 'fog', pre: ['The trees lean in when you speak.', 'Lyra: "Do not tell them your name."'] }),
        stage('2-2', 'Rootway', 8, { desc: 'Roots move under the soil like slow snakes.', modifier: 'brittle' }),
        stage('2-3', 'Hollow Market', 9, { desc: 'Stalls with no sellers. Prices still marked.', modifier: 'greed', chests: 4 }),
        stage('2-4', 'The Green Chapel', 10, { desc: 'A church grown, not built.', modifier: 'mirrors' }),
        stage('2-5', 'Thistle Gate', 11, { desc: 'The hedge is a wall. The wall is alive.', modifier: 'horde', elite: 1, pre: ['The thorns part like lips.', 'Bram: "She has been waiting for a long time."'] }),
        stage('2-6', 'Mother Thistle', 12, { desc: 'The forest keeps its mother at the center.', modifier: 'frenzy', boss: 'b_thistle', bossPower: 14, elite: 1, gems: 180, tiles: 32, post: ['The pines exhale at once and the ring opens.', 'Under Thistle\u2019s roots lies a flooded stair, going down.'] })
      ]
    },
    {
      id: 'ch3', name: 'The Sunken Vault', numeral: 'III',
      subtitle: 'What the water kept',
      tint: '#63e6d2',
      desc: 'A drowned treasury of a kingdom that taxed the tide.',
      unlock: 'ch2',
      stages: [
        stage('3-1', 'Tidewell Stair', 13, { desc: 'Every step is wet. The water is above you.', modifier: 'chill', pre: ['You descend through water that does not touch you.', 'Solenne: "The dead here are still counting."'] }),
        stage('3-2', 'The Counting Room', 14, { desc: 'Coins stacked in the shapes of people.', modifier: 'greed', chests: 4 }),
        stage('3-3', 'Drowned Barracks', 15, { desc: 'Armor rusted into the shape of the men inside.', modifier: 'horde', elite: 1 }),
        stage('3-4', 'The Gilded Hall', 16, { desc: 'Gold leaf over everything, including the walls.', modifier: 'mirrors', chests: 4 }),
        stage('3-5', 'Throne Approach', 17, { desc: 'A red carpet, preserved by salt.', modifier: 'bloodmoon', pre: ['A crown floats above the throne, still full of head.', 'Vex: "Kings are just corpses with better clothes."'] }),
        stage('3-6', 'The Drowned King', 18, { desc: 'He has been waiting for a subject.', modifier: 'frenzy', boss: 'b_king', bossPower: 20, elite: 1, gems: 250, tiles: 34, post: ['The crown sinks. So does the vault, more slowly than it should.', 'In the last dry room, a map to the Citadel burns itself into the wall.'] })
      ]
    },
    {
      id: 'ch4', name: 'Emberfall Citadel', numeral: 'IV',
      subtitle: 'The last flame',
      tint: '#ff6a3d',
      desc: 'The city that burned without ever going out. The source of the ash.',
      unlock: 'ch3',
      stages: [
        stage('4-1', 'The Long Bridge', 19, { desc: 'The bridge is cooled lava. It hums.', modifier: 'burning_ground', pre: ['The citadel burns in silence, upside down in the smoke.', 'Kael: "I was born here. I think."'] }),
        stage('4-2', 'Cinder Bazaar', 20, { desc: 'A market of blackened stalls, still trading.', modifier: 'greed', chests: 4 }),
        stage('4-3', 'The Furnace Road', 21, { desc: 'Heat without smoke. Light without fire.', modifier: 'emberrain' }),
        stage('4-4', 'Hall of Wardens', 22, { desc: 'Statues of the order, all facing the same door.', modifier: 'mirrors', elite: 1 }),
        stage('4-5', 'The Last Door', 23, { desc: 'Behind it, the flame that made the ash.', modifier: 'frenzy', pre: ['The door opens before you touch it.', 'Seren: "The flame is not a fire. It is a hunger wearing fire."'] }),
        stage('4-6', 'Emberfall Avatar', 24, { desc: 'The shape the flame wears when it is looked at.', modifier: 'bloodmoon', boss: 'b_avatar', bossPower: 27, elite: 1, gems: 400, tiles: 36, post: ['The Avatar falls into itself and becomes a small, quiet coal.', 'You carry it out. The ash follows you like a dog.'] })
      ]
    }
  ];

  RL.STORY = {};
  RL.CHAPTERS.forEach((c) => c.stages.forEach((s) => { s.chapter = c.id; RL.STORY[s.id] = s; }));
  RL.storyStage = (id) => RL.STORY[id] || null;
  RL.chapter = (id) => RL.CHAPTERS.find((c) => c.id === id) || RL.CHAPTERS[0];

  RL.modifier = (id) => RL.MODIFIERS[id] || RL.MODIFIERS.calm;

  /* ============================ DAILY QUESTS ============================ */
  RL.DAILY_QUESTS = [
    { id: 'q_runs', name: 'Take the Road', icon: 'map', metric: 'runsStarted', target: 3, reward: { gems: 90, gold: 4000 }, desc: 'Start 3 runs.' },
    { id: 'q_kills', name: 'Cull the Ash', icon: 'skull', metric: 'enemiesKilled', target: 120, reward: { gems: 70, gold: 5000 }, desc: 'Defeat 120 foes.' },
    { id: 'q_battles', name: 'Hold the Line', icon: 'sword', metric: 'battlesWon', target: 15, reward: { gems: 80, gold: 4500 }, desc: 'Win 15 battles.' },
    { id: 'q_dice', name: 'Trust the Dice', icon: 'dice', metric: 'diceRolled', target: 40, reward: { gems: 60, gold: 3500 }, desc: 'Roll the dice 40 times.' },
    { id: 'q_chests', name: 'Open Graves', icon: 'chest', metric: 'chestsOpened', target: 5, reward: { gems: 70, gold: 3000 }, desc: 'Open 5 treasure tiles.' },
    { id: 'q_skills', name: 'Unleash', icon: 'bolt', metric: 'skillsUsed', target: 25, reward: { gems: 60, gold: 3000 }, desc: 'Use 25 hero skills.' },
    { id: 'q_boss', name: 'Topple', icon: 'crown', metric: 'bossesKilled', target: 1, reward: { gems: 120, gold: 6000 }, desc: 'Defeat a boss.' },
    { id: 'q_loot', name: 'Collector', icon: 'gem', metric: 'itemsFound', target: 20, reward: { gems: 80, gold: 3500 }, desc: 'Find 20 items.' },
    { id: 'q_gold', name: 'Tithe', icon: 'coin', metric: 'goldEarned', target: 15000, reward: { gems: 100, gold: 0 }, desc: 'Earn 15,000 Gold.' }
  ];
  RL.quest = (id) => RL.DAILY_QUESTS.find((q) => q.id === id);

  /* ============================ ACHIEVEMENTS ============================ */
  RL.ACHIEVEMENTS = [
    { id: 'a_first', name: 'First Steps', desc: 'Complete your first run.', metric: 'runsCompleted', target: 1, reward: { gems: 80 }, icon: 'map' },
    { id: 'a_runs10', name: 'Roadwarden', desc: 'Complete 10 runs.', metric: 'runsCompleted', target: 10, reward: { gems: 250 }, icon: 'map' },
    { id: 'a_runs50', name: 'The Long Road', desc: 'Complete 50 runs.', metric: 'runsCompleted', target: 50, reward: { gems: 800 }, icon: 'map' },
    { id: 'a_kills500', name: 'Ashen Reaper', desc: 'Defeat 500 foes.', metric: 'enemiesKilled', target: 500, reward: { gems: 300 }, icon: 'skull' },
    { id: 'a_kills5000', name: 'Cinderstorm', desc: 'Defeat 5,000 foes.', metric: 'enemiesKilled', target: 5000, reward: { gems: 1200 }, icon: 'skull' },
    { id: 'a_boss10', name: 'Boss Breaker', desc: 'Defeat 10 bosses.', metric: 'bossesKilled', target: 10, reward: { gems: 400 }, icon: 'crown' },
    { id: 'a_epic', name: 'A Fine Find', desc: 'Find an Epic item.', metric: 'epicFound', target: 1, reward: { gems: 150 }, icon: 'gem' },
    { id: 'a_legend', name: 'Legend in the Making', desc: 'Find a Legendary item.', metric: 'legendaryFound', target: 1, reward: { gems: 500 }, icon: 'star' },
    { id: 'a_mythic', name: 'Mythic', desc: 'Find a Mythic item.', metric: 'mythicFound', target: 1, reward: { gems: 1200 }, icon: 'star' },
    { id: 'a_primal', name: 'Primal', desc: 'Find a Primal item.', metric: 'primalFound', target: 1, reward: { gems: 3000 }, icon: 'star' },
    { id: 'a_ch1', name: 'Out of the Ash', desc: 'Clear Chapter I.', metric: 'chapter1', target: 1, reward: { gems: 200 }, icon: 'book' },
    { id: 'a_ch2', name: 'The Forest Listens', desc: 'Clear Chapter II.', metric: 'chapter2', target: 1, reward: { gems: 350 }, icon: 'book' },
    { id: 'a_ch3', name: 'The Water Gives', desc: 'Clear Chapter III.', metric: 'chapter3', target: 1, reward: { gems: 500 }, icon: 'book' },
    { id: 'a_ch4', name: 'Emberlord', desc: 'Clear Chapter IV.', metric: 'chapter4', target: 1, reward: { gems: 1000 }, icon: 'crown' },
    { id: 'a_endless10', name: 'Deeper Still', desc: 'Reach floor 10 in Endless.', metric: 'endlessBest', target: 10, reward: { gems: 150 }, icon: 'hourglass' },
    { id: 'a_endless30', name: 'The Descent', desc: 'Reach floor 30 in Endless.', metric: 'endlessBest', target: 30, reward: { gems: 500 }, icon: 'hourglass' },
    { id: 'a_endless60', name: 'Walker of the Endless', desc: 'Reach floor 60 in Endless.', metric: 'endlessBest', target: 60, reward: { gems: 1500 }, icon: 'hourglass' },
    { id: 'a_gold100k', name: 'A Small Fortune', desc: 'Earn 100,000 Gold in total.', metric: 'goldEarned', target: 100000, reward: { gems: 350 }, icon: 'coin' },
    { id: 'a_gems10k', name: 'Gemkeeper', desc: 'Earn 10,000 Gems in total.', metric: 'gemsEarned', target: 10000, reward: { gems: 1000 }, icon: 'gem' },
    { id: 'a_gacha100', name: 'Fate\u2019s Favorite', desc: 'Make 100 pulls.', metric: 'pulls', target: 100, reward: { gems: 700 }, icon: 'dice' },
    { id: 'a_level20', name: 'Veteran', desc: 'Reach account level 20.', metric: 'level', target: 20, reward: { gems: 400 }, icon: 'star' },
    { id: 'a_level40', name: 'Legend', desc: 'Reach account level 40.', metric: 'level', target: 40, reward: { gems: 1500 }, icon: 'star' },
    { id: 'a_fullgear', name: 'Standing Tall', desc: 'Equip an item in every slot.', metric: 'fullGear', target: 1, reward: { gems: 200 }, icon: 'armor' },
    { id: 'a_pets', name: 'Beastfriend', desc: 'Own 3 pets.', metric: 'petsOwned', target: 3, reward: { gems: 300 }, icon: 'paw' },
    { id: 'a_cosmetics', name: 'Dress to Kill', desc: 'Own 8 cosmetics.', metric: 'cosmeticsOwned', target: 8, reward: { gems: 350 }, icon: 'crown' }
  ];
  RL.achievement = (id) => RL.ACHIEVEMENTS.find((a) => a.id === id) || null;
})();
