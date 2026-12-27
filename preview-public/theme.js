// R16: auto economy requires sustained weak network or explicit Save-Data.
(() => {
  'use strict';
  const root=document.documentElement;
  const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
  const key='kirienko-traffic-mode-v1';
  let preference='auto';
  try {const saved=sessionStorage.getItem(key);if(saved==='full'||saved==='economy')preference=saved;} catch {}
  let ready=document.readyState!=='loading',timingSlow=false,networkReason='',candidate='',since=0,recheckTimer,notice,dismissTimer,lastReason='',control,status;
  function immediate(){
    const c=connection||{};
    if(c.saveData===true)return 'save-data';
    if(c.effectiveType==='slow-2g'||c.effectiveType==='2g')return 'network';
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
    // 3G by itself, modest bandwidth, and isolated latency are not weak enough.
    const lowRate=c.downlink>0&&c.downlink<=.65;
    const slowAndDelayed=c.downlink>0&&c.downlink<=1&&Number.isFinite(c.rtt)&&c.rtt>=650;
    if(lowRate||slowAndDelayed){
      if(networkReason){networkReason='network';candidate='';}
      else if(stable('weak',10000)){networkReason='network';candidate='';}
      return;
    }
    if(networkReason){
      if(stable('recovery',15000)){networkReason='';candidate='';}
    } else candidate='';
  }
  function slowInitialLoad(){
    // Initial delays are a fallback only for browsers without useful network estimates;
    // never penalize a known good or moderate connection because a server responds slowly.
    const c=connection||{};
    if(c.effectiveType||c.downlink>0||c.rtt>0)return false;
    const get=type=>performance.getEntriesByType?.(type)||[];
    const nav=get('navigation')[0];
    if((nav?.domContentLoadedEventStart||performance.now())<=12000)return false;
    const slow=new Set();
    for(const entry of [...get('navigation'),...get('resource')]){
      if(!entry.name||!(entry.transferSize>0&&entry.requestStart>0&&entry.responseStart>=entry.requestStart))continue;
      const url=new URL(entry.name,location.href);
      if(url.origin!==location.origin||/^(?:audio|video)$/.test(entry.initiatorType)||/\.(?:mp4|mov|webm|mp3|ogg|m4a|wav)$/i.test(url.pathname))continue;
      const wait=entry.responseStart-entry.requestStart,receive=entry.responseEnd-entry.responseStart;
      if(wait>=1700||(receive>=1800&&entry.transferSize>=65536&&entry.transferSize*8/receive<=600))slow.add(url.pathname);
      if(slow.size>=3)return true;
    }
    return false;
  }
  function setPreference(value){
    preference=['auto','full','economy'].includes(value)?value:'auto';
    try {if(preference==='auto')sessionStorage.removeItem(key);else sessionStorage.setItem(key,preference);} catch {}
    sync();
  }
  function mountControl(){
    const parent=document.querySelector('#site-footer .footer-legal');
    if(!parent||control)return;
    const box=document.createElement('div');box.className='traffic-setting';
    const label=document.createElement('label');label.setAttribute('for','traffic-preference');label.textContent='Режим загрузки';
    control=document.createElement('select');control.id='traffic-preference';control.setAttribute('aria-describedby','traffic-status');
    for(const [value,title] of [['auto','Автоматически'],['full','Полная версия'],['economy','Экономия трафика']]){const opt=document.createElement('option');opt.value=value;opt.textContent=title;control.append(opt);}
    control.addEventListener('change',()=>setPreference(control.value));
    status=document.createElement('p');status.id='traffic-status';status.setAttribute('role','status');
    box.append(label,control,status);parent.append(box);
  }
  function hide(){clearTimeout(dismissTimer);notice?.remove();notice=null;}
  function show(why){
    hide();if(!why||!document.body||preference!=='auto')return;
    notice=document.createElement('aside');notice.className='traffic-notice';
    const msg=document.createElement('span');msg.setAttribute('role','status');
    msg.textContent=why==='network'?'Соединение медленное. Включена экономия трафика.':why==='timing'?'Подтверждена очень медленная загрузка. Включена экономия трафика.':'В браузере включена экономия трафика.';
    const full=document.createElement('button');full.type='button';full.className='traffic-notice-full';full.textContent='Полная версия';full.addEventListener('click',()=>setPreference('full'));
    const close=document.createElement('button');close.type='button';close.className='traffic-notice-close';close.setAttribute('aria-label','Закрыть уведомление');close.textContent='×';close.addEventListener('click',hide);
    notice.append(msg,full,close);document.body.append(notice);
    dismissTimer=setTimeout(()=>{if(!notice?.matches?.(':focus-within'))hide();},12000);
  }
  function sync(){
    updateNetwork();
    const old=root.dataset.trafficMode;
    const autoWhy=immediate()||networkReason||(timingSlow?'timing':'');
    const why=preference==='economy'?'manual':preference==='full'?'':autoWhy;
    const mode=preference==='full'?'normal':why?'economy':ready&&(candidate!=='weak'||old==='normal')?'normal':'pending';
    root.dataset.trafficMode=mode;root.dataset.trafficPreference=preference;
    if(why)root.dataset.trafficReason=why;else delete root.dataset.trafficReason;
    if(control){control.value=preference;status.textContent=mode==='economy'?'Сейчас: экономия трафика.':mode==='normal'?'Сейчас: полная версия.':'Проверяем соединение…';}
    const notify=preference==='auto'?why:'';
    if(document.body&&notify!==lastReason){lastReason=notify;show(notify);}
    if(old!==mode)window.dispatchEvent(new Event('kir:trafficchange'));
  }
  function loaded(){
    ready=true;mountControl();
    if(!immediate()&&!networkReason)timingSlow=slowInitialLoad();
    sync();
  }
  sync();
  if(ready)loaded();
  else document.addEventListener('DOMContentLoaded',loaded,{once:true});
  connection?.addEventListener?.('change',()=>{timingSlow=false;sync();});
  window.addEventListener('pageshow',event=>{
    if(event.persisted){candidate='';try{const saved=sessionStorage.getItem(key);preference=['full','economy'].includes(saved)?saved:'auto';}catch{}}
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
    // The slot already exists in HTML for a stable first paint; retain a fallback for stale cached markup.
    let button=parent.querySelector('.winter-toggle-'+kind),title;
    if (!button) {
      button=elt('button','winter-toggle winter-toggle-'+kind);
      button.type='button';button.hidden=true;
      button.setAttribute('aria-label','Зимний эффект');
      const icon=elt('span','winter-toggle-icon','❄');icon.setAttribute('aria-hidden','true');
      title=elt('span','winter-toggle-text','Зимний эффект');
      button.append(icon,title);parent.append(button);
    } else title=button.querySelector('.winter-toggle-text');
    toggles.push({button,title,kind});
    button.addEventListener('click',()=>{
      if (motion.matches || trafficBlocked()) return;
      disabledByUser=!disabledByUser;
      try { localStorage.setItem(snowKey,disabledByUser?'1':'0'); } catch { /* In-memory fallback. */ }
      sync();
    });
  }
  function syncSwitches(inSeason) {
    document.documentElement.toggleAttribute('data-winter-available',inSeason);
    for (const {button,title,kind} of toggles) {
      button.hidden=!inSeason;
      const economy=root.dataset.trafficMode==='economy', pending=root.dataset.trafficMode==='pending';
      button.disabled=motion.matches||economy||pending;
      button.setAttribute('aria-pressed',String(!disabledByUser && !motion.matches && !economy && !pending));
      button.title=pending?'Зимний эффект ожидает проверки соединения':economy?'Зимний эффект отключен в режиме экономии трафика':motion.matches?'Системная настройка уменьшает движение':disabledByUser?'Включить зимний эффект':'Выключить зимний эффект';
      button.setAttribute('aria-label',button.title); title.textContent=kind==='menu' && !motion.matches ? button.title : 'Зимний эффект';
    }
  }
  const colors = {dark:'#faf8f4', light:'#fdfbf8'};
  const root = document.documentElement;
  let layer, context, bank, status, frame = 0, timer = 0, last = 0;
  let decorating=false, mounted=false, revealTimer=0, exitTimer=0, started=false;
  const trafficBlocked=()=>root.dataset.trafficMode==='economy'||root.dataset.trafficMode==='pending';
  function seasonAvailable(){return isSnowSeason(new Date()) || testSeason;}
  function reveal() {
    clearTimeout(exitTimer);
    if(decorating)return;
    decorating=true;
    if(mounted){
      // A reversal preserves the present computed clip/opacity; CSS transitions retarget.
      root.setAttribute('data-winter-visible','');
    } else {
      mounted=true;
      root.setAttribute('data-winter-garland','');
      // Keep every ornament clipped until its initial style and SVG geometry have had a paint.
      revealTimer=setTimeout(()=>{if(decorating)root.setAttribute('data-winter-visible','');},100);
    }
  }
  function finishWinter() {
    clearTimeout(revealTimer);clearTimeout(exitTimer);
    decorating=false;mounted=false;
    root.removeAttribute('data-winter-visible');
    root.removeAttribute('data-winter-garland');
    stop();
    layer?.remove();bank?.remove();
    resetBank();layer=null;bank=null;scene=null;drift=null;preview=null;context=null;cachedRect=null;flakes=[];w=0;h=0;pointer={x:-1000,y:-1000};
  }
  function retract() {
    if(!decorating)return;
    decorating=false;clearTimeout(revealTimer);
    root.removeAttribute('data-winter-visible');
    // Keep the existing particles falling while the decoration fades; no more emission.
    exitTimer=setTimeout(finishWinter,1650);
  }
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
    // A stationary puffed crest, with small deterministic uneven lobes. Accumulation height is unchanged.
    const n=Math.max(9,Math.min(27,Math.round(w/64))), step=w/n, amp=Math.min(4.7,Math.max(1.6,driftDepth()*.14));
    const shape=[.25,-.63,.47,-.27,.72,-.92,.28,-.48,.38,-.11,.65,-.74,.18];
    const ridge=i=>top+shape[i%shape.length]*amp;
    let d='M0 '+ridge(0);
    for(let i=0;i<n;i++){const arc=.58+.24*(i%3);d+=' Q '+((i+arc)*step)+' '+(Math.min(ridge(i),ridge(i+1))-amp*(.42+(i%4)*.13))+' '+((i+1)*step)+' '+ridge(i+1);}
    attrs(drift,{d:d+' V '+h+' H 0 Z'});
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
    const driftTone=svg('linearGradient');attrs(driftTone,{id:'winter-drift-tone',x1:'0',x2:'0',y1:'0',y2:'1'});
    const snowTop=svg('stop','winter-drift-top'),snowLow=svg('stop','winter-drift-low');
    attrs(snowTop,{offset:'0%'});attrs(snowLow,{offset:'100%'});driftTone.append(snowTop,snowLow);defs.append(driftTone);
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
  function emit(aim = false, offset = 0) {
    const r = cachedRect;
    const size = 6 + Math.random() * (narrow.matches ? 10 : 15);
    const targeted = aim && r && Math.random() < .33;
    const x = targeted ? r.left + r.width * (.32 + Math.random() * .36) : Math.random() * w;
    return {x,y:-size-offset,r:size,alpha:.27+Math.random()*.26,v:30+Math.random()*43,drift:Math.random()*20-10,dx:0,dy:0,angle:Math.random()*Math.PI,spin:Math.random()*.56-.28,detail:Math.random()>.23};
  }
  function fillFlakes() {
    if(!decorating)return;
    const count=narrow.matches?13:25;
    while(flakes.length<count) flakes.push(emit(false,flakes.length*68/count));
  }
  function resize() {
    if (!layer || !context) return;
    const oldW=w,oldH=h;
    w = Math.max(1, layer.clientWidth);
    h = Math.max(1, layer.clientHeight);
    const density = Math.min(devicePixelRatio || 1, 1.5);
    layer.width = Math.round(w * density);
    layer.height = Math.round(h * density);
    context.setTransform(layer.width / w,0,0,layer.height / h,0,0);
    // Do not refill the whole viewport on first load, activation or rotation.
    if(oldW&&oldH) for(const f of flakes){f.x*=w/oldW;if(f.y>=0) f.y*=h/oldH;}
    flakes.length=Math.min(flakes.length,narrow.matches?13:25);
    fillFlakes();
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
      if (fine.matches&&decorating) {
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
        if (decorating&&settled < maxSettled) { settled=Math.min(maxSettled,settled+growthPerFlake);bank.dataset.depth=String(settled); }
        if(decorating)flakes[i]=emit(true);else f.dead=true;
      } else if (f.y > h+f.r || f.y < -100) {
        if(decorating)flakes[i]=emit(!!r);else f.dead=true;
      } else draw(f,light);
    }
    if(!decorating)flakes=flakes.filter(f=>!f.dead);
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
    if (!started || document.hidden) { stop(); return; }
    const now=new Date();
    const inSeason=isSnowSeason(now) || testSeason;
    syncSwitches(inSeason);
    // Keep the static header ornament on precisely the same lifecycle as winter effects.
    const allowed=inSeason&&!motion.matches&&!trafficBlocked();
    if (!allowed) {
      if(mounted||layer||bank)finishWinter();
    } else if(disabledByUser) {
      retract();
      syncDialog();
    } else {
      reveal();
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
      fillFlakes();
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
      let controls=documentPage.querySelector('.winter-toggle-legal-row');
      if(!controls) {
        controls=elt('div','winter-toggle-legal-row');
        const theme=documentPage.querySelector('.theme-toggle');
        if (theme) theme.after(controls); else documentPage.prepend(controls);
      }
      makeSwitch('legal',controls);
    }
    started=true;
    // Commit the reserved prepaint styles before unmasking the controls.
    if(seasonAvailable()) for(const {button} of toggles) button.getBoundingClientRect();
    root.setAttribute('data-winter-controls-ready','');
    sync();
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => { if (layer) syncDialog(); });
      document.querySelectorAll('dialog').forEach(dialog => observer.observe(dialog,{attributes:true,attributeFilter:['open']}));
    }
  }
  // Synchronous head script: reserve the season geometry before any body is painted.
  root.toggleAttribute('data-winter-available',seasonAvailable());
  if(document.readyState==='loading'||!document.readyState) document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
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


