(() => {
  const box = document.querySelector('#cookie-notice');
  const save = document.querySelector('#cookie-save');
  const dismiss = document.querySelector('#cookie-dismiss');
  const settings = document.querySelector('#cookie-settings');
  const key = 'ak_privacy_v1';
  if (!box || !save || !dismiss || !settings) return;

  // An in-flow notice cannot cover links, focused controls, or the mobile header.
  const intro = document.querySelector('#stage > .page.active');
  if (intro) intro.after(box);
  else document.querySelector('main')?.after(box);

  let remembered = false, reopened = false;
  try { remembered = localStorage.getItem(key) === 'remembered'; } catch {}
  box.hidden = remembered;

  function close(remember) {
    try {
      if (remember) localStorage.setItem(key, 'remembered');
      else localStorage.removeItem(key);
    } catch {}
    box.hidden = true;
    if (reopened) settings.focus();
    reopened = false;
  }
  save.addEventListener('click', () => close(true));
  dismiss.addEventListener('click', () => close(false));
  settings.addEventListener('click', () => {
    reopened = true;
    box.hidden = false;
    dismiss.focus();
    box.scrollIntoView({block: 'center', inline: 'nearest'});
  });
})();
