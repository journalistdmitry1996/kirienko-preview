const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path');
const root=process.env.KIR_WEBROOT||path.resolve(__dirname,'../preview-public'),output=process.env.KIR_OUT||path.resolve('r14-qa'),host='http://preview.test/kirienko-preview/';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.ics':'text/calendar'};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.KIR_CHROMIUM,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
 fs.mkdirSync(output,{recursive:true});
 const cases=[[1876,860,1,false,'wide-dark'],[1366,768,1,false,'laptop-dark'],[1876,860,1,true,'wide-light'],[393,852,1,false,'mobile-dark'],[720,360,1,false,'landscape'],[2084,956,.9,false,'zoom90'],[1501,688,1.25,false,'zoom125']];
 const result=[],checks=[],errors=[];const check=(name,pass,details=null)=>{checks.push({name,pass:!!pass,details});if(!pass)console.error('FAIL',name,JSON.stringify(details));};
 for(const [w,h,dpr,light,label] of cases){
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,timezoneId:'Europe/Moscow'});
 await c.addInitScript(({light})=>{const D=Date,t=new D('2026-12-25T12:00:00+03:00').getTime();class DT extends D{constructor(...a){super(...(a.length?a:[t]))}static now(){return t}}window.Date=DT;Object.defineProperty(navigator,'connection',{value:Object.assign(new EventTarget(),{effectiveType:'4g',downlink:10,rtt:40,saveData:false}),configurable:true});if(light)localStorage.setItem('kirienko-color-theme','light')},{light});
 await c.route('**/*',async r=>{let u=r.request().url();if(!u.startsWith(host))return r.abort();let rel=decodeURIComponent(u.slice(host.length).split('?')[0]);if(!rel||rel.endsWith('/'))rel+='index.html';if(/\.(mp4|mp3)$/i.test(rel))return r.fulfill({status:204,body:''});let f=path.join(root,rel);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>{
  // Capture actual computed interpolation of all three reveal regions, not their target CSS values.
  const scan=()=>{
   const r=document.documentElement,h=document.querySelector('.hero'),g=document.querySelector('.kir-garland-guide');
   const parts=value=>String(value).replace('inset(','').replace(')','').trim().split(/\s+/), len=(s,scale)=>s?.endsWith('%')?parseFloat(s)*scale/100:parseFloat(s)||0;
   const expanded=a=>a.length===1?[a[0],a[0],a[0],a[0]]:a.length===2?[a[0],a[1],a[0],a[1]]:a.length===3?[a[0],a[1],a[2],a[1]]:a;
   if(h&&g&&r.hasAttribute('data-winter-garland')){
    const R=h.getBoundingClientRect(),G=g.getBoundingClientRect();
    const right=expanded(parts(getComputedStyle(g).clipPath))[1],clipEdge=G.right-len(right,G.width);
    const leftBottom=expanded(parts(getComputedStyle(h,'::before').clipPath))[2],rightBottom=expanded(parts(getComputedStyle(h,'::after').clipPath))[2];
    const l=R.height-len(leftBottom,R.height),rr=R.height-len(rightBottom,R.height);
    const wires=[...g.querySelectorAll(':scope > path')].slice(0,2);
    if(wires.length===2){
     const x1=wires.map(w=>new DOMPoint(w.getPointAtLength(0).x,w.getPointAtLength(0).y).matrixTransform(w.getScreenCTM()).x);
     const x2=wires.map(w=>{const a=w.getPointAtLength(w.getTotalLength());return new DOMPoint(a.x,a.y).matrixTransform(w.getScreenCTM()).x});
     window.qaFrames.push({t:performance.now(),l,rr,clipEdge,minLeft:Math.max(...x1),maxRight:Math.max(...x2),visible:r.hasAttribute('data-winter-visible')});
    }
   }
   requestAnimationFrame(scan);
  };
  window.qaFrames=[];requestAnimationFrame(scan);
 });
 await p.goto(host,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>{const h=document.querySelector('.hero'),g=document.querySelector('.kir-garland-guide');return g&&document.documentElement.hasAttribute('data-winter-visible')&&[getComputedStyle(g).clipPath,getComputedStyle(h,'::before').clipPath,getComputedStyle(h,'::after').clipPath].every(x=>x==='inset(0px)'||x==='inset(0%)');},null,{timeout:10000});
 const m=await p.evaluate(()=>{
 const H=document.querySelector('header'),S=document.querySelector('.kir-garland-guide'),hero=document.querySelector('.hero'),rect=e=>{let r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}},style=getComputedStyle(hero,'::before'),size=parseFloat(style.backgroundSize.split(',')[1]),pos=parseFloat(style.backgroundPositionX.split(',')[1]);
 let a=[...S.querySelectorAll(':scope > path')].slice(0,2).map((e,i)=>{const map=q=>new DOMPoint(q.x,q.y).matrixTransform(e.getScreenCTM());let start=map(e.getPointAtLength(0)),end=map(e.getPointAtLength(e.getTotalLength())),x=pos+size*(i===0?.4:.6),left=hero.getBoundingClientRect().left+x,right=hero.getBoundingClientRect().right-x,top=hero.getBoundingClientRect().top;return {start:{x:start.x,y:start.y},end:{x:end.x,y:end.y},expected:{left,right,top},errors:[start.x-left,start.y-top,end.x-right,end.y-top]};});
 return {header:rect(H),svg:rect(S),hero:rect(hero),viewBox:S.getAttribute('viewBox'),preserve:S.getAttribute('preserveAspectRatio'),size,pos,border:getComputedStyle(H).borderBottomWidth,clip:getComputedStyle(S).clipPath,pseudoClip:style.clipPath,matchedSmall:matchMedia('(max-width:700px)').matches,paths:a,overflow:getComputedStyle(H).overflow};
 });
 if(['wide-dark','mobile-dark','wide-light'].includes(label))await p.screenshot({path:path.join(output,label+'.png')});
 check(label+' 4 exact subpixel joins',m.paths.length===2&&m.paths.every(x=>x.errors.every(n=>Math.abs(n)<.35)),m.paths);
 check(label+' viewBox and clipping',m.preserve==='none'&&m.svg.bottom>=m.hero.y&&m.svg.bottom-m.hero.y<=2.1&&m.clip==='inset(0px)',[m.viewBox,m.clip,m.svg.bottom-m.hero.y]);
 let frames=await p.evaluate(()=>window.qaFrames.splice(0));
 const violations=f=>f.filter(x=>(x.l>1.5&&x.clipEdge+1<x.minLeft)||(x.rr>1.5&&x.clipEdge+1<x.maxRight));
 check(label+' introduction never suspends visible side thread',frames.length>5&&!violations(frames).length,violations(frames).slice(0,4));
 await p.locator('.winter-toggle-header').evaluate(e=>e.click());
 await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-winter-garland')&&!document.querySelector('.kir-garland-guide'),null,{timeout:6000});
 frames=await p.evaluate(()=>window.qaFrames.splice(0));check(label+' withdrawal never suspends visible side thread',frames.length>5&&!violations(frames).length,violations(frames).slice(0,4));
 const off=await p.evaluate(()=>{let a=document.querySelector('header').getBoundingClientRect(),h=document.querySelector('.hero').getBoundingClientRect();return {w:a.width,h:a.height,top:h.top,snow:!!document.querySelector('.seasonal-snow'),bank:!!document.querySelector('.winter-edge'),guide:!!document.querySelector('.kir-garland-guide'),side:getComputedStyle(document.querySelector('.hero'),'::before').backgroundImage,pressed:document.querySelector('.winter-toggle-header').getAttribute('aria-pressed')}});
 check(label+' stable layout and no residual decor',off.w===m.header.w&&off.h===m.header.h&&off.top===m.hero.y&&!off.snow&&!off.bank&&!off.guide&&off.pressed==='false'&&!off.side.includes('winter-hero'),off);
 if(label==='wide-dark'){
  await p.locator('.winter-toggle-header').evaluate(e=>e.click());await p.waitForFunction(()=>document.documentElement.hasAttribute('data-winter-visible'));await p.waitForTimeout(380);
  await p.locator('.winter-toggle-header').evaluate(e=>e.click());await p.waitForTimeout(120);
  await p.locator('.winter-toggle-header').evaluate(e=>e.click());
  await p.waitForFunction(()=>{let g=document.querySelector('.kir-garland-guide'),h=document.querySelector('.hero');return g&&[getComputedStyle(g).clipPath,getComputedStyle(h,'::after').clipPath].every(x=>x==='inset(0px)')},null,{timeout:7000});
  await p.waitForTimeout(600);frames=await p.evaluate(()=>window.qaFrames.splice(0));check('interrupted directions preserve connected wire and one guide',frames.length>5&&!violations(frames).length&&await p.locator('.kir-garland-guide').count()===1,violations(frames).slice(0,4));
 }
 result.push({label,...m,off});await c.close();}
 check('no JS errors',!errors.length,errors);
 await b.close();fs.writeFileSync(path.join(output,'measurements.json'),JSON.stringify(result,null,2));fs.writeFileSync(path.join(output,'join-checks.json'),JSON.stringify({checks,errors},null,2));for(const q of result)console.log(q.label,q.paths.map(x=>x.errors.map(n=>n.toFixed(3))));console.log(JSON.stringify({gates:checks.length,passed:checks.filter(c=>c.pass).length,failed:checks.filter(c=>!c.pass)}));if(checks.some(c=>!c.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
