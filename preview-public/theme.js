(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'kirienko-color-theme';
  const buttonSelector = '.theme-toggle';
  const metaSelector = 'meta[name="theme-color"]';
  function preferred() {
    try { return localStorage.getItem(key) === 'light' ? 'light' : 'dark'; }
    catch { return 'dark'; }
  }
  function set(theme) {
    root.toggleAttribute('data-theme', theme === 'light');
    if (theme === 'light') root.dataset.theme = 'light';
    const meta = document.querySelector(metaSelector);
    if (meta) meta.content = theme === 'light' ? '#f0e3cb' : '#121210';
    document.querySelectorAll(buttonSelector).forEach(button => {
      button.setAttribute('aria-pressed', String(theme === 'light'));
      button.title = theme === 'light' ? 'Включить темную тему' : 'Включить светлую тему';
      button.hidden = false;
    });
  }
  set(preferred());
  document.addEventListener('DOMContentLoaded', () => {
    set(root.dataset.theme === 'light' ? 'light' : 'dark');
    document.querySelectorAll(buttonSelector).forEach(button => button.addEventListener('click', () => {
      const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(key, theme); } catch { /* This page can still switch. */ }
      set(theme);
    }));
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) set(preferred()); });
  window.addEventListener('pageshow', event => { if (event.persisted) set(preferred()); });
})();

(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let layer = null, midnightTimer;
  function isSnowSeason(date) {
    return (date.getMonth() === 11 && date.getDate() >= 15) ||
           (date.getMonth() === 0 && date.getDate() <= 25);
  }
  function syncSnow() {
    clearTimeout(midnightTimer);
    const now = new Date();
    if (document.hidden) {
      if (layer) layer.hidden = true;
      return;
    }
    if (motion.matches || !isSnowSeason(now)) {
      if (layer) { layer.remove(); layer = null; }
    } else {
      if (!layer) {
        layer = document.createElement('div');
        layer.className = 'seasonal-snow';
        layer.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 12; i++) {
          const flake = document.createElement('span');
          flake.textContent = i % 3 === 0 ? '❄' : '✦';
          layer.append(flake);
        }
        document.body.append(layer);
      }
      layer.hidden = false;
    }
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    midnightTimer = setTimeout(syncSnow, Math.max(100, nextMidnight - now + 100));
  }
  document.addEventListener('DOMContentLoaded', syncSnow, {once:true});
  document.addEventListener('visibilitychange', syncSnow);
  window.addEventListener('pageshow', syncSnow);
  if (motion.addEventListener) motion.addEventListener('change', syncSnow);
  else if (motion.addListener) motion.addListener(syncSnow);
})();
