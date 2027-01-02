
const $=id=>document.getElementById(id),f=$('f'),c=$('c'),x=c.getContext('2d');
let file,bmp,iw=0,ih=0,loading=false,building=false,layoutFault=false,room,roomPhotoLoaded=false,roomPhotoTaken=false,view='tiles',e,L,P,pos={x:.5,y:.3},pts=[],picking=false,ppc=0,scale=1,last;
const reset=()=>{e={px:.5,py:.5,rot:0};f.zoom.value=1;f.fit.value='';};reset();
const say=t=>$('msg').textContent=t;
/* Visible on every screen size (the #msg line is hidden on phones) */
let toastTimer;
function toast(text,kind='error'){
  clearTimeout(toastTimer);say(text);
  $('toast').hidden=false;$('toast').dataset.kind=kind;$('toast-text').textContent=text;$('toast-close').hidden=kind==='busy';
  $('toast-text').setAttribute('role',kind==='error'?'alert':'status');
  if(kind==='done')toastTimer=setTimeout(hideToast,6000);
}
function hideToast(){clearTimeout(toastTimer);$('toast').hidden=true;layoutFault=false;}
$('toast-close').onclick=hideToast;
const reason=err=>err&&err.user?err.message:`${err&&err.name||'Error'}: ${err&&err.message||'unknown problem'}`;
addEventListener('error',ev=>toast(`Something went wrong: ${ev.message}. Reload the page if it stops responding.`));
addEventListener('unhandledrejection',ev=>toast(`Something went wrong. ${reason(ev.reason)}`));
f.onsubmit=ev=>ev.preventDefault();
const val=n=>f[n].type==='checkbox'?f[n].checked:f[n].value;
function update(){
  const zoom=+f.zoom.value;
  $('zoom-value').textContent=`${Math.round(zoom*100)}%`;
  document.querySelectorAll('form input[type=range]').forEach(input=>{
    const min=+input.min,max=+input.max;
    input.style.setProperty('--range-progress',`${(input.value-min)/(max-min)*100}%`);
  });
  try{
    const cfg=Object.fromEntries(['mode','width','height','cols','rows','overlap','margin'].map(n=>[n,val(n)]));cfg.landscape=!!f.landscape.value;
    document.querySelectorAll('.size-option').forEach(el=>{el.hidden=el.dataset.mode!==cfg.mode;});
    const q=f.elements.ratio.value,r=q==='img'?bmp&&(e.rot%2?ih/iw:iw/ih):+q;
    if(r&&cfg.mode==='size')cfg.height=f.height.value=+(cfg.width/r).toFixed(1);
    for(const n of ['width','height'])f[n].disabled=cfg.mode==='count';
    document.querySelector('.ratio-options').parentElement.hidden=cfg.mode!=='size';
    if(r)f.height.disabled=true;
    for(const n of ['cols','rows'])f[n].disabled=cfg.mode!=='count';
    L=WP.layout(cfg);e.zoom=+f.zoom.value;e.fit=!!f.fit.value;
    let t=`${(L.W/10).toFixed(1)} × ${(L.H/10).toFixed(1)} cm, ${L.cols} × ${L.rows} = ${L.tiles.length} sheets plus a guide page.`;
    if(bmp){P=WP.place(L,iw,ih,e);t+=` Effective resolution: ${P.dpi.toFixed(0)} DPI.`+(P.dpi<100?' Low for this size: expect visible blur or pixels up close.':'');}
    $('info').textContent=t;$('make').disabled=!bmp||building;if(layoutFault)hideToast();draw();
  }catch(err){L=null;$('make').disabled=true;$('info').textContent=err.message;toast(err.message);layoutFault=true;}
}
function art(X,Y,k){
  x.fillStyle='#fff';x.fillRect(X,Y,L.W*k,L.H*k);if(!bmp)return;
  x.save();x.beginPath();x.rect(X,Y,L.W*k,L.H*k);x.clip();
  const g=(a,b)=>{const [u,v]=WP.turn(a,b,1,e.rot);return[X+(P.x+u*P.w)*k,Y+(P.y+v*P.h)*k];};
  const o=g(0,0),a=g(1,0),b=g(0,1),w=bmp.width,h=bmp.height;
  x.transform((a[0]-o[0])/w,(a[1]-o[1])/w,(b[0]-o[0])/h,(b[1]-o[1])/h,...o);x.drawImage(bmp,0,0);x.restore();
}
function draw(){
  $('drop').hidden=!!bmp||view!=='tiles';
  x.clearRect(0,0,1200,900);if(!L)return;
  if(view==='tiles'){
    scale=Math.min(1160/L.W,860/L.H);const X=(1200-L.W*scale)/2,Y=(900-L.H*scale)/2;art(X,Y,scale);
    x.save();
  const box=t=>[X+t.x*scale,Y+t.y*scale,t.w*scale,t.h*scale];
// dark line underneath, white dashes on top: visible on light and dark images
  x.strokeStyle='rgba(0,0,0,.75)';x.lineWidth=4;
  for(const t of L.tiles)x.strokeRect(...box(t));
  x.strokeStyle='#fff';x.lineWidth=2;x.setLineDash([12,8]);
  for(const t of L.tiles)x.strokeRect(...box(t));
// page names on a dark tag
  x.font='600 20px system-ui';x.textBaseline='middle';
  for(const t of L.tiles){
  const [bx,by]=box(t),w=x.measureText(t.name).width+12;
  x.fillStyle='rgba(0,0,0,.75)';x.fillRect(bx+5,by+5,w,26);
  x.fillStyle='#fff';x.fillText(t.name,bx+11,by+19);
  }
  x.restore();
    return;
  }
  const W=+f.wall.value||460,H=+f.wallh.value||280,pw=L.W/10,ph=L.H/10;
  let X0=0,Y0=0,k,aw,ah;
  if(view==='room'){
    const sw=roomScene.naturalWidth||1024,sh=roomScene.naturalHeight||576,s=Math.min(1200/sw,900/sh),ox=(1200-sw*s)/2,oy=(900-sh*s)/2;
    if(roomScene.complete&&roomScene.naturalWidth)x.drawImage(roomScene,ox,oy,sw*s,sh*s);
    const wallX=ox+235/1024*sw*s,wallY=oy+56/576*sh*s,wallW=563/1024*sw*s,wallH=371/576*sh*s;
    k=scale=Math.min(wallW/W,wallH/H);X0=wallX+(wallW-W*k)/2;Y0=wallY+(wallH-H*k)/2;aw=W;ah=H;
  }else{
    if(!room){say('Upload a room photo, then mark two points on something you have measured.');return;}
    const s=Math.min(1200/room.width,900/room.height),rw=room.width*s,rh=room.height*s,rx=(1200-rw)/2,ry=(900-rh)/2;
    x.drawImage(room,rx,ry,rw,rh);X0=rx;Y0=ry;
    x.fillStyle='#e0245e';for(const p of pts)x.fillRect(p.x-5,p.y-5,10,10);
    k=scale=ppc||room.height*s/(+f.wallh.value||260);aw=room.width*s/k;ah=room.height*s/k;
  }
  const px=X0+pos.x*(aw-pw)*k,py=Y0+pos.y*(ah-ph)*k;art(px,py,k/10);
}
const at=ev=>{
  const r=c.getBoundingClientRect();let left=r.left,top=r.top,width=r.width,height=r.height;
  const fit=getComputedStyle(c).objectFit;
  if(fit==='contain'||fit==='cover'){
    const s=fit==='cover'?Math.max(width/c.width,height/c.height):Math.min(width/c.width,height/c.height);
    width=c.width*s;height=c.height*s;
    left+=(r.width-width)/2;top+=(r.height-height)/2;
  }
  return{x:(ev.clientX-left)*c.width/width,y:(ev.clientY-top)*c.height/height};
};
c.onpointerdown=ev=>{
  if(picking&&view==='photo'&&room){const p=at(ev);if(p.x<0||p.x>c.width||p.y<0||p.y>c.height)return;pts.push(p);if(pts.length===2){const d=Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y);
    if(d>10&&+f.known.value>0){ppc=d/f.known.value;say('Scale set (approximate). Drag the poster to place it.');}else say('Points too close or length missing. Mark them again.');picking=false;}draw();return;}
  last=at(ev);c.setPointerCapture(ev.pointerId);
};
c.onpointerup=c.onpointercancel=()=>last=null;
c.onpointermove=ev=>{
  if(!last||!L)return;const p=at(ev),dx=p.x-last.x,dy=p.y-last.y;last=p;
  const cl=v=>Math.min(1,Math.max(0,v));
  if(view==='tiles'){if(!P)return;const sx=(L.W-P.w)*scale,sy=(L.H-P.h)*scale;if(Math.abs(sx)>1)e.px=cl(e.px+dx/sx);if(Math.abs(sy)>1)e.py=cl(e.py+dy/sy);}
  else{const s=room&&Math.min(1200/room.width,900/room.height),wallWidth=+f.wall.value||460,wallHeight=+f.wallh.value||280;
    const sx=view==='room'?(wallWidth-L.W/10)*scale:room.width*s-L.W/10*scale,sy=view==='room'?(wallHeight-L.H/10)*scale:room.height*s-L.H/10*scale;
    if(sx)pos.x=cl(pos.x+dx/sx);if(sy)pos.y=cl(pos.y+dy/sy);}
  update();
};
const PREVIEW=2048;
/* HEIC decoder (libheif.js, about 2 MB): fetched only when the browser cannot open a HEIC itself */
let heifReady;
function loadHeif(){
  return heifReady||=new Promise((ok,no)=>{
    const s=document.createElement('script');s.src='libheif.js';
    s.onload=()=>ok(libheif());
    s.onerror=()=>{s.remove();heifReady=null;no(Object.assign(Error('The HEIC reader (libheif.js) could not be loaded. Check that the file is uploaded next to index.html, then try again.'),{user:true}));};
    document.head.append(s);
  });
}
async function decodeHeic(source){
  const lib=await loadHeif(),bytes=new Uint8Array(await source.arrayBuffer());
  await new Promise(r=>setTimeout(r,50)); /* let the progress message appear before the decode blocks the page */
  const images=new lib.HeifDecoder().decode(bytes);
  if(!images.length)throw Error('No image found in HEIC file');
  try{
    const img=images.find(i=>i.is_primary?.())||images[0],data=new ImageData(img.get_width(),img.get_height());
    await new Promise((ok,no)=>img.display(data,out=>out?ok():no(Error('HEIC decoding failed'))));
    return await createImageBitmap(data);
  }finally{images.forEach(i=>i.free());}
}
async function toBitmap(source,info){
  try{return await createImageBitmap(source);}
  catch(err){
    info||=await WP.inspect(source);
    if(info.type==='heic')return decodeHeic(source);
    if(info.type==='avif')throw Object.assign(Error(`"${source.name}" could not be opened. It is damaged, or this browser does not support AVIF. Update the browser or convert it to JPG.`),{user:true});
    throw err;
  }
}
/* Check, decode once, keep only a small preview. The original stays on disk until the PDF is made. */
async function load(source){
  const info=await WP.inspect(source);
  let full;
  try{full=await toBitmap(source,info);}
  catch(err){if(err.user)throw err;throw Object.assign(Error(`"${source.name}" could not be decoded. It is damaged, or too large (${info.w} × ${info.h}) for this device’s memory.`),{user:true});}
  const w=full.width,h=full.height,s=Math.min(1,PREVIEW/Math.max(w,h));
  if(s===1)return {preview:full,w,h};
  try{return {preview:await createImageBitmap(full,{resizeWidth:Math.max(1,Math.round(w*s)),resizeHeight:Math.max(1,Math.round(h*s)),resizeQuality:'high'}),w,h};}
  finally{full.close();}
}
function hist(){
  const h=$('hist').getContext('2d'),t=document.createElement('canvas').getContext('2d');t.canvas.width=t.canvas.height=100;t.drawImage(bmp,0,0,100,100);
  const d=t.getImageData(0,0,100,100).data,n=[0,1,2].map(()=>Array(64).fill(0));for(let i=0;i<d.length;i+=4)for(let c=0;c<3;c++)n[c][d[i+c]>>2]++;
  const m=Math.max(...n.flat());h.clearRect(0,0,280,70);
  ['#f47f6b','#63b87a','#6f86e8'].forEach((col,c)=>{h.fillStyle=col;h.globalAlpha=.5;h.beginPath();h.moveTo(0,70);n[c].forEach((v,i)=>h.lineTo(i*280/63,70-v/m*66));h.lineTo(280,70);h.fill();});
}
function show(item){
  const d=item.entry;file=d.file;bmp=d.preview;iw=d.w;ih=d.h;reset();hist();
  for(const t of $('strip').children)t.classList.toggle('on',t===item);
  say(`${iw} × ${ih} pixels loaded.`);update();
}
function addThumb(entry){
  const item=document.createElement('div');item.className='image-item';item.entry=entry;
  const select=document.createElement('button');select.type='button';select.className='image-thumb';select.setAttribute('aria-label',`Select ${entry.file.name}`);
  const small=document.createElement('canvas'),s=Math.min(1,208/Math.min(entry.preview.width,entry.preview.height));
  small.width=Math.max(1,entry.preview.width*s);small.height=Math.max(1,entry.preview.height*s);
  small.getContext('2d').drawImage(entry.preview,0,0,small.width,small.height);
  select.append(small);select.onclick=()=>show(item);
  const remove=document.createElement('button');remove.type='button';remove.className='remove-image';remove.textContent='×';remove.setAttribute('aria-label',`Remove ${entry.file.name}`);remove.title='Remove image';
  remove.onclick=ev=>{
    ev.stopPropagation();const wasSelected=item.classList.contains('on');item.remove();entry.preview.close();
    if(!wasSelected)return;
    const next=$('strip').querySelector('.image-item');
    if(next){show(next);return;}
    file=bmp=null;P=null;reset();view='tiles';tabs();$('hist').getContext('2d').clearRect(0,0,280,70);say('Choose an image to begin.');update();
  };
  item.append(select,remove);$('strip').append(item);return item;
}
async function open(source){
  if(!source)return;
  if(loading){toast('Still reading the previous image. Try again when it has finished.');return;}
  loading=true;toast(`Reading ${source.name} (${(source.size/1048576).toFixed(1)} MB)…`,'busy');
  try{const entry={file:source,...await load(source)};show(addThumb(entry));toast(`${source.name} loaded: ${entry.w} × ${entry.h} pixels.`,'done');}
  catch(err){toast(reason(err));}
  finally{loading=false;}
}
$('file').onchange=ev=>{open(ev.target.files[0]);ev.target.value='';};
$('add').onclick=$('drop').onclick=()=>$('file').click();
$('drop').onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();$('file').click();}};
const strip=$('strip');
strip.addEventListener('wheel',ev=>{
  if(strip.scrollWidth<=strip.clientWidth)return;
  const delta=Math.abs(ev.deltaX)>Math.abs(ev.deltaY)?ev.deltaX:ev.deltaY;
  if(!delta)return;
  const next=Math.max(0,Math.min(strip.scrollWidth-strip.clientWidth,strip.scrollLeft+delta));
  if(next===strip.scrollLeft)return;
  ev.preventDefault();strip.scrollLeft=next;
},{passive:false});
document.ondragover=ev=>ev.preventDefault();document.ondrop=ev=>{
  ev.preventDefault();const files=ev.dataTransfer.files;
  if(!files.length){toast('Nothing was imported. Drop a JPG, PNG, WebP, AVIF or HEIC file from your device.');return;}
  if(files.length>1){toast('Drop one image at a time. Nothing was imported.');return;}
  open(files[0]);
};
const roomScene=new Image();roomScene.onload=()=>draw();roomScene.src='room.webp';
async function loadRoomPhoto(photo,captured=false){
  if(!photo)return;
  if(loading){toast('Still reading the previous image. Try again when it has finished.');return;}
  loading=true;toast('Reading room photo…','busy');
  try{const {preview}=await load(photo);if(room)room.close();room=preview;roomPhotoLoaded=true;roomPhotoTaken=captured;pts=[];ppc=0;view='photo';tabs();update();
    toast(bmp?'Poster shown at approximate scale. Enter a known length, then select Mark two points to calibrate.':'Room photo loaded. Add a poster image to preview it here, then mark two points to calibrate.','done');}
  catch(err){toast(reason(err));}
  finally{loading=false;}
}
$('photo').onchange=async ev=>{const input=ev.currentTarget;await loadRoomPhoto(input.files[0]);input.value='';};
$('room-select').onclick=()=>$('photo').click();
const cameraModal=$('camera-modal'),cameraVideo=$('camera-video'),cameraCapture=$('camera-capture'),cameraStatus=$('camera-status');
let cameraStream,cameraRequest=0;
function stopCameraStream(){
  cameraRequest++;cameraCapture.disabled=true;
  if(cameraStream)cameraStream.getTracks().forEach(track=>track.stop());
  cameraStream=null;cameraVideo.srcObject=null;
}
function closeCamera(){
  stopCameraStream();cameraModal.hidden=true;cameraStatus.textContent='';$('room-camera').focus();
}
async function openCamera(){
  const request=++cameraRequest;cameraModal.hidden=false;cameraStatus.textContent='Requesting camera permission…';cameraCapture.disabled=true;$('camera-cancel').focus();
  try{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('Camera access requires HTTPS or localhost in a supported browser.');
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    if(request!==cameraRequest){stream.getTracks().forEach(track=>track.stop());return;}
    cameraStream=stream;cameraVideo.srcObject=stream;await cameraVideo.play();cameraCapture.disabled=false;cameraStatus.textContent='Camera ready. Frame your photo and choose Take photo.';
  }catch(err){
    if(request!==cameraRequest)return;
    if(cameraStream)cameraStream.getTracks().forEach(track=>track.stop());
    cameraStream=null;cameraVideo.srcObject=null;
    cameraStatus.textContent=err.name==='NotAllowedError'?'Camera permission was denied. Allow camera access for this site and try again.':err.name==='NotFoundError'?'No camera was found on this device.':err.message||'Could not start the camera.';
  }
}
$('room-camera').onclick=openCamera;
$('camera-close').onclick=$('camera-cancel').onclick=closeCamera;
cameraModal.onclick=ev=>{if(ev.target===cameraModal)closeCamera();};
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!cameraModal.hidden)closeCamera();});
cameraCapture.onclick=()=>{
  if(!cameraStream||!cameraVideo.videoWidth){cameraStatus.textContent='Camera is still starting. Please wait a moment.';return;}
  const canvas=document.createElement('canvas');canvas.width=cameraVideo.videoWidth;canvas.height=cameraVideo.videoHeight;
  const context=canvas.getContext('2d');
  if(!context){cameraStatus.textContent='Could not capture from the camera.';return;}
  context.drawImage(cameraVideo,0,0,canvas.width,canvas.height);
  canvas.toBlob(blob=>{
    if(!blob){cameraStatus.textContent='Could not create the captured photo.';return;}
    closeCamera();loadRoomPhoto(new File([blob],'room-photo.jpg',{type:'image/jpeg'}),true);
  },'image/jpeg',.92);
};
$('cal').onclick=()=>{pts=[];picking=true;view='photo';tabs();say('Select the two ends of the measured object.');draw();};
$('rot').onclick=()=>{e.rot=(e.rot+1)%4;update();};$('reset').onclick=()=>{reset();update();};
const tabs=()=>{
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===view));
  c.classList.toggle('room-preview',view==='room'||view==='photo');
  const actions=$('room-actions');actions.hidden=view!=='photo';actions.classList.toggle('has-room-photo',roomPhotoLoaded);
  $('room-camera-label').textContent=roomPhotoTaken?'Retake':'Camera';
};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
  view=b.dataset.v;tabs();draw();
  if(view==='photo'){
    const roomSettings=$('room');roomSettings.open=true;
    requestAnimationFrame(()=>roomSettings.scrollIntoView({behavior:'smooth',block:'start'}));
  }
});
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
  const input=f.elements.namedItem(b.dataset.target);
  if(+b.dataset.step>0)input.stepUp();else input.stepDown();
  input.dispatchEvent(new Event('input',{bubbles:true}));
});
f.oninput=ev=>{if(ev.target.dataset.sync)$(ev.target.dataset.sync).value=ev.target.value;if(ev.target.type!=='file')update();};
const deflate=()=>{const s=new CompressionStream('deflate');return{w:s.writable.getWriter(),out:new Response(s.readable).arrayBuffer()};};
/* lossless fallback (WebP, AVIF, HEIC, transparent or interlaced PNG, CMYK JPEG): decode in strips at 1:1 */
async function decode(bmp){
  const w=bmp.width,h=bmp.height,cv=document.createElement('canvas'),rgb=deflate(),al=deflate();let clear=false;
  cv.width=w;cv.height=Math.min(256,h);const cx=cv.getContext('2d',{willReadFrequently:true});
  if(!cx)throw Error('This image is too wide for this browser to process.');
  for(let y=0;y<h;y+=256){const n=Math.min(256,h-y);cx.clearRect(0,0,w,256);cx.drawImage(bmp,0,y,w,n,0,0,w,n);
    const d=cx.getImageData(0,0,w,n).data,c3=new Uint8Array(w*n*3),a=new Uint8Array(w*n);
    for(let i=0,j=0;j<a.length;i+=4,j++){c3[j*3]=d[i];c3[j*3+1]=d[i+1];c3[j*3+2]=d[i+2];a[j]=d[i+3];if(a[j]<255)clear=true;}
    await rgb.w.write(c3);await al.w.write(a);toast(`Preparing image ${Math.round((y+n)/h*100)}%`,'busy');await new Promise(r=>setTimeout(r));}
  await rgb.w.close();await al.w.close();
  const smask=new Uint8Array(await al.out);
  return{w,h,exif:1,cs:'DeviceRGB',bpc:8,filter:'FlateDecode',data:new Uint8Array(await rgb.out),smask:clear?smask:null};
}
$('make').onclick=async()=>{
  const b=$('make'),job={file,L,P,o:{rot:e.rot,marks:val('marks'),labels:val('labels'),guides:val('guides')}};
  building=true;b.disabled=true;
  try{toast('Building PDF…','busy');
    let bytes;try{bytes=new Uint8Array(await job.file.arrayBuffer());}catch{throw Object.assign(Error('The image file can no longer be read. It may have been moved, renamed or changed. Import it again.'),{user:true});}
    let img=WP.parseJpeg(bytes)||WP.parsePng(bytes);
    if(!img){
      if(typeof CompressionStream==='undefined')throw Object.assign(Error('This browser is too old to convert this image. Update it, or use a JPG.'),{user:true});
      const full=await toBitmap(job.file);try{img=await decode(full);}finally{full.close();}
    }
    const pdf=new Blob(WP.makePdf(job.L,job.P,img,job.o),{type:'application/pdf'});
    const a=document.createElement('a');a.href=URL.createObjectURL(pdf);a.download='wallprint.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
    toast('PDF ready. Print at 100% with Fit to page turned off.','done');
  }catch(err){toast('The PDF could not be made. '+reason(err)+(err.user?'':' The device may be out of memory: close other tabs or use a smaller image.'));}
  finally{building=false;b.disabled=!bmp||!L;}
};
update();
