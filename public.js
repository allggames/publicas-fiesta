import {config} from './config.js?v=cdf1';
import {getPublicas,el,safePhoto} from './api.js';
import {defaults,getEvent,registerClick} from './event.js?v=1';
const $=id=>document.getElementById(id);
let eventSettings=defaults;

// Quitar el negro real de los logos sobre fondo negro, sin tocar el original.
function renderLogo(url){
 const host=$('eventLogo');
 const img=el('img');img.alt='';
 const fallback=()=>{img.onload=null;img.onerror=()=>{host.textContent='CDF';host.classList.remove('has-logo','logo-transparent');};img.removeAttribute('crossorigin');img.src=url;};
 img.crossOrigin='anonymous';
 img.onerror=fallback;
 img.onload=()=>{
  try{
   const scale=Math.min(1,800/Math.max(img.naturalWidth,img.naturalHeight));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas no disponible');
   ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const w=canvas.width,h=canvas.height,data=ctx.getImageData(0,0,w,h),p=data.data;
   let dark=0,total=0;
   const sample=(x,y)=>{const i=(y*w+x)*4;total++;if(p[i+3]>240&&Math.max(p[i],p[i+1],p[i+2])<=28)dark++;};
   const step=Math.max(1,Math.floor(Math.min(w,h)/60));
   for(let x=0;x<w;x+=step){sample(x,0);sample(x,h-1);}
   for(let y=0;y<h;y+=step){sample(0,y);sample(w-1,y);}
   if(dark/total>=0.8){
    for(let i=0;i<p.length;i+=4){
     const peak=Math.max(p[i],p[i+1],p[i+2]);
     if(peak<=12){p[i+3]=0;}
     else if(peak<30){p[i+3]=Math.round(p[i+3]*(peak-12)/18);}
    }
    ctx.putImageData(data,0,0);
    canvas.setAttribute('aria-hidden','true');
    host.replaceChildren(canvas);
   }
   if(dark/total>=0.8)host.classList.add('logo-transparent');
  }catch(e){/* La imagen original se conserva si no se puede leer el archivo. */}
 };
 host.classList.add('has-logo');host.classList.remove('logo-transparent');
 host.replaceChildren(img);
 img.src=url;
}

function showEvent(e){eventSettings=e;$('titulo').textContent=e.titulo;document.title=e.titulo+' | Anticipadas';$('eventName').textContent=e.evento;$('eventName').hidden=!e.evento;$('eventDate').hidden=!e.fecha;if(e.fecha)$('eventDate').textContent=new Intl.DateTimeFormat('es-AR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(e.fecha+'T00:00:00Z'));const logo=safePhoto(e.logo_url);if(logo){if(new URL(logo).searchParams.get('cdf_custom')==='1'){renderLogo(logo);}else{const host=$('eventLogo');const img=el('img');img.alt='';img.src='./cdf-logo-transparent.svg';img.onerror=()=>renderLogo(logo);host.classList.add('has-logo','logo-transparent');host.replaceChildren(img);}}}
$('titulo').textContent=config.titulo;
let rows=[];
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const hasIG=p=>/^[A-Za-z0-9._]{1,30}$/.test(p.instagram||'');
const hasWA=p=>/^[1-9][0-9]{7,14}$/.test(p.whatsapp||'');
function contactLink(p,kind){const a=el('a',undefined,'contact-link '+kind);const ig=kind==='instagram';a.href=ig?'https://www.instagram.com/'+encodeURIComponent(p.instagram)+'/':'https://wa.me/'+p.whatsapp+'?text='+encodeURIComponent(eventSettings.mensaje);a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',(ig?'Instagram de ':'WhatsApp de ')+p.nombre);a.title=ig?'Instagram':'WhatsApp';a.innerHTML=ig?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".9" fill="currentColor" stroke="none"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.7A8.5 8.5 0 0 1 8 19.2L3.5 20.5l1.3-4.4A8.5 8.5 0 1 1 20.5 11.7Z"/><path d="M8.2 7.5c-.7.1-1.1.9-1 1.7.3 3 3.7 6.4 6.8 6.7.8.1 1.5-.4 1.8-1.1l.2-.8-2.5-1.3-.8 1c-1.6-.7-2.8-1.8-3.5-3.4l1-.8-1.2-2.1Z"/></svg>';a.addEventListener('click',()=>registerClick(p.id));return a;}
function render(){
 const q=normalize($('buscar').value.trim());
 const filtered=rows.filter(p=>normalize(p.nombre).includes(q));
 $('lista').replaceChildren();
 $('estado').textContent=filtered.length?'':rows.length?'No encontramos ese nombre.':'Todavía no hay públicas disponibles.';
 for(const p of filtered){
  const a=el('article',undefined,'card person');
  const avatar=el('div',p.nombre.trim().slice(0,2).toUpperCase(),'avatar');
  const url=safePhoto(p.foto_url);
  if(url){const initials=avatar.textContent;const img=el('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{avatar.textContent=initials;};avatar.replaceChildren(img);img.src=url;}
  const info=el('div',undefined,'grow');info.append(el('strong',p.nombre));
  const contacts=el('div',undefined,'contact-actions');if(hasIG(p))contacts.append(contactLink(p,'instagram'));if(hasWA(p))contacts.append(contactLink(p,'whatsapp'));a.append(avatar,info,contacts);$('lista').append(a);
 }
}
$('buscar').addEventListener('input',render);
try{const [list,settings]=await Promise.all([getPublicas(),getEvent().catch(()=>defaults)]);showEvent(settings);rows=list.filter(p=>hasIG(p)||hasWA(p));render()}catch(e){$('estado').textContent='La lista todavía no está disponible. Volvé a intentar más tarde.';$('estado').classList.add('error');$('buscar').disabled=true;}
