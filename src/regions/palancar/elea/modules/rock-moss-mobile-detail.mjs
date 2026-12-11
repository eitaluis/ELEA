// Technical distance detail for the approved Poly Haven Rock Moss Set 01.
// Donor: Kless Gyzen, CC0, Poly Haven /a/rock_moss_set_01. Only the index order
// changes for the far silhouettes; full original geometry and materials stay near.
const PACK_MAX=72_000, ERR_MAX=.0061, SIGNATURE=0x314c4b52;
export const ROCK_SOURCE={documentMd5:"75113cc1c21806cca5d8badad4737af7",bufferMd5:"207a51c9f56d34732e9814bbf9cc07b1"};
function indexSignature(index){let hash=2166136261;for(const n of index)hash=Math.imul(hash^n,16777619);return hash>>>0;}
export function detailPack(buffer,templates){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<8||buffer.byteLength>PACK_MAX)return null;
 const v=new DataView(buffer),parts=[];let offset=8;
 if(v.getUint32(0,true)!==SIGNATURE||v.getUint32(4,true)!==templates.length||templates.length!==6)return null;
 for(const part of templates){
  const reference=part.geometry.index?.array, count=part.geometry.attributes.position?.count;
  if(!reference||offset+20>v.byteLength||v.getUint32(offset,true)!==count||v.getUint32(offset+4,true)!==reference.length||v.getUint32(offset+8,true)!==indexSignature(reference))return null;
  const length=v.getUint32(offset+12,true),error=v.getFloat32(offset+16,true);offset+=20;
  if(!Number.isFinite(error)||!(error>0&&error<=ERR_MAX)||length<3||length>=reference.length||length%3||offset+length*2>v.byteLength)return null;
  const index=new Uint16Array(length);
  for(let i=0;i<length;i++){const n=v.getUint16(offset+i*2,true);if(n>=count)return null;index[i]=n;}
  offset+=length*2;parts.push({index,error});
 }
 return offset===v.byteLength?parts:null;
}
export function buildFarGeometry(T,reference,index){
 const geom=new T.BufferGeometry();
 for(const [name,attribute] of Object.entries(reference.attributes))geom.setAttribute(name,attribute);
 geom.setIndex(new T.BufferAttribute(index,1));
 geom.boundingBox=reference.boundingBox.clone();
 // Keep the original culling sphere even though the far index stream is smaller.
 if(!reference.boundingSphere)reference.computeBoundingSphere();
 geom.boundingSphere=reference.boundingSphere.clone();
 return geom;
}
export function useFarRock({distance,error,scale,focalPx,alreadyFar=false}){
 // Meshoptimizer's normalized error is a conservative design bound, not screen QA.
 // Keep source at arm's length; do not switch if the camera inputs are invalid.
 if(![distance,error,scale,focalPx].every(Number.isFinite)||distance<9||error<=0||scale<=0||focalPx<=0)return false;
 return error*scale*focalPx/Math.max(distance,1) < (alreadyFar?.44:.32);
}
export async function fetchRockDetail(){
 const controller=new AbortController(),t=setTimeout(()=>controller.abort(),3500);
 try{
  const response=await fetch(new URL("./rock-moss-mobile-lod.u16?v=poly-rock-detail-qa1",import.meta.url),{signal:controller.signal,cache:"force-cache"});
  return response.ok ? await response.arrayBuffer() : null;
 }catch{return null;}finally{clearTimeout(t);}
}
