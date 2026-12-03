// H12 pilot: derive the anchor from authorized skinned geometry, not a baked profile.
export function projectedSeatHit(a,b,c,x,z,minY,weights){
 const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z,det=dx*ez-dz*ex;
 if(!Number.isFinite(det)||Math.abs(det)<1e-9)return null;
 const px=x-a.x,pz=z-a.z,u=(px*ez-pz*ex)/det,v=(dx*pz-dz*px)/det,w=1-u-v;
 if(Math.min(u,v,w)<-1e-6)return null;
 const y=w*a.y+u*b.y+v*c.y,weight=w*weights[0]+u*weights[1]+v*weights[2];
 return Number.isFinite(y)&&y>minY+.05&&y<minY+4&&weight>=.7?{y,weight,bary:[w,u,v]}:null;
}
export function createH12SeatPilot(T,root,visual){
 const bones=[];visual.traverse(o=>{if(o.isBone&&o.name==="Spine3")bones.push(o);});
 if(bones.length!==1)return null;
 root.updateWorldMatrix(true,true);root.updateMatrixWorld(true);
 const inv=root.matrixWorld.clone().invert(),o=bones[0].getWorldPosition(new T.Vector3()).applyMatrix4(inv);
 const samples=[[0,0],[.2,0],[-.2,0],[0,.2],[0,-.2],[.2,.2],[-.2,.2],[.2,-.2],[-.2,-.2]].map(([dx,dz])=>({x:o.x+dx,z:o.z+dz,hits:[]}));
 visual.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const g=mesh.geometry,pa=g?.attributes.position,si=g?.attributes.skinIndex,sw=g?.attributes.skinWeight;
  if(!pa||!si||!sw||!mesh.skeleton)return;
  const weight=new Float32Array(pa.count),positions=new Map(),matrix=inv.clone().multiply(mesh.matrixWorld);
  const spine=new Set(mesh.skeleton.bones.map((b,i)=>/^Spine[123]$/.test(b.name)?i:-1).filter(i=>i>=0));
  if(!spine.size)return;
  for(let i=0;i<pa.count;i++){const ids=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],ws=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)];for(let k=0;k<4;k++)if(spine.has(ids[k]))weight[i]+=ws[k];}
  const point=i=>{let p=positions.get(i);if(!p){p=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(matrix);positions.set(i,p);}return p;};
  const idx=g.index,count=idx?idx.count:pa.count;
  for(let i=0;i+2<count;i+=3){const ids=idx?[idx.getX(i),idx.getX(i+1),idx.getX(i+2)]:[i,i+1,i+2];const ws=ids.map(k=>weight[k]);if(Math.max(...ws)<.7)continue;const points=ids.map(point);for(const sample of samples){const hit=projectedSeatHit(...points,sample.x,sample.z,o.y,ws);if(hit)sample.hits.push({...hit,mesh,ids});}}
 });
 let h=null;for(const sample of samples){const hits=sample.hits;if(!hits.length)continue;hits.sort((a,b)=>b.y-a.y);if(hits.some(x=>Math.abs(x.y-hits[0].y)>.25))continue;h=hits[0];break;}if(!h)return null;
 const scratch=new T.Vector3(),out=new T.Vector3();
 return {point(target=new T.Vector3()){
  root.updateWorldMatrix(true,true);root.updateMatrixWorld(true);out.set(0,0,0);
  for(let i=0;i<3;i++){h.mesh.getVertexPosition(h.ids[i],scratch);scratch.applyMatrix4(h.mesh.matrixWorld);out.addScaledVector(scratch,h.bary[i]);}
  target.copy(out);target.y+=.08;return [target.x,target.y,target.z].every(Number.isFinite)?target:null;
 }};
}
