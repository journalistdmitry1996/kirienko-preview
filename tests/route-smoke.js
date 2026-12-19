(async()=>{
 const output=document.getElementById('result'), frame=document.getElementById('site');
 const check=(v,m)=>{if(!v)throw Error(m)};
 const load=url=>new Promise(resolve=>{frame.onload=resolve;frame.src=url});
 try{
  for(const key of ['','about','events','media','program','holiday','studio','portfolio']){
   await load('../'+(key?key+'/':''));
   const d=frame.contentDocument,w=frame.contentWindow;
   check(d.querySelectorAll('h1').length===1,'heading '+key);
   check(d.body.dataset.route===(key||'home'),'route '+key);
   check(d.body.classList.contains('route-js'),'script '+key);
   check(d.querySelector('.page.active'),'active '+key);
   check(d.querySelector('.next').href,'next '+key);
   const button=d.querySelector('.page.active [data-request]')||d.querySelector('.header-cta');
   button.click();
   check(d.querySelector('#request-dialog').open,'form '+key);
   check(d.querySelector('#request-preview fieldset').disabled,'form enabled '+key);
   d.querySelector('.request-close').click();
   const promo=d.querySelector('.page.active [data-film]');
   if(promo){
     promo.click();
     check(d.querySelector('.film-dialog').open,'film '+key);
     check(new URL(d.querySelector('.film-dialog video').src).pathname.endsWith('/assets/promo.mp4'),'film source '+key);
     d.querySelector('.film-close').click();
   }
  }
  await load('../');
  const home=frame.contentWindow, homeDoc=frame.contentDocument;
  check(!homeDoc.getElementById('showcase-events'),'home has no event panel');
  home.__SITE_EVENTS__=[{id:'synthetic-route',date:'2099-04-12',title:'Synthetic spotlight',city:'Demo'}];
  await new Promise((resolve,reject)=>{
    const eventScript=homeDoc.createElement('script');
    eventScript.src=new URL('events.js',home.location.href);
    eventScript.onload=resolve;eventScript.onerror=reject;
    homeDoc.head.append(eventScript);
  });
  check(!homeDoc.getElementById('next-live').hidden,'home spotlight without event panel');
  check(homeDoc.getElementById('next-live-headline').textContent.includes('Synthetic spotlight'),'home spotlight text');
  await load('../studio/');
  await new Promise(resolve=>{frame.onload=resolve;frame.contentDocument.querySelector('.nav a[data-page="holiday"]').click()});
  check(frame.contentDocument.body.dataset.route==='holiday','navigation');
  await new Promise(resolve=>{frame.onload=resolve;frame.contentWindow.history.back()});
  check(frame.contentDocument.body.dataset.route==='studio','back');

  await load('../?ref=old#studio');
  for(let i=0;i<60 && frame.contentDocument.body.dataset.route!=='studio';i++){
    await new Promise(resolve=>setTimeout(resolve,25));
  }
  check(frame.contentDocument.body.dataset.route==='studio','legacy hash to studio');
  check(frame.contentWindow.location.search==='?ref=old','legacy query retained');
  check(!frame.contentWindow.location.hash,'legacy hash removed');
  await load('../?ref=footer');
  const footerWindow=frame.contentWindow;
  const footerHash=new Promise(resolve=>footerWindow.addEventListener('hashchange',resolve,{once:true}));
  footerWindow.location.hash='site-footer';
  await footerHash;
  check(frame.contentWindow===footerWindow && frame.contentDocument.body.dataset.route==='home','footer anchor keeps home');
  check(footerWindow.location.hash==='#site-footer' && footerWindow.location.search==='?ref=footer','footer anchor retained');
  output.textContent='PASS 8 routes and navigation';
 }catch(e){output.textContent='FAIL '+e.message}
})();