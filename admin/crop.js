// Editor de encuadre local. No sube archivos hasta guardar el perfil.
import {preparePhoto} from '../photo.js?v=1';

const SIZE=640;
function clamp(v,min,max){return Math.max(min,Math.min(max,v));}
export async function cropProfilePhoto(file){
 const source=await preparePhoto(file);
 const url=URL.createObjectURL(source);
 let dialog=null;
 try{
  const image=new Image();
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('No se pudo abrir la foto.'));image.src=url;});
  const w=image.naturalWidth,h=image.naturalHeight;
  if(!w||!h)throw Error('Imagen inválida.');
  const cover=SIZE/Math.min(w,h),fit=SIZE/Math.max(w,h);
  let zoom=1,x=0,y=0,drag=null,settled=false,exporting=false;
  dialog=document.createElement('dialog');
  dialog.className='cdf-crop-dialog';
  dialog.setAttribute('aria-labelledby','cdfCropTitle');
  dialog.innerHTML='<h2 id="cdfCropTitle">Ajustar foto</h2><p class="muted">Arrastrá la imagen para centrarla. Usá el zoom para acercar o alejar.</p><canvas width="640" height="640" aria-label="Vista previa circular"></canvas><label>Zoom <input data-zoom type="range" step="0.01"></label><div class="cdf-crop-position"><label>Horizontal<input data-x type="range" min="-100" max="100" step="1" value="0"></label><label>Vertical<input data-y type="range" min="-100" max="100" step="1" value="0"></label></div><p data-error role="status" class="error"></p><div class="row"><button type="button" class="secondary" data-reset>Restablecer</button><button type="button" class="secondary" data-cancel>Cancelar</button><button type="button" data-apply>Usar foto</button></div>';
  const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)throw Error('No se pudo abrir el editor.');
  const z=dialog.querySelector('[data-zoom]'),sx=dialog.querySelector('[data-x]'),sy=dialog.querySelector('[data-y]');
  const apply=dialog.querySelector('[data-apply]');
  z.min=String(fit/cover);z.max='3';z.value='1';
  function limits(){const scale=cover*zoom;return {dw:w*scale,dh:h*scale,mx:Math.max(0,(w*scale-SIZE)/2),my:Math.max(0,(h*scale-SIZE)/2)};}
  function draw(){
   const {dw,dh,mx,my}=limits();
   x=clamp(x,-mx,mx);y=clamp(y,-my,my);
   ctx.fillStyle='#121219';ctx.fillRect(0,0,SIZE,SIZE);
   ctx.drawImage(image,(SIZE-dw)/2+x,(SIZE-dh)/2+y,dw,dh);
   sx.disabled=mx===0;sy.disabled=my===0;
   sx.value=mx?String(Math.round(x/mx*100)):'0';
   sy.value=my?String(Math.round(y/my*100)):'0';
  }
  z.addEventListener('input',()=>{const next=Number(z.value);const ratio=next/zoom;x*=ratio;y*=ratio;zoom=next;draw();});
  sx.addEventListener('input',()=>{x=limits().mx*Number(sx.value)/100;draw();});
  sy.addEventListener('input',()=>{y=limits().my*Number(sy.value)/100;draw();});
  canvas.addEventListener('pointerdown',e=>{if(exporting||drag||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||exporting)return;const factor=SIZE/canvas.getBoundingClientRect().width;x+=(e.clientX-drag.x)*factor;y+=(e.clientY-drag.y)*factor;drag.x=e.clientX;drag.y=e.clientY;draw();});
  function stop(e){if(drag?.id===e.pointerId)drag=null;}
  canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);
  dialog.querySelector('[data-reset]').addEventListener('click',()=>{zoom=1;x=y=0;z.value='1';draw();});
  document.body.append(dialog);
  draw();
  return await new Promise((resolve,reject)=>{
   function finish(blob){if(settled)return;settled=true;if(dialog.open)dialog.close();resolve(blob);}
   dialog.addEventListener('cancel',e=>{e.preventDefault();finish(null);});
   dialog.addEventListener('close',()=>finish(null));
   dialog.querySelector('[data-cancel]').addEventListener('click',()=>finish(null));
   apply.addEventListener('click',()=>{if(exporting)return;exporting=true;apply.disabled=true;draw();canvas.toBlob(blob=>{if(settled)return;if(blob&&blob.type==='image/jpeg'){finish(blob);}else{exporting=false;apply.disabled=false;dialog.querySelector('[data-error]').textContent='No se pudo generar el recorte. Intentá nuevamente.';}},'image/jpeg',0.9);});
   try{dialog.showModal();}catch(e){reject(e);}
  });
 }finally{dialog?.remove();URL.revokeObjectURL(url);}
}
