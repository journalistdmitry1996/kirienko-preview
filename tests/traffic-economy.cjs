// Run with node; tests the initial decision, actual loading measurements and the manual notice.
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const full=fs.readFileSync(path.join(__dirname,'../preview-public/theme.js'),'utf8');
const source=full.slice(0,full.indexOf('\n\n(() => {',full.indexOf('window.addEventListener(\'pageshow\',sync);')));
function harness({conn,ram=8,cores=8,pathname='/kirienko-preview/',elapsed=100}={}){
 const docEvents={},events={},connEvents={},timers=[];let now=elapsed,callback;
 const element=()=>({dataset:{},children:[],textContent:'',append(...x){this.children.push(...x)},remove(){this.removed=true},setAttribute(){},addEventListener(){}});
 const root=element(),body=element();
 const document={documentElement:root,body:null,addEventListener:(k,fn)=>docEvents[k]=fn,createElement:element};
 const connection=conn&&{...conn,addEventListener:(k,fn)=>connEvents[k]=fn};
 const window={addEventListener:(k,fn)=>events[k]=fn,dispatchEvent:event=>events[event.type]?.(event)};
 const performance={now:()=>now,getEntriesByType:()=>[{domContentLoadedEventStart:0}]};
 class Observer{constructor(cb){callback=cb}observe(){}disconnect(){}}
 vm.runInNewContext(source,{document,window,Event:class{constructor(type){this.type=type}},location:{pathname},performance,PerformanceObserver:Observer,navigator:{connection,deviceMemory:ram,hardwareConcurrency:cores},setTimeout:(fn,delay)=>{timers.push({fn,delay});return timers.length},clearTimeout(){}});
 return {root,body,timers,ready(t){now=t;document.body=body;docEvents.DOMContentLoaded()},paint(t){callback({getEntries:()=>[{startTime:t}]})},change(props){Object.assign(connection,props);connEvents.change()},mode:()=>root.dataset.trafficMode,reason:()=>root.dataset.trafficReason};
}
const fast={effectiveType:'4g',downlink:10,rtt:50},weak={effectiveType:'4g',downlink:2,rtt:150},slow={effectiveType:'3g',downlink:.4,rtt:400};
for(const spec of [{conn:fast,ram:1,cores:2},{conn:fast},{conn:undefined}]){let h=harness(spec);assert.equal(h.mode(),'pending');h.paint(650);h.ready(1700);assert.equal(h.mode(),'normal');assert.equal(h.reason(),undefined)}
for(const spec of [{conn:slow},{conn:slow,pathname:'/kirienko-preview/media/'},{conn:{...fast,saveData:true}}]){let h=harness(spec);assert.equal(h.mode(),'economy');h.ready(1000);assert.equal(h.mode(),'economy');assert.equal(h.body.children.length,1)}
let h=harness({conn:fast});h.paint(1700);assert.equal(h.reason(),'timing');h.ready(2200);assert.equal(h.mode(),'economy');
h=harness({conn:fast});h.ready(2600);assert.equal(h.reason(),'timing');
h=harness({conn:weak});h.paint(2000);h.ready(3800);assert.equal(h.mode(),'normal');
h=harness({conn:fast,pathname:'/kirienko-preview/about/'});h.paint(1900);h.ready(2850);assert.equal(h.mode(),'normal');
h=harness({conn:fast,pathname:'/kirienko-preview/about/'});h.ready(3000);assert.equal(h.reason(),'timing');
h=harness({conn:fast});h.ready(1200);h.change(slow);assert.equal(h.reason(),'network');h.change(fast);assert.equal(h.mode(),'normal');
const html=fs.readFileSync(path.join(__dirname,'../preview-public/index.html'),'utf8');const video=html.match(/<video[^>]*class="ambient-video home-video"[^>]*>.*?<\/video>/)?.[0];assert(video);assert(!/<(?:source|video)\b[^>]*\s(?:src|poster|autoplay)=/.test(video));assert.equal((video.match(/data-src=/g)||[]).length,3);assert(video.includes('data-poster='));
console.log('PASS: fast/slow connection, Save-Data, low hardware not a trigger, time thresholds, network changes, inert hero sources');
