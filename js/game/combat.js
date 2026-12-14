/* Combat engine: real-time auto-battle with skill + potion, canvas rendered */
(function () {
  'use strict';
  const RL = window.RL;
  const U = RL.U;
  const R = RL.Render;

  /* ---------- shared stat assembly for a run ---------- */
  RL.Combat = {};

  RL.Combat.collectRunMods = function (run) {
    const mods = {};
    const add = (src) => {
      if (!src) return;
      for (const k in src) mods[k] = (mods[k] || 0) + src[k];
    };
    if (run && run.relics) for (const r of run.relics) add(r.mods);
    if (run && run.buffs) for (const b of run.buffs) add(b.mods);
    return mods;
  };

  RL.Combat.runStats = function (profile, run) {
    const base = RL.Profile.computeStats(profile);
    const mods = RL.Combat.collectRunMods(run);
    const allPct = mods.allPct || 0;
    const s = Object.assign({}, base);
    s.atk = Math.round(base.atk * (1 + (mods.atkPct || 0) + allPct));
    s.maxHp = Math.round(base.maxHp * (1 + (mods.hpPct || 0) + allPct));
    s.def = Math.round(base.def * (1 + (mods.defPct || 0) + allPct));
    s.spd = U.round(base.spd + (mods.spd || 0), 2);
    s.crit = U.clamp(base.crit + (mods.crit || 0), 0, 0.85);
    s.critDmg = base.critDmg + (mods.critDmg || 0);
    s.dodge = U.clamp(base.dodge + (mods.dodge || 0), 0, 0.6);
    s.lifesteal = U.clamp(base.lifesteal + (mods.lifesteal || 0), 0, 0.5);
    s.regen = base.regen + (mods.regen || 0);
    s.thorns = base.thorns + (mods.thorns || 0);
    s.thornsPct = (base.thornsPct || 0) + (mods.thornsPct || 0);
    s.luck = base.luck + (mods.luck || 0);
    s.gold = base.gold + (mods.gold || 0);
    s.find = base.find + (mods.find || 0);
    s.xp = base.xp + (mods.xp || 0);
    s.atkSpeed = base.atkSpeed + (mods.atkSpeed || 0);
    s.skillCdr = base.skillCdr + (mods.skillCdr || 0);
    if (run && run.mods) {
      if (run.mods.goldBonus) s.gold += run.mods.goldBonus;
      s.healBonus = (run.mods.healBonus || 0);
      s.dmgTaken = (run.mods.dmgTaken || 0);
    }
    s.mods = mods;
    return s;
  };

  const NAMES = {
    burn: { icon: 'flame', color: '#ff6a3d' },
    venom: { icon: 'venom', color: '#9de07c' },
    chill: { icon: 'frost', color: '#7cc9ff' },
    freeze: { icon: 'frost', color: '#8fe6ff' },
    stun: { icon: 'bolt', color: '#ffd77a' },
    rage: { icon: 'flame', color: '#ff8a5c' }
  };

  function Combat(opts) {
    this.o = opts || {};
    this.canvas = this.o.canvas;
    this.ctx = null;
    this.w = 0; this.h = 0;
    this.speed = this.o.speed || 1;
    this.paused = false;
    this.ended = false;
    this.time = 0;
    this.acc = 0;
    this.last = 0;
    this.raf = 0;
    this.intro = 0.9;
    this.shake = 0;
    this.units = [];
    this.texts = [];
    this.log = [];
    this.burst = new R.Burst(140);
    this.particles = [];
    this.skillCd = 0;
    this.skillCdMax = 1;
    this.potions = this.o.potions || 0;
    this.hits = 0;
    this.kills = 0;
    this.momentum = 0;
    this._tmp = { x: 0, y: 0 };
    this.start();
  }

  Combat.prototype.start = function () {
    const o = this.o;
    const stats = o.stats;
    const heroSkill = o.hero.skill;
    this.hero = {
      side: 'hero',
      name: o.hero.name,
      sprite: o.hero.sprite,
      color: o.hero.color,
      accent: o.hero.accent,
      maxHp: o.maxHp || stats.maxHp,
      hp: U.clamp(o.heroHp != null ? o.heroHp : (o.maxHp || stats.maxHp), 0, o.maxHp || stats.maxHp),
      shield: 0,
      atk: stats.atk, def: stats.def, spd: stats.spd,
      crit: stats.crit, critDmg: stats.critDmg, dodge: stats.dodge,
      lifesteal: stats.lifesteal, regen: stats.regen, thorns: stats.thorns,
      thornsPct: stats.thornsPct || 0,
      mods: stats.mods || {},
      healBonus: stats.healBonus || 0,
      dmgTaken: stats.dmgTaken || 0,
      statuses: [],
      atkTimer: this.interval(stats) * 0.6,
      alive: true,
      hitFlash: 0, lunge: 0, bob: Math.random() * 6,
      skill: heroSkill,
      isHero: true,
      critHeal: (stats.mods && stats.mods.critHeal) || stats.critHeal || 0
    };
    this.skillCd = 0;
    this.skillCdMax = Math.max(1, heroSkill.cd * (1 / (1 + (stats.skillCdr || 0))));
    if (stats.mods && stats.mods.startShield) {
      this.hero.shield = Math.round(this.hero.maxHp * Math.min(0.5, stats.mods.startShield));
    }
    if (stats.startShield && !(stats.mods && stats.mods.startShield)) this.hero.shield = Math.round(this.hero.maxHp * Math.min(0.5, stats.startShield));

    this.enemies = (o.enemies || []).map((t, i) => {
      const hp = Math.round(t.maxHp * (1 + (o.enemyHpBonus || 0)));
      return {
        side: 'enemy',
        name: t.name,
        sprite: t.sprite,
        color: t.color,
        accent: t.accent,
        maxHp: hp, hp: hp, shield: 0,
        atk: t.atk, def: t.def, spd: t.spd,
        crit: t.crit || 0.05, critDmg: t.critDmg || 0.5,
        dodge: U.clamp((t.dodge || 0.01) + (o.enemyDodge || 0), 0, 0.5),
        lifesteal: (t.mods && t.mods.lifesteal) || 0,
        regen: 0, thorns: 0, thornsPct: (t.mods && t.mods.thornsPct) || (o.enemyThorns || 0),
        mods: t.mods || {},
        statuses: [],
        atkTimer: 0.6 + i * 0.35 + Math.random() * 0.4,
        alive: true, hitFlash: 0, lunge: 0, bob: Math.random() * 6,
        boss: t.boss, elite: t.elite, tier: t.tier || 1,
        startShieldPct: (t.mods && t.mods.startShield) || 0,
        revivePct: o.enemyRevive || 0,
        revived: false,
        power: o.power || 1
      };
    });
    this.enemies.forEach((e) => { if (e.startShieldPct) e.shield = Math.round(e.maxHp * e.startShieldPct); });
    this.enemies.forEach((e) => {
      if (e.mods && e.mods.summon) e.summonTimer = e.mods.summon;
    });
    this.units = [this.hero].concat(this.enemies);

    this.pet = null;
    if (o.pet && o.pet.def) {
      const pd = o.pet.def;
      this.pet = {
        def: pd,
        atk: Math.max(1, this.hero.atk * (pd.atk || 0.4)),
        timer: 1.2,
        cd: (pd.cd || 2.6) / (1 + (o.petSpeed || 0)),
        x: 0, y: 0
      };
    }

    this.layout();    this.addLog('A battle begins.');
    RL.Audio.sfx(this.enemies.some((e) => e.boss) ? 'boss' : 'step');
    const self = this;
    this.last = performance.now();
    const loop = (t) => {
      if (self.dead) return;
      self.raf = requestAnimationFrame(loop);
      if (document.hidden) { self.last = t; return; }
      let dt = (t - self.last) / 1000;
      self.last = t;
      if (dt > 0.1) dt = 0.1;
      self.frame(dt);
    };
    this.raf = requestAnimationFrame(loop);
  };

  Combat.prototype.interval = function (s) {
    return Math.max(0.70, 2.45 / (1 + Math.max(0, s.spd) * 0.030)) / (1 + (s.atkSpeed || 0));
  };

  Combat.prototype.layout = function () {
    const f = R.fit(this.canvas);
    this.ctx = f.ctx; this.w = f.w; this.h = f.h;
    const groundY = this.h * 0.83;
    const unitH = Math.min(this.h * 0.42, 220);
    this.groundY = groundY;
    this.heroScale = unitH / 66;
    this.hero.x = this.w * 0.22;
    this.hero.y = groundY;
    const n = this.enemies.length;
    const baseX = n >= 3 ? 0.62 : 0.7;
    const span = n >= 3 ? 0.3 : n === 2 ? 0.24 : 0;
    this.enemies.forEach((e, i) => {
      const fx = n === 1 ? 0.72 : baseX + (i / Math.max(1, n - 1)) * span;
      e.x = this.w * fx;
      e.y = groundY - (n >= 3 ? (i % 2) * unitH * 0.1 : 0) + (n >= 2 ? (i === 1 ? -8 : 4) : 0);
      e.scale = (n === 1 ? 1 : n === 2 ? 0.9 : 0.78) * (e.boss ? 1.2 : 1) * (unitH / 66);
    });
    if (this.pet) {
      this.pet.x = this.hero.x + 46;
      this.pet.y = groundY + 2;
    }
  };

  Combat.prototype.frame = function (dt) {
    if (this.paused) return;
    if (this.intro > 0) { this.intro -= dt; }
    const step = 1 / 30;
    if (this.intro <= 0) {
      this.acc += dt * this.speed;
      let n = 0;
      while (this.acc >= step && n < 10) { this.simulate(step); this.acc -= step; n++; }
      if (n >= 10) this.acc = 0;
    }
    this.updateVisual(dt);
    this.render();
  };

  /* ---------------- simulation ---------------- */
  Combat.prototype.simulate = function (dt) {
    if (this.ended) return;
    this.time += dt;
    const h = this.hero;

    // regen
    if (h.alive) {
      const rg = h.regen + h.maxHp * 0.0015;
      if (h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + rg * dt);
    }

    // statuses
    for (const u of this.units) {
      if (!u.alive) continue;
      this.tickStatuses(u, dt);
    }

    if (!h.alive) return;

    // hero attack
    const hSpeed = this.hasStatus(h, 'chill') ? 0.68 : 1;
    h.atkTimer -= dt * hSpeed;
    if (h.atkTimer <= 0) {
      if (this.canAct(h)) this.heroAttack();
      h.atkTimer = this.interval(h) * (0.94 + Math.random() * 0.12);
    }

    // enemies
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const es = this.hasStatus(e, 'chill') ? 0.68 : 1;
      e.atkTimer -= dt * es;
      if (e.atkTimer <= 0) {
        if (this.canAct(e)) this.enemyAttack(e);
        const mod = e.mods && e.mods.enrage && e.hp < e.maxHp * 0.5 ? 1.25 : 1;
        e.atkTimer = this.interval({ spd: e.spd, atkSpeed: 0 }) * mod;
      }
      if (e.mods && e.mods.summon) {
        e.summonTimer -= dt;
        if (e.summonTimer <= 0) {
          e.summonTimer = e.mods.summon;
          this.summonAdd(e);
        }
      }
    }

    // pet
    if (this.pet && h.alive) {
      this.pet.timer -= dt;
      if (this.pet.timer <= 0) {
        this.pet.timer = this.pet.cd;
        this.petAttack();
      }
    }

    // ground damage / board modifiers are applied outside combat
    this.checkEnd();
  };

  Combat.prototype.canAct = function (u) {
    return !this.hasStatus(u, 'stun') && !this.hasStatus(u, 'freeze');
  };

  Combat.prototype.hasStatus = function (u, type) {
    for (const s of u.statuses) if (s.type === type) return true;
    return false;
  };

  Combat.prototype.applyStatus = function (u, type, dur, opts) {
    if (!u.alive) return;
    opts = opts || {};
    if (type === 'freeze' || type === 'stun') {
      if (u.boss) dur *= 0.55;
      if (u.boss && Math.random() < 0.25) return;
    }
    const cur = u.statuses.find((s) => s.type === type);
    if (cur) { cur.dur = Math.max(cur.dur, dur); cur.dmg = Math.max(cur.dmg || 0, opts.dmg || 0); return; }
    u.statuses.push({
      type: type, dur: dur, max: dur,
      dmg: opts.dmg || 0, tick: 1, src: opts.src || null
    });
    if (type === 'burn' || type === 'venom') {
      this.floatText(u.x, u.y - 80, type === 'burn' ? 'BURN' : 'POISON', NAMES[type].color, 10);
    }
  };

  Combat.prototype.tickStatuses = function (u, dt) {
    let atkMul = 1;
    for (let i = u.statuses.length - 1; i >= 0; i--) {
      const s = u.statuses[i];
      s.dur -= dt;
      if (s.type === 'burn' || s.type === 'venom') {
        s.tick -= dt;
        if (s.tick <= 0) {
          s.tick = 1;
          const dmg = Math.max(1, s.dmg * (1 + (u.side === 'hero' ? 0 : 0)));
          this.directDamage(s.src || this.hero, u, dmg, { noCrit: true, color: NAMES[s.type].color, silent: true });
          this.burst.spawn(u.x, u.y - 40, 3, NAMES[s.type].color, 30, 1.6, 0.5);
        }
      } else if (s.type === 'chill') atkMul *= 0.68;
      if (s.dur <= 0) u.statuses.splice(i, 1);
    }
    u._atkMul = atkMul;
  };

  Combat.prototype.damage = function (src, tgt, mult, opts) {
    opts = opts || {};
    if (!tgt || !tgt.alive) return 0;
    let crit = opts.guaranteedCrit || (src.crit && Math.random() < (src.crit || 0));
    let dmg = (src.atk || 0) * (mult == null ? 1 : mult);
    if (opts.overwhelm && tgt.maxHp) dmg += tgt.maxHp * opts.overwhelm;
    const m = src.mods || {};
    if (m.bossDmg && tgt.boss) dmg *= 1 + m.bossDmg;
    if (m.executeBonus && tgt.hp / tgt.maxHp < (m.executeThreshold || 0.35)) dmg *= 1 + m.executeBonus;
    if (m.lowHpAtk && src.hp / src.maxHp < (m.lowHpThreshold || 0.4)) dmg *= 1 + m.lowHpAtk;
    if (m.burnBonus && this.hasStatus(tgt, 'burn')) dmg *= 1 + m.burnBonus;
    if (src.momentum) dmg *= 1 + src.momentum;
    if (src.side === 'hero' && this.hasStatus(tgt, 'chill') && m.chill) { /* chill passive */ }
    if (crit) dmg *= 1 + (src.critDmg || 0.5);
    if (opts.multBonus) dmg *= 1 + opts.multBonus;
    // defense mitigation (soft curve: armor matters but never nullifies damage)
    const def = Math.max(0, tgt.def || 0);
    dmg *= Math.max(0.30, 100 / (100 + def * 0.8));
    // dodge
    if (!opts.noDodge && tgt.dodge && Math.random() < tgt.dodge) {
      this.floatText(tgt.x, tgt.y - 70, 'MISS', '#8d82a6', 10);
      this.addLog(tgt.name + ' dodges.');
      return 0;
    }
    // variance
    dmg *= 0.92 + Math.random() * 0.16;
    if (src.side === 'enemy' && tgt.side === 'hero') dmg *= 1 + (tgt.dmgTaken || 0);
    dmg = Math.max(1, Math.round(dmg));
    if (crit) dmg = Math.round(dmg * 1.0);
    return this.applyDamage(src, tgt, dmg, { crit: crit, color: opts.color, silent: opts.silent, noThorns: opts.noThorns, noLifesteal: opts.noLifesteal });
  };

  Combat.prototype.applyDamage = function (src, tgt, raw, opts) {
    opts = opts || {};
    let dmg = raw;
    if (tgt.shield > 0) {
      const absorbed = Math.min(tgt.shield, dmg);
      tgt.shield -= absorbed; dmg -= absorbed;
      this.floatText(tgt.x, tgt.y - 92, '-' + absorbed, '#8fe6ff', 10);
    }
    tgt.hp -= dmg;
    tgt.hitFlash = 0.16;
    tgt.lunge = 0;
    if (tgt.side === 'hero') {
      this.shake = Math.min(10, this.shake + 2 + dmg / Math.max(1, tgt.maxHp) * 30);
    }
    const crit = opts.crit;
    const col = opts.color || (crit ? '#ffd77a' : tgt.side === 'hero' ? '#ff8090' : '#ffffff');
    this.floatText(tgt.x + (Math.random() * 18 - 9), tgt.y - 96, (crit ? '' : '') + U.fmt(dmg), col, crit ? 20 : 15, crit);
    this.burst.spawn(tgt.x, tgt.y - 50, crit ? 9 : 5, crit ? '#ffd77a' : (tgt.accent || '#ff9a54'), 90, 2, 0.4);
    if (crit) { RL.Audio.sfx('crit'); this.shake = Math.min(12, this.shake + 3); }
    else if (dmg > 0) RL.Audio.sfx('hit');
    if (tgt.side === 'hero') RL.Audio.sfx('hurt');

    if (opts.silent !== true && dmg > 0) {
      // stats
      if (src.side === 'hero') {
        const p = RL.Save.profile;
        if (p) { p.stats.damageDealt = (p.stats.damageDealt || 0) + dmg; if (dmg > (p.stats.maxHit || 0)) p.stats.maxHit = dmg; }
      }
    }

    // lifesteal
    if (!opts.noLifesteal && src.lifesteal && src.alive) {
      const heal = Math.round(dmg * src.lifesteal * 0.30 * (1 + (this.hero.healBonus || 0)));
      if (heal > 0) this.heal(src, heal);
    }
    if (src.side === 'hero' && src.critHeal && crit) this.heal(src, Math.round(src.maxHp * src.critHeal));
    // thorns
    if (!opts.noThorns && tgt.thornsPct && tgt.alive) {
      const refl = Math.max(1, Math.round(dmg * tgt.thornsPct));
      this.directDamage(tgt, src, refl, { noCrit: true, color: '#c9a2ff', noThorns: true, noLifesteal: true });
    }
    if (!opts.noThorns && tgt.thorns) {
      const refl = Math.max(1, Math.round(tgt.thorns));
      this.directDamage(tgt, src, refl, { noCrit: true, color: '#c9a2ff', noThorns: true, noLifesteal: true });
    }

    if (tgt.hp <= 0) this.kill(tgt, src);
    return dmg;
  };

  Combat.prototype.directDamage = function (src, tgt, amount, opts) {
    opts = opts || {};
    if (!tgt || !tgt.alive) return 0;
    tgt.hp -= amount;
    tgt.hitFlash = 0.12;
    this.floatText(tgt.x, tgt.y - 90, U.fmt(amount), opts.color || '#fff', 11);
    if (tgt.hp <= 0) this.kill(tgt, src);
    return amount;
  };

  Combat.prototype.heal = function (unit, amount) {
    if (!unit.alive) return;
    amount = Math.round(amount * (1 + (unit.healBonus || 0)));
    const before = unit.hp;
    unit.hp = Math.min(unit.maxHp, unit.hp + amount);
    const diff = Math.round(unit.hp - before);
    if (diff > 0) {
      this.floatText(unit.x, unit.y - 92, '+' + U.fmt(diff), '#6fe0a1', 13);
      this.burst.spawn(unit.x, unit.y - 40, 4, '#6fe0a1', 40, 1.8, 0.6);
    }
  };

  Combat.prototype.kill = function (unit, killer) {
    if (!unit.alive) return;
    if (unit.revivePct && !unit.revived) {
      unit.revived = true;
      unit.hp = Math.round(unit.maxHp * unit.revivePct);
      this.floatText(unit.x, unit.y - 100, 'REVIVE', '#ffd77a', 14);
      this.burst.spawn(unit.x, unit.y - 40, 14, '#ffd77a', 110, 2.5, 0.8);
      return;
    }
    unit.alive = false;
    unit.hp = 0;
    unit.deadT = 0;
    this.burst.spawn(unit.x, unit.y - 40, 18, unit.accent || '#ff9a54', 120, 2.6, 0.8);
    if (unit.side === 'enemy') {
      this.kills++;
      this.addLog(unit.name + ' falls.');
      if (killer && killer.side === 'hero') {
        if (killer.mods && killer.mods.onKillHeal) this.heal(killer, killer.maxHp * killer.mods.onKillHeal);
        if (killer.mods && killer.mods.momentum) {
          this.momentum += killer.mods.momentum;
          killer.atk *= 1 + killer.mods.momentum;
          this.floatText(killer.x, killer.y - 110, 'MOMENTUM', '#ffb35c', 10);
        }
        if (killer.mods && killer.mods.split && unit.tier <= 2) {
          const hp = Math.max(1, Math.round(unit.maxHp * 0.25));
          const mini = Object.assign({}, unit, {
            name: 'Slime Split', maxHp: hp, hp: hp, alive: true, statuses: [], atk: unit.atk * 0.5,
            x: unit.x + (Math.random() * 40 - 20), y: unit.y, scale: (unit.scale || 1) * 0.65, deadT: 0,
            mods: {}, split: 0, boss: false, elite: false
          });
          this.enemies.push(mini); this.units.push(mini);
        }
      }
    }
    this.shake = Math.min(12, this.shake + 2);
    RL.Audio.sfx('step');
  };

  Combat.prototype.pickTarget = function () {
    const alive = this.enemies.filter((e) => e.alive);
    if (!alive.length) return null;
    // lowest hp percentage keeps fights snappy
    let best = alive[0], bp = best.hp / best.maxHp;
    for (const e of alive) { const p = e.hp / e.maxHp; if (p < bp) { bp = p; best = e; } }
    return best;
  };

  Combat.prototype.heroAttack = function () {
    const h = this.hero;
    const target = this.pickTarget();
    if (!target) return;
    h.lunge = 0.22;
    this.hits++;
    const m = h.mods || {};
    let mult = 1;
    if (this.hits === 1 && m.firstStrike) mult += m.firstStrike;
    let guaranteedCrit = this.hits === 1 && (m.firstStrikeCrit || this.firstStrikeCrit);
    let dmg = this.damage(h, target, mult, { guaranteedCrit: guaranteedCrit });
    // on-hit statuses
    this.tryOnHit(h, target);
    // double strike
    if (m.doubleChance && Math.random() < m.doubleChance) {
      this.damage(h, target, 0.6, {});
    }
    // chain lightning
    if (m.chainEvery && this.hits % m.chainEvery === 0) {
      const other = this.enemies.find((e) => e.alive && e !== target) || target;
      if (other) {
        this.damage(h, other, m.chainMult || 0.7, { color: '#7ef9ff' });
        this.burst.spawn(other.x, other.y - 50, 8, '#7ef9ff', 100, 2, 0.5);
      }
    }
    // starfall
    if (m.starfall && this.hits % m.starfall === 0) {
      this.castStarfall(m.starfallMult || 2.6);
    }
  };

  Combat.prototype.tryOnHit = function (src, tgt) {
    const m = src.mods || {};
    if (m.burnOnHit && Math.random() < m.burnOnHit) {
      this.applyStatus(tgt, 'burn', 4, { dmg: src.atk * 0.12, src: src });
    }
    if (m.chillOnHit && Math.random() < m.chillOnHit) this.applyStatus(tgt, 'chill', 2.5, {});
    if (m.venomOnHit && Math.random() < m.venomOnHit) this.applyStatus(tgt, 'venom', 4, { dmg: src.atk * 0.10, src: src });
    if (src.side === 'hero') {
      const s = this.o.stats;
      if (s.burn && Math.random() < s.burn) this.applyStatus(tgt, 'burn', 3, { dmg: src.atk * 0.1, src: src });
      if (s.chill && Math.random() < s.chill) this.applyStatus(tgt, 'chill', 2, {});
      if (s.venom && Math.random() < s.venom) this.applyStatus(tgt, 'venom', 3, { dmg: src.atk * 0.09, src: src });
    }
  };

  Combat.prototype.enemyAttack = function (e) {
    const m = e.mods || {};
    e.lunge = 0.22;
    let dmg = this.damage(e, this.hero, 1, {});
    if (m.stunOnHit && Math.random() < m.stunOnHit) this.applyStatus(this.hero, 'stun', 1.1, {});
    if (m.burnOnHit && Math.random() < m.burnOnHit) this.applyStatus(this.hero, 'burn', 3, { dmg: e.atk * 0.1, src: e });
    if (m.chillOnHit && Math.random() < m.chillOnHit) this.applyStatus(this.hero, 'chill', 2, {});
    if (m.venomOnHit && Math.random() < m.venomOnHit) this.applyStatus(this.hero, 'venom', 3, { dmg: e.atk * 0.09, src: e });
    if (this.o.enemyBurn && Math.random() < 0.35) this.applyStatus(this.hero, 'burn', 2.5, { dmg: e.atk * 0.08, src: e });
    if (this.o.enemyChill && Math.random() < 0.3) this.applyStatus(this.hero, 'chill', 2, {});
  };

  Combat.prototype.summonAdd = function (boss) {
    if (!boss.alive) return;
    boss.summonCount = (boss.summonCount || 0) + 1;
    if (boss.summonCount > 4) return;
    const adds = this.enemies.filter((e) => e.alive && e.summoned).length;
    if (adds >= 2) return;
    const power = Math.max(1, (this.o.power || 1) * 0.7);
    const pool = RL.ENEMY_POOL(power);
    const unit = RL.makeUnit(pool[Math.floor(Math.random() * pool.length)], power, {});
    unit.maxHp = Math.max(20, Math.round(unit.maxHp * 0.45));
    unit.hp = unit.maxHp;
    unit.atk *= 0.6;
    unit.summoned = true;
    unit.name = 'Thornling';
    unit.x = boss.x - 34 - adds * 26;
    unit.y = boss.y;
    unit.scale = this.heroScale * 0.55;
    this.enemies.push(unit);
    this.units.push(unit);
    this.addLog(boss.name + ' calls a thornling.');
    this.floatText(boss.x, boss.y - 90, 'SUMMON', '#9de07c', 11);
  };

  Combat.prototype.petAttack = function () {
    const target = this.pickTarget();
    if (!target || !this.pet) return;
    this.pet.lunge = 0.2;
    const dmg = this.damage({ atk: this.pet.atk, crit: this.hero.crit * 0.6, critDmg: this.hero.critDmg, side: 'pet', mods: {}, lifesteal: 0.05 }, target, 1, { color: this.pet.def.accent });
    this.burst.spawn(target.x, target.y - 40, 4, this.pet.def.accent || '#9de07c', 60, 1.6, 0.4);
  };

  Combat.prototype.castStarfall = function (mult) {
    this.addLog('Starfall!');
    this.shake = 8;
    const targets = this.enemies.filter((e) => e.alive);
    for (const e of targets) {
      this.damage(this.hero, e, mult, { guaranteedCrit: false, color: '#ffe9a8' });
      this.burst.spawn(e.x, e.y - 60, 10, '#ffe9a8', 130, 2.2, 0.7);
    }
    RL.Audio.sfx('skill');
  };

  Combat.prototype.useSkill = function () {
    if (this.ended || !this.hero.alive || this.skillCd > 0) return false;
    const h = this.hero;
    const eff = h.skill.effect || {};
    this.skillCd = this.skillCdMax;
    this.skillFlash = 0.5;
    this.shake = 6;
    RL.Audio.sfx('skill');
    const p = RL.Save.profile;
    if (p) RL.Profile.track(p, 'skillsUsed', 1);
    this.addLog(h.skill.name + '!');
    const extraHits = 1 + ((h.mods && h.mods.extraHits) || 0);
    const echo = h.mods && h.mods.echo && Math.random() < h.mods.echo ? 0.5 : 1;

    if (eff.kind === 'heal') {
      this.heal(h, h.maxHp * (eff.heal || 0.3) * echo);
    }
    const targets = this.skillTargets(eff.target);
    if (eff.kind === 'heal') {
      for (const t of targets) this.damage(h, t, (eff.mult || 0) * echo, { color: '#ffe9a8' });
    } else if (eff.kind === 'volley') {
      const t = targets[0];
      if (t) {
        for (let i = 0; i < (eff.hits || 3); i++) {
          this.damage(h, t, (eff.mult || 1) * echo, {});
          this.burst.spawn(t.x, t.y - 40, 5, h.accent, 80, 1.8, 0.4);
        }
      }
    } else {
      for (const t of targets) {
        for (let i = 0; i < extraHits; i++) {
          this.damage(h, t, (eff.mult || 1.5) * echo * (i ? 0.7 : 1), {
            guaranteedCrit: eff.guaranteedCrit,
            color: h.accent
          });
        }
        if (eff.execute && t.alive && !t.boss && t.hp / t.maxHp <= eff.execute) {
          t.hp = 0; this.kill(t, h);
          this.floatText(t.x, t.y - 100, 'EXECUTE', '#ff5f86', 14);
        }
        if (eff.status) {
          const dur = (eff.duration || 2);
          this.applyStatus(t, eff.status, dur, { dmg: (eff.tick || 0) * h.atk, src: h });
        }
      }
      if (eff.shield) {
        h.shield += Math.round(h.maxHp * eff.shield * echo);
        this.floatText(h.x, h.y - 98, '+' + Math.round(h.maxHp * eff.shield) + ' SHIELD', '#8fe6ff', 12);
      }
    }
    if (echo < 1) this.addLog('The skill echoes.');
    return true;
  };

  Combat.prototype.skillTargets = function (target) {
    const alive = this.enemies.filter((e) => e.alive);
    if (!alive.length) return [];
    if (target === 'all') return alive;
    if (target === 'weakest') {
      let best = alive[0];
      for (const e of alive) if (e.hp < best.hp) best = e;
      return [best];
    }
    return [this.pickTarget()].filter(Boolean);
  };

  Combat.prototype.usePotion = function () {
    if (this.ended || this.potions <= 0 || !this.hero.alive) return false;
    if (this.hero.hp >= this.hero.maxHp) return false;
    this.potions--;
    this.heal(this.hero, this.hero.maxHp * 0.35);
    const p = RL.Save.profile;
    if (p) RL.Profile.track(p, 'potionsUsed', 1);
    RL.Audio.sfx('heal');
    return true;
  };

  Combat.prototype.checkEnd = function () {
    if (this.ended) return;
    const anyEnemy = this.enemies.some((e) => e.alive);
    if (!anyEnemy) {
      this.ended = true;
      this.win = true;
      this.endResult = { win: true, kills: this.kills, time: this.time, hp: Math.max(0, this.hero.hp), maxHp: this.hero.maxHp };
      setTimeout(() => this.finish(), 700);
      return;
    }
    if (!this.hero.alive) {
      const m = this.hero.mods || {};
      if (m.unbroken && !this.usedUnbroken) {
        this.usedUnbroken = true;
        this.hero.alive = true; this.hero.hp = 1;
        this.floatText(this.hero.x, this.hero.y - 100, 'UNBROKEN', '#ffd77a', 16);
        this.burst.spawn(this.hero.x, this.hero.y - 50, 20, '#ffd77a', 140, 2.6, 0.9);
        return;
      }
      if (m.reviveOnce && !this.usedRevive) {
        this.usedRevive = true;
        this.hero.alive = true; this.hero.hp = Math.round(this.hero.maxHp * 0.35);
        this.floatText(this.hero.x, this.hero.y - 100, 'SECOND WIND', '#6fe0a1', 16);
        this.addLog('Second Wind revives you!');
        return;
      }
      this.ended = true;
      this.win = false;
      this.endResult = { win: false, kills: this.kills, time: this.time, hp: 0, maxHp: this.hero.maxHp };
      setTimeout(() => this.finish(), 900);
    }
  };

  Combat.prototype.finish = function () {
    this.dead = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.o.onEnd) this.o.onEnd(this.endResult || { win: false, kills: this.kills, time: this.time, hp: 0 });
  };

  /* ---------------- visual ---------------- */
  Combat.prototype.floatText = function (x, y, text, color, size, big) {
    if (this.texts.length > 26) this.texts.shift();
    this.texts.push({ x: x, y: y, text: text, color: color, size: size || 14, life: 0, ttl: big ? 1.15 : 0.85, vy: -46 - Math.random() * 18, big: !!big });
  };

  Combat.prototype.addLog = function (msg) {
    this.log.push(msg);
    if (this.log.length > 4) this.log.shift();
  };

  Combat.prototype.updateVisual = function (dt) {
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    for (const u of this.units) {
      if (u.hitFlash > 0) u.hitFlash -= dt;
      if (u.lunge > 0) u.lunge -= dt;
      if (!u.alive) u.deadT = (u.deadT || 0) + dt;
    }
    if (this.pet && this.pet.lunge > 0) this.pet.lunge -= dt;
    this.burst.update(dt);
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life += dt;
      t.y += t.vy * dt;
      t.vy *= 1 - dt * 1.8;
      if (t.life >= t.ttl) this.texts.splice(i, 1);
    }
    if (this.skillCd > 0) this.skillCd = Math.max(0, this.skillCd - dt * this.speed);
    if (this.skillFlash > 0) this.skillFlash -= dt;
    if (this.hero && this.hero.alive && this.hero.hp < this.hero.maxHp) {
      // passive regen visual only handled in sim
    }
  };

  Combat.prototype.drawBackground = function (ctx, w, h) {
    const tint = (this.o.tint || '#ff9a5c');
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#100a18');
    g.addColorStop(0.55, '#1a1124');
    g.addColorStop(1, '#0d0913');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // distant glow
    const rg = ctx.createRadialGradient(w * 0.7, h * 0.35, 10, w * 0.7, h * 0.4, w * 0.7);
    rg.addColorStop(0, hexA(tint, 0.18));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);

    // ruins silhouettes
    ctx.fillStyle = 'rgba(8,5,12,0.55)';
    const gy = h * 0.8;
    for (let i = 0; i < 5; i++) {
      const bw = w * (0.07 + i * 0.012);
      const bh = h * (0.12 + ((i * 37) % 9) * 0.018);
      const bx = (i / 5) * w + (i % 2) * 20;
      ctx.fillRect(bx, gy - bh, bw, bh);
      ctx.beginPath(); ctx.moveTo(bx, gy - bh); ctx.lineTo(bx + bw / 2, gy - bh - h * 0.03); ctx.lineTo(bx + bw, gy - bh); ctx.fill();
    }

    // ground
    const gg = ctx.createLinearGradient(0, gy, 0, h);
    gg.addColorStop(0, '#241a26');
    gg.addColorStop(1, '#0a0710');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.moveTo(0, gy + 6);
    ctx.quadraticCurveTo(w * 0.5, gy - 10, w, gy + 4);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

    // arena ring
    ctx.strokeStyle = hexA(tint, 0.18);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.74, w * 0.36, h * 0.12, 0, 0, 6.2832); ctx.stroke();
  };

  Combat.prototype.render = function () {
    if (!this.ctx) return;
    const ctx = this.ctx, w = this.w, h = this.h;
    ctx.save();
    if (this.shake > 0.2) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    this.drawBackground(ctx, w, h);

    // dead enemies first
    for (const e of this.enemies) if (!e.alive) this.drawUnit(ctx, e);
    for (const e of this.enemies) if (e.alive) this.drawUnit(ctx, e);
    if (this.hero && this.hero.alive) this.drawUnit(ctx, this.hero);
    else if (this.hero) this.drawFallen(ctx, this.hero);
    if (this.pet && this.hero.alive) this.drawPet(ctx);

    this.burst.draw(ctx);
    for (const t of this.texts) {
      const a = 1 - t.life / t.ttl;
      ctx.globalAlpha = Math.max(0, a);
      R.text(ctx, t.text, t.x, t.y, {
        size: t.size, weight: 800, align: 'center', color: t.color,
        shadow: t.color, blur: t.big ? 12 : 6, font: '"Roboto", system-ui, sans-serif'
      });
    }
    ctx.globalAlpha = 1;

    if (this.skillFlash > 0) {
      ctx.globalAlpha = this.skillFlash * 0.35;
      ctx.fillStyle = hexA(this.hero.accent, 0.5);
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      this.skillFlash = Math.max(0, this.skillFlash - 0.02);
    }

    // boss health bar
    const boss = this.enemies.find((e) => e.boss && e.alive);
    if (boss) {
      const bw = Math.min(w * 0.72, 340);
      const bx = (w - bw) / 2;
      const by = h * 0.055 + 6;
      ctx.fillStyle = 'rgba(10,6,14,.7)';
      R.roundRect(ctx, bx - 4, by - 4, bw + 8, 16, 8); ctx.fill();
      ctx.fillStyle = '#2a1620'; R.roundRect(ctx, bx, by, bw, 8, 4); ctx.fill();
      const p = Math.max(0, boss.hp / boss.maxHp);
      const g2 = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g2.addColorStop(0, '#ff3d5c'); g2.addColorStop(1, '#ff9a5c');
      ctx.fillStyle = g2; R.roundRect(ctx, bx, by, bw * p, 8, 4); ctx.fill();
      R.text(ctx, boss.name, w / 2, by - 8, { size: 11, weight: 700, align: 'center', color: '#ffd7c4' });
    }

    ctx.restore();
  };

  Combat.prototype.drawUnit = function (ctx, u) {
    const isHero = u.side === 'hero';
    const scale = isHero ? this.heroScale * 1.12 : (u.scale || this.heroScale);
    const dir = isHero ? 1 : -1;
    const lunge = u.lunge > 0 ? Math.sin((u.lunge / 0.22) * Math.PI) * (isHero ? 12 : -12) : 0;
    const x = u.x + lunge;
    const y = u.y;
    const alpha = u.alive ? 1 : Math.max(0, 1 - (u.deadT || 0) * 1.8);
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (!u.alive) { ctx.translate(0, (u.deadT || 0) * 14); ctx.rotate((isHero ? -1 : 1) * 0.35 * Math.min(1, (u.deadT || 0) * 2)); }
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.beginPath(); ctx.ellipse(x, y + 2, 26 * scale / 2.2, 7 * scale / 2.2, 0, 0, 6.2832); ctx.fill();
    // aura for elite/boss
    if (u.boss || u.elite) {
      const aura = ctx.createRadialGradient(x, y - 30, 2, x, y - 30, 60 * scale / 2.2);
      aura.addColorStop(0, hexA(u.accent, u.boss ? 0.28 : 0.16));
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(x - 80, y - 120, 160, 140);
    }
    if (u.hitFlash > 0) {
      ctx.shadowColor = '#fff'; ctx.shadowBlur = 18;
    }
    R.creature(ctx, u.sprite, x, y, scale, u.color, u.accent, this.time + u.bob, dir);
    ctx.restore();

    // hp bar
    if (u.alive) {
      const bw = isHero ? Math.min(92, this.w * 0.24) : 62 * Math.min(1.4, scale / 2);
      const bx = x - bw / 2;
      const by = y - (isHero ? 108 : 96) * Math.min(1.3, scale / 2.2) - 10;
      ctx.fillStyle = 'rgba(8,5,12,.7)';
      R.roundRect(ctx, bx - 2, by - 2, bw + 4, 9, 4); ctx.fill();
      const p = Math.max(0, u.hp / u.maxHp);
      ctx.fillStyle = isHero ? '#ff5069' : (u.boss ? '#ff6a3d' : '#e05a6a');
      R.roundRect(ctx, bx, by, bw * p, 5, 2.5); ctx.fill();
      if (u.shield > 0) {
        ctx.fillStyle = 'rgba(143,230,255,.85)';
        R.roundRect(ctx, bx, by - 4, bw * Math.min(1, u.shield / u.maxHp), 3, 1.5); ctx.fill();
      }
      R.text(ctx, u.name, x, by - 6, { size: isHero ? 10 : 9, weight: 700, align: 'center', color: isHero ? '#ffe0d0' : '#d9c9ee' });
      // statuses
      let sx = bx;
      for (const s of u.statuses) {
        ctx.fillStyle = NAMES[s.type] ? NAMES[s.type].color : '#fff';
        ctx.beginPath(); ctx.arc(sx + 3, by + 12, 2.6, 0, 6.2832); ctx.fill();
        sx += 8;
      }
    }
  };

  Combat.prototype.drawFallen = function (ctx, u) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.translate(u.x, u.y);
    ctx.rotate(-0.5);
    R.creature(ctx, u.sprite, 0, 0, this.heroScale * 1.1, u.color, u.accent, 0, 1);
    ctx.restore();
  };

  Combat.prototype.drawPet = function (ctx) {
    const pet = this.pet;
    const lunge = pet.lunge > 0 ? Math.sin((pet.lunge / 0.2) * Math.PI) * -10 : 0;
    const bob = Math.sin(this.time * 3) * 3;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.beginPath(); ctx.ellipse(pet.x, pet.y + 2, 10, 3, 0, 0, 6.2832); ctx.fill();
    R.creature(ctx, pet.def.type, pet.x + lunge, pet.y + bob, 0.62 * this.heroScale, pet.def.color, pet.def.accent, this.time, 1);
    ctx.restore();
    // attack projectile
  };

  function hexA(hex, a) {
    if (!hex) return 'rgba(255,255,255,' + (a || 1) + ')';
    if (hex[0] !== '#') return hex;
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  RL.Combat.hexA = hexA;

  Combat.prototype.destroy = function () {
    this.dead = true;
    this.ended = true;
    if (this.raf) cancelAnimationFrame(this.raf);
  };

  Combat.prototype.setSpeed = function (s) { this.speed = s; };
  Combat.prototype.pause = function (p) { this.paused = p; };

  RL.Combat.Class = Combat;
  RL.Combat.create = function (opts) { return new Combat(opts); };
})();
