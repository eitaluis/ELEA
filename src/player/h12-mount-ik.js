// H12 mount assistance candidate: real named joints, four planted contact chains.
// Diagnostic only. No source GLB edits, no scale changes, no rider attachment.
import {validateAssistSamples} from "../core/mount-sequence.js?v=h12-assist-private-qa-v1-20261202";
const PREFIXES=["L_FrontLeg","R_FrontLeg","L_RearLeg","R_RearLeg"];
export function solveH12MountAssist(T,root,visual,{side="left",drop=1,lean=7,pitch=2,deep=false,neckBias=0}={}){
 if(!["left","right"].includes(side)||![drop,lean,pitch].every(Number.isFinite)||drop<.25||drop>(deep?2.4:1.6)||lean<3||lean>12||pitch<0||pitch>(deep?18:5)||!Number.isFinite(neckBias)||Math.abs(neckBias)>16)throw Error("Invalid assist request");
 const byName=new Map(),dups=new Set();visual.traverse(b=>{if(!b.isBone)return;if(byName.has(b.name))dups.add(b.name);byName.set(b.name,b);});
 const get=n=>{const b=byName.get(n);if(!b||dups.has(n))throw Error("Missing or ambiguous H12 joint "+n);return b;};
 if(byName.size!==350)throw Error("H12 rig required");
 const pelvis=get("Pelvis1"),seat=get("Spine3"),legs=PREFIXES.map(p=>Array.from({length:4},(_,i)=>get(p+(i+1))));
 for(const leg of legs)for(let i=1;i<4;i++)if(leg[i].parent!==leg[i-1])throw Error("H12 leg chain differs");
 const neck=deep?Array.from({length:7},(_,i)=>get("Neck"+(i+1))):[],head=deep?get("Head1"):null;
 if(deep){const chain=[seat,...neck,head];for(let i=1;i<chain.length;i++)if(chain[i].parent!==chain[i-1])throw Error("Unexpected neck hierarchy");}
 const edits=[pelvis,...legs.flat(),...neck,...(head?[head]:[])],base=edits.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
 const rootQ=root.getWorldQuaternion(new T.Quaternion()),rootInv=rootQ.clone().invert();
 const rootPoint=b=>root.worldToLocal(b.getWorldPosition(new T.Vector3()));
 const worldQ=b=>b.getWorldQuaternion(new T.Quaternion());
 const setWorldQ=(b,q)=>{b.quaternion.copy(worldQ(b.parent).invert().multiply(q)).normalize();b.updateWorldMatrix(true,true);};
 const setWorldP=(b,p)=>{b.position.copy(b.parent.worldToLocal(p.clone()));b.updateWorldMatrix(true,true);};
 const restore=()=>{for(const e of base){e.b.position.copy(e.p);e.b.quaternion.copy(e.q);e.b.scale.copy(e.s);}root.updateWorldMatrix(true,true);};
 root.updateWorldMatrix(true,true);
 const seatUp=new T.Vector3(0,1,0).applyQuaternion(rootQ).applyQuaternion(worldQ(seat).invert());
 const pelvisP=pelvis.getWorldPosition(new T.Vector3()),pelvisQ=worldQ(pelvis);
 const footGoals=legs.map(l=>({p:l[3].getWorldPosition(new T.Vector3()),q:worldQ(l[3])}));
 const toRad=Math.PI/180,headRest=head?worldQ(head):null;
 function applyPose(t){
  restore();
  const localTilt=new T.Quaternion().setFromEuler(new T.Euler((side==="left"?-1:1)*lean*t*toRad,0,-pitch*t*toRad,"XYZ"));
  const delta=rootQ.clone().multiply(localTilt).multiply(rootInv);
  setWorldP(pelvis,pelvisP.clone().add(new T.Vector3(0,-drop*t,0).applyQuaternion(rootQ)));
  setWorldQ(pelvis,delta.multiply(pelvisQ));
  if(deep&&t>0){
   const angles=[-30,-29,-26,-22,-17,-12,-6],yaw=(side==="left"?-1:1)*8*toRad;
   for(let k=0;k<neck.length;k++){const b=neck[k],child=neck[k+1]||head,axis=child.getWorldPosition(new T.Vector3()).sub(b.getWorldPosition(new T.Vector3())).normalize(),a=(angles[k]+neckBias)*toRad,target=new T.Vector3(Math.cos(a)*Math.cos(yaw),Math.sin(a),Math.cos(a)*Math.sin(yaw)).applyQuaternion(rootQ);const delta=new T.Quaternion().setFromUnitVectors(axis,target);const step=new T.Quaternion().identity().slerp(delta,t);setWorldQ(b,step.multiply(worldQ(b)));}
   const headDelta=rootQ.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0,-yaw*.65,-4*toRad,"XYZ"))).multiply(rootInv);setWorldQ(head,worldQ(head).slerp(headDelta.multiply(headRest),t));
  }
  for(let k=0;k<legs.length;k++){
   const leg=legs[k],goal=footGoals[k];
   for(let iter=0;iter<100;iter++){
    if(leg[3].getWorldPosition(new T.Vector3()).distanceTo(goal.p)<.004)break;
    for(let j=2;j>=0;j--){
     const bone=leg[j],p=bone.getWorldPosition(new T.Vector3()),a=leg[3].getWorldPosition(new T.Vector3()).sub(p),b=goal.p.clone().sub(p);
     if(a.lengthSq()<1e-8||b.lengthSq()<1e-8)continue;
     const q=new T.Quaternion().setFromUnitVectors(a.normalize(),b.normalize());
     const step=new T.Quaternion().identity().slerp(q,Math.min(1,.20/Math.max(q.angleTo(new T.Quaternion()),1e-6)));
     setWorldQ(bone,step.multiply(worldQ(bone)));
     const ref=base.find(e=>e.b===bone).q,d=ref.angleTo(bone.quaternion),limit=65*toRad;
     if(d>limit){bone.quaternion.copy(ref.clone().slerp(bone.quaternion,limit/d));bone.updateWorldMatrix(true,true);}
    }
   }
   setWorldQ(leg[3],goal.q);
   if(leg[3].getWorldPosition(new T.Vector3()).distanceTo(goal.p)>.025)throw Error("Four-paw IK did not converge");
  }
 }
 // Real skinned ground contact candidates, one lowest dominant foot vertex per chain.
 const footSets=legs.map(l=>{const s=new Set();l[3].traverse(b=>{if(b.isBone)s.add(b);});return s;});
 const contacts=footSets.map(()=>null),v=new T.Vector3();
 root.updateWorldMatrix(true,true);
 visual.traverse(mesh=>{
  const g=mesh.geometry,si=g?.attributes.skinIndex,sw=g?.attributes.skinWeight,p=g?.attributes.position;
  if(!mesh.isSkinnedMesh||!si||!sw||!p)return;
  for(let i=0;i<p.count;i++){
   let best=-1,w=-1;for(let j=0;j<4;j++){const a=sw.getComponent?sw.getComponent(i,j):[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)][j];if(a>w){w=a;best=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)][j];}}
   const k=footSets.findIndex(s=>s.has(mesh.skeleton.bones[best]));if(k<0)continue;
   mesh.getVertexPosition(i,v);root.worldToLocal(mesh.localToWorld(v));
   if(!contacts[k]||v.y<contacts[k].y)contacts[k]={mesh,index:i,y:v.y};
  }
 });
 if(contacts.some(c=>!c))throw Error("Missing real skin contact");
 const skinPoints=()=>contacts.map(({mesh,index})=>{const v=new T.Vector3();mesh.getVertexPosition(index,v);return root.worldToLocal(mesh.localToWorld(v));});
 const skinMeshes=[];
 if(deep)visual.traverse(mesh=>{const p=mesh.geometry?.attributes.position,si=mesh.geometry?.attributes.skinIndex,sw=mesh.geometry?.attributes.skinWeight;if(!mesh.isMesh||!p)return;const kinds=new Uint8Array(p.count);for(let i=0;i<p.count;i++){if(!mesh.isSkinnedMesh||!si||!sw)continue;const weights=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)],ids=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],name=mesh.skeleton.bones[ids[weights.indexOf(Math.max(...weights))]]?.name||"";kinds[i]=/^Spine[123]$/.test(name)?1:/^(Head|Jaw)/.test(name)?2:/Wing/i.test(name)?3:/^Neck/.test(name)?4:0;}skinMeshes.push({mesh,kinds,count:p.count});});
 function surfaceBounds(){const result={all:Infinity,chest:Infinity,head:Infinity,wings:Infinity,neck:Infinity};const inv=root.matrixWorld.clone().invert(),v=new T.Vector3(),names=["all","chest","head","wings","neck"];for(const {mesh,kinds,count} of skinMeshes){const mat=inv.clone().multiply(mesh.matrixWorld);for(let i=0;i<count;i++){mesh.getVertexPosition(i,v).applyMatrix4(mat);if(!Number.isFinite(v.y))throw Error("Invalid skinned vertex");result.all=Math.min(result.all,v.y);if(kinds[i])result[names[kinds[i]]]=Math.min(result[names[kinds[i]]],v.y);}}return result;}
 const initialSurface=deep?surfaceBounds():null;let finalSurface=null,lowestSurface=Infinity,lowestChest=Infinity,lowestHead=Infinity,lowestWing=Infinity,lowestNeck=Infinity;
 const frames=[],samples=[],skinBase=skinPoints().map(p=>p.clone());
 const sample=()=>({seat:rootPoint(seat).toArray(),up:seatUp.clone().applyQuaternion(worldQ(seat)).applyQuaternion(rootInv).normalize().toArray(),paws:legs.map(l=>rootPoint(l[3]).toArray())});
 let maxSkinSlide=0,maxSkinLift=0,minSkinY=Infinity,maxAngle=0;
 try{
  for(let i=0;i<=24;i++){
   applyPose(i/24);frames.push(base.map(e=>({p:e.b.position.clone(),q:e.b.quaternion.clone()})));samples.push(sample());
  }
  function applyFrame(t){
   const n=Math.max(0,Math.min(24,t*24)),i=Math.floor(n),j=Math.min(24,i+1),a=n-i;
   base.forEach((e,k)=>{e.b.position.copy(frames[i][k].p).lerp(frames[j][k].p,a);e.b.quaternion.copy(frames[i][k].q).slerp(frames[j][k].q,a);});root.updateWorldMatrix(true,true);
  }
  // Check inter-frame skin contact, not just endpoint bone origins.
  const interpolated=[];
  for(let i=0;i<=48;i++){
   applyFrame(i/48);interpolated.push(sample());
   if(deep){const b=surfaceBounds();lowestSurface=Math.min(lowestSurface,b.all);lowestChest=Math.min(lowestChest,b.chest);lowestHead=Math.min(lowestHead,b.head);lowestWing=Math.min(lowestWing,b.wings);lowestNeck=Math.min(lowestNeck,b.neck);if(i===48)finalSurface=b;}
   skinPoints().forEach((p,k)=>{const q=skinBase[k];maxSkinSlide=Math.max(maxSkinSlide,Math.hypot(p.x-q.x,p.z-q.z));maxSkinLift=Math.max(maxSkinLift,Math.abs(p.y-q.y));minSkinY=Math.min(minSkinY,p.y);});
   for(const e of base){maxAngle=Math.max(maxAngle,e.q.angleTo(e.b.quaternion)/toRad);if(e.s.distanceTo(e.b.scale)>1e-8)throw Error("Scale changed");}
  }
  const report=validateAssistSamples(interpolated,side);
  Object.assign(report,{skinSlide:maxSkinSlide,skinLift:maxSkinLift,minSkinY,maxJointAngle:maxAngle,samples:49,contactType:"four dominant foot skin vertices",seatType:"Spine3 reference only; not saddle fit",releaseAllowed:false});
  report.ok=report.ok&&maxSkinSlide<=.25&&maxSkinLift<=.12&&minSkinY>=-.12;
  if(deep){const baseOk=report.drop>=.25&&report.drop<=4&&report.lean>=3&&report.lean<=15&&report.pawSlide<=.25&&report.pawLift<=.12&&interpolated.every(s=>s.up[1]>.8);const clear=Number.isFinite(lowestSurface)&&lowestSurface>=-.06&&[lowestChest,lowestHead,lowestWing,lowestNeck].every(x=>Number.isFinite(x)&&x>=-.04);const low=finalSurface.chest<=.8&&finalSurface.head<=1.1;report.ok=baseOk&&clear&&low&&maxSkinSlide<=.25&&maxSkinLift<=.12&&maxAngle<=95;Object.assign(report,{deep:true,initialSurface,finalSurface,lowestSurface,lowestChest,lowestHead,lowestWing,lowestNeck,fullSkinSamples:49,clearancePass:clear,lowPosePass:low});}
  if(!report.ok)report.reason="body or skin contacts outside QA limits";else report.reason=null;
  return {report,apply(t){if(!report.ok)throw Error("Unvalidated pose");applyFrame(t);},restore};
 }finally{restore();}
}

export function createCalibratedAssistPreview(T,root,visual,side="left",deep=false){
 const fit=solveH12MountAssist(T,root,visual,deep?{side,drop:1.3,lean:7,pitch:12,deep:true,neckBias:5}:{side,drop:1,lean:7,pitch:2});
 const duration=deep?2.8:1.4;
 if(!fit.report.ok){fit.restore();return {report:fit.report};}
 let time=0,state="lowering",disposed=false;
 return {report:fit.report,active:()=>!disposed&&state!=="done",
  raise(){if(disposed||state!=="held")return false;time=0;state="raising";return true;},
  update(dt){if(disposed||state==="done")return;time=Math.min(duration,time+Math.max(0,Math.min(.1,Number(dt)||0)));const p=time/duration,e=p*p*(3-2*p);fit.apply(state==="raising"?1-e:state==="held"?1:e);if(time>=duration){if(state==="lowering")state="held";else if(state==="raising"){fit.restore();state="done";}}},
  snapshot:()=>({state,side,deep,duration,report:fit.report,qaOnly:true,releaseAllowed:false}),dispose(){if(disposed)return;disposed=true;fit.restore();}
 };
}
