// Deterministic test for corroborated network measurements and hysteresis.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const full=fs.readFileSync(path.join(__dirname,'../preview-public/theme.js'),'utf8');
const source=full.slice(0,full.lastIndexOf('(() => {',full.indexOf("const key = 'kirienko-color-theme'")));
function harness({conn,pathname='/kirienko-preview/',elapsed=100,ram=8,cores=8}={}){
 const docEvents={},events={},connEvents={},timers=new Map();let now=elapsed,id=0,entries=[],navEnd=0;
 const element=()=>({dataset:{},children:[],textContent:'',append(...x){this.children.push(...x)},remove(){this.removed=true},setAttribute(){},addEventListener(){}});
 const root=element(),body=element(),origin='https://preview.test';
 const document={documentElement:root,body:null,readyState:'loading',addEventListener:(k,fn)=>docEvents[k]=fn,createElement:element};
 const connection=conn&&{...conn,addEventListener:(k,fn)=>connEvents[k]=fn};
 const window={addEventListener:(k,fn)=>events[k]=fn,dispatchEvent:event=>events[event.type]?.(event)};
 const performance={now:()=>now,getEntriesByType:type=>type==='navigation'?[{domContentLoadedEventStart:navEnd}]:type==='resource'?entries:[]};
 vm.runInNewContext(source,{document,window,Event:class{constructor(type){this.type=type}},location:{pathname,href:origin+pathname,origin},URL,performance,navigator:{connection,deviceMemory:ram,hardwareConcurrency:cores},setTimeout:(fn,delay)=>{timers.set(++id,{fn,at:now+delay});return id},clearTimeout:key=>timers.delete(key)});
 function advance(ms){const end=now+ms;for(;;){let next=[...timers].filter(([,e])=>e.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;timers.delete(next[0]);now=next[1].at;next[1].fn()}now=end}
 return {root,body,advance,ready(t,resources=[]){advance(t-now);navEnd=t;entries=resources;document.readyState='interactive';document.body=body;docEvents.DOMContentLoaded()},change(props){Object.assign(connection,props);connEvents.change()},mode:()=>root.dataset.trafficMode,reason:()=>root.dataset.trafficReason};
}
const fast={effectiveType:'4g',downlink:10,rtt:50},weak={effectiveType:'4g',downlink:2,rtt:150},slow={effectiveType:'3g',downlink:.4,rtt:400};
for(const spec of [{conn:fast,ram:1,cores:2},{conn:fast},{conn:undefined}]){let h=harness(spec);assert.equal(h.mode(),'pending');h.ready(1700);assert.equal(h.mode(),'normal');assert.equal(h.reason(),undefined)}
for(const spec of [{conn:slow},{conn:slow,pathname:'/kirienko-preview/media/'},{conn:{...fast,saveData:true}}]){let h=harness(spec);assert.equal(h.mode(),'economy');h.ready(1000);assert.equal(h.mode(),'economy');assert.equal(h.body.children.length,1)}
const stalled=(name,initiatorType='script')=>({name:'https://preview.test/kirienko-preview/'+name,initiatorType,transferSize:90000,requestStart:100,responseStart:1400,responseEnd:1700});
let h=harness({conn:fast});h.ready(6500,[stalled('route.js')]);assert.equal(h.mode(),'normal','single delayed source does not demonstrate network issue');
h=harness({conn:fast});h.ready(6500,[stalled('route.js'),stalled('hero.mp4','video')]);assert.equal(h.mode(),'normal','media delay is excluded');
h=harness({conn:fast});h.ready(6500,[stalled('route.js'),stalled('style.css')]);assert.equal(h.reason(),'timing');assert.equal(h.mode(),'economy');
h=harness({conn:weak});h.ready(3800);assert.equal(h.mode(),'normal');
h=harness({conn:fast,pathname:'/kirienko-preview/about/'});h.ready(4800,[stalled('route.js'),stalled('style.css')]);assert.equal(h.mode(),'normal');
h=harness({conn:fast});h.ready(1200);h.change(slow);assert.equal(h.mode(),'normal');h.advance(3499);assert.equal(h.mode(),'normal');h.advance(1);assert.equal(h.mode(),'economy');assert.equal(h.reason(),'network');
h.change(fast);h.advance(11999);assert.equal(h.mode(),'economy');h.advance(1);assert.equal(h.mode(),'normal');
h.change({...fast,rtt:520});h.advance(6499);assert.equal(h.mode(),'normal');h.advance(1);assert.equal(h.mode(),'economy');
h=harness({conn:fast});h.ready(1200);h.change(slow);h.advance(1200);h.change(fast);h.advance(6000);assert.equal(h.mode(),'normal','single transient downgrade does not stop the video');
const html=fs.readFileSync(path.join(__dirname,'../preview-public/index.html'),'utf8');const video=html.match(/<video[^>]*class="ambient-video home-video"[^>]*>.*?<\/video>/)?.[0];assert(video);assert(!/<(?:source|video)\b[^>]*\s(?:src|poster|autoplay)=/.test(video));assert.equal((video.match(/data-src=/g)||[]).length,3);assert(video.includes('data-poster='));
console.log('PASS: network corroboration, transient downgrade, stable weak/RTT, recovery, initial timing, Save-Data, inert hero');
