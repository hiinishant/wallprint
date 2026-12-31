(function(g){
'use strict';
const MM=72/25.4, A4=[210,297], EPS=1e-7;
function layout(c){
  const [PW,PH]=c.landscape?[297,210]:A4, m=+c.margin, o=+c.overlap, aw=PW-2*m, ah=PH-2*m;
  if(!(m>=0&&m<=30&&o>=0&&o<=Math.min(aw,ah)/2)) throw Error('Margin must be 0–30 mm and overlap no more than half the printable page.');
  let cols,rows,W,H;
  if(c.mode==='count'){cols=+c.cols;rows=+c.rows;W=aw+(cols-1)*(aw-o);H=ah+(rows-1)*(ah-o);}
  else{W=c.width*10;H=c.height*10;cols=Math.max(1,Math.ceil((W-o)/(aw-o)-EPS));rows=Math.max(1,Math.ceil((H-o)/(ah-o)-EPS));}
  if(!(W>0&&H>0&&Number.isInteger(cols)&&Number.isInteger(rows)&&cols>0&&rows>0)) throw Error('Enter positive sizes and whole page counts.');
  if(cols*rows>400) throw Error(`That needs ${cols*rows} pages. The limit is 400.`);
  const tiles=[];
  for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){const x=k*(aw-o),y=r*(ah-o);
    tiles.push({name:String.fromCharCode(65+(r/26|0)-1).replace('@','')+String.fromCharCode(65+r%26)+(k+1),x,y,w:Math.min(aw,W-x),h:Math.min(ah,H-y)});}
  return {PW,PH,m,o,aw,ah,W,H,cols,rows,tiles};
}
/* stored-image point (0..1, y down) -> displayed point, per EXIF orientation 1..8 */
function orient(n,a,b){return [[a,b],[1-a,b],[1-a,1-b],[a,1-b],[b,a],[1-b,a],[1-b,1-a],[b,1-a]][n-1];}
function turn(a,b,exif,rot){let p=orient(exif,a,b);for(let i=0;i<rot;i++)p=orient(6,...p);return p;}
function place(L,iw,ih,e){
  if(e.rot%2)[iw,ih]=[ih,iw];
  const s=(e.fit?Math.min:Math.max)(L.W/iw,L.H/ih)*e.zoom, w=iw*s, h=ih*s;
  return {x:(L.W-w)*e.px,y:(L.H-h)*e.py,w,h,dpi:25.4/s};
}
function matrix(L,p,t,exif,rot){
  const f=(a,b)=>{const [u,v]=turn(a,b,exif,rot);return [MM*(L.m+p.x+u*p.w-t.x),MM*(L.PH-L.m-p.y-v*p.h+t.y)];};
  const o=f(0,1),x=f(1,1),y=f(0,0);
  return [x[0]-o[0],x[1]-o[1],y[0]-o[0],y[1]-o[1],o[0],o[1]];
}
const u32=(b,i)=>(b[i]*16777216)+(b[i+1]<<16)+(b[i+2]<<8)+b[i+3];
function parseJpeg(b){
  if(b[0]!==255||b[1]!==216)return null;
  let i=2,exif=1;
  while(i+9<b.length){
    if(b[i]!==255)return null;
    const k=b[i+1],len=b[i+2]*256+b[i+3];
    if(k===255){i++;continue;}
    if(k===225&&String.fromCharCode(...b.slice(i+4,i+8))==='Exif'){
      const t=i+10,le=b[t]===73,r=(p,n)=>{let v=0;for(let j=0;j<n;j++)v+=b[p+j]*256**(le?j:n-1-j);return v;};
      const d=t+r(t+4,4);for(let j=0;j<r(d,2);j++){const q=d+2+12*j;if(r(q,2)===274)exif=r(q+8,2)||1;}
    }
    if(k>=192&&k<=194){const n=b[i+9];if(b[i+4]!==8||(n!==1&&n!==3))return null;
      return {h:b[i+5]*256+b[i+6],w:b[i+7]*256+b[i+8],cs:n===1?'DeviceGray':'DeviceRGB',bpc:8,filter:'DCTDecode',data:b,exif:exif>8?1:exif};}
    i+=2+len;
  }
  return null;
}
/* opaque, non-interlaced gray/RGB PNG: its compressed data goes into the PDF untouched */
function parsePng(b){
  if(u32(b,0)!==0x89504e47||u32(b,12)!==0x49484452)return null;
  const w=u32(b,16),h=u32(b,20),bpc=b[24],type=b[25];
  if((type!==0&&type!==2)||b[28])return null;
  const parts=[];
  for(let i=8;i+8<=b.length;){const n=u32(b,i),k=String.fromCharCode(...b.slice(i+4,i+8));
    if(k==='tRNS'||k==='eXIf')return null;if(k==='IDAT')parts.push(b.subarray(i+8,i+8+n));i+=12+n;}
  const data=new Uint8Array(parts.reduce((s,p)=>s+p.length,0));let at=0;for(const p of parts){data.set(p,at);at+=p.length;}
  const colors=type===2?3:1;
  return {w,h,bpc,data,exif:1,filter:'FlateDecode',cs:colors===3?'DeviceRGB':'DeviceGray',parms:`<</Predictor 15/Colors ${colors}/BitsPerComponent ${bpc}/Columns ${w}>>`};
}
/* Import gate: trust the file's bytes, not its name or MIME type, and read the pixel size before decoding */
const LIMITS={bytes:200*1024*1024,pixels:150e6,side:30000};
/* AVIF and HEIC share one container: read its brands, then the largest "ispe" (image size) property */
async function inspectIso(file,read){
  const head=await read(0,512),s=(b,i)=>String.fromCharCode(...b.slice(i,i+4));
  if(head.length<16||s(head,4)!=='ftyp')return null;
  const brands=[s(head,8)];for(let i=16;i+4<=Math.min(u32(head,0),head.length);i+=4)brands.push(s(head,i));
  const has=list=>brands.some(x=>list.includes(x));
  const type=has(['avif','avis'])?'avif':has(['heic','heix','heim','heis','hevc','hevx','mif1','msf1'])?'heic':null;
  if(!type)return null;
  let w=0,h=0;
  const walk=b=>{for(let i=0;i+8<=b.length;){
    const n=u32(b,i),k=s(b,i+4);if(n<8||i+n>b.length)break;
    if(k==='iprp'||k==='ipco')walk(b.subarray(i+8,i+n));
    else if(k==='ispe'&&n>=20){const x=u32(b,i+12),y=u32(b,i+16);if(x*y>w*h){w=x;h=y;}}
    i+=n;
  }};
  for(let at=0;at+8<=file.size;){
    const b=await read(at,16);let n=u32(b,0),skip=8;
    if(n===1){n=u32(b,8)*4294967296+u32(b,12);skip=16;}else if(n===0)n=file.size-at;
    if(n<skip)break;
    if(s(b,4)==='meta'){if(n<=8388608)walk(await read(at+skip+4,n-skip-4));break;}
    at+=n;
  }
  return {type,w,h};
}
async function inspect(file){
  const bad=m=>{throw Object.assign(Error(m),{user:true});};
  const name=file.name||'This file';
  if(!/\.(jpe?g|jfif|png|webp|avif|heic|heif)$/i.test(name))bad(`"${name}" was not imported. Only JPG, PNG, WebP, AVIF and HEIC images are supported.`);
  if(!file.size)bad(`"${name}" is empty (0 bytes).`);
  if(file.size>LIMITS.bytes)bad(`"${name}" is ${(file.size/1048576).toFixed(0)} MB. The limit is ${LIMITS.bytes/1048576} MB.`);
  const read=async(at,n)=>{try{return new Uint8Array(await file.slice(at,at+n).arrayBuffer());}catch{return bad(`"${name}" could not be read. Check that it still exists and you have permission to open it.`);}};
  const b=await read(0,32),str=(i,n)=>String.fromCharCode(...b.slice(i,i+n)),le=(i,n)=>{let v=0;for(let j=n-1;j>=0;j--)v=v*256+b[i+j];return v;};
  let type,w=0,h=0;
  if(b[0]===255&&b[1]===216&&b[2]===255){
    type='jpeg';
    for(let i=2;i<file.size;){
      const s=await read(i,9),k=s[1];
      if(s[0]!==255)break;
      if(k===255){i++;continue;}
      if(k===1||(k>=208&&k<=216)){i+=2;continue;}
      if(k===217||k===218)break;
      if(k>=192&&k<=207&&k!==196&&k!==200&&k!==204){h=s[5]*256+s[6];w=s[7]*256+s[8];break;}
      i+=2+s[2]*256+s[3];
    }
  }else if(u32(b,0)===0x89504e47&&u32(b,4)===0x0d0a1a0a&&str(12,4)==='IHDR'){type='png';w=u32(b,16);h=u32(b,20);}
  else if(str(0,4)==='RIFF'&&str(8,4)==='WEBP'){
    type='webp';const k=str(12,4);
    if(k==='VP8 '){w=le(26,2)&16383;h=le(28,2)&16383;}
    else if(k==='VP8L'){const v=le(21,4);w=(v&16383)+1;h=((v>>>14)&16383)+1;}
    else if(k==='VP8X'){w=le(24,3)+1;h=le(27,3)+1;}
  }else{
    const iso=await inspectIso(file,read);
    if(!iso)bad(`"${name}" was not imported. Its contents are not a JPG, PNG, WebP, AVIF or HEIC image, whatever its name says.`);
    ({type,w,h}=iso);
  }
  if(!(w>0&&h>0))bad(`"${name}" is damaged or incomplete: its image size cannot be read.`);
  if(w*h>LIMITS.pixels||Math.max(w,h)>LIMITS.side)bad(`"${name}" is ${w} × ${h} pixels. The limit is ${LIMITS.pixels/1e6} megapixels and ${LIMITS.side} pixels per side. Resize it and try again.`);
  return {type,w,h};
}
function makePdf(L,p,img,o){
  const enc=new TextEncoder(),chunks=[],off=[];let len=0;
  const put=x=>{const b=typeof x==='string'?enc.encode(x):x;chunks.push(b);len+=b.length;};
  const obj=(id,dict,stream)=>{off[id]=len;put(`${id} 0 obj\n`);if(stream===undefined)put(dict);else{const b=typeof stream==='string'?enc.encode(stream):stream;put(`<<${dict}/Length ${b.length}>>\nstream\n`);put(b);put('\nendstream');}put('\nendobj\n');};
  const n=v=>+v.toFixed(5), box=(x,y,w,h)=>`${n(x*MM)} ${n(y*MM)} ${n(w*MM)} ${n(h*MM)} re`;
  const text=(x,y,s,sz=9)=>`BT /F ${sz} Tf 0 g ${n(x*MM)} ${n(y*MM)} Td (${s.replace(/[()\\]/g,'\\$&')}) Tj ET\n`;
  const line=(a,b,c,d)=>`${n(a*MM)} ${n(b*MM)} m ${n(c*MM)} ${n(d*MM)} l S\n`;
  const pages=[];let id=6;
  const page=(content,w,h)=>{obj(id,'/Filter /None'.slice(0,0),content);obj(id+1,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${n(w*MM)} ${n(h*MM)}]/Resources<</Font<</F 3 0 R>>/XObject<</I 4 0 R>>>>/Contents ${id} 0 R>>`);pages.push(id+1);id+=2;};
  put('%PDF-1.7\n%âãÏÓ\n');
  obj(1,'<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>');
  obj(3,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>');
  const im=`/Type/XObject/Subtype/Image/Width ${img.w}/Height ${img.h}`;
  obj(4,`${im}/ColorSpace/${img.cs}/BitsPerComponent ${img.bpc}/Filter/${img.filter}${img.parms?'/DecodeParms'+img.parms:''}${img.smask?'/SMask 5 0 R':''}`,img.data);
  obj(5,img.smask?`${im}/ColorSpace/DeviceGray/BitsPerComponent 8/Filter/FlateDecode`:'',img.smask||'');
  /* assembly guide */
  let g=text(15,280,'WallPrint assembly guide',18);
  ['Print at Actual size / 100%. Turn off "Fit to page".',`Paper: A4 ${L.PW>L.PH?'landscape':'portrait'}. Poster: ${n(L.W/10)} x ${n(L.H/10)} cm, ${L.tiles.length} sheets.`,
   'Check: the bar below must measure exactly 100 mm.',`Assemble row A first, left to right. Each sheet overlaps the one before by ${L.o} mm.`,'Trim the left and top edges at the marks (not on outer edges), then lay on top.','Sheets must go in order: later sheets sit over earlier ones.'].forEach((s,i)=>g+=text(15,268-i*7,s,11));
  g+=`1 w 0 G ${line(15,218,115,218)}${line(15,215,15,221)}${line(115,215,115,221)}`;
  const s=Math.min(180/L.W,190/L.H);
  for(const t of L.tiles)g+=`${box(15+t.x*s,205-(t.y+t.h)*s,t.w*s,t.h*s)} S\n`+text(16+t.x*s,201-t.y*s,t.name,7);
  page(g,210,297);
  for(const t of L.tiles){
    const top=L.PH-L.m;
    let c=`q ${box(L.m,top-t.h,t.w,t.h)} W n ${matrix(L,p,t,img.exif,o.rot).map(n).join(' ')} cm /I Do Q\n0.3 w 0 G\n`;
    const xs=[L.m,L.m+t.w],ys=[top,top-t.h],k=Math.max(0,L.m-1);
    if(o.marks&&k){ /* trim lines: where the next sheet's edge and this sheet's edges fall */
      for(const x of xs){c+=line(x,top+1,x,top+k)+line(x,top-t.h-1,x,top-t.h-k);}
      for(const y of ys){c+=line(L.m-1,y,L.m-k,y)+line(L.m+t.w+1,y,L.m+t.w+k,y);}
    }
    if(o.guides&&L.o&&k){c+='[2 2] 0 d\n';
      if(t.x+t.w<L.W-EPS){const x=L.m+L.aw-L.o;c+=line(x,top+1,x,top+k)+line(x,top-t.h-1,x,top-t.h-k);}
      if(t.y+t.h<L.H-EPS){const y=top-L.ah+L.o;c+=line(L.m-1,y,L.m-k,y)+line(L.m+t.w+1,y,L.m+t.w+k,y);}
    }
    if(o.labels&&L.m>=4)c+=text(L.m+3,Math.max(1,L.m/2-1),`${t.name}  (${pages.length} of ${L.tiles.length})`,7);
    page(c,L.PW,L.PH);
  }
  obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map(i=>i+' 0 R').join(' ')}]>>`);
  const x=len;put(`xref\n0 ${id}\n0000000000 65535 f \n`);
  for(let i=1;i<id;i++)put(String(off[i]).padStart(10,'0')+' 00000 n \n');
  put(`trailer\n<</Size ${id}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return chunks;
}
const api={MM,LIMITS,inspect,layout,place,matrix,turn,parseJpeg,parsePng,makePdf};
if(typeof module!=='undefined')module.exports=api;else g.WP=api;
})(this);
