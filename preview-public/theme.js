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
