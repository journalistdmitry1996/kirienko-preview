// Economy mode: corroborated network evidence, forgiving initial-load limits and recovery hysteresis.
(() => {
  'use strict';
  const root=document.documentElement;
  const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
  const home=/(?:\/|\/index\.html)$/.test(location.pathname)&&!/(?:about|events|media|program|holiday|studio|portfolio)\/(?:index\.html)?$/.test(location.pathname);
  const readyLimits=home?{normal:4500,weak4g:5900,fast3g:6400}:{normal:4900,weak4g:6300,fast3g:6800};
  let ready=document.readyState!=='loading',timingSlow=false,networkReason='',candidate='',since=0,recheckTimer,notice,dismissTimer,lastReason='';
  function tier(){
    const c=connection||{};
    if(c.effectiveType==='3g'||(c.downlink>0&&c.downlink<=1.6))return 'fast3g';
    if((c.downlink>0&&c.downlink<=3)||c.rtt>=140)return 'weak4g';
    return 'normal';
  }
  function slow3g(c){
    return c.effectiveType==='3g'&&(!Number.isFinite(c.downlink)||c.downlink<=1);
  }
  function immediate(){
    const c=connection||{};
    if(c.saveData===true)return 'save-data';
    if(c.effectiveType==='slow-2g'||c.effectiveType==='2g')return 'network';
    // A real slow-3G startup blocks media immediately; a downgrade during playback is confirmed.
    if(slow3g(c)&&(root.dataset.trafficMode!=='normal'||networkReason))return 'network';
    return '';
  }
  function stable(kind,wait){
    const now=performance.now();
    if(candidate!==kind){candidate=kind;since=now;}
    const remaining=wait-(now-since);
    if(remaining<=0)return true;
    recheckTimer=setTimeout(sync,Math.ceil(remaining));
    return false;
  }
  function updateNetwork(){
    clearTimeout(recheckTimer);
    const direct=immediate(),c=connection||{};
    if(direct){networkReason=direct;candidate='';return;}
    const lowRate=slow3g(c)||(c.downlink>0&&c.downlink<=1);
    const highDelay=Number.isFinite(c.rtt)&&c.rtt>=500;
    // A provider's bandwidth / RTT estimate can jump temporarily even on fast Wi-Fi.
    if(lowRate||highDelay){
      if(networkReason){networkReason='network';candidate='';}
      else if(stable('weak',lowRate?3500:6500)){networkReason='network';candidate='';}
      return;
    }
    // Do not restart video the instant a weak connection reports one good sample.
    if(networkReason){
      if(stable('recovery',12000)){networkReason='';candidate='';}
    } else candidate='';
  }
  function slowInitialLoad(){
    const get=type=>performance.getEntriesByType?.(type)||[];
    const nav=get('navigation')[0];
    if((nav?.domContentLoadedEventStart||performance.now())<=readyLimits[tier()])return false;
    const slow=new Set();
    // CPU work, late paint and a single stalled request are insufficient evidence.
    // Check only distinct same-origin transfers during initial loading; exclude cached and media entries.
    for(const entry of [...get('navigation'),...get('resource')]){
      if(!entry.name||!(entry.transferSize>0&&entry.requestStart>0&&entry.responseStart>=entry.requestStart))continue;
      const url=new URL(entry.name,location.href);
      if(url.origin!==location.origin||/^(?:audio|video)$/.test(entry.initiatorType)||/\.(?:mp4|mov|webm|mp3|ogg|m4a|wav)$/i.test(url.pathname))continue;
      const wait=entry.responseStart-entry.requestStart,receive=entry.responseEnd-entry.responseStart;
      if(wait>=1100||(receive>=1400&&entry.transferSize>=65536&&entry.transferSize*8/receive<=800))slow.add(url.pathname);
      if(slow.size>=2)return true;
    }
    return false;
  }
  function hide(){clearTimeout(dismissTimer);notice?.remove();notice=null;}
  function show(why){
    hide();if(!why||!document.body)return;
    notice=document.createElement('aside');notice.className='traffic-notice';
    const msg=document.createElement('span');msg.setAttribute('role','status');
    msg.textContent=why==='network'?'Низкая скорость соединения. Включен режим экономии трафика.':why==='timing'?'Подтверждена медленная загрузка. Включен режим экономии трафика.':'Включен режим экономии трафика по настройкам браузера.';
    const close=document.createElement('button');close.type='button';close.className='traffic-notice-close';close.setAttribute('aria-label','Закрыть уведомление');close.textContent='×';close.addEventListener('click',hide);
    notice.append(msg,close);document.body.append(notice);dismissTimer=setTimeout(hide,8500);
  }
  function sync(){
    updateNetwork();
    const old=root.dataset.trafficMode;
    const why=immediate()||networkReason||(timingSlow?'timing':'');
    // During initial classification defer hero fetch; an already running hero is not
    // stopped during a short network pulse. The other page controls stay usable.
    const mode=why?'economy':ready&&(candidate!=='weak'||old==='normal')?'normal':'pending';
    root.dataset.trafficMode=mode;
    if(why)root.dataset.trafficReason=why;else delete root.dataset.trafficReason;
    if(document.body&&why!==lastReason){lastReason=why;show(why);}
    if(old!==mode)window.dispatchEvent(new Event('kir:trafficchange'));
  }
  function loaded(){
    ready=true;
    if(!immediate()&&!networkReason)timingSlow=slowInitialLoad();
    sync();
  }
  sync();
  if(ready)loaded();
  else document.addEventListener('DOMContentLoaded',loaded,{once:true});
  connection?.addEventListener?.('change',sync);
  window.addEventListener('pageshow',event=>{
    if(event.persisted)candidate='';
    sync();
  });
})();

