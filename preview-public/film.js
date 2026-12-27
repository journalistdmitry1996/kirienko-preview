(()=>{
 const dialog=document.querySelector('.film-dialog');
 if(!dialog)return;
 const film=dialog.querySelector('video'),error=dialog.querySelector('.film-error');
 let trigger, openVersion=0;
 const heading=dialog.querySelector('.film-heading'), fallback=error?.querySelector('a'), originalPoster=film.poster, originalHeading=heading?.textContent || '';
 function selectFilm(link){
  film.poster=link.dataset.filmPoster || link.querySelector('img')?.src || originalPoster;
  if(heading)heading.textContent=link.dataset.filmTitle||originalHeading;
  if(fallback)fallback.href=link.href;
 }
 document.querySelectorAll('[data-film]').forEach(a=>{a.setAttribute('aria-haspopup','dialog');a.addEventListener('click',e=>{if(!dialog.showModal||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();trigger=a;const version=++openVersion;error.hidden=true;selectFilm(a);film.preload="auto";const traffic=document.documentElement.dataset;const useMobile=traffic.trafficPreference!=="full"&&(matchMedia("(max-width: 600px)").matches||traffic.trafficMode==="economy"||navigator.connection?.saveData);film.src=useMobile&&a.dataset.mobileFilm?a.dataset.mobileFilm:a.href;dialog.showModal();film.play().catch(e=>{if(dialog.open&&version===openVersion&&e.name!=="AbortError"&&e.name!=="NotAllowedError")error.hidden=false;});});});
 film.addEventListener('error',()=>{if(dialog.open)error.hidden=false});
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 dialog.addEventListener('close',()=>{if(dialog.open)return;++openVersion;film.pause();film.preload='none';film.removeAttribute('src');film.load();trigger?.focus({preventScroll:true})});
})();