/* Emberfall Legends — canvas rendering helpers */
(function () {
  'use strict';
  const RL = window.RL;

  const R = (RL.Render = {});

  R.dpr = () => Math.min(window.devicePixelRatio || 1, 2);

  R.fit = function (canvas) {
    const dpr = R.dpr();
    const w = canvas.clientWidth || canvas.width / dpr;
    const h = canvas.clientHeight || canvas.height / dpr;
    const W = Math.max(1, Math.floor(w * dpr));
    const H = Math.max(1, Math.floor(h * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, dpr };
  };

  R.roundRect = function (ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  R.text = function (ctx, str, x, y, opt) {
    opt = opt || {};
    ctx.save();
    ctx.font = (opt.weight || 600) + ' ' + (opt.size || 12) + 'px ' + (opt.font || '"Roboto", system-ui, sans-serif');
    ctx.textAlign = opt.align || 'left';
    ctx.textBaseline = opt.baseline || 'alphabetic';
    if (opt.shadow) { ctx.shadowColor = opt.shadow; ctx.shadowBlur = opt.blur || 6; }
    ctx.fillStyle = opt.color || '#fff';
    ctx.fillText(str, x, y);
    ctx.restore();
  };

  /* ---------------- ambient embers background ---------------- */
  const BG = (R.BG = { canvas: null, ctx: null, w: 0, h: 0, parts: [], running: false, t: 0, last: 0, glow: null });

  BG.init = function (canvas) {
    BG.canvas = canvas;
    BG.ctx = canvas.getContext('2d');
    BG.resize();
    window.addEventListener('resize', BG.resize);
    const rng = new RL.U.Rng(0x1234abcd);
    BG.parts = [];
    for (let i = 0; i < 34; i++) {
      BG.parts.push({
        x: rng.next(), y: rng.next(), r: rng.range(0.6, 2.4),
        vy: rng.range(0.004, 0.018), vx: rng.range(-0.004, 0.004),
        a: rng.range(0.15, 0.6), hue: rng.chance(0.7) ? 22 : 268, ph: rng.range(0, 6.28)
      });
    }
    BG.running = true;
    BG.last = 0;
    requestAnimationFrame(BG.frame);
  };

  BG.resize = function () {
    if (!BG.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    BG.w = BG.canvas.clientWidth || window.innerWidth;
    BG.h = BG.canvas.clientHeight || window.innerHeight;
    BG.canvas.width = Math.floor(BG.w * dpr);
    BG.canvas.height = Math.floor(BG.h * dpr);
    BG.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  BG.frame = function (t) {
    if (!BG.running) return;
    requestAnimationFrame(BG.frame);
    if (document.hidden) return;
    if (t - BG.last < 1000 / 30) return;
    const dt = Math.min(0.06, (t - BG.last) / 1000 || 0.016);
    BG.last = t;
    BG.t += dt;
    const ctx = BG.ctx, w = BG.w, h = BG.h;
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    // large slow aura
    const g = ctx.createRadialGradient(w * 0.5, h * 0.12, 0, w * 0.5, h * 0.12, Math.max(w, h) * 0.7);
    g.addColorStop(0, 'rgba(120,64,190,0.10)');
    g.addColorStop(0.5, 'rgba(60,30,100,0.035)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const g2 = ctx.createRadialGradient(w * 0.5, h * 1.05, 0, w * 0.5, h * 1.05, w * 0.8);
    g2.addColorStop(0, 'rgba(255,110,50,0.06)');
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < BG.parts.length; i++) {
      const p = BG.parts[i];
      p.y -= p.vy * dt * 60 / 60;
      p.x += (p.vx + Math.sin(BG.t * 0.5 + p.ph) * 0.00025) * dt * 60 / 60;
      if (p.y < -0.03) { p.y = 1.03; p.x = Math.random(); }
      if (p.x < -0.03) p.x = 1.03; else if (p.x > 1.03) p.x = -0.03;
      const px = p.x * w, py = p.y * h;
      const rad = p.r * 3.2;
      const alpha = p.a * (0.65 + 0.35 * Math.sin(BG.t * 1.6 + p.ph));
      ctx.beginPath();
      ctx.fillStyle = p.hue === 22 ? 'rgba(255,140,70,' + alpha.toFixed(3) + ')' : 'rgba(168,120,255,' + (alpha * 0.75).toFixed(3) + ')';
      ctx.arc(px, py, rad, 0, 6.2832);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = p.hue === 22 ? 'rgba(255,220,160,' + (alpha * 0.5).toFixed(3) + ')' : 'rgba(230,210,255,' + (alpha * 0.4).toFixed(3) + ')';
      ctx.arc(px, py, rad * 0.38, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  /* ---------------- procedural characters ---------------- */
  const CREATURES = {};

  function rim(ctx, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 1.5;
    ctx.stroke();
  }

  // draw a stylized silhouette humanoid.
  R.creature = function (ctx, type, x, y, s, color, accent, t, facing) {
    // s = height scale unit (e.g. 1 = 100px tall)
    const C = color || '#241a36';
    const A = accent || '#ff9a54';
    const dir = facing === -1 ? -1 : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * s, s);
    const tt = t || 0;
    const bob = Math.sin(tt * 2.2) * 1.2;

    const glowEyes = (ex, ey, r) => {
      ctx.save();
      ctx.shadowColor = A; ctx.shadowBlur = 8;
      ctx.fillStyle = A;
      ctx.beginPath(); ctx.arc(ex, ey, r || 1.6, 0, 6.2832); ctx.fill();
      ctx.restore();
    };

    const cape = (w, h, col) => {
      ctx.beginPath();
      ctx.moveTo(-w, -h * 0.55);
      ctx.quadraticCurveTo(-w * 1.5, h * 0.1, -w * 0.8, h * 0.75);
      ctx.quadraticCurveTo(0, h * 0.55, w * 0.8, h * 0.75);
      ctx.quadraticCurveTo(w * 1.5, h * 0.1, w, -h * 0.55);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };

    const humanoid = (opt) => {
      opt = opt || {};
      const tall = opt.tall || 1;
      // cape behind
      cape(13, 44 * tall, opt.cape || 'rgba(30,20,48,0.9)');
      // legs
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.moveTo(-7, -2); ctx.lineTo(-3.5, -2); ctx.lineTo(-4, 24); ctx.lineTo(-9, 24); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(3.5, -2); ctx.lineTo(7, -2); ctx.lineTo(9, 24); ctx.lineTo(4, 24); ctx.closePath(); ctx.fill();
      // boots
      ctx.fillStyle = opt.boots || '#161020';
      ctx.fillRect(-10, 21, 8, 4); ctx.fillRect(3, 21, 8, 4);
      // torso
      ctx.beginPath();
      ctx.moveTo(-9, -30 * tall + bob); ctx.lineTo(9, -30 * tall + bob);
      ctx.lineTo(8, -4); ctx.lineTo(-8, -4); ctx.closePath();
      ctx.fillStyle = C; ctx.fill(); rim(ctx, 'rgba(255,255,255,.10)', 1);
      // belt
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(-8, -8, 16, 2.5);
      // shoulders
      ctx.fillStyle = opt.pauldron || C;
      ctx.beginPath(); ctx.ellipse(-10, -28, 5.5, 4.2, -0.3, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(10, -28, 5.5, 4.2, 0.3, 0, 6.2832); ctx.fill();
      rim(ctx, 'rgba(255,255,255,.12)', 1);
      // head
      ctx.beginPath(); ctx.arc(0, -40 * tall + bob, 8.4, 0, 6.2832);
      ctx.fillStyle = opt.head || C; ctx.fill(); rim(ctx, 'rgba(255,255,255,.16)', 1.2);
      // hood / helm
      if (opt.hood) {
        ctx.beginPath();
        ctx.arc(0, -40 * tall + bob, 9.6, Math.PI * 0.95, Math.PI * 2.05);
        ctx.quadraticCurveTo(3, -47, 0, -45);
        ctx.fillStyle = opt.hood; ctx.fill();
      }
      if (opt.horns) {
        ctx.strokeStyle = opt.horns; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-7, -46); ctx.quadraticCurveTo(-13, -55, -9, -59); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(7, -46); ctx.quadraticCurveTo(13, -55, 9, -59); ctx.stroke();
      }
      if (opt.crown) {
        ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(-6, -47); ctx.lineTo(-6, -52); ctx.lineTo(-2, -48.5); ctx.lineTo(0, -53); ctx.lineTo(2, -48.5); ctx.lineTo(6, -52); ctx.lineTo(6, -47);
        ctx.stroke();
      }
      // eyes
      glowEyes(-3, -41 * tall + bob, 1.5);
      glowEyes(3, -41 * tall + bob, 1.5);
      // weapon arm
      const wp = opt.weapon || 'sword';
      ctx.save();
      ctx.translate(11, -22 + bob);
      ctx.rotate(-0.16 + Math.sin(tt * 1.7) * 0.03);
      ctx.strokeStyle = opt.weaponColor || accent;
      ctx.fillStyle = opt.weaponColor || accent;
      ctx.lineCap = 'round';
      if (wp === 'sword') {
        ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.stroke();
        ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(4, -8); ctx.stroke();
        ctx.globalAlpha = 0.5; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -38); ctx.stroke();
      } else if (wp === 'axe') {
        ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -34); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -30); ctx.quadraticCurveTo(16, -38, 13, -18); ctx.quadraticCurveTo(6, -21, 0, -20); ctx.fill();
      } else if (wp === 'staff') {
        ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -40); ctx.stroke();
        ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(0, -43, 4.4, 0, 6.2832); ctx.fillStyle = accent; ctx.fill(); ctx.restore();
      } else if (wp === 'dagger') {
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -20); ctx.stroke();
      } else if (wp === 'bow') {
        ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(2, -18, 16, -1.35, 1.35); ctx.stroke();
        ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(5.2, -33); ctx.lineTo(5.2, -3); ctx.stroke();
      } else if (wp === 'claw') {
        ctx.lineWidth = 1.8;
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 4, 0); ctx.quadraticCurveTo(i * 7, -12, i * 4, -20); ctx.stroke(); }
      } else if (wp === 'mace') {
        ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -30); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -35, 6, 0, 6.2832); ctx.fill();
      }
      ctx.restore();
      // shield arm
      if (opt.shield) {
        ctx.save(); ctx.translate(-12, -20 + bob); ctx.rotate(-0.12);
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(-10, -8, -8, 4); ctx.quadraticCurveTo(0, 13, 8, 4); ctx.quadraticCurveTo(10, -8, 0, -10);
        ctx.fillStyle = opt.shieldColor || '#2b2038'; ctx.fill(); rim(ctx, accent, 1.4);
        ctx.restore();
      }
    };

    const beast = (opt) => {
      opt = opt || {};
      // four legged silhouette
      ctx.fillStyle = C;
      ctx.beginPath();
      ctx.ellipse(0, -16, 22, 11, 0, 0, 6.2832);
      ctx.fill();
      // neck + head
      ctx.beginPath();
      ctx.moveTo(14, -20); ctx.quadraticCurveTo(26, -30, 28, -34);
      ctx.lineTo(34, -30); ctx.quadraticCurveTo(30, -22, 20, -12); ctx.closePath(); ctx.fill();
      // ears/horns
      ctx.beginPath(); ctx.moveTo(24, -36); ctx.lineTo(22, -44); ctx.lineTo(29, -38); ctx.closePath(); ctx.fill();
      // snout
      ctx.beginPath(); ctx.ellipse(33, -30, 5, 3.4, 0.1, 0, 6.2832); ctx.fill();
      // legs
      ctx.lineWidth = 3.4; ctx.strokeStyle = C; ctx.lineCap = 'round';
      [-14, -6, 6, 14].forEach((lx, i) => {
        ctx.beginPath(); ctx.moveTo(lx, -10); ctx.lineTo(lx + (i % 2 ? 2 : -2) + Math.sin(tt * 3 + i) * 1.2, 2); ctx.stroke();
      });
      // tail
      ctx.beginPath(); ctx.moveTo(-20, -20); ctx.quadraticCurveTo(-32, -26 + Math.sin(tt * 2) * 3, -30, -34); ctx.stroke();
      // eyes
      glowEyes(30, -32, 1.7);
      if (opt.spikes) {
        ctx.beginPath();
        for (let i = 0; i < 4; i++) { ctx.moveTo(-10 + i * 8, -26); ctx.lineTo(-6 + i * 8, -34); ctx.lineTo(-2 + i * 8, -26); }
        ctx.fillStyle = accent; ctx.globalAlpha = 0.7; ctx.fill(); ctx.globalAlpha = 1;
      }
      rim(ctx, 'rgba(255,255,255,.08)', 1);
    };

    const slime = () => {
      const sq = 1 + Math.sin(tt * 3.1) * 0.05;
      ctx.beginPath();
      ctx.ellipse(0, -16 * sq, 18 / sq, 18 * sq, 0, 0, 6.2832);
      ctx.fillStyle = C; ctx.fill();
      ctx.beginPath(); ctx.ellipse(-5, -26, 5, 3, -0.4, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
      glowEyes(-6, -19, 2); glowEyes(4, -19, 2);
      rim(ctx, 'rgba(255,255,255,.1)', 1);
    };

    const wraith = () => {
      const fl = Math.sin(tt * 2) * 3;
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.quadraticCurveTo(16, -36, 13, -14 + fl);
      ctx.quadraticCurveTo(7, -4, 0, -10);
      ctx.quadraticCurveTo(-7, -4, -13, -14 + fl);
      ctx.quadraticCurveTo(-16, -36, 0, -44);
      ctx.fillStyle = C; ctx.fill();
      rim(ctx, 'rgba(255,255,255,.12)', 1);
      glowEyes(-3.4, -36, 1.8); glowEyes(3.4, -36, 1.8);
      // hands
      ctx.strokeStyle = C; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(9, -22); ctx.lineTo(17, -16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, -22); ctx.lineTo(-17, -16); ctx.stroke();
    };

    const golem = () => {
      ctx.fillStyle = C;
      ctx.beginPath(); R.roundRect(ctx, -16, -40, 32, 34, 6); ctx.fill();
      R.roundRect(ctx, -10, -52, 20, 14, 5); ctx.fill();
      // arms
      R.roundRect(ctx, -26, -38, 9, 28, 3); ctx.fill();
      R.roundRect(ctx, 17, -38, 9, 28, 3); ctx.fill();
      R.roundRect(ctx, -14, -8, 11, 20, 3); ctx.fill();
      R.roundRect(ctx, 3, -8, 11, 20, 3); ctx.fill();
      rim(ctx, 'rgba(255,255,255,.1)', 1);
      glowEyes(-4, -46, 1.8); glowEyes(4, -46, 1.8);
      ctx.strokeStyle = accent; ctx.globalAlpha = 0.5; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-9, -30); ctx.lineTo(-4, -22); ctx.lineTo(-10, -14); ctx.stroke(); ctx.globalAlpha = 1;
    };

    const dragon = () => {
      const fl = Math.sin(tt * 2.4) * 4;
      ctx.fillStyle = C;
      // wings
      ctx.beginPath();
      ctx.moveTo(-4, -30); ctx.quadraticCurveTo(-38, -48 + fl, -28, -6); ctx.quadraticCurveTo(-16, -14, -4, -18); ctx.closePath(); ctx.fillStyle = 'rgba(40,24,48,.92)'; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, -30); ctx.quadraticCurveTo(40, -48 - fl, 30, -6); ctx.quadraticCurveTo(18, -14, 6, -18); ctx.closePath(); ctx.fill();
      // body
      ctx.beginPath(); ctx.ellipse(0, -16, 15, 18, 0, 0, 6.2832); ctx.fillStyle = C; ctx.fill();
      // neck + head
      ctx.beginPath(); ctx.moveTo(4, -30); ctx.quadraticCurveTo(12, -48, 6, -54); ctx.lineTo(14, -58); ctx.quadraticCurveTo(20, -46, 12, -28); ctx.closePath(); ctx.fill();
      // snout
      ctx.beginPath(); ctx.moveTo(14, -56); ctx.lineTo(26, -52); ctx.lineTo(16, -48); ctx.closePath(); ctx.fill();
      // horns
      ctx.strokeStyle = accent; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(10, -58); ctx.quadraticCurveTo(8, -66, 13, -66); ctx.stroke();
      glowEyes(16, -54, 1.8);
      // claws
      ctx.strokeStyle = C; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(-12, 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(10, 5); ctx.stroke();
      // belly
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.beginPath(); ctx.ellipse(0, -13, 8, 12, 0, 0, 6.2832); ctx.fill();
    };

    if (type === 'beast') beast({ spikes: true, cape: 'rgba(28,18,40,.9)' });
    else if (type === 'slime') slime();
    else if (type === 'wraith') wraith();
    else if (type === 'golem') golem();
    else if (type === 'dragon') dragon();
    else if (type === 'bat') {
      const fl = Math.sin(tt * 7) * 6;
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(-30, -36 + fl, -26, -8); ctx.quadraticCurveTo(-12, -16, 0, -14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(30, -36 - fl, 26, -8); ctx.quadraticCurveTo(12, -16, 0, -14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -18, 7, 10, 0, 0, 6.2832); ctx.fill();
      glowEyes(-2.6, -21, 1.5); glowEyes(2.6, -21, 1.5);
    } else if (type === 'knight') humanoid({ tall: 1, weapon: 'sword', shield: true, hood: 'rgba(22,15,32,.95)', horns: null, crown: false, helmet: true });
    else if (type === 'mage') humanoid({ tall: 1.02, weapon: 'staff', hood: 'rgba(26,16,44,.95)', cape: 'rgba(46,26,74,.9)' });
    else if (type === 'rogue') humanoid({ tall: 0.95, weapon: 'dagger', hood: 'rgba(18,14,28,.95)', cape: 'rgba(24,18,36,.9)' });
    else if (type === 'priest') humanoid({ tall: 1, weapon: 'staff', hood: 'rgba(230,220,255,.22)', cape: 'rgba(240,230,255,.14)' });
    else if (type === 'berserker') humanoid({ tall: 1.05, weapon: 'axe', horns: '#3b2a52', cape: 'rgba(48,20,30,.9)' });
    else if (type === 'ranger') humanoid({ tall: 0.97, weapon: 'bow', hood: 'rgba(20,28,26,.95)', cape: 'rgba(24,34,30,.9)' });
    else if (type === 'boss') humanoid({ tall: 1.18, weapon: 'mace', horns: accent, crown: true, cape: 'rgba(50,16,42,.92)', pauldron: '#241a36' });
    else if (type === 'skull') humanoid({ tall: 1, weapon: 'sword', head: '#e8e2d8', hood: 'rgba(20,16,26,.9)', cape: 'rgba(30,26,34,.9)' });
    else humanoid({ tall: 1, weapon: 'sword' });

    ctx.restore();
  };

  /* ---------------- sprites cache for portrait cards ---------------- */
  R.portrait = function (canvas, type, color, accent, t, bg) {
    const f = R.fit(canvas);
    const { ctx, w, h } = f;
    ctx.clearRect(0, 0, w, h);
    if (bg) {
      const g = ctx.createRadialGradient(w * 0.5, h * 0.42, 2, w * 0.5, h * 0.5, w * 0.7);
      g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1] || 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    const s = Math.min(w, h) / 74;
    R.creature(ctx, type, w / 2, h * 0.78, s, color, accent, t || 0, 1);
  };

  /* ---------------- loot burst particles ---------------- */
  function Burst(max) {
    this.max = max || 120;
    this.n = 0;
    this.x = new Float32Array(this.max); this.y = new Float32Array(this.max);
    this.vx = new Float32Array(this.max); this.vy = new Float32Array(this.max);
    this.life = new Float32Array(this.max); this.ttl = new Float32Array(this.max);
    this.size = new Float32Array(this.max); this.col = new Array(this.max);
  }
  Burst.prototype.spawn = function (x, y, count, color, speed, size, ttl) {
    for (let i = 0; i < count; i++) {
      const k = this.n < this.max ? this.n++ : Math.floor(Math.random() * this.max);
      const a = Math.random() * 6.2832, v = (speed || 90) * (0.35 + Math.random());
      this.x[k] = x; this.y[k] = y;
      this.vx[k] = Math.cos(a) * v; this.vy[k] = Math.sin(a) * v - 30;
      this.life[k] = 0; this.ttl[k] = (ttl || 0.7) * (0.6 + Math.random() * 0.7);
      this.size[k] = (size || 2.4) * (0.6 + Math.random());
      this.col[k] = color;
    }
  };
  Burst.prototype.update = function (dt, gravity) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] >= this.ttl[i]) continue;
      this.life[i] += dt;
      this.vy[i] += (gravity == null ? 260 : gravity) * dt;
      this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt;
      this.vx[i] *= 1 - dt * 1.4;
    }
  };
  Burst.prototype.draw = function (ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.n; i++) {
      const p = this.life[i] / this.ttl[i];
      if (p >= 1) continue;
      const a = 1 - p;
      ctx.globalAlpha = a;
      ctx.fillStyle = this.col[i];
      ctx.beginPath();
      ctx.arc(this.x[i], this.y[i], this.size[i] * (1 + p * 0.4), 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();
  };
  R.Burst = Burst;

  R.tileIconPaths = {};
})();
