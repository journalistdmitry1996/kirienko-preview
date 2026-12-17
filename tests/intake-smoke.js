(async()=>{
 const output=document.getElementById('result'), frame=document.getElementById('site');
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const tick=()=>new Promise(r=>setTimeout(r,25));
 try {
   // Synthetic-only response mocking. Production code has no test query flag.
   for(const mode of ['default','disabled','mismatch','success','failure']){
     await new Promise(resolve=>{frame.onload=resolve;frame.src='../index.html?intake-test='+mode+'#studio'});
     const w=frame.contentWindow,d=frame.contentDocument,form=d.getElementById('request-preview'),field=form.querySelector('fieldset');
     const modal=d.getElementById('request-dialog'),notice=d.getElementById('request-notice');
     let calls=[];
     if(mode!=='default'){
       // Load the same implementation after configuring the synthetic fixture.
       // Reloading the script on an existing document would install duplicate listeners,
       // so reload a generated document instead via the test-only fixture server.
       frame.onload=null;
       await new Promise(resolve=>{frame.onload=resolve;frame.src='../tests/intake-enabled.html?mode='+mode+'#studio'});
       const ww=frame.contentWindow,dd=frame.contentDocument,ff=dd.getElementById('request-preview'),fs=ff.querySelector('fieldset');
       ww.fetch=async(path,options)=>{
         calls.push({path,options});
         check(options.redirect==='error'&&options.credentials==='same-origin','request boundary');
         if(path==='/api/request-config/'){
           return new ww.Response(JSON.stringify({enabled:mode!=='disabled',consentVersion:mode==='mismatch'?'wrong':'synthetic-v1',csrfToken:'a'.repeat(64)}),{status:mode==='disabled'?503:200});
         }
         check(path==='/api/requests/','unexpected request');
         const body=JSON.parse(options.body);
         check(body.consent===true&&body.consent_version==='synthetic-v1'&&body.kind==='composition','payload mismatch');
         check(options.headers['X-CSRFToken']==='a'.repeat(64),'missing CSRF');
         if(mode==='failure') throw Error('synthetic network failure');
         return new ww.Response(JSON.stringify({received:true,id:'12345678-1234-1234-1234-123456789abc'}),{status:201});
       };
       dd.querySelector('.page.active [data-request="composition"]').click();
       await tick();
       check(calls.length===1,'config calls '+mode);
       if(mode==='disabled'||mode==='mismatch'){check(fs.disabled,'must remain closed '+mode);continue}
       check(!fs.disabled,'not enabled '+mode);
       ff.elements.namedItem('name').value='Synthetic';
       ff.elements.namedItem('contact').value='+70000000000';
       ff.elements.namedItem('consent').checked=true;
       ff.requestSubmit();
       ff.requestSubmit();
       await tick();
       check(calls.length===2,'duplicate or missing POST '+mode);
       check(fs.disabled,'must lock after receipt or unknown outcome');
       check(!ff.elements.namedItem('name').value&&!ff.elements.namedItem('consent').checked,'data not cleared');
       check(dd.getElementById('request-notice').textContent.includes(mode==='success'?'12345678':'Не удалось подтвердить'),'receipt status');
     } else {
       w.fetch=async()=>{calls.push('unexpected');throw Error('disabled fixture network')};
       d.querySelector('.page.active [data-request="composition"]').click();
       await tick();
       check(modal.open&&field.disabled&&calls.length===0,'default must stay offline');
     }
   }
   output.textContent='PASS 5 intake scenarios';
 }catch(e){output.textContent='FAIL '+e.message;}
})();