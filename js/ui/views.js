/* Screens: lobby, campaign, endless, board, combat, result and every menu */
(function () {
  'use strict';
  const RL = window.RL;
  const U = RL.U;
  const UI = RL.UI;
  const esc = UI.esc;
  const Views = (RL.Views = {});
  const Game = (RL.Game = { run: null, tile: null, summary: null, pending: null });

  const P = () => RL.Save.profile;
  const go = (n, p) => RL.Router.go(n, p);
  const reset = (n, p) => RL.Router.reset(n, p);

  function heroSkin(p, id) { return RL.Profile.skinForHero(p, id || p.hero); }

  function rewardChips(r, xp) {
    const out = [];
    if (r.gold) out.push('<span class="chip">' + UI.icon('coin') + U.fmt(r.gold) + '</span>');
    if (r.gems) out.push('<span class="chip">' + UI.icon('gem') + U.fmt(r.gems) + '</span>');
    if (r.essence) out.push('<span class="chip">' + UI.icon('essence') + U.fmt(r.essence) + '</span>');
    if (r.shards) out.push('<span class="chip">' + UI.icon('shard') + U.fmt(r.shards) + '</span>');
    if (r.keys) out.push('<span class="chip">' + UI.icon('key') + U.fmt(r.keys) + '</span>');
    if (xp) out.push('<span class="chip">' + UI.icon('book') + U.fmt(xp) + ' XP</span>');
    return out.length ? '<div class="row wrap" style="gap:6px">' + out.join('') + '</div>' : '';
  }

  function menuBtn(view, icon, label, dot) {
    return '<button class="menu-btn" data-nav="' + view + '">' +
      '<div class="mi">' + UI.icon(icon) + '</div><span>' + label + '</span>' +
      (dot ? '<i class="dot"></i>' : '') + '</button>';
  }

  function chapterProgress(p, ch) {
    let done = 0, stars = 0;
    for (const s of ch.stages) { if (RL.Profile.stageCleared(p, s.id)) done++; stars += RL.Profile.stageStars(p, s.id); }
    return { done: done, stars: stars, total: ch.stages.length, maxStars: ch.stages.length * 3 };
  }

  function openStage(stageId) {
    const p = P();
    const st = RL.storyStage(stageId);
    if (!st) return;
    const ch = RL.chapter(st.chapter);
    if (!RL.Profile.stageUnlocked(p, st.id)) {
      UI.toast('Clear the previous stage first', { kind: 'bad' });
      return;
    }
    const mod = RL.modifier(st.modifier);
    const stars = RL.Profile.stageStars(p, st.id);
    let body = '<div class="desc">' + esc(st.desc) + '</div>';
    body += '<div class="row wrap" style="gap:6px;margin-top:10px">' +
      '<span class="badge">' + UI.icon('skull') + 'Power ' + st.power + '</span>' +
      '<span class="badge">' + UI.icon(mod.icon) + esc(mod.name) + '</span>' +
      '<span class="badge">' + UI.icon('dice') + st.tiles + ' tiles</span>' +
      '<span class="badge">' + UI.icon('chest') + st.chests + ' chests</span>' +
      (st.boss ? '<span class="badge hot">' + UI.icon('crown') + 'Boss</span>' : '') + '</div>';
    if (st.pre && st.pre.length) {
      body += '<div class="tip" style="margin-top:10px">' + UI.icon('book') + '<span>' + st.pre.map(esc).join('<br>') + '</span></div>';
    }
    body += '<div class="panel" style="margin-top:10px"><div class="panel-head"><h3>Rule</h3></div><div class="panel-body"><div class="desc">' + esc(mod.desc) + '</div></div></div>';
    body += '<div class="panel" style="margin-top:8px"><div class="panel-head"><h3>First clear</h3><span class="hint">' + (stars ? 'Best: ' + UI.stars(stars) : 'Uncleared') + '</span></div><div class="panel-body">' +
      rewardChips({ gold: st.gold, gems: st.gems }, st.xp) + '</div></div>';

    UI.sheet({
      title: st.name,
      sub: 'Chapter ' + ch.numeral + ' · ' + ch.name,
      body: body,
      actions: '<button class="btn btn-primary btn-block" data-begin>' + UI.icon('play') + 'Begin the run</button>',
      onMount(el, h) {
        el.querySelector('[data-begin]').onclick = () => {
          h.close();
          Game.startStory(st.id);
        };
      }
    });
  }

  /* =====================================================================
     GAME FLOW
     ===================================================================== */
  Game.startStory = function (stageId) {
    const p = P();
    const run = RL.Run.start(p, { mode: 'story', stageId: stageId });
    if (!run) { UI.toast('That stage is not available', { kind: 'bad' }); return; }
    Game.run = run;
    Game.tile = null;
    Game.summary = null;
    Game.pending = null;
    RL.Profile.track(p, 'runsStarted', 1);
    RL.Save.markDirty();
    RL.Audio.sfx('unlock');
    reset('board');
  };

  Game.startEndless = function (floor) {
    const p = P();
    const run = RL.Run.start(p, { mode: 'endless', floor: Math.max(1, floor || 1) });
    Game.run = run;
    Game.tile = null;
    Game.summary = null;
    Game.pending = null;
    RL.Profile.track(p, 'runsStarted', 1);
    RL.Save.markDirty();
    RL.Audio.sfx('boss');
    reset('board');
  };

  Game.currentRun = function () { return Game.run; };

  /* =====================================================================
     LOBBY
     ===================================================================== */
  Views.lobby = {
    render() {
      const p = P();
      if (!p) return '<section class="screen">' + UI.empty('flame', 'Loading the embers…') + '</section>';
      const hero = RL.hero(p.hero);
      const skin = heroSkin(p);
      const stats = RL.Profile.computeStats(p);
      const need = RL.Profile.xpNeed(p.level);
      const xpPct = Math.max(0, Math.min(1, p.xp / need));
      const next = RL.Profile.nextStage(p);
      const best = p.endless.best || 0;
      const doneStages = Object.keys(p.story.cleared).length;
      const totalStages = RL.CHAPTERS.reduce((a, c) => a + c.stages.length, 0);
      const gift = !p.flags.dailyGift;
      let h = '<section class="screen">';
      h += UI.topbar({});
      h += '<button class="hero-card" data-nav="heroes" aria-label="Open heroes">' +
        '<div class="hero-portrait">' + UI.heroCanvas(p.hero, skin) + '<span class="lv-badge">Lv ' + p.level + '</span></div>' +
        '<div class="hero-meta">' +
        '<div class="hero-name">' + esc(hero.name) + '</div>' +
        '<div class="hero-class">' + esc(hero.title) + ' · ' + esc(hero.role) + '</div>' +
        '<div class="power">' + UI.icon('star') + RL.Profile.power(p) + '<span class="dim" style="font-weight:500;font-size:10px">power</span></div>' +
        '<div class="hero-stats"><span>HP <b>' + U.fmt(stats.maxHp) + '</b></span><span>ATK <b>' + U.fmt(stats.atk) + '</b></span><span>DEF <b>' + U.fmt(stats.def) + '</b></span></div>' +
        '<div class="row between" style="margin-top:8px;font-size:9.5px;color:var(--dim)"><span>Level ' + p.level + '</span><span>' + U.fmt(p.xp) + ' / ' + U.fmt(need) + '</span></div>' +
        UI.bar(xpPct, 'xp thin') +
        '</div></button>';

      if (gift) {
        h += '<button class="panel" id="daily-gift" style="margin-top:10px;width:100%;text-align:left">' +
          '<div class="panel-body row" style="gap:10px">' +
          '<div class="q-ico" style="width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:#2a1d3d;border:1px solid #44305e;color:var(--gold)">' + UI.icon('flame') + '</div>' +
          '<div class="grow"><h5 style="font-size:12.5px;font-weight:700">Daily Ember Gift</h5><p style="font-size:10.5px;color:var(--dim)">A little fire for the road. Free once a day.</p></div>' +
          '<span class="badge new">Claim</span></div></button>';
      }

      h += '<div class="section">' +
        '<div class="section-title"><h2>Choose your path</h2><span class="eyebrow">' + doneStages + '/' + totalStages + ' stages</span></div>' +
        '<button class="mode-card story" data-nav="story">' +
        '<div class="mc-art">' + UI.icon('map') + '</div>' +
        '<div class="eyebrow">Campaign</div><h3>Story</h3>' +
        '<p>Four chapters of ash, pine, water and fire. Written stages with bosses.</p>' +
        '<div class="mc-foot">' + UI.icon('play') + (next ? 'Continue · ' + esc(next.name) : 'All chapters cleared') + '</div></button>' +
        '<button class="mode-card endless" data-nav="endless" style="margin-top:8px">' +
        '<div class="mc-art">' + UI.icon('hourglass') + '</div>' +
        '<div class="eyebrow">Endless</div><h3>The Descent</h3>' +
        '<p>Floors without end. Die, bank your Ember Shards, go deeper.</p>' +
        '<div class="mc-foot">' + UI.icon('trophy') + 'Best floor ' + best + '</div></button></div>';

      h += '<div class="section"><div class="section-title"><h2>Camp</h2><span class="eyebrow">No purchases</span></div>' +
        '<div class="menu-grid">' +
        menuBtn('gear', 'armor', 'Armory') +
        menuBtn('heroes', 'users', 'Heroes') +
        menuBtn('talents', 'sparkle', 'Talents', RL.talentPoints(p) > 0) +
        menuBtn('gacha', 'dice', 'Gacha', true) +
        menuBtn('shop', 'bag', 'Store') +
        menuBtn('pets', 'paw', 'Pets') +
        menuBtn('mounts', 'boots', 'Mounts') +
        menuBtn('cosmetics', 'crown', 'Looks') +
        menuBtn('quests', 'book', 'Quests') +
        menuBtn('settings', 'settings', 'Settings') +
        '</div></div>';

      h += '<div class="tip" style="margin-top:14px">' + UI.icon('info') +
        '<span>Everything here is earned by playing. No ads, no purchases, no timers to skip. The game works fully offline.</span></div>';
      h += '<div class="center dim" style="font-size:10px;margin-top:14px;letter-spacing:.08em">EMBERFALL LEGENDS · v1.0</div>';
      h += '</section>';
      return h;
    },
    mount(root) {
      const gift = root.querySelector('#daily-gift');
      if (gift) gift.onclick = () => {
        const p = P();
        const r = RL.Profile.dailyGift(p);
        if (!r) { UI.toast('Already claimed today', { icon: 'clock' }); return; }
        RL.Audio.sfx('coin');
        UI.reveal({ title: 'Daily Ember Gift', sub: 'The fire remembers you.', gold: r.gold, gems: r.gems, text: 'Come back tomorrow for another.', button: 'Take it' });
        UI.refreshWallet();
        RL.Router.refresh();
      };
    }
  };

  /* =====================================================================
     STORY: chapter list + stage list
     ===================================================================== */
  Views.story = {
    render() {
      const p = P();
      const next = RL.Profile.nextStage(p);
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Story', sub: 'Campaign' });
      if (next) {
        const ch = RL.chapter(next.chapter);
        h += '<button class="panel" id="continue" style="width:100%;text-align:left;margin-bottom:12px">' +
          '<div class="panel-body row" style="gap:10px">' +
          '<div class="chapter-art" style="width:46px;height:46px;font-size:15px">' + ch.numeral + '</div>' +
          '<div class="grow"><div class="eyebrow">Continue</div><h3 style="font-family:var(--serif);font-size:16px">' + esc(next.name) + '</h3>' +
          '<div class="desc" style="font-size:11px">' + esc(ch.name) + ' · Power ' + next.power + '</div></div>' +
          '<span class="badge new">Play</span></div></button>';
      }
      h += '<div class="col" style="gap:10px">';
      for (const ch of RL.CHAPTERS) {
        const unlocked = RL.Profile.chapterUnlocked(p, ch.id);
        const pr = chapterProgress(p, ch);
        h += '<button class="chapter' + (unlocked ? '' : ' locked') + '" data-chapter="' + ch.id + '">' +
          '<div class="chapter-art">' + (unlocked ? ch.numeral : UI.icon('lock')) + '</div>' +
          '<div class="grow"><h4>' + esc(ch.name) + '</h4><p>' + esc(ch.subtitle) + '</p>' +
          '<div class="row" style="gap:6px;margin-top:5px"><span class="badge">' + pr.done + '/' + pr.total + ' stages</span>' +
          UI.stars(Math.round(pr.stars / Math.max(1, pr.done))) +
          '</div></div>' + UI.icon('arrow') + '</button>';
      }
      h += '</div>';
      h += '<div class="tip" style="margin-top:12px">' + UI.icon('info') + '<span>Later chapters unlock when every stage in the previous one is cleared. Story stages pay their first-clear rewards once at full value.</span></div>';
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      const next = RL.Profile.nextStage(p);
      const cont = root.querySelector('#continue');
      if (cont && next) cont.onclick = () => openStage(next.id);
      root.querySelectorAll('[data-chapter]').forEach((b) => {
        b.onclick = () => {
          if (b.classList.contains('locked')) { RL.Audio.sfx('error'); UI.toast('Clear the previous chapter first', { kind: 'bad' }); return; }
          go('stages', { id: b.dataset.chapter });
        };
      });
    }
  };

  Views.stages = {
    render(params) {
      const p = P();
      const ch = RL.chapter((params && params.id) || 'ch1');
      const pr = chapterProgress(p, ch);
      let h = '<section class="screen">' + UI.topbar({ back: true, title: ch.name, sub: 'Chapter ' + ch.numeral });
      h += '<div class="panel" style="margin-bottom:12px"><div class="panel-body">' +
        '<div class="desc">' + esc(ch.desc) + '</div>' +
        '<div class="row" style="gap:6px;margin-top:8px"><span class="badge">' + pr.done + '/' + pr.total + ' cleared</span>' +
        '<span class="badge">' + pr.stars + '/' + pr.maxStars + ' stars</span></div></div></div>';
      h += '<div class="col" style="gap:8px">';
      for (const st of ch.stages) {
        const unlocked = RL.Profile.stageUnlocked(p, st.id);
        const cleared = RL.Profile.stageCleared(p, st.id);
        const stars = RL.Profile.stageStars(p, st.id);
        const mod = RL.modifier(st.modifier);
        h += '<button class="stage-row' + (st.boss ? ' boss' : '') + (unlocked ? '' : ' locked') + '" data-stage="' + st.id + '">' +
          '<div class="stage-no">' + (st.boss ? UI.icon('crown') : st.id.split('-')[1]) + '</div>' +
          '<div class="grow"><h5>' + esc(st.name) + '</h5>' +
          '<div class="meta">Power ' + st.power + ' · ' + esc(mod.name) + (st.boss ? ' · Boss' : '') + '</div></div>' +
          (cleared ? UI.stars(stars) : unlocked ? '<span class="badge new">New</span>' : UI.icon('lock')) +
          '</button>';
      }
      h += '</div></section>';
      return h;
    },
    mount(root) {
      root.querySelectorAll('[data-stage]').forEach((b) => {
        const st = RL.storyStage(b.dataset.stage);
        b.onclick = () => {
          if (b.classList.contains('locked')) { RL.Audio.sfx('error'); UI.toast('Clear the stage before it first', { kind: 'bad' }); return; }
          openStage(st.id);
        };
      });
    }
  };

  /* =====================================================================
     ENDLESS
     ===================================================================== */
  const BLESSINGS = [
    { id: 'hp', name: 'Ashen Endurance', icon: 'heart', desc: '+4% maximum Health per rank.', max: 10 },
    { id: 'atk', name: 'Cinder Edge', icon: 'sword', desc: '+4% Attack per rank.', max: 10 },
    { id: 'find', name: 'Deep Seeker', icon: 'gem', desc: '+5% Drop Find and +0.5 Luck per rank.', max: 10 }
  ];

  function blessState(p) {
    if (!p.flags.endlessUpgrades) p.flags.endlessUpgrades = { hp: 0, atk: 0, find: 0 };
    return p.flags.endlessUpgrades;
  }
  function blessCost(rank) { return 20 + rank * 18; }

  Views.endless = {
    render() {
      const p = P();
      const best = p.endless.best || 0;
      const b = blessState(p);
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'The Descent', sub: 'Endless' });
      h += '<div class="banner" style="margin-bottom:12px"><div class="eyebrow">Endless</div><h2>' + (best ? 'Floor ' + best + ' reached' : 'Go as deep as you can') + '</h2>' +
        '<p>Every floor is a new board and a new boss. When the run ends you keep the Gold and XP you found, plus Ember Shards for the depth.</p>' +
        '<div class="row" style="gap:8px;margin-top:10px"><span class="badge">' + UI.icon('trophy') + 'Best ' + best + '</span>' +
        '<span class="badge">' + UI.icon('shard') + U.fmt(p.shards) + ' shards</span></div>' +
        '<button class="btn btn-ember btn-block" id="descend" style="margin-top:12px">' + UI.icon('hourglass') + (best ? 'Descend again' : 'Enter the Descent') + '</button></div>';

      h += '<div class="panel"><div class="panel-head"><h3>Ember Blessings</h3><span class="hint">Permanent</span></div><div class="panel-body flush">';
      for (const bl of BLESSINGS) {
        const rank = b[bl.id] || 0;
        const maxed = rank >= bl.max;
        const cost = blessCost(rank);
        h += '<div class="list-row"><div class="q-ico">' + UI.icon(bl.icon) + '</div>' +
          '<div class="grow"><h5>' + esc(bl.name) + ' <span class="dim">' + rank + '/' + bl.max + '</span></h5><p>' + bl.desc + '</p></div>' +
          '<button class="btn btn-sm ' + (maxed ? 'btn-ghost' : 'btn-gold') + '" data-bless="' + bl.id + '" ' + (maxed ? 'disabled' : '') + '>' +
          (maxed ? 'Max' : UI.icon('shard') + cost) + '</button></div>';
      }
      h += '</div></div>';

      h += '<div class="section"><div class="section-title"><h2>Milestones</h2><span class="eyebrow">Rewards on the way</span></div><div class="panel"><div class="panel-body flush">' +
        [10, 20, 30, 45, 60, 80, 100].map((n) =>
          '<div class="list-row"><div class="q-ico">' + UI.icon('trophy') + '</div><div class="grow"><h5>Reach floor ' + n + '</h5><p>' + (p.endless.best >= n ? 'Reached' : 'Not yet') + '</p></div><span class="val">' + (p.endless.best >= n ? UI.icon('check') : UI.icon('lock')) + '</span></div>'
        ).join('') + '</div></div></div>';

      h += '<div class="tip" style="margin-top:12px">' + UI.icon('info') + '<span>Defeat on any floor ends the run, but your best floor and shards are kept. Spend shards on blessings to push deeper.</span></div>';
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      const b = blessState(p);
      root.querySelector('#descend').onclick = () => Game.startEndless(1);
      root.querySelectorAll('[data-bless]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.bless;
          const def = BLESSINGS.find((x) => x.id === id);
          const rank = b[id] || 0;
          if (rank >= def.max) return;
          const cost = blessCost(rank);
          if (!RL.Profile.spend(p, { shards: cost })) { RL.Audio.sfx('error'); UI.toast('Not enough Ember Shards', { kind: 'bad' }); return; }
          b[id] = rank + 1;
          RL.Save.markDirty();
          RL.Audio.sfx('levelup');
          UI.toast(def.name + ' rank ' + b[id], { kind: 'gold', icon: def.icon });
          RL.Router.refresh();
        };
      });
    }
  };

  /* =====================================================================
     BOARD
     ===================================================================== */
  Views.board = {
    render() {
      const run = Game.run;
      if (!run || run.done) return '<section class="screen">' + UI.empty('flame', 'No run in progress.') + '</section>';
      const p = P();
      const dice = RL.Profile.cosmetic(p, 'dice');
      const title = run.mode === 'story' ? run.stage.name : 'Endless · Floor ' + run.floor;
      const sub = run.mode === 'story' ? 'Chapter ' + RL.chapter(run.stage.chapter).numeral + ' · Power ' + run.power : 'The Descent';
      const diceStyle = dice ? ' style="background:linear-gradient(160deg,' + dice.a + ',' + dice.b + ');color:' + dice.ink + ';border-color:' + dice.b + '"' : '';
      let h = '<section class="screen board-screen">' +
        '<div class="board-top">' +
        '<div class="row" style="gap:8px">' +
        '<button class="btn btn-icon btn-ghost" id="retire" aria-label="Retire">' + UI.icon('home') + '</button>' +
        '<div class="grow"><div style="font-family:var(--serif);font-size:15px;letter-spacing:.02em">' + esc(title) + '</div>' +
        '<div class="desc" style="font-size:10px;margin-top:1px">' + esc(sub) + '</div></div>' +
        '<span class="chip" id="run-gold">' + UI.icon('coin') + U.fmt(run.gold) + '</span></div>' +
        '<div class="run-chips" id="run-chips" style="margin-top:8px"></div></div>' +
        '<div class="board-stage"><canvas id="board-canvas"></canvas></div>' +
        '<div class="board-bottom">' +
        '<div class="relic-strip" id="relics"></div>' +
        '<div class="row" style="gap:10px">' +
        '<div class="dice-big" id="dice"' + diceStyle + '>?</div>' +
        '<div class="grow"><div class="row between" style="font-size:10px;color:var(--muted)"><span>Health</span><span id="hp-text" class="mono"></span></div>' +
        '<div class="bar hp"><i id="hp-fill" style="width:100%"></i></div>' +
        '<div class="row" style="gap:6px;margin-top:6px"><span class="run-chip" id="potions">' + UI.icon('potion') + '</span>' +
        '<span class="run-chip" id="keys">' + UI.icon('key') + P().keys + '</span>' +
        '<span class="run-chip" id="kills">' + UI.icon('skull') + run.kills + '</span></div></div></div>' +
        '<button class="btn btn-primary btn-block" id="roll">' + UI.icon('dice') + 'Roll the Dice</button>' +
        '</div></section>';
      return h;
    },
    mount(root) {
      const self = this;
      const p = P();
      const run = Game.run;
      if (!run || run.done) { reset('lobby'); return; }
      this.run = run;
      const canvas = root.querySelector('#board-canvas');
      this.board = new RL.Board({ canvas: canvas, run: run, profile: p });
      const diceEl = root.querySelector('#dice');
      const rollBtn = root.querySelector('#roll');
      const hpText = root.querySelector('#hp-text');
      const hpFill = root.querySelector('#hp-fill');
      const goldEl = root.querySelector('#run-gold');
      const potionsEl = root.querySelector('#potions');
      const killsEl = root.querySelector('#kills');
      const chips = root.querySelector('#run-chips');
      const relics = root.querySelector('#relics');

      const sync = () => {
        if (Game.run !== run) return;
        hpText.textContent = Math.max(0, Math.round(run.hp)) + ' / ' + Math.round(run.maxHp);
        hpFill.style.width = Math.max(0, Math.min(100, (run.hp / run.maxHp) * 100)) + '%';
        goldEl.innerHTML = UI.icon('coin') + U.fmt(run.gold);
        potionsEl.innerHTML = UI.icon('potion') + run.potions;
        killsEl.innerHTML = UI.icon('skull') + run.kills;
        root.querySelector('#keys').innerHTML = UI.icon('key') + p.keys;
        const mod = run.modifier;
        chips.innerHTML = '<span class="run-chip r-' + (mod.id === 'calm' ? 1 : 3) + '">' + UI.icon(mod.icon) + esc(mod.name) + '</span>' +
          '<span class="run-chip">' + UI.icon('map') + (run.mode === 'endless' ? 'Floor ' + run.floor : 'Stage ' + run.stage.id) + '</span>' +
          '<span class="run-chip">' + UI.icon('sword') + 'Power ' + run.power + '</span>';
        relics.innerHTML = run.relics.length
          ? run.relics.map((r) => '<span class="relic-pill ' + RL.rarityClass(r.rarity) + '" title="' + esc(r.desc) + '">' + esc(r.name) + '</span>').join('')
          : '<span class="relic-pill" style="opacity:.5">No relics yet</span>';
        const cur = RL.Run.currentTile(run);
        const ready = RL.Run.canRoll(run) && !self.rolling;
        rollBtn.disabled = !ready;
        if (self.rolling) rollBtn.innerHTML = UI.icon('dice') + 'Rolling…';
        else if (cur && !cur.done) rollBtn.innerHTML = UI.icon('eye') + 'Resolve ' + cur.type;
        else rollBtn.innerHTML = UI.icon('dice') + 'Roll the Dice';
        diceEl.classList.toggle('rolling', !!self.rolling);
      };
      this.sync = sync;
      sync();

      const finishNow = (win) => {
        if (run.finished) return;
        if (self.board) { self.board.destroy(); self.board = null; }
        Game.summary = RL.Run.finish(run, p, win);
        RL.Audio.sfx(win ? 'victory' : 'defeat');
        reset('result');
      };
      this.finishNow = finishNow;

      const resolve = (tile) => {
        if (!tile || run.done) return;
        const key = tile.type;
        if (key === 'enemy' || key === 'elite' || key === 'boss') {
          Game.tile = tile;
          go('combat');
          return;
        }
        RL.Audio.sfx('step');
        if (key === 'treasure') {
          const chest = RL.Run.openChest(run, p);
          tile.done = true;
          RL.Audio.sfx('chest');
          UI.reveal({ title: 'Treasure', sub: 'A chest in the ash', gold: chest.gold, gems: chest.gems, items: chest.items, text: chest.potion ? '+1 Ember Flask' : '', button: 'Take it' });
          sync();
          return;
        }
        if (key === 'shop') {
          let shop = RL.Run.shopFor(run, p);
          const body = () => {
            let b = '<div class="row between" style="margin-bottom:8px"><span class="desc">Run Gold</span><span class="badge">' + UI.icon('coin') + U.fmt(run.gold) + '</span></div>';
            for (let i = 0; i < shop.items.length; i++) {
              const it = shop.items[i];
              b += '<div class="list-row"><div class="item-icon ' + RL.rarityClass(it.rarity) + '">' + UI.icon(RL.Items.slot(it.slot).icon) + '</div>' +
                '<div class="grow"><h5 style="color:var(--rc)">' + esc(it.name) + '</h5><p>' + RL.rarityName(it.rarity) + ' · ' + RL.Items.slotName(it.slot) + ' · Power ' + RL.Items.power(it) + '</p></div>' +
                '<button class="btn btn-sm btn-gold" data-shop-item="' + i + '">' + UI.icon('coin') + U.fmt(it.price) + '</button></div>';
            }
            b += '<div class="list-row"><div class="q-ico">' + UI.icon('potion') + '</div><div class="grow"><h5>Ember Flask</h5><p>' + esc(shop.potion.desc) + '</p></div>' +
              '<button class="btn btn-sm btn-ghost" data-shop-potion>' + UI.icon('coin') + U.fmt(shop.potion.price) + '</button></div>';
            b += '<div class="list-row"><div class="q-ico">' + UI.icon('heart') + '</div><div class="grow"><h5>Field Dressing</h5><p>Heal 28% of max Health.</p></div>' +
              '<button class="btn btn-sm btn-ghost" data-shop-heal>' + UI.icon('coin') + U.fmt(shop.heal.price) + '</button></div>';
            b += '<div class="row" style="margin-top:8px"><button class="btn btn-ghost btn-sm grow" data-shop-reroll>' + UI.icon('refresh') + 'Re-roll stock · ' + U.fmt(shop.reroll.price) + '</button></div>';
            return b;
          };
          const sheet = UI.sheet({ title: 'The Ash Market', sub: 'A stall that survived the fire', body: body(), dismissible: true, onClose() { tile.done = true; sync(); } });
          const bind = () => {
            sheet.body.querySelectorAll('[data-shop-item]').forEach((b) => {
              b.onclick = () => {
                const it = shop.items[parseInt(b.dataset.shopItem, 10)];
                const r = RL.Run.buyShopItem(run, p, shop, it);
                if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason || 'Cannot buy', { kind: 'bad' }); return; }
                RL.Audio.sfx('buy');
                UI.toast('Bought ' + it.name, { kind: 'good', icon: 'bag' });
                sheet.body.innerHTML = body(); bind(); sync();
              };
            });
            sheet.body.querySelector('[data-shop-potion]').onclick = () => {
              const r = RL.Run.buyPotion(run, shop);
              if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason, { kind: 'bad' }); return; }
              RL.Audio.sfx('buy'); UI.toast('+1 Ember Flask', { icon: 'potion' }); sync();
            };
            sheet.body.querySelector('[data-shop-heal]').onclick = () => {
              const r = RL.Run.buyHeal(run, shop);
              if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason, { kind: 'bad' }); return; }
              RL.Audio.sfx('heal'); UI.toast('Wounds dressed', { icon: 'heart' }); sync();
            };
            sheet.body.querySelector('[data-shop-reroll]').onclick = () => {
              if (run.gold < shop.reroll.price) { RL.Audio.sfx('error'); UI.toast('Not enough Gold', { kind: 'bad' }); return; }
              run.gold -= shop.reroll.price;
              shop = RL.Run.shopFor(run, p);
              RL.Audio.sfx('coin');
              sheet.body.innerHTML = body(); bind(); sync();
            };
          };
          bind();
          return;
        }
        if (key === 'rest') {
          const body = '<div class="desc">A banked fire and a little time. Choose one.</div><div class="pick-grid" style="margin-top:10px">' +
            '<button class="pick-card r-1" data-rest="heal"><div class="pick-ico">' + UI.icon('heart') + '</div><div><h4>Rest</h4><p>Recover 35% of max Health.</p></div></button>' +
            '<button class="pick-card r-2" data-rest="train"><div class="pick-ico">' + UI.icon('sword') + '</div><div><h4>Train</h4><p>+10% Attack for the rest of the run.</p></div></button>' +
            '<button class="pick-card r-4" data-rest="sell"><div class="pick-ico">' + UI.icon('coin') + '</div><div><h4>Sell scraps</h4><p>Gain ' + U.fmt(200 + run.power * 30) + ' run Gold.</p></div></button></div>';
          const sheet = UI.sheet({
            title: 'Campfire', body: body, onClose() { tile.done = true; sync(); },
            onMount(el, h) {
              el.querySelectorAll('[data-rest]').forEach((b) => {
                b.onclick = () => {
                  const r = RL.Run.rest(run, p, b.dataset.rest);
                  tile.done = true;
                  RL.Audio.sfx('heal');
                  UI.toast(r.text, { kind: 'good', icon: 'heart' });
                  h.close(); sync();
                };
              });
            }
          });
          return;
        }
        if (key === 'buff') {
          const picks = RL.Run.buffChoices(run);
          if (!picks.length) { tile.done = true; sync(); return; }
          const body = '<div class="desc">The road offers a choice. One boon, for this run only.</div><div class="pick-grid" style="margin-top:10px">' +
            picks.map((b, i) => '<button class="pick-card r-' + (1 + i) + '" data-buff="' + i + '"><div class="pick-ico">' + UI.icon(b.icon) + '</div><div><h4>' + esc(b.name) + '</h4><p>' + esc(b.desc) + '</p></div></button>').join('') + '</div>';
          const sheet = UI.sheet({
            title: 'Boon of the Road', body: body, onClose() { tile.done = true; sync(); },
            onMount(el, h) {
              el.querySelectorAll('[data-buff]').forEach((b) => {
                b.onclick = () => {
                  const pick = picks[parseInt(b.dataset.buff, 10)];
                  RL.Run.applyBuff(run, p, pick);
                  tile.done = true;
                  RL.Audio.sfx('levelup');
                  UI.toast(pick.name + ' gained', { kind: 'gold', icon: pick.icon });
                  h.close(); sync();
                };
              });
            }
          });
          return;
        }
        if (key === 'skillbook') {
          const picks = RL.Run.relicChoices(run);
          if (!picks.length) { tile.done = true; sync(); return; }
          const body = '<div class="desc">A relic from someone who did not make it this far.</div><div class="pick-grid" style="margin-top:10px">' +
            picks.map((r, i) => '<button class="pick-card ' + RL.rarityClass(r.rarity) + '" data-relic="' + i + '"><div class="pick-ico">' + UI.icon(r.icon) + '</div><div><div class="tag">' + RL.rarityName(r.rarity) + '</div><h4>' + esc(r.name) + '</h4><p>' + esc(r.desc) + '</p></div></button>').join('') + '</div>';
          const sheet = UI.sheet({
            title: 'Relic', body: body, onClose() { tile.done = true; sync(); },
            onMount(el, h) {
              el.querySelectorAll('[data-relic]').forEach((b) => {
                b.onclick = () => {
                  const pick = picks[parseInt(b.dataset.relic, 10)];
                  RL.Run.applyRelic(run, p, pick);
                  tile.done = true;
                  RL.Audio.sfx('loot', pick.rarity);
                  UI.toast(pick.name + ' bound to you', { kind: 'gold', icon: pick.icon });
                  h.close(); sync();
                };
              });
            }
          });
          return;
        }
        if (key === 'event') {
          const ev = RL.Run.pickEvent(run);
          const body = '<div class="desc">' + esc(ev.text) + '</div><div class="pick-grid" style="margin-top:10px">' +
            ev.choices.map((c, i) => '<button class="pick-card r-' + (i % 5) + '" data-ev="' + i + '"><div class="pick-ico">' + UI.icon('sparkle') + '</div><div><h4>' + esc(c.label) + '</h4><p>' + esc(c.desc) + '</p></div></button>').join('') + '</div>';
          const sheet = UI.sheet({
            title: ev.title, body: body, dismissible: false, onClose() { tile.done = true; sync(); },
            onMount(el, h) {
              el.querySelectorAll('[data-ev]').forEach((b) => {
                b.onclick = () => {
                  const c = ev.choices[parseInt(b.dataset.ev, 10)];
                  const r = RL.Run.resolveEvent(run, p, ev, c.id);
                  tile.done = true;
                  RL.Audio.sfx(r.item ? 'loot' : 'step');
                  h.close();
                  UI.sheet({ title: ev.title, body: '<div class="desc">' + esc(r.text) + '</div>' + (r.item ? '<div class="reveal-wrap" style="margin-top:10px"><div class="reveal-card ' + RL.rarityClass(r.item.rarity) + '"><div class="item-icon lg">' + UI.icon(RL.Items.slot(r.item.slot).icon) + '</div><div class="grow"><div class="item-name">' + esc(r.item.name) + '</div><div class="desc">' + RL.rarityName(r.item.rarity) + ' · Power ' + RL.Items.power(r.item) + '</div></div></div>' : ''), actions: '<button class="btn btn-primary btn-block" data-sheet-close>Continue</button>' });
                  sync();
                };
              });
            }
          });
          return;
        }
        if (key === 'debuff') {
          const choices = RL.Run.debuffFor(run);
          const body = '<div class="desc">The road takes something back.</div><div class="pick-grid" style="margin-top:10px">' +
            choices.map((c, i) => '<button class="pick-card r-5" data-debuff="' + i + '"><div class="pick-ico">' + UI.icon(c.icon) + '</div><div><h4>' + esc(c.name) + '</h4><p>' + esc(c.desc) + '</p></div></button>').join('') + '</div>';
          const sheet = UI.sheet({
            title: 'A Toll', body: body, dismissible: false, onClose() { tile.done = true; sync(); },
            onMount(el, h) {
              el.querySelectorAll('[data-debuff]').forEach((b) => {
                b.onclick = () => {
                  const c = choices[parseInt(b.dataset.debuff, 10)];
                  if (c.id === 'd_fight') {
                    tile.done = true;
                    Game.tile = Object.assign({}, tile, { type: 'elite' });
                    h.close();
                    go('combat');
                    return;
                  }
                  const r = RL.Run.applyDebuff(run, p, c);
                  tile.done = true;
                  RL.Audio.sfx('hurt');
                  UI.toast(r.text, { kind: 'bad', icon: c.icon });
                  h.close(); sync();
                };
              });
            }
          });
          return;
        }
        if (key === 'minigame') {
          const game = RL.Run.minigame(run);
          const body = '<div class="desc">' + esc(game.text) + '</div>' +
            '<div class="row" style="justify-content:center;gap:10px;margin:18px 0 4px"><div class="dice-big" id="mg1">?</div><div class="dice-big" id="mg2">?</div></div>' +
            '<div class="center desc" id="mg-result" style="min-height:18px"></div>';
          const sheet = UI.sheet({
            title: game.title, body: body, onClose() { tile.done = true; sync(); },
            actions: '<button class="btn btn-gold btn-block" data-roll-altar>Roll for ' + U.fmt(game.stake) + ' Gold</button>',
            onMount(el, h) {
              el.querySelector('[data-roll-altar]').onclick = () => {
                const r = RL.Run.playMinigame(run, game.stake);
                if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason, { kind: 'bad' }); return; }
                el.querySelector('#mg1').textContent = r.a;
                el.querySelector('#mg2').textContent = r.b;
                const out = el.querySelector('#mg-result');
                out.innerHTML = r.won ? '<b style="color:var(--ok)">' + r.total + ' — you win ' + U.fmt(r.win) + ' Gold.</b>' : '<b style="color:var(--danger)">' + r.total + ' — the altar keeps it.</b>';
                RL.Audio.sfx(r.won ? 'coin' : 'hurt');
                sync();
              };
            }
          });
          return;
        }
        if (key === 'secret') {
          const r = RL.Run.secret(run, p);
          tile.done = true;
          if (r.kind === 'event') {
            sheetEvent();
          } else {
            RL.Audio.sfx(r.kind === 'item' ? 'loot' : 'step');
            UI.sheet({ title: 'A Secret', body: '<div class="desc">' + esc(r.text) + '</div>' + (r.item ? '<div class="reveal-wrap" style="margin-top:10px"><div class="reveal-card ' + RL.rarityClass(r.item.rarity) + '"><div class="item-icon lg">' + UI.icon(RL.Items.slot(r.item.slot).icon) + '</div><div class="grow"><div class="item-name">' + esc(r.item.name) + '</div><div class="desc">' + RL.rarityName(r.item.rarity) + ' · Power ' + RL.Items.power(r.item) + '</div></div></div>' : ''), actions: '<button class="btn btn-primary btn-block" data-sheet-close>Continue</button>' });
          }
          sync();
          return;
        }
        // empty / start / anything else
        const gold = 6 + Math.round(run.power * 2);
        run.gold += gold;
        tile.done = true;
        RL.Audio.sfx('step');
        UI.toast('+' + gold + ' Gold on the road', { icon: 'coin' });
        sync();
      };
      this.resolve = resolve;

      function sheetEvent() {
        const ev = RL.Run.pickEvent(run);
        const body = '<div class="desc">' + esc(ev.text) + '</div><div class="pick-grid" style="margin-top:10px">' +
          ev.choices.map((c, i) => '<button class="pick-card r-' + (i % 5) + '" data-ev2="' + i + '"><div class="pick-ico">' + UI.icon('sparkle') + '</div><div><h4>' + esc(c.label) + '</h4><p>' + esc(c.desc) + '</p></div></button>').join('') + '</div>';
        UI.sheet({
          title: ev.title, body: body, dismissible: false,
          onMount(el, h) {
            el.querySelectorAll('[data-ev2]').forEach((b) => {
              b.onclick = () => {
                const c = ev.choices[parseInt(b.dataset.ev2, 10)];
                const r = RL.Run.resolveEvent(run, p, ev, c.id);
                RL.Audio.sfx('step');
                h.close();
                UI.toast(r.text, { icon: 'sparkle' });
                sync();
              };
            });
          }
        });
      }

      rollBtn.onclick = async () => {
        if (self.rolling || Game.run !== run) return;
        const cur = RL.Run.currentTile(run);
        if (cur && !cur.done) { resolve(cur); return; }
        if (!RL.Run.canRoll(run)) return;
        self.rolling = true;
        sync();
        const res = await self.board.rollDice();
        self.rolling = false;
        if (!res || Game.run !== run) { sync(); return; }
        run.turns = (run.turns || 0) + 1;
        run.rollCount = (run.rollCount || 0) + 1;
        RL.Profile.track(p, 'diceRolled', 1);
        RL.U.haptic(12);
        diceEl.textContent = res.steps;
        if (run.mods && run.mods.groundBurn) {
          run.hp = Math.max(1, run.hp - Math.round(run.maxHp * run.mods.groundBurn));
          UI.toast('Burning ground · -' + Math.round(run.mods.groundBurn * 100) + '% Health', { kind: 'bad', icon: 'flame' });
        }
        sync();
        resolve(res.tile);
      };

      root.querySelector('#retire').onclick = () => {
        UI.confirm({ title: 'Leave the run?', text: 'You keep half the Gold you found, but the run ends here.', ok: 'Retire', danger: true }).then((ok) => {
          if (!ok) return;
          if (self.board) { self.board.destroy(); self.board = null; }
          Game.summary = RL.Run.finish(run, p, false);
          reset('result');
        });
      };

      if (Game.pending) {
        const pend = Game.pending;
        Game.pending = null;
        setTimeout(() => {
          UI.reveal({ title: 'Victory', sub: 'The road goes on', gold: pend.gold, items: pend.items || [], text: pend.xp ? '+' + U.fmt(pend.xp) + ' XP' : '', button: 'Continue' });
        }, 320);
      }
    },
    leave() {
      if (this.board) { this.board.destroy(); this.board = null; }
      this.board = null;
    }
  };

  /* =====================================================================
     COMBAT
     ===================================================================== */
  Views.combat = {
    render() {
      const run = Game.run;
      if (!run) return '<section class="screen">' + UI.empty('skull', 'No battle.') + '</section>';
      const tile = Game.tile || RL.Run.currentTile(run);
      const bossFight = tile && tile.type === 'boss';
      const label = bossFight ? ((run.mode === 'story' && !run.stage.boss) ? 'Guardian' : 'Boss') : tile && tile.type === 'elite' ? 'Elite' : 'Battle';
      const p = P();
      return '<section class="screen combat-screen">' +
        '<div class="combat-top">' +
        '<button class="btn btn-icon btn-ghost" id="flee" aria-label="Retreat">' + UI.icon('back') + '</button>' +
        '<div class="grow"><div style="font-family:var(--serif);font-size:15px">' + esc(label) + '</div>' +
        '<div class="desc" style="font-size:10px">' + (run.mode === 'story' ? esc(run.stage.name) : 'Floor ' + run.floor) + ' · Power ' + run.power + '</div></div>' +
        '<button class="btn btn-icon btn-ghost" id="pause" aria-label="Pause">' + UI.icon('hourglass') + '</button></div>' +
        '<div class="combat-stage"><canvas id="combat-canvas"></canvas><div class="battle-log" id="battle-log"></div></div>' +
        '<div class="combat-bottom">' +
        '<div class="hero-hud">' +
        '<div class="avatar">' + UI.heroCanvas(p.hero, heroSkin(p)) + '</div>' +
        '<div class="hud-bars"><div class="lbl"><span id="c-hp">HP</span><span id="c-shield"></span></div>' +
        '<div class="bar hp"><i id="c-hpfill" style="width:100%"></i></div></div>' +
        '<button class="skill-btn" id="skill" aria-label="Hero skill">' + UI.icon(RL.hero(p.hero).skill.icon) + '<span class="cd hide" id="cd"></span><span class="sk-name">' + esc(RL.hero(p.hero).skill.name) + '</span></button>' +
        '<button class="btn btn-icon btn-ghost" id="potion" aria-label="Potion">' + UI.icon('potion') + '<span id="potion-n" class="badge" style="position:absolute;transform:translate(14px,-14px)">' + run.potions + '</span></button>' +
        '</div>' +
        '<div class="speed-row"><span class="desc" style="font-size:10px">Speed</span>' +
        [1, 2, 3].map((s) => '<button class="speed-pill' + (Math.round((RL.Settings.get('speed') || 1)) === s ? ' on' : '') + '" data-speed="' + s + '">' + s + 'x</button>').join('') +
        '<span class="grow"></span><span class="run-chip">' + UI.icon('dice') + run.pos + '/' + (run.tiles.length - 1) + '</span></div>' +
        '</div></section>';
    },
    mount(root) {
      const self = this;
      const run = Game.run;
      const p = P();
      const tile = Game.tile || RL.Run.currentTile(run);
      this.tile = tile;
      this.ended = false;
      this.timer = null;
      const units = RL.Run.enemiesFor(run, tile);
      run._lastUnits = units;
      const skin = heroSkin(p);
      const hero = Object.assign({}, RL.hero(p.hero), { color: skin.color, accent: skin.accent });
      const petDef = p.pet && p.pets[p.pet] ? RL.pet(p.pet) : null;
      const pet = petDef ? { def: petDef, rank: p.pets[p.pet].rank || 1 } : null;
      const stats = run.stats;
      const opts = Object.assign(RL.Run.battleCtx(run), {
        canvas: root.querySelector('#combat-canvas'),
        stats: stats,
        maxHp: run.maxHp,
        heroHp: run.hp,
        hero: hero,
        enemies: units,
        pet: pet,
        petSpeed: (stats.mods && stats.mods.petSpeed) || 0,
        potions: run.potions,
        speed: RL.Settings.get('speed') || 1,
        onEnd: (r) => self.onEnd(r)
      });
      RL.Audio.sfx(units.some((u) => u.boss) ? 'boss' : 'hit');
      this.combat = RL.Combat.create(opts);

      const hpFill = root.querySelector('#c-hpfill');
      const hpText = root.querySelector('#c-hp');
      const shieldEl = root.querySelector('#c-shield');
      const cdEl = root.querySelector('#cd');
      const skillBtn = root.querySelector('#skill');
      const potionN = root.querySelector('#potion-n');
      const log = root.querySelector('#battle-log');
      const pauseBtn = root.querySelector('#pause');

      const sync = () => {
        const c = self.combat;
        if (!c || !c.hero) return;
        const pct = Math.max(0, Math.min(100, (c.hero.hp / c.hero.maxHp) * 100));
        hpFill.style.width = pct + '%';
        hpText.textContent = Math.max(0, Math.round(c.hero.hp)) + ' / ' + Math.round(c.hero.maxHp);
        shieldEl.textContent = c.hero.shield > 0 ? 'Shield ' + Math.round(c.hero.shield) : '';
        potionN.textContent = c.potions;
        const ready = c.skillCd <= 0;
        skillBtn.classList.toggle('ready', ready);
        skillBtn.classList.toggle('cooldown', !ready);
        if (ready) { cdEl.classList.add('hide'); cdEl.textContent = ''; }
        else { cdEl.classList.remove('hide'); cdEl.textContent = Math.ceil(c.skillCd); }
        if (c.log && c.log.length) {
          log.innerHTML = c.log.slice(-5).map((l) => '<div>' + esc(l) + '</div>').join('');
        }
      };
      this.sync = sync;
      sync();
      this.timer = setInterval(sync, 130);

      skillBtn.onclick = () => { if (self.combat) self.combat.useSkill(); sync(); };
      root.querySelector('#potion').onclick = () => {
        if (self.combat && self.combat.usePotion()) { RL.U.haptic(10); sync(); }
        else { RL.Audio.sfx('error'); }
      };
      root.querySelectorAll('[data-speed]').forEach((b) => {
        b.onclick = () => {
          const s = parseInt(b.dataset.speed, 10);
          RL.Settings.set('speed', s);
          if (self.combat) self.combat.setSpeed(s);
          root.querySelectorAll('[data-speed]').forEach((x) => x.classList.toggle('on', parseInt(x.dataset.speed, 10) === s));
        };
      });
      pauseBtn.onclick = () => {
        if (!self.combat) return;
        self.combat.pause(!self.combat.paused);
        pauseBtn.innerHTML = UI.icon(self.combat.paused ? 'play' : 'hourglass');
        RL.Audio.sfx('tap');
      };
      root.querySelector('#flee').onclick = () => {
        UI.confirm({ title: 'Retreat?', text: 'Leaving the battle ends the run and keeps half the Gold.', ok: 'Retreat', danger: true }).then((ok) => {
          if (!ok) return;
          self.ended = true;
          if (self.combat) self.combat.destroy();
          Game.summary = RL.Run.finish(run, p, false);
          reset('result');
        });
      };
    },
    onEnd(result) {
      if (this.ended) return;
      this.ended = true;
      const self = this;
      const run = Game.run;
      const p = P();
      const tile = this.tile;
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      if (this.combat) {
        run.potions = this.combat.potions;
        this.combat.destroy();
      }
      if (result.win) {
        const r = RL.Run.onBattleEnd(run, p, tile, result);
        tile.done = true;
        RL.Audio.sfx('victory');
        if (tile.type === 'boss') {
          Game.summary = RL.Run.finish(run, p, true);
          reset('result');
        } else {
          Game.pending = { gold: r.gold, xp: r.xp, items: r.items || [] };
          reset('board');
        }
        return;
      }
      // defeat: offer a key revive before ending
      if (p.keys > 0) {
        UI.confirm({
          title: 'Second Wind',
          text: 'Use 1 Ember Key to rise again at half Health and keep fighting?',
          ok: 'Use a Key'
        }).then((ok) => {
          if (!ok) {
            Game.summary = RL.Run.finish(run, p, false);
            reset('result');
            return;
          }
          p.keys = Math.max(0, p.keys - 1);
          run.hp = Math.max(1, Math.round(run.maxHp * 0.5));
          RL.Save.markDirty();
          RL.Audio.sfx('levelup');
          Game.tile = tile;
          reset('combat');
        });
        return;
      }
      Game.summary = RL.Run.finish(run, p, false);
      reset('result');
    },
    leave() {
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      if (this.combat) { this.combat.destroy(); this.combat = null; }
    }
  };

  /* =====================================================================
     RESULT
     ===================================================================== */
  Views.result = {
    render() {
      const s = Game.summary;
      const p = P();
      if (!s) return '<section class="screen">' + UI.topbar({}) + UI.empty('flame', 'No results yet.') + '</section>';
      const st = s.stage ? RL.storyStage(s.stage) : null;
      const title = s.win ? (s.mode === 'endless' ? 'Floor Cleared' : 'Stage Cleared') : 'Run Ended';
      const sub = st ? st.name : 'Endless · Floor ' + s.floor;
      let h = '<section class="screen">' + UI.topbar({ title: title, sub: s.win ? 'Victory' : 'Defeat' });
      h += '<div class="panel" style="text-align:center;padding:18px 14px">' +
        '<div class="hero-portrait" style="width:74px;height:74px;margin:0 auto 10px;border-radius:50%">' +
        (s.win ? '<div style="font-size:34px;color:var(--gold)">' + UI.icon('crown') + '</div>' : '<div style="font-size:34px;color:var(--danger)">' + UI.icon('skull') + '</div>') + '</div>' +
        '<h2 style="font-family:var(--serif);font-size:24px">' + title + '</h2>' +
        '<div class="desc" style="margin-top:3px">' + esc(sub) + '</div>' +
        (s.mode === 'story' && s.win ? '<div style="margin-top:8px">' + UI.stars(s.stars) + '</div>' : '') +
        (s.mode === 'endless' && s.win ? '<div class="badge new" style="margin-top:8px">Floor ' + s.floor + ' cleared</div>' : '') +
        '</div>';
      h += '<div class="panel" style="margin-top:10px"><div class="panel-head"><h3>Rewards</h3><span class="hint">' + U.fmtTime(s.duration || 0) + '</span></div><div class="panel-body">' +
        rewardChips({ gold: s.gold, gems: s.gems, shards: s.shards, keys: s.keys }, s.xp) +
        '<div class="row wrap" style="gap:6px;margin-top:8px"><span class="badge">' + UI.icon('skull') + s.kills + ' kills</span>' +
        '<span class="badge">' + UI.icon('sparkle') + s.relicCount + ' relics</span>' +
        '<span class="badge">' + UI.icon('dice') + 'Floor ' + s.floor + '</span>' +
        (s.firstClear ? '<span class="badge new">First clear</span>' : '') + '</div></div></div>';

      if (s.loot && s.loot.length) {
        h += '<div class="section"><div class="section-title"><h2>Loot</h2><span class="eyebrow">' + s.loot.length + ' items</span></div><div class="reveal-wrap">' +
          s.loot.map((it, i) => '<div class="reveal-card ' + RL.rarityClass(it.rarity) + '" style="animation-delay:' + Math.min(6, i) * 50 + 'ms"><div class="item-icon lg">' + UI.icon(RL.Items.slot(it.slot).icon) + '</div>' +
            '<div class="grow"><div class="item-name" style="font-size:13.5px">' + esc(it.name) + '</div>' +
            '<div class="desc" style="font-size:11px">' + RL.rarityName(it.rarity) + ' · ' + RL.Items.slotName(it.slot) + ' · Lv ' + it.lvl + '</div>' +
            '<div class="item-power">Power ' + RL.Items.power(it) + '</div></div></div>').join('') + '</div></div>';
      }

      const next = s.mode === 'story' && s.win ? RL.Profile.nextStage(p) : null;
      const nextDifferent = next && next.id !== s.stage;
      h += '<div class="col" style="gap:8px;margin-top:14px">';
      if (s.mode === 'endless' && s.win) {
        h += '<button class="btn btn-ember btn-block" data-descend>' + UI.icon('hourglass') + 'Descend to Floor ' + (s.floor + 1) + '</button>';
      } else if (nextDifferent) {
        h += '<button class="btn btn-primary btn-block" data-next="' + next.id + '">' + UI.icon('arrow') + 'Next stage · ' + esc(next.name) + '</button>';
      } else if (!s.win && s.mode === 'story' && s.stage) {
        h += '<button class="btn btn-primary btn-block" data-retry="' + s.stage + '">' + UI.icon('refresh') + 'Try again</button>';
      } else if (!s.win && s.mode === 'endless') {
        h += '<button class="btn btn-primary btn-block" data-endless>' + UI.icon('hourglass') + 'Enter the Descent again</button>';
      }
      h += '<button class="btn btn-ghost btn-block" data-home>' + UI.icon('home') + 'Return to camp</button></div>';
      h += '</section>';
      return h;
    },
    mount(root) {
      const s = Game.summary;
      if (!s) return;
      const p = P();
      RL.Audio.sfx(s.win ? 'victory' : 'defeat');
      const desc = root.querySelector('[data-descend]');
      if (desc) desc.onclick = () => Game.startEndless(s.floor + 1);
      const next = root.querySelector('[data-next]');
      if (next) next.onclick = () => { const st = RL.storyStage(next.dataset.next); openStage(st.id); };
      const retry = root.querySelector('[data-retry]');
      if (retry) retry.onclick = () => Game.startStory(retry.dataset.retry);
      const endless = root.querySelector('[data-endless]');
      if (endless) endless.onclick = () => Game.startEndless(1);
    }
  };

  /* =====================================================================
     GEAR / ARMORY
     ===================================================================== */
  Views.gear = {
    _slot: 'all',
    render() {
      const p = P();
      const stats = RL.Profile.computeStats(p);
      const cap = 160;
      const slotFilter = Views.gear._slot || 'all';
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Armory', sub: 'Power ' + RL.Profile.power(p) });
      h += '<div class="panel" style="margin-bottom:10px"><div class="panel-body">' +
        '<div class="stat-grid">' +
        [['Attack', U.fmt(stats.atk)], ['Health', U.fmt(stats.maxHp)], ['Defense', U.fmt(stats.def)], ['Speed', U.fmt(stats.spd)], ['Crit', U.pct(stats.crit, 0)], ['Luck', U.fmt(stats.luck)]].map((x) =>
          '<div class="stat-line"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>').join('') +
        '</div></div></div>';

      h += '<div class="section-title"><h2>Equipped</h2><span class="eyebrow">' + Object.keys(p.gear).filter((k) => p.gear[k]).length + '/6</span></div>';
      h += '<div class="panel" style="margin-bottom:10px"><div class="panel-body flush">';
      for (const slot of RL.Items.SLOTS) {
        const it = p.gear[slot.id];
        h += '<button class="list-row" data-gear="' + (it ? it.uid : '') + '" data-slot="' + slot.id + '">' +
          '<div class="item-icon ' + (it ? RL.rarityClass(it.rarity) : '') + '">' + UI.icon(slot.icon) + '</div>' +
          '<div class="grow"><h5 style="' + (it ? 'color:var(--rc)' : 'color:var(--dim)') + '">' + (it ? esc(it.name) : 'Empty ' + slot.name) + '</h5>' +
          '<p>' + (it ? RL.rarityName(it.rarity) + ' · Lv ' + it.lvl + (it.plus ? ' · +' + it.plus : '') : 'Tap to browse ' + slot.name.toLowerCase() + ' items') + '</p></div>' +
          (it ? '<span class="val">' + RL.Items.power(it) + '</span>' : '<span class="badge lock">Empty</span>') + '</button>';
      }
      h += '</div></div>';
      h += '<div class="row" style="gap:8px;margin-bottom:12px">' +
        '<button class="btn btn-primary grow" id="auto-equip">' + UI.icon('up') + 'Auto-equip</button>' +
        '<button class="btn btn-ghost grow" id="salvage">' + UI.icon('trash') + 'Salvage</button></div>';

      h += '<div class="section-title"><h2>Inventory</h2><span class="eyebrow">' + p.inventory.length + ' / ' + cap + '</span></div>';
      h += UI.seg([{ id: 'all', name: 'All' }].concat(RL.Items.SLOTS.map((s) => ({ id: s.id, name: s.name, icon: s.icon }))), slotFilter, 'data-slot-filter');
      const list = p.inventory.filter((it) => slotFilter === 'all' || it.slot === slotFilter).sort((a, b) => RL.Items.power(b) - RL.Items.power(a));
      if (!list.length) h += '<div class="panel"><div class="panel-body">' + UI.empty('bag', 'Nothing here yet. Clear stages, open chests and pull the gacha.') + '</div></div>';
      else {
        h += '<div class="col" style="gap:6px">';
        for (const it of list) h += UI.itemCard(it, { compare: p.gear[it.slot], affix: true });
        h += '</div>';
      }
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      const self = this;
      root.querySelectorAll('[data-slot-filter]').forEach((b) => {
        b.onclick = () => { Views.gear._slot = b.dataset.slotFilter; RL.Router.refresh(); };
      });
      root.querySelectorAll('[data-gear]').forEach((b) => {
        const it = p.gear[b.dataset.slot];
        b.onclick = () => {
          if (it) UI.itemSheet(it, { onChanged: () => RL.Router.refresh() });
          else { Views.gear._slot = b.dataset.slot; RL.Router.refresh(); }
        };
      });
      root.querySelectorAll('[data-item]').forEach((b) => {
        const it = p.inventory.find((x) => x.uid === b.dataset.item);
        if (it) b.onclick = () => UI.itemSheet(it, { onChanged: () => RL.Router.refresh() });
      });
      root.querySelector('#auto-equip').onclick = () => {
        const n = RL.Profile.autoEquip(p);
        if (!n) UI.toast('No better gear found', { icon: 'info' });
        RL.Router.refresh();
      };
      root.querySelector('#salvage').onclick = () => {
        const build = () => {
          let b = '<div class="desc">Salvage unlocked items that are clearly worse than what you wear. Rarer items give more Essence.</div>';
          for (let r = 0; r <= 4; r++) {
            const eligible = p.inventory.filter((it) => !it.locked && it.rarity <= r && (!p.gear[it.slot] || RL.Items.power(it) <= RL.Items.power(p.gear[it.slot]) + 40));
            b += '<div class="list-row"><div class="item-icon ' + RL.rarityClass(r) + '">' + UI.icon('essence') + '</div>' +
              '<div class="grow"><h5>Up to ' + RL.rarityName(r) + '</h5><p>' + eligible.length + ' items eligible</p></div>' +
              '<button class="btn btn-sm btn-danger" data-do-salvage="' + r + '" ' + (eligible.length ? '' : 'disabled') + '>Salvage</button></div>';
          }
          return b;
        };
        const sheet = UI.sheet({
          title: 'Salvage', body: build(),
          onMount(el, h) {
            const bind = () => {
              el.querySelectorAll('[data-do-salvage]').forEach((b) => {
                b.onclick = () => {
                  const r = parseInt(b.dataset.doSalvage, 10);
                  const res = RL.Profile.salvageAll(p, r);
                  if (!res.count) { UI.toast('Nothing eligible', { icon: 'info' }); return; }
                  RL.Audio.sfx('coin');
                  UI.toast('Salvaged ' + res.count + ' items for ' + U.fmt(res.essence) + ' Essence', { kind: 'gold', icon: 'essence' });
                  h.close();
                  RL.Router.refresh();
                };
              });
            };
            bind();
          }
        });
      };
    }
  };

  /* =====================================================================
     HEROES
     ===================================================================== */
  Views.heroes = {
    render() {
      const p = P();
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Heroes', sub: 'Roster' });
      h += '<div class="tip" style="margin-bottom:10px">' + UI.icon('info') + '<span>Six heroes, six ways to fight. Ascension raises every base stat by 5% and costs Gold and Essence.</span></div>';
      for (const hero of RL.HEROES) {
        const own = p.heroes[hero.id] || { unlocked: false, asc: 0 };
        const active = p.hero === hero.id;
        const skin = heroSkin(p, hero.id);
        const cost = { essence: 300 + (own.asc || 0) * 240, gold: 2000 + (own.asc || 0) * 1600 };
        let actions = '';
        if (!own.unlocked) {
          if (hero.unlock.type === 'gems') actions = '<button class="btn btn-gold btn-sm" data-unlock="' + hero.id + '">' + UI.icon('gem') + U.fmt(hero.unlock.value) + '</button>';
          else if (hero.unlock.type === 'story') actions = '<span class="badge lock">Chapter ' + RL.chapter(hero.unlock.chapter).numeral + '</span>';
        } else {
          if (!active) actions += '<button class="btn btn-primary btn-sm" data-select="' + hero.id + '">Select</button>';
          else actions += '<span class="badge new">Active</span>';
          if ((own.asc || 0) < 10) actions += '<button class="btn btn-ghost btn-sm" data-asc="' + hero.id + '">' + UI.icon('up') + (own.asc || 0) + ' → ' + ((own.asc || 0) + 1) + '</button>';
        }
        h += '<div class="panel" style="margin-bottom:10px' + (active ? ';border-color:#6a5327' : '') + '"><div class="panel-body">' +
          '<div class="row" style="gap:12px;align-items:flex-start">' +
          '<div class="hero-portrait" style="width:66px;height:66px;border-radius:14px;' + (own.unlocked ? '' : 'filter:grayscale(1);opacity:.55') + '">' + UI.heroCanvas(hero.id, skin) + '</div>' +
          '<div class="grow"><div class="row between"><div><h3 style="font-family:var(--serif);font-size:17px">' + esc(hero.name) + '</h3>' +
          '<div class="desc" style="font-size:11px">' + esc(hero.title) + '</div></div><span class="badge">' + UI.icon(RL.HERO_ROLE_ICON[hero.role] || 'sword') + esc(hero.role) + '</span></div>' +
          '<div class="row wrap" style="gap:8px;margin-top:8px">' +
          '<div class="cmp" style="flex:1"><div class="side"><div class="k">Base HP</div><div class="v">' + hero.base.hp + '</div></div><div class="side"><div class="k">Base ATK</div><div class="v">' + hero.base.atk + '</div></div></div>' +
          '</div></div></div>' +
          '<div class="rule"></div>' +
          '<div class="row" style="gap:8px"><div class="q-ico">' + UI.icon(hero.skill.icon) + '</div><div class="grow"><h5 style="font-size:12px">' + esc(hero.skill.name) + ' <span class="dim">· ' + hero.skill.cd + 's</span></h5><p class="desc" style="font-size:10.5px">' + esc(hero.skill.desc) + '</p></div></div>' +
          '<div class="row" style="gap:8px;margin-top:7px"><div class="q-ico">' + UI.icon('star') + '</div><div class="grow"><h5 style="font-size:12px">' + esc(hero.passive.name) + '</h5><p class="desc" style="font-size:10.5px">' + esc(hero.passive.desc) + '</p></div></div>' +
          (own.unlocked ? '<div class="row" style="gap:8px;margin-top:8px"><span class="badge">Ascension ' + (own.asc || 0) + '/10</span><span class="grow"></span>' + actions + '</div>' : '<div class="row" style="margin-top:8px"><span class="grow"></span>' + actions + '</div>') +
          '</div></div>';
      }
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      root.querySelectorAll('[data-select]').forEach((b) => {
        b.onclick = () => {
          p.hero = b.dataset.select;
          RL.Save.markDirty(); U.bus.emit('gear');
          RL.Audio.sfx('equip');
          UI.toast(RL.hero(p.hero).name + ' takes the lead', { kind: 'good', icon: 'users' });
          RL.Router.refresh();
        };
      });
      root.querySelectorAll('[data-unlock]').forEach((b) => {
        b.onclick = () => {
          const id = b.dataset.unlock;
          const hero = RL.hero(id);
          const cost = { gems: hero.unlock.value || 0 };
          if (!RL.Profile.spend(p, cost)) { RL.Audio.sfx('error'); UI.toast('Not enough Gems', { kind: 'bad' }); return; }
          RL.Profile.unlockHero(p, id);
          RL.Audio.sfx('unlock');
          UI.toast(hero.name + ' joined your camp', { kind: 'gold', icon: 'star' });
          RL.Router.refresh();
        };
      });
      root.querySelectorAll('[data-asc]').forEach((b) => {
        b.onclick = () => {
          const id = b.dataset.asc;
          const r = RL.Profile.ascendHero(p, id);
          if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason || 'Cannot ascend', { kind: 'bad' }); return; }
          RL.Audio.sfx('levelup');
          UI.toast(RL.hero(id).name + ' ascended', { kind: 'gold', icon: 'up' });
          RL.Router.refresh();
        };
      });
    }
  };

  /* =====================================================================
     GACHA
     ===================================================================== */
  Views.gacha = {
    _banner: 'gear',
    render() {
      const p = P();
      const banner = RL.banner(Views.gacha._banner || 'gear');
      const g = p.gacha;
      const legPity = Math.min(1, (g.sinceLegendary || 0) / RL.GACHA_PITY.legendary);
      const mythPity = Math.min(1, (g.sinceMythic || 0) / RL.GACHA_PITY.mythic);
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Gacha', sub: 'Earned, never bought' });
      h += '<div class="seg">' + RL.BANNERS.map((b) => '<button class="seg-btn' + (b.id === banner.id ? ' on' : '') + '" data-banner="' + b.id + '">' + UI.icon(b.icon) + esc(b.name) + '</button>').join('') + '</div>';
      h += '<div class="banner" style="border-color:' + banner.accent + '55">' +
        '<div class="eyebrow">' + esc(banner.tagline) + '</div><h2>' + esc(banner.name) + '</h2>' +
        '<p>' + esc(banner.desc) + '</p>' +
        '<div class="pity-row">' +
        '<div class="pity"><div class="lbl"><span>Legendary</span><span>' + Math.min(RL.GACHA_PITY.legendary, g.sinceLegendary || 0) + '/' + RL.GACHA_PITY.legendary + '</span></div>' + UI.bar(legPity, 'energy thin') + '</div>' +
        '<div class="pity"><div class="lbl"><span>Mythic</span><span>' + Math.min(RL.GACHA_PITY.mythic, g.sinceMythic || 0) + '/' + RL.GACHA_PITY.mythic + '</span></div>' + UI.bar(mythPity, 'hp thin') + '</div>' +
        '</div>' +
        '<div class="pull-row">' +
        '<button class="btn btn-primary grow" data-pull="1">' + UI.icon('sparkle') + 'Pull 1<div class="sub">' + UI.icon('gem') + banner.cost + '</div></button>' +
        '<button class="btn btn-gold grow" data-pull="10">' + UI.icon('chest') + 'Pull 10<div class="sub">' + UI.icon('gem') + banner.cost10 + '</div></button>' +
        '</div></div>';
      h += '<div class="row between" style="margin-top:10px"><span class="desc" style="font-size:11px">' + (p.gacha.pulls || 0) + ' lifetime pulls</span>' +
        '<button class="link" id="odds" style="font-size:12px;color:var(--gold);font-weight:700">' + UI.icon('info') + ' Odds & pity</button></div>';
      const featured = (banner.featured || []).map((id) => {
        const base = RL.Items.base(id);
        if (base) return { name: base.name, icon: base.icon, rarity: 4 };
        const pet = RL.pet(id);
        if (pet) return { name: pet.name, icon: 'paw', rarity: pet.rarity + 1 };
        return null;
      }).filter(Boolean);
      if (featured.length) {
        h += '<div class="section"><div class="section-title"><h2>Featured</h2><span class="eyebrow">Hunt these</span></div><div class="chips row wrap" style="gap:6px">' +
          featured.map((f) => '<span class="badge ' + RL.rarityClass(Math.min(6, f.rarity)) + ' rc">' + UI.icon(f.icon) + esc(f.name) + '</span>').join('') + '</div></div>';
      }
      h += '<div class="tip" style="margin-top:14px">' + UI.icon('gem') + '<span>Pull costs are paid in Gems earned from stages, quests and achievements. Every banner shows its odds. Pity carries over between banners.</span></div>';
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      const banner = RL.banner(Views.gacha._banner || 'gear');
      root.querySelectorAll('[data-banner]').forEach((b) => {
        b.onclick = () => { Views.gacha._banner = b.dataset.banner; RL.Router.refresh(); };
      });
      root.querySelector('#odds').onclick = () => {
        let body = '<div class="desc">Gear rarity odds per pull. Pity guarantees a Legendary within ' + RL.GACHA_PITY.legendary + ' pulls and a Mythic within ' + RL.GACHA_PITY.mythic + '.</div>';
        body += '<div class="odds-table" style="margin-top:10px">' + RL.RARITY.map((r, i) =>
          '<div class="odds-row ' + RL.rarityClass(i) + '"><span class="sw"></span><span>' + r.name + '</span><span class="pct">' + (RL.GACHA_RATES[i] * 100).toFixed(2) + '%</span></div>'
        ).join('') + '</div>';
        body += '<div class="tip" style="margin-top:10px">' + UI.icon('info') + '<span>A 10-pull always contains at least one Rare or better. Bond banner pulls also have a 5.5% hero chance, a 9.5% pet chance and a 3% Essence chance before gear rolls.</span></div>';
        UI.sheet({ title: 'Odds', body: body, actions: '<button class="btn btn-ghost btn-block" data-sheet-close>Close</button>' });
      };
      root.querySelectorAll('[data-pull]').forEach((b) => {
        b.onclick = () => {
          const count = parseInt(b.dataset.pull, 10);
          const cost = count === 10 ? banner.cost10 : banner.cost;
          if (!RL.Profile.spend(p, { gems: cost })) { RL.Audio.sfx('error'); UI.toast('Not enough Gems', { kind: 'bad' }); return; }
          const results = RL.pull(U.rng, p, banner.id, count);
          const seen = [];
          for (const res of results) {
            if (res.kind === 'item') {
              const add = RL.Profile.addItem(p, res.item);
              res.salvaged = !add.added;
              seen.push(res);
            } else if (res.kind === 'hero') {
              const isNew = RL.Profile.unlockHero(p, res.hero, true);
              if (!isNew) { p.essence += 300; res.dup = true; }
              res.isNew = isNew;
              seen.push(res);
            } else if (res.kind === 'pet') {
              const pr = RL.Profile.unlockPet(p, res.pet);
              res.dup = pr.duplicate;
              if (pr.duplicate) res.essence = pr.essence;
              seen.push(res);
            } else if (res.kind === 'currency') {
              RL.Profile.addCurrency(p, { [res.currency]: res.amount });
              seen.push(res);
            }
          }
          RL.Profile.checkAchievements(p);
          RL.Save.markDirty();
          RL.Audio.sfx('loot', Math.max.apply(null, seen.map((x) => (x.kind === 'item' ? x.item.rarity : 4))));
          let body = '<div class="reveal-wrap">';
          let best = -1;
          for (const res of seen) {
            if (res.kind === 'item') {
              const it = res.item;
              if (it.rarity > best) best = it.rarity;
              body += '<div class="reveal-card ' + RL.rarityClass(it.rarity) + '"><div class="item-icon lg">' + UI.icon(RL.Items.slot(it.slot).icon) + '</div>' +
                '<div class="grow"><div class="item-name">' + esc(it.name) + '</div><div class="desc" style="font-size:11px">' + RL.rarityName(it.rarity) + ' · ' + RL.Items.slotName(it.slot) + ' · Lv ' + it.lvl + '</div>' +
                '<div class="item-power">Power ' + RL.Items.power(it) + '</div>' +
                (res.salvaged ? '<div class="badge lock" style="margin-top:4px">Inventory full · salvaged</div>' : '') + '</div></div>';
            } else if (res.kind === 'hero') {
              best = Math.max(best, 4);
              body += '<div class="reveal-card r-4"><div class="item-icon lg">' + UI.icon('users') + '</div><div class="grow"><div class="item-name">' + esc(RL.hero(res.hero).name) + '</div><div class="desc" style="font-size:11px">Hero · ' + esc(RL.hero(res.hero).role) + '</div><div class="badge new" style="margin-top:4px">' + (res.dup ? 'Duplicate · +300 Essence' : 'New hero unlocked') + '</div></div></div>';
            } else if (res.kind === 'pet') {
              best = Math.max(best, 3);
              body += '<div class="reveal-card r-3"><div class="item-icon lg">' + UI.icon('paw') + '</div><div class="grow"><div class="item-name">' + esc(RL.pet(res.pet).name) + '</div><div class="desc" style="font-size:11px">Pet companion</div><div class="badge new" style="margin-top:4px">' + (res.dup ? 'Duplicate · +' + res.essence + ' Essence' : 'New pet bonded') + '</div></div></div>';
            } else if (res.kind === 'currency') {
              body += '<div class="reveal-card r-1"><div class="item-icon lg">' + UI.icon('essence') + '</div><div class="grow"><div class="item-name">' + U.fmt(res.amount) + ' Essence</div><div class="desc" style="font-size:11px">A pocket of raw essence.</div></div></div>';
            }
          }
          body += '</div>';
          const sheet = UI.sheet({
            title: count === 10 ? 'Ten Pull' : 'Pull', sub: banner.name, body: body,
            actions: '<div class="row" style="gap:8px"><button class="btn btn-ghost grow" data-sheet-close>Done</button>' +
              '<button class="btn btn-primary grow" data-pull-again="' + count + '">Pull ' + count + ' more</button></div>',
            onMount(el, h) {
              const again = el.querySelector('[data-pull-again]');
              if (again) again.onclick = () => {
                h.close();
                RL.UI.refreshWallet();
                RL.Router.refresh();
              };
              if (best >= 0) setTimeout(() => RL.Audio.sfx('loot', best), 180);
            },
            onClose() { RL.UI.refreshWallet(); RL.Router.refresh(); }
          });
          return sheet;
        };
      });
    }
  };

  /* =====================================================================
     STORE (gem exchange)
     ===================================================================== */
  Views.shop = {
    render() {
      const p = P();
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Store', sub: 'Gems, never money' });
      h += '<div class="banner" style="margin-bottom:12px"><div class="eyebrow">Ember Exchange</div>' +
        '<h2>Spend what you earn</h2>' +
        '<p>Every Gem here came from stages, quests and achievements. No card, no ads, no timers.</p>' +
        '<div class="row" style="gap:8px;margin-top:10px"><span class="badge">' + UI.icon('gem') + U.fmt(p.gems) + ' Gems</span>' +
        '<span class="badge">' + UI.icon('key') + (p.keys || 0) + ' Keys</span>' +
        '<span class="badge">' + UI.icon('shard') + U.fmt(p.shards) + ' Shards</span></div></div>';

      h += '<div class="section-title"><h2>Exchange</h2><span class="eyebrow">' + RL.GEM_SHOP.length + ' offers</span></div>';
      h += '<div class="panel"><div class="panel-body flush">';
      for (const o of RL.GEM_SHOP) {
        h += '<div class="list-row"><div class="q-ico">' + UI.icon(o.icon) + '</div>' +
          '<div class="grow"><h5>' + esc(o.name) + (o.badge ? ' <span class="badge hot">best</span>' : '') + '</h5><p>' + esc(o.desc) + '</p></div>' +
          '<button class="btn btn-sm btn-gold" data-offer="' + o.id + '">' + UI.icon('gem') + U.fmt(o.price.gems) + '</button></div>';
      }
      h += '</div></div>';

      h += '<div class="section"><div class="section-title"><h2>Dress the part</h2><span class="eyebrow">Cosmetics</span></div>' +
        '<button class="panel" style="width:100%;text-align:left" data-nav="cosmetics"><div class="panel-body row" style="gap:10px">' +
        '<div class="q-ico" style="width:38px;height:38px">' + UI.icon('crown') + '</div>' +
        '<div class="grow"><h5 style="font-size:12.5px;font-weight:700">Cosmetics shop</h5><p style="font-size:10.5px;color:var(--dim)">Dice, boards, trails, titles and hero skins, all bought with Gold or Gems.</p></div>' +
        UI.icon('arrow') + '</div></button></div>';

      h += '<div class="tip" style="margin-top:12px">' + UI.icon('gem') +
        '<span>Gems come from first clears, daily quests, achievements, chests and floor milestones. Gems buy cosmetics and pulls; pulls are optional and never gate progress.</span></div>';
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      root.querySelectorAll('[data-offer]').forEach((b) => {
        b.onclick = () => {
          const offer = RL.GEM_SHOP.find((o) => o.id === b.dataset.offer);
          if (!offer) return;
          if (!RL.Profile.spend(p, offer.price)) { RL.Audio.sfx('error'); UI.toast('Not enough Gems', { kind: 'bad' }); return; }
          const g = offer.grant || {};
          if (g.item === 'key') {
            p.keys = (p.keys || 0) + 1;
            RL.Save.markDirty();
          } else {
            RL.Profile.addCurrency(p, g);
          }
          RL.Audio.sfx('buy');
          UI.toast(offer.name + ' obtained', { kind: 'gold', icon: offer.icon });
          UI.refreshWallet();
          RL.Router.refresh();
        };
      });
    }
  };

  /* =====================================================================
     TALENTS
     ===================================================================== */
  Views.talents = {
    render() {
      const p = P();
      const points = RL.talentPoints(p);
      const spent = Object.values(p.talents).reduce((a, b) => a + b, 0);
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Talents', sub: points + ' points' });
      h += '<div class="banner" style="margin-bottom:12px"><div class="eyebrow">Permanent</div>' +
        '<h2>' + points + ' point' + (points === 1 ? '' : 's') + ' to spend</h2>' +
        '<p>Each account level grants a talent point. Reset the whole tree at any time for Gold.</p>' +
        '<div class="row" style="gap:8px;margin-top:10px"><span class="badge">' + UI.icon('star') + 'Level ' + p.level + '</span>' +
        '<span class="badge">' + spent + ' points spent</span>' +
        '<span class="grow"></span><button class="btn btn-sm btn-ghost" id="respec">' + UI.icon('refresh') + 'Reset</button></div></div>';

      for (const branch of RL.TALENT_BRANCHES) {
        h += '<div class="panel" style="margin-bottom:10px"><div class="panel-head" style="border-left:3px solid ' + branch.color + '">' +
          '<h3>' + UI.icon(branch.icon) + ' ' + esc(branch.name) + '</h3>' +
          '<span class="hint">' + branch.nodes.filter((n) => (p.talents[n.id] || 0) >= n.max).length + '/' + branch.nodes.length + ' maxed</span></div>' +
          '<div class="panel-body"><div class="col" style="gap:6px">';
        for (const n of branch.nodes) {
          const rank = p.talents[n.id] || 0;
          const unlocked = RL.talentUnlocked(p, n);
          const maxed = rank >= n.max;
          const can = unlocked && !maxed && points > 0;
          let pips = '';
          for (let i = 0; i < n.max; i++) pips += '<i class="' + (i < rank ? 'on' : '') + '"></i>';
          h += '<div class="talent-node' + (maxed ? ' maxed' : '') + (unlocked ? '' : ' locked') + '">' +
            '<div class="q-ico" style="color:' + branch.color + '">' + UI.icon(n.icon) + '</div>' +
            '<div class="grow"><h5 style="font-size:12px;font-weight:700">' + esc(n.name) + ' <span class="dim">' + rank + '/' + n.max + '</span></h5>' +
            '<p style="font-size:10.5px;color:var(--dim);margin-top:2px">' + esc(n.desc) + '</p>' +
            '<div class="rank-pips" style="margin-top:5px">' + pips + '</div></div>' +
            '<button class="btn btn-xs ' + (can ? 'btn-gold' : 'btn-ghost') + '" data-talent="' + n.id + '" ' + (can ? '' : 'disabled') + '>' +
            (maxed ? 'Max' : unlocked ? '+1' : UI.icon('lock')) + '</button></div>';
        }
        h += '</div></div></div>';
      }
      h += '<div class="tip">' + UI.icon('info') + '<span>Talent points come only from leveling your account. A reset returns every point and costs Gold based on your level.</span></div>';
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      root.querySelectorAll('[data-talent]').forEach((b) => {
        b.onclick = () => {
          const r = RL.Profile.spendTalent(p, b.dataset.talent);
          if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason || 'Cannot learn', { kind: 'bad' }); return; }
          RL.Audio.sfx('unlock');
          UI.toast(RL.talent(b.dataset.talent).name + ' rank ' + r.rank, { kind: 'gold', icon: 'sparkle' });
          RL.Router.refresh();
        };
      });
      root.querySelector('#respec').onclick = () => {
        const cost = { gold: 2000 + p.level * 250 };
        UI.confirm({ title: 'Reset talents?', text: 'Every point returns to you. Costs ' + U.fmt(cost.gold) + ' Gold.', ok: 'Reset', danger: true }).then((ok) => {
          if (!ok) return;
          const r = RL.Profile.respecTalents(p);
          if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason || 'Cannot reset', { kind: 'bad' }); return; }
          RL.Audio.sfx('back');
          UI.toast(r.refunded + ' points returned', { kind: 'good', icon: 'refresh' });
          RL.Router.refresh();
        });
      };
    }
  };

  /* =====================================================================
     PETS
     ===================================================================== */
  function bonusText(bonus) {
    const pctKeys = { crit: 1, critDmg: 1, dodge: 1, lifesteal: 1, gold: 1, find: 1, xp: 1, burn: 1, chill: 1 };
    const parts = [];
    for (const k in bonus) {
      const v = bonus[k];
      const isPct = k.endsWith('Pct') || pctKeys[k];
      const label = k.endsWith('Pct') ? (U.STAT_LABEL[k.slice(0, -3)] || k.slice(0, -3)) : (U.STAT_LABEL[k] || k);
      parts.push('+' + (isPct ? U.pct(v, 1) : U.round(v, 1)) + ' ' + label);
    }
    return parts.join(' · ');
  }

  Views.pets = {
    render() {
      const p = P();
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Pets', sub: 'One fights with you' });
      h += '<div class="tip" style="margin-bottom:10px">' + UI.icon('paw') +
        '<span>A pet adds its bonus to every run and attacks on its own. Bond ranks raise both. Pets drop from the Bond banner too.</span></div>';
      for (const pet of RL.PETS) {
        const own = p.pets[pet.id];
        const active = p.pet === pet.id;
        let actions = '';
        if (!own) {
          actions = '<button class="btn btn-sm btn-gold" data-buy-pet="' + pet.id + '">' + UI.price(pet.price) + '</button>';
        } else {
          if (!active) actions += '<button class="btn btn-sm btn-ghost" data-pet="' + pet.id + '">Set active</button>';
          else actions += '<span class="badge new">Active</span>';
          const rank = own.rank || 1;
          if (rank < 5) {
            const cost = { essence: 200 * Math.pow(2, rank), gold: 2500 * rank };
            actions += '<button class="btn btn-sm btn-ghost" data-train="' + pet.id + '">' + UI.icon('up') + UI.price(cost) + '</button>';
          } else actions += '<span class="badge lock">Max bond</span>';
        }
        h += '<div class="panel" style="margin-bottom:9px' + (active ? ';border-color:#5d7a44' : '') + '"><div class="panel-body">' +
          '<div class="row" style="gap:10px;align-items:flex-start">' +
          '<div class="hero-portrait" style="width:56px;height:56px;border-radius:12px;' + (own ? '' : 'filter:grayscale(.8);opacity:.5') + '">' +
          UI.creatureCanvas(pet.type, pet.color, pet.accent) + '</div>' +
          '<div class="grow"><div class="row between"><div><h4 style="font-family:var(--serif);font-size:15px">' + esc(pet.name) + '</h4>' +
          '<div class="row" style="gap:5px;margin-top:2px">' + UI.rarityTag(pet.rarity) +
          (own ? '<span class="badge">Bond ' + (own.rank || 1) + '/5</span>' : '<span class="badge lock">Not bonded</span>') + '</div></div></div>' +
          '<p style="font-size:10.5px;color:var(--muted);margin-top:5px">' + esc(pet.desc) + '</p>' +
          '<div style="font-size:10.5px;color:var(--ok);margin-top:4px">' + esc(bonusText(pet.bonus)) + '</div>' +
          '<div class="row" style="gap:6px;margin-top:8px;justify-content:flex-end">' + actions + '</div>' +
          '</div></div></div></div>';
      }
      if (p.pet) {
        h += '<button class="btn btn-ghost btn-block" id="no-pet" style="margin-top:4px">Fight without a pet</button>';
      }
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      root.querySelectorAll('[data-buy-pet]').forEach((b) => {
        b.onclick = () => {
          const pet = RL.pet(b.dataset.buyPet);
          if (!RL.Profile.spend(p, pet.price)) { RL.Audio.sfx('error'); UI.toast('Not enough currency', { kind: 'bad' }); return; }
          RL.Profile.unlockPet(p, pet.id);
          RL.Audio.sfx('unlock');
          UI.toast(pet.name + ' bonded with you', { kind: 'gold', icon: 'paw' });
          RL.Router.refresh();
        };
      });
      root.querySelectorAll('[data-pet]').forEach((b) => {
        b.onclick = () => {
          p.pet = b.dataset.pet;
          RL.Save.markDirty(); U.bus.emit('gear');
          RL.Audio.sfx('equip');
          UI.toast(RL.pet(p.pet).name + ' joins the fight', { kind: 'good', icon: 'paw' });
          RL.Router.refresh();
        };
      });
      root.querySelectorAll('[data-train]').forEach((b) => {
        b.onclick = () => {
          const r = RL.Profile.trainPet(p, b.dataset.train);
          if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason || 'Cannot train', { kind: 'bad' }); return; }
          RL.Audio.sfx('levelup');
          UI.toast(RL.pet(b.dataset.train).name + ' reached bond ' + r.rank, { kind: 'gold', icon: 'up' });
          RL.Router.refresh();
        };
      });
      const none = root.querySelector('#no-pet');
      if (none) none.onclick = () => {
        p.pet = null;
        RL.Save.markDirty(); U.bus.emit('gear');
        UI.toast('Your pet waits at camp', { icon: 'paw' });
        RL.Router.refresh();
      };
    }
  };

  /* =====================================================================
     MOUNTS
     ===================================================================== */
  Views.mounts = {
    render() {
      const p = P();
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Mounts', sub: 'Carry the road' });
      h += '<div class="tip" style="margin-bottom:10px">' + UI.icon('boots') +
        '<span>A mount is a permanent bonus, active for every run and every hero. You can ride only one at a time.</span></div>';
      for (const m of RL.MOUNTS) {
        const own = p.mounts[m.id];
        const active = p.mount === m.id;
        let actions = '';
        if (!own) actions = '<button class="btn btn-sm btn-gold" data-buy-mount="' + m.id + '">' + UI.price(m.price) + '</button>';
        else if (active) actions = '<span class="badge new">Riding</span>';
        else actions = '<button class="btn btn-sm btn-ghost" data-mount="' + m.id + '">Ride</button>';
        h += '<div class="panel" style="margin-bottom:9px' + (active ? ';border-color:#5d7a44' : '') + '"><div class="panel-body">' +
          '<div class="row" style="gap:10px;align-items:flex-start">' +
          '<div class="hero-portrait" style="width:58px;height:58px;border-radius:12px;' + (own ? '' : 'filter:grayscale(.8);opacity:.5') + '">' +
          UI.creatureCanvas(m.type, m.color, m.accent) + '</div>' +
          '<div class="grow"><div class="row between"><div><h4 style="font-family:var(--serif);font-size:15px">' + esc(m.name) + '</h4>' +
          '<div class="row" style="gap:5px;margin-top:2px">' + UI.rarityTag(m.rarity) + (own ? '' : '<span class="badge lock">Not owned</span>') + '</div></div></div>' +
          '<p style="font-size:10.5px;color:var(--muted);margin-top:5px">' + esc(m.desc) + '</p>' +
          '<div style="font-size:10.5px;color:var(--ok);margin-top:4px">' + esc(bonusText(m.bonus)) + '</div>' +
          '<div class="row" style="gap:6px;margin-top:8px;justify-content:flex-end">' + actions + '</div>' +
          '</div></div></div></div>';
      }
      if (p.mount) h += '<button class="btn btn-ghost btn-block" id="no-mount" style="margin-top:4px">Go on foot</button>';
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      root.querySelectorAll('[data-buy-mount]').forEach((b) => {
        b.onclick = () => {
          const m = RL.mount(b.dataset.buyMount);
          if (!RL.Profile.spend(p, m.price)) { RL.Audio.sfx('error'); UI.toast('Not enough currency', { kind: 'bad' }); return; }
          RL.Profile.unlockMount(p, m.id);
          RL.Audio.sfx('unlock');
          UI.toast(m.name + ' joins your stable', { kind: 'gold', icon: 'boots' });
          RL.Router.refresh();
        };
      });
      root.querySelectorAll('[data-mount]').forEach((b) => {
        b.onclick = () => {
          p.mount = b.dataset.mount;
          RL.Save.markDirty(); U.bus.emit('gear');
          RL.Audio.sfx('equip');
          UI.toast('Riding ' + RL.mount(p.mount).name, { kind: 'good', icon: 'boots' });
          RL.Router.refresh();
        };
      });
      const none = root.querySelector('#no-mount');
      if (none) none.onclick = () => {
        p.mount = null;
        RL.Save.markDirty(); U.bus.emit('gear');
        UI.toast('You go on foot', { icon: 'boots' });
        RL.Router.refresh();
      };
    }
  };

  /* =====================================================================
     COSMETICS
     ===================================================================== */
  const COS_KINDS = [
    { id: 'skin', name: 'Skins', icon: 'users' },
    { id: 'dice', name: 'Dice', icon: 'dice' },
    { id: 'board', name: 'Boards', icon: 'map' },
    { id: 'trail', name: 'Trails', icon: 'flame' },
    { id: 'title', name: 'Titles', icon: 'crown' }
  ];

  function cosmeticPreview(c) {
    if (c.kind === 'skin') return UI.heroCanvas(c.hero, c);
    if (c.kind === 'dice') {
      return '<div style="width:46px;height:46px;border-radius:10px;display:grid;place-items:center;font-size:22px;font-weight:800;' +
        'background:linear-gradient(160deg,' + c.a + ',' + c.b + ');color:' + c.ink + ';border:1px solid ' + c.b + ';box-shadow:0 6px 14px -6px '+c.b+'">◆</div>';
    }
    if (c.kind === 'board') {
      let dots = '';
      for (let i = 0; i < 4; i++) dots += '<i style="display:block;width:9px;height:9px;border-radius:3px;background:' + (i === 1 ? c.accent : c.a) + ';box-shadow:0 0 6px ' + (i === 1 ? c.accent : 'transparent') + '"></i>';
      return '<div style="display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px;border-radius:10px;background:linear-gradient(150deg,' + c.a + '33,' + c.b + '88);border:1px solid ' + c.b + '"><div style="display:flex;gap:5px">' + dots + '</div></div>';
    }
    if (c.kind === 'trail') {
      return '<div style="width:64px;height:8px;border-radius:99px;background:linear-gradient(90deg,transparent,' + c.color + ');box-shadow:0 0 12px ' + c.color + '"></div>';
    }
    if (c.kind === 'title') return '<div style="font-family:var(--serif);font-size:11px;color:var(--gold);text-align:center;line-height:1.2">' + esc(c.title) + '</div>';
    return '';
  }

  Views.cosmetics = {
    _kind: 'skin',
    render() {
      const p = P();
      const kind = Views.cosmetics._kind || 'skin';
      const list = RL.cosmeticsByKind(kind);
      const ownedCount = p.cosmetics.owned.length;
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Cosmetics', sub: ownedCount + ' owned' });
      h += UI.seg(COS_KINDS, kind, 'data-cos-kind');
      h += '<div class="tip" style="margin:2px 0 10px">' + UI.icon('crown') +
        '<span>Looks never affect power. Buy once, equip forever. Free looks are already in your wardrobe.</span></div>';
      h += '<div class="two" style="align-items:stretch">';
      for (const c of list) {
        const owned = RL.Profile.cosmeticOwned(p, c.id);
        const eq = p.cosmetics.equipped;
        const isEq = c.kind === 'skin' ? (eq.skin && eq.skin[c.hero] === c.id) : eq[c.kind] === c.id;
        const free = !c.price || (c.price.gold === 0 && c.price.gems === 0);
        let action;
        if (isEq) action = '<span class="badge new">Equipped</span>';
        else if (owned) action = '<button class="btn btn-xs btn-primary" data-equip-cos="' + c.id + '">Equip</button>';
        else action = '<button class="btn btn-xs btn-gold" data-buy-cos="' + c.id + '">' + (free ? 'Claim' : UI.price(c.price)) + '</button>';
        const sub = c.kind === 'skin' ? RL.hero(c.hero).name
          : c.kind === 'title' ? 'Title'
          : c.kind === 'dice' ? 'Dice skin'
          : c.kind === 'board' ? 'Board skin' : 'Trail';
        h += '<div class="cos-card' + (isEq ? ' on' : '') + '" style="' + (isEq ? 'outline:1px solid var(--gold)' : '') + '">' +
          '<div class="cos-preview">' + cosmeticPreview(c) + '</div>' +
          '<div class="cos-foot"><div class="row between" style="gap:4px"><div><h5>' + esc(c.name) + '</h5><p>' + sub + (owned ? ' · owned' : '') + '</p></div>' + action + '</div></div></div>';
      }
      h += '</div>';
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      root.querySelectorAll('[data-cos-kind]').forEach((b) => {
        b.onclick = () => { Views.cosmetics._kind = b.dataset.cosKind; RL.Router.refresh(); };
      });
      root.querySelectorAll('[data-buy-cos]').forEach((b) => {
        b.onclick = () => {
          const id = b.dataset.buyCos;
          const r = RL.Profile.buyCosmetic(p, id);
          if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason || 'Cannot buy', { kind: 'bad' }); return; }
          RL.Profile.equipCosmetic(p, id);
          RL.Audio.sfx('unlock');
          UI.toast(RL.cosmetic(id).name + ' equipped', { kind: 'gold', icon: 'crown' });
          RL.Router.refresh();
        };
      });
      root.querySelectorAll('[data-equip-cos]').forEach((b) => {
        b.onclick = () => {
          RL.Profile.equipCosmetic(p, b.dataset.equipCos);
          RL.Audio.sfx('equip');
          UI.toast(RL.cosmetic(b.dataset.equipCos).name + ' equipped', { kind: 'good', icon: 'crown' });
          RL.Router.refresh();
        };
      });
    }
  };

  /* =====================================================================
     QUESTS & ACHIEVEMENTS
     ===================================================================== */
  function achValue(p, a) {
    if (a.metric === 'petsOwned') return Object.keys(p.pets).length;
    if (a.metric === 'cosmeticsOwned') return p.cosmetics.owned.length;
    if (a.metric === 'level') return p.level;
    if (a.metric === 'fullGear') return p.stats.fullGear || 0;
    if (a.metric === 'endlessBest') return p.endless.best || 0;
    if (a.metric === 'pulls') return p.gacha.pulls || 0;
    return p.stats[a.metric] || 0;
  }

  Views.quests = {
    _tab: 'daily',
    render() {
      const p = P();
      const tab = Views.quests._tab || 'daily';
      const dailyDone = (p.quests.list || []).filter((q) => q.claimed).length;
      const achDone = Object.keys(p.achievements || {}).length;
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Quests', sub: 'Earn Gems' });
      h += UI.tabs([
        { id: 'daily', name: 'Daily' },
        { id: 'ach', name: 'Achievements' }
      ], tab, 'data-qtab');
      if (tab === 'daily') {
        h += '<div class="row between" style="margin:10px 2px 8px"><span class="desc" style="font-size:11px">Refreshes at midnight · ' + dailyDone + '/3 claimed</span>' +
          '<span class="badge">' + UI.icon('gem') + 'Gems</span></div>';
        h += '<div class="col" style="gap:8px">';
        const list = p.quests.list || [];
        if (!list.length) h += '<div class="panel"><div class="panel-body">' + UI.empty('book', 'No quests today. Come back after midnight.') + '</div></div>';
        for (const q of list) {
          const def = RL.quest(q.id);
          if (!def) continue;
          const pct = Math.min(1, q.prog / Math.max(1, q.target));
          const complete = q.prog >= q.target;
          let btn;
          if (q.claimed) btn = '<span class="badge new">' + UI.icon('check') + 'Claimed</span>';
          else if (complete) btn = '<button class="btn btn-sm btn-gold" data-claim="' + q.id + '">Claim</button>';
          else btn = '<span class="badge lock">' + q.prog + '/' + q.target + '</span>';
          h += '<div class="quest"><div class="q-ico">' + UI.icon(def.icon) + '</div>' +
            '<div class="grow"><h5>' + esc(def.name) + '</h5><p>' + esc(def.desc) + '</p>' +
            UI.bar(pct, complete ? 'energy thin' : 'xp thin') + '</div>' + btn + '</div>';
        }
        h += '</div>';
        h += '<div class="tip" style="margin-top:12px">' + UI.icon('info') +
          '<span>Daily quests scale with your account level. Rewards are Gems and Gold - both can be spent on anything in the game.</span></div>';
      } else {
        h += '<div class="row between" style="margin:10px 2px 8px"><span class="desc" style="font-size:11px">One-time milestones</span>' +
          '<span class="badge">' + achDone + '/' + RL.ACHIEVEMENTS.length + '</span></div>';
        h += '<div class="col" style="gap:6px">';
        for (const a of RL.ACHIEVEMENTS) {
          const done = !!p.achievements[a.id];
          const val = Math.min(a.target, achValue(p, a));
          h += '<div class="quest" style="' + (done ? 'opacity:.72' : '') + '"><div class="q-ico">' + UI.icon(a.icon) + '</div>' +
            '<div class="grow"><h5>' + esc(a.name) + '</h5><p>' + esc(a.desc) + '</p>' +
            (done ? '<div class="badge new" style="margin-top:4px">' + UI.icon('check') + 'Complete · +' + (a.reward.gems || 0) + ' Gems</div>'
                  : UI.bar(val / a.target, 'xp thin')) + '</div>' +
            '<span class="val" style="font-size:11px">' + (done ? UI.icon('check') : U.fmt(val) + '/' + U.fmt(a.target)) + '</span></div>';
        }
        h += '</div>';
      }
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      root.querySelectorAll('[data-qtab]').forEach((b) => {
        b.onclick = () => { Views.quests._tab = b.dataset.qtab; RL.Router.refresh(); };
      });
      root.querySelectorAll('[data-claim]').forEach((b) => {
        b.onclick = () => {
          const r = RL.Profile.claimQuest(p, b.dataset.claim);
          if (!r.ok) { RL.Audio.sfx('error'); UI.toast('Not complete yet', { kind: 'bad' }); return; }
          RL.Audio.sfx('levelup');
          UI.toast('+' + r.reward.gems + ' Gems and ' + U.fmt(r.reward.gold) + ' Gold', { kind: 'gold', icon: 'gem' });
          UI.refreshWallet();
          RL.Router.refresh();
        };
      });
    }
  };

  /* =====================================================================
     SETTINGS
     ===================================================================== */
  function switchRow(key, name, desc) {
    const on = !!RL.Settings.get(key);
    return '<div class="setting"><div class="grow"><h5>' + esc(name) + '</h5><p>' + esc(desc) + '</p></div>' +
      '<button class="switch' + (on ? ' on' : '') + '" data-toggle="' + key + '" aria-label="' + esc(name) + '"></button></div>';
  }

  Views.settings = {
    render() {
      const p = P();
      const speed = RL.Settings.get('speed') || 1;
      let h = '<section class="screen">' + UI.topbar({ back: true, title: 'Settings', sub: 'v1.0' });

      h += '<div class="panel" style="margin-bottom:10px"><div class="panel-body">' +
        '<div class="row" style="gap:10px"><div class="q-ico" style="width:40px;height:40px">' + UI.icon('users') + '</div>' +
        '<div class="grow"><h5 style="font-size:13px;font-weight:700">' + esc(p.name) + '</h5>' +
        '<p style="font-size:10.5px;color:var(--dim)">Account level ' + p.level + ' · ' + U.fmt(p.stats.runsCompleted) + ' runs completed</p></div>' +
        '<button class="btn btn-sm btn-ghost" id="rename">Rename</button></div></div></div>';

      h += '<div class="section-title"><h2>Audio</h2></div><div class="panel"><div class="panel-body">' +
        switchRow('sfx', 'Sound effects', 'Combat hits, dice, loot and UI clicks.') +
        switchRow('music', 'Ambient music', 'Sparse, generated music. No audio files.') +
        switchRow('haptics', 'Haptics', 'Short vibrations on rolls and hits.') +
        '</div></div>';

      h += '<div class="section-title"><h2>Game</h2></div><div class="panel"><div class="panel-body">' +
        '<div class="setting"><div class="grow"><h5>Battle speed</h5><p>Default speed when a fight starts.</p></div>' +
        '<div class="row" style="gap:4px">' + [1, 2, 3].map((s) => '<button class="speed-pill' + (Math.round(speed) === s ? ' on' : '') + '" data-set-speed="' + s + '">' + s + 'x</button>').join('') + '</div></div>' +
        switchRow('reduceMotion', 'Reduce motion', 'Fewer animations and no screen shake.') +
        switchRow('skipAnim', 'Fast dice', 'Dice roll resolves more quickly.') +
        switchRow('autoSalvage', 'Auto-salvage commons', 'Duplicate Commons become Essence automatically.') +
        '</div></div>';

      h += '<div class="section-title"><h2>Save</h2></div><div class="panel"><div class="panel-body flush">' +
        '<button class="list-row" id="export" style="width:100%;text-align:left"><div class="q-ico">' + UI.icon('up') + '</div><div class="grow"><h5>Export save</h5><p>Copy a backup code to the clipboard.</p></div>' + UI.icon('arrow') + '</button>' +
        '<button class="list-row" id="import" style="width:100%;text-align:left"><div class="q-ico">' + UI.icon('down') + '</div><div class="grow"><h5>Import save</h5><p>Replace this profile with a backup code.</p></div>' + UI.icon('arrow') + '</button>' +
        '<button class="list-row" id="reset" style="width:100%;text-align:left"><div class="q-ico" style="color:var(--danger)">' + UI.icon('trash') + '</div><div class="grow"><h5 style="color:var(--danger)">Reset everything</h5><p>Erase all progress and start over.</p></div>' + UI.icon('arrow') + '</button>' +
        '</div></div>';

      h += '<div class="section"><div class="panel"><div class="panel-body center">' +
        '<div class="boot-title" style="font-size:19px;letter-spacing:.18em;color:var(--gold);margin:2px 0 2px">EMBERFALL</div>' +
        '<div class="eyebrow" style="letter-spacing:.4em">Legends</div>' +
        '<p class="desc" style="font-size:10.5px;margin-top:8px">An offline roguelike. All art and audio are generated at runtime.<br>No purchases, no ads, no network needed.</p>' +
        '<p class="desc" style="font-size:10px;margin-top:6px;opacity:.7">Build 1.0 · ' + U.fmtFull(p.playTime ? Math.round(p.playTime / 60000) : 0) + ' minutes played</p>' +
        '</div></div></div>';
      h += '</section>';
      return h;
    },
    mount(root) {
      const p = P();
      root.querySelectorAll('[data-toggle]').forEach((b) => {
        b.onclick = () => {
          const key = b.dataset.toggle;
          const val = !RL.Settings.get(key);
          RL.Settings.set(key, val);
          b.classList.toggle('on', val);
          RL.Audio.sfx('tap');
          if (key === 'music' && val && RL.Audio) { RL.Audio.unlock(); RL.Audio.startMusic(); }
        };
      });
      root.querySelectorAll('[data-set-speed]').forEach((b) => {
        b.onclick = () => {
          const s = parseInt(b.dataset.setSpeed, 10);
          RL.Settings.set('speed', s);
          root.querySelectorAll('[data-set-speed]').forEach((x) => x.classList.toggle('on', parseInt(x.dataset.setSpeed, 10) === s));
          RL.Audio.sfx('tap');
        };
      });
      const rename = root.querySelector('#rename');
      if (rename) rename.onclick = () => {
        const sheet = UI.sheet({
          title: 'Rename', sub: 'What should the embers call you?',
          body: '<input id="name-input" maxlength="18" value="' + UI.esc(p.name).replace(/"/g, '&quot;') + '" style="width:100%;padding:11px 12px;border-radius:10px;border:1px solid #4a3a66;background:#150f20;color:var(--text);outline:none">',
          actions: '<button class="btn btn-primary btn-block" data-save-name>Save name</button>',
          onMount(el, h) {
            const input = el.querySelector('#name-input');
            input.focus();
            el.querySelector('[data-save-name]').onclick = () => {
              const v = (input.value || '').trim().slice(0, 18);
              if (!v) { UI.toast('Name cannot be empty', { kind: 'bad' }); return; }
              p.name = v;
              RL.Save.markDirty();
              RL.Audio.sfx('unlock');
              UI.toast('You are ' + v, { kind: 'good', icon: 'users' });
              h.close();
              RL.Router.refresh();
            };
          }
        });
        return sheet;
      };

      root.querySelector('#export').onclick = () => {
        const code = RL.Save.export();
        const sheet = UI.sheet({
          title: 'Export save', sub: 'Keep this code somewhere safe.',
          body: '<textarea id="save-code" readonly style="width:100%;height:150px;padding:10px;border-radius:10px;border:1px solid #4a3a66;background:#150f20;color:var(--text);font-size:11px;resize:none">' + UI.esc(code) + '</textarea>',
          actions: '<button class="btn btn-primary btn-block" data-copy>Copy to clipboard</button>',
          onMount(el, h) {
            const ta = el.querySelector('#save-code');
            el.querySelector('[data-copy]').onclick = () => {
              try {
                ta.focus(); ta.select();
                if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code);
                else document.execCommand('copy');
                UI.toast('Save code copied', { kind: 'good', icon: 'check' });
              } catch (e) { UI.toast('Select the code and copy manually', { icon: 'info' }); }
            };
          }
        });
        return sheet;
      };

      root.querySelector('#import').onclick = () => {
        const sheet = UI.sheet({
          title: 'Import save', sub: 'This replaces your current profile.',
          body: '<textarea id="import-code" placeholder="Paste a save code or JSON" style="width:100%;height:120px;padding:10px;border-radius:10px;border:1px solid #4a3a66;background:#150f20;color:var(--text);font-size:11px;resize:none"></textarea>' +
            '<div class="tip" style="margin-top:8px">' + UI.icon('info') + '<span>Importing overwrites everything on this device. Export a backup first if you are unsure.</span></div>',
          actions: '<button class="btn btn-primary btn-block" data-do-import>Import and reload</button>',
          onMount(el, h) {
            el.querySelector('[data-do-import]').onclick = () => {
              const code = el.querySelector('#import-code').value;
              if (!code.trim()) { UI.toast('Paste a code first', { kind: 'bad' }); return; }
              try {
                RL.Save.import(code);
                RL.Audio.sfx('levelup');
                h.close();
                UI.toast('Save imported', { kind: 'good', icon: 'check' });
                RL.Router.reset('lobby');
              } catch (e) {
                RL.Audio.sfx('error');
                UI.toast(e.message || 'That code is not valid', { kind: 'bad' });
              }
            };
          }
        });
        return sheet;
      };

      root.querySelector('#reset').onclick = () => {
        UI.confirm({ title: 'Reset everything?', text: 'Every hero, item, cosmetic and coin will be erased. This cannot be undone.', ok: 'Erase my save', danger: true }).then((ok) => {
          if (!ok) return;
          RL.Save.reset();
          RL.Audio.sfx('defeat');
          UI.toast('A new wanderer wakes', { icon: 'flame' });
          RL.Router.reset('lobby');
        });
      };
    }
  };
})();
