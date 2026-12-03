// Private, read-only cross-section survey. No source geometry or fitted profile leaves this runner.
export function surveyH12Saddle(T,root,visual){
 root.updateWorldMatrix(true,true);
 const bodyNames=/^(Spine[123]|Neck[1-7]|Pelvis1|Head1)$/;
 const tris=[],v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3();
 visual.traverse(mesh=>{
  const g=mesh.geometry,p=g?.attributes.position,si=g?.attributes.skinIndex,sw=g?.attributes.skinWeight;
  if(!mesh.isSkinnedMesh||!p||!si||!sw)return;
  const pts=[],mask=[],m=root.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  for(let i=0;i<p.count;i++){
   let w=0;const ids=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],ws=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)];
   for(let k=0;k<4;k++)if(bodyNames.test(mesh.skeleton.bones[ids[k]]?.name||""))w+=ws[k];
   mask.push(w>=.65);pts.push(mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(m));
  }
  const n=g.index?.count??p.count;for(let k=0;k<n;k+=3){const ids=[k,k+1,k+2].map(x=>g.index?g.index.getX(x):x);if(ids.every(i=>mask[i]))tris.push(ids.map(i=>pts[i]));}
 });
 const bone=name=>{const b=visual.getObjectByName(name);if(!b?.isBone)throw Error("Missing "+name);return root.worldToLocal(b.getWorldPosition(new T.Vector3()));};
 const spine=bone("Spine3"),neck=bone("Neck1"),axis=neck.clone().sub(spine).normalize(),up=new T.Vector3(0,1,0).addScaledVector(axis,-axis.y).normalize(),right=axis.clone().cross(up).normalize();
 function cast(center,dir){
  const ray=new T.Ray(center,dir);let best=null,max=0;
  for(const t of tris){if(!ray.intersectTriangle(t[0],t[1],t[2],false,hit))continue;const d=hit.distanceTo(center);if(d>max&&d<=4){max=d;best=hit.clone();}}
  return best;
 }
 const rows=[],sections=[];
 for(let i=0;i<=12;i++){
  const t=.1+.8*i/12,center=spine.clone().lerp(neck,t),row=[];
  for(let j=0;j<=12;j++){const a=(-75+150*j/12)*Math.PI/180,dir=up.clone().multiplyScalar(Math.cos(a)).addScaledVector(right,Math.sin(a));row.push(cast(center,dir));}
  rows.push(row);
  const top=row[6],l=cast(center,right.clone().negate()),r=cast(center,right);
  sections.push({t,topY:top?.y??null,width:l&&r?l.distanceTo(r):null,topArc:row.every(Boolean)?row.slice(1).reduce((a,p,i)=>a+p.distanceTo(row[i]),0):null});
 }
 const valid=rows.flat().filter(Boolean).length,total=rows.length*rows[0].length;
 const mid=sections[6];
 const approach=[];
 // Sample the upper neck chain to identify a low-to-high access direction; this is not a walkable route.
 for(let i=7;i>=1;i--){const center=bone("Neck"+i),p=cast(center,new T.Vector3(0,1,0));approach.push({joint:"Neck"+i,height:p?.y??null});}
 return {surfaceSamples:total,validSurfaceSamples:valid,complete:valid===total,bodyTriangles:tris.length,saddleStation:{topHeight:mid.topY,bodyWidth:mid.width,upperArc:mid.topArc},range:{minWidth:Math.min(...sections.map(s=>s.width??Infinity)),maxWidth:Math.max(...sections.map(s=>s.width??-Infinity)),minTop:Math.min(...sections.map(s=>s.topY??Infinity)),maxTop:Math.max(...sections.map(s=>s.topY??-Infinity))},approach,releaseAllowed:false};
}
