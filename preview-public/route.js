(()=>{
  'use strict';
  const page=document.querySelector('.page.active'), overlay=document.querySelector('.transition');
  const menu=document.querySelector('.nav'), toggle=document.querySelector('.menu-toggle');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(!page||!overlay||!menu||!toggle)return;

  // Bridge bookmarked single-page links without treating real in-page anchors as routes.
  function followLegacyRoute(){
    if(document.body.dataset.route!=='home')return false;
    const hash=location.hash.slice(1);
    if(!/^[a-z]+$/.test(hash))return false;
    const previous=[...menu.querySelectorAll('a[data-page]')].find(a=>a.dataset.page===hash);
    if(!previous)return false;
    const to=new URL(previous.href,location.href);
    if(to.origin!==location.origin||to.pathname===location.pathname)return false;
    for(const [key,value] of new URL(location.href).searchParams){if(key!=='v')to.searchParams.set(key,value);}
    to.hash='';
    location.replace(to.href);
    return true;
  }
  if(followLegacyRoute())return;
  window.addEventListener('hashchange',followLegacyRoute);
  document.body.classList.add('route-js');
  // Keep a single live event link and its existing events.js updates. Move, never clone, on responsive changes.
  if(document.body.dataset.route==='home'){
    const card=document.getElementById('next-live'),slot=document.querySelector('.home-next-live-slot');
    if(card&&slot){
      const origin=card.parentNode,next=card.nextSibling;
      const compact=matchMedia('(max-width:760px), (orientation:portrait) and (max-width:1100px), (min-width:1101px) and (max-width:1280px) and (orientation:portrait) and (max-aspect-ratio:4/5), (min-width:761px) and (max-width:980px) and (orientation:landscape) and (max-aspect-ratio:4/3)');
      const place=()=>{
        if(compact.matches){slot.hidden=false;if(card.parentNode!==slot)slot.append(card);}
        else {if(card.parentNode!==origin)origin.insertBefore(card,next);slot.hidden=true;}
      };
      place();
      if(compact.addEventListener)compact.addEventListener('change',place);else compact.addListener(place);
    }
  }
  // The sticky events promo must respect changing header height, including the seasonal border.
  if(document.body.dataset.route==='events'){
    const header=document.querySelector('.route-page>.header');
    if(header){
      const size=()=>document.documentElement.style.setProperty('--kir-sticky-header',header.getBoundingClientRect().height+'px');
      size();window.addEventListener('resize',size,{passive:true});
      if(window.ResizeObserver)new ResizeObserver(size).observe(header);
    }
  }
  let leaving=false, timer;
  function reset(){
    leaving=false;clearTimeout(timer);overlay.classList.remove('run');
    page.classList.remove('assembling','assembled');
  }
  const videos=[...page.querySelectorAll('.ambient-video')];
  const video=page.querySelector('.home-video'), pause=page.querySelector('.motion-toggle');
  const economy=()=>document.documentElement.dataset.trafficMode==='economy';
  const pending=()=>document.documentElement.dataset.trafficMode==='pending';
  function syncControl(){
    if(!pause||!video)return;
    const off=!!video.dataset.paused||(economy()&&!video.dataset.trafficManual);
    pause.textContent=off?'▶  Оживить фон':'Ⅱ  Пауза фона';
    pause.setAttribute('aria-pressed',String(off));
  }
  function syncAmbient(){
    const blocked=motion.matches||leaving||!!document.querySelector('dialog[open]');
    for(const item of videos){
      if(blocked||pending()||item.dataset.paused||(economy()&&!item.dataset.trafficManual))item.pause();
      else if(item.paused&&item.hasAttribute('src'))item.play().catch(()=>{});
    }
    syncControl();
  }
  window.addEventListener('kir:trafficchange',()=>{
    if(video&&!economy())delete video.dataset.trafficManual;
    if(economy()) {page.classList.remove('assembling','assembled');}
    syncAmbient();
  });
  if(videos.length){
    if(motion.addEventListener)motion.addEventListener('change',syncAmbient);
    else motion.addListener(syncAmbient);
    const dialogs=new MutationObserver(syncAmbient);
    const observeDialogs=()=>document.querySelectorAll('dialog').forEach(dialog=>dialogs.observe(dialog,{attributes:true,attributeFilter:['open']}));
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',observeDialogs,{once:true});
    else observeDialogs();
  }
  if(video&&pause)pause.addEventListener('click',()=>{
    const off=!!video.dataset.paused||(economy()&&!video.dataset.trafficManual);
    if(off){delete video.dataset.paused;if(economy())video.dataset.trafficManual='1';}
    else {video.dataset.paused='1';delete video.dataset.trafficManual;}
    window.dispatchEvent(new Event('kir:hero-source'));
    syncControl();
    syncAmbient();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted){reset();syncAmbient()}});
  function menuState(open){
    menu.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
    toggle.textContent=open?'×':'☰';
  }
  toggle.addEventListener('click',()=>menuState(!menu.classList.contains('open')));
  document.addEventListener('focusin',e=>{
    if(menu.classList.contains('open')&&e.target!==toggle&&!menu.contains(e.target))menuState(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&menu.classList.contains('open')&&!document.querySelector('dialog[open]')){
      menuState(false);
      toggle.focus({preventScroll:true});
    }
    if(document.querySelector('dialog[open]')||e.target.closest('button,a,input,textarea,select,.site-footer,.cookie-notice')||window.scrollY>30)return;
    const link=e.key==='ArrowRight'?document.querySelector('.next'):e.key==='ArrowLeft'?document.querySelector('.prev'):null;
    if(link){e.preventDefault();link.click()}
  });
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[data-page]');
    if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||a.target||document.querySelector('dialog[open]'))return;
    const u=new URL(a.href,location.href);
    if(u.origin!==location.origin||u.pathname===location.pathname||motion.matches||economy())return;
    e.preventDefault();
    if(leaving)return;
    leaving=true;
    overlay.classList.add('run');
    syncAmbient();
    timer=setTimeout(()=>location.assign(u.href),560);
  });
  if(!motion.matches&&!economy()){
    page.classList.add('assembling','assembled');
    setTimeout(()=>page.classList.remove('assembling','assembled'),1600);
  }
  syncAmbient();
})();