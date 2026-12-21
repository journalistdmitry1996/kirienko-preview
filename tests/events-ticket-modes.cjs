const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

class Element {
  constructor(tag){this.tag=tag;this.children=[];this.value='';this.checked=false;this.events={};this.attrs={};this.textContent='';}
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this.children=items}
  addEventListener(event,fn){this.events[event]=fn}
  setAttribute(name,value){this.attrs[name]=value}
  removeAttribute(name){delete this.attrs[name]}
  scrollIntoView(){}
}
class DateFixture extends Date {
  constructor(...args){super(...(args.length?args:['2026-12-21T12:00:00Z']))}
}
const selectors=['showcase-events','events-results','events-city','events-city-menu','events-city-options','events-city-empty','events-filters','events-archive','events-count','next-live','next-live-headline'];
const ids=Object.fromEntries(selectors.map(key=>[key,new Element('div')]));
const ctx={window:{},document:{getElementById:key=>ids[key],createElement:tag=>new Element(tag)},Intl,Date:DateFixture,URL,Blob};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('preview-public/content-data.js','utf8'),ctx);
const ticket='https://stage-example.intickets.ru/seance/123456/';
ctx.window.__SITE_INTICKETS_HOSTS__=['stage-example.intickets.ru'];
// Fixtures are in memory only. Never publish these invented events or links.
ctx.window.__SITE_EVENTS__.push(
  { id:'test-online', title:'Онлайн',city:'Тест',date:'2027-04-01',status:'on_sale',ticketMode:'online',ticketUrl:ticket },
  { id:'test-both', title:'Оба канала',city:'Тест',date:'2027-04-02',status:'on_sale',ticketMode:'both',ticketUrl:ticket,ticketNote:'Пример: касса' },
  { id:'test-offline-with-url',title:'Только офлайн',city:'Тест',date:'2027-04-03',status:'on_sale',ticketMode:'offline',ticketUrl:ticket },
  { id:'test-archive',title:'Архив',city:'Озёрск',date:'2026-11-01',status:'completed',ticketMode:'offline'},
  { id:'test-unverified',title:'Непроверенная ссылка',city:'Тест',date:'2027-04-04',status:'on_sale',ticketMode:'both',ticketUrl:'https://unlisted.intickets.ru/seance/123456/' }
);
vm.runInContext(fs.readFileSync('preview-public/events.js','utf8'),ctx);
const rows=ids['events-results'].children;
const child=(parent,name)=>parent.children.find(x=>(x.className||'').split(' ').includes(name));
const info=row=>child(row,'concert-info');
const primary=row=>child(info(row),'concert-primary');
const checkout=row=>primary(row)&&child(primary(row),'concert-ticket');
assert.equal(rows.length,7);
for(let i=0;i<3;i++) {
  assert.equal(rows[i].children[0].children[1].textContent,'марта 2027');
  assert.equal(rows[i].children[1].children[0].textContent,'Билеты продаются офлайн');
  assert(!checkout(rows[i]));
  const summary=rows[i].children[1].children.find(x=>x.className==='concert-description');
  assert.match(summary.textContent,new RegExp(['Конош','Березник','Шенкурск'][i]));
  const note=rows[i].children[1].children.find(x=>x.className==='concert-ticket-note');
  const price=child(info(rows[i]),'concert-price');
  assert.equal(price.textContent,'Билеты в кассе: '+['500','600','600'][i]+' ₽,\u00a0детский – 350 ₽.');
  assert.match(note.textContent,/Для ветеранов, участников и семей участников СВО вход бесплатный\./);
  const cash=child(primary(rows[i]),'cash-contact');
  assert.equal(cash.children[0].tag,'button');
  assert.equal(cash.children[0].href,undefined);
  assert.equal(cash.children[1].hidden,true);
  cash.children[0].events.click();
  assert.equal(cash.children[1].hidden,false);
  assert.match(cash.children[1].textContent,/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/);
  const secondary=child(info(rows[i]),'concert-secondary');
  assert(!child(secondary,'concert-poster'), 'no modal support must never navigate away');
  const calendar=child(secondary,'concert-calendar'), url=new URL(calendar.href);
  assert.equal(url.origin,'https://calendar.google.com');
  assert.equal(url.pathname,'/calendar/r/eventedit');
  assert.equal(url.searchParams.get('action'),'TEMPLATE');
  assert.equal(url.searchParams.get('stz'),'Europe/Moscow');
  const utc=['20270304T160000Z','20270305T150000Z','20270306T130000Z'][i];
  assert.equal(url.searchParams.get('dates'),utc+'/'+utc);
  assert.equal(url.searchParams.get('location'),['Коноша, ДК «Коноша»','Березник, КДЦ «Березник»','Шенкурск, Дворец культуры и спорта'][i]);
  assert.equal(calendar.rel,'noopener noreferrer');
}
assert.equal(checkout(rows[3]).href,ticket);
assert.equal(checkout(rows[4]).href,ticket);
assert.equal(rows[4].children[1].children[0].textContent,'Билеты онлайн и офлайн');
assert.equal(child(info(rows[4]),'concert-ticket-note').textContent,'Пример: касса');
assert(!checkout(rows[5]));
assert(!checkout(rows[6]));
const cityField=ids['events-city'], options=()=>ids['events-city-options'].children;
function query(text){cityField.value=text;cityField.events.input();}
function key(key){cityField.events.keydown({key,preventDefault(){}});}
query('БЕ р');
assert.deepEqual(options().map(x=>x.textContent),['Березник']);
key('ArrowDown');key('Enter');
assert.equal(cityField.value,'Березник');
assert.equal(ids['events-results'].children.length,1);
query('куда');
assert.equal(options().length,0);
assert.equal(ids['events-city-empty'].textContent,'Город не найден');
key('Escape');
assert.equal(cityField.value,'Березник');
query('');
assert.equal(ids['events-results'].children.length,7);
assert.equal(options()[0].textContent,'Все города');
query('озер');
assert.equal(options().length,0);
ids['events-archive'].checked=true;ids['events-archive'].events.change();
query('озер');
assert.equal(options()[0].textContent,'Озёрск');
options()[0].events.click();
assert.equal(cityField.value,'Озёрск');
assert.equal(ids['events-results'].children.length,1);
ids['events-archive'].checked=false;ids['events-archive'].events.change();
assert.equal(cityField.value,'');
assert.equal(ids['events-results'].children.length,7);
assert.match(ids['next-live-headline'].textContent,/Коноша/);
console.log('PASS: offline, Intickets and mixed tickets; invalid URLs suppressed; city filter.');

