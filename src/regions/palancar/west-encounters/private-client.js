import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import {prepareEncounterRoster} from "./contract.mjs?v=west-release-v2";
import {insideWest} from "./layout.mjs";
export function nearWest(position){
 return !!position&&insideWest([position.x,position.y,position.z],-80);
}
export async function loadPrivateWest({session,city,npcs,signal}){
 if(!session?.token||!city?.prepareWestEncounterLayout||!npcs)return 0;
 let pack;
 try{pack=await session.request("/api/private-encounters/list",{});}
 catch(e){if(e.status===404)return 0;throw e;}
 if(!pack.enabled||!pack.species?.length||!pack.layout?.validated||signal?.aborted)return 0;
 const layout=await city.prepareWestEncounterLayout(pack.layout);
 if(!layout.validated||signal?.aborted){if(!signal?.aborted)console.warn('Private encounter route validation rejected on current terrain');return 0;}
 const loader=new GLTFLoader(),draco=new DRACOLoader();
 draco.setDecoderPath("https://unpkg.com/three@0.160.0/examples/jsm/libs/draco/gltf/");
 loader.setDRACOLoader(draco);
 const models=new Map(),verifiedSpecies=new Set();
 try{
  for(const s of pack.species){
   if(signal?.aborted||session.closed)break;
   try{
    const res=await session.fetcher(session.base+"/api/private-encounters/model",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.token},body:JSON.stringify({id:s.id}),cache:"no-store",signal});
    if(!res.ok)continue;
    const bytes=await res.arrayBuffer();
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
    if(bytes.byteLength!==s.bytes||hash!==s.sha256)continue;
    const model=await loader.parseAsync(bytes,"");
    const names=new Set(model.animations.map(a=>a.name));
    if(!names.has(s.clips?.idle)||!names.has(s.clips?.walk)||(s.shortFlight&&!names.has(s.clips?.fly))){npcs._disposeModel(model);continue;}
    models.set("encounter:"+s.id,model);verifiedSpecies.add(s.id);
   }catch(e){if(!signal?.aborted)console.warn("Private encounter asset failed",s.id,e.message);}
  }
  if(signal?.aborted||session.closed||npcs.disposed){for(const m of models.values())npcs._disposeModel(m);return 0;}
  const defs=prepareEncounterRoster({pack,layout,authorization:{privateSession:true,authorizedByServer:true,publicReleaseVerified:pack.publicationMode==="owner-requested-unverified-v07"},verifiedSpecies});
  const used=new Set(defs.map(d=>d.visualKey));for(const [key,m] of models)if(!used.has(key)){npcs._disposeModel(m);models.delete(key);}
  const count=npcs.addEncounterActors(defs,models);
  if(!count){npcs.removeEncounterActors();return 0;}
  return count;
 }finally{draco.dispose();}
}
