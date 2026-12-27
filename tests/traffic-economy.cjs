// R16 deterministic network policy and real UI control events, including session persistence.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const full=fs.readFileSync(path.join(__dirname,'../preview-public/theme.js'),'utf8');
const source=full.slice(0,full.lastIndexOf('(() => {',full.indexOf("const key = 'kirienko-color-theme'")));
function harness({conn,pathname='/kirienko-preview/',elapsed=100,ram=8,cores=8,stored={}}={}){
 const docEvents={},events={},connEvents={},timers=new Map();let now=elapsed,id=0,entries=[],navEnd=0;
 const element=(tag='div')=>({tag,dataset:{},children:[],textContent:'',value:'',handlers:{},attrs:{},append(...x){this.children.push(...x)},remove(){this.removed=true},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){this.handlers[k]=fn},fire(k){this.handlers[k]?.({target:this})}});
 const root=element(),body=element('body'),footer=element('footer'),origin='https://preview.test';
 const document={documentElement:root,body:null,readyState:'loading',addEventListener:(k,fn)=>docEvents[k]=fn,createElement:element,querySelector:s=>s==='#site-footer .footer-legal'?footer:null};
 const connection=conn&&{...conn,addEventListener:(k,fn)=>connEvents[k]=fn};
 const window={addEventListener:(k,fn)=>events[k]=fn,dispatchEvent:event=>events[event.type]?.(event)};
 const performance={now:()=>now,getEntriesByType:type=>type==='navigation'?[{domContentLoadedEventStart:navEnd}]:type==='resource'?entries:[]};
 const sessionStorage={getItem:k=>stored[k]||null,setItem:(k,v)=>stored[k]=v,removeItem:k=>delete stored[k]};
 vm.runInNewContext(source,{document,window,sessionStorage,Event:class{constructor(type){this.type=type}},location:{pathname,href:origin+pathname,origin},URL,performance,navigator:{connection,deviceMemory:ram,hardwareConcurrency:cores},setTimeout:(fn,delay)=>{timers.set(++id,{fn,at:now+delay});return id},clearTimeout:key=>timers.delete(key)});
 function advance(ms){const end=now+ms;for(;;){let next=[...timers].filter(([,e])=>e.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;timers.delete(next[0]);now=next[1].at;next[1].fn()}now=end}
 function find(node,tag){if(node.tag===tag&&!node.removed)return node;return node.children.map(x=>typeof x==='object'&&find(x,tag)).find(Boolean)}
 return {root,body,footer,stored,advance,ready(t,resources=[]){advance(t-now);navEnd=t;entries=resources;document.readyState='interactive';document.body=body;docEvents.DOMContentLoaded()},change(props){Object.assign(connection,props);connEvents.change()},set(value){const control=find(footer,'select');assert(control,'traffic setting exists in footer');control.value=value;control.fire('change')},mode:()=>root.dataset.trafficMode,reason:()=>root.dataset.trafficReason,pref:()=>root.dataset.trafficPreference,notice:()=>find(body,'aside')};
}
const fast={effectiveType:'4g',downlink:10,rtt:50},weak={effectiveType:'4g',downlink:2,rtt:150},medium={effectiveType:'3g',downlink:1.2,rtt:350},slow={effectiveType:'3g',downlink:.4,rtt:400};
for(const spec of [{conn:fast,ram:1,cores:2},{conn:fast},{conn:weak},{conn:medium},{conn:undefined}]){let h=harness(spec);assert.equal(h.mode(),'pending');h.ready(1700);assert.equal(h.mode(),'normal');assert.equal(h.reason(),undefined);assert.equal(h.pref(),'auto')}
for(const conn of [{...fast,saveData:true},{effectiveType:'2g'}]){let h=harness({conn});assert.equal(h.mode(),'economy');h.ready(1000);assert.equal(h.mode(),'economy');assert(h.notice())}
const stalled=(name,initiatorType='script')=>({name:'https://preview.test/kirienko-preview/'+name,initiatorType,transferSize:90000,requestStart:100,responseStart:2000,responseEnd:2300});
let h=harness({conn:fast});h.ready(13000,[stalled('route.js'),stalled('style.css'),stalled('theme.js')]);assert.equal(h.mode(),'normal','known good network must not be punished for server/CPU/initial delays');
h=harness({conn:undefined});h.ready(13000,[stalled('route.js'),stalled('style.css'),stalled('hero.mp4','video')]);assert.equal(h.mode(),'normal','media delays do not count');
h=harness({conn:undefined});h.ready(13000,[stalled('route.js'),stalled('style.css'),stalled('theme.js')]);assert.equal(h.mode(),'economy');assert.equal(h.reason(),'timing');
h=harness({conn:slow});h.ready(1000);assert.equal(h.mode(),'pending');h.advance(9100);assert.equal(h.mode(),'economy');assert.equal(h.reason(),'network');
h=harness({conn:fast});h.ready(1200);h.change(slow);h.advance(9999);assert.equal(h.mode(),'normal');h.advance(1);assert.equal(h.mode(),'economy');h.change(fast);h.advance(14999);assert.equal(h.mode(),'economy');h.advance(1);assert.equal(h.mode(),'normal');
h=harness({conn:fast});h.ready(1200);h.change({...fast,rtt:700});h.advance(15000);assert.equal(h.mode(),'normal','high RTT alone with high bandwidth is not sufficient');h.change(slow);h.advance(5000);h.change(fast);h.advance(15000);assert.equal(h.mode(),'normal','transient downgrade ignored');
h=harness({conn:{...fast,saveData:true}});h.ready(1000);h.set('full');assert.equal(h.mode(),'normal');assert.equal(h.pref(),'full');h.change({saveData:true,...slow});assert.equal(h.mode(),'normal');let restored=harness({conn:slow,stored:h.stored});assert.equal(restored.mode(),'normal');restored.ready(1000);restored.set('auto');assert.equal(restored.pref(),'auto');restored.advance(10000);assert.equal(restored.mode(),'economy');restored.set('full');assert.equal(restored.mode(),'normal');restored.set('economy');assert.equal(restored.mode(),'economy');assert.equal(restored.reason(),'manual');
h=harness({conn:fast});h.ready(1000);h.set('economy');assert.equal(h.mode(),'economy');h.set('auto');assert.equal(h.mode(),'normal');
const html=fs.readFileSync(path.join(__dirname,'../preview-public/index.html'),'utf8');const video=html.match(/<video[^>]*class="ambient-video home-video"[^>]*>.*?<\/video>/)?.[0];assert(video);assert(!/<(?:source|video)\b[^>]*\s(?:src|poster|autoplay)=/.test(video));assert.equal((video.match(/data-src=/g)||[]).length,3);assert(video.includes('data-poster='));
console.log('PASS: good and moderate network full, confirmed weak networks, fallback timing, manual full/economy/auto, session, inert hero');
