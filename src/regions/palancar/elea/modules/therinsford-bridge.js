// Approved original timber-and-stone bridge direction; visual QA pending.
import {SOUTH} from "./south-palancar.js";
export function bridgeStructurePlan(roadX,heightAt,terrainHeight){
 const rail=[],piers=[],colliders=[];
 const point=(z,side)=>{const x=roadX(z)+side*(2.55+.15*Math.sin(z*.08)-.14);return [x,heightAt(x,z)+.10,z];};
 for(const side of [-1,1]){
  for(let z=SOUTH.bridgeStart;z<SOUTH.bridgeEnd;z+=1)rail.push({a:point(z,side),b:point(z+1,side)});
  // Short AABBs preserve the center of the diagonal crossing.
  for(let z=SOUTH.bridgeStart;z<SOUTH.bridgeEnd;z+=.25){
   const a=point(z,side),b=point(z+.25,side),pad=.11;
   colliders.push({id:"therinsford-bridge-rail-"+side+"-"+z,minX:Math.min(a[0],b[0])-pad,maxX:Math.max(a[0],b[0])+pad,minZ:a[2]-pad,maxZ:b[2]+pad,active:true});
  }
 }
 for(let z=SOUTH.bridgeStart+5;z<SOUTH.bridgeEnd;z+=10){
  const x=roadX(z),y=heightAt(x,z)+.1,bed=terrainHeight(x,z);
  if(y-bed>.35)piers.push({x,z,y,bed});
 }
 return {rail,piers,colliders};
}
export function buildBridgeStructure(T,root,M,roadX,heightAt,terrainHeight){
 const plan=bridgeStructurePlan(roadX,heightAt,terrainHeight),group=new T.Group(),meshes=[];
 group.name="Therinsford timber bridge — architecture QA pending";root.add(group);
 const wood=[],posts=[],stone=[];
 const beam=(a,b,w,h)=>{const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);wood.push({p:a.map((x,i)=>(x+b[i])/2),s:[w,h,v.length()+.025],q:new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),v.normalize())});};
 for(const [i,r] of plan.rail.entries()){
  const a=r.a,b=r.b,v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  wood.push({p:[(a[0]+b[0])/2,(a[1]+b[1])/2+1.05,(a[2]+b[2])/2],s:[.18,.20,v.length()+.02],q:new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),v.normalize())});
  beam([a[0],a[1]+.52,a[2]],[b[0],b[1]+.52,b[2]],.13,.15);
  beam([a[0],a[1]-.28,a[2]],[b[0],b[1]-.28,b[2]],.32,.42);
  if(i%3===0)posts.push({p:[a[0],a[1]+.5,a[2]],s:[.23,1.2,.23]});
 }
 for(let z=SOUTH.bridgeStart+1;z<SOUTH.bridgeEnd;z+=2){
  const x=roadX(z),w=2.55+.15*Math.sin(z*.08);
  beam([x-w,heightAt(x-w,z)-.30,z],[x+w,heightAt(x+w,z)-.30,z],.27,.36);
 }
 for(const p of plan.piers){
  const h=p.y-p.bed;
  stone.push({p:[p.x,p.bed+h*.5-.15,p.z],s:[4.55,h+.30,.95]});
  stone.push({p:[p.x,p.y-.54,p.z],s:[4.83,.40,1.18]});
  stone.push({p:[p.x,p.bed+.40,p.z],s:[4.85,.80,1.22]});
  wood.push({p:[p.x,p.y-.27,p.z],s:[5.15,.30,1.20]});
 }
 function batch(items,mat){
  if(!items.length)return;
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,items.length),o=new T.Object3D();
  for(const [i,v] of items.entries()){o.position.fromArray(v.p);o.scale.fromArray(v.s);o.quaternion.copy(v.q||new T.Quaternion());o.updateMatrix();mesh.setMatrixAt(i,o.matrix);}
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);meshes.push(mesh);
 }
 batch(wood,M.darkWood);batch(posts,M.wood);batch(stone,M.stone);
 return {colliders:plan.colliders,status:{state:"approved-original-timber-stone-first-pass-visual-qa-pending",railSegments:plan.rail.length,piers:plan.piers.length,woodInstances:wood.length,postInstances:posts.length,stoneInstances:stone.length},dispose(){root.remove(group);for(const mesh of meshes){mesh.dispose?.();mesh.geometry.dispose();}group.clear();}};
}
