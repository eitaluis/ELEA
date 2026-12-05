// Exact surface anchor calibrated against the pinned BlackDragonV6 GLB (not H12).
// Vertex/triangle identity is part of the contract; never guess a replacement.
export const V6_SURFACE_SEAT=Object.freeze({mesh:"DragonMesh",triangle:18091,indices:Object.freeze([17295,20201,13860]),bary:Object.freeze([.5803732443311165,.26657607452604937,.15305068114283413]),groundTime:11,vertexCount:22080});
export function createBlackDragonSeatPilot(T,root,visual){
 const candidates=[];visual.traverse(o=>{if(o.isSkinnedMesh&&o.name===V6_SURFACE_SEAT.mesh)candidates.push(o);});
 if(candidates.length!==1)return null;
 const mesh=candidates[0],g=mesh.geometry,i=g?.index,c=V6_SURFACE_SEAT;
 if(!i||g?.attributes?.position?.count!==c.vertexCount||i.count<=c.triangle*3+2||c.indices.some((v,k)=>i.getX(c.triangle*3+k)!==v)||typeof mesh.getVertexPosition!=="function")return null;
 const scratch=new T.Vector3(),out=new T.Vector3(),local=new T.Vector3();
 function point(target=new T.Vector3()){
  root.updateWorldMatrix(true,true);root.updateMatrixWorld(true);out.set(0,0,0);
  for(let k=0;k<3;k++){mesh.getVertexPosition(c.indices[k],scratch);mesh.localToWorld(scratch);out.addScaledVector(scratch,c.bary[k]);}
  if(![out.x,out.y,out.z].every(Number.isFinite))return null;
  local.copy(out);root.worldToLocal(local);
  if(![local.x,local.y,local.z].every(Number.isFinite)||Math.hypot(local.x,local.z)>8||local.y<1||local.y>8)return null;
  return target.copy(out);
 }
 return {point,report(){const p=point();return {ok:false,anchorVerified:!!p,reason:p?"surface-anchor-only-rider-pose-not-validated":"surface-anchor-out-of-envelope",world:p?[p.x,p.y,p.z]:null,local:p?[local.x,local.y,local.z]:null,triangle:c.triangle,indices:[...c.indices],groundTime:c.groundTime,releaseAllowed:false};}};
}
