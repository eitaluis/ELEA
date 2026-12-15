import {createHash,timingSafeEqual} from "node:crypto";
import {RoomError,validInvite,validateInvites} from "./room.mjs";

export const DROGON_PATH="/api/private-assets/drogon";
const renderOrigin="https://elea-private-pilot-uom8.onrender.com";
const repo="eitaluis/ELEA-ASSETS";
const manifest=Object.freeze({
 model:Object.freeze({file:"Drogon_Private.glb",size:15582084,sha:"55c576eeabcf1d38c01aa8981833c514a62bcbf43e474f4cf93011004f351a81"}),
 animations:Object.freeze({file:"Drogon_Private_Animations.glb",size:16562128,sha:"826815acaf64cb5b63ddf49a5bf91d4f1e36e410da7a8f5c63e318b1e396f387"})
});
const digest=b=>createHash("sha256").update(b).digest();
export function drogonConfig(env=process.env){
 const ref=env.ELEA_DROGON_PRIVATE_REF;
 const slot=env.ELEA_DROGON_OWNER_SLOT;
 if(env.ELEA_DROGON_PRIVATE_ENABLED!=="1"||slot!=="1"||env.RENDER_EXTERNAL_URL!==renderOrigin||!/^eitaluis\/elea-assets$/i.test(env.ELEA_SAPHIRA_PRIVATE_REPO||"")||!env.ELEA_SAPHIRA_PRIVATE_TOKEN||!/^[0-9a-f]{40}$/i.test(ref||""))return null;
 return {origin:renderOrigin,ref,token:env.ELEA_SAPHIRA_PRIVATE_TOKEN,slot:1,allowExpedition:env.ELEA_OWNER_EXPEDITION_ENABLED==="1"};
}
export function createPrivateDrogon({invites,config,fetcher=fetch,files=manifest}){
 if(!config||config.slot!==1)return null;
 const hashes=validateInvites(invites).map(digest),cache=new Map();
 async function download(key){
  const meta=files[key];
  const url="https://api.github.com/repos/"+repo+"/contents/"+meta.file+"?ref="+encodeURIComponent(config.ref);
  const res=await fetcher(url,{headers:{Authorization:"Bearer "+config.token,Accept:"application/vnd.github.raw+json","X-GitHub-Api-Version":"2022-11-28"},redirect:"error",signal:AbortSignal.timeout(30000)});
  if(!res.ok||!res.body)throw new RoomError(503,"Modelo privado indisponível.");
  const parts=[];let size=0;
  for await(const part of res.body){size+=part.length;if(size>meta.size)throw new RoomError(503,"Modelo privado incompatível.");parts.push(Buffer.from(part));}
  const bytes=Buffer.concat(parts);
  if(size!==meta.size||size<12||digest(bytes).toString("hex")!==meta.sha||bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==size)throw new RoomError(503,"Modelo privado incompatível.");
  return bytes;
 }
 function authorize(invite,mode){
  if(mode!=="solo")throw new RoomError(404,"Rota inexistente.");
  if(!validInvite(invite))throw new RoomError(403,"Convite não autorizado.");
  const h=digest(invite),slot=hashes.findIndex(x=>timingSafeEqual(x,h))+1;
  if(!slot)throw new RoomError(403,"Convite não autorizado.");
  if(slot!==config.slot)throw new RoomError(404,"Rota inexistente.");
 }
 return {origin:config.origin,authorizeExpedition({invite,mode}={}){
  if(!config.allowExpedition)throw new RoomError(404,"Rota inexistente.");
  authorize(invite,mode);return {ownerExpedition:true};
 },async load({invite,mode,part}={}){
  if(!Object.hasOwn(files,part))throw new RoomError(404,"Rota inexistente.");
  authorize(invite,mode);
  if(!cache.has(part))cache.set(part,download(part).catch(e=>{cache.delete(part);throw e instanceof RoomError?e:new RoomError(503,"Modelo privado indisponível.");}));
  return cache.get(part);
 }};
}
