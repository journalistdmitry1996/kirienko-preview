/* Local-only integration suite. Serve the exact Pages entry point; no external traffic or music. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const root=fs.realpathSync(process.env.KIR_WEBROOT||path.resolve(__dirname,'../preview-public'));
const out=path.resolve(process.env.KIR_QA_OUT||'winter-report');
const exe=process.env.KIR_CHROMIUM;assert(exe);fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.ics':'text/calendar','.mp4':'video/mp4','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{
 let u=new URL(req.url,'http://127.0.0.1');if(!u.pathname.startsWith('/kirienko-preview/')){res.writeHead(404).end();return}
 let f=path.resolve(root,u.pathname.slice('/kirienko-preview/'.length));if(f!==root&&!f.startsWith(root+path.sep)){res.writeHead(403).end();return}
 try{if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');const n=fs.statSync(f).size;let a=0,b=n-1,status=200,h={'Content-Type':mime[path.extname(f)]||'application/octet-stream'};
 if(req.headers.range){let m=/bytes=(\d+)-(\d*)/.exec(req.headers.range);if(m){a=+m[1];b=m[2]?Math.min(+m[2],b):b;status=206;h['Content-Range']='bytes '+a+'-'+b+'/'+n}}h['Content-Length']=b-a+1;res.writeHead(status,h);if(req.method==='HEAD'){res.end();return}let stream=fs.createReadStream(f,{start:a,end:b});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
 }catch(e){res.writeHead(404,{'Content-Type':'text/plain'}).end('Missing');}
});
let checks=[],errors=[],unexpected=[];
function check(name,pass,details=null){checks.push({name,pass:!!pass,details});if(!pass)console.error('FAIL',name,JSON.stringify(details));}
function sleep(p,n){return p.waitForTimeout(n)}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/kirienko-preview/';
 const browser=await chromium.launch({executablePath:exe,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
 async function context({w=1366,h=768,light=false,reduce=false,weak=false,day=25,off=false}={}){
 const c=await browser.newContext({viewport:{width:w,height:h},reducedMotion:reduce?'reduce':'no-preference',timezoneId:'Europe/Moscow'});
 await c.addInitScript(({light,weak,day,off})=>{
   const D=Date,t=new D('2026-12-'+day+'T12:00:00+03:00').getTime();class DT extends D{constructor(...a){super(...(a.length?a:[t]))}static now(){return t}}window.Date=DT;
   if(light)localStorage.setItem('kirienko-color-theme','light');if(off)localStorage.setItem('kirienko-winter-off','1');
   const conn=Object.assign(new EventTarget(),{effectiveType:weak?'2g':'4g',downlink:weak?.2:10,rtt:weak?700:40,saveData:false});
   Object.defineProperty(navigator,'connection',{value:conn,configurable:true});window.qaConn=conn;
   window.qaSnow={frames:[],first:null};const ctx=CanvasRenderingContext2D.prototype,clear=ctx.clearRect,translate=ctx.translate;
   ctx.clearRect=function(...a){if(this.canvas.classList.contains('seasonal-snow')){if(window.qaSnow.current&&window.qaSnow.current.length){if(!window.qaSnow.first)window.qaSnow.first=window.qaSnow.current.slice();if(window.qaSnow.frames.length>200)window.qaSnow.frames.shift();window.qaSnow.frames.push(window.qaSnow.current)}window.qaSnow.current=[]}return clear.apply(this,a)};
   ctx.translate=function(x,y){if(this.canvas.classList.contains('seasonal-snow'))window.qaSnow.current.push([x,y]);return translate.call(this,x,y)};
   window.qaShifts=[];try{new PerformanceObserver(l=>l.getEntries().forEach(x=>{if(!x.hadRecentInput)window.qaShifts.push({value:x.value,sources:x.sources.map(s=>s.node?.className?.baseVal||s.node?.className||s.node?.tagName)})})).observe({type:'layout-shift',buffered:true})}catch{}
 },{light,weak,day,off});
 await c.route('**/*',r=>{if(!r.request().url().startsWith(base)){unexpected.push(r.request().url());return r.abort()}if(/\.(mp4|mp3)(?:\?|$)/i.test(r.request().url()))return r.fulfill({status:204,body:''});return r.continue()});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));return {c,p};
 }
 async function state(p){
 return p.evaluate(()=>{const root=document.documentElement,H=document.querySelector('.header'),b=document.querySelector('.winter-toggle-header,.winter-toggle-legal'),g=document.querySelector('.kir-garland-guide'),snow=document.querySelector('.seasonal-snow'),hero=document.querySelector('.hero'),footer=document.querySelector('.site-footer'),rect=e=>e&&e.getBoundingClientRect(),R=e=>{let b=rect(e);return b&&[b.x,b.y,b.width,b.height]},c=(e,p)=>e&&getComputedStyle(e,p),s=(e,p)=>c(e,p)?.clipPath;
 return {mounted:root.hasAttribute('data-winter-garland'),visible:root.hasAttribute('data-winter-visible'),guide:!!g,snow:!!snow,bank:!!document.querySelector('.winter-edge'),pressed:b?.getAttribute('aria-pressed'),disabled:b?.disabled,buttonOpacity:c(b)?.opacity,buttonTransform:c(b)?.transform,header:R(H),hero:R(hero),footer:R(footer),guideClip:g?s(g):s(H,'::before'),left:s(hero,'::before'),right:s(hero,'::after'),fallback:H&&c(H,'::before').opacity,opacity:c(snow)?.opacity,snowPointer:c(snow)?.pointerEvents,traffic:root.dataset.trafficMode,overflow:root.scrollWidth>innerWidth+1,first:window.qaSnow.first,shifts:window.qaShifts,weather:root.hasAttribute('data-winter-available'),openDialogs:document.querySelectorAll('dialog[open]').length};});
 }
 const pct=(s,index)=>{let a=String(s).match(/-?[\d.]+(?=%)/g);if(!a)return s==='inset(0px)'||s==='inset(0%)'?0:NaN;return Number(a[Math.min(index,a.length-1)])};
 const sameBox=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=.75);
 const snap=(p,name)=>p.screenshot({path:path.join(out,name+'.png')});
 try{
 for(const [w,h,light,label] of [[1366,768,false,'desktop-dark'],[1366,768,true,'desktop-light'],[393,852,false,'mobile-dark'],[393,852,true,'mobile-light'],[720,360,false,'landscape'],[1024,1366,true,'tablet']]){
  const {c,p}=await context({w,h,light});
  // Pause one final blocking script to sample an already parsed document before winter start.
  let unblock;let waiting=new Promise(r=>unblock=r);await p.route('**/request.js?*',async r=>{await waiting;return r.continue()});
  const nav=p.goto(base,{waitUntil:'domcontentloaded'});await p.locator('header .winter-toggle-header').waitFor({state:'attached'});await p.locator('#request-dialog').waitFor({state:'attached'});await sleep(p,150);
  let before=await state(p);check(label+' reserve before DCL',before.header&&before.weather&&!before.mounted&&before.buttonOpacity==='0',before.header);if(label==='desktop-dark')await snap(p,'01-before');
  unblock();await nav;await p.waitForFunction(()=>window.qaSnow.first?.length,{timeout:2500});let a=await state(p);
  check(label+' starts at top and clipped',a.mounted&&a.snow&&a.first?.every(q=>q[1]<0)&&a.snowPointer==='none'&&pct(a.guideClip,1)>10,{clip:a.guideClip,first:a.first?.slice(0,3)});
  check(label+' same header before/after DCL',sameBox(before.header,a.header),[before.header,a.header]);
  if(label==='desktop-dark')await snap(p,'02-arriving');
  await sleep(p,550);let b=await state(p);if(label==='desktop-dark')await snap(p,'03-weaving');
  check(label+' progressive clip',pct(b.guideClip,1)<pct(a.guideClip,1),[a.guideClip,b.guideClip]);
  await sleep(p,1020);let on=await state(p);if(label==='desktop-dark')await snap(p,'04-on');
  check(label+' fully visible and no fallback double draw',on.guide&&pct(on.guideClip,1)===0&&on.fallback==='0'&&on.pressed==='true'&&!on.overflow&&on.opacity==='1',[on.guideClip,on.fallback,on.overflow]);
  await p.locator('.winter-toggle-header').click();await sleep(p,600);let offMid=await state(p);if(label==='desktop-dark')await snap(p,'05-retracting');
  check(label+' reverses, existing particles fade',offMid.mounted&&!offMid.visible&&offMid.pressed==='false'&&offMid.snow&&+offMid.opacity<1&&+offMid.opacity>0&&pct(offMid.guideClip,1)>0,[offMid.guideClip,offMid.opacity]);
  if(label==='desktop-dark'){const [prev,next]=await p.evaluate(()=>{let g=document.querySelector('.kir-garland-guide'),read=()=>getComputedStyle(g).clipPath;let before=read();document.querySelector('.winter-toggle-header').click();return [before,read()]});check('instant reversal does not jump',Math.abs(pct(prev,1)-pct(next,1))<18,[prev,next]);await sleep(p,1900);const resumed=await state(p);check('cancel obsolete exit timer, restored one canvas/guide',resumed.visible&&resumed.snow&&resumed.guide&&await p.locator('.seasonal-snow').count()===1&&await p.locator('.kir-garland-guide').count()===1);await p.locator('.winter-toggle-header').click();await sleep(p,1800);}
  else await sleep(p,1150);
  let off=await state(p);if(label==='desktop-dark')await snap(p,'06-off');
  check(label+' fully off, accessible toggle stays, no orphan',!off.mounted&&!off.snow&&!off.bank&&!off.guide&&off.pressed==='false'&&!off.disabled&&+off.buttonOpacity>0&&!off.overflow);
  check(label+' no header/hero/footer layout displacement',sameBox(on.header,off.header)&&sameBox(on.hero,off.hero)&&sameBox(on.footer,off.footer),{on:[on.header,on.hero,on.footer],off:[off.header,off.hero,off.footer]});
  await p.reload({waitUntil:'domcontentloaded'});await sleep(p,180);let persisted=await state(p);check(label+' off persists after reload',!persisted.mounted&&persisted.pressed==='false');
  await p.locator('.winter-toggle-header').click();await p.waitForFunction(()=>window.qaSnow.first?.length,{timeout:3000});let restarted=await state(p);check(label+' fresh activation snow from above',restarted.first?.every(q=>q[1]<0)&&restarted.snow);
  if(label==='desktop-light') {await p.emulateMedia({reducedMotion:'reduce'});await sleep(p,70);let v=await state(p);check('reduce during reveal immediately removes all',!v.mounted&&!v.snow&&!v.guide&&v.disabled);}
  if(label==='mobile-dark') {await p.evaluate(()=>{window.qaConn.saveData=true;window.qaConn.dispatchEvent(new Event('change'))});await sleep(p,70);let v=await state(p);check('Save-Data during reveal immediately removes all',v.traffic==='economy'&&!v.guide&&!v.snow&&!v.mounted&&v.disabled);}
  await c.close();
 }
 for(const [opt,label] of [[{reduce:true},'reduced cold'],[{weak:true},'2G cold'],[{day:24},'outside season']]){
   const {c,p}=await context(opt);await p.goto(base,{waitUntil:'domcontentloaded'});await sleep(p,200);const v=await state(p);check(label+' no decoration',!v.mounted&&!v.snow&&!v.guide&&(label==='outside season'?!v.weather:v.disabled),v);await c.close();
 }
 // Direct switch clicks avoid adding pointer repulsion when inspecting particle trajectories.
 const snowTest=await context({w:1100,h:700});
 await snowTest.p.goto(base,{waitUntil:'domcontentloaded'});await sleep(snowTest.p,2100);
 await snowTest.p.evaluate(()=>{window.qaSnow.frames=[];document.querySelector('.winter-toggle-header').click()});
 await sleep(snowTest.p,1150);
 const mins=await snowTest.p.evaluate(()=>window.qaSnow.frames.filter(f=>f.length).map(f=>Math.min(...f.map(([,y])=>y))));
 check('exit snowfall has no new top emission or upward rewind',mins.length>8&&mins.every((y,i)=>i===0||y>=mins[i-1]-.1),mins.slice(0,5));
 await sleep(snowTest.p,650);
 for(let i=0;i<5;i++){await snowTest.p.locator('.winter-toggle-header').evaluate(e=>e.click());await sleep(snowTest.p,105);}
 await sleep(snowTest.p,1820);let rapid=await state(snowTest.p);
 check('five rapid changes keep latest state; no obsolete teardown',rapid.visible&&rapid.guide&&rapid.snow&&rapid.pressed==='true'&&await snowTest.p.locator('.seasonal-snow').count()===1&&await snowTest.p.locator('.kir-garland-guide').count()===1);
 await snowTest.p.locator('.winter-toggle-header').evaluate(e=>e.click());await sleep(snowTest.p,1680);rapid=await state(snowTest.p);
 check('rapid sequence final exit removes all decoration',!rapid.mounted&&!rapid.guide&&!rapid.snow&&!rapid.bank&&rapid.pressed==='false');await snowTest.c.close();
 const {c,p}=await context({w:1855,h:860});
 await p.goto(base+'events/',{waitUntil:'domcontentloaded'});await sleep(p,1850);let v=await state(p);check('events guided active text, no residual CSS fallback',v.guide&&v.fallback==='0');
 await p.locator('.winter-toggle-header').click();await sleep(p,1800);await p.locator('.nav a[data-page="portfolio"]').click();await p.waitForURL(/portfolio\//);await sleep(p,230);v=await state(p);check('navigation while off remains off',!v.mounted&&!v.guide&&v.pressed==='false');
 await p.locator('.winter-toggle-header').click();await sleep(p,1850);v=await state(p);check('next-route guided reactivation one SVG',v.guide&&await p.locator('.kir-garland-guide').count()===1);
 await p.setViewportSize({width:393,height:852});await sleep(p,300);v=await state(p);check('non-home mobile fallback after rotation, no old guide',!v.guide&&v.fallback==='1'&&!v.overflow);
 await p.goto(base+'privacy.html',{waitUntil:'domcontentloaded'});await sleep(p,1850);v=await state(p);check('legal switch and snowfall; no header decoration',v.snow&&!v.guide&&v.pressed==='true');
 await p.locator('.winter-toggle-legal').click();await sleep(p,1750);v=await state(p);check('legal retract completed',!v.mounted&&!v.snow&&v.pressed==='false');
 await c.close();
 check('no page errors',!errors.length,errors);check('no external requests',!unexpected.length,unexpected);
 }catch(e){check('suite finished',false,String(e.stack));}
 finally{const result={browser:browser.version(),checks,errors,unexpected};fs.writeFileSync(path.join(out,'winter-results.json'),JSON.stringify(result,null,2));await browser.close();server.close();console.log(JSON.stringify({checks:checks.length,passed:checks.filter(c=>c.pass).length,failed:checks.filter(c=>!c.pass).map(c=>c.name)}));if(checks.some(c=>!c.pass))process.exitCode=1;}
})().catch(e=>{console.error(e);server.close();process.exitCode=2});
