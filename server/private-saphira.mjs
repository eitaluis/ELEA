import {V18_NATIVE,nativeVariant} from "../src/player/saphira-native-contract.mjs";
import {createHash,timingSafeEqual} from "node:crypto";
import {RoomError,validInvite,validateInvites} from "./room.mjs";

// The approved candidate files are not in this repository. Pin exact private bytes.
export const SAPHIRA_H12=Object.freeze({
  desktop:Object.freeze({file:"Saphira_H12.glb",size:23189092,sha256:"5cc1d8cf346113ccc73a23eaeebb57cd64d2dd0c673b1250cc9871bdb4205f12"}),
  mobile:Object.freeze({file:"Saphira_H12_mobile.glb",size:11793664,sha256:"41bd1baed529cc00b624a00501f7388459b90901b54e0c0c9d9390ac5427f234"})
});
const V18_META=Object.freeze({file:V18_NATIVE.file,size:V18_NATIVE.size,sha256:V18_NATIVE.sha256});
export const SAPHIRA_V18=Object.freeze({desktop:V18_META,mobile:V18_META});
const digest=s=>createHash("sha256").update(s).digest();
export function privateAssetConfig(env=process.env){
  if(env.ELEA_SAPHIRA_PRIVATE_ENABLED!=="1")return null;
  const {ELEA_SAPHIRA_PRIVATE_REPO:repo,ELEA_SAPHIRA_PRIVATE_REF:ref,ELEA_SAPHIRA_PRIVATE_TOKEN:token,ELEA_SAPHIRA_ALLOWED_SLOTS:slots}=env;
  if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo||"")||!/^[0-9a-f]{40}$/i.test(ref||"")||!token||!/^([123])(?:,[123])*$/.test(slots||""))return null;
  const version=nativeVariant(env.ELEA_SAPHIRA_VARIANT);if(!version)return null;
  return {repo,ref,token,version,slots:[...new Set(slots.split(",").map(Number))]};
}
export function createPrivateSaphira({invites,config,fetcher=fetch,manifest}){
  if(!config)return null;
  const version=nativeVariant(config.version);if(!version)return null;
  manifest=manifest||(version==="V18"?SAPHIRA_V18:SAPHIRA_H12);
  const hashes=validateInvites(invites).map(digest),allowed=new Set(config.slots),cache=new Map();
  function authorize(invite){
    if(!validInvite(invite))throw new RoomError(403,"Convite não autorizado.");
    const h=digest(invite),index=hashes.findIndex(v=>timingSafeEqual(v,h));
    if(!allowed.has(index+1))throw new RoomError(403,"Convite não autorizado para Saphira.");
    return index;
  }
  async function download(meta){
    const url="https://api.github.com/repos/"+config.repo+"/contents/"+encodeURIComponent(meta.file)+"?ref="+encodeURIComponent(config.ref);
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
  return {version,authorize,async load({invite,quality}={}){
    authorize(invite);
    if(quality!=="desktop"&&quality!=="mobile")throw new RoomError(400,"Qualidade inválida.");
    if(!cache.has(quality))cache.set(quality,download(manifest[quality]).catch(e=>{cache.delete(quality);throw e instanceof RoomError?e:new RoomError(503,"Modelo privado indisponível.");}));
    return await cache.get(quality);
  }};
}
