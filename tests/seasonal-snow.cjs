const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const src=readFileSync(require('node:path').join(__dirname,'..','preview-public','theme.js'),'utf8').split('\n\n(() => {').at(-1);
const js='(() => {'+src;
function harness({m=11,d=21,reduced=false,mobile=false,withFooter=true}={}) {
  let now = new Date(2026,m,d,12), frameCount=0, currentId=0, time=0, timerCount=0;
  class FakeDate extends Date {constructor(...p){super(...(p.length?p:[now]));}}
  const media={}, docEvents={}, winEvents={}, animations=new Map(), points=[];
  let modalOpen=false, observer;
  const ctx={setTransform(){},save(){},restore(){},translate(x,y){points.push([x,y]);},rotate(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
  const make=(tag, parent=null)=>({
    tag, parent, children:[], dataset:{}, callbacks:{}, attributes:{}, clientWidth:100, clientHeight:200,
    append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}},
    remove(){this.parent.children.splice(this.parent.children.indexOf(this),1);},
    setAttribute(k,v){this.attributes[k]=v;}, addEventListener(k,f){this.callbacks[k]=f;},
    querySelector(s){return this.children.flatMap(n=>[n,n.querySelector(s)]).find(n=>n&&'.'+n.className===s);},
    getBoundingClientRect(){return {left:5,right:95,top:66,bottom:132,width:90};},
    getContext(){return ctx;}
  });
  const body=make('body'),footer=make('footer',body),root=make('html'),dialog=make('dialog');
  body.append(footer,dialog);
  const document={hidden:false,body,documentElement:root,
    createElement:make,addEventListener:(k,v)=>docEvents[k]=v,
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
    canvas:()=>body.querySelector('.seasonal-snow'), bank:()=>footer.querySelector('.winter-bank'), ctx, points,
    steps(n=1){for(let i=0;i<n;i++){assert.equal(animations.size,1);const [id,fn]=animations.entries().next().value;animations.delete(id);fn(time+=34);frameCount++;}},
    get frames(){return animations.size;},
    pointer:(x,y)=>winEvents.pointermove({pointerType:'mouse',clientX:x,clientY:y}),
    hidden(v){document.hidden=v;docEvents.visibilitychange();},
    modal(v){modalOpen=v;observer();},
    date(m,d){now=new Date(2026,m,d,12);winEvents.pageshow();},
    reduce(v){media['(prefers-reduced-motion: reduce)'].matches=v;media['(prefers-reduced-motion: reduce)'].change();},
    theme(v){root.dataset.theme=v;}
  }
}
for(const [m,d,yes] of [[11,14,false],[11,15,true],[11,31,true],[0,1,true],[0,25,true],[0,26,false]]) {
  const h=harness({m,d});assert.equal(!!h.canvas(),yes);assert.equal(h.frames,yes?1:0);
}
const h=harness();
assert.equal(h.canvas().attributes['aria-hidden'],'true');
assert.equal(h.canvas().width,150);
const bank=h.bank(), opts=bank.querySelector('.winter-bank-button');
assert.equal(opts.type,'button');
assert.equal(bank.dataset.stage,'0');
for(const phase of ['1','2','3','0']){opts.callbacks.click();assert.equal(bank.dataset.stage,phase);}
h.steps(18);assert.equal(bank.dataset.depth,'4');
h.theme('light');h.steps();assert.equal(h.ctx.strokeStyle,'#8b5e6a');
h.hidden(true);assert.equal(h.frames,0);h.hidden(false);assert.equal(h.frames,1);
h.modal(true);assert.equal(h.frames,0);h.modal(false);assert.equal(h.frames,1);
h.reduce(true);assert.equal(h.frames,0);assert.equal(h.canvas(),undefined);assert.equal(h.bank(),undefined);
h.reduce(false);assert.equal(h.frames,1);h.date(0,26);assert.equal(h.frames,0);
const noFooter=harness({withFooter:false});assert.ok(noFooter.canvas());assert.equal(noFooter.bank(),undefined);
const mob=harness({mobile:true});mob.steps();assert.equal(mob.points.length,13);
const mild=harness();mild.steps();assert.equal(mild.points.length,25);
const pushed=harness();pushed.pointer(20,100);pushed.steps();assert.ok(pushed.points[0][0]>mild.points[0][0]);
console.log('PASS: December/January boundaries, desktop and mobile particles, footer scope, pointer repulsion, drift buildup, 3 snowman steps and reset, colors, reduced motion and visibility/modal pause');
