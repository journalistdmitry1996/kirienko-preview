(() => {
  const nav = document.querySelector('.holiday-jump');
  if (!nav) return;

  nav.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(link.hash.slice(1));
    const content = section?.querySelector('.holiday-format-inner');
    const heading = content?.querySelector('h2');
    if (!content || !heading) return;

    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    heading.focus({ preventScroll: true });

    const rect = content.getBoundingClientRect();
    const viewport = document.documentElement.clientHeight;
    const isWide = matchMedia('(min-width: 721px)').matches;
    const topGap = isWide && rect.height + 48 <= viewport ? (viewport - rect.height) / 2 : 24;
    window.scrollTo({
      top: Math.max(0, window.scrollY + rect.top - topGap),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  });
})();
