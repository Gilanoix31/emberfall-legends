/* Shared interface components: icons, sheets, toasts, item cards */
(function () {
  'use strict';
  const RL = window.RL;
  const U = RL.U;
  const UI = (RL.UI = {});
  const esc = U.escape;

  /* ============================ ICONS ============================ */
  const ICONS = {
    flame: '<path d="M12 2c3.2 4.8 6 6.4 6 11a6 6 0 0 1-12 0c0-2.3 1.1-3.7 2.7-5.2.2 1.3.9 2.2 1.9 2.7C10.3 7 11 4.6 12 2Z"/><path d="M12 12.5c1.2 1.6 2 2.2 2 3.6a2 2 0 0 1-4 0c0-1.4.8-2 2-3.6Z" opacity=".55"/>',
    sword: '<path d="M14.7 3.3h6v6L9.2 20.8 3.2 14.8 14.7 3.3Z"/><path d="M5 19l-2 2M3.2 14.8l6 6"/>',
    dagger: '<path d="M12 2.5 16 9l-2.4 2.4L9.2 7 12 2.5Z"/><path d="M8 10l-4.5 4.5M6 16l2 2 2.5-2.5M4.5 19.5 7 17"/>',
    axe: '<path d="M4 20 16.5 7.5"/><path d="M13 4c3 0 6 1.5 7 4-2.5 1-4.5 3-5.5 5.5-2.5-1-4-4-4-7Z"/>',
    swords: '<path d="M3 3h4.5v4.5L19 19l-2 2L5.5 9.5H3V3Z"/><path d="M21 3h-4.5v4.5L8 16l2 2 9.5-9.5H21V3Z" opacity=".6"/>',
    shield: '<path d="M12 2.5 20 6v6.5c0 4.8-3.4 7.7-8 9.2-4.6-1.5-8-4.4-8-9.2V6l8-3.5Z"/><path d="M8.5 12l2.5 2.5 4.5-5" opacity=".7"/>',
    armor: '<path d="M8 3.5 12 5l4-1.5 3.5 4-2 2V21h-11V9.5l-2-2L8 3.5Z"/><path d="M12 5v16" opacity=".5"/>',
    helm: '<path d="M5 20v-7a7 7 0 0 1 14 0v7"/><path d="M5 13h14M9 7v6M15 7v6"/>',
    boots: '<path d="M7 3v9l-3 3v5h9v-5l-3-2V3H7Z"/><path d="M10 20h11v-5l-4-3"/>',
    ring: '<circle cx="12" cy="14" r="6"/><path d="M8.5 8 12 3l3.5 5"/>',
    amulet: '<path d="M5 3c0 6 3 9 7 9s7-3 7-9"/><path d="M12 12l3 4-3 4-3-4 3-4Z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    wind: '<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h15a3 3 0 1 1-3 3"/><path d="M3 16h6"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-9.5A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 3.1C19.5 15.4 12 20 12 20Z"/>',
    coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5" opacity=".5"/><path d="M12 8v8M9.5 10.5h4M10 13.5h4" opacity=".8"/>',
    gem: '<path d="M6 3h12l4 6-10 12L2 9l4-6Z"/><path d="M2 9h20M8 3l-1 6 5 12 5-12-1-6" opacity=".55"/>',
    essence: '<path d="M12 3c2 4 6 5.5 6 9a6 6 0 0 1-12 0c0-3.5 4-5 6-9Z"/><path d="M9.5 13.5a2.5 2.5 0 0 0 2.5 2.5" opacity=".6"/>',
    shard: '<path d="M12 2l4 5-2 14-5 1-3-13 6-7Z"/><path d="M12 2 10 14l4 7" opacity=".5"/>',
    key: '<circle cx="8" cy="8" r="4.5"/><path d="M11.5 11.5 20 20M17 17l2-2M14.5 14.5l2-2"/>',
    potion: '<path d="M9 3h6v4l3.5 6A5 5 0 0 1 14 20h-4a5 5 0 0 1-4.5-7L9 7V3Z"/><path d="M7.5 14h9" opacity=".6"/>',
    chest: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 9c0-3 4-5 9-5s9 2 9 5"/><path d="M10 9h4v5h-4z"/>',
    skull: '<path d="M12 2.5c5 0 8 3.3 8 7.8 0 2.6-1.2 4-2.5 5v3.2H6.5V15c-1.3-1-2.5-2.4-2.5-5 0-4.5 3-7.5 8-7.5Z"/><circle cx="9" cy="10" r="1.3" fill="currentColor"/><circle cx="15" cy="10" r="1.3" fill="currentColor"/><path d="M10 16v2.5M14 16v2.5"/>',
    dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/>',
    star: '<path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.4l6.5-.9L12 2.6Z"/>',
    crown: '<path d="M3 18 4.5 7l5 5L12 4l2.5 8 5-5L21 18H3Z"/><path d="M6 21h12" opacity=".6"/>',
    bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>',
    book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22V4.5Z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M8 6h8M8 10h6"/>',
    paw: '<ellipse cx="12" cy="15.5" rx="4.6" ry="4"/><ellipse cx="5.5" cy="10.5" rx="2" ry="2.6"/><ellipse cx="18.5" cy="10.5" rx="2" ry="2.6"/><ellipse cx="9.2" cy="6.4" rx="2" ry="2.5"/><ellipse cx="14.8" cy="6.4" rx="2" ry="2.5"/>',
    hourglass: '<path d="M6 2h12M6 22h12"/><path d="M7 2c0 5 5 6 5 10s-5 5-5 10M17 2c0 5-5 6-5 10s5 5 5 10"/>',
    map: '<path d="M3 6v15l6-3 6 3 6-3V3l-6 3-6-3-6 3Z"/><path d="M9 3v15M15 6v15" opacity=".5"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    back: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    bow: '<path d="M5 3c8 2 12 8 14 18"/><path d="M5 3l14 18"/><path d="M8 8h6M8 8v6" opacity=".7"/>',
    staff: '<path d="M6 21 15 6"/><circle cx="17" cy="6" r="4"/><path d="M17 2v1M21 6h-1M17 10v-1" opacity=".6"/>',
    sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
    frost: '<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17"/><path d="M12 6 9.5 3.5M12 6l2.5-2.5M12 18l-2.5 2.5M12 18l2.5 2.5" opacity=".6"/>',
    venom: '<path d="M12 2.5c3.4 4.8 6.5 7.2 6.5 10.7a6.5 6.5 0 0 1-13 0c0-3.5 3.1-5.9 6.5-10.7Z"/><circle cx="10" cy="13" r="1" fill="currentColor"/><circle cx="14" cy="13" r="1" fill="currentColor"/>',
    settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 5a3.5 3.5 0 0 1 0 6.8M17.5 14.2c2.4.5 4 2.5 4 5.3" opacity=".7"/>',
    trophy: '<path d="M7 3h10v5a5 5 0 0 1-10 0V3Z"/><path d="M7 5H4a3 3 0 0 0 3 3M17 5h3a3 3 0 0 1-3 3"/><path d="M12 13v4M8 21h8M9.5 17h5v4h-5z"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    play: '<path d="M7 4.5 20 12 7 19.5V4.5Z"/>',
    lock: '<rect x="4.5" y="10" width="15" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    sparkle: '<path d="M12 2.5 14 9l6.5 2-6.5 2-2 6.5-2-6.5L3.5 11 10 9l2-6.5Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r="1" fill="currentColor"/>',
    sound: '<path d="M4 9h3.5L13 4.5v15L7.5 15H4V9Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" opacity=".7"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    trash: '<path d="M4 6.5h16M9 6.5V3.5h6v3M6.5 6.5 8 21h8l1.5-14.5"/><path d="M10 10v7M14 10v7" opacity=".6"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    up: '<path d="M12 20V4M6 10l6-6 6 6"/>',
    down: '<path d="M12 4v16M6 14l6 6 6-6"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/>',
    bag: '<path d="M5 8h14l-1.5 13h-11L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
    arrowUpRight: '<path d="M6 18 18 6M9 6h9v9"/>',
    xp: '<path d="M12 2.5 15 9l7 1-5 5 1.2 7L12 18.6 5.8 22 7 15 2 10l7-1 3-6.5Z"/>',
    swordUp: '<path d="M13 3h5v5l-7 7-3-3 5-5Z"/><path d="M9 13l-5 5 2 2 5-5"/><path d="M14 17h7M17.5 13.5v7" opacity=".7"/>'
  };

  UI.icon = function (name, cls) {
    const body = ICONS[name] || ICONS.sparkle;
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  };

  /* ============================ SMALL HELPERS ============================ */
  UI.esc = esc;
  UI.h = function (html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  UI.el = (sel, root) => (root || document).querySelector(sel);

  UI.money = function (kind, amount) {
    const icon = { gold: 'coin', gems: 'gem', essence: 'essence', shards: 'shard', keys: 'key' }[kind] || 'coin';
    return '<span class="row nowrap" style="gap:4px">' + UI.icon(icon) + U.fmt(amount) + '</span>';
  };

  UI.price = function (cost) {
    const parts = [];
    if (cost.gold) parts.push('<span class="row nowrap">' + UI.icon('coin') + U.fmt(cost.gold) + '</span>');
    if (cost.gems) parts.push('<span class="row nowrap">' + UI.icon('gem') + U.fmt(cost.gems) + '</span>');
    if (cost.essence) parts.push('<span class="row nowrap">' + UI.icon('essence') + U.fmt(cost.essence) + '</span>');
    if (cost.shards) parts.push('<span class="row nowrap">' + UI.icon('shard') + U.fmt(cost.shards) + '</span>');
    return parts.join('');
  };

  UI.tabs = function (items, active, dataAttr) {
    return '<div class="tabs">' + items.map((t) =>
      '<button class="tab' + (t.id === active ? ' on' : '') + '" ' + (dataAttr || 'data-tab') + '="' + t.id + '">' + t.name + '</button>'
    ).join('') + '</div>';
  };

  UI.seg = function (items, active, dataAttr) {
    return '<div class="seg">' + items.map((t) =>
      '<button class="seg-btn' + (t.id === active ? ' on' : '') + '" ' + (dataAttr || 'data-seg') + '="' + t.id + '">' + (t.icon ? UI.icon(t.icon) : '') + t.name + '</button>'
    ).join('') + '</div>';
  };

  UI.bar = function (pct, cls, extra) {
    return '<div class="bar ' + (cls || '') + '" ' + (extra || '') + '><i style="width:' + Math.max(0, Math.min(100, pct * 100)).toFixed(1) + '%"></i></div>';
  };

  UI.empty = function (icon, text) {
    return '<div class="empty">' + UI.icon(icon || 'sparkle') + '<div>' + esc(text) + '</div></div>';
  };

  UI.stars = function (n, max) {
    max = max || 3;
    let s = '';
    for (let i = 0; i < max; i++) s += '<span class="' + (i < n ? '' : 'off') + '">★</span>';
    return '<span class="stars">' + s + '</span>';
  };

  UI.rarityTag = function (i) {
    return '<span class="' + RL.rarityClass(i) + ' rc" style="font-weight:800;font-size:10px;letter-spacing:.08em;text-transform:uppercase">' + RL.rarityName(i) + '</span>';
  };

  /* ============================ PORTRAITS ============================ */
  UI.creatureCanvas = function (type, color, accent, attrs) {
    return '<canvas data-creature="' + esc(type) + '" data-color="' + esc(color || '#2b2440') + '" data-accent="' + esc(accent || '#ffb35c') + '" ' + (attrs || '') + '></canvas>';
  };

  UI.heroCanvas = function (heroId, skin, attrs) {
    const h = RL.hero(heroId);
    const col = (skin && skin.color) || h.color;
    const acc = (skin && skin.accent) || h.accent;
    return UI.creatureCanvas(h.sprite, col, acc, attrs);
  };

  UI.mountPortraits = function (root) {
    if (!root) return;
    const list = root.querySelectorAll('canvas[data-creature]');
    for (const c of list) {
      try {
        RL.Render.portrait(c, c.dataset.creature, c.dataset.color, c.dataset.accent, 0, ['#3a2a4d', 'rgba(0,0,0,0)']);
      } catch (e) { /* canvas not visible yet */ }
    }
  };

  /* ============================ WALLET ============================ */
  UI.wallet = function () {
    const p = RL.Save.profile;
    if (!p) return '';
    return '<div class="currencies">' +
      '<span class="chip">' + UI.icon('coin') + '<span data-cur="gold">' + U.fmt(p.gold) + '</span></span>' +
      '<span class="chip">' + UI.icon('gem') + '<span data-cur="gems">' + U.fmt(p.gems) + '</span></span>' +
      '<span class="chip">' + UI.icon('essence') + '<span data-cur="essence">' + U.fmt(p.essence) + '</span></span>' +
      '<span class="chip">' + UI.icon('shard') + '<span data-cur="shards">' + U.fmt(p.shards) + '</span></span>' +
      '</div>';
  };

  UI.refreshWallet = function () {
    const p = RL.Save.profile;
    if (!p) return;
    document.querySelectorAll('[data-cur]').forEach((el) => {
      const k = el.dataset.cur;
      if (p[k] != null) el.textContent = U.fmt(p[k]);
    });
    document.querySelectorAll('[data-cur-full]').forEach((el) => {
      const k = el.dataset.curFull;
      if (p[k] != null) el.textContent = U.fmtFull(p[k]);
    });
  };

  UI.topbar = function (opts) {
    opts = opts || {};
    const brand = '<div class="brand">' +
      '<div class="brand-mark">' + UI.icon('flame') + '</div>' +
      '<div><div class="brand-name">' + esc(opts.title || 'EMBERFALL') + '</div>' +
      '<div class="brand-sub">' + esc(opts.sub || 'LEGENDS') + '</div></div></div>';
    return '<div class="topbar">' +
      (opts.back ? '<button class="btn btn-icon btn-ghost" data-back aria-label="Back">' + UI.icon('back') + '</button>' : brand) +
      (opts.back && opts.title ? '<div class="grow"><div class="brand-name" style="font-size:14px">' + esc(opts.title) + '</div></div>' : '<div class="grow"></div>') +
      UI.wallet();
  };

  /* ============================ TOASTS ============================ */
  let toastCount = 0;
  UI.toast = function (text, opts) {
    opts = opts || {};
    if (typeof text === 'object') { opts = text; text = opts.text; }
    const root = document.getElementById('toasts');
    if (!root) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (opts.kind || '');
    t.innerHTML = UI.icon(opts.icon || (opts.kind === 'bad' ? 'info' : opts.kind === 'gold' ? 'star' : 'check')) + '<span>' + esc(text) + '</span>';
    root.appendChild(t);
    toastCount++;
    setTimeout(() => { t.remove(); toastCount--; }, 2600);
    while (root.children.length > 4) root.firstElementChild.remove();
  };

  U.bus.on('toast', (o) => UI.toast(o));

  /* ============================ SHEETS ============================ */
  UI.sheets = [];

  UI.sheet = function (opts) {
    opts = opts || {};
    const root = document.getElementById('modal-root');
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || 'Panel') + '">' +
      '<div class="grabber"></div>' +
      '<div class="sheet-head"><div class="grow"><h3>' + (opts.title || '') + '</h3>' +
      (opts.sub ? '<div class="desc" style="margin-top:2px">' + opts.sub + '</div>' : '') + '</div>' +
      (opts.dismissible === false ? '' : '<button class="sheet-close" data-sheet-close aria-label="Close">' + UI.icon('close') + '</button>') +
      '</div>' +
      '<div class="sheet-body">' + (opts.body || '') + '</div>' +
      (opts.actions ? '<div class="sheet-actions">' + opts.actions + '</div>' : '') +
      '</div>';
    root.appendChild(wrap);
    const sheetEl = wrap.firstElementChild;
    document.body.style.overflow = 'hidden';
    let closed = false;
    const close = function () {
      if (closed) return;
      closed = true;
      UI.sheets = UI.sheets.filter((s) => s !== handle);
      wrap.remove();
      if (!UI.sheets.length) document.body.style.overflow = '';
      if (opts.onClose) { try { opts.onClose(); } catch (e) { console.error(e); } }
    };
    const handle = { el: sheetEl, wrap, body: sheetEl.querySelector('.sheet-body'), close, opts };
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap && opts.dismissible !== false) close();
    });
    sheetEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-sheet-close]')) close();
    });
    UI.sheets.push(handle);
    if (opts.onMount) { try { opts.onMount(sheetEl, handle); } catch (e) { console.error(e); } }
    return handle;
  };

  UI.closeTop = function () {
    const s = UI.sheets[UI.sheets.length - 1];
    if (s) { s.close(); return true; }
    return false;
  };

  UI.confirm = function (opts) {
    return new Promise((resolve) => {
      let settled = false;
      const done = (v) => { if (settled) return; settled = true; resolve(v); };
      const s = UI.sheet({
        title: opts.title || 'Confirm',
        body: '<div class="desc">' + (opts.text || '') + '</div>',
        dismissible: opts.dismissible !== false,
        actions: '<div class="row" style="gap:8px">' +
          '<button class="btn btn-ghost grow" data-confirm-no>Cancel</button>' +
          '<button class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + ' grow" data-confirm-yes>' + esc(opts.ok || 'Confirm') + '</button></div>',
        onMount(el, h) {
          el.querySelector('[data-confirm-no]').onclick = () => { done(false); h.close(); };
          el.querySelector('[data-confirm-yes]').onclick = () => { done(true); h.close(); };
        },
        onClose() { done(false); }
      });
      return s;
    });
  };

  /* ============================ ITEM CARDS ============================ */
  UI.itemCard = function (item, o) {
    if (!item) return '';
    o = o || {};
    const p = RL.Save.profile;
    const rcls = RL.rarityClass(item.rarity);
    const sub = RL.Items.slotName(item.slot) + ' · Lv ' + item.lvl;
    let delta = '';
    if (o.compare && o.compare.uid !== item.uid) {
      const d = RL.Items.power(item) - RL.Items.power(o.compare);
      if (d > 0) delta = '<span class="up" style="color:var(--ok);font-size:10px">+' + d + '</span>';
      else if (d < 0) delta = '<span class="up" style="color:var(--danger);font-size:10px">' + d + '</span>';
    }
    const equipped = p && p.gear[item.slot] && p.gear[item.slot].uid === item.uid;
    return '<button class="item-card card-rarity ' + rcls + '" data-item="' + esc(item.uid) + '">' +
      '<div class="item-icon">' + UI.icon(RL.Items.slot(item.slot).icon) + '</div>' +
      '<div class="item-info">' +
        '<div class="item-name">' + esc(item.name) + '</div>' +
        '<div class="item-sub"><span>' + sub + '</span>' +
          (item.plus ? '<span class="item-tag on">+' + item.plus + '</span>' : '') +
          (equipped ? '<span class="item-tag on">Equipped</span>' : '') +
          (item.locked ? '<span class="item-tag">' + UI.icon('lock') + '</span>' : '') +
        '</div>' +
        (o.affix && item.affixes && item.affixes.length ? '<div class="item-affix">' + esc(UI.affixLine(item, 0)) + '</div>' : '') +
      '</div>' +
      '<div class="item-right"><div class="item-power">' + RL.Items.power(item) + ' ' + delta + '</div>' +
        '<div class="item-affix">' + RL.rarityName(item.rarity) + '</div></div>' +
      '</button>';
  };

  UI.affixLine = function (item, idx) {
    const a = item.affixes[idx];
    if (!a) return '';
    return U.statText(a.k, a.v);
  };

  UI.statRows = function (stats, compare) {
    const keys = Object.keys(stats);
    if (!keys.length) return '';
    return '<div class="stat-grid">' + keys.map((k) => {
      const label = U.STAT_LABEL[k] || k;
      const v = RL.Items.isPct(k) ? U.pct(stats[k], 1) : Math.round(stats[k]);
      let delta = '';
      if (compare && compare[k] != null) {
        const d = stats[k] - compare[k];
        if (Math.abs(d) > 1e-9) {
          const ds = RL.Items.isPct(k) ? U.pct(Math.abs(d), 1) : Math.round(Math.abs(d));
          delta = ' <span class="' + (d > 0 ? 'up' : '') + '" style="' + (d < 0 ? 'color:var(--danger)' : '') + '">' + (d > 0 ? '+' : '−') + ds + '</span>';
        }
      }
      return '<div class="stat-line"><span>' + label + '</span><b>' + v + delta + '</b></div>';
    }).join('') + '</div>';
  };

  /* full item sheet with actions */
  UI.itemSheet = function (item, opts) {
    opts = opts || {};
    const p = RL.Save.profile;
    const rcls = RL.rarityClass(item.rarity);
    const inInv = p.inventory.indexOf(item) >= 0;
    const equipped = p.gear[item.slot] === item || (p.gear[item.slot] && p.gear[item.slot].uid === item.uid);
    const cur = p.gear[item.slot];
    const cmp = equipped || !cur ? null : RL.Items.totalStats(cur);
    let body = '';
    body += '<div class="gear-head"><div class="item-icon lg ' + rcls + '">' + UI.icon(RL.Items.slot(item.slot).icon) + '</div>' +
      '<div class="grow"><h3>' + esc(item.name) + '</h3>' +
      '<div class="desc">' + RL.rarityName(item.rarity) + ' ' + RL.Items.slotName(item.slot) + ' · Level ' + item.lvl +
      (item.plus ? ' · Upgrade +' + item.plus : '') + '</div>' +
      '<div class="row" style="margin-top:5px"><span class="badge">Power ' + RL.Items.power(item) + '</span>' +
      (equipped ? '<span class="badge new">Equipped</span>' : '') + '</div></div></div>';
    body += '<div class="panel"><div class="panel-head"><h3>Stats</h3></div><div class="panel-body">' +
      UI.statRows(RL.Items.totalStats(item), cmp) + '</div></div>';
    if (item.affixes && item.affixes.length) {
      body += '<div class="affix-list">' + item.affixes.map((a) =>
        '<div class="affix"><span>' + esc((U.STAT_LABEL[a.k] || a.k)) + '</span><b>' + U.statText(a.k, a.v).replace('+', '') + '</b></div>'
      ).join('') + '</div>';
    }
    const up = RL.Items.upgradeCost(item);
    const rf = RL.Items.reforgeCost(item);
    const sv = RL.Items.salvage(item);
    body += '<div class="tip" style="margin-top:10px">' + UI.icon('info') +
      '<span>Sell value: ' + sv.essence + ' Essence · ' + U.fmt(sv.gold) + ' Gold. Upgrading costs Gold and Essence; reforging rolls new affixes.</span></div>';
    const actions = [];
    if (equipped) {
      actions.push('<button class="btn btn-ghost grow" data-act="unequip">Unequip</button>');
    } else if (inInv) {
      actions.push('<button class="btn btn-primary grow" data-act="equip">Equip</button>');
    }
    actions.push('<button class="btn btn-ghost grow" data-act="upgrade">Upgrade<div class="sub">' + UI.price(up) + '</div></button>');
    actions.push('<button class="btn btn-ghost grow" data-act="reforge">Reforge<div class="sub">' + UI.price(rf) + '</div></button>');
    if (inInv && !item.locked) actions.push('<button class="btn btn-danger grow" data-act="salvage">Salvage</button>');
    if (inInv) actions.push('<button class="btn btn-ghost btn-icon" data-act="lock" aria-label="Lock">' + UI.icon(item.locked ? 'lock' : 'check') + '</button>');

    const sheet = UI.sheet({
      title: RL.Items.slotName(item.slot),
      sub: RL.rarityName(item.rarity) + ' · Power ' + RL.Items.power(item),
      body: body,
      actions: '<div class="row wrap" style="gap:8px">' + actions.join('') + '</div>',
      onMount(el, h) {
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-act]');
          if (!b) return;
          const act = b.dataset.act;
          if (act === 'equip') {
            RL.Profile.equip(p, item);
            RL.Audio.sfx('equip');
            UI.toast('Equipped ' + item.name, { kind: 'good', icon: 'armor' });
            h.close();
            if (opts.onChanged) opts.onChanged();
          } else if (act === 'unequip') {
            RL.Profile.unequip(p, item.slot);
            h.close();
            if (opts.onChanged) opts.onChanged();
          } else if (act === 'upgrade') {
            const r = RL.Profile.upgradeItem(p, item);
            if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason || 'Cannot upgrade', { kind: 'bad' }); return; }
            RL.Audio.sfx('levelup');
            UI.toast(item.name + ' upgraded to +' + item.plus, { kind: 'gold', icon: 'up' });
            UI.refreshWallet();
            h.close();
            if (opts.onChanged) opts.onChanged();
          } else if (act === 'reforge') {
            const r = RL.Profile.reforgeItem(p, U.rng, item);
            if (!r.ok) { RL.Audio.sfx('error'); UI.toast(r.reason || 'Cannot reforge', { kind: 'bad' }); return; }
            RL.Audio.sfx('loot', item.rarity);
            UI.toast('Reforged ' + item.name, { kind: 'good', icon: 'refresh' });
            UI.refreshWallet();
            h.close();
            if (opts.onChanged) opts.onChanged();
          } else if (act === 'salvage') {
            const sv2 = RL.Profile.salvageItem(p, item);
            if (!sv2) { UI.toast('Cannot salvage', { kind: 'bad' }); return; }
            RL.Audio.sfx('coin');
            UI.toast('Salvaged for ' + sv2.essence + ' Essence', { kind: 'gold', icon: 'essence' });
            UI.refreshWallet();
            h.close();
            if (opts.onChanged) opts.onChanged();
          } else if (act === 'lock') {
            item.locked = !item.locked;
            RL.Save.markDirty();
            UI.toast(item.locked ? 'Item locked' : 'Item unlocked', { icon: 'lock' });
            h.close();
            if (opts.onChanged) opts.onChanged();
          }
        });
      }
    });
    return sheet;
  };

  /* ============================ LOOT REVEAL ============================ */
  UI.reveal = function (opts) {
    opts = opts || {};
    const items = opts.items || [];
    let body = '';
    const cur = [];
    if (opts.gold) cur.push(['coin', U.fmt(opts.gold) + ' Gold']);
    if (opts.gems) cur.push(['gem', U.fmt(opts.gems) + ' Gems']);
    if (opts.essence) cur.push(['essence', U.fmt(opts.essence) + ' Essence']);
    if (opts.shards) cur.push(['shard', U.fmt(opts.shards) + ' Shards']);
    if (cur.length) {
      body += '<div class="row wrap" style="gap:8px;margin-bottom:10px">' + cur.map((c) =>
        '<span class="badge" style="font-size:12px;padding:5px 9px">' + UI.icon(c[0]) + ' ' + c[1] + '</span>'
      ).join('') + '</div>';
    }
    if (opts.text) body += '<div class="desc" style="margin-bottom:10px">' + opts.text + '</div>';
    if (items.length) body += '<div class="reveal-wrap">' + items.map((it, i) =>
      '<div class="reveal-card ' + RL.rarityClass(it.rarity) + '" style="animation-delay:' + (i * 60) + 'ms">' +
        '<div class="burst"></div>' +
        '<div class="item-icon lg">' + UI.icon(RL.Items.slot(it.slot).icon) + '</div>' +
        '<div class="grow"><div class="item-name" style="font-size:14px">' + esc(it.name) + '</div>' +
        '<div class="desc">' + RL.rarityName(it.rarity) + ' · ' + RL.Items.slotName(it.slot) + ' · Lv ' + it.lvl + '</div>' +
        '<div class="item-power" style="margin-top:3px">Power ' + RL.Items.power(it) + '</div></div>' +
      '</div>'
    ).join('') + '</div>';
    if (!items.length && !cur.length && !opts.text) body += UI.empty('sparkle', 'Nothing found.');
    return UI.sheet({
      title: opts.title || 'Rewards',
      sub: opts.sub,
      body: body,
      dismissible: opts.dismissible !== false,
      actions: '<button class="btn btn-primary btn-block" data-sheet-close>' + esc(opts.button || 'Continue') + '</button>',
      onMount(el) {
        let best = -1;
        items.forEach((it) => { if (it.rarity > best) best = it.rarity; });
        if (best >= 0) setTimeout(() => RL.Audio.sfx('loot', best), 120);
        if (opts.gold || opts.gems) setTimeout(() => RL.Audio.sfx('coin'), 260);
      }
    });
  };
})();
