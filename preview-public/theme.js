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
  const labels = ['Скатать первый снежный ком', 'Добавить второй снежный ком', 'Поставить голову снеговику', 'Слепить нового снеговика'];
  const feedback = ['', 'Первый ком готов. Добавьте второй.', 'Два кома готовы. Нужна голова.', 'Снеговик готов!'];
  const colors = {dark:'#fff0d7', light:'#8b5e6a'};
  const root = document.documentElement;
  let layer, context, bank, label, status, frame = 0, timer = 0, last = 0;
  let w = 0, h = 0, stage = 0, settled = 0, flakes = [], modal = false;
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
  function refreshBank() {
    if (!bank) return;
    bank.dataset.stage = String(stage);
    bank.dataset.depth = String(Math.min(4, Math.floor(settled / 2)));
    label.textContent = labels[stage];
  }
  function makeBank() {
    const footer = document.querySelector('.site-footer');
    if (!footer || bank) return;
    bank = elt('div', 'winter-bank');
    const button = elt('button','winter-bank-button');
    button.type = 'button';
    const scene = elt('span', 'winter-scene');
    scene.setAttribute('aria-hidden','true');
    scene.append(elt('span','winter-drift'), elt('span','winter-ball winter-ball-base'), elt('span','winter-ball winter-ball-middle'), elt('span','winter-ball winter-ball-head'));
    label = elt('span','winter-label');
    status = elt('span','winter-status');
    status.setAttribute('role','status');
    button.append(scene,label);
    bank.append(button,status);
    footer.append(bank);
    refreshBank();
    dirty = true;
    button.addEventListener('click', () => {
      stage = (stage + 1) % labels.length;
      refreshBank();
      status.textContent = stage ? feedback[stage] : 'Можно начать заново.';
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
    dirty = true;
  }
  function draw(f) {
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
    context.strokeStyle = colors[root.dataset.theme === 'light' ? 'light' : 'dark'];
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
      const landing = r && r.bottom-8;
      if (r && oldY < landing && f.y >= landing && f.x >= r.left+12 && f.x <= r.right-12) {
        if (settled < 8) { settled++; refreshBank(); }
        flakes[i]=emit(false,true);
      } else if (f.y > h+f.r || f.y < -100) {
        flakes[i]=emit(false,!!r);
      } else draw(f);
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
      layer=null; bank=null; context=null; cachedRect=null; pointer={x:-1000,y:-1000};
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
