// Approved village placement. No timer ignition, no new NPC behavior.
export function planVillageLights({carvahall,therinsford,farm,roadX,riverX,riverHalfWidth,heightAt,colliders=[]}){
 const specs=[],rejected=[];
 const wall=(v,id,x,z,y,yaw)=>{if([x,y,z,yaw].every(Number.isFinite))specs.push({v,id,kind:"torch",position:[x,y,z],yaw});else rejected.push(id);};
 const clear=(x,z,r)=>Number.isFinite(heightAt(x,z))&&Math.abs(x-riverX(z))>riverHalfWidth(z)+r+1&&Math.abs(x-roadX(z))>3.3+r&&!colliders.some(b=>b.active!==false&&x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r)&&!specs.some(s=>s.kind!=="torch"&&Math.hypot(x-s.position[0],z-s.position[2])<2.6);
 const ground=(v,id,kind,x,z,away=1)=>{
  const r=kind==="brazier"?.55:.42;
  for(const [dx,dz] of [[0,0],[away*1.5,0],[away*3,0],[0,2],[0,-2],[away*3,3],[away*3,-3]]){
   const xx=x+dx,zz=z+dz;if(!clear(xx,zz,r))continue;
   const y=heightAt(xx,zz),ys=[[r,0],[-r,0],[0,r],[0,-r]].map(([a,b])=>heightAt(xx+a,zz+b));
   if(ys.some(n=>!Number.isFinite(n)||Math.abs(n-y)>.28))continue;
   specs.push({v,id,kind,position:[xx,y,zz],radius:r});return;
  }rejected.push(id);
 };
 for(const b of carvahall)wall("carvahall",b.id+"-rear-light",b.x+b.width*.42,b.z-b.depth/2-.20,heightAt(b.x,b.z)+1.65,Math.PI);
 for(const [i,z] of [-56,-39,-22,-4,16,32,49,66].entries()){const sign=i%2?1:-1;ground("carvahall","carvahall-road-lantern-"+i,"lantern",roadX(z)+sign*5.4,z,sign);}
 for(const [i,[x,z]] of [[-6,-31],[11,-12],[-6,23],[12,50]].entries())ground("carvahall","carvahall-brazier-"+i,"brazier",x,z,Math.sign(x-roadX(z))||1);
 for(const b of therinsford){if(b.kind==="stable")continue;wall("therinsford",b.id+"-entrance-light",b.x+b.side*(b.w/2+.13),b.z+(b.door+b.d)/4,b.floorY+1.65,b.side*Math.PI/2);}
 for(const [i,[offset,z]] of [[-5.4,26672],[-5.4,26748],[63,26830],[63,26882],[63,26917],[63,26966],[63,27018],[102,27097]].entries())ground("therinsford","therinsford-lantern-"+i,"lantern",roadX(z)-offset,z,offset<0?1:-1);
 for(const [i,[offset,z]] of [[55,26918],[70,26918],[60,27072],[48,27091]].entries())ground("therinsford","therinsford-brazier-"+i,"brazier",roadX(z)-offset,z,-1);
 const H=farm.house,B=farm.barn;
 for(const [i,sign] of [-1,1].entries())wall("garrow","garrow-house-light-"+i,H.x-H.w*.34,H.z+sign*(H.d/2+.13),heightAt(H.x,H.z)+1.55,sign===1?0:Math.PI);
 ground("garrow","garrow-path-lantern","lantern",H.x+9,H.z+4,1);ground("garrow","garrow-barn-lantern","lantern",B.x+B.w/2+3,B.z+4,1);
 return {specs,rejected};
}
export function createVillageLights(T,root,service,material,plan,{mobile=false}={}){
 const records=plan.specs.map(s=>({...s,state:"waiting",model:null,collider:s.kind==="torch"?null:{id:s.id+"-collision",minX:s.position[0]-s.radius,maxX:s.position[0]+s.radius,minZ:s.position[2]-s.radius,maxZ:s.position[2]+s.radius,minY:s.position[1],maxY:s.position[1]+(s.kind==="lantern"?2:1.35),active:false}}));
 let disposed=false,elapsed=1,pending=0,supportsDirty=true;
 const postGeo=new T.BoxGeometry(.18,1.38,.18),shelfGeo=new T.BoxGeometry(.52,.12,.52);
 const capacity=Math.max(1,records.filter(r=>r.kind==="lantern").length);
 const posts=new T.InstancedMesh(postGeo,material,capacity),shelves=new T.InstancedMesh(shelfGeo,material,capacity),matrix=new T.Matrix4();
 for(const [mesh,name] of [[posts,"Village lantern timber posts"],[shelves,"Village lantern timber shelves"]]){
  mesh.name=name;mesh.count=0;mesh.visible=false;mesh.receiveShadow=true;mesh.castShadow=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);
 }
 function syncSupports(){
  if(!supportsDirty||disposed)return;supportsDirty=false;let count=0;
  for(const r of records){if(r.kind!=="lantern"||!r.model)continue;const [x,y,z]=r.position;
   posts.setMatrixAt(count,matrix.makeTranslation(x,y+.69,z));shelves.setMatrixAt(count,matrix.makeTranslation(x,y+1.44,z));count++;
  }
  for(const mesh of [posts,shelves]){mesh.count=count;mesh.visible=count>0;mesh.instanceMatrix.needsUpdate=true;if(count){mesh.computeBoundingBox();mesh.computeBoundingSphere();}}
 }
 function remove(r){if(r.model){service.unregister(r.id);root.remove(r.model.root);r.model=null;}if(r.kind==="lantern")supportsDirty=true;if(r.collider)r.collider.active=false;}
 function start(r){r.state="loading";pending++;const [x,y,z]=r.position;
  const p=r.kind==="torch"?service.placeOnWall({id:r.id,parent:root,position:r.position,yaw:r.yaw,lit:true}):service.placeOutdoorSource({id:r.id,kind:r.kind,parent:root,position:[x,y+(r.kind==="lantern"?1.50:0),z]});
  Promise.resolve(p).then(model=>{
   if(!model)throw Error("fixture unavailable");
   if(disposed||!r.wanted){service.unregister(r.id);root.remove(model.root);r.state="waiting";return;}
   r.model=model;
   if(r.kind==="lantern"){supportsDirty=true;syncSupports();}
   if(r.collider)r.collider.active=true;r.state="registered";r.error=null;
  }).catch(e=>{if(!disposed){remove(r);r.state="failed";r.error=String(e.message||e);}}).finally(()=>{pending--;});
 }
 return {colliders:records.flatMap(r=>r.collider?[r.collider]:[]),update(dt,context){
  if(disposed||!service)return;syncSupports();elapsed+=Math.max(0,dt||0);if(elapsed<.3)return;elapsed=0;const p=context.player?.root?.position;if(!p)return;const radius=mobile?105:145;
  for(const r of records){const d=Math.hypot(p.x-r.position[0],p.z-r.position[2]);r.distance=d;r.wanted=d<radius+20;if(!r.wanted&&r.model){remove(r);r.state="waiting";}}
  syncSupports();
  for(const r of records.filter(r=>r.distance<radius&&r.state==="waiting").sort((a,b)=>a.distance-b.distance)){if(pending>=3)break;start(r);}
 },snapshot:()=>({planned:records.length,rejected:plan.rejected,byVillage:Object.fromEntries(["carvahall","therinsford","garrow"].map(v=>[v,records.filter(r=>r.v===v).length])),resident:records.filter(r=>r.model).length,supportInstances:posts.count,supportDrawCalls:posts.count?2:0,pending,fixtures:records.map(({id,v,kind,state,error,position})=>({id,v,kind,state,error,position}))}),dispose(){disposed=true;for(const r of records){r.wanted=false;remove(r);}root.remove(posts);root.remove(shelves);posts.dispose();shelves.dispose();postGeo.dispose();shelfGeo.dispose();}};
}
