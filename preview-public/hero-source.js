(()=>{
  'use strict';
  const video=document.querySelector('.home-video');
  if(!video)return;
  const mobile=video.querySelector('source[media]');
  const desktop=video.querySelector('source:not([media])');
  if(!mobile||!desktop)return;
  const media=matchMedia(mobile.media);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let requested='', generation=0;
  function choose(){
    const target=(media.matches?mobile:desktop).src;
    if(target===requested)return;
    requested=target;
    const id=++generation;
    const previous=video.currentTime;
    const wasPlaying=!video.paused;
    if(video.currentSrc===target)return;
    video.src=target;
    if(previous>0||wasPlaying){
      video.addEventListener('loadedmetadata',()=>{
        if(id!==generation)return;
        if(previous>0&&Number.isFinite(video.duration))video.currentTime=previous%video.duration;
        if(wasPlaying&&!reduced.matches&&!video.dataset.paused&&!document.querySelector('dialog[open]'))video.play().catch(()=>{});
      },{once:true});
    }
    video.load();
  }
  choose();
  if(media.addEventListener)media.addEventListener('change',choose);
  else media.addListener(choose);
})();
