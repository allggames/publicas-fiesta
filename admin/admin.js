import {configured,session,clearSession,login,logout,request,getPublicas,savePublica,removePublica,el,safePhoto} from '../api.js';
import {preparePhoto,uploadPhoto} from '../photo.js?v=1';
const $=id=>document.getElementById(id);
let rows=[],busy=false;
let existingPhoto='',pendingPhoto=null,previewObject='',photoVersion=0,photoLoading=false;
function previewPhoto(url){if(previewObject){URL.revokeObjectURL(previewObject);previewObject='';}const img=$('photoPreview');img.hidden=!url;if(url)img.src=url;else img.removeAttribute('src');$('removePhoto').hidden=!url;}
function resetPhoto(url=''){photoVersion++;photoLoading=false;existingPhoto=url;pendingPhoto=null;$('foto').value='';previewPhoto(safePhoto(url));}
$('foto').addEventListener('change',async()=>{const file=$('foto').files[0];if(!file)return;const version=++photoVersion;photoLoading=true;try{const blob=await preparePhoto(file);if(version!==photoVersion)return;pendingPhoto=blob;const url=URL.createObjectURL(blob);previewPhoto(url);previewObject=url;status('Foto lista para guardar.');}catch(e){if(version===photoVersion){$('foto').value='';status(e.message,true);}}finally{if(version===photoVersion)photoLoading=false;}});
$('removePhoto').addEventListener('click',()=>resetPhoto());
function status(message='',error=false){$('status').textContent=message;$('status').classList.toggle('error',error);}
function showLoggedIn(value){$('loginPanel').hidden=value;$('panel').hidden=!value;}
function resetForm(){$('promoterForm').reset();resetPhoto();$('id').value='';$('formTitle').textContent='Registrar pública';$('cancel').hidden=true;}
function button(text,cls,action){const b=el('button',text,cls);b.type='button';b.addEventListener('click',()=>run(action));return b;}
async function run(action){if(busy)return;busy=true;status();const buttons=[...document.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{await action()}catch(e){status(e.message||'Ocurrió un error.',true);if(!session())showLoggedIn(false)}finally{busy=false;buttons.forEach(b=>b.disabled=false);}}
function token(){const s=session();if(!s)throw Error('La sesión venció. Volvé a ingresar.');return s.access_token;}
async function refresh(){rows=await getPublicas(token());render();}
function edit(p){$('id').value=p.id;$('nombre').value=p.nombre;$('whatsapp').value=p.whatsapp;$('instagram').value=p.instagram;resetPhoto(p.foto_url);$('orden').value=p.orden;$('activo').checked=p.activo;$('formTitle').textContent='Editar pública';$('cancel').hidden=false;$('nombre').focus();$('promoterForm').scrollIntoView({behavior:'smooth',block:'center'});}
function render(){
 const active=rows.filter(p=>p.activo).length;
 $('counts').textContent=rows.length+' registrados · '+active+' activos';
 $('list').replaceChildren();
 const q=$('search').value.trim().toLowerCase();
 const filtered=rows.filter(p=>p.nombre.toLowerCase().includes(q));
 if(!filtered.length)$('list').append(el('p','No hay públicas para mostrar.'));
 for(const p of filtered){
  const card=el('article',undefined,'card');const top=el('div',undefined,'row');const info=el('div',undefined,'grow');
  info.append(el('strong',p.nombre),el('div','+'+p.whatsapp+(p.instagram?' · @'+p.instagram:'')+' · Orden '+p.orden,'sub'));
  top.append(info,el('span',p.activo?'Activo':'Inactivo','muted'));
  const actions=el('div',undefined,'row');
  actions.append(button('Editar','secondary',()=>edit(p)),button(p.activo?'Desactivar':'Activar','secondary',async()=>{if(!p.activo&&!confirm('¿La persona autorizó publicar su contacto?'))return;const r=await savePublica(p.id,{activo:!p.activo},token());if(!r.length)throw Error('No se pudo actualizar.');await refresh();status('Estado actualizado.');}),button('Eliminar','danger',async()=>{if(!confirm('¿Eliminar a '+p.nombre+'?'))return;const r=await removePublica(p.id,token());if(!r.length)throw Error('No se pudo eliminar.');if($('id').value===p.id)resetForm();await refresh();status('Pública eliminado.');}));
  card.append(top,actions);$('list').append(card);
 }
}
$('loginForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{try{await login($('email').value.trim(),$('password').value);await refresh();showLoggedIn(true)}finally{$('password').value=''}})});
$('logout').addEventListener('click',()=>run(async()=>{try{await logout()}finally{rows=[];$('list').replaceChildren();resetForm();showLoggedIn(false)}}));
$('cancel').addEventListener('click',resetForm);
$('search').addEventListener('input',render);
$('promoterForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
 const body={nombre:$('nombre').value.trim(),whatsapp:$('whatsapp').value.replace(/[^0-9]/g,''),instagram:$('instagram').value.trim().replace(/^@/,''),foto_url:existingPhoto,activo:$('activo').checked,orden:Number($('orden').value)};
 if(!body.nombre)throw Error('Ingresá un nombre.');
 if(!/^[1-9][0-9]{7,14}$/.test(body.whatsapp))throw Error('Ingresá el número internacional completo, sin 0 ni 15 locales.');
 if(!/^([A-Za-z0-9._]{1,30})?$/.test(body.instagram))throw Error('Ingresá el usuario de Instagram sin enlace.');
 if(photoLoading)throw Error('La foto todavía se está procesando.');
 if(body.activo&&!confirm('¿La persona autorizó publicar su contacto?'))return;
 if(pendingPhoto){if(!confirm('¿Tenés autorización para publicar esta foto? El archivo tendrá un enlace público, incluso si el perfil está inactivo.'))return;status('Subiendo foto...');const url=await uploadPhoto(pendingPhoto,token());body.foto_url=url;existingPhoto=url;pendingPhoto=null;}
 const result=await savePublica($('id').value||null,body,token());
 if(!result.length)throw Error('No se guardaron los cambios.');
 resetForm();await refresh();status('Pública guardado.');
})});
showLoggedIn(false);
if(!configured){status('Falta configurar la clave pública de Supabase en config.js.',true);$('loginForm').querySelector('button').disabled=true;}
else if(session()){run(async()=>{const a=await request('/rest/v1/fiesta_admins?select=user_id',{token:token()});if(!a.length){clearSession();throw Error('Sin permiso de administración.')}await refresh();showLoggedIn(true);});}
