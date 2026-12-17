(()=> {
  'use strict';
  const dialog = document.getElementById('request-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const titles = Object.freeze({
    performance: 'Пригласить артиста',
    composition: 'Заказать композицию',
    press: 'Запросить материалы для СМИ',
    other: 'Обсудить сотрудничество'
  });
  let opener = null;
  document.getElementById('request-preview')?.addEventListener('submit', event => event.preventDefault());
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-request], a[href="#cooperation"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (dialog.open) return;
    const kind = Object.hasOwn(titles, link.dataset.request) ? link.dataset.request : 'other';
    opener = link;
    dialog.querySelector('#request-kind').value = kind;
    dialog.querySelector('#request-title').textContent = titles[kind];
    document.querySelectorAll('.ambient-video').forEach(video => video.pause());
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('.request-close').focus({preventScroll:true});
  }, true);
  dialog.querySelector('.request-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if(event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if(event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    opener?.focus({preventScroll:true});
    opener = null;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      document.querySelectorAll('.page.active .ambient-video:not([data-paused])').forEach(video => video.play().catch(()=>{}));
  });
})();
