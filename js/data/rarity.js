/* Rarity ladder and drop probability model */
(function () {
  'use strict';
  const RL = window.RL;

  RL.RARITY = [
    { key: 'common', name: 'Common', color: '#aab2c0', mult: 1.00, affixes: 1, salvage: 10, order: 0, weight: 5600 },
    { key: 'uncommon', name: 'Uncommon', color: '#63d98b', mult: 1.16, affixes: 2, salvage: 24, order: 1, weight: 2500 },
    { key: 'rare', name: 'Rare', color: '#59a9ff', mult: 1.36, affixes: 3, salvage: 55, order: 2, weight: 1150 },
    { key: 'epic', name: 'Epic', color: '#b877ff', mult: 1.64, affixes: 4, salvage: 135, order: 3, weight: 420 },
    { key: 'legendary', name: 'Legendary', color: '#ffb64d', mult: 1.98, affixes: 5, salvage: 380, order: 4, weight: 105 },
    { key: 'mythic', name: 'Mythic', color: '#ff5f86', mult: 2.45, affixes: 6, salvage: 1100, order: 5, weight: 15 },
    { key: 'primal', name: 'Primal', color: '#7ef9ff', mult: 3.15, affixes: 7, salvage: 3200, order: 6, weight: 1 }
  ];

  RL.rarity = (i) => RL.RARITY[Math.max(0, Math.min(RL.RARITY.length - 1, i | 0))];
  RL.rarityName = (i) => RL.rarity(i).name;
  RL.rarityColor = (i) => RL.rarity(i).color;

  /**
   * Roll a rarity index.
   * @param {Rng} rng
   * @param {object} o {luck (0..n), depth (run floor), min (index), bonus (index points)}
   */
  RL.rollRarity = function (rng, o) {
    o = o || {};
    const luck = Math.max(0, o.luck || 0);
    const depth = Math.max(0, o.depth || 0);
    const min = Math.max(0, o.min || 0);
    const bonus = Math.max(0, o.bonus || 0);
    const w = [];
    let total = 0;
    for (let i = 0; i < RL.RARITY.length; i++) {
      let weight = RL.RARITY[i].weight;
      if (i < min) weight = 0;
      // luck has diminishing pull toward the top of the ladder
      weight *= 1 + luck * 0.021 * i * i + depth * 0.0022 * i * i;
      if (i > 0) weight += bonus * (i === 1 ? 20 : i === 2 ? 7 : i === 3 ? 2 : 0.4);
      w.push(weight); total += weight;
    }
    let r = rng.next() * total;
    for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; }
    return 0;
  };

  /** human readable odds for a luck/depth setup */
  RL.rarityOdds = function (o) {
    const luck = (o && o.luck) || 0, depth = (o && o.depth) || 0, min = (o && o.min) || 0;
    const w = []; let total = 0;
    for (let i = 0; i < RL.RARITY.length; i++) {
      let weight = RL.RARITY[i].weight;
      if (i < min) weight = 0;
      weight *= 1 + luck * 0.021 * i * i + depth * 0.0022 * i * i;
      w.push(weight); total += weight;
    }
    return w.map((x) => (total ? x / total : 0));
  };

  RL.rarityClass = (i) => 'r-' + Math.max(0, Math.min(6, i | 0));

  RL.RARITY_CHOICES = {
    1: [0, 1],
    2: [1, 2],
    3: [2, 3],
    4: [3, 4],
    5: [4, 5],
    6: [5, 6]
  };
})();
