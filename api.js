import {config} from './config.js';
export const configured=Boolean(config.key) && (config.key.startsWith('sb_publishable_') || config.key.startsWith('eyJ'));
const storageKey='publicas-fiesta-admin';
export function session(){try{const s=JSON.parse(sessionStorage.getItem(storageKey));return s?.access_token && s.expires_at>Date.now()/1000?s:null;}catch{return null;}}
export function clearSession(){sessionStorage.removeItem(storageKey);}
export async function request(path,{method='GET',body,token,prefer}={}){
 if(!configured)throw Error('Todavía falta configurar la clave pública de Supabase.');
 const headers={apikey:config.key,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 else if(config.key.startsWith('eyJ'))headers.Authorization='Bearer '+config.key;
 if(prefer)headers.Prefer=prefer;
 const res=await fetch(config.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 const raw=await res.text();let data;try{data=JSON.parse(raw)}catch{data=raw}
 if(!res.ok){if(res.status===401&&token)clearSession();throw Error(data?.message||data?.msg||data?.error_description||'Error de conexión ('+res.status+')');}
 return data;
}
export async function login(email,password){
 const s=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
 const a=await request('/rest/v1/fiesta_admins?select=user_id',{token:s.access_token});
 if(!a.some(x=>x.user_id===s.user.id))throw Error('Esta cuenta no tiene permiso de administración.');
 s.expires_at=s.expires_at||Date.now()/1000+s.expires_in;
 sessionStorage.setItem(storageKey,JSON.stringify(s));
}
export async function logout(){const s=session();try{if(s)await request('/auth/v1/logout',{method:'POST',token:s.access_token})}finally{clearSession();}}
export const getPublicas=(token)=>request('/rest/v1/publicas?select=*&order=orden.asc,nombre.asc,id.asc'+(token?'':'&activo=eq.true'),{token});
export const savePublica=(id,body,token)=>request('/rest/v1/publicas'+(id?'?id=eq.'+encodeURIComponent(id):''),{method:id?'PATCH':'POST',body,token,prefer:'return=representation'});
export const removePublica=(id,token)=>request('/rest/v1/publicas?id=eq.'+encodeURIComponent(id),{method:'DELETE',token,prefer:'return=representation'});
export function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
export function safePhoto(url){try{const u=new URL(url);return u.protocol==='https:'?u.href:''}catch{return ''}}