for(const userAgent of ['Mozilla/5.0 (iPhone; CPU iPhone OS)', 'Mozilla/5.0 (Linux; Android 15) Mobile']) {
  const mobileIds=Object.fromEntries(selectors.map(key=>[key,new Element('div')]));
  mobileIds['events-city'].value='all';
  const mobile={window:{},navigator:{userAgent},document:{getElementById:key=>mobileIds[key],createElement:tag=>new Element(tag)},Intl,Date:DateFixture,URL,Blob};
  vm.createContext(mobile);
  for(const name of ['content-data.js','events.js']) vm.runInContext(fs.readFileSync('preview-public/'+name,'utf8'),mobile);
  for(const row of mobileIds['events-results'].children) {
    const tel=child(primary(row),'concert-phone');
    assert.equal(tel.tag,'a'); assert.match(tel.href,/^tel:\+7\d{10}$/);
    const calendar=child(child(info(row),'concert-secondary'),'concert-calendar');
    if(userAgent.includes('iPhone')){
      assert.match(calendar.href,/^\.\.\/assets\/calendar-[a-z0-9-]+\.ics$/);
      assert(fs.existsSync('preview-public/assets/'+calendar.href.split('/').pop()));
    }else assert.match(calendar.href,/^https:\/\/calendar\.google\.com\//);
  }
}
console.log('PASS: desktop number reveal without tel links; iPhone/Android mobile dial links.');
