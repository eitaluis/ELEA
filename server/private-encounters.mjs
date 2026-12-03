import {readFile,realpath,stat} from "node:fs/promises";
import {resolve,relative,isAbsolute,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {RoomError} from "./room.mjs";
const IDS=["pikachu","eevee","bulbasaur","bellsprout","rowlet","charmander"];
const COUNTS=[2,2,2,3,2,1];
const HEIGHTS=[.4,.3,.7,.7,.3,.6];
const SPEEDS=[1.1,1.25,.65,.5,.8,.75];
const MAX=20*1024*1024;
const sha=b=>createHash("sha256").update(b).digest("hex");
function contained(root,file){const r=relative(root,file);return r!==""&&!r.startsWith(".."+sep)&&r!==".."&&!isAbsolute(r);}
export function validateEncounterGlb(bytes,meta){
 if(!Buffer.isBuffer(bytes)||bytes.length<20||bytes.length!==meta.bytes||bytes.length>MAX||sha(bytes)!==meta.sha256)throw Error("Model integrity");
 if(bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length||bytes.readUInt32LE(16)!==0x4e4f534a)throw Error("Invalid GLB");
 const n=bytes.readUInt32LE(12);if(n+20>bytes.length)throw Error("Invalid GLB JSON");
 const doc=JSON.parse(bytes.subarray(20,20+n).toString("utf8"));
 if(!(doc.meshes||[]).length||(doc.buffers||[]).some(x=>x.uri&&!x.uri.startsWith("data:"))||(doc.images||[]).some(x=>x.uri&&!x.uri.startsWith("data:")))throw Error("External model dependency");
 if((doc.extensionsRequired||[]).some(x=>!["EXT_texture_webp","KHR_draco_mesh_compression","KHR_texture_transform","KHR_materials_specular","KHR_materials_unlit"].includes(x)))throw Error("Unsupported GLB extension");
 const names=new Set((doc.animations||[]).map(a=>a.name));
 if(!meta.clips||!names.has(meta.clips.idle)||!names.has(meta.clips.walk))throw Error("Missing verified idle/walk clips");
 if(meta.id==="rowlet"&&!names.has(meta.clips.fly))throw Error("Missing verified flight clip");
 return true;
}
export async function createPrivateEncounters({directory,publicRoot=fileURLToPath(new URL("../",import.meta.url))}={}){
 if(!directory)return null;
 const root=await realpath(directory),publicDir=await realpath(publicRoot);
 if(root===publicDir||contained(publicDir,root))throw Error("Private pack must be outside public checkout");
 const manifest=JSON.parse(await readFile(resolve(root,"manifest.json"),"utf8"));
 if(!Array.isArray(manifest.species))throw Error("Missing private manifest");
 const models=new Map(),species=[];
 for(const [i,id] of IDS.entries()){
  const m=manifest.species.find(x=>x.id===id);
  if(!m||m.visualApproved!==true||m.rightsCleared!==true||typeof m.rightsEvidence!=="string"||!m.rightsEvidence.trim()||typeof m.credit!=="string"||!m.credit.trim()||!/^[a-f0-9]{64}$/.test(m.sha256||"")||!Number.isInteger(m.bytes)||m.bytes>MAX||m.bytes<20)continue;
  try{
   const file=await realpath(resolve(root,id+".glb"));if(!contained(root,file)||(await stat(file)).size!==m.bytes)continue;
   const bytes=await readFile(file);validateEncounterGlb(bytes,m);
   models.set(id,bytes);
   species.push({id,name:id[0].toUpperCase()+id.slice(1),count:COUNTS[i],group:i+1,heightM:HEIGHTS[i],speed:SPEEDS[i],shortFlight:id==="rowlet",facingYaw:Number.isFinite(m.facingYaw)?m.facingYaw:Math.PI,clips:m.clips,credit:m.credit,bytes:m.bytes,sha256:m.sha256,candidate:{visualApproved:true,rightsCleared:true,binaryVerified:true}});
  }catch(e){console.warn("Private encounter unavailable:",id,String(e.message||e));}
 }
 let layout=null;
 if(species.length){const {prepareWestEncounterLayout}=await import("../src/regions/palancar/west-encounters/scene-layout.mjs");layout=prepareWestEncounterLayout();if(!layout.validated)throw Error("Private encounter layout unavailable");}
 return {list:()=>({enabled:species.length>0&&layout?.validated===true,status:"READY",species,layout}),load(id){if(!models.has(id))throw new RoomError(404,"Modelo privado indisponível.");return models.get(id);}};
}
