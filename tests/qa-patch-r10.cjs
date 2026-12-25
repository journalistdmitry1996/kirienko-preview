const fs=require('fs'),path=require('path'),assert=require('assert');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex','local-tools','node_modules','playwright'));
const root=path.resolve(__dirname,'..','preview-public');
const out=process.env.KIR_QA_DIR||path.join(__dirname,'qa-r10-output');
fs.mkdirSync(out,{recursive:true});
const prefix='/kirienko-preview/',host='http://preview.test',baseline=process.argv.includes('--baseline');
const routes=['','about/','events/','media/','program/','holiday/','studio/','portfolio/'],legal=['privacy.html','cookies.html','legal.html','consent.html','terms.html'];
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ics':'text/calendar'};
const devices=[['desktop-90',2061,956],['desktop-100',1855,860],['desktop-110',1686,782],['desktop-125',1484,688],['small-320',320,568],['small-360',360,740],['iphone-SE',375,667],['iphone-16',393,852],['iphone-16-Pro-Max',440,956],['pixel-9',412,915],['galaxy-A55',384,854],['fold',860,744],['ipad',820,1180],['large-portrait',1024,1366],['large-portrait2',1032,1376],['landscape-small',720,360]];
const mobileQ='(max-width:760px), (orientation:portrait) and (max-width:1100px), (min-width:1101px) and (max-width:1280px) and (orientation:portrait) and (max-aspect-ratio:4/5), (min-width:761px) and (max-width:980px) and (orientation:landscape) and (max-aspect-ratio:4/3)';
const logs=[],errors=[],assets=new Set();function add(gate,detail,pass){logs.push({gate,...detail,pass:!!pass})}
(async()=>{const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true,args:['--no-first-run','--disable-extensions','--disable-background-networking','--mute-audio']});
async function context({reduce='no-preference',saveData=false}={}){
 const c=await browser.newContext({viewport:{width:1855,height:860},reducedMotion:reduce,timezoneId:'Europe/Moscow'});
 await c.addInitScript(({saveData})=>{const Date0=Date,now=new Date0('2026-12-25T12:00:00+03:00').getTime();class D extends Date0{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}};window.Date=D;if(saveData)Object.defineProperty(navigator,'connection',{value:Object.assign(new EventTarget(),{saveData:true,effectiveType:'4g',rtt:40,downlink:10})});},{saveData});
 await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==host||!u.pathname.startsWith(prefix))return r.abort();let rel=decodeURIComponent(u.pathname).slice(prefix.length);if(!rel||rel.endsWith('/'))rel+='index.html';const f=path.resolve(root,rel);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});if(/\.(mp4|mp3)$/i.test(rel))return r.fulfill({status:204,body:''});assets.add(rel);return r.fulfill({status:200,contentType:types[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 return c;
}
const c=await context(),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
async function visit(r){await p.goto(host+prefix+r,{waitUntil:'domcontentloaded'});await p.waitForTimeout(55);await p.evaluate(()=>document.fonts?.ready)}
async function screenshot(n){await p.screenshot({path:path.join(out,n+'.png'),animations:'disabled'})}
const ds=baseline?devices.filter(x=>['desktop-100','iphone-16'].includes(x[0])):devices;
const rr=baseline?['','about/','events/','program/']:routes;
for(const r of rr){await visit(r);
 for(const theme of ['dark','light']){
  const cur=await p.evaluate(()=>document.documentElement.dataset.theme||'dark');
  if(cur!==theme)await p.locator('header .theme-toggle').click();
  for(const [device,w,h] of ds){
   await p.setViewportSize({width:w,height:h});await p.waitForTimeout(r===''?350:75);if(!baseline&&r&&w>=1280){await p.waitForFunction(()=>!!document.querySelector('.kir-garland-guide'),{timeout:1200}).catch(()=>{});}
   const q=await p.evaluate(({mobileQ})=>{const root=document.documentElement,H=document.querySelector('header.header'),hero=document.querySelector('.hero'),card=document.getElementById('next-live'),menu=H.querySelector('.menu-toggle'),nav=H.querySelector('.nav');const box=e=>e?e.getBoundingClientRect():null;const visible=e=>e&&!e.hidden&&getComputedStyle(e).display!=='none'&&box(e).width>.5&&box(e).height>.5;const hr=box(H);
   const controls=[...H.children].filter(e=>visible(e)&&!e.classList.contains('kir-garland-guide')),cross=[];for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){const a=box(controls[i]),b=box(controls[j]);if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)cross.push([controls[i].className,controls[j].className])}
   const b=getComputedStyle(H,'::before'),guide=H.querySelector('.kir-garland-guide'),act=nav.querySelector('a[aria-current="page"],a.current'),route=document.body.dataset.route;const seams=[...document.querySelectorAll('#stage :is(.bio-story,.bio-works,.program-repertoire,.showcase-section,.music-section,.holiday-format,.holiday-format-contact)')];const noScroll=document.documentElement.scrollWidth<=innerWidth+1&&document.body.scrollWidth<=innerWidth+1;
   const mobile=matchMedia(mobileQ).matches,media=hero?.querySelector('video'),cta=hero?[...hero.querySelectorAll('.home-actions a.button')]:[];
   const bg=cta.map(x=>getComputedStyle(x).backgroundColor),alpha=bg.map(x=>x.startsWith('rgba')?Number(x.match(/[\d.]+/g).at(-1)):1);
   const footer=document.querySelector('.section-controls');const cardR=box(card),heroR=box(hero);
   return {route,noScroll,cross,nav:visible(nav),menu:visible(menu),winter:root.hasAttribute('data-winter-garland'),guide:!!guide,active:!!act,garlandBottom:b.bottom,heroSide:hero?getComputedStyle(hero,'::before').backgroundImage.includes('winter-hero'):false,seams:seams.length,seamsReady:seams.every(e=>getComputedStyle(e,'::before').backgroundImage.includes('folk-weave')),cardOutside:card&&hero?!hero.contains(card):null,cardBelow:card&&hero?cardR.top>=heroR.bottom-.8:false,cardBeforeFooter:card&&footer?cardR.bottom<=box(footer).top+.8:false,cardCount:document.querySelectorAll('#next-live').length,mobile,bg,alpha,mp4:media?[...media.querySelectorAll('source')].map(s=>s.dataset.src):[],poster:media?[...media.querySelectorAll('source')].map(s=>s.dataset.poster):[],noindex:document.querySelector('meta[name=robots]')?.content,disabled:document.querySelector('#request-preview fieldset')?.disabled,csp:document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content?.includes("form-action 'none'"),heroHeight:heroR?.height||0}
   },{mobileQ});
   const k={route:r||'home',device,theme};add('regression',k,q.noScroll&&!q.cross.length&&q.nav===(w>=1280)&&q.menu===(w<1280)&&q.noindex==='noindex,nofollow'&&q.disabled&&q.csp);
   add('B02',{...k,winter:q.winter,guide:q.guide,active:q.active},q.winter&&q.garlandBottom==='6px'&&(w<1280||!q.active||q.guide)&&(r!==''||q.heroSide));
   if(q.seams)add('B03',{...k,seams:q.seams},q.seamsReady);
   if(r===''){add('B01',{...k,sources:q.mp4},q.mp4.length===3&&q.mp4.every(s=>s.includes('-r43-'))&&q.poster.every(s=>s.includes('-r4-')));
    add('B08',{...k,mobile:q.mobile,card:q.cardOutside,bg:q.bg,height:q.heroHeight},q.cardCount===1&&(q.mobile?q.cardOutside&&q.cardBelow&&q.cardBeforeFooter&&q.alpha.every(a=>a<1&&a>=.60):!q.cardOutside));}
   if((!baseline&&['desktop-100','small-320','iphone-16','fold','ipad','landscape-small'].includes(device)&&['','events/','program/'].includes(r)&&theme==='dark')||(baseline&&['desktop-100','iphone-16'].includes(device)&&['','events/'].includes(r)&&theme==='dark')){await p.evaluate(()=>scrollTo(0,0));await screenshot((baseline?'base-':'')+(r.replace('/','')||'home')+'-'+device+'-'+theme)}
  }
 }
}
for(const theme of ['dark','light']){
 await p.setViewportSize({width:1855,height:860});await visit('events/');if(await p.evaluate(()=>document.documentElement.dataset.theme||'dark')!==theme)await p.locator('header .theme-toggle').click();
 const sticky=await p.evaluate(()=>{const H=document.querySelector('header.header'),a=document.querySelector('.stage-card'),layout=a.closest('.page-layout'),results=document.querySelector('.events-results');return {pos:getComputedStyle(a).position,overflow:getComputedStyle(results).overflowY,section:getComputedStyle(a.closest('.page')).overflowY,header:H.getBoundingClientRect().height,range:layout.getBoundingClientRect().height,card:a.getBoundingClientRect().height}});
 await p.evaluate(()=>scrollTo(0,550));await p.waitForTimeout(60);
 const sc=await p.evaluate(()=>{const a=document.querySelector('.stage-card').getBoundingClientRect(),H=document.querySelector('header.header').getBoundingClientRect(),f=document.querySelector('.section-controls').getBoundingClientRect();return {top:a.top,header:H.bottom,bottom:a.bottom,footer:f.top,y:scrollY}});
 add('B05',{theme,...sticky,...sc},sticky.pos==='sticky'&&sticky.overflow==='visible'&&sticky.section==='visible'&&sc.top>=sc.header-1&&sc.top<=sc.header+28&&sc.bottom<=sc.footer+1&&sc.y>100);
 await screenshot((baseline?'base-':'')+'events-sticky-'+theme);
}
for(const l of legal){
 await visit(l);for(const [device,w,h] of (baseline?[devices[7]]:devices.filter(a=>['desktop-100','small-320','iphone-16','fold','ipad'].includes(a[0])))){
  await p.setViewportSize({width:w,height:h});for(const theme of ['dark','light']){if(await p.evaluate(()=>document.documentElement.dataset.theme||'dark')!==theme)await p.locator('.legal-document .theme-toggle').click();
   const q=await p.evaluate(()=>{const back=document.querySelector('.legal-back'),snow=document.querySelector('.winter-toggle-legal'),theme=document.querySelector('.legal-document .theme-toggle');const r=e=>e?.getBoundingClientRect(),a=r(back),b=r(snow),c=r(theme);return {toolbar:!!document.querySelector('.legal-toolbar'),visible:!!b&&b.width>=43&&b.height>=43&&b.width<=45,center:b&&c?Math.abs((b.top+b.bottom-c.top-c.bottom)/2):999,noCollide:b&&c&&a?Math.min(b.left,c.left)>=a.right-1:false,route:back?.getAttribute('href'),noScroll:document.documentElement.scrollWidth<=innerWidth+1,compact:snow?getComputedStyle(snow.querySelector('.winter-toggle-text')).display==='none':false,noindex:document.querySelector('meta[name=robots]')?.content}});
   add('B06',{route:l,device,theme,...q},q.toolbar&&q.visible&&q.center<1&&q.noCollide&&q.compact&&q.route?.includes('#site-footer')&&q.noScroll&&q.noindex==='noindex,nofollow');
   if(l==='privacy.html'&&device==='iphone-16')await screenshot((baseline?'base-':'')+'legal-'+theme);
  }
 }
}
for(const [device,w,h] of (baseline?[devices[7]]:devices.filter(a=>a[1]<1280))){
 await p.setViewportSize({width:w,height:h});await visit('program/');
 for(const theme of ['dark','light']){if(await p.evaluate(()=>document.documentElement.dataset.theme||'dark')!==theme)await p.locator('header .theme-toggle').click();const b=p.locator('.menu-toggle');await b.click();
  const q=await p.evaluate(()=>{const btn=document.querySelector('.menu-toggle'),a=document.querySelector('.arrow-btn.prev').getBoundingClientRect(),b=document.querySelector('.arrow-btn.next').getBoundingClientRect(),r=btn.getBoundingClientRect(),s=getComputedStyle(btn,'::before');return {expanded:btn.getAttribute('aria-expanded'),center:Math.max(Math.abs((r.top+r.bottom-a.top-a.bottom)/2),Math.abs((r.top+r.bottom-b.top-b.bottom)/2)),before:s.content,transform:s.transform,axis:parseFloat(s.top),height:r.height,open:document.querySelector('.nav').classList.contains('open')}});
  await b.click();const closed=await b.getAttribute('aria-expanded')==='false';
  add('B07',{device,theme,...q,closed},q.expanded==='true'&&q.center<.8&&q.before!=='none'&&q.transform!=='none'&&Math.abs(q.axis-q.height/2)<1&&q.open&&closed);
 }
}
for(const [label,opts] of [['reduced',{reduce:'reduce'}],['saveData',{saveData:true}]]){const x=await context(opts),pg=await x.newPage();await pg.goto(host+prefix+'program/',{waitUntil:'domcontentloaded'});const q=await pg.evaluate(()=>({winter:document.documentElement.hasAttribute('data-winter-garland'),snow:!!document.querySelector('.seasonal-snow'),mode:document.documentElement.dataset.trafficMode}));add('B02-state',{label,...q},!q.winter&&!q.snow&&(label!=='saveData'||q.mode==='economy'));await x.close()}
await p.setViewportSize({width:390,height:844});await visit('program/');const snow=p.locator('.winter-toggle-header');if(await snow.getAttribute('aria-pressed')==='true')await snow.click();await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-winter-garland'));add('B02-state',{label:'winter disabled'},!await p.evaluate(()=>document.documentElement.hasAttribute('data-winter-garland')));await p.reload({waitUntil:'domcontentloaded'});add('B02-state',{label:'disabled persisted'},!await p.evaluate(()=>document.documentElement.hasAttribute('data-winter-garland')));
const factor=routes.some(r=>/Фактор[\s\-–—]*[АA]/i.test(fs.readFileSync(path.join(root,r,'index.html'),'utf8')));add('B04',{factor},!factor);
const report={baseline,logs,errors,assets:[...assets]};fs.writeFileSync(path.join(out,baseline?'baseline.json':'candidate.json'),JSON.stringify(report,null,2));const groups={};for(const x of logs){const a=groups[x.gate]||[0,0];a[0]+=Number(x.pass);a[1]++;groups[x.gate]=a}console.log(groups,'errors',errors,'failed',logs.filter(x=>!x.pass).slice(0,18));await browser.close();if(!baseline&&logs.some(x=>!x.pass))process.exit(1);
})().catch(e=>{console.error(e);process.exit(2)});