(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'kirienko-color-theme';
  const buttonSelector = '.theme-toggle';
  const metaSelector = 'meta[name="theme-color"]';
  function preferred() {
    try { return localStorage.getItem(key) === 'light' ? 'light' : 'dark'; }
    catch { return 'dark'; }
  }
  function set(theme) {
    root.toggleAttribute('data-theme', theme === 'light');
    if (theme === 'light') root.dataset.theme = 'light';
    const meta = document.querySelector(metaSelector);
    if (meta) meta.content = theme === 'light' ? '#f0e3cb' : '#121210';
    document.querySelectorAll(buttonSelector).forEach(button => {
      button.setAttribute('aria-pressed', String(theme === 'light'));
      button.title = theme === 'light' ? 'Включить темную тему' : 'Включить светлую тему';
      button.hidden = false;
    });
  }
  set(preferred());
  document.addEventListener('DOMContentLoaded', () => {
    set(root.dataset.theme === 'light' ? 'light' : 'dark');
    document.querySelectorAll(buttonSelector).forEach(button => button.addEventListener('click', () => {
      const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(key, theme); } catch { /* This page can still switch. */ }
      set(theme);
    }));
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) set(preferred()); });
  window.addEventListener('pageshow', event => { if (event.persisted) set(preferred()); });
})();

