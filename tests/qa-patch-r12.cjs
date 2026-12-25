const fs=require('fs'),path=require('path'),assert=require('assert');
const {chromium}=require(path.join(process.env.USERPROFILE,'.codex','local-tools','node_modules','playwright'));
const root=path.resolve(__dirname,'../preview-public'),out=process.env.KIR_QA_DIR||path.join(__dirname,'qa-r12-output');fs.mkdirSync(out,{recursive:true});
const host='http://preview.test',prefix='/kirienko-preview/',base=process.argv.includes('--baseline'),routes=['','about/','events/','media/','program/','holiday/','studio/','portfolio/'];
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};
const results=[],errors=[];function add(gate,detail,pass){results.push({gate,...detail,pass:!!pass})}
(async()=>{const b=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true,args:['--no-first-run','--disable-extensions','--disable-background-networking','--mute-audio']});
async function ctx(reduce='no-preference',saveData=false){const c=await b.newContext({viewport:{width:1855,height:860},reducedMotion:reduce,timezoneId:'Europe/Moscow'});
 await c.addInitScript(({saveData})=>{const D=Date,t=new D('2026-12-25T12:00:00+03:00').getTime();class DT extends D{constructor(...a){super(...(a.length?a:[t]))}static now(){return t}};window.Date=DT;if(saveData)Object.defineProperty(navigator,'connection',{value:Object.assign(new EventTarget(),{saveData:true,effectiveType:'4g',downlink:10,rtt:40})})},{saveData});
 await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==host||!u.pathname.startsWith(prefix))return r.abort();let rel=decodeURIComponent(u.pathname).slice(prefix.length);if(!rel||rel.endsWith('/'))rel+='index.html';const f=path.resolve(root,rel);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});if(/\.(mp4|mp3)$/i.test(rel))return r.fulfill({status:204,body:''});return r.fulfill({status:200,contentType:types[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});return c}
