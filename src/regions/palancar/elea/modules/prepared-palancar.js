// Approved binary package; immutable source and recorded SHA-256.
export const PREPARED_SHA="e8ce041dca89748067d77d335e0c68c3292b2926";
export const PREPARED_BASE=new URL("../../assets/prepared/palancar-v1/",import.meta.url).href;
export const TERRAIN_SHA256="0ee99f62f003c9c2b5070702020f02498f0b92c941a9a9307f9efb7a90264dd9";
export const TERRAIN_N=1024;
export function decodeHeightmap(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==TERRAIN_N*TERRAIN_N*2)throw Error("Invalid Terrain001 byte length");
 const dv=new DataView(buffer),values=new Uint16Array(TERRAIN_N*TERRAIN_N);let lo=65535,hi=0;
 for(let i=0;i<values.length;i++){const n=dv.getUint16(i*2,true);values[i]=n;lo=Math.min(lo,n);hi=Math.max(hi,n);}
 if(lo!==0||hi!==65535)throw Error("Unexpected Terrain001 range");
 return values;
}
export async function fetchPreparedTerrain(){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);
 try{
  const response=await fetch(PREPARED_BASE+"Terrain001-height.u16le",{signal:ctrl.signal,cache:"force-cache"});
  if(!response.ok)throw Error("HTTP "+response.status);
  const data=await response.arrayBuffer();
  if(globalThis.crypto?.subtle){const hash=await crypto.subtle.digest("SHA-256",data),hex=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");if(hex!==TERRAIN_SHA256)throw Error("Terrain001 checksum mismatch");}
  return {values:decodeHeightmap(data),status:"prepared-heightmap-loaded"};
 }catch(e){return {values:null,status:"procedural-fallback: "+String(e.message||e)};}
 finally{clearTimeout(timer);}
}
export function samplePreparedTerrain(values,x,z){
 // World placement is an original registration, not a surveyed map of Alagaësia.
 const u=Math.max(0,Math.min(1,(x+2500)/5000))*(TERRAIN_N-1);
 const v=Math.max(0,Math.min(1,(z+3600)/5000))*(TERRAIN_N-1);
 const a=Math.floor(u),b=Math.floor(v),a1=Math.min(TERRAIN_N-1,a+1),b1=Math.min(TERRAIN_N-1,b+1),fu=u-a,fv=v-b;
 const low=values[b*TERRAIN_N+a]*(1-fu)+values[b*TERRAIN_N+a1]*fu;
 const high=values[b1*TERRAIN_N+a]*(1-fu)+values[b1*TERRAIN_N+a1]*fu;
 return (low*(1-fv)+high*fv)/65535;
}
