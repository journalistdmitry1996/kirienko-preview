const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

class Element {
  constructor(tag){this.tag=tag;this.children=[];this.value='';this.checked=false;this.events={};this.textContent='';}
  append(...items){this.children.push(...items)}
  replaceChildren(){this.children=[]}
  addEventListener(event,fn){this.events[event]=fn}
  setAttribute(){}
}
class DateFixture extends Date {
  constructor(...args){super(...(args.length?args:['2026-12-21T12:00:00Z']))}
}
const selectors=['showcase-events','events-results','events-city','events-filters','events-archive','events-count','next-live','next-live-headline'];
const ids=Object.fromEntries(selectors.map(key=>[key,new Element('div')]));
ids['events-city'].value='all';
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
  assert.match(price.textContent,new RegExp(['500','600','600'][i]+' ₽'));
  assert.match(price.textContent,/350 ₽/);
  assert.match(note.textContent,/Для ветеранов, участников и семей участников СВО вход бесплатный\./);
  const cash=child(primary(rows[i]),'cash-contact');
  assert.equal(cash.children[0].tag,'button');
  assert.equal(cash.children[0].href,undefined);
  assert.equal(cash.children[1].hidden,true);
  cash.children[0].events.click();
  assert.equal(cash.children[1].hidden,false);
  assert.match(cash.children[1].textContent,/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/);
  assert(!child(child(info(rows[i]),'concert-secondary'),'concert-poster'), 'no modal support must never navigate away');
}
assert.equal(checkout(rows[3]).href,ticket);
assert.equal(checkout(rows[4]).href,ticket);
assert.equal(rows[4].children[1].children[0].textContent,'Билеты онлайн и офлайн');
assert.equal(child(info(rows[4]),'concert-ticket-note').textContent,'Пример: касса');
assert(!checkout(rows[5]));
assert(!checkout(rows[6]));
ids['events-city'].value='Шенкурск'; ids['events-city'].events.change();
assert.equal(ids['events-results'].children.length,1);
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
  }
}
console.log('PASS: desktop number reveal without tel links; iPhone/Android mobile dial links.');
