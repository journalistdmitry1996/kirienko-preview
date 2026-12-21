(()=>{
 const dialog=document.querySelector('.film-dialog');
 if(!dialog)return;
 const film=dialog.querySelector('video'),bg=document.querySelector('.home-video'),toggle=document.querySelector('.motion-toggle'),error=dialog.querySelector('.film-error');
 let trigger, openVersion=0;
 const heading=dialog.querySelector('.film-heading'), fallback=error?.querySelector('a'), originalPoster=film.poster, originalHeading=heading?.textContent || '';
 function selectFilm(link){
  film.poster=link.querySelector('img')?.src || originalPoster;
  if(heading)heading.textContent=link.dataset.filmTitle||originalHeading;
  if(fallback)fallback.href=link.href;
 }
 document.querySelectorAll('[data-film]').forEach(a=>{a.setAttribute('aria-haspopup','dialog');a.addEventListener('click',e=>{if(!dialog.showModal||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();trigger=a;const version=++openVersion;bg?.pause();error.hidden=true;selectFilm(a);film.preload="auto";film.src=(matchMedia("(max-width: 600px)").matches||navigator.connection?.saveData)&&a.dataset.mobileFilm ? a.dataset.mobileFilm : a.href;dialog.showModal();film.play().catch(e=>{if(dialog.open&&version===openVersion&&e.name!=="AbortError"&&e.name!=="NotAllowedError")error.hidden=false;});});});
 film.addEventListener('error',()=>{if(dialog.open)error.hidden=false});
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 dialog.addEventListener('close',()=>{if(dialog.open)return;++openVersion;film.pause();film.preload='none';film.removeAttribute('src');film.load();if(bg?.closest('.page')?.classList.contains('active')&&!bg.dataset.paused&&!matchMedia('(prefers-reduced-motion: reduce)').matches)bg.play().catch(()=>{});trigger?.focus()});
 if(toggle&&bg)toggle.onclick=()=>{if(bg.dataset.paused){delete bg.dataset.paused;bg.play().catch(()=>{});toggle.textContent='Ⅱ  Пауза фона';toggle.setAttribute('aria-pressed','false')}else{bg.dataset.paused='1';bg.pause();toggle.textContent='▶  Оживить фон';toggle.setAttribute('aria-pressed','true')}};
})();