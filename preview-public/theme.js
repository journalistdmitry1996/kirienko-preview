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
  const colors = {dark:'#faf8f4', light:'#fdfbf8'};
  const root = document.documentElement;
  let layer, context, bank, status, frame = 0, timer = 0, last = 0;
  let w = 0, h = 0, settled = 0, flakes = [], modal = false;
  let cachedRect, dirty = true;
  let pointer = {x:-1000, y:-1000};
  function isSnowSeason(date) {
    return (date.getMonth() === 11 && date.getDate() >= 15) ||
           (date.getMonth() === 0 && date.getDate() <= 25);
  }
  function elt(tag, cls, value) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value) node.textContent = value;
    return node;
  }
  const radii = [19,14,10];
  const maxSettled = 18;
  const driftDepth = () => 4 + Math.min(maxSettled, settled) * 4.8;
  let scene, drift, targetMark, preview, face, loose, stack = [], drag = null;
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
  }
  function resetBank() {
    resetGesture();
    loose=null; stack=[]; drag=null; touchId=null; settled=0;
  }
  function frameForBank() {
    const r=scene.getBoundingClientRect();
    return {w:r.width||1,h:r.height||1};
  }
  function target(index, box=frameForBank()) {
    return {x:box.w-Math.min(95,box.w*.19),y:box.h-[29,56,75][index]};
  }
  function refreshBank() {
    if (!bank) return;
    const box=frameForBank(), w=box.w, h=box.h;
    const a=driftDepth();
    const top=h-a;
    attrs(scene,{viewBox:'0 0 '+w+' '+h});
    attrs(drift,{d:'M0 '+(top+2)+' Q '+w*.12+' '+(top-8)+' '+w*.24+' '+top+' T '+w*.53+' '+(top-1)+' T '+w*.78+' '+(top-2)+' T '+w+' '+(top+1)+' V '+h+' H 0 Z'});
    bank.dataset.stage=String(stack.length);
    bank.dataset.depth=String(settled);
    stack.forEach((ball,i)=>{const p=target(i,box);attrs(ball,{cx:p.x,cy:p.y});});
    if (loose && !drag) {
      loose.x=clamp(loose.x,loose.r+3,w-loose.r-3);
      loose.y=clamp(loose.y,loose.r+3,h-loose.r-3);
      attrs(loose.node,{cx:loose.x,cy:loose.y});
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
    attrs(node,{cx:x,cy:y,r});
    scene.insertBefore(node,face);
    loose={node,x,y,r};
    status.textContent='Ком готов. Перетащите его к контуру.';
    resetGesture(); refreshBank();
  }
  function placeBall() {
    const p=target(stack.length);
    attrs(loose.node,{cx:p.x,cy:p.y});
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
    attrs(preview,{cx:p.x,cy:p.y,r:Math.abs(turn)>1.6?3+roll*8:0});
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
    drift=svg('path','winter-drift');
    targetMark=svg('circle','winter-socket');
    preview=svg('circle','winter-preview');
    face=svg('g','winter-face');
    const eyes=svg('path','winter-eyes'); attrs(eyes,{d:'M-4 -2h.01 M4 -2h.01'});
    const nose=svg('path','winter-nose'); attrs(nose,{d:'M0 0l8 2-8 2z'});
    face.append(eyes,nose);scene.append(drift,targetMark,preview,face);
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
        attrs(loose.node,{cx:x,cy:y});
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
    for (let i = 0; i < (f.detail ? 6 : 4); i++) {
      const a = i * (f.detail ? Math.PI/3 : Math.PI/2);
      const x = Math.cos(a), y = Math.sin(a);
      context.moveTo(0,0);
      context.lineTo(x*r,y*r);
      if (f.detail && r > 5) {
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
        if (settled < maxSettled) { settled++; refreshBank(); }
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
    if (motion.matches || !isSnowSeason(now)) {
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
    sync();
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => { if (layer) syncDialog(); });
      document.querySelectorAll('dialog').forEach(dialog => observer.observe(dialog,{attributes:true,attributeFilter:['open']}));
    }
  }
  document.addEventListener('DOMContentLoaded',start,{once:true});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('pagehide',stop);
  window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('scroll',()=>{if (bank) dirty=true;},{passive:true});
  window.addEventListener('pointermove',event=>{
    if (layer && fine.matches && event.pointerType==='mouse') pointer={x:event.clientX,y:event.clientY};
  },{passive:true});
  const clearPointer = () => { pointer={x:-1000,y:-1000}; };
  document.documentElement.addEventListener('pointerleave',clearPointer,{passive:true});
  window.addEventListener('blur',clearPointer);
  watch(motion,sync); watch(narrow,resize); watch(fine,clearPointer);
})();
