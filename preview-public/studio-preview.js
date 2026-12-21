(() => {
  const card = document.querySelector('.studio-sample');
  const audio = card?.querySelector('audio');
  const button = card?.querySelector('.studio-sample-toggle');
  if (!button || !audio || !audio.canPlayType('audio/mpeg')) return;

  const label = button.querySelector('[data-studio-label]');
  const feedback = card.querySelector('.studio-sample-error');
  const message = 'Не удалось воспроизвести фрагмент. Попробуйте еще раз.';
  button.hidden = false;

  function update() {
    const playing = !audio.paused && !audio.ended;
    card.dataset.playing = String(playing);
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
    if (!audio.hasAttribute('src') || audio.error) audio.src = audio.dataset.source;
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
