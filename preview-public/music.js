(() => {
  const section = document.getElementById('music');
  const player = section?.querySelector('.music-player');
  const audio = player?.querySelector('audio');
  if (!audio || typeof audio.play !== 'function' || !audio.canPlayType('audio/mpeg')) return;
  const current = player.querySelector('.music-now');
  const feedback = player.querySelector('.music-feedback');
  let active = null;
  function setFeedback(message) {
    feedback.textContent = message;
    feedback.hidden = !message;
  }
  function updateIcon() {
    const icon = active?.querySelector('.track-play');
    if (icon) icon.textContent = audio.paused ? '▶' : 'Ⅱ';
  }
  async function activate(event, link) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    setFeedback('');
    if (active === link && !audio.paused) {
      audio.pause();
      return;
    }
    if (active !== link || audio.error) {
      active?.removeAttribute('aria-current');
      const lastIcon = active?.querySelector('.track-play');
      if (lastIcon) lastIcon.textContent = '▶';
      active = link;
      link.setAttribute('aria-current', 'true');
      const title = link.dataset.trackTitle;
      current.textContent = title;
      audio.setAttribute('aria-label', 'Аудиоплеер: ' + title);
      audio.src = link.href;
    }
    try { await audio.play(); }
    catch (error) { if (active === link && error.name !== 'AbortError') setFeedback('Не удалось запустить трек. Попробуйте еще раз.'); }
  }
  section.querySelectorAll('.track-link').forEach(link => link.addEventListener('click', event => activate(event, link)));
  ['play', 'pause', 'ended'].forEach(name => audio.addEventListener(name, updateIcon));
  audio.addEventListener('error', () => setFeedback('Не удалось загрузить трек. Попробуйте еще раз.'));
  document.addEventListener('play', event => { if (event.target instanceof HTMLVideoElement) audio.pause(); }, true);
  player.hidden = false;
})();

