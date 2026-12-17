(()=>{
'use strict';
const panel=document.getElementById('showcase-events'); if(!panel)return;
const results=document.getElementById('events-results');
const city=document.getElementById('events-city');
const filters=document.getElementById('events-filters');
const archive=document.getElementById('events-archive');
const warning=document.getElementById('events-demo-warning');
const count=document.getElementById('events-count');
const spotlight=document.getElementById('next-live');
const headline=document.getElementById('next-live-headline');
const demo=new URLSearchParams(location.search).get('demo')==='1' && (location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname));
const demoEvents=[
 {id:'demo-01',title:'Демонстрационный концерт',city:'Москва',venue:'Пример концертной площадки',date:'2027-03-20',time:'19:00',status:'on_sale',ticketUrl:'',description:'Пример карточки. Это не реальный концерт.'},
 {id:'demo-02',title:'Демонстрационная программа «Настоящая Россия»',city:'Тула',venue:'Пример площадки',date:'2027-05-10',time:'18:30',status:'planned',ticketUrl:'',description:'Тестовая запись для проверки дизайна.'},
 {id:'demo-03',title:'Архивный пример',city:'Москва',venue:'Демо-площадка',date:'2026-04-18',time:'17:00',status:'completed',ticketUrl:'',description:'Пример архива выступлений.'}
];
const statuses={on_sale:'Билеты в продаже',planned:'Анонс',sold_out:'Аншлаг',postponed:'Перенесён',cancelled:'Отменён',completed:'Завершён'};
const urlAllowed=(u)=>{try{const x=new URL(u);return x.protocol==='https:'&&!x.username&&!x.password&&!x.port&&['afisha.yandex.ru','www.afisha.ru','afisha.ru'].includes(x.hostname)?x.href:null}catch{return null}};
function validate(e){if(!e||typeof e!=='object'||typeof e.id!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date||''))return null;const d=new Date(e.date+'T12:00:00');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==e.date)return null;return {id:String(e.id).slice(0,60),title:String(e.title||'Концерт').slice(0,150),city:String(e.city||'').slice(0,80),venue:String(e.venue||'').slice(0,160),date:e.date,time:/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?e.time:'',status:Object.hasOwn(statuses,e.status)?e.status:'planned',ticketUrl:urlAllowed(e.ticketUrl||''),description:String(e.description||'').slice(0,600)};}
const events=(demo?demoEvents:window.__SITE_EVENTS__);
const safeEvents=(Array.isArray(events)?events:[]).slice(0,1000).map(validate).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date));
const now=new Date();const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
function el(tag,cl,text){const n=document.createElement(tag);if(cl)n.className=cl;if(text!==undefined)n.textContent=text;return n}
function dateLabel(e){const d=new Date(`${e.date}T12:00:00`);return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).format(d)}
function addCalendar(e){const dt=e.date.replaceAll('-','');const tm=(e.time||'19:00').replace(':','')+'00';const start=dt+'T'+tm;const startDate=new Date(`${e.date}T${e.time||'19:00'}:00`);startDate.setHours(startDate.getHours()+2);const end=`${startDate.getFullYear()}${String(startDate.getMonth()+1).padStart(2,'0')}${String(startDate.getDate()).padStart(2,'0')}T${String(startDate.getHours()).padStart(2,'0')}${String(startDate.getMinutes()).padStart(2,'0')}00`;
 const escape=t=>String(t).replaceAll('\\','\\\\').replace(/\r\n|\r|\n/g,'\\n').replaceAll(',','\\,').replaceAll(';','\\;');
 const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Andrey Kirienko//Concert Calendar//RU','BEGIN:VEVENT',`UID:${encodeURIComponent(e.id)}@andreykirmusic`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'')}`,`DTSTART:${start}`,`DTEND:${end}`,`SUMMARY:${escape(e.title)}`,`LOCATION:${escape([e.city,e.venue].filter(Boolean).join(', '))}`,`DESCRIPTION:${escape(e.description)}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');
 const blob=new Blob([text],{type:'text/calendar;charset=utf-8'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download=`concert-${e.date}.ics`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),6000)}
function entry(e){const item=el('article','concert-item');const when=el('div','concert-when');const date=new Date(e.date+'T12:00:00');when.append(el('b','concert-day',String(date.getDate()).padStart(2,'0')),el('span','concert-month',new Intl.DateTimeFormat('ru-RU',{month:'short',year:'numeric'}).format(date)));const body=el('div','concert-info');body.append(el('span','concert-status',statuses[e.status]),el('h3',null,e.title),el('p',null,[e.city,e.venue,e.time].filter(Boolean).join(' · ')));
 const actions=el('div','concert-actions');const calendar=el('button','concert-save','В календарь ↗');calendar.type='button';calendar.setAttribute('aria-label',`Сохранить в календарь: ${e.title}, ${dateLabel(e)}`);calendar.addEventListener('click',()=>addCalendar(e));actions.append(calendar);
 if(e.ticketUrl&&e.date>=today&&e.status==='on_sale'){const link=el('a','concert-ticket','Билеты ↗');link.href=e.ticketUrl;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',`Купить билеты: ${e.title} (внешний сайт)`);actions.append(link)}
 item.append(when,body,actions);return item}
function countText(n){const mod100=n%100,mod10=n%10;return `${n} ${mod100>=11&&mod100<=14?'событий':mod10===1?'событие':mod10>=2&&mod10<=4?'события':'событий'}`}
function render(){results.replaceChildren();const chosen=city.value;const showOld=archive.checked;const view=safeEvents.filter(e=>(chosen==='all'||e.city===chosen)&&(showOld||e.date>=today));count.textContent=view.length?countText(view.length):'Даты уточняются';if(!view.length){const block=el('div','events-empty');const symbol=el('span','events-empty-symbol','♪');symbol.setAttribute('aria-hidden','true');const copy=el('div');copy.append(el('strong',null,safeEvents.length?'В выбранном городе пока нет выступлений':'Афиша готовится к публикации'),el('p',null,'Следите за новыми датами: подтверждённые концерты будут опубликованы здесь.'));block.append(symbol,copy);results.append(block)}else view.forEach(e=>results.append(entry(e)))}
if(demo){warning.hidden=false;panel.classList.add('is-demo')}
const cities=[...new Set(safeEvents.map(e=>e.city).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
if(safeEvents.length){filters.hidden=false;for(const name of cities){const opt=el('option',null,name);opt.value=name;city.append(opt)}city.addEventListener('change',render);archive.addEventListener('change',render)}
const nearest=safeEvents.find(e=>e.date>=today&&!['cancelled','completed','postponed'].includes(e.status));if(nearest&&spotlight){spotlight.hidden=false;headline.textContent=`${new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short'}).format(new Date(nearest.date+'T12:00:00'))} · ${nearest.city} · ${nearest.title}`;if(demo)spotlight.classList.add('demo-spotlight')}
render();
})();
