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
const checkout=row=>row.children[2].children.find(x=>x.className==='concert-ticket');
assert.equal(rows.length,7);
for(let i=0;i<3;i++) {
  assert.equal(rows[i].children[0].children[1].textContent,'марта 2027');
  assert.equal(rows[i].children[1].children[0].textContent,'Билеты продаются офлайн');
  assert(!checkout(rows[i]));
  assert.match(rows[i].children[2].children.find(x=>x.className==='concert-phone').href,/^tel:\+7\d{10}$/);
  assert.match(rows[i].children[2].children.find(x=>x.className==='concert-poster').href,/^\.\.\/assets\/kir-poster-.*\.webp$/);
}
assert.equal(checkout(rows[3]).href,ticket);
assert.equal(checkout(rows[4]).href,ticket);
assert.equal(rows[4].children[1].children[0].textContent,'Билеты онлайн и офлайн');
assert.equal(rows[4].children[1].children[3].textContent,'Пример: касса');
assert(!checkout(rows[5]));
assert(!checkout(rows[6]));
ids['events-city'].value='Шенкурск'; ids['events-city'].events.change();
assert.equal(ids['events-results'].children.length,1);
assert.match(ids['next-live-headline'].textContent,/Коноша/);
console.log('PASS: offline, Intickets and mixed tickets; invalid URLs suppressed; city filter.');
