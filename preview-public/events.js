(()=>{
'use strict';
const panel=document.getElementById('showcase-events');
const results=document.getElementById('events-results');
const city=document.getElementById('events-city');
const filters=document.getElementById('events-filters');
const count=document.getElementById('events-count');
const spotlight=document.getElementById('next-live');
const headline=document.getElementById('next-live-headline');
const posterDialog=document.getElementById('poster-viewer');
const posterViewer=posterDialog&&typeof posterDialog.showModal==='function'?posterDialog:null;
const visitor=typeof navigator==='undefined'?{}:navigator;
const dialOnDevice=visitor.userAgentData?.mobile===true||/iPhone|Windows Phone|Android.*Mobile/i.test(visitor.userAgent||'');
const appleCalendarDevice=/iPhone|iPad|iPod/i.test(visitor.userAgent||'')
 || (visitor.platform==='MacIntel'&&visitor.maxTouchPoints>1);

let posterOpener=null;
if(posterViewer){
 const img=posterViewer.querySelector('.poster-image'),feedback=posterViewer.querySelector('.poster-feedback');
 img.addEventListener('load',()=>{if(posterViewer.open){img.hidden=false;feedback.hidden=true}});
 img.addEventListener('error',()=>{if(posterViewer.open){img.hidden=true;feedback.textContent='Не удалось загрузить афишу.';feedback.hidden=false}});
 posterViewer.querySelector('.poster-close').addEventListener('click',()=>posterViewer.close());
 posterViewer.addEventListener('click',event=>{if(event.target===posterViewer)posterViewer.close()});
 posterViewer.addEventListener('close',()=>{
   img.removeAttribute('src');img.hidden=true;
   if(posterOpener?.isConnected)posterOpener.focus({preventScroll:true});
   posterOpener=null;
 });
}
function openPoster(trigger,e){
 if(!posterViewer||!e.poster)return;
 const img=posterViewer.querySelector('.poster-image');
 const feedback=posterViewer.querySelector('.poster-feedback');
 const description=posterViewer.querySelector('.poster-description');
 if(description){description.textContent=e.description;description.hidden=!e.description;}
 const note=posterViewer.querySelector('.poster-ticket-note');
 const phone=posterViewer.querySelector('.poster-boxoffice');
 posterViewer.querySelector('#poster-title').textContent=e.title;
 posterViewer.querySelector('#poster-meta').textContent=[dateLabel(e),e.time,e.city,e.venue,e.ageRating].filter(Boolean).join(' · ');
 note.textContent=e.ticketNote;note.hidden=!e.ticketNote;
 const boxOffice=e.ticketPhone&&e.date>=today&&['planned','on_sale'].includes(e.status)&&['offline','both'].includes(e.ticketMode);
 phone.hidden=!boxOffice;
 if(boxOffice)phone.replaceChildren(cashControl(e,true));else phone.replaceChildren();
 feedback.textContent='Загружаем афишу…';feedback.hidden=false;img.hidden=true;
 img.alt='Афиша концерта: '+e.city+', '+dateLabel(e);
 try{posterViewer.showModal()}catch{return false}
 posterOpener=trigger;
 img.src='../assets/'+e.poster;
 return true;
}

const statuses={on_sale:'Билеты в продаже',planned:'Анонс',sold_out:'Аншлаг',postponed:'Перенесён',cancelled:'Отменён',completed:'Завершён'};
const approvedTicketHosts=new Set((Array.isArray(window.__SITE_INTICKETS_HOSTS__)?window.__SITE_INTICKETS_HOSTS__:[])
  .filter(host=>typeof host==='string'&&/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.intickets\.ru$/.test(host)));
function urlAllowed(value){
  if(typeof value!=='string'||value.length>250||!/^(?:https:\/\/)[a-z0-9.-]+\/seance\/[1-9]\d{0,19}\/$/.test(value))return null;
  try{
    const x=new URL(value);
    return x.protocol==='https:'&&!x.username&&!x.password&&!x.port&&!x.search&&!x.hash&&approvedTicketHosts.has(x.hostname)?x.href:null;
  }catch{return null;}
}
// Keep the children's fare label with the visible space after the adult fare.
const formatTicketNote=note=>note.replace(/(\d\s*₽,)[ \t\u00a0]*(?=детский(?:\s|$))/giu,'$1\u00a0');
function validate(e){if(!e||typeof e!=='object'||typeof e.id!=='string'||typeof e.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date))return null;const d=new Date(e.date+'T12:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==e.date)return null;return {id:String(e.id).slice(0,60),title:typeof e.title==='string'?e.title.slice(0,150):'Концерт',city:typeof e.city==='string'?e.city.slice(0,80):'',venue:typeof e.venue==='string'?e.venue.slice(0,160):'',date:e.date,time:/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?e.time:'',status:Object.prototype.hasOwnProperty.call(statuses,e.status)?e.status:'planned',ticketMode:['offline','both'].includes(e.ticketMode)?e.ticketMode:'online',ticketUrl:e.ticketMode==='offline'?null:urlAllowed(e.ticketUrl||''),ticketNote:typeof e.ticketNote==='string'?formatTicketNote(e.ticketNote.trim().slice(0,160)):'',ticketPhone:typeof e.ticketPhone==='string'&&/^\+7\d{10}$/.test(e.ticketPhone)?e.ticketPhone:'',poster:typeof e.poster==='string'&&/^kir-poster-[a-z0-9-]{1,55}\.webp$/.test(e.poster)?e.poster:'',description:typeof e.description==='string'?e.description.slice(0,600):'',ageRating:['0+','6+','12+','16+','18+'].includes(e.ageRating)?e.ageRating:''};}
const events=window.__SITE_EVENTS__;
const safeEvents=(Array.isArray(events)?events:[]).slice(0,1000).map(validate).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date));
const now=new Date();const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
function el(tag,cl,text){const n=document.createElement(tag);if(cl)n.className=cl;if(text!==undefined)n.textContent=text;return n}
function cashControl(e,inPoster=false){
 const cls=inPoster?'button outline cash-trigger':'concert-phone cash-trigger';
 if(dialOnDevice){
  const link=el('a',cls,'Позвонить в кассу');link.href='tel:'+e.ticketPhone;
  link.setAttribute('aria-label',`Позвонить в кассу: ${e.city}`);
  return link;
 }
 const wrap=el('span','cash-contact');
 const button=el('button',cls,'Показать номер кассы');button.type='button';button.setAttribute('aria-expanded','false');
 const number=el('span','cash-number');number.setAttribute('aria-live','polite');number.hidden=true;
 const pretty=e.ticketPhone.replace(/^(\+7)(\d{3})(\d{3})(\d{2})(\d{2})$/,'$1 ($2) $3-$4-$5');
 button.addEventListener('click',()=>{
   const show=number.hidden;number.hidden=!show;number.textContent=show?pretty:'';
   button.setAttribute('aria-expanded',String(show));button.textContent=show?'Скрыть номер кассы':'Показать номер кассы';
 });
 wrap.append(button,number);
 return wrap;
}

function dateLabel(e){const d=new Date(`${e.date}T12:00:00`);return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).format(d)}
function calendarControl(e){
 // Published start times are Moscow time; no confirmed end time or duration.
 const start=new Date(e.date+'T'+e.time+':00+03:00');
 if(!e.time||!Number.isFinite(start.getTime())||start<=now||!/^[a-z0-9-]{1,60}$/.test(e.id))return null;
 const text=appleCalendarDevice?'В Календарь Apple':'В Google Календарь';
 const link=el('a','concert-calendar',text);
 link.setAttribute('aria-label',text+': '+e.title+', '+e.city+', '+dateLabel(e));
 if(appleCalendarDevice){
  link.href='../assets/calendar-'+e.id+'.ics';
 }else{
  const url=new URL('https://calendar.google.com/calendar/r/eventedit');
  const utc=start.toISOString().replace(/[-:]|\.\d{3}/g,'');
  url.searchParams.set('action','TEMPLATE');
  url.searchParams.set('dates',utc+'/'+utc);
  url.searchParams.set('stz','Europe/Moscow');
  url.searchParams.set('etz','Europe/Moscow');
  url.searchParams.set('text',e.title);
  url.searchParams.set('location',[e.city,e.venue].filter(Boolean).join(', '));
  url.searchParams.set('details',e.description);
  link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
 }
 return link;
}
function entry(e){const item=el('article','concert-item');const when=el('div','concert-when');const date=new Date(e.date+'T12:00:00');
 const parts=Object.fromEntries(new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).formatToParts(date).map(part=>[part.type,part.value]));
 when.append(el('b','concert-day',String(date.getDate()).padStart(2,'0')),el('span','concert-month',parts.month+' '+parts.year));
 const body=el('div','concert-info');
 const active=e.date>=today&&['on_sale','planned'].includes(e.status);
 let badge=statuses[e.status];
 if(active&&e.ticketMode==='offline')badge='';
 else if(active&&e.ticketMode==='both')badge=e.status==='planned'?'Анонс · онлайн и офлайн':(e.ticketUrl?'Билеты онлайн и офлайн':'Билеты офлайн · ссылка уточняется');
 else if(e.status==='on_sale'&&!e.ticketUrl)badge='Ссылка на билеты уточняется';
 if(badge)body.append(el('span','concert-status',badge));
 body.append(el('h3',null,e.title),el('p','concert-venue',[e.city,e.venue,e.time,e.ageRating].filter(Boolean).join(' · ')));

 // The first sentence of the published cash notice contains the confirmed price.
 const price=active&&e.ticketNote.match(/^Билеты в кассе: [^.]+\./u)?.[0];
 const note=price?e.ticketNote.slice(price.length).trim():active?e.ticketNote:'';
 if(price)body.append(el('p','concert-price',price));
 if(active&&e.ticketMode==='offline')body.append(el('p','concert-purchase-mode','Билеты в кассе площадки'));
 const primary=el('div','concert-actions concert-primary');
 if(e.ticketUrl&&e.date>=today&&e.status==='on_sale'){const link=el('a','concert-ticket','Билеты в Intickets ↗');link.href=e.ticketUrl;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',`Купить билеты: ${e.title} (Intickets, откроется в новой вкладке)`);primary.append(link)}
 if(active&&e.ticketPhone&&['offline','both'].includes(e.ticketMode))primary.append(cashControl(e));
 const actions=el('div','concert-actions concert-secondary');
 const calendar=active?calendarControl(e):null;
 if(calendar)actions.append(calendar);
 if(e.poster){const poster=el('a','concert-poster','О концерте');poster.href='../assets/'+e.poster;poster.target='_blank';poster.rel='noopener noreferrer';poster.setAttribute('aria-label',`О концерте: ${e.city}, ${dateLabel(e)}`);if(posterViewer){poster.setAttribute('aria-haspopup','dialog');poster.addEventListener('click',event=>{if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return; if(openPoster(poster,e))event.preventDefault()});}actions.append(poster)}

 if(primary.children.length)body.append(primary);
 if(actions.children.length)body.append(actions);
 if(note)body.append(el('p','concert-ticket-note',note));
 if(e.description)body.append(el('p','concert-description',e.description));
 item.append(when,body);return item}