(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 650px)');
  const fine = matchMedia('(pointer: fine)');
  const snowKey = 'kirienko-winter-off';
  const testSeason = typeof location !== 'undefined' &&
    location.hostname === 'journalistdmitry1996.github.io' &&
    new URLSearchParams(location.search).get('winter-preview') === '1';
  let disabledByUser = false;
  const toggles = [];
  function readSnowPreference() {
    try { disabledByUser=localStorage.getItem(snowKey)==='1'; } catch { /* In-memory fallback. */ }
  }
  function makeSwitch(kind, parent) {
    if (!parent) return;
    const button=elt('button','winter-toggle winter-toggle-'+kind);
    button.type='button';
    button.hidden=true;
    button.setAttribute('aria-label','Зимний эффект');
    const icon=elt('span','winter-toggle-icon','❄');icon.setAttribute('aria-hidden','true');
    const title=elt('span','winter-toggle-text','Зимний эффект');
    button.append(icon,title);
    parent.append(button);toggles.push({button,title,kind});
    button.addEventListener('click',()=>{
      if (motion.matches || document.documentElement.dataset.trafficMode==='economy') return;
      disabledByUser=!disabledByUser;
      try { localStorage.setItem(snowKey,disabledByUser?'1':'0'); } catch { /* In-memory fallback. */ }
      sync();
    });
  }
  function syncSwitches(inSeason) {
    document.documentElement.toggleAttribute('data-winter-available',inSeason);
    for (const {button,title,kind} of toggles) {
      button.hidden=!inSeason;
      const economy=document.documentElement.dataset.trafficMode==='economy';
      button.disabled=motion.matches||economy;
      button.setAttribute('aria-pressed',String(!disabledByUser && !motion.matches && !economy));
      button.title=economy?'Зимний эффект отключен в режиме экономии трафика':motion.matches?'Системная настройка уменьшает движение':disabledByUser?'Включить зимний эффект':'Выключить зимний эффект';
      button.setAttribute('aria-label',button.title); title.textContent=kind==='menu' && !motion.matches ? button.title : 'Зимний эффект';
    }
  }
  const colors = {dark:'#faf8f4', light:'#fdfbf8'};
  const root = document.documentElement;
  let layer, context, bank, status, frame = 0, timer = 0, last = 0;
  let w = 0, h = 0, settled = 0, visibleDepth = 0, flakes = [], modal = false;
  let cachedRect, dirty = true;
  let pointer = {x:-1000, y:-1000};
  function isSnowSeason(date) {
    return (date.getMonth() === 11 && date.getDate() >= 25) ||
           (date.getMonth() === 0 && date.getDate() <= 12);
  }
  function elt(tag, cls, value) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value) node.textContent = value;
    return node;
  }
  const radii = [19,14,10];
  const maxSettled = 18;
  const growthPerFlake = .6;
  const driftDepth = () => 4 + visibleDepth * 4.8;
  let scene, drift, targetMark, preview, trail, shadow, face, loose, stack = [], drag = null;
  let bankBox, tracePoints=[];
  let lastPoint = null, heading = null, travel = 0, turn = 0, touchId = null;
  let gestureTimer;
  const svgNS = 'http://www.w3.org/2000/svg';
  const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
  function svg(tag, cls) {
    const e = document.createElementNS(svgNS,tag);
    if (cls) e.setAttribute('class',cls);
    return e;
  }
  function attrs(e, values) {
    for (const [k,v] of Object.entries(values)) e.setAttribute(k,String(v));
  }
  function resetGesture() {
    clearTimeout(gestureTimer);
    lastPoint=null; heading=null; travel=0; turn=0;
    if (preview) preview.setAttribute('r','0');
    if (trail) trail.setAttribute('d','');
    tracePoints=[];
  }
  function resetBank() {
    resetGesture();
    loose=null; stack=[]; drag=null; touchId=null; settled=0;visibleDepth=0;bankBox=null;
  }
  function frameForBank() {
    const r=scene.getBoundingClientRect();
    return {w:r.width||1,h:r.height||1};
  }
  function target(index, box=frameForBank()) {
    return {x:box.w-Math.min(95,box.w*.19),y:box.h-[29,56,75][index]};
  }
  function paintDrift() {
    if (!bankBox || !drift) return;
    const {w,h}=bankBox, top=h-driftDepth();
    attrs(drift,{d:'M0 '+(top+2)+' Q '+w*.12+' '+(top-8)+' '+w*.24+' '+top+' T '+w*.53+' '+(top-1)+' T '+w*.78+' '+(top-2)+' T '+w+' '+(top+1)+' V '+h+' H 0 Z'});
  }
  function paintBall(node,x,y,spin=0) {
    attrs(node,{cx:x,cy:y});
    node.winterGrain?.setAttribute('transform','translate('+x+' '+y+') rotate('+spin+')');
  }
  function refreshBank() {
    if (!bank) return;
    const box=bankBox=frameForBank(), w=box.w, h=box.h;
    attrs(scene,{viewBox:'0 0 '+w+' '+h});
    paintDrift();
    const base=target(0,box);
    attrs(shadow,{cx:base.x,cy:base.y+18});
    bank.dataset.stage=String(stack.length);
    bank.dataset.depth=String(settled);
    stack.forEach((ball,i)=>{const p=target(i,box);paintBall(ball,p.x,p.y);});
    if (loose && !drag) {
      loose.x=clamp(loose.x,loose.r+3,w-loose.r-3);
      loose.y=clamp(loose.y,loose.r+3,h-loose.r-3);
      paintBall(loose.node,loose.x,loose.y);
    }
    const socket=target(Math.min(stack.length,2),box);
    attrs(targetMark,{cx:socket.x,cy:socket.y,r:loose ? loose.r+3 : 0});
    const p=target(2,box);
    face.setAttribute('transform','translate('+p.x+' '+p.y+')');
  }
  function rollAt(p) {
    if (loose || stack.length>=radii.length) return;
    const box=frameForBank(), r=radii[stack.length], node=svg('circle','winter-snowball');
    const x=clamp(p.x,r+3,box.w-r-3), y=clamp(p.y,r+3,box.h-r-3);
    attrs(node,{r});
    scene.insertBefore(node,face);
    const grain=svg('g','winter-grain');
    const glint=svg('path','winter-glint');
    attrs(glint,{d:'M '+(-r*.58)+' '+(-r*.23)+' Q '+(-r*.40)+' '+(-r*.63)+' '+(r*.14)+' '+(-r*.68)});
    grain.append(glint);
    for (const [gx,gy,gr] of [[.29,.30,1.1],[-.21,.41,.8],[.51,.03,.65]]) {
      const speck=svg('circle');
      attrs(speck,{cx:gx*r,cy:gy*r,r:gr});grain.append(speck);
    }
    scene.insertBefore(grain,face);node.winterGrain=grain;
    loose={node,x,y,r};paintBall(node,x,y);
    const burst=svg('g','winter-burst');attrs(burst,{transform:'translate('+x+' '+y+')'});
    for(let i=0;i<8;i++){
      const dot=svg('circle'), angle=i*Math.PI/4;
      attrs(dot,{cx:Math.cos(angle)*(r+4),cy:Math.sin(angle)*(r+4),r:i%2?1.25:1.7});
      burst.append(dot);
    }
    scene.insertBefore(burst,node);
    setTimeout(()=>burst.remove(),560);
    status.textContent='Ком готов. Перетащите его к контуру.';
    resetGesture(); refreshBank();
  }
  function placeBall() {
    const p=target(stack.length);
    paintBall(loose.node,p.x,p.y);
    loose.node.classList.add('winter-stacked');
    stack.push(loose.node); loose=null; drag=null;
    status.textContent=stack.length===3?'Снеговик готов.':'Ком на месте. Скатайте следующий.';
    refreshBank();
  }
  function point(event) {
    const r=scene.getBoundingClientRect();
    return {x:event.clientX-r.left,y:event.clientY-r.top};
  }
  function trace(p) {
    if (loose || stack.length>=radii.length) return;
    clearTimeout(gestureTimer);
    gestureTimer=setTimeout(resetGesture,620);
    if (!lastPoint) {lastPoint=p; return;}
    const dx=p.x-lastPoint.x, dy=p.y-lastPoint.y, d=Math.hypot(dx,dy);
    if (d<3) return;
    if (d>55) {resetGesture();lastPoint=p;return;}
    const angle=Math.atan2(dy,dx);
    if (heading!==null) {
      const delta=Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading));
      if (Math.abs(delta)>1.8) {travel=0;turn=0;}
      else turn+=delta;
    }
    travel+=d; heading=angle; lastPoint=p;
    if (travel>290) {resetGesture();return;}
    const roll=Math.min(1,Math.abs(turn)/5.65);
    tracePoints.push(p);
    if(tracePoints.length>19) tracePoints.shift();
    attrs(trail,{d:Math.abs(turn)>1.1 ? tracePoints.map((v,i)=>(i?'L':'M')+v.x+' '+v.y).join(' ') : ''});
    attrs(preview,{cx:p.x,cy:p.y,r:Math.abs(turn)>1.35?3+roll*(radii[stack.length]*.79):0});
    if (travel>=42 && Math.abs(turn)>=5.65) rollAt(p);
  }
  function makeBank() {
    const footer=document.querySelector('.site-footer');
    if (!footer || bank) return;
    bank=elt('div','winter-edge');
    bank.tabIndex=0;
    bank.setAttribute('role','group');
    bank.setAttribute('aria-label','Снег в подвале. Пробел скатывает ком. Enter укладывает ком.');
    scene=svg('svg','winter-scene');scene.setAttribute('aria-hidden','true');
    const defs=svg('defs'), tone=svg('radialGradient');
    attrs(tone,{id:'winter-ball-tone',cx:'34%',cy:'25%',r:'73%'});
    const ice=svg('stop','winter-ice-highlight'), shade=svg('stop','winter-ice-shadow');
    attrs(ice,{offset:'28%'});attrs(shade,{offset:'100%'});tone.append(ice,shade);defs.append(tone);
    shadow=svg('ellipse','winter-shadow'); attrs(shadow,{rx:22,ry:3.6});
    drift=svg('path','winter-drift');
    targetMark=svg('circle','winter-socket');
    trail=svg('path','winter-roll-trail');
    preview=svg('circle','winter-preview');
    face=svg('g','winter-face');
    const arms=svg('path','winter-arms');attrs(arms,{d:'M-12 25l-13-7-5 2m5-2-2-5 M12 25l14-9 5 1m-5-1 1-5'});
    const scarf=svg('path','winter-scarf');attrs(scarf,{d:'M-10 8q10 4 20-1l1 5-3 2 4 14-5 1-4-15q-7 1-13-1z'});
    const cap=svg('path','winter-cap');attrs(cap,{d:'M-10-6h21l-1-3-4-1v-7h-11l-2 8-3 1z'});
    const stitch=svg('path','winter-stitch');attrs(stitch,{d:'M-7 10h2m2 1h2m2 0h2m2-1h2 M-5-12h10'});
    const eyes=svg('path','winter-eyes'); attrs(eyes,{d:'M-4 -2h.01 M4 -2h.01 M0 24h.01 M0 31h.01 M0 42h.01'});
    const smile=svg('path','winter-smile');attrs(smile,{d:'M-4 4q4 3 7-1'});
    const nose=svg('path','winter-nose'); attrs(nose,{d:'M0 0l8 2-8 2z'});
    face.append(arms,scarf,cap,stitch,eyes,smile,nose);scene.append(defs,drift,shadow,targetMark,trail,preview,face);
    status=elt('span','winter-status');status.setAttribute('role','status');
    bank.append(scene,status);footer.append(bank);refreshBank();dirty=true;
    scene.addEventListener('pointerdown',event=>{
      if (event.button!==0) return;
      const p=point(event);
      if (loose && event.target===loose.node) {
        event.preventDefault();
        drag={id:event.pointerId,dx:loose.x-p.x,dy:loose.y-p.y};
        scene.setPointerCapture(event.pointerId);
      } else if (event.pointerType==='touch' && !loose) {
        touchId=event.pointerId;resetGesture();lastPoint=p;
        scene.setPointerCapture(event.pointerId);
      }
    });
    scene.addEventListener('pointermove',event=>{
      const p=point(event);
      if (drag && drag.id===event.pointerId && loose) {
        const box=frameForBank();
        const x=clamp(p.x+drag.dx,0,box.w), y=clamp(p.y+drag.dy,0,box.h);
        paintBall(loose.node,x,y,(x-loose.x)*3);
      } else if (!drag && (event.pointerType==='mouse' || event.pointerType==='pen' || touchId===event.pointerId)) trace(p);
    });
    const release=(event,commit)=>{
      if (drag && drag.id===event.pointerId && loose) {
        const p=point(event), to=target(stack.length);
        const fits=Math.hypot(p.x+drag.dx-to.x,p.y+drag.dy-to.y)<Math.max(24,loose.r+7);
        drag=null;
        if (commit && fits) placeBall(); else refreshBank();
      }
      if (touchId===event.pointerId) {touchId=null;resetGesture();}
    };
    scene.addEventListener('pointerup',e=>release(e,true));
    scene.addEventListener('pointercancel',e=>release(e,false));
    scene.addEventListener('lostpointercapture',e=>release(e,false));
    scene.addEventListener('pointerleave',()=>{if (!drag && touchId===null) resetGesture();});
    bank.addEventListener('keydown',e=>{
      if (e.key===' ' && !loose && stack.length<3) {
        e.preventDefault();const b=frameForBank();rollAt({x:b.w*.36,y:b.h*.63});
      } else if (e.key==='Enter' && loose) {e.preventDefault();placeBall();}
    });
  }
  function emit(initial = false, aim = false) {
    const r = cachedRect;
    const size = 6 + Math.random() * (narrow.matches ? 10 : 15);
    const targeted = !initial && aim && r && Math.random() < .33;
    const x = targeted ? r.left + r.width * (.32 + Math.random() * .36) : Math.random() * w;
    return {x,y:initial ? Math.random()*h : -size,r:size,alpha:.27+Math.random()*.26,v:30+Math.random()*43,drift:Math.random()*20-10,dx:0,dy:0,angle:Math.random()*Math.PI,spin:Math.random()*.56-.28,detail:Math.random()>.23};
  }
  function resize() {
    if (!layer || !context) return;
    w = Math.max(1, layer.clientWidth);
    h = Math.max(1, layer.clientHeight);
    const density = Math.min(devicePixelRatio || 1, 1.5);
    layer.width = Math.round(w * density);
    layer.height = Math.round(h * density);
    context.setTransform(layer.width / w,0,0,layer.height / h,0,0);
    flakes = Array.from({length:narrow.matches ? 13 : 25}, () => emit(true));
    refreshBank(); dirty = true;
  }
  function draw(f, light) {
    context.save();
    context.translate(f.x,f.y);
    context.rotate(f.angle);
    context.globalAlpha = f.alpha;
    context.lineWidth = f.detail ? 1 : 1.25;
    const r = f.r * .5;
    context.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI/3;
      const x = Math.cos(a), y = Math.sin(a);
      const inner = f.detail ? 0 : r*.36;
      context.moveTo(x*inner,y*inner);
      context.lineTo(x*r,y*r);
      if (!f.detail) {
        context.moveTo(x*inner,y*inner);
        context.lineTo(Math.cos(a+Math.PI/3)*inner,Math.sin(a+Math.PI/3)*inner);
      } else if (r > 5) {
        const q = r * .64, t = r * .37;
        context.moveTo(x*q,y*q);
        context.lineTo(x*t+y*t*.75,y*t-x*t*.75);
        context.moveTo(x*q,y*q);
        context.lineTo(x*t-y*t*.75,y*t+x*t*.75);
      }
    }
    if (light) {
      const fill=context.strokeStyle, width=context.lineWidth;
      context.strokeStyle='#88818a'; context.lineWidth=width+1.15; context.stroke();
      context.strokeStyle=fill; context.lineWidth=width;
    }
    context.stroke();
    context.restore();
  }
  function tick(time) {
    frame = 0;
    if (document.hidden || !layer || modal) return;
    if (last && time-last < 30) { frame = requestAnimationFrame(tick); return; }
    const dt = last ? Math.min(.06,(time-last)/1000) : .033;
    last = time;
    if (dirty) {
      cachedRect = bank?.querySelector('.winter-scene')?.getBoundingClientRect();
      if (cachedRect && (cachedRect.bottom < 0 || cachedRect.top >= h)) cachedRect = null;
      dirty = false;
    }
    const r = cachedRect;
    if (bank && settled > visibleDepth) {
      const gap=settled-visibleDepth;
      visibleDepth=gap<.012 ? settled : visibleDepth+gap*(1-Math.exp(-dt*2.8));
      paintDrift();
    }
    context.clearRect(0,0,w,h);
    context.lineCap = 'round';
    const light=root.dataset.theme === 'light';
    context.strokeStyle = colors[light ? 'light' : 'dark'];
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i], oldY = f.y;
      if (fine.matches) {
        const vx=f.x-pointer.x, vy=f.y-pointer.y, distance=Math.hypot(vx,vy);
        if (distance < 86 && distance > .1) {
          const push = (1-distance/86)*170;
          f.dx += vx/distance*push*dt*6;
          f.dy += vy/distance*push*dt*6;
        }
      }
      const slowing=Math.exp(-3.4*dt);
      f.dx *= slowing;
      f.dy *= slowing;
      f.x += (f.drift+f.dx)*dt;
      f.y += (f.v+f.dy)*dt;
      f.angle += f.spin*dt;
      if (f.x < -f.r) f.x=w+f.r;
      if (f.x > w+f.r) f.x=-f.r;
      const landing = r && r.bottom-driftDepth();
      if (r && oldY < landing && f.y >= landing && f.x >= r.left+12 && f.x <= r.right-12) {
        if (settled < maxSettled) { settled=Math.min(maxSettled,settled+growthPerFlake);bank.dataset.depth=String(settled); }
        flakes[i]=emit(false,true);
      } else if (f.y > h+f.r || f.y < -100) {
        flakes[i]=emit(false,!!r);
      } else draw(f,light);
    }
    frame = requestAnimationFrame(tick);
  }
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame=0; last=0;
  }
  function run() {
    if (layer && !frame && !document.hidden && !modal) frame = requestAnimationFrame(tick);
  }
  function syncDialog() {
    modal = !!document.querySelector('dialog[open]');
    if (modal) stop();
    else run();
  }
  function sync() {
    clearTimeout(timer);
    if (document.hidden) { stop(); return; }
    const now=new Date();
    const inSeason=isSnowSeason(now) || testSeason;
    syncSwitches(inSeason);
    // Keep the static header ornament on precisely the same lifecycle as winter effects.
    const decorate=inSeason && !disabledByUser && !motion.matches && root.dataset.trafficMode!=='economy';
    if (decorate) root.setAttribute('data-winter-garland','');
    else root.removeAttribute('data-winter-garland');
    if (motion.matches || root.dataset.trafficMode==='economy' || !inSeason || disabledByUser) {
      stop();
      layer?.remove(); bank?.remove();
      resetBank(); layer=null; bank=null; scene=null; drift=null; preview=null; context=null; cachedRect=null; pointer={x:-1000,y:-1000};
    } else {
      if (!layer) {
        const canvas=elt('canvas','seasonal-snow');
        const ctx=canvas.getContext('2d');
        if (ctx) {
          layer=canvas; context=ctx;
          layer.setAttribute('aria-hidden','true');
          document.body.append(layer);
          resize();
        }
      }
      makeBank();
      dirty=true;
      syncDialog();
    }
    const next = new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
    timer=setTimeout(sync,Math.max(100,next-now+100));
  }
  const watch = (query, action) => query.addEventListener ? query.addEventListener('change',action) : query.addListener?.(action);
  function start() {
    readSnowPreference();
    makeSwitch('header',document.querySelector('.route-page > .header'));
    makeSwitch('menu',document.querySelector('.route-page #site-section-menu'));
    const documentPage=document.querySelector('.legal-document');
    if (documentPage) {
      const controls=elt('div','winter-toggle-legal-row');
      const theme=documentPage.querySelector('.theme-toggle');
      if (theme) theme.after(controls); else documentPage.prepend(controls);
      makeSwitch('legal',controls);
    }
    sync();
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => { if (layer) syncDialog(); });
      document.querySelectorAll('dialog').forEach(dialog => observer.observe(dialog,{attributes:true,attributeFilter:['open']}));
    }
  }
  document.addEventListener('DOMContentLoaded',start,{once:true});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',event=>{if(event.persisted) readSnowPreference();sync();});
  window.addEventListener('storage',event=>{if(event.key===snowKey||event.key===null){readSnowPreference();sync();}});
  window.addEventListener('pagehide',stop);
  window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('scroll',()=>{if (bank) dirty=true;},{passive:true});
  window.addEventListener('pointermove',event=>{
    if (layer && fine.matches && event.pointerType==='mouse') pointer={x:event.clientX,y:event.clientY};
  },{passive:true});
  const clearPointer = () => { pointer={x:-1000,y:-1000}; };
  document.documentElement.addEventListener('pointerleave',clearPointer,{passive:true});
  window.addEventListener('blur',clearPointer);
  window.addEventListener('kir:trafficchange',sync);
  watch(motion,sync); watch(narrow,resize); watch(fine,clearPointer);
})();
