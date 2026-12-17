(async()=>{
 const out=document.querySelector('#result'), frame=document.querySelector('#site');
 const check=(v,m)=>{if(!v)throw Error(m)};
 const wait=async(test)=>{for(let i=0;i<200;i++){if(test())return;await new Promise(r=>setTimeout(r,50))}throw Error('timeout')};
 try{
  await new Promise(resolve=>{frame.onload=resolve;frame.src='../studio/'});
  const d=frame.contentDocument,form=d.querySelector('#request-preview'),fields=form.querySelector('fieldset');
  d.querySelector('.page.active [data-request="composition"]').click();
  await wait(()=>!fields.disabled);
  form.elements.namedItem('name').value='CI-Synthetic-Only';
  form.elements.namedItem('contact_type').value='email';
  form.elements.namedItem('contact_type').dispatchEvent(new frame.contentWindow.Event('change'));
  form.elements.namedItem('contact').value='intake-ci@example.invalid';
  form.elements.namedItem('details').value='Synthetic integration test';
  form.elements.namedItem('consent').checked=true;
  form.requestSubmit();
  form.requestSubmit();
  await wait(()=>d.querySelector('#request-notice').textContent.includes('Номер обращения:'));
  check(fields.disabled,'receipt must lock form');
  check(!form.elements.namedItem('contact').value,'contact not cleared');
  check(!form.elements.namedItem('consent').checked,'consent not cleared');
  out.textContent='PASS real HTTPS browser intake';
 }catch(e){out.textContent='FAIL '+e.message}
})();