import { BIRD_ASSETS } from "./bird-assets.js?v=birds-v1";
// Original approved candidates served exclusively from ELEA.
const entries={
 horse:["animals/horse.glb","bc8afef82c9ffea7abc708e535efcdf46ba7264efadf1b8c0f1f9b9308445aa8",371828],
 deer:["animals/deer.glb","9865fcf9b742223429a1f90669e076fc4174cb814491ad6d1e05d88e474757f9",341420],
 sheep:["farm-animals/sheep.glb","8ab9fa3a49931e5f99899c0e413cc1788b8d9044f49d1442b97c66692133ab1d",2219960],
 goat:["farm-animals/goat.glb","bf558b75ce5d4793a72071a893a62373a6d0062b97a589319de63775b40170ab",2670336],
 donkey:["farm-animals/donkey.glb","ef527108c7b98ff8238e7f6de531dbd7e6c1e1bbd2e6ddac56cc7fff17b65f35",3346264],
 cow:["farm-animals/dairy-cow.glb","8a8966028a33e4a687327c2b42c1966c0c33f519a18c77a8d534a718d6d704dd",2618324]
};
export const FAUNA_MODELS=Object.freeze(Object.fromEntries(Object.entries(entries).map(([species,[path,sha256,bytes]])=>[species,{
 local:new URL("../../assets/animals/"+path.split("/").pop(),import.meta.url).href
 ,sha256,bytes
}])));
export async function loadFaunaModel(loader,species,signal,detail="low"){
 const bird=BIRD_ASSETS[species]?.[detail];
 const entry=bird?{local:new URL("../../assets/animals/birds/"+bird[0],import.meta.url).href,sha256:bird[1],bytes:bird[2]}:FAUNA_MODELS[species];if(!entry)throw Error("Unknown species "+species);
 let error;
 for(const url of [entry.local]){
  const controller=new AbortController();
  const cancel=()=>controller.abort();signal?.addEventListener("abort",cancel,{once:true});
  if(signal?.aborted)controller.abort();
  const timer=setTimeout(cancel,12000);
  try{
   const res=await fetch(url,{signal:controller.signal,mode:"cors"});if(!res.ok)throw Error("HTTP "+res.status);
   const buffer=await res.arrayBuffer();
   if(buffer.byteLength!==entry.bytes||new DataView(buffer).getUint32(0,true)!==0x46546c67)throw Error("Unexpected GLB bytes");
   if(!globalThis.crypto?.subtle)throw Error("SHA-256 unavailable");
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buffer)),b=>b.toString(16).padStart(2,"0")).join("");
   if(hash!==entry.sha256)throw Error("GLB hash mismatch");
   const model=await loader.parseAsync(buffer,new URL(".",url).href);
   const clips=new Set(model.animations.map(c=>c.name.toLowerCase()));
   if(!clips.has("idle")||!clips.has("walk")||(bird?(!clips.has("fly")||!clips.has("glide")||!clips.has("peck")):!(clips.has("run")||clips.has("gallop"))))throw Error("Missing approved motion clips");
   return model;
  }catch(e){error=e;if(signal?.aborted)throw e;}
  finally{clearTimeout(timer);signal?.removeEventListener("abort",cancel);}
 }
 throw error||Error("Fauna model unavailable");
}
