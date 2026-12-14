/* Save system */
(function () {
  'use strict';
  const RL = window.RL;
  const U = RL.U;

  const KEY = 'emberfall.save.v1';
  const S = (RL.Save = { profile: null, dirty: false, _t: null, lastSaved: 0 });

  S.defaults = function () {
    const now = Date.now();
    const freeCos = RL.FREE_COSMETICS.slice();
    ['seren_default', 'kael_default', 'lyra_default', 'vex_default', 'solenne_default', 'bram_default', 'dice_bone', 'board_ashen', 'trail_ember', 'title_wanderer'].forEach((id) => {
      if (!freeCos.includes(id)) freeCos.push(id);
    });
    return {
      v: 1,
      createdAt: now,
      lastPlayed: now,
      playTime: 0,
      name: 'Wanderer',
      level: 1,
      xp: 0,
      gold: 1500,
      gems: 1000,
      essence: 300,
      shards: 0,
      keys: 0,
      hero: 'seren',
      heroes: { seren: { unlocked: true, asc: 0 } },
      gear: { weapon: null, helm: null, armor: null, boots: null, ring: null, amulet: null },
      inventory: [],
      talents: {},
      pets: {},
      pet: null,
      mounts: {},
      mount: null,
      cosmetics: {
        owned: freeCos,
        equipped: {
          skin: { seren: 'seren_default' },
          dice: 'dice_bone',
          board: 'board_ashen',
          trail: 'trail_ember',
          title: 'title_wanderer'
        }
      },
      story: { cleared: {}, seen: {} },
      endless: { best: 0, runs: 0, floor: 0 },
      gacha: { pulls: 0, sinceLegendary: 0, sinceMythic: 0, totalLegendary: 0, totalMythic: 0 },
      stats: {
        runsStarted: 0, runsCompleted: 0, wins: 0, losses: 0, battlesWon: 0,
        enemiesKilled: 0, bossesKilled: 0, elitesKilled: 0, diceRolled: 0,
        chestsOpened: 0, skillsUsed: 0, potionsUsed: 0, itemsFound: 0,
        epicFound: 0, legendaryFound: 0, mythicFound: 0, primalFound: 0,
        goldEarned: 0, gemsEarned: 0, essenceEarned: 0, shardsEarned: 0,
        itemsCrafted: 0, itemsSalvaged: 0, endlessBest: 0, endlessRuns: 0,
        chapter1: 0, chapter2: 0, chapter3: 0, chapter4: 0,
        fullGear: 0, petsOwned: 0, cosmeticsOwned: 0, level: 1,
        maxHit: 0, damageDealt: 0, highestRarity: 0
      },
      quests: { date: '', list: [], claimed: [] },
      achievements: {},
      settings: {
        sfx: true, music: true, haptics: true,
        speed: 1, quality: 'auto', reduceMotion: false,
        autoSalvage: false, skipAnim: false, textSize: 'normal',
        showOdds: true
      },
      seen: {},
      flags: {},
      lastGift: 0
    };
  };

  S.merge = function (base, loaded) {
    if (!loaded || typeof loaded !== 'object') return base;
    const out = U.deepMerge(base, loaded);
    out.v = 1;
    // ensure arrays
    if (!Array.isArray(out.inventory)) out.inventory = [];
    if (!Array.isArray(out.cosmetics.owned)) out.cosmetics.owned = S.defaults().cosmetics.owned;
    return out;
  };

  S.load = function () {
    let raw = null;
    try { raw = U.store.get(KEY); } catch (e) {}
    let p = S.defaults();
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        p = S.merge(p, parsed);
      } catch (e) { console.warn('save corrupted, starting fresh', e); }
    }
    S.profile = p;
    S.repair(p);
    RL.Profile.ensureDaily(p);
    return p;
  };

  S.repair = function (p) {
    // remove broken items
    p.inventory = (p.inventory || []).filter((it) => it && RL.Items.base(it.baseId));
    for (const slot of RL.Items.SLOTS) {
      const it = p.gear[slot.id];
      if (it && !RL.Items.base(it.baseId)) p.gear[slot.id] = null;
    }
    if (!p.heroes || !p.heroes[p.hero]) { p.hero = 'seren'; p.heroes = p.heroes || {}; p.heroes.seren = { unlocked: true, asc: 0 }; }
    // every hero object
    for (const h of RL.HEROES) if (!p.heroes[h.id]) p.heroes[h.id] = { unlocked: h.unlock.type === 'free', asc: 0 };
    p.stats.level = p.level;
  };

  S.markDirty = function () {
    S.dirty = true;
    if (S._t) return;
    S._t = setTimeout(() => { S._t = null; S.flush(); }, 350);
  };

  S.flush = function () {
    if (!S.profile) return;
    S.profile.lastPlayed = Date.now();
    S.profile.stats.level = S.profile.level;
    try {
      U.store.set(KEY, JSON.stringify(S.profile));
      S.dirty = false;
      S.lastSaved = Date.now();
    } catch (e) { console.warn('save failed', e); }
  };

  S.export = function () {
    S.flush();
    const json = JSON.stringify(S.profile);
    try { return btoa(unescape(encodeURIComponent(json))); } catch (e) { return json; }
  };

  S.import = function (str) {
    str = (str || '').trim();
    if (!str) throw new Error('Empty save');
    let json = str;
    if (str[0] !== '{') {
      try { json = decodeURIComponent(escape(atob(str))); } catch (e) { throw new Error('Bad save format'); }
    }
    const obj = JSON.parse(json);
    if (!obj || typeof obj !== 'object' || !obj.stats) throw new Error('Not an Emberfall save');
    S.profile = S.merge(S.defaults(), obj);
    S.repair(S.profile);
    RL.Profile.ensureDaily(S.profile);
    S.flush();
    return S.profile;
  };

  S.reset = function () {
    S.profile = S.defaults();
    S.repair(S.profile);
    RL.Profile.ensureDaily(S.profile);
    S.flush();
    return S.profile;
  };

  window.addEventListener('pagehide', () => S.flush());
  document.addEventListener('visibilitychange', () => { if (document.hidden) S.flush(); });
})();
