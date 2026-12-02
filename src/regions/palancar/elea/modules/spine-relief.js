// Actual terrain data; no remote vendor calls at runtime.
export const SPINE_SHA="e0ecf59c4d3f7e08de88c62faa6794391b38b124";
export const SPINE_BASE=new URL("../../assets/prepared/spine-v2/",import.meta.url).href;
export const SPINE_META=Object.freeze({"kartverket":{"file":"Kartverket-Romsdalen.u16le","sha256":"2e8b921e7ca9f18636e7d24998413d9852748d3523c86fb6a34fb4cce0826365","min":0,"max":1792.510009765625,"bytes":2097152},"terrain002":{"file":"Terrain002.u16le","sha256":"f75c611f9df7a7121e68c68a967393fb1986e34f183f882fc06827f5676e4e3b","min":0,"max":2000,"bytes":2097152}});
const N=1024,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
export function decodeSpineRaster(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==N*N*2)throw Error("Invalid Spine raster length");
 const dv=new DataView(buffer),out=new Uint16Array(N*N);let lo=65535,hi=0;
 for(let i=0;i<out.length;i++){const v=dv.getUint16(i*2,true);out[i]=v;lo=Math.min(lo,v);hi=Math.max(hi,v);}
 if(lo!==0||hi!==65535)throw Error("Invalid Spine raster range");return out;
}
export async function fetchSpineRelief(){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);
 try{
  const entries=await Promise.all(Object.entries(SPINE_META).map(async ([k,m])=>{
   const res=await fetch(SPINE_BASE+m.file,{signal:controller.signal,cache:"force-cache"});
   if(!res.ok)throw Error(k+" HTTP "+res.status);
   const buf=await res.arrayBuffer();
   if(buf.byteLength!==m.bytes)throw Error(k+" length");
   if(globalThis.crypto?.subtle){const digest=await crypto.subtle.digest("SHA-256",buf),hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");if(hex!==m.sha256)throw Error(k+" checksum");}
   return [k,decodeSpineRaster(buf)];
  }));
  return {data:Object.fromEntries(entries),status:"real-dem-active",sourceCommit:SPINE_SHA};
 }catch(e){controller.abort();return {data:null,status:"previous-terrain-fallback",reason:String(e.message||e),sourceCommit:SPINE_SHA};}
 finally{clearTimeout(timer);}
}
export function sampleRaster(values,u,v){
 const x=clamp(u)*(N-1),z=clamp(v)*(N-1),a=Math.floor(x),b=Math.floor(z),a1=Math.min(N-1,a+1),b1=Math.min(N-1,b+1);
 return mix(mix(values[b*N+a],values[b*N+a1],x-a),mix(values[b1*N+a],values[b1*N+a1],x-a),z-b)/65535;
}
// Preserve the agricultural valley, road and Anora. Across the mountain
// flanks and northern range the real DEM becomes the dominant elevation,
// rather than a weak noise detail on an artificial shape.
export function spineWeight(x,z,riverDistance,riverWidth,roadDistance){
 const north=1-smooth(-740,-430,z),side=smooth(155,350,Math.abs(x));
 const region=1-smooth(1050,1900,z);
 const channel=smooth(riverWidth+18,riverWidth+90,riverDistance);
 const road=z>=-630?smooth(35,95,roadDistance):1;
 return Math.max(north,side)*region*channel*road;
}
export function registeredSpineHeight(data,x,z,water,riverDistance,riverWidth){
 const m=SPINE_META.kartverket,real=m.min+sampleRaster(data.kartverket,(x+3600)/7200,(z+3600)/7200)*(m.max-m.min);
 const terrain002=sampleRaster(data.terrain002,(x+3600)/7200,(z+3600)/7200)*SPINE_META.terrain002.max;
 // Terrain002 is a small supporting blend only at the distant outer limits;
 // the Norwegian landscape remains the main geological form.
 const outer=smooth(2350,3450,Math.max(Math.abs(x),-z))*.14;
 let target=mix(real*.86,terrain002*.72,outer);
 // The upper Anora is a canonical constraint, not the Norwegian river.
 const above=1-smooth(-810,-730,z),bank=1-smooth(riverWidth+70,riverWidth+230,riverDistance);
 target=mix(target,Math.max(target,water+8),above*bank);
 return target;
}
