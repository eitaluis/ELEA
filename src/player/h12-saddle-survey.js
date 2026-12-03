// Diagnostic surface survey. Keep actual skin intersections; do not bridge missing geometry.
export function surveyH12Saddle(T,root,visual,{rider=null}={}){
 root.updateWorldMatrix(true,true);
 const body=/^(Spine[123]|Neck[1-7]|Pelvis1|Head1|Jaw1)$/;
 const tris=[],hit=new T.Vector3(),bary=new T.Vector3();
 const counts={skinTriangles:0,bodyCandidates:0};
 visual.traverse(mesh=>{
  const g=mesh.geometry,p=g?.attributes.position,si=g?.attributes.skinIndex,sw=g?.attributes.skinWeight;if(!mesh.isSkinnedMesh||!p||!si||!sw)return;
  const points=[],weights=[],matrix=root.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  for(let i=0;i<p.count;i++){
   const ids=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],ws=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)];let w=0;
   for(let k=0;k<4;k++)if(body.test(mesh.skeleton.bones[ids[k]]?.name||""))w+=ws[k];
   points.push(mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(matrix));weights.push(w);
  }
  const n=g.index?.count??p.count;for(let k=0;k<n;k+=3){const ids=[k,k+1,k+2].map(x=>g.index?g.index.getX(x):x),w=ids.map(i=>weights[i]);counts.skinTriangles++;if(Math.max(...w)<.35)continue;const v=ids.map(i=>points[i]);tris.push({v,w});counts.bodyCandidates++;}
 });
 const bone=name=>{const b=visual.getObjectByName(name);if(!b?.isBone)throw Error("Missing "+name);return root.worldToLocal(b.getWorldPosition(new T.Vector3()));};
 function cast(center,dir,minWeight=.45){
  const ray=new T.Ray(center,dir),candidates=[];
  for(const {v,w} of tris){if(!ray.intersectTriangle(v[0],v[1],v[2],false,hit))continue;const d=hit.distanceTo(center);if(d<.02||d>3.5)continue;T.Triangle.getBarycoord(hit,...v,bary);const weight=bary.x*w[0]+bary.y*w[1]+bary.z*w[2];if(weight<minWeight)continue;const normal=new T.Triangle(...v).getNormal(new T.Vector3());if(normal.dot(dir)<0)normal.negate();candidates.push({p:hit.clone(),normal,d,weight});}
  candidates.sort((a,b)=>a.d-b.d);
  // Select nearest outward-facing body hit; log competing layers rather than blindly using distant spines or head.
  const first=candidates[0];if(!first)return null;
  const layers=candidates.filter((c,i)=>i===0||c.d-candidates[i-1].d>.03).length;
  return {...first,layers};
 }
 const spine=bone("Spine3"),neck=bone("Neck1"),axis=neck.clone().sub(spine).normalize(),up=new T.Vector3(0,1,0).addScaledVector(axis,-axis.y).normalize(),right=axis.clone().cross(up).normalize();
 const rows=[],sections=[];
 for(let i=0;i<=12;i++){
  const t=.1+.8*i/12,center=spine.clone().lerp(neck,t),row=[];
  for(let j=0;j<=12;j++){const a=(-75+150*j/12)*Math.PI/180,dir=up.clone().multiplyScalar(Math.cos(a)).addScaledVector(right,Math.sin(a));row.push(cast(center,dir));}
  rows.push(row);const top=row[6],l=cast(center,right.clone().negate()),r=cast(center,right);
  sections.push({t,topY:top?.p.y??null,width:l&&r?l.p.distanceTo(r.p):null,topArc:row.every(Boolean)?row.slice(1).reduce((a,p,i)=>a+p.p.distanceTo(row[i].p),0):null});
 }
 const valid=rows.flat().filter(Boolean),total=169,mid=sections[6];
 const approaches=[];
 // Scan both sides of the real neck, not just the upper centerline. A low hit is not yet a grip.
 const chain=Array.from({length:7},(_,i)=>bone("Neck"+(i+1)));
 for(let i=0;i<chain.length-1;i++){
  const axis=chain[i+1].clone().sub(chain[i]).normalize(),up=new T.Vector3(0,1,0).addScaledVector(axis,-axis.y).normalize(),right=axis.clone().cross(up).normalize();
  for(let j=0;j<5;j++){const center=chain[i].clone().lerp(chain[i+1],j/5);const row={station:i+j/5,top:cast(center,up),left:cast(center,right.clone().negate()),right:cast(center,right)};approaches.push(row);}
 }
 function path(side){
  const hits=approaches.map(r=>r[side]),valid=hits.filter(Boolean),height=valid.map(v=>v.p.y);let maxGap=0,span=0;
  for(let i=1;i<hits.length;i++)if(hits[i]&&hits[i-1]){const d=hits[i].p.distanceTo(hits[i-1].p);maxGap=Math.max(maxGap,d);span+=d;}
  return {valid:valid.length,total:hits.length,minY:height.length?Math.min(...height):null,maxY:height.length?Math.max(...height):null,maxConsecutiveGap:maxGap,sampledLength:span,missing:hits.length-valid.length,reachableFromGround:false,contactVerified:false};
 }
 // A narrow central panel can be measured separately from the outer straps.
 const central=rows.flatMap(row=>row.slice(3,10)),centralValid=central.filter(Boolean);
 // Candidate straddle fit: use the upper flanks, not the full barrel width. All points are actual ray hits.
 const seatCandidates=[];
 if(rider){
  const validRider=["hipWidth","legLeft","legRight","armLeft","armRight","shoulderHeight","height"].every(k=>Number.isFinite(rider[k])&&rider[k]>0);
  if(!validRider)throw Error("Missing measured rider dimensions");
  for(let i=2;i<=10;i++){
   const row=rows[i],top=row[6];if(!top)continue;
   for(const elevation of [.13,.20,.27]){
    const hips=top.p.clone().addScaledVector(up,elevation);
    const leftHip=hips.clone().addScaledVector(right,-rider.hipWidth/2),rightHip=hips.clone().addScaledVector(right,rider.hipWidth/2);
    for(let j=1;j<=5;j++){
     const left=row[6-j],r=row[6+j];if(!left||!r||left.layers!==1||r.layers!==1)continue;
     const leftAnkle=left.p.clone().addScaledVector(left.normal,.09),rightAnkle=r.p.clone().addScaledVector(r.normal,.09);
     const lengths=[leftHip.distanceTo(leftAnkle),rightHip.distanceTo(rightAnkle)],vertical=[hips.clone().sub(leftAnkle).dot(up),hips.clone().sub(rightAnkle).dot(up)];
     const ratios=[lengths[0]/rider.legLeft,lengths[1]/rider.legRight];
     // No straight-leg stretch; require both feet below hips and opposite sides.
     if(ratios.some(x=>x<.40||x>.90)||vertical.some(x=>x<.12)||leftAnkle.clone().sub(hips).dot(right)>=-.12||rightAnkle.clone().sub(hips).dot(right)<=.12)continue;
     const width=leftAnkle.distanceTo(rightAnkle),score=Math.abs(ratios[0]-.72)+Math.abs(ratios[1]-.72)+Math.abs(i-6)*.04;
     seatCandidates.push({station:i,offsetIndex:j,hipHeight:hips.y,footSpan:width,legRatios:ratios,vertical,score});
    }
   }
  }
  seatCandidates.sort((a,b)=>a.score-b.score);
 }
 const finiteRange=(xs)=>{const v=xs.filter(Number.isFinite);return v.length?[Math.min(...v),Math.max(...v)]:null;};
 return {surfaceSamples:total,validSurfaceSamples:valid.length,complete:valid.length===total,centralPanel:{valid:centralValid.length,total:central.length,complete:centralValid.length===central.length,multiLayer:centralValid.filter(h=>h.layers>1).length},...counts,ambiguousSamples:valid.filter(h=>h.layers>1).length,missingByRow:rows.map(r=>r.filter(v=>!v).length),saddleStation:{topHeight:mid.topY,bodyWidth:mid.width,upperArc:mid.topArc},range:{width:finiteRange(sections.map(s=>s.width)),top:finiteRange(sections.map(s=>s.topY))},approach:{top:path("top"),left:path("left"),right:path("right")},riderReach:rider?{candidateCount:seatCandidates.length,best:seatCandidates[0]||null,groundHandReachEstimate:rider.shoulderHeight+Math.min(rider.armLeft,rider.armRight),measuredRider:rider,ikVerified:false,collisionVerified:false}:null,releaseAllowed:false};
}
