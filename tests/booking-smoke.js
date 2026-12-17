(async()=>{
 const result=document.querySelector('#result'),frame=document.querySelector('#site');
 try {
   const checks=[['home','performance',2],['about','other',1],['program','performance',1],['holiday','performance',1],['studio','composition',1],['portfolio','press',1]];
   let tested=0;
   for(const [page,kind,n] of checks){
     await new Promise(resolve=>{frame.onload=resolve;frame.src='../index.html?test='+page+'#'+page});
     const d=frame.contentDocument,modal=d.querySelector('#request-dialog');
     if(d.querySelectorAll('.page:not([inert])').length!==1)throw Error('Inactive sections not inert');
     if(d.querySelector('main').hasAttribute('aria-live'))throw Error('Main live region');
     if(!d.title.includes('Андрей Кириенко'))throw Error('Title missing');
     if(d.querySelector('#request-dialog input[name=consent]').checked)throw Error('Consent prechecked');
     const candidates=[...d.querySelectorAll('a[data-request="'+kind+'"]')].filter(a=>a.getClientRects().length && (a.closest('.page.active')|| (page==='home'&&a.closest('header'))));
     if(candidates.length!==n)throw Error(page+' CTA count '+candidates.length);
     for(const a of candidates){
       a.click();
       if(!modal.open||d.querySelector('#request-kind').value!==kind)throw Error(page+' modal did not open with '+kind);
       if(!d.querySelector('#request-dialog fieldset').disabled)throw Error('Preview fields unexpectedly enabled');
       modal.querySelector('.request-close').click();
       if(modal.open)throw Error('Modal did not close');
       tested++;
     }
   }
   const d=frame.contentDocument;d.querySelector('.footer-contact [data-request]').click();
   if(!d.querySelector('#request-dialog').open)throw Error('Footer CTA did not open');
   result.textContent='PASS '+(tested+1)+' CTAs';
 }catch(e){result.textContent='FAIL '+e.message;}
})();