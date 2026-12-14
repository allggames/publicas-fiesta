import {config} from './config.js?v=cdf1';
import {getPublicas,el,safePhoto} from './api.js';
import {defaults,getEvent,registerClick} from './event.js?v=1';
const $=id=>document.getElementById(id);
let eventSettings=defaults;
function showEvent(e){eventSettings=e;$('titulo').textContent=e.titulo;document.title=e.titulo+' | Anticipadas';$('eventName').textContent=e.evento;$('eventName').hidden=!e.evento;$('eventDate').hidden=!e.fecha;if(e.fecha)$('eventDate').textContent=new Intl.DateTimeFormat('es-AR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(e.fecha+'T00:00:00Z'));const logo=safePhoto(e.logo_url);if(logo){const img=el('img');img.src=logo;img.alt='';img.onerror=()=>{$('eventLogo').textContent='CDF';$('eventLogo').classList.remove('has-logo')};$('eventLogo').replaceChildren(img);$('eventLogo').classList.add('has-logo');}}
$('titulo').textContent=config.titulo;
let rows=[];
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function render(){
 const q=normalize($('buscar').value.trim());
 const filtered=rows.filter(p=>normalize(p.nombre).includes(q));
 $('lista').replaceChildren();
 $('estado').textContent=filtered.length?'':rows.length?'No encontramos ese nombre.':'Todavía no hay públicas disponibles.';
 for(const p of filtered){
  const a=el('a',undefined,'card person');
  a.href='https://wa.me/'+p.whatsapp+'?text='+encodeURIComponent(eventSettings.mensaje);
  a.target='_blank';a.rel='noopener noreferrer';a.addEventListener('click',()=>registerClick(p.id));
  const avatar=el('div',p.nombre.trim().slice(0,2).toUpperCase(),'avatar');
  const url=safePhoto(p.foto_url);
  if(url){const initials=avatar.textContent;const img=el('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{avatar.textContent=initials;};avatar.replaceChildren(img);img.src=url;}
  const info=el('div',undefined,'grow');info.append(el('strong',p.nombre));
  a.append(avatar,info,el('span','↗','arrow'));$('lista').append(a);
 }
}
$('buscar').addEventListener('input',render);
try{const [list,settings]=await Promise.all([getPublicas(),getEvent().catch(()=>defaults)]);showEvent(settings);rows=list;render()}catch(e){$('estado').textContent='La lista todavía no está disponible. Volvé a intentar más tarde.';$('estado').classList.add('error');$('buscar').disabled=true;}
