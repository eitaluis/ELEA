import {V18_NATIVE,V24_NATIVE,BLACK_DRAGON_V6_NATIVE,BLACK_DRAGON_V7_NATIVE,nativeVariant} from "../src/player/saphira-native-contract.mjs";
import {createHash,timingSafeEqual} from "node:crypto";
import {RoomError,validInvite,validateInvites} from "./room.mjs";

// The approved candidate files are not in this repository. Pin exact private bytes.
export const SAPHIRA_H12=Object.freeze({
  desktop:Object.freeze({file:"Saphira_H12.glb",size:23189092,sha256:"5cc1d8cf346113ccc73a23eaeebb57cd64d2dd0c673b1250cc9871bdb4205f12"}),
  mobile:Object.freeze({file:"Saphira_H12_mobile.glb",size:11793664,sha256:"41bd1baed529cc00b624a00501f7388459b90901b54e0c0c9d9390ac5427f234"})
});
const V18_META=Object.freeze({file:V18_NATIVE.file,size:V18_NATIVE.size,sha256:V18_NATIVE.sha256});
export const SAPHIRA_V18=Object.freeze({desktop:V18_META,mobile:V18_META});
const V24_META=Object.freeze({file:V24_NATIVE.file,size:V24_NATIVE.size,sha256:V24_NATIVE.sha256});
export const SAPHIRA_V24=Object.freeze({desktop:V24_META,mobile:V24_META});
const V6_META=Object.freeze({file:BLACK_DRAGON_V6_NATIVE.file,size:BLACK_DRAGON_V6_NATIVE.size,sha256:BLACK_DRAGON_V6_NATIVE.sha256});
export const SAPHIRA_BLACK_DRAGON_V6=Object.freeze({desktop:V6_META,mobile:V6_META});
const V7_META=Object.freeze({file:BLACK_DRAGON_V7_NATIVE.file,size:BLACK_DRAGON_V7_NATIVE.size,sha256:BLACK_DRAGON_V7_NATIVE.sha256});
export const SAPHIRA_BLACK_DRAGON_V7=Object.freeze({desktop:V7_META,mobile:V7_META});
const digest=s=>createHash("sha256").update(s).digest();
export function privateAssetConfig(env=process.env){
  if(env.ELEA_SAPHIRA_PRIVATE_ENABLED!=="1")return null;
  const {ELEA_SAPHIRA_PRIVATE_REPO:repo,ELEA_SAPHIRA_PRIVATE_REF:ref,ELEA_SAPHIRA_PRIVATE_TOKEN:token,ELEA_SAPHIRA_ALLOWED_SLOTS:slots}=env;
  if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo||"")||!/^[0-9a-f]{40}$/i.test(ref||"")||!token||!/^([123])(?:,[123])*$/.test(slots||""))return null;
  const configuredVersion=nativeVariant(env.ELEA_SAPHIRA_VARIANT);if(!configuredVersion)return null;
  const candidateRef=/^[0-9a-f]{40}$/i.test(env.ELEA_SAPHIRA_V24_REF||"")?env.ELEA_SAPHIRA_V24_REF:null;
  // Owner-requested private visual rollout: use the already configured exact V24 pin in both normal modes.
  // A missing V24 pin cannot satisfy an explicitly configured V24 deployment.
  const blackDragonRef=/^[0-9a-f]{40}$/i.test(env.ELEA_SAPHIRA_BLACK_DRAGON_V6_REF||"")?env.ELEA_SAPHIRA_BLACK_DRAGON_V6_REF:null;
  // A dedicated activation flag is ignored by older deployed revisions; preserve their existing variant settings.
  const v7Ref=/^[0-9a-f]{40}$/i.test(env.ELEA_SAPHIRA_BLACK_DRAGON_V7_REF||"")?env.ELEA_SAPHIRA_BLACK_DRAGON_V7_REF:null;
  const version=env.ELEA_SAPHIRA_BLACK_DRAGON_V7_ENABLED==="1"||configuredVersion==="BlackDragonV7"?"BlackDragonV7":env.ELEA_SAPHIRA_BLACK_DRAGON_V6_ENABLED==="1"||configuredVersion==="BlackDragonV6"?"BlackDragonV6":candidateRef?"V24":configuredVersion;
  if(version==="V24"&&!candidateRef||version==="BlackDragonV6"&&!blackDragonRef||version==="BlackDragonV7"&&!v7Ref)return null;
  return {repo,ref,token,version,candidateRef,blackDragonRef,v7Ref,slots:[...new Set(slots.split(",").map(Number))]};
}
export function createPrivateSaphira({invites,config,fetcher=fetch,manifest}){
  if(!config)return null;
  const version=nativeVariant(config.version);if(!version||version==="V24"&&!config.candidateRef||version==="BlackDragonV6"&&!/^[0-9a-f]{40}$/i.test(config.blackDragonRef||"")||version==="BlackDragonV7"&&!/^[0-9a-f]{40}$/i.test(config.v7Ref||""))return null;
  manifest=manifest||(version==="BlackDragonV7"?SAPHIRA_BLACK_DRAGON_V7:version==="BlackDragonV6"?SAPHIRA_BLACK_DRAGON_V6:version==="V24"?SAPHIRA_V24:version==="V18"?SAPHIRA_V18:SAPHIRA_H12);
  const hashes=validateInvites(invites).map(digest),allowed=new Set(config.slots),cache=new Map();
  function authorize(invite){
    if(!validInvite(invite))throw new RoomError(403,"Convite não autorizado.");
    const h=digest(invite),index=hashes.findIndex(v=>timingSafeEqual(v,h));
    if(!allowed.has(index+1))throw new RoomError(403,"Convite não autorizado para Saphira.");
    return index;
  }
  async function download(meta,ref=config.ref){
    const url="https://api.github.com/repos/"+config.repo+"/contents/"+encodeURIComponent(meta.file)+"?ref="+encodeURIComponent(ref);
    const response=await fetcher(url,{headers:{Authorization:"Bearer "+config.token,Accept:"application/vnd.github.raw+json","X-GitHub-Api-Version":"2022-11-28"},redirect:"error",signal:AbortSignal.timeout(30000)});
    if(!response.ok||!response.body)throw new RoomError(503,"Modelo privado indisponível.");
    const parts=[];let size=0;
    for await(const part of response.body){
      size+=part.length;
      if(size>meta.size)throw new RoomError(503,"Modelo privado incompatível.");
      parts.push(Buffer.from(part));
    }
    const bytes=Buffer.concat(parts);
    if(size!==meta.size||createHash("sha256").update(bytes).digest("hex")!==meta.sha256||bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==size)throw new RoomError(503,"Versão do modelo privado incompatível.");
    return bytes;
  }
  return {version,candidateV24:!!config.candidateRef,authorize,async load({invite,quality,variant,expectedVersion}={}){
    authorize(invite);
    if(quality!=="desktop"&&quality!=="mobile")throw new RoomError(400,"Qualidade inválida.");
    if(variant!==undefined&&variant!=="V24")throw new RoomError(400,"Variante inválida.");
    const candidate=variant==="V24"||version==="V24";if(candidate&&!config.candidateRef)throw new RoomError(404,"V24 de teste não configurada.");
    // Authorization precedes negotiation. A stale client never receives the wrong binary.
    if(expectedVersion!==undefined&&expectedVersion!==(candidate?"V24":version))throw new RoomError(409,"Saphira foi atualizada durante a entrada. Consulte a versão atual e tente novamente.");
    const key=candidate?"V24":version==="BlackDragonV7"||version==="BlackDragonV6"?version:quality,meta=candidate?SAPHIRA_V24[quality]:manifest[quality],ref=candidate?config.candidateRef:version==="BlackDragonV7"?config.v7Ref:version==="BlackDragonV6"?config.blackDragonRef:config.ref;
    if(!cache.has(key))cache.set(key,download(meta,ref).catch(e=>{cache.delete(key);throw e instanceof RoomError?e:new RoomError(503,"Modelo privado indisponível.");}));
    return await cache.get(key);
  }};
}