const c=await ctx(),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
async function go(r){await p.goto(host+prefix+r,{waitUntil:'domcontentloaded'});await p.waitForTimeout(120)}
const dims=base?[[1855,860],[390,844]]:[[1855,860],[1686,782],[1484,688],[1280,860],[860,744],[393,852],[320,568],[360,740],[720,360]];
for(const r of (base?['','events/','holiday/']:routes)){
 await go(r);
 for(const theme of ['dark','light']){
  if(await p.evaluate(()=>document.documentElement.dataset.theme||'dark')!==theme)await p.locator('header .theme-toggle').click();
  for(const [w,h] of dims){
   await p.setViewportSize({width:w,height:h});await p.waitForTimeout(120);if(!base&&(r===''||w>=1280))await p.waitForFunction(()=>!!document.querySelector('.kir-garland-guide'),{timeout:1600}).catch(()=>{});
   const q=await p.evaluate(()=>{const H=document.querySelector('header.header'),hero=document.querySelector('.hero'),svg=H.querySelector('.kir-garland-guide'),hr=H.getBoundingClientRect(),active=H.querySelector('.nav a[aria-current="page"],.nav a.current');const wires=svg?[...svg.querySelectorAll(':scope > path.kir-garland-wire-a,:scope > path.kir-garland-wire-b')]:[];
    const pts=wires.map(z=>[z.getPointAtLength(0),z.getPointAtLength(z.getTotalLength())].map(p=>[p.x,p.y]));
    const pendants=svg?[...svg.querySelectorAll('.kir-garland-pendant')]:[];
    // Every hanging pendant starts on a real line. Sampling the exact SVG curve makes this independent of width and link location.
    const attached=pendants.every(g=>{const x=Number(g.dataset.attachX),y=Number(g.dataset.attachY);return wires.some(z=>typeof z.isPointInStroke==='function'?z.isPointInStroke(new DOMPoint(x,y)):false)});
    const noText=wires.every(z=>{if(!active||!active.getClientRects().length)return true;const a=document.createRange();a.selectNodeContents(active);const t=a.getBoundingClientRect();for(let i=0,l=z.getTotalLength();i<l;i+=2){const p=z.getPointAtLength(i),x=p.x+hr.left,y=p.y+hr.top;if(x>t.left-1&&x<t.right+1&&y>t.top-1&&y<t.bottom+1)return false}return true});
    const before=hero?getComputedStyle(hero,'::before'):null,after=hero?getComputedStyle(hero,'::after'):null;
    const connected=pts.length===2&&pts.every(k=>k[0][0]<10&&k[1][0]>hr.width-10&&Math.abs(k[0][1]-hr.height)<=1.1&&Math.abs(k[1][1]-hr.height)<=1.1);
    const near=hero?[...hero.querySelectorAll('.hero-content h1,.hero-lead,.home-actions,.hero-utility button')].map(e=>e.getBoundingClientRect()):[],r=hero?.getBoundingClientRect();
    const safeFlakes=!!before&&near.every(z=>z.width===0||z.bottom<=r.bottom-parseFloat(before.backgroundSize.split(',')[0].trim().split(' ').at(-1))||z.left>=r.left+parseFloat(before.width)-.75&&z.right<=r.right-parseFloat(before.width)+.75);
    const bank=document.querySelector('.winter-edge'),drift=bank?.querySelector('.winter-drift'),bankR=bank?.getBoundingClientRect(),clicks=[...document.querySelectorAll('.site-footer a,.site-footer button,.site-footer summary')].filter(e=>e.getBoundingClientRect().width>0&&(!e.closest('details:not([open])')||e.tagName==='SUMMARY'));
    const footerSafe=!!bankR&&clicks.every(e=>e.getBoundingClientRect().bottom<=bankR.top+.5);
    return {w:innerWidth,theme:document.documentElement.dataset.theme||'dark',guide:!!svg,active:active?.textContent,wirePts:pts,connected,pendants:pendants.length,attached,noText,cssPendantOpacity:getComputedStyle(H,'::after').opacity,heroSnowflake:before?.backgroundImage?.includes('winter-hero-snowflake'),heroSide:!!before&&before.pointerEvents==='none'&&after.pointerEvents==='none',safeFlakes,footerSafe,driftOpacity:drift?getComputedStyle(drift).opacity:null,driftFill:drift?getComputedStyle(drift).fill:null,crest:drift?.getAttribute('d').match(/[QC]/g)?.length||0,bankHeight:bankR?.height,noScroll:document.documentElement.scrollWidth<=innerWidth+1}
   });
   const k={route:r||'home',theme,w,h};
   if(r==='')add('B09-home',{...k,...q},q.guide&&q.connected&&q.heroSnowflake&&q.heroSide&&q.safeFlakes&&q.attached&&Number(q.cssPendantOpacity)===0&&q.noScroll);
   else if(w>=1280)add('B09-active',{...k,...q},q.guide&&q.pendants>=3&&q.attached&&q.noText&&Number(q.cssPendantOpacity)===0&&q.noScroll);
   add('B11',{...k,opacity:q.driftOpacity,fill:q.driftFill,crest:q.crest,footerSafe:q.footerSafe,height:q.bankHeight},Number(q.driftOpacity)>=.92&&q.driftFill?.includes('winter-drift-tone')&&q.crest>=9&&q.footerSafe&&q.bankHeight===102);
   if(w===1855&&r&&r!=='home'){await p.locator('header.header').screenshot({path:path.join(out,(base?'base-':'')+'active-'+r.replace('/','')+'-'+theme+'.png'),animations:'disabled'});}
   if(r===''&&[1855,393,320,360,720].includes(w)){await p.screenshot({path:path.join(out,(base?'base-':'')+'home-connection-'+w+'-'+theme+'.png'),animations:'disabled'});await p.locator('.hero').screenshot({path:path.join(out,(base?'base-':'')+'hero-end-'+w+'-'+theme+'.png'),animations:'disabled'});}
  }
 }
}
for(const [w,h] of [[1855,860],[393,852],[860,744]]){
 await p.setViewportSize({width:w,height:h});await go('holiday/');
 const distinct=await p.evaluate(()=>{const card=document.querySelector('.holiday-card'),photos=[...document.querySelectorAll('.holiday-format-photo img')].map(e=>e.src);const bg=getComputedStyle(card).backgroundImage,link=card.querySelector('a[data-film]');return {bg,distinct:bg.includes('kir-holiday-live-promo-r12.webp')&&!photos.some(x=>bg.includes(x.split('/').pop())),link:link.getAttribute('href')}});
 add('B12-distinct-preview',{w,...distinct},distinct.distinct&&distinct.link.endsWith('/promo.mp4'));
 await p.locator('.holiday-card').screenshot({path:path.join(out,'holiday-preview-'+w+'.png'),animations:'disabled'});
 await go('portfolio/');const opener=p.locator('.photo-grid a[data-gallery]').first();await opener.click();await p.locator('.gallery-viewer[open]').waitFor({state:'visible'});const button=p.locator('.gallery-viewer .gallery-close');
 const hit=await button.evaluate(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {clickable:t===e||e.contains(t),w:r.width,h:r.height,menu:!!e.closest('dialog[open]')}});
 await button.click();const closed=await p.locator('.gallery-viewer[open]').count()===0;
 add('portfolio-gallery-close',{w,...hit,closed},hit.clickable&&hit.menu&&closed);
}
await p.setViewportSize({width:393,height:852});await go('');await p.locator('.author-credit summary').click();
const footerDetail=await p.evaluate(()=>{const bank=document.querySelector('.winter-edge').getBoundingClientRect(),link=document.querySelector('.author-messengers a'),r=link.getBoundingClientRect();const q=document.querySelector('.author-credit details');return {open:q.open,linkBottom:r.bottom,bankTop:bank.top,pass:q.open&&r.bottom<=bank.top+.5};});
add('B11-open-author',footerDetail,footerDetail.pass);await p.locator('.author-credit summary').click();
await p.setViewportSize({width:393,height:852});await go('');await p.locator('.winter-toggle-header').click();await p.waitForFunction(()=>!document.querySelector('.kir-garland-guide')&&!document.querySelector('.winter-edge')&&!document.documentElement.hasAttribute('data-winter-garland'));const disabled=await p.evaluate(()=>!document.querySelector('.kir-garland-guide')&&!document.querySelector('.winter-edge')&&!document.documentElement.hasAttribute('data-winter-garland'));add('winter-toggle',{disabled},disabled);
for(const [label,mode,save] of [['reduced','reduce',false],['economy','no-preference',true]]){const x=await ctx(mode,save),pg=await x.newPage();await pg.goto(host+prefix,{waitUntil:'domcontentloaded'});await pg.waitForTimeout(120);const q=await pg.evaluate(()=>({guide:!!document.querySelector('.kir-garland-guide'),snow:!!document.querySelector('.winter-edge'),winter:document.documentElement.hasAttribute('data-winter-garland')}));add(label,q,!q.guide&&!q.snow&&!q.winter);await x.close()}
fs.writeFileSync(path.join(out,base?'baseline-b09-b11.json':'candidate-b09-b11.json'),JSON.stringify({results,errors},null,2));const sums={};for(const q of results){const x=sums[q.gate]||[0,0];x[0]+=Number(q.pass);x[1]++;sums[q.gate]=x}console.log(sums,'errors',errors,'failed',results.filter(x=>!x.pass).slice(0,9));await b.close();if(!base&&results.some(x=>!x.pass))process.exit(1)
})().catch(e=>{console.error(e);process.exit(2)});
