(()=>{
'use strict';
const panel=document.getElementById('showcase-events');
const results=document.getElementById('events-results');
const city=document.getElementById('events-city');
const filters=document.getElementById('events-filters');
const archive=document.getElementById('events-archive');
const count=document.getElementById('events-count');
const spotlight=document.getElementById('next-live');
const headline=document.getElementById('next-live-headline');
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
function validate(e){if(!e||typeof e!=='object'||typeof e.id!=='string'||typeof e.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date))return null;const d=new Date(e.date+'T12:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==e.date)return null;return {id:String(e.id).slice(0,60),title:typeof e.title==='string'?e.title.slice(0,150):'Концерт',city:typeof e.city==='string'?e.city.slice(0,80):'',venue:typeof e.venue==='string'?e.venue.slice(0,160):'',date:e.date,time:/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?e.time:'',status:Object.hasOwn(statuses,e.status)?e.status:'planned',ticketMode:['offline','both'].includes(e.ticketMode)?e.ticketMode:'online',ticketUrl:e.ticketMode==='offline'?null:urlAllowed(e.ticketUrl||''),ticketNote:typeof e.ticketNote==='string'?e.ticketNote.trim().slice(0,160):'',ticketPhone:typeof e.ticketPhone==='string'&&/^\+7\d{10}$/.test(e.ticketPhone)?e.ticketPhone:'',poster:typeof e.poster==='string'&&/^kir-poster-[a-z0-9-]{1,55}\.webp$/.test(e.poster)?e.poster:'',description:typeof e.description==='string'?e.description.slice(0,600):'',ageRating:['0+','6+','12+','16+','18+'].includes(e.ageRating)?e.ageRating:''};}
const events=window.__SITE_EVENTS__;
const safeEvents=(Array.isArray(events)?events:[]).slice(0,1000).map(validate).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date));
const now=new Date();const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
function el(tag,cl,text){const n=document.createElement(tag);if(cl)n.className=cl;if(text!==undefined)n.textContent=text;return n}
function dateLabel(e){const d=new Date(`${e.date}T12:00:00`);return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).format(d)}
function addCalendar(e){const dt=e.date.replaceAll('-','');const start=e.time?'DTSTART:'+dt+'T'+e.time.replace(':','')+'00':'DTSTART;VALUE=DATE:'+dt;
 const escape=t=>String(t).replaceAll('\\','\\\\').replace(/\r\n|\r|\n/g,'\\n').replaceAll(',','\\,').replaceAll(';','\\;');
 const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Andrey Kirienko//Concert Calendar//RU','BEGIN:VEVENT',`UID:${encodeURIComponent(e.id)}@andreykirmusic`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'')}`,start,`SUMMARY:${escape(e.title)}`,`LOCATION:${escape([e.city,e.venue].filter(Boolean).join(', '))}`,`DESCRIPTION:${escape(e.description)}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');
 const blob=new Blob([text],{type:'text/calendar;charset=utf-8'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download=`concert-${e.date}.ics`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),6000)}
function entry(e){const item=el('article','concert-item');const when=el('div','concert-when');const date=new Date(e.date+'T12:00:00');
 const parts=Object.fromEntries(new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).formatToParts(date).map(part=>[part.type,part.value]));
 when.append(el('b','concert-day',String(date.getDate()).padStart(2,'0')),el('span','concert-month',parts.month+' '+parts.year));
 const body=el('div','concert-info');
 const active=e.date>=today&&['on_sale','planned'].includes(e.status);
 let badge=statuses[e.status];
 if(active&&e.ticketMode==='offline')badge='Билеты продаются офлайн';
 else if(active&&e.ticketMode==='both')badge=e.status==='planned'?'Анонс · онлайн и офлайн':(e.ticketUrl?'Билеты онлайн и офлайн':'Билеты офлайн · ссылка уточняется');
 else if(e.status==='on_sale'&&!e.ticketUrl)badge='Ссылка на билеты уточняется';
 body.append(el('span','concert-status',badge),el('h3',null,e.title),el('p',null,[e.city,e.venue,e.time,e.ageRating].filter(Boolean).join(' · ')));
 if(active&&e.ticketNote)body.append(el('p','concert-ticket-note',e.ticketNote));
 const actions=el('div','concert-actions');const calendar=el('button','concert-save','В календарь ↗');calendar.type='button';calendar.setAttribute('aria-label',`Сохранить в календарь: ${e.title}, ${dateLabel(e)}`);calendar.addEventListener('click',()=>addCalendar(e));if(e.date>=today&&!['cancelled','completed','postponed'].includes(e.status))actions.append(calendar);
 if(e.ticketUrl&&e.date>=today&&e.status==='on_sale'){const link=el('a','concert-ticket','Билеты в Intickets ↗');link.href=e.ticketUrl;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',`Купить билеты: ${e.title} (Intickets, откроется в новой вкладке)`);actions.append(link)}
 if(active&&e.ticketPhone&&['offline','both'].includes(e.ticketMode)){const phone=el('a','concert-phone','Позвонить в кассу');phone.href='tel:'+e.ticketPhone;phone.setAttribute('aria-label',`Позвонить в кассу: ${e.city}, ${e.ticketPhone}`);actions.append(phone)}
 if(e.poster){const poster=el('a','concert-poster','Смотреть афишу ↗');poster.href='../assets/'+e.poster;poster.target='_blank';poster.rel='noopener noreferrer';poster.setAttribute('aria-label',`Смотреть афишу: ${e.city}, ${dateLabel(e)} (новая вкладка)`);actions.append(poster)}
 item.append(when,body,actions);return item}
function countText(n){const mod100=n%100,mod10=n%10;return `${n} ${mod100>=11&&mod100<=14?'событий':mod10===1?'событие':mod10>=2&&mod10<=4?'события':'событий'}`}
function render(){results.replaceChildren();const chosen=city.value;const showOld=archive.checked;const view=safeEvents.filter(e=>(chosen==='all'||e.city===chosen)&&(showOld||e.date>=today));count.textContent=view.length?countText(view.length):'Даты уточняются';if(!view.length){const block=el('div','events-empty');const symbol=el('span','events-empty-symbol','♪');symbol.setAttribute('aria-hidden','true');const copy=el('div');copy.append(el('strong',null,safeEvents.length?'В выбранном городе пока нет выступлений':'Афиша готовится к публикации'),el('p',null,'Следите за новыми датами: подтверждённые концерты будут опубликованы здесь.'));block.append(symbol,copy);results.append(block)}else view.forEach(e=>results.append(entry(e)))}
const cities=[...new Set(safeEvents.map(e=>e.city).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
if(panel&&results&&city&&filters&&archive&&count&&safeEvents.length){filters.hidden=false;for(const name of cities){const opt=el('option',null,name);opt.value=name;city.append(opt)}city.addEventListener('change',render);archive.addEventListener('change',render)}
const nearest=safeEvents.find(e=>e.date>=today&&!['cancelled','completed','postponed'].includes(e.status));if(nearest&&spotlight&&headline){spotlight.hidden=false;headline.textContent=`${new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short'}).format(new Date(nearest.date+'T12:00:00'))} · ${nearest.city} · ${nearest.title}`;}
if(panel&&results&&city&&filters&&archive&&count)render();
})();
