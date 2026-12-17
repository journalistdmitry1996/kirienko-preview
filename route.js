(()=>{
  'use strict';
  const page=document.querySelector('.page.active'), overlay=document.querySelector('.transition');
  const menu=document.querySelector('.nav'), toggle=document.querySelector('.menu-toggle');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(!page||!overlay||!menu||!toggle)return;
  document.body.classList.add('route-js');
  let leaving=false, timer;
  function reset(){
    leaving=false;clearTimeout(timer);overlay.classList.remove('run');
    page.classList.remove('assembling','assembled');
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)reset()});
  toggle.addEventListener('click',()=>{
    const open=menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'×':'☰';
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){menu.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.textContent='☰'}
    if(document.querySelector('dialog[open]')||e.target.closest('button,a,input,textarea,select,.site-footer,.cookie-notice')||window.scrollY>30)return;
    const link=e.key==='ArrowRight'?document.querySelector('.next'):e.key==='ArrowLeft'?document.querySelector('.prev'):null;
    if(link){e.preventDefault();link.click()}
  });
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[data-page]');
    if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||a.target||document.querySelector('dialog[open]'))return;
    const u=new URL(a.href,location.href);
    if(u.origin!==location.origin||u.pathname===location.pathname||motion.matches)return;
    e.preventDefault();
    if(leaving)return;
    leaving=true;
    overlay.classList.add('run');
    document.querySelectorAll('.ambient-video').forEach(v=>v.pause());
    timer=setTimeout(()=>location.assign(u.href),560);
  });
  if(!motion.matches){
    page.classList.add('assembling','assembled');
    setTimeout(()=>page.classList.remove('assembling','assembled'),1600);
    page.querySelectorAll('.ambient-video').forEach(v=>v.play().catch(()=>{}));
  }
})();