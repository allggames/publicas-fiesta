import {request} from './api.js';
import {config} from './config.js';
export const defaults={titulo:'Publicas CDF',evento:'',fecha:null,logo_url:'',mensaje:'¡Hola! Quería consultar por las anticipadas.'};
export async function getEvent(token){const rows=await request('/rest/v1/cdf_config?id=eq.1&select=*',{token});if(!rows.length)throw Error('Falta configurar el evento.');return rows[0];}
export async function saveEvent(body,token){const rows=await request('/rest/v1/cdf_config?id=eq.1',{method:'PATCH',body,token,prefer:'return=representation'});if(!rows.length)throw Error('No se guardó la configuración.');return rows[0];}
export const getClicks=token=>request('/rest/v1/rpc/cdf_click_totals',{method:'POST',body:{},token});
export const reorder=(ids,token)=>request('/rest/v1/rpc/cdf_reorder',{method:'POST',body:{ids},token});
export function registerClick(id){const headers={apikey:config.key,'Content-Type':'application/json',Prefer:'return=minimal'};if(config.key.startsWith('eyJ'))headers.Authorization='Bearer '+config.key;fetch(config.url+'/rest/v1/cdf_clicks',{method:'POST',headers,body:JSON.stringify({publica_id:id}),keepalive:true}).catch(()=>{});}
