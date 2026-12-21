(() => {
  const card = document.querySelector('.studio-sample');
  const audio = card?.querySelector('audio');
  const button = card?.querySelector('.studio-sample-toggle');
  if (!button || !audio || !audio.canPlayType('audio/mpeg')) return;

  const label = button.querySelector('[data-studio-label]');
  const feedback = card.querySelector('.studio-sample-error');
  const seek = card.querySelector('.studio-wave-seek');
  const wave = card.querySelector('[data-studio-wave-progress]');
  let pendingSeek = null;
  const timestamp = seconds => {
    const s = Math.floor(seconds);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  function syncSeek() {
    if (!seek || !wave) return;
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : Number(seek.max);
    const position = Math.min(pendingSeek ?? audio.currentTime, duration);
    seek.max = String(duration);
    seek.value = String(position);
    seek.setAttribute('aria-valuetext', timestamp(position) + ' из ' + timestamp(duration));
    wave.setAttribute('width', String(264 * position / duration));
  }
  function loadSource(preload) {
    if (!audio.hasAttribute('src') || audio.error) {
      audio.preload = preload;
      audio.src = audio.dataset.source;
    }
  }
  if (seek && wave) {
    seek.hidden = false;
    seek.addEventListener('input', () => {
      pendingSeek = Number(seek.value);
      loadSource('metadata');
      if (audio.readyState >= 1) {
        audio.currentTime = Math.min(pendingSeek, audio.duration);
        pendingSeek = null;
      }
      update();
    });
    audio.addEventListener('loadedmetadata', () => {
      if (pendingSeek !== null) {
        audio.currentTime = Math.min(pendingSeek, audio.duration);
        pendingSeek = null;
      }
      update();
    });
    for (const event of ['timeupdate', 'durationchange', 'seeked']) audio.addEventListener(event, syncSeek);
    syncSeek();
  }
  const message = 'Не удалось воспроизвести фрагмент. Попробуйте еще раз.';
  button.hidden = false;

  function update() {
    const playing = !audio.paused && !audio.ended;
    card.dataset.playing = String(playing);
    syncSeek();
    label.textContent = playing ? 'Пауза' : audio.currentTime > 0 && !audio.ended ? 'Продолжить' : 'Послушать пример';
  }

  function showError() {
    update();
    feedback.hidden = false;
    feedback.textContent = message;
  }

  button.addEventListener('click', async () => {
    if (!audio.paused && !audio.ended) {
      audio.pause();
      return;
    }
    feedback.textContent = '';
    feedback.hidden = true;
    loadSource('auto');
    if (audio.ended) audio.currentTime = 0;
    try { await audio.play(); }
    catch (error) { if (error.name !== 'AbortError') showError(); }
  });

  for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, update);
  audio.addEventListener('error', showError);
  document.addEventListener('play', event => {
    if (event.target instanceof HTMLVideoElement && !event.target.muted) audio.pause();
  }, true);
  window.addEventListener('pagehide', () => audio.pause());
})();
