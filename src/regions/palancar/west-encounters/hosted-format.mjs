// Exact user-supplied V0.7 review assets. Only metadata, never model bytes.
export const LOCAL_MAGIC="ELEAPKM1";
export const LOCAL_PACK_BYTES=9346628;
export const LOCAL_REVIEW_SPECIES=Object.freeze([
 ["pikachu",2,.4,1.1,884976,"1a9ec775ec41f4f8972f1a22d83e88c064e04825f4011d8a617b43edfbfe1b36"],
 ["eevee",2,.3,1.25,3068856,"a9732982dc75f95ed121466dfa6553b0aabd956f22ee2ce91df9c465ca79876e"],
 ["bulbasaur",2,.7,.65,3126016,"fbc72593641a899cb727a52e3c586c1a80accbfd09f4e996db8cf7cbcc3f2be4"],
 ["bellsprout",3,.7,.5,521064,"028308440bba3ccc2f18858082b313f83b2fc263dca8fe12eea50c0ab6a589b9"],
 ["rowlet",2,.3,.8,802996,"d301f9c6ca7b6b9b6af11e5031993932779836cd256af289b72ce7720f172e03"],
 ["charmander",1,.6,.75,942712,"861924fe86af253749326bdf499767b159626c317e5f66902eea5638da1d9217"]
].map(([id,count,heightM,speed,bytes,sha256],i)=>Object.freeze({id,name:id[0].toUpperCase()+id.slice(1),group:i+1,count,heightM,speed,bytes,sha256,shortFlight:false,facingYaw:Math.PI,clips:Object.freeze({idle:"Idle",walk:"Walk"})})));
export function splitHostedReviewPack(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==LOCAL_PACK_BYTES)throw Error("Tamanho do pack hospedado inválido.");
 if(new TextDecoder().decode(buffer.slice(0,8))!==LOCAL_MAGIC)throw Error("Formato de pack local inválido.");
 let offset=8;const parts=[];
 for(const s of LOCAL_REVIEW_SPECIES){parts.push({species:s,bytes:buffer.slice(offset,offset+s.bytes)});offset+=s.bytes;}
 if(offset!==buffer.byteLength)throw Error("Tamanho de pack inválido.");
 return parts;
}
export async function verifyHostedReviewPack(buffer){
 const parts=splitHostedReviewPack(buffer);
 for(const {species:s,bytes} of parts){
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
  if(hash!==s.sha256)throw Error("Integridade do pack inválida: "+s.id);
  const v=new DataView(bytes);
  if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.byteLength||v.getUint32(16,true)!==0x4e4f534a)throw Error("GLB inválido");
  const length=v.getUint32(12,true);if(length+20>bytes.byteLength)throw Error("GLB truncado");
  const j=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+length)));
  if(!j.skins?.length||!j.meshes?.length||(j.images||[]).some(x=>x.uri&&!x.uri.startsWith("data:"))||(j.buffers||[]).some(x=>x.uri&&!x.uri.startsWith("data:")))throw Error("Modelo hospedado não autocontido");
  const names=new Set((j.animations||[]).map(a=>a.name));
  if(!names.has("Idle")||!names.has("Walk"))throw Error("Clipes de revisão ausentes");
 }
 return parts;
}

// The owner explicitly requested publication of this exact supplied pack.
// Publication intent is not a verified copyright license.
export const OWNER_REQUESTED_RELEASE="owner-requested-unverified-v07";
export function validateHostedRelease(release){
 if(release?.enabled!==true||release?.format!==LOCAL_MAGIC||release?.species?.length!==LOCAL_REVIEW_SPECIES.length)return null;
 const requested=release.status==="AWAITING_BINARY"&&release.publicationMode===OWNER_REQUESTED_RELEASE&&release.publicationRequestedByOwner===true;
 if(!requested&&release.status!=="READY")return null;
 const species=[];
 for(const s of LOCAL_REVIEW_SPECIES){
  const m=release.species.find(x=>x.id===s.id);
  if(!m||m.sha256!==s.sha256||m.bytes!==s.bytes||m.visualApproved!==true||typeof m.credit!=="string"||!m.credit.trim())throw Error("Release inválido: "+s.id);
  const cleared=m.rightsCleared===true&&typeof m.rightsEvidence==="string"&&!!m.rightsEvidence.trim();
  if(!cleared&&!(requested&&m.rightsStatus==="UNVERIFIED"))throw Error("Release sem comprovação: "+s.id);
  species.push({...s,credit:m.credit,candidate:{visualApproved:true,rightsCleared:cleared,binaryVerified:true,...(requested?{ownerRequestedPublication:true}:{} )}});
 }
 return {enabled:true,status:"READY",species,...(requested?{publicationMode:OWNER_REQUESTED_RELEASE,rightsStatus:"UNVERIFIED"}:{})};
}
