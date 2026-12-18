import {configured,session,clearSession,login,logout,request,getPublicas,savePublica,removePublica,el,safePhoto} from '../api.js';
import {preparePhoto,uploadPhoto} from '../photo.js?v=logo-png1';
import {cropProfilePhoto} from './crop.js?v=1';
import {defaults,getEvent,saveEvent,getClicks,reorder} from '../event.js?v=1';
const $=id=>document.getElementById(id);
let stats=new Map(),ready=false,orderDirty=false,originalRows=[],dragId=null,eventData={...defaults},eventLogoBlob=null,eventLogoObject='',eventLogoVersion=0,eventLogoLoading=false;
function showTab(event){$('eventPanel').hidden=!event;$('peoplePanel').hidden=event;$('tabPeople').classList.toggle('selected',!event);$('tabEvent').classList.toggle('selected',event);}
$('tabPeople').addEventListener('click',()=>showTab(false));
$('tabEvent').addEventListener('click',()=>showTab(true));
function eventLogoPreview(url){if(eventLogoObject){URL.revokeObjectURL(eventLogoObject);eventLogoObject='';}const img=$('eventLogoPreview');img.hidden=!url;if(url)img.src=url;else img.removeAttribute('src');$('eventLogoRemove').hidden=!url;}
function fillEvent(e){eventLogoVersion++;eventLogoLoading=false;eventData={...e};eventLogoBlob=null;$('eventTitle').value=e.titulo;$('eventDescription').value=e.evento||'Conseguí tus anticipadas';$('eventMessage').value=e.mensaje;$('eventLogoFile').value='';eventLogoPreview(safePhoto(e.logo_url));}
$('eventLogoFile').addEventListener('change',async()=>{const file=$('eventLogoFile').files[0];if(!file)return;const v=++eventLogoVersion;eventLogoLoading=true;try{const b=await preparePhoto(file,{transparent:true});if(v!==eventLogoVersion)return;eventLogoBlob=b;const u=URL.createObjectURL(b);eventLogoPreview(u);eventLogoObject=u;}catch(e){if(v===eventLogoVersion)status(e.message,true);}finally{if(v===eventLogoVersion)eventLogoLoading=false;}});
$('eventLogoRemove').addEventListener('click',()=>{eventLogoVersion++;eventLogoLoading=false;eventLogoBlob=null;eventData.logo_url='';$('eventLogoFile').value='';eventLogoPreview('');});
$('eventForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!ready)throw Error('Primero ejecutá el SQL de mejoras en Supabase.');if(eventLogoLoading)throw Error('Esperá a que se procese el logo.');const body={titulo:$('eventTitle').value.trim(),evento:$('eventDescription').value.trim(),fecha:eventData.fecha||null,logo_url:eventData.logo_url,mensaje:$('eventMessage').value.trim()};if(!body.titulo||!body.mensaje)throw Error('Completá el nombre y el mensaje.');if(eventLogoBlob){status('Subiendo logo...');body.logo_url=(await uploadPhoto(eventLogoBlob,token()))+'?cdf_custom=1';eventData.logo_url=body.logo_url;eventLogoBlob=null;}fillEvent(await saveEvent(body,token()));status('Configuración guardada.');});});
$('refreshClicks').addEventListener('click',()=>run(async()=>{if(!ready)throw Error('Primero ejecutá el SQL de mejoras.');const c=await getClicks(token());stats=new Map(c.map(x=>[x.publica_id,Number(x.total)]));render();status('Estadísticas actualizadas.');}));
async function loadExtras(){try{const [e,c]=await Promise.all([getEvent(token()),getClicks(token())]);ready=true;stats=new Map(c.map(x=>[x.publica_id,Number(x.total)]));fillEvent(e);$('eventNotice').textContent='';}catch(e){ready=false;stats=new Map();fillEvent(defaults);$('eventNotice').textContent='Para habilitar las mejoras, ejecutá supabase/mejoras.sql en Supabase. '+e.message;}render();}
function setDirty(){orderDirty=true;$('orderActions').hidden=false;render();}
function move(id,to){if(!ready||busy||$('search').value.trim())return;if($('id').value){status('Terminá o cancelá la edición antes de cambiar el orden.',true);return;}const from=rows.findIndex(x=>x.id===id);if(from<0||to<0||to>=rows.length||from===to)return;const [p]=rows.splice(from,1);rows.splice(to,0,p);setDirty();}
$('saveOrder').addEventListener('click',()=>run(async()=>{if(!ready||!orderDirty)return;await reorder(rows.map(x=>x.id),token());await refresh();status('Orden guardado.');}));
$('cancelOrder').addEventListener('click',()=>{if(busy)return;rows=originalRows.slice();orderDirty=false;$('orderActions').hidden=true;render();});
function guardOrder(){if(orderDirty)throw Error('Guardá o cancelá el nuevo orden antes de modificar perfiles.');}

let rows=[],busy=false;
let existingPhoto='',pendingPhoto=null,previewObject='',photoVersion=0,photoLoading=false;
function previewPhoto(url){if(previewObject){URL.revokeObjectURL(previewObject);previewObject='';}const img=$('photoPreview');img.hidden=!url;if(url)img.src=url;else img.removeAttribute('src');$('removePhoto').hidden=!url;}
function resetPhoto(url=''){photoVersion++;photoLoading=false;existingPhoto=url;pendingPhoto=null;$('foto').value='';previewPhoto(safePhoto(url));}
$('foto').addEventListener('change',async()=>{const file=$('foto').files[0];if(!file)return;const version=++photoVersion;photoLoading=true;try{const blob=await cropProfilePhoto(file);if(version!==photoVersion)return;if(!blob){$('foto').value='';status('Se conservó la foto anterior.');return;}pendingPhoto=blob;const url=URL.createObjectURL(blob);previewPhoto(url);previewObject=url;status('Foto lista para guardar.');}catch(e){if(version===photoVersion){$('foto').value='';status(e.message,true);}}finally{if(version===photoVersion)photoLoading=false;}});
$('removePhoto').addEventListener('click',()=>resetPhoto());
function status(message='',error=false){$('status').textContent=message;$('status').classList.toggle('error',error);}
function showLoggedIn(value){$('loginPanel').hidden=value;$('panel').hidden=!value;}
function resetForm(){$('promoterForm').reset();resetPhoto();$('id').value='';$('formTitle').textContent='Registrar pública';$('cancel').hidden=true;}
function button(text,cls,action){const b=el('button',text,cls);b.type='button';b.addEventListener('click',()=>run(action));return b;}
async function run(action){if(busy)return;busy=true;status();const buttons=[...document.querySelectorAll('button')].filter(b=>!b.disabled);buttons.forEach(b=>b.disabled=true);try{await action()}catch(e){status(e.message||'Ocurrió un error.',true);if(!session())showLoggedIn(false)}finally{busy=false;buttons.forEach(b=>b.disabled=false);}}
function token(){const s=session();if(!s)throw Error('La sesión venció. Volvé a ingresar.');return s.access_token;}
async function refresh(){rows=await getPublicas(token());originalRows=rows.slice();orderDirty=false;$('orderActions').hidden=true;render();if(!$('id').value)$('orden').value=rows.length?Math.max(...rows.map(p=>p.orden))+1:0;}
function edit(p){guardOrder();$('id').value=p.id;$('nombre').value=p.nombre;$('instagram').value=p.instagram||'';$('whatsapp').value=p.whatsapp||'';resetPhoto(p.foto_url);$('orden').value=p.orden;$('activo').checked=p.activo;$('formTitle').textContent='Editar pública';$('cancel').hidden=false;$('nombre').focus();$('promoterForm').scrollIntoView({behavior:'smooth',block:'center'});}
function render(){
 const active=rows.filter(p=>p.activo).length;
 $('counts').textContent=rows.length+' registrados · '+active+' activos'+(ready?' · '+rows.reduce((a,p)=>a+(stats.get(p.id)||0),0)+' clics':'');$('refreshClicks').hidden=!ready;$('orderHelp').textContent=ready?'Arrastrá desde el asa o usá ↑ y ↓. Guardá el orden al terminar. Los clics son privados.':'El nuevo orden y las estadísticas se habilitan al ejecutar el SQL de mejoras.';
 $('list').replaceChildren();
 const q=$('search').value.trim().toLowerCase();
 const filtered=rows.filter(p=>p.nombre.toLowerCase().includes(q));
 if(!filtered.length)$('list').append(el('p','No hay públicas para mostrar.'));
 for(const p of filtered){
  const card=el('article',undefined,'card');const top=el('div',undefined,'row');const info=el('div',undefined,'grow');
  info.append(el('strong',p.nombre),el('div',([p.instagram?'@'+p.instagram:'',p.whatsapp?'+'+p.whatsapp:''].filter(Boolean).join(' · ')||'Sin contacto')+' · Orden '+p.orden,'sub'));
  const idx=rows.findIndex(x=>x.id===p.id);
  const pos=el('span',String(idx+1),'order-number');
  top.append(pos,info,el('span',p.activo?'Activo':'Inactivo','muted'));
  if(ready)top.append(el('span',(stats.get(p.id)||0)+' clics','click-count'));
  if(ready&&!q){
   const handle=el('span','☰','drag-handle');handle.draggable=true;handle.title='Arrastrar para reordenar';handle.setAttribute('aria-label','Arrastrar para reordenar');
   handle.addEventListener('dragstart',e=>{if(busy){e.preventDefault();return;}dragId=p.id;e.dataTransfer.setData('text/plain',p.id);e.dataTransfer.effectAllowed='move';});
   handle.addEventListener('dragend',()=>{dragId=null;document.querySelectorAll('.order-target').forEach(n=>n.classList.remove('order-target'));});
   card.addEventListener('dragover',e=>{if(dragId&&dragId!==p.id){e.preventDefault();e.dataTransfer.dropEffect='move';card.classList.add('order-target');}});
   card.addEventListener('dragleave',e=>{if(!card.contains(e.relatedTarget))card.classList.remove('order-target');});
   card.addEventListener('drop',e=>{e.preventDefault();card.classList.remove('order-target');const id=dragId;dragId=null;if(id)move(id,idx);});
   top.prepend(handle);
  }
  const actions=el('div',undefined,'row');
  if(ready&&!q){const up=el('button','↑','secondary'),down=el('button','↓','secondary');up.type=down.type='button';up.disabled=idx===0;down.disabled=idx===rows.length-1;up.setAttribute('aria-label','Subir a '+p.nombre);down.setAttribute('aria-label','Bajar a '+p.nombre);up.onclick=()=>move(p.id,idx-1);down.onclick=()=>move(p.id,idx+1);actions.append(up,down);}
  actions.append(button('Editar','secondary',()=>edit(p)),button(p.activo?'Desactivar':'Activar','secondary',async()=>{guardOrder();if(!p.activo&&!p.instagram&&!p.whatsapp)throw Error('Agregá un medio de contacto antes de activarlo.');if(!p.activo&&!confirm('¿La persona autorizó publicar su contacto?'))return;const r=await savePublica(p.id,{activo:!p.activo},token());if(!r.length)throw Error('No se pudo actualizar.');await refresh();status('Estado actualizado.');}),button('Eliminar','danger',async()=>{guardOrder();if(!confirm('¿Eliminar a '+p.nombre+'?'))return;const r=await removePublica(p.id,token());if(!r.length)throw Error('No se pudo eliminar.');if($('id').value===p.id)resetForm();await refresh();status('Pública eliminado.');}));
  card.append(top,actions);$('list').append(card);
 }
}
$('loginForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{try{await login($('email').value.trim(),$('password').value);await refresh();await loadExtras();showLoggedIn(true)}finally{$('password').value=''}})});
$('logout').addEventListener('click',()=>run(async()=>{try{await logout()}finally{rows=[];stats=new Map();ready=false;orderDirty=false;originalRows=[];$('orderActions').hidden=true;$('list').replaceChildren();resetForm();showTab(false);showLoggedIn(false)}}));
$('cancel').addEventListener('click',resetForm);
$('search').addEventListener('input',render);
$('promoterForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
 guardOrder();
 const body={nombre:$('nombre').value.trim(),instagram:$('instagram').value.trim().replace(/^@/,''),whatsapp:$('whatsapp').value.trim().replace(/[\s()+-]/g,'')||null,foto_url:existingPhoto,activo:$('activo').checked,orden:Number($('orden').value)};
 if(!body.nombre)throw Error('Ingresá un nombre.');
 if(body.instagram&&!/^[A-Za-z0-9._]{1,30}$/.test(body.instagram))throw Error('Ingresá el usuario de Instagram sin enlace.');
 if(body.whatsapp&&!/^[1-9][0-9]{7,14}$/.test(body.whatsapp))throw Error('Ingresá el número de WhatsApp internacional completo, sin 0 ni 15 locales.');
 if(!body.instagram&&!body.whatsapp)throw Error('Ingresá Instagram o WhatsApp, al menos uno.');
 if(photoLoading)throw Error('La foto todavía se está procesando.');
 if(body.activo&&!confirm('¿La persona autorizó publicar su contacto?'))return;
 if(pendingPhoto){if(!confirm('¿Tenés autorización para publicar esta foto? El archivo tendrá un enlace público, incluso si el perfil está inactivo.'))return;status('Subiendo foto...');const url=await uploadPhoto(pendingPhoto,token());body.foto_url=url;existingPhoto=url;pendingPhoto=null;}
 let result;try{result=await savePublica($('id').value||null,body,token());}catch(e){if(!body.whatsapp&&/null value.*whatsapp/i.test(e.message))throw Error('Para registrar sin WhatsApp, ejecutá supabase/instagram.sql en Supabase.');throw e;}
 if(!result.length)throw Error('No se guardaron los cambios.');
 resetForm();await refresh();status('Pública guardado.');
})});
try{
showLoggedIn(false);
if(!configured){status('Falta configurar la clave pública de Supabase en config.js.',true);$('loginForm').querySelector('button').disabled=true;}
else if(session()){await run(async()=>{const a=await request('/rest/v1/fiesta_admins?select=user_id',{token:token()});if(!a.length){clearSession();throw Error('Sin permiso de administración.')}await refresh();await loadExtras();showLoggedIn(true);});}

}finally{window.dispatchEvent(new Event('cdf-ready'));}
