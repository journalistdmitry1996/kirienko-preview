/* Target geometry grid. Browser desktop zoom is emulated via CSS viewport / effective DPR.
   This is not a native Chrome zoom-control test. Pinch emulation is separate and labeled. */
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path');
const root=process.env.KIR_WEBROOT||path.resolve(__dirname,'../preview-public'),out=process.env.KIR_OUT||path.resolve('r14-scale-qa'),host='http://preview.test/kirienko-preview/';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.ics':'text/calendar'};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.KIR_CHROMIUM,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
 const c=await b.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1,timezoneId:'Europe/Moscow'});fs.mkdirSync(out,{recursive:true});
 await c.addInitScript(()=>{const D=Date,t=new D('2026-12-25T12:00:00+03:00').getTime();class DT extends D{constructor(...a){super(...(a.length?a:[t]))}static now(){return t}}window.Date=DT;Object.defineProperty(navigator,'connection',{value:Object.assign(new EventTarget(),{effectiveType:'4g',downlink:10,rtt:40,saveData:false}),configurable:true})});
 await c.route('**/*',async r=>{let u=r.request().url();if(!u.startsWith(host))return r.abort();let rel=decodeURIComponent(u.slice(host.length).split('?')[0]);if(!rel||rel.endsWith('/'))rel+='index.html';if(/\.(mp4|mp3)$/i.test(rel))return r.fulfill({status:204,body:''});let f=path.join(root,rel);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(host,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.querySelector('.kir-garland-guide')&&document.documentElement.hasAttribute('data-winter-visible'),null,{timeout:10000});
 const session=await c.newCDPSession(p),rows=[];
 // Use the actual referenced SVG's viewport-mapping rule, including intrinsic
 // meet letterboxing; a mere CSS box match is not proof of drawable continuity.
 const intrinsic={};
 for(const n of ['winter-hero-thread-r5.svg','winter-hero-thread-light-r5.svg','winter-hero-thread-r6.svg','winter-hero-thread-light-r6.svg']){
  const source=fs.readFileSync(path.join(root,'assets',n),'utf8'),vb=source.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  intrinsic[n]={vb,preserve:source.match(/preserveAspectRatio="([^"]+)"/)?.[1]||'xMidYMid meet'};
 }
 const screens=[[320,568],[375,667],[393,852],[600,900],[699,900],[700,900],[701,900],[720,360],[760,400],[761,400],[768,1024],[820,1180],[844,390],[860,744],[980,700],[1024,1366],[1279,800],[1280,800],[1366,768],[1440,900],[1876,860],[1920,1080]];
 const scales=[.8,.9,1,1.1,1.25,1.5],dprs=[1,2],cases=[];
 // Every screen × 6 scale levels × 2 base DPR levels; alternating theme.
 for(let i=0;i<screens.length;i++)for(let j=0;j<scales.length;j++)for(let k=0;k<dprs.length;k++)cases.push({screen:screens[i],zoom:scales[j],baseDpr:dprs[k],light:(i+j+k)%2===1,kind:'desktop-zoom-equivalent'});
 // Both themes on critical actual CSS viewports at the 700px and 760px boundaries; ensure DPR 2, too.
 for(const screen of [[320,568],[393,852],[699,900],[700,900],[701,900],[720,360],[760,400],[761,400],[1366,768],[1876,860],[1920,1080]])for(const light of [false,true])cases.push({screen,zoom:1,baseDpr:2,light,kind:'critical-actual-css-viewport'});
 // Real DevTools visualViewport pinch-scale emulation, distinct from desktop zoom.
 for(const screen of [[393,852],[1876,860]])for(const scale of [1.25,1.5])cases.push({screen,zoom:1,baseDpr:2,light:false,kind:'pinch-emulated',pinch:scale});
 const measure=()=>p.evaluate(intrinsic=>{
  const g=document.querySelector('.kir-garland-guide'),h=document.querySelector('.hero'),H=document.querySelector('.header');
  if(!g||!h||!H)return {missing:true};
  const r=h.getBoundingClientRect(),R=g.getBoundingClientRect(),header=H.getBoundingClientRect(),style=getComputedStyle(h,'::before'),sz=style.backgroundSize.split(',')[1].trim().split(/\s+/).map(parseFloat),pos=parseFloat(style.backgroundPositionX.split(',')[1]),offset=parseFloat(style.backgroundPositionY.split(',')[1]),asset=style.backgroundImage.match(/winter-hero-thread(?:-light)?-r\d+\.svg/)?.[0],source=intrinsic[asset];
  if(!source)return {missing:true,asset};
  const W=source.vb[2],H0=source.vb[3],sx=sz[0]/W,sy=sz[1]/H0,scale=source.preserve==='none'?null:Math.min(sx,sy);
  const mapX=scale??sx,mapY=scale??sy,letterX=(sz[0]-W*mapX)/2,letterY=(sz[1]-H0*mapY)/2,drawableTop=r.top+offset+letterY;
  const wires=[...g.querySelectorAll(':scope>path')].slice(0,2);
  const a=wires.map((e,i)=>{const map=q=>new DOMPoint(q.x,q.y).matrixTransform(e.getScreenCTM());let start=map(e.getPointAtLength(0)),end=map(e.getPointAtLength(e.getTotalLength())),x=pos+letterX+(i===0?4:6)*mapX;return [start.x-(r.left+x),start.y-header.bottom,end.x-(r.right-x),end.y-header.bottom]});
  return {inner:[innerWidth,innerHeight],dpr:devicePixelRatio,pinch:visualViewport?.scale||1,theme:document.documentElement.dataset.theme||'dark',small:matchMedia('(max-width:700px)').matches,errors:a,largest:Math.max(...a.flatMap(v=>v.map(Math.abs))),svgBox:[R.width,R.height],vb:[g.viewBox.baseVal.width,g.viewBox.baseVal.height],guideCount:document.querySelectorAll('.kir-garland-guide').length,header:[H.getBoundingClientRect().width,H.getBoundingClientRect().height],hero:[r.left,r.top,r.width,r.height],scrollWidth:document.documentElement.scrollWidth,scrollY:window.scrollY,phaseOffset:offset,phaseError:Math.abs(drawableTop-header.bottom),asset,preserve:source.preserve,letterboxY:letterY,clip:getComputedStyle(g).clipPath};
 },intrinsic);
 for(let i=0;i<cases.length;i++){
  const q=cases[i],width=Math.round(q.screen[0]/q.zoom),height=Math.round(q.screen[1]/q.zoom),dpr=q.baseDpr*q.zoom;
  await session.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:false});
  await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:q.pinch||1});
  await p.waitForFunction(({width,height,dpr,scale})=>innerWidth===width&&innerHeight===height&&Math.abs(devicePixelRatio-dpr)<.03&&Math.abs(visualViewport.scale-scale)<.03,{width,height,dpr,scale:q.pinch||1},{timeout:4000});
  await p.evaluate(light=>{const r=document.documentElement;if((r.dataset.theme==='light')!==light)document.querySelector('.theme-toggle').click()},q.light);
  // Wait for resize observer and scheduled SVG update, not screenshot wall-clock delay.
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  let v=await measure();
  if(v.missing||!Number.isFinite(v.largest)||v.largest>.35||Math.abs(v.vb[0]-v.svgBox[0])>.05||Math.abs(v.vb[1]-v.svgBox[1])>.05||v.phaseError>.35){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));v=await measure();}
  const pass=!v.missing&&v.guideCount===1&&v.errors.length===2&&Number.isFinite(v.largest)&&v.largest<=.35&&v.phaseError<=.35&&v.preserve==='none'&&Math.abs(v.letterboxY)<.01&&v.theme===(q.light?'light':'dark')&&v.inner[0]===width&&v.inner[1]===height&&Math.abs(v.dpr-dpr)<.03&&Math.abs(v.pinch-(q.pinch||1))<.03;
  rows.push({...q,css:[width,height],effectiveDpr:dpr,...v,pass});
  if(!pass)console.error('FAIL',JSON.stringify(rows.at(-1)));
  if((q.kind==='critical-actual-css-viewport'&&[393,700,701,1876].includes(q.screen[0]))||(q.kind==='desktop-zoom-equivalent'&&q.screen[0]===1876&&q.baseDpr===1&&[.8,.9,1.25,1.5].includes(q.zoom))){
   // Screenshot only after clip / theme transitions settle.
   await p.waitForFunction(()=>{let g=document.querySelector('.kir-garland-guide'),h=document.querySelector('.hero');return [getComputedStyle(g).clipPath,getComputedStyle(h,'::before').clipPath,getComputedStyle(h,'::after').clipPath].every(x=>x==='inset(0px)')},null,{timeout:7000});
   const png=await session.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});fs.writeFileSync(path.join(out,'scale-'+q.screen[0]+'-'+Math.round(q.zoom*100)+'-dpr'+q.baseDpr+'-'+(q.light?'light':'dark')+'.png'),Buffer.from(png.data,'base64'));
  }
  if(i%30===0)console.log('progress',i+1,'/',cases.length);
 }
 const sticky=[];
 await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:1});
 for(const [w,h] of [[393,852],[720,360],[1366,768],[1876,860]]){
  await session.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:false});
  for(const y of [0,48,127,0]){
   await p.evaluate(y=>scrollTo(0,y),y);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
   const v=await measure();const pass=!v.missing&&v.largest<=.35&&v.phaseError<=.35&&v.preserve==='none'&&Math.abs(v.letterboxY)<.01&&Math.abs(v.scrollY-y)<=1;
   sticky.push({w,h,requestedY:y,...v,pass});if(!pass)console.error('STICKY FAIL',JSON.stringify(sticky.at(-1)));
  }
 }
 await b.close();fs.writeFileSync(path.join(out,'scale-results.json'),JSON.stringify({cases:rows,sticky,errors,kind:'viewport/DPR equivalent plus labeled visualViewport pinch emulation'},null,2));
 let maximum=Math.max(...rows.map(x=>Number.isFinite(x.largest)?x.largest:100000));
 console.log(JSON.stringify({total:rows.length,pass:rows.filter(v=>v.pass).length,failed:rows.filter(v=>!v.pass).length,maximum,jsErrors:errors.length,stickyTotal:sticky.length,stickyPass:sticky.filter(v=>v.pass).length,below320:rows.filter(x=>x.css[0]<320).length,overflowBelow320:rows.filter(x=>x.css[0]<320&&x.scrollWidth>x.inner[0]+1).length}));if(rows.some(v=>!v.pass)||sticky.some(v=>!v.pass)||errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
