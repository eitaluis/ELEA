// Only used by the mobile importer of the byte-verified native Saphira V7.
// Keep desktop art and native geometry, UVs, animations and authentication unchanged.
export function makePrivateMobileImages({THREE,cap=1024,edge=4096,
 createBitmap=globalThis.createImageBitmap?.bind(globalThis),
 getLocalBlob=async url=>{const r=await fetch(url);if(!r.ok)throw Error("Imagem local indisponível");return r.blob();},
 imageFromURL=url=>new Promise((ok,bad)=>{
  const image=new Image();image.decoding="async";
  image.onload=()=>ok(image);image.onerror=()=>bad(Error("Não foi possível abrir a textura de Saphira"));
  image.src=url;
 }),
 createCanvas=()=>document.createElement("canvas"),yieldTask=()=>new Promise(r=>setTimeout(r,0)),
}){
 const stats={path:"serial-before-gltf",decoded:0,bitmapResize:0,canvasResize:0,maxConcurrent:0,failed:0,outputPixels:0};
 let pending=Promise.resolve(),active=0;
 async function decode(localUrl){
  if(typeof localUrl!=="string"||!localUrl.startsWith("blob:"))throw Error("Textura não incorporada");
  active++;stats.maxConcurrent=Math.max(stats.maxConcurrent,active);
  let source=null;
  try{
   // The V7 pin guarantees only two JPEGs, each 4096 × 4096. Ask the browser to
   // resize during import where implemented; actual internal decode size is platform-dependent.
   if(createBitmap){
    try{
     const blob=await getLocalBlob(localUrl);
     source=await createBitmap(blob,{resizeWidth:cap,resizeHeight:cap,resizeQuality:"low",premultiplyAlpha:"none",colorSpaceConversion:"none"});
     if(source.width===cap&&source.height===cap)stats.bitmapResize++;
    }catch{}
   }
   if(!source)source=await imageFromURL(localUrl);
   const w=source.naturalWidth??source.width,h=source.naturalHeight??source.height;
   if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1||w>edge||h>edge||w!==h)throw Error("Dimensões inesperadas de textura");
   // A canvas texture keeps the existing post-import GLTF sampling and flipY behavior.
   const canvas=createCanvas();canvas.width=Math.min(cap,w);canvas.height=Math.min(cap,h);
   const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas 2D indisponível");
   ctx.drawImage(source,0,0,canvas.width,canvas.height);
   if(w>cap)stats.canvasResize++;
   stats.outputPixels+=canvas.width*canvas.height;stats.decoded++;
   return new THREE.CanvasTexture(canvas);
  }catch(error){stats.failed++;throw error;}
  finally{
   if(typeof source?.close==="function")source.close();
   else if(source){source.onload=null;source.onerror=null;source.removeAttribute?.("src");}
   active--;
   // Give WebKit time to drop the prior decoded image before the next one begins.
   await yieldTask();
  }
 }
 return {stats,loader:{load(url,onLoad,_progress,onError){
  const next=pending.then(()=>decode(url));
  pending=next.then(()=>undefined,()=>undefined);
  next.then(onLoad,onError);
 }}};
}
