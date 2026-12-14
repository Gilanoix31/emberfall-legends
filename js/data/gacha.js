/* Gacha — fully earnable with in-game currencies, transparent odds */
(function () {
  'use strict';
  const RL = window.RL;
  const U = RL.U;

  RL.BANNERS = [
    {
      id: 'gear',
      name: 'Emberforge Cache',
      tagline: 'Armory of the Fallen',
      desc: 'Relics pulled from the ash. Every pull can roll any gear slot and any rarity, Primal included.',
      icon: 'chest',
      cost: 90,
      cost10: 810,
      accent: '#ffb35c',
      featured: ['w_ember', 'h_cinders', 'a_ember', 'r_abyss', 'm_heart']
    },
    {
      id: 'bond',
      name: 'Wildbond Cache',
      tagline: 'Bonds that bite',
      desc: 'Pets, heroes and the gear they carry. Duplicate heroes become Essence.',
      icon: 'paw',
      cost: 120,
      cost10: 1080,
      accent: '#9de07c',
      featured: ['aurora_drake', 'soul_lantern', 'tiny_wyrm', 'storm_crow']
    }
  ];
  RL.banner = (id) => RL.BANNERS.find((b) => b.id === id) || RL.BANNERS[0];

  RL.GACHA_RATES = [0.44, 0.29, 0.17, 0.066, 0.021, 0.0045, 0.0005];
  RL.GACHA_PITY = { rare: 10, legendary: 80, mythic: 300 };

  RL.heroPool = (profile) => RL.HEROES.filter((h) => h.unlock.type !== 'free');
  RL.petPool = () => RL.PETS;

  RL.petWeight = (p) => [10, 10, 10, 6, 6, 6, 3, 3, 1.2, 0.4][Math.max(0, RL.PETS.indexOf(p))] || 1;

  /** Pull `count` results. Mutates gacha pity on profile. */
  RL.pull = function (rng, profile, bannerId, count) {
    const results = [];
    const g = profile.gacha;
    for (let i = 0; i < count; i++) {
      g.pulls = (g.pulls || 0) + 1;
      g.sinceLegendary = (g.sinceLegendary || 0) + 1;
      g.sinceMythic = (g.sinceMythic || 0) + 1;

      // bond banner: hero / pet / essence chance first
      if (bannerId === 'bond') {
        const r = rng.next();
        if (r < 0.055) {
          const pool = RL.heroPool(profile).filter((h) => !(profile.heroes[h.id] && profile.heroes[h.id].unlocked));
          if (pool.length) {
            const hero = rng.pick(pool);
            results.push({ kind: 'hero', hero: hero.id });
            continue;
          }
        } else if (r < 0.15) {
          const pet = rng.weighted(RL.PETS, RL.petWeight);
          results.push({ kind: 'pet', pet: pet.id });
          continue;
        } else if (r < 0.18) {
          const amount = rng.pick([200, 300, 500]);
          results.push({ kind: 'currency', currency: 'essence', amount: amount });
          continue;
        }
      }

      let idx;
      if (g.sinceMythic >= RL.GACHA_PITY.mythic) idx = 5;
      else if (g.sinceLegendary >= RL.GACHA_PITY.legendary) idx = 4;
      else idx = rollGachaRarity(rng);

      if (idx >= 5) { g.sinceMythic = 0; g.sinceLegendary = 0; g.totalMythic = (g.totalMythic || 0) + 1; }
      else if (idx >= 4) { g.sinceLegendary = 0; g.totalLegendary = (g.totalLegendary || 0) + 1; }

      const item = RL.Items.generate(rng, {
        level: Math.max(1, profile.level + 1),
        rarity: idx,
        luck: 2,
        depth: 6
      });
      results.push({ kind: 'item', item: item, pity: idx >= 4 });
    }
    // 10-pull floor: at least one Rare+ result
    if (count >= 10) {
      const hasRare = results.some((r) => (r.kind === 'item' && r.item.rarity >= 2) || r.kind === 'hero' || r.kind === 'pet');
      if (!hasRare) {
        const item = RL.Items.generate(rng, { level: Math.max(1, profile.level + 1), rarity: 2, luck: 2 });
        results[results.length - 1] = { kind: 'item', item: item, pity: true };
      }
    }
    profile.gacha.pulls = g.pulls;
    return results;
  };

  function rollGachaRarity(rng) {
    const r = rng.next();
    let acc = 0;
    for (let k = 0; k < RL.GACHA_RATES.length; k++) {
      acc += RL.GACHA_RATES[k];
      if (r <= acc) return k;
    }
    return 0;
  }

  RL.gachaOdds = function (bannerId) {
    if (bannerId === 'bond') {
      return [
        { label: 'Hero unlock', pct: 5.5, idx: 5 },
        { label: 'Pet', pct: 9.5, idx: 4 },
        { label: 'Essence', pct: 3, idx: 3 },
        { label: 'Gear (all rarities)', pct: 82, idx: 2 }
      ];
    }
    return RL.GACHA_RATES.map((p, i) => ({ label: RL.rarity(i).name + ' gear', pct: p * 100, idx: i }));
  };

  RL.pullCost = function (bannerId, count) {
    const b = RL.banner(bannerId);
    return count >= 10 ? b.cost10 : b.cost * count;
  };

  /** Shop: cosmetic price check + grant helpers are in profile.js */
  RL.storeSections = [
    { id: 'featured', name: 'Featured' },
    { id: 'skins', name: 'Skins' },
    { id: 'dice', name: 'Dice' },
    { id: 'boards', name: 'Boards' },
    { id: 'trails', name: 'Trails' },
    { id: 'titles', name: 'Titles' }
  ];
})();
