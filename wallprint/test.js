const test=require('node:test'),a=require('node:assert'),zlib=require('zlib'),W=require('./core.js');
const near=(x,y)=>a.ok(Math.abs(x-y)<1e-6,`${x} != ${y}`);
const cfg={mode:'count',cols:3,rows:2,overlap:10,margin:10,landscape:false};
test('page-count and size modes agree, both orientations, several overlaps',()=>{
  for(const landscape of [false,true])for(const overlap of [0,5,20]){
    const L=W.layout({...cfg,landscape,overlap}),S=W.layout({...cfg,landscape,overlap,mode:'size',width:L.W/10,height:L.H/10});
    a.deepEqual([S.cols,S.rows],[3,2]);near(L.tiles[1].x,L.aw-overlap);near(L.tiles[5].x+L.tiles[5].w,L.W);}
  a.equal(W.layout({...cfg,cols:1,rows:1}).tiles.length,1);
  a.throws(()=>W.layout({...cfg,cols:30,rows:30}));a.throws(()=>W.layout({...cfg,overlap:200}));
});
test('a poster point lands in the same place on neighbouring sheets',()=>{
  const L=W.layout(cfg);
  for(const rot of [0,1,2,3])for(let exif=1;exif<=8;exif++){
    const p=W.place(L,4000,3000,{zoom:1.3,px:.2,py:.8,rot});
    const [A,B]=[0,1].map(i=>W.matrix(L,p,L.tiles[i],exif,rot));
    near(A[4]-B[4],(L.aw-L.o)*W.MM);near(A[5],B[5]);A.slice(0,4).forEach((v,i)=>near(v,B[i]));}
});
test('PDF has exact A4 pages, untouched PNG data and a valid xref',()=>{
  const chunk=(k,d)=>{const h=Buffer.alloc(8);h.writeUInt32BE(d.length);h.write(k,4);return Buffer.concat([h,d,Buffer.alloc(4)]);};
  const ih=Buffer.alloc(13);ih.writeUInt32BE(2,0);ih.writeUInt32BE(2,4);ih[8]=8;ih[9]=2;
  const idat=zlib.deflateSync(Buffer.from([0,255,0,0,0,255,0,0,0,0,255,9,9,9]));
  const img=W.parsePng(new Uint8Array(Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ih),chunk('IDAT',idat)])));
  a.ok(Buffer.from(img.data).equals(idat));
  const L=W.layout(cfg),pdf=Buffer.concat(W.makePdf(L,W.place(L,2,2,{zoom:1,px:.5,py:.5,rot:0}),img,{rot:0,marks:1,labels:1,guides:1}));
  const s=pdf.toString('latin1');
  a.equal(s.match(/\/MediaBox\[0 0 595\.27559 841\.88976\]/g).length,7);
  const x=+s.match(/startxref\n(\d+)/)[1];a.equal(s.slice(x,x+4),'xref');
});
test('import accepts real images over 20 MB and rejects everything else',async()=>{
  const png=(w,h,extra=0,name='a.png')=>{const b=Buffer.alloc(33+extra);Buffer.from('89504e470d0a1a0a0000000d49484452','hex').copy(b);b.writeUInt32BE(w,16);b.writeUInt32BE(h,20);return new File([b],name);};
  a.deepEqual(await W.inspect(png(8000,6000,25*1024*1024)),{type:'png',w:8000,h:6000});
  await a.rejects(W.inspect(new File(['MZ not an image'],'virus.jpg')),/contents are not/);
  await a.rejects(W.inspect(new File(['<svg/>'],'a.svg')),/Only JPG/);
  await a.rejects(W.inspect(png(10,10,0,'a.exe')),/Only JPG/);
  await a.rejects(W.inspect(new File([],'a.png')),/empty/);
  await a.rejects(W.inspect(png(20000,20000)),/megapixels/);
});
test('import recognises AVIF and HEIC and reads their size',async()=>{
  const box=(k,...p)=>{const b=Buffer.concat(p),h=Buffer.alloc(8);h.writeUInt32BE(b.length+8);h.write(k,4);return Buffer.concat([h,b]);};
  const iso=(brand,w,h)=>{const d=Buffer.alloc(12);d.writeUInt32BE(w,4);d.writeUInt32BE(h,8);
    return Buffer.concat([box('ftyp',Buffer.from(brand+'\0\0\0\0'+brand)),box('meta',Buffer.alloc(4),box('iprp',box('ipco',box('ispe',d))))]);};
  a.deepEqual(await W.inspect(new File([iso('heic',4032,3024)],'IMG.HEIC')),{type:'heic',w:4032,h:3024});
  a.deepEqual(await W.inspect(new File([iso('avif',800,600)],'a.avif')),{type:'avif',w:800,h:600});
  await a.rejects(W.inspect(new File([iso('isom',8,8)],'video.heic')),/contents are not/);
});