// Winter garland follows the active navigation text and joins the home video side strands.
// A single static SVG for the header; every pendant is anchored to its actual wire.
(() => {
 'use strict';
 const root=document.documentElement, ns='http://www.w3.org/2000/svg';
 let svg,head,hero,frame=0,phaseFrame=0,phaseValue=null,signature='';
 // A sticky header and its video move relative to one another on scroll. Keep
 // the repeating thread's phase anchored at the visible seam, without redrawing
 // the SVG or moving any layout box. Reset the correction when winter is off.
 function threadPhase(){
  if(!hero)return;
  const active=root.hasAttribute('data-winter-garland')&&root.dataset.trafficMode!=='economy';
  const offset=active?Math.max(0,head.getBoundingClientRect().bottom-hero.getBoundingClientRect().top):0;
  const value=offset>0?Math.round(offset*1000)/1000:null;
  if(value===phaseValue)return;
  phaseValue=value;
  if(value===null)hero.style.removeProperty('--kir-thread-join-offset');
  else hero.style.setProperty('--kir-thread-join-offset',value+'px');
 }
 const schedulePhase=()=>{if(!phaseFrame)phaseFrame=requestAnimationFrame(()=>{phaseFrame=0;threadPhase();});};
 const activeSelector='.section-switcher .nav a[aria-current="page"],.section-switcher .nav a.current';
 const node=(tag,attrs,parent)=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(parent)parent.append(n);return n;};
 const remove=()=>{svg?.remove();svg=null;head?.classList.remove('kir-garland-guided');signature='';threadPhase();};
 function update(){
  frame=0;
  const home=document.body.dataset.route==='home';
  if(!root.hasAttribute('data-winter-garland')||root.dataset.trafficMode==='economy'||!head||(!home&&innerWidth<1280)){remove();return;}
  const link=head.querySelector(activeSelector);
  if(!home&&(!link||!link.getClientRects().length||getComputedStyle(link).visibility==='hidden')){remove();return;}
  const header=head.getBoundingClientRect(),w=header.width,h=header.height,base=h-19;
  let t=null,x1=0,x2=0,y=0,floor=0;
  if(!home){
   const range=document.createRange();range.selectNodeContents(link);t=range.getBoundingClientRect();
   x1=t.left-header.left-3;x2=t.right-header.left+3;y=Math.max(4,t.top-header.top-6);floor=t.bottom-header.top;
   if(w<1280||x1<24||x2>w-24||base-floor<8||y<3||x2-x1<18){remove();return;}
  }
  if(!svg){svg=node('svg',{class:'kir-garland-guide','aria-hidden':'true',focusable:'false'},head);head.classList.add('kir-garland-guided');}
  // The home SVG crosses the header's bottom border, but only its two wire tips
  // reach the actual top of the video. Measure that seam in the SVG's own CSS pixels.
  // Never use SVG "meet" here: one border pixel otherwise centers a shrunken wide viewBox.
  let vw=w,vh=h,seam=h,left=0,right=w,threadWidth=10,threadOffset=1,threadHeight=106;
  if(home){
   // When the header is sticky, the visible hero top may scroll underneath it.
   // Use the header border for the SVG tip; the repeat phase follows that seam.
   threadPhase();
   const g=svg.getBoundingClientRect(),v=hero?.getBoundingClientRect();
   const small=matchMedia('(max-width:700px)').matches;
   threadWidth=small?6:10;threadHeight=small?81:106;
   if(g.width>0&&g.height>0&&v){
    vw=g.width;vh=g.height;seam=header.bottom-g.top;left=v.left-g.left;right=v.right-g.left;
    const style=getComputedStyle(hero,'::before'),size=(style.backgroundSize||'').split(',')[1]?.trim().split(/\s+/)||[];
    const sw=parseFloat(size[0]),sh=parseFloat(size[1]),sx=parseFloat((style.backgroundPositionX||'').split(',')[1]);
    if(Number.isFinite(sw)&&sw>0)threadWidth=sw;
    if(Number.isFinite(sh)&&sh>0)threadHeight=sh;
    if(Number.isFinite(sx))threadOffset=sx;
   }
   svg.setAttribute('preserveAspectRatio','none');
  }
  const key=[home?1:0,w,h,x1,x2,y,floor,vw,vh,seam,left,right,threadWidth,threadHeight,threadOffset].map(x=>x.toFixed(3)).join('|');
  if(signature===key)return;
  signature=key;
  svg.setAttribute('viewBox','0 0 '+vw+' '+vh);svg.replaceChildren();
  // Each wire begins at the matching path in the existing repeating thread asset.
  const make=(shift,cls)=>{
   const b=base+shift,L=x1-shift*.35,R=x2+shift*.35,T=y-shift*.25;
   const edge=threadOffset+threadWidth*(shift<0?.4:.6), lx=left+edge,rx=right-edge;
   // Continue the first quadratic of the vertical thread with matching tangent.
   const rise=Math.min(5,Math.max(2,(seam-b)*.26)),dx=rise*(shift<0?1:-1)*(threadWidth*.5)/(16*threadHeight/106);
   let d=home?'M '+lx+' '+seam+' C '+(lx-dx)+' '+(seam-rise)+' '+(lx+3)+' '+b+' '+(lx+11)+' '+b:'M 0 '+b;
   let last=home?lx+11:0,phase=0;
   function run(end){while(end-last>.02){const n=Math.min(34,end-last),sign=((phase++)%2?1:-1)*(shift<0?-1:1);d+=(n<1?' L '+end+' '+b:' Q '+(last+n*.5)+' '+(b+sign*2.8)+' '+(last+n)+' '+b);last+=n;}}
   if(home){run(rx-11);d+=' C '+(rx-3)+' '+b+' '+(rx+dx)+' '+(seam-rise)+' '+rx+' '+seam;}
   else{
    run(L-14);d+=' C '+(L-4)+' '+b+' '+L+' '+(b-4)+' '+L+' '+(b-12)+' L '+L+' '+(T+6)+' Q '+L+' '+T+' '+(L+6)+' '+T;
    last=L+6;const span=R-L-12;d+=' Q '+(L+6+span*.25)+' '+(T-1.1)+' '+(L+6+span*.5)+' '+T+' Q '+(L+6+span*.75)+' '+(T+1.1)+' '+(R-6)+' '+T;
    d+=' Q '+R+' '+T+' '+R+' '+(T+6)+' L '+R+' '+(b-12)+' C '+R+' '+(b-4)+' '+(R+4)+' '+b+' '+(R+14)+' '+b;last=R+14;run(w);
   }
   return node('path',{d,class:cls,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},svg);
  };
  const a=make(-1.5,'kir-garland-wire-a'),b=make(1.5,'kir-garland-wire-b');
  function lamp(parent,point,upper,i,wi){
   const g=node('g',{transform:'translate('+point.x+' '+point.y+')'+(upper?' rotate(180)':''),class:'kir-garland-lamp '+(['gold','red','ivory'][(i+wi)%3])},parent);
   node('ellipse',{cx:0,cy:6,rx:5.7,ry:5.7,class:'kir-garland-halo'},g);
   node('rect',{x:-1.5,y:0,width:3,height:2,rx:.4,class:'kir-garland-cap'},g);
   node('path',{d:'M-1.3 1.7C-4 4 -3.6 7.5 -1.7 8.5Q0 9.8 1.7 8.5C3.6 7.5 4 4 1.3 1.7Z',class:'kir-garland-glass'},g);
   node('path',{d:'M-1.8 3.7Q-2.5 4.8 -2 5.8',class:'kir-garland-glint',fill:'none','stroke-linecap':'round'},g);
  }
  [a,b].forEach((wire,wi)=>{
   const len=wire.getTotalLength();
   for(let s=wi?28:14,i=0;s<len-8;s+=wi?62:66,i++){
    const q=wire.getPointAtLength(s),p=wire.getPointAtLength(Math.min(len,s+2));
    if(Math.abs(p.y-q.y)>1.3)continue;
    const upper=!home&&q.y<y+4&&q.x>x1+7&&q.x<x2-7;
    if(!upper&&(q.y<base-4||q.y>base+4))continue;
    if(upper&&q.y<9)continue;
    if(!home&&!upper&&q.x>x1-12&&q.x<x2+12)continue;
    lamp(svg,q,upper,i,wi);
   }
  });
  // Select pendant anchors from the real bottom wire, not fixed CSS background positions.
  // No pendant can remain under the empty space in a raised active-section arc.
  const taps=[],len=a.getTotalLength();
  for(let s=0;s<=len;s+=1){const q=a.getPointAtLength(s);if(q.y>=base-4&&q.y<=base+3&&q.x>=16&&q.x<=w-16&&(home||q.x<x1-16||q.x>x2+16))taps.push(q);}
  const anchors=[];
  for(const frac of (w<=700?[.16,.50,.83]:[.09,.29,.49,.70,.89])){
   const aim=w*frac,candidates=taps.filter(q=>anchors.every(old=>Math.abs(old.x-q.x)>=28));
   if(!candidates.length)continue;let q=candidates.reduce((best,v)=>Math.abs(v.x-aim)<Math.abs(best.x-aim)?v:best);
   anchors.push(q);const end=Math.max(5,h-q.y-5);
   const g=node('g',{class:'kir-garland-pendant','data-attach-x':q.x,'data-attach-y':q.y,transform:'translate('+q.x+' '+q.y+')'},svg);
   node('path',{d:'M0 0 Q-3 '+(end*.34)+' 0 '+(end*.56)+' T0 '+end,class:'kir-garland-wire-a',fill:'none'},g);
   node('circle',{cx:0,cy:end*.54,r:1.15,class:'kir-garland-pendant-knot'},g);
   const fg=node('g',{class:'kir-garland-lamp gold',transform:'translate(0 '+(end-3)+') scale(.68)'},g);
   node('ellipse',{cx:0,cy:4,rx:5.1,ry:4.8,class:'kir-garland-halo'},fg);
   node('path',{d:'M-1 0H1V2C3.6 4.2 2.7 7.5 0 7.5C-2.7 7.5 -3.6 4.2 -1 2Z',class:'kir-garland-glass'},fg);
  }
  if(t)svg.dataset.textBox=[t.left-header.left,t.top-header.top,t.right-header.left,t.bottom-header.top].join(',');else delete svg.dataset.textBox;
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
 const start=()=>{head=document.querySelector('.route-page > .header');if(!head)return;hero=document.body.dataset.route==='home'?document.querySelector('.hero'):null;if(hero)window.addEventListener('scroll',schedulePhase,{passive:true});new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-winter-garland','data-traffic-mode']});if(window.ResizeObserver)new ResizeObserver(schedule).observe(head);window.addEventListener('resize',schedule,{passive:true});window.addEventListener('pageshow',schedule);document.fonts?.ready.then(schedule);schedule();};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
