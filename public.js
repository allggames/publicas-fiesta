import {config} from './config.js?v=cdf1';
import {getPublicas,el,safePhoto} from './api.js';
const $=id=>document.getElementById(id);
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
  a.href='https://wa.me/'+p.whatsapp+'?text='+encodeURIComponent(config.mensaje);
  a.target='_blank';a.rel='noopener noreferrer';
  const avatar=el('div',p.nombre.trim().slice(0,2).toUpperCase(),'avatar');
  const url=safePhoto(p.foto_url);
  if(url){const img=el('img');img.src=url;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();avatar.append(img);}
  const info=el('div',undefined,'grow');info.append(el('strong',p.nombre),el('div','Contactar por WhatsApp','sub'));
  a.append(avatar,info,el('span','↗','arrow'));$('lista').append(a);
 }
}
$('buscar').addEventListener('input',render);
try{rows=await getPublicas();render()}catch(e){$('estado').textContent='La lista todavía no está disponible. Volvé a intentar más tarde.';$('estado').classList.add('error');$('buscar').disabled=true;}