function countText(n){const mod100=n%100,mod10=n%10;return `${n} ${mod100>=11&&mod100<=14?'событий':mod10===1?'событие':mod10>=2&&mod10<=4?'события':'событий'}`}
const currentEvents=()=>safeEvents.filter(e=>e.date>=today);
let chosenCity='';
function render(){
 results.replaceChildren();
 const view=currentEvents().filter(e=>!chosenCity||e.city===chosenCity);
 count.textContent=view.length?countText(view.length):'Даты уточняются';
 if(!view.length){
  const block=el('div','events-empty'),symbol=el('span','events-empty-symbol','♪'),copy=el('div');
  symbol.setAttribute('aria-hidden','true');
  copy.append(el('strong',null,safeEvents.length?'В выбранном городе пока нет выступлений':'Афиша готовится к публикации'),el('p',null,'Следите за новыми датами: подтверждённые концерты будут опубликованы здесь.'));
  block.append(symbol,copy);results.append(block);
 }else view.forEach(e=>results.append(entry(e)));
}
function initCityFilter(){
 const menu=document.getElementById('events-city-menu'),list=document.getElementById('events-city-options'),empty=document.getElementById('events-city-empty');
 if(!menu||!list||!empty)return;
 const normalize=text=>text.toLocaleLowerCase('ru').replace(/\u0451/g,'е').replace(/\s+/g,'');
 const cities=()=>[...new Set(currentEvents().map(e=>e.city).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
 let choices=[],options=[],active=-1;
 function close(){
  menu.hidden=true;city.setAttribute('aria-expanded','false');city.removeAttribute('aria-activedescendant');
  city.value=chosenCity;
 }
 function choose(value){
  chosenCity=value;close();render();
 }
 function mark(next,scroll=false){
  active=next;
  options.forEach((option,i)=>option.setAttribute('aria-selected',String(next===i||(next<0&&choices[i]===chosenCity))));
  if(next<0)city.removeAttribute('aria-activedescendant');
  else{
   const option=options[next];
   city.setAttribute('aria-activedescendant',option.id);
   if(scroll)option.scrollIntoView({block:'nearest',inline:'nearest'});
  }
 }
 function show(query=''){
  const q=normalize(query);
  choices=q?cities().filter(name=>normalize(name).includes(q)):['',...cities()];
  options=choices.map((name,i)=>{
   const option=el('div','events-city-option',name||'Все города');
   option.id='events-city-option-'+i;option.setAttribute('role','option');
   option.addEventListener('mousedown',event=>event.preventDefault());
   option.addEventListener('click',()=>choose(name));
   return option;
  });
  list.replaceChildren(...options);
  menu.hidden=false;city.setAttribute('aria-expanded','true');
  empty.textContent=choices.length?'':'Город не найден';
  mark(-1);
 }
 city.addEventListener('focus',()=>{show();if(city.value)city.select()});
 city.addEventListener('click',()=>{
  if(menu.hidden)show();
  if(chosenCity&&city.value===chosenCity)city.select();
 });
 city.addEventListener('blur',close);
 city.addEventListener('input',()=>{
  if(!city.value&&chosenCity){chosenCity='';render()}
  show(city.value);
 });
 city.addEventListener('keydown',event=>{
  if(event.isComposing||event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.key==='Escape'&&!menu.hidden){event.preventDefault();close();return}
  if(['ArrowDown','ArrowUp'].includes(event.key)){
   event.preventDefault();
   if(menu.hidden)show();
   if(!choices.length)return;
   const next=event.key==='ArrowDown'?Math.min(active+1,choices.length-1):(active<0?choices.length-1:Math.max(active-1,0));
   mark(next,true);
  }else if(event.key==='Enter'&&!menu.hidden&&choices.length){
   event.preventDefault();choose(choices[active<0?0:active]);
  }
 });
}
if(panel&&results&&city&&filters&&count&&safeEvents.length){filters.hidden=false;initCityFilter()}
if(spotlight)spotlight.hidden=true;
const nearest=safeEvents.find(e=>e.date>=today&&!['cancelled','completed','postponed'].includes(e.status));if(nearest&&spotlight&&headline){spotlight.hidden=false;headline.textContent=`${new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short'}).format(new Date(nearest.date+'T12:00:00'))} · ${nearest.city} · ${nearest.title}`;}
if(panel&&results&&city&&filters&&count)render();
})();
