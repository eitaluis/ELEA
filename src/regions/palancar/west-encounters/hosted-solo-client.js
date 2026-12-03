import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {DRACOLoader} from "three/addons/loaders/DRACOLoader.js";
import {verifyHostedReviewPack,validateHostedRelease,LOCAL_PACK_BYTES} from "./hosted-format.mjs?v=west-release-v2";
import {prepareEncounterRoster} from "./contract.mjs?v=west-release-v2";
import {insideWest} from "./layout.mjs";
import {createEncounterSimulation} from "../../../npc/encounter-behavior.mjs?v=west-behavior-v2";
export function nearWest(position){return !!position&&insideWest([position.x,position.y,position.z],-80);}
export async function loadHostedSolo({city,npcs,signal,solo}){
 if(!solo||!city?.prepareWestEncounterLayout||!npcs||signal?.aborted||npcs.disposed)return null;
 const root=new URL("../../../../data/west-encounters/",import.meta.url);
 const res=await fetch(new URL("release.json",root),{cache:"no-store",signal});
 if(!res.ok)throw Error("Manifesto de encontros indisponível (HTTP "+res.status+").");
 const pack=validateHostedRelease(await res.json());if(!pack)throw Error("Manifesto de encontros desativado ou incompatível.");
 const layout=await city.prepareWestEncounterLayout();if(!layout?.validated)throw Error("Rotas rejeitadas pelo terreno: "+(layout?.unplaced||[]).join(", "));
 const binary=await fetch(new URL("pack.bin",root),{signal});if(!binary.ok)throw Error("Pack hospedado indisponível (HTTP "+binary.status+").");
 const buffer=await binary.arrayBuffer();if(buffer.byteLength!==LOCAL_PACK_BYTES)throw Error("Tamanho incorreto.");
 const parts=await verifyHostedReviewPack(buffer);
 const loader=new GLTFLoader(),draco=new DRACOLoader();draco.setDecoderPath("https://unpkg.com/three@0.160.0/examples/jsm/libs/draco/gltf/");loader.setDRACOLoader(draco);
 const models=new Map();let attached=false;
 try{
  for(const {species:s,bytes} of parts){
   if(signal?.aborted||npcs.disposed)throw Error("Revisão cancelada.");
   const model=await loader.parseAsync(bytes,"");models.set("encounter:"+s.id,model);
   const names=new Set(model.animations.map(a=>a.name));
   if(!names.has("Idle")||!names.has("Walk"))throw Error("Clipes não carregados: "+s.id);
   let skinned=false;model.scene.traverse(o=>{if(o.isSkinnedMesh)skinned=true;});
   if(!skinned)throw Error("Rig não carregado: "+s.id);
  }
  if(signal?.aborted||npcs.disposed)throw Error("Revisão cancelada.");
  const defs=prepareEncounterRoster({pack,layout,verifiedSpecies:new Set(parts.map(x=>x.species.id)),authorization:{publicReleaseVerified:true}});
  if(defs.length!==12)throw Error("População local incompleta.");
  const sim=createEncounterSimulation(defs);
  const stamp=Date.now();npcs.setEncounterClock(stamp,sim.advance([],stamp));
  const count=npcs.addEncounterActors(defs,models);attached=true;
  if(count!==12)throw Error("Não foi possível carregar os doze encontros.");
  let last=0;
  return {count,advance(rider,dragon){
   const time=Date.now();if(time-last<125)return;last=time;
   const players=rider?[{state:{rider:{position:rider},dragon:{position:dragon}}}]:[];
   npcs.setEncounterClock(time,sim.advance(players,time));
  },dispose(){npcs.removeEncounterActors();}};
 }catch(e){if(attached)npcs.removeEncounterActors();else for(const m of models.values())npcs._disposeModel(m);throw e;}
 finally{draco.dispose();}
}
