/* Local Pages-entry browser checks; external navigation/media are blocked. */
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const root=fs.realpathSync(process.env.KIR_WEBROOT||path.resolve(__dirname,'../preview-public'));
const out=process.env.KIR_OUT||path.resolve('r15-content-qa'),base='http://preview.test/kirienko-preview/';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.ics':'text/calendar'};
(async()=>{
  const b=await chromium.launch({executablePath:process.env.KIR_CHROMIUM,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
  fs.mkdirSync(out,{recursive:true});
  const checks=[],errors=[],external=[];
  const check=(name,pass,details=null)=>checks.push({name,pass:!!pass,details});
  try{
    for(const [width,height,dpr] of [[320,568,1],[393,852,3],[720,360,1],[768,1024,2],[1366,768,1],[1876,860,1],[1501,688,1.25]]){
      for(const light of [false,true]){
        const name=width+'x'+height+'@'+dpr+(light?'-light':'-dark');
        const ctx=await b.newContext({viewport:{width,height},deviceScaleFactor:dpr});
        await ctx.addInitScript(light=>{if(light)localStorage.setItem('kirienko-color-theme','light')},light);
        await ctx.route('**/*',r=>{
          if(!r.request().url().startsWith(base)){external.push(r.request().url());return r.abort()}
          const p=decodeURIComponent(new URL(r.request().url()).pathname.slice('/kirienko-preview/'.length));
          if(/\.(mp4|mp3)$/i.test(p))return r.fulfill({status:204,body:''}); // layout-only, no playback
          const f=path.resolve(root,p.endsWith('/')||!p?p+'index.html':p);
          if(f!==root&&!f.startsWith(root+path.sep))return r.abort();
          if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});
          return r.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});
        });
        const p=await ctx.newPage();
        p.on('pageerror',e=>errors.push(name+': '+String(e)));
        for(const route of ['', 'about/', 'media/', 'portfolio/','events/','program/','holiday/','studio/']){
          await p.goto(base+route+'?v=20261229-r21b-tz6');
          const m=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,heads:document.querySelectorAll('h1').length,disabled:!!document.querySelector('#request-preview fieldset[disabled]'),noindex:document.querySelector('meta[name=robots]')?.content?.includes('noindex'),csp:document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth&&!(i.closest('dialog:not([open])')&&!i.getAttribute('src'))).map(i=>i.src)}));
          check(name+' '+route+' document contract',m.scroll<=m.width+1&&m.heads===1&&m.disabled&&m.noindex&&!!m.csp&&!m.broken.length,m);
          if([393,1366].includes(width)&&['','about/','media/'].includes(route))await p.screenshot({path:path.join(out,name+'-'+(route.replace('/','')||'home')+'.png'),fullPage:true,animations:'disabled'});
        }
        await p.goto(base+'about/?v=20261229-r21b-tz6#accordina');
        check(name+' legacy accordina anchor',await p.locator('#accordina').count()===1);
        await p.locator('a[href*="#accordina"]').first().click();
        await p.waitForURL(/\/media\/.*#accordina$/);
        check(name+' accordina target',await p.locator('#accordina').count()===1);
        await p.locator('a[href*="#video-feedback"]').first().click();
        await p.waitForURL(/\/portfolio\/.*#video-feedback$/);
        check(name+' canonical feedback target',await p.locator('#video-feedback').count()===1);
        await p.goto(base+'media/?v=20261229-r21b-tz6');
        const grid=await p.locator('#media-videos').evaluate(e=>({count:e.querySelectorAll('.promo-tile').length,columns:getComputedStyle(e).gridTemplateColumns.split(' ').length,overflow:e.scrollWidth>e.clientWidth+1}));
        check(name+' six clip layouts',grid.count===6&&grid.columns===(width<=600?1:width<=960?2:3)&&!grid.overflow,grid);
        await p.goto(base+'holiday/?v=20261229-r21b-tz6');
        check(name+' holiday order',JSON.stringify(await p.locator('.holiday-format').evaluateAll(a=>a.map(e=>e.id)))===JSON.stringify(['corporate','festivals','weddings','private-events']));
        const actions=await p.locator('.holiday-review-actions').evaluate(e=>({count:e.querySelectorAll('a').length,scroll:e.scrollWidth,client:e.clientWidth}));
        check(name+' holiday review CTA',actions.count===2&&actions.scroll<=actions.client+1,actions);
        await p.locator('.holiday-review-actions a[href*="#private-reviews"]').click();
        await p.waitForURL(/\/portfolio\/.*#private-reviews$/);
        const review=await p.locator('#private-reviews').evaluate(e=>({count:e.querySelectorAll('[data-film]').length,scroll:e.scrollWidth,client:e.clientWidth,positive:e.getBoundingClientRect().height>0}));
        check(name+' private review target',review.count===2&&review.scroll<=review.client+1&&review.positive,review);
        check(name+' five full review links',await p.locator('a[data-film][href*="-r21-full.mp4"]').count()===5);
        check(name+' medal block',await p.locator('.recognition-medals').count()===1);
        await p.goto(base+'studio/?v=20261229-r21b-tz6');
        check(name+' studio gallery',await p.locator('.studio-gallery-grid img').count()===3);
        await p.goto(base+'?v=20261229-r21b-tz6');
        await p.locator('#traffic-preference').selectOption('economy');
        check(name+' manual economy',await p.locator('html').getAttribute('data-traffic-mode')==='economy');
        await p.locator('#traffic-preference').selectOption('full');
        check(name+' manual full',await p.locator('html').getAttribute('data-traffic-mode')==='normal');
        await p.goto(base+'about/?v=20261229-r21b-tz6');
        check(name+' manual full session',await p.locator('#traffic-preference').inputValue()==='full'&&await p.locator('html').getAttribute('data-traffic-mode')==='normal');
        await p.locator('#traffic-preference').selectOption('auto');
        check(name+' auto restored',await p.locator('html').getAttribute('data-traffic-preference')==='auto');
        if([393,1366].includes(width))await p.screenshot({path:path.join(out,name+'-traffic.png'),fullPage:true,animations:'disabled'});
        await ctx.close();
      }
    }
    check('no page errors',errors.length===0,errors);
    check('no unexpected requests to external services',external.length===0,external);
  }finally{await b.close();fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({checks,errors,external},null,2))}
  console.log(JSON.stringify({total:checks.length,passed:checks.filter(c=>c.pass).length,failed:checks.filter(c=>!c.pass).length}));
  if(checks.some(c=>!c.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
