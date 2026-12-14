/* Screen router */
(function () {
  'use strict';
  const RL = window.RL;

  const Router = (RL.Router = {
    stack: [],
    current: null,
    busy: false
  });

  function app() { return document.getElementById('app'); }

  Router.go = function (name, params) {
    if (!RL.Views[name]) { console.warn('Unknown view', name); return; }
    Router.stack.push({ name: name, params: params || {} });
    Router.render();
  };

  Router.replace = function (name, params) {
    if (!RL.Views[name]) return;
    Router.stack[Router.stack.length - 1] = { name: name, params: params || {} };
    Router.render();
  };

  Router.reset = function (name, params) {
    Router.stack = [{ name: name, params: params || {} }];
    Router.render();
  };

  Router.home = function () { Router.reset('lobby'); };

  Router.refresh = function () {
    Router.render(true);
  };

  Router.back = function () {
    if (RL.UI.closeTop()) return true;
    if (Router.stack.length <= 1) return false;
    const cur = Router.stack[Router.stack.length - 1];
    const view = RL.Views[cur.name];
    if (view && view.leave) { try { view.leave(cur.params); } catch (e) { console.error(e); } }
    Router.stack.pop();
    Router.render();
    return true;
  };

  Router.render = function (isRefresh) {
    const entry = Router.stack[Router.stack.length - 1];
    if (!entry) return;
    const view = RL.Views[entry.name];
    if (!view) return;
    if (!isRefresh && Router.current && Router.current.name !== entry.name) {
      const old = RL.Views[Router.current.name];
      if (old && old.leave) { try { old.leave(Router.current.params); } catch (e) { console.error(e); } }
    }
    const root = app();
    const html = view.render ? view.render(entry.params) : '';
    root.innerHTML = html;
    root.scrollTop = 0;
    Router.current = entry;
    if (view.mount) {
      try { view.mount(root, entry.params); } catch (e) { console.error('mount ' + entry.name, e); }
    }
    if (RL.UI && RL.UI.mountPortraits) RL.UI.mountPortraits(root);
    if (RL.UI && RL.UI.refreshWallet) RL.UI.refreshWallet();
    if (RL.Audio) RL.Audio.sfx('page');
  };

  Router.currentName = function () {
    const e = Router.stack[Router.stack.length - 1];
    return e ? e.name : null;
  };

  /* delegated navigation */
  document.addEventListener('click', function (e) {
    const back = e.target.closest('[data-back]');
    if (back) {
      e.preventDefault();
      RL.Audio.sfx('back');
      if (!Router.back()) Router.home();
      return;
    }
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      e.preventDefault();
      const name = nav.dataset.nav;
      const id = nav.dataset.id;
      const params = {};
      if (id) params.id = id;
      RL.Audio.sfx('tap');
      Router.go(name, params);
      return;
    }
    const home = e.target.closest('[data-home]');
    if (home) {
      e.preventDefault();
      Router.home();
    }
  });
})();
