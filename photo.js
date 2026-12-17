import {config} from './config.js';
const bucket='cdf-publicas-fotos';
export async function preparePhoto(file,{transparent=false}={}){
 if(!file||file.size===0)throw Error('Elegí una imagen válida.');
 if(file.size>25*1024*1024)throw Error('La imagen debe pesar menos de 25 MB.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('No se pudo abrir la foto. Probá con JPG, PNG o una foto compatible de tu galería.'));img.src=url;});
  if(!img.naturalWidth||!img.naturalHeight)throw Error('Imagen inválida.');
  const scale=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo procesar la imagen.');
  if(!transparent){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);}ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const mime=transparent?'image/png':'image/jpeg';
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,0.85));
  if(!blob||blob.type!==mime||blob.size>5*1024*1024)throw Error('No se pudo comprimir la foto. Probá con otra imagen.');
  return blob;
 }finally{URL.revokeObjectURL(url)}
}
export async function uploadPhoto(blob,token){
 const mime=blob.type;if(!['image/jpeg','image/png'].includes(mime))throw Error('Formato de imagen no válido.');
 const path='perfiles/'+crypto.randomUUID()+(mime==='image/png'?'.png':'.jpg');
 const res=await fetch(config.url+'/storage/v1/object/'+bucket+'/'+path,{method:'POST',headers:{apikey:config.key,Authorization:'Bearer '+token,'Content-Type':mime,'x-upsert':'false','cache-control':'3600'},body:blob});
 if(!res.ok){let msg='';try{const data=await res.json();msg=data.message||data.error||''}catch{}throw Error('No se pudo subir la foto. '+(msg||('Error '+res.status)));}
 return config.url+'/storage/v1/object/public/'+bucket+'/'+path;
}
