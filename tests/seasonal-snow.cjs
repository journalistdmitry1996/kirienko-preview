const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const full=readFileSync(require('node:path').join(__dirname,'..','preview-public','theme.js'),'utf8');
const start=full.lastIndexOf('(() => {',full.indexOf("const snowKey = 'kirienko-winter-off'"));
const end=full.indexOf('\n// Winter garland follows',start);
const js=full.slice(start,end<0?undefined:end);
function harness({m=11,d=26,reduced=false,mobile=false,withFooter=true}={}) {
  let now = new Date(2026,m,d,12), frameCount=0, currentId=0, time=0, timerCount=0;
  class FakeDate extends Date {constructor(...p){super(...(p.length?p:[now]));}}
  const media={}, docEvents={}, winEvents={}, animations=new Map(), points=[];
  let modalOpen=false, observer;
  const ctx={setTransform(){},save(){},restore(){},translate(x,y){points.push([x,y]);},rotate(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
  const make=(tag, parent=null)=>({
    tag, parent, children:[], dataset:{}, callbacks:{}, attributes:{}, clientWidth:100, clientHeight:200,
    append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}},
    remove(){this.parent.children.splice(this.parent.children.indexOf(this),1);},
    insertBefore(n,ref){n.parent=this;this.children.splice(this.children.indexOf(ref),0,n);},
    classList:{add(){}}, setPointerCapture(){},
    setAttribute(k,v){this.attributes[k]=v;if(k==='class')this.className=v;}, removeAttribute(k){delete this.attributes[k]}, toggleAttribute(k,on){if(on)this.attributes[k]='';else delete this.attributes[k]}, addEventListener(k,f){this.callbacks[k]=f;},
    querySelector(s){return this.children.flatMap(n=>[n,n.querySelector(s)]).find(n=>n&&'.'+n.className===s);},
    getBoundingClientRect(){return {left:5,right:95,top:66,bottom:166,width:350,height:100};},
    getContext(){return ctx;}
  });
  const body=make('body'),footer=make('footer',body),root=make('html'),dialog=make('dialog');
  body.append(footer,dialog);
  const document={hidden:false,body,documentElement:root,
    createElement:make,createElementNS:(_ns,tag)=>make(tag),addEventListener:(k,v)=>docEvents[k]=v,
    querySelector(s){if(s==='.site-footer')return withFooter?footer:null;if(s==='dialog[open]')return modalOpen?dialog:null;},
    querySelectorAll(s){return s==='dialog'?[dialog]:[];}
  };
  const window={addEventListener:(k,v)=>winEvents[k]=v};
  vm.runInNewContext(js,{
    document,window,Date:FakeDate,Math:Object.assign(Object.create(Math),{random:()=>.5}),
    MutationObserver:class{constructor(fn){observer=fn;}observe(){}},
    devicePixelRatio:2,matchMedia:s=>media[s]={matches:s.includes('reduce')?reduced:s.includes('650')?mobile:!mobile,addEventListener(k,v){if(k==='change')this.change=v;}},
    requestAnimationFrame(f){animations.set(++currentId,f);return currentId;},
    cancelAnimationFrame(id){animations.delete(id);},
    setTimeout(){return ++timerCount;},clearTimeout(){}
  });
  docEvents.DOMContentLoaded();
  return {
    canvas:()=>body.querySelector('.seasonal-snow'), bank:()=>footer.querySelector('.winter-edge'), ctx, points,
    steps(n=1){for(let i=0;i<n;i++){assert.equal(animations.size,1);const [id,fn]=animations.entries().next().value;animations.delete(id);fn(time+=34);frameCount++;}},
    get frames(){return animations.size;},
    pointer:(x,y)=>winEvents.pointermove({pointerType:'mouse',pointerId:1,clientX:x,clientY:y}),
    hidden(v){document.hidden=v;docEvents.visibilitychange();},
    modal(v){modalOpen=v;observer();},
    date(m,d){now=new Date(2026,m,d,12);winEvents.pageshow({persisted:false});},
    reduce(v){media['(prefers-reduced-motion: reduce)'].matches=v;media['(prefers-reduced-motion: reduce)'].change();},
    theme(v){root.dataset.theme=v;}
  }
}
for(const [m,d,yes] of [[11,24,false],[11,25,true],[11,31,true],[0,1,true],[0,12,true],[0,13,false]]) {
  const h=harness({m,d});assert.equal(!!h.canvas(),yes);assert.equal(h.frames,yes?1:0);
}
const h=harness();
assert.equal(h.canvas().attributes['aria-hidden'],'true');
assert.equal(h.canvas().width,150);
const bank=h.bank(), scene=bank.querySelector('.winter-scene');
assert.equal(bank.dataset.stage,'0');
for(let i=0;i<14;i++)scene.callbacks.pointermove({pointerType:'mouse',pointerId:1,clientX:30+i*5,clientY:105});
assert.equal(scene.querySelector('.winter-snowball'),undefined);
scene.callbacks.pointerleave();
for(let i=0;i<=36;i++){const a=i*Math.PI/16;scene.callbacks.pointermove({pointerType:'mouse',pointerId:1,clientX:115+19*Math.cos(a),clientY:111+19*Math.sin(a)});}
assert.ok(scene.querySelector('.winter-snowball'));
bank.callbacks.keydown({key:'Enter',preventDefault(){}});assert.equal(bank.dataset.stage,'1');
for(const phase of ['2','3']){bank.callbacks.keydown({key:' ',preventDefault(){}});bank.callbacks.keydown({key:'Enter',preventDefault(){}});assert.equal(bank.dataset.stage,phase);}
for(let i=0;i<140 && Number(bank.dataset.depth)===0;i++)h.steps();
const firstDepth=Number(bank.dataset.depth);assert.ok(firstDepth>0 && firstDepth<18);
assert.ok(Math.abs(firstDepth/.6-Math.round(firstDepth/.6))<1e-8);
const drift=bank.querySelector('.winter-drift'), driftBefore=drift.attributes.d;
h.steps(3);assert.notEqual(drift.attributes.d,driftBefore);
h.steps(8000);assert.equal(Number(bank.dataset.depth),18);
h.theme('light');h.steps();assert.equal(h.ctx.strokeStyle,'#fdfbf8');
h.hidden(true);assert.equal(h.frames,0);h.hidden(false);assert.equal(h.frames,1);
h.modal(true);assert.equal(h.frames,0);h.modal(false);assert.equal(h.frames,1);
h.reduce(true);assert.equal(h.frames,0);assert.equal(h.canvas(),undefined);assert.equal(h.bank(),undefined);
h.reduce(false);assert.equal(h.frames,1);h.date(0,13);assert.equal(h.frames,0);
const noFooter=harness({withFooter:false});assert.ok(noFooter.canvas());assert.equal(noFooter.bank(),undefined);
const mob=harness({mobile:true});mob.steps();assert.equal(mob.points.length,13);
const mild=harness();mild.steps();assert.equal(mild.points.length,25);
assert.ok(mild.points.every(([,y])=>y<0),'first flakes are wholly above the viewport');
const pushed=harness();pushed.pointer(20,0);pushed.steps();assert.ok(pushed.points[0][0]>mild.points[0][0]);
console.log('PASS: December/January boundaries, desktop and mobile particles, footer scope, pointer repulsion, drift buildup, circle detection and three snowman steps, colors, reduced motion and visibility/modal pause');
