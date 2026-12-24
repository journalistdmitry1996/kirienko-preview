(()=>{
  'use strict';
  const video=document.querySelector('.home-video');
  if(!video)return;
  const sources=Array.from(video.querySelectorAll('source[data-src]')).map(source=>({source,media:source.media?matchMedia(source.media):null}));
  if(!sources.length)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let requested='', generation=0;
  function choose(){
    const mode=document.documentElement.dataset.trafficMode;
    const blocked=reduced.matches||mode==='pending'||(mode==='economy'&&!video.dataset.trafficManual);
    if(blocked){
      if(requested||video.hasAttribute('src')){generation++;requested='';video.pause();video.removeAttribute('src');video.removeAttribute('poster');video.load();}
      return;
    }
    const selected=sources.find(({media})=>!media||media.matches);
    if(!selected)return;
    const target=new URL(selected.source.dataset.src,document.baseURI).href;
    if(target===requested&&video.hasAttribute('src'))return;
    requested=target;
    const id=++generation;
    const previous=video.currentTime;
    const wasPlaying=!video.paused;
    if(video.currentSrc===target&&video.hasAttribute('src'))return;
    const poster=selected.source.dataset.poster||video.dataset.poster;
    if(poster)video.poster=poster;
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
  window.addEventListener('kir:trafficchange',choose);
  window.addEventListener('kir:hero-source',choose);
  if(reduced.addEventListener)reduced.addEventListener('change',choose);
  else reduced.addListener(choose);
  for(const {media} of sources){
    if(!media)continue;
    if(media.addEventListener)media.addEventListener('change',choose);
    else media.addListener(choose);
  }
})();
