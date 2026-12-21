(() => {
  const dialog = document.querySelector('.gallery-viewer');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const image = dialog.querySelector('img');
  const caption = dialog.querySelector('.gallery-caption');
  let group, index, opener;
  const show = () => {
    const link = group[index], alt = link.querySelector('img').alt;
    image.alt = alt;
    image.src = link.href;
    caption.textContent = `${alt} · ${index + 1} из ${group.length}`;
  };
  const move = direction => {
    if (!group || group.length < 2) return;
    index = (index + direction + group.length) % group.length;
    show();
  };
  document.querySelectorAll('.photo-grid').forEach(grid => {
    const links = [...grid.querySelectorAll('a[data-gallery]')];
    links.forEach((link, i) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        group = links; index = i; opener = link;
        dialog.querySelectorAll('[data-gallery-step]').forEach(btn => btn.hidden = links.length < 2);
        show();
        dialog.showModal();
      });
    });
  });
  dialog.querySelector('.gallery-close').addEventListener('click', () => dialog.close());
  dialog.querySelectorAll('[data-gallery-step]').forEach(btn => btn.addEventListener('click', () => move(Number(btn.dataset.galleryStep))));
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    image.removeAttribute('src');
    if (opener?.isConnected) opener.focus({preventScroll: true});
  });
})();
