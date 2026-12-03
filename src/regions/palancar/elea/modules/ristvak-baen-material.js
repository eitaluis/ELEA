// Approved Medieval Blocks 03; proximity load, bounded transfer, diagnostic fallback.
import {metadata,choose,bounded} from "./polyhaven.js?v=palancar-topology-cache-v1-20261202";
export const RISTVAK_PACKAGE=new URL("../../assets/prepared/ristvak-v1/",import.meta.url).href;
export function validateRistvakPackage(report){
 const a=report?.assets?.tower,id="medieval_blocks_03";
 if(report?.version!==1||report.status!=="prepared"||a?.id!==id)throw Error("Invalid tower package");
 const channels=[];let bytes=0;
 for(const k of ["map","normalMap","roughnessMap"]){
  const f=a.channels?.[k];
  if(f?.file!==id+"-"+k+".jpg"||!Number.isInteger(f.size)||f.size<=0||!(/^[a-f0-9]{64}$/).test(f.sha256)||f.width!==1024||f.height!==1024)throw Error("Invalid tower channel "+k);
  bytes+=f.size;channels.push([k,{...f,url:RISTVAK_PACKAGE+f.file}]);
 }
 if(bytes>4194304||bytes!==a.bytes)throw Error("Invalid tower byte budget");
 return {channels,bytes};
}
async function localFetch(url,kind,ms=30000){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),ms);
 try{const r=await fetch(url,{signal:ctrl.signal,cache:"no-cache"});if(!r.ok)throw Error("HTTP "+r.status);return await r[kind]();}finally{clearTimeout(timer);}
}
async function localTexture(T,f){
 const raw=await localFetch(f.url,"arrayBuffer");if(raw.byteLength!==f.size)throw Error("Tower byte mismatch");
 if(globalThis.crypto?.subtle){const sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",raw)),v=>v.toString(16).padStart(2,"0")).join("");if(sha!==f.sha256)throw Error("Tower checksum mismatch");}
 const url=URL.createObjectURL(new Blob([raw],{type:"image/jpeg"}));try{return await new T.TextureLoader().loadAsync(url);}finally{URL.revokeObjectURL(url);}
}
export function createRistvakMaterialStream(T,renderer,apply){
 const status={state:renderer?"idle":"not-requested-no-renderer",source:"medieval_blocks_03",bytes:null};let epoch=0,active=false,closed=false,owned=[];
 function release(){epoch++;apply({});for(const t of owned)t.dispose();owned=[];status.bytes=null;}
 async function load(g){const textures=[];try{
 let local=false,channels,bytes;try{({channels,bytes}=validateRistvakPackage(await localFetch(RISTVAK_PACKAGE+"report.json","json",30000)));local=true;}catch(e){status.packageWarning=String(e.message||e);}
 if(g!==epoch||closed)return;
 if(!local){const d=await metadata("medieval_blocks_03");if(g!==epoch||closed)return;
 let diff;try{diff=choose(d,"diffuse","1k",["jpg","png"]);}catch{diff=choose(d,"diff","1k",["jpg","png"]);}
 channels=[["map",diff],["normalMap",choose(d,"nor_gl","1k",["jpg","png"])],["roughnessMap",choose(d,"rough","1k",["jpg","png"])]];bytes=channels.reduce((n,[,f])=>n+Number(f.size),0);
 if(!Number.isFinite(bytes)||bytes>4194304||channels.some(([,f])=>!Number.isFinite(Number(f.size))||Number(f.size)<=0))throw Error("Invalid 1K transfer budget");}
 status.delivery=local?"prepared-local":"provider-fallback";
 const maps={};for(const [k,f] of channels){if(g!==epoch||closed)throw Error("cancelled");let late=false,t;try{t=await bounded((local?localTexture(T,f):new T.TextureLoader().loadAsync(f.url)).then(v=>{if(late||g!==epoch||closed){v.dispose();throw Error("cancelled");}return v;}),local?45000:18000);}catch(e){late=true;throw e;}textures.push(t);if(t.image?.width!==1024||t.image?.height!==1024)throw Error("Invalid dimensions");t.colorSpace=k==="map"?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy?.()||1);t.needsUpdate=true;maps[k]=t;}
 if(g!==epoch||closed)throw Error("cancelled");owned=textures;status.bytes=bytes;status.files=Object.fromEntries(channels.map(([k,f])=>[k,{url:f.url,size:f.size,md5:f.md5??null}]));status.state="loaded-awaiting-visual-qa";apply(maps);
 }catch(e){for(const t of textures)t.dispose();if(g===epoch&&!closed){status.state="fallback";status.error=String(e.message||e);}}}
 return {status,update(d){if(!renderer||closed)return;if(!active&&d<1200){active=true;status.state="loading";delete status.error;delete status.packageWarning;void load(++epoch);}else if(active&&d>1500){active=false;release();status.state="unloaded";}},dispose(){closed=true;release();status.state="disposed";}};
}
