import assert from "node:assert/strict";
import {roadX,walkHeightAt} from "../elea/modules/topography-ristvak-v1.js";
import {therinsfordBuildings,clearOfBuildings,therinsfordRoutes,haberthHorseCandidates,craftWallPlan,buildTherinsford} from "../elea/modules/therinsford-blockout.js";
const buildings=therinsfordBuildings(roadX),homes=buildings.filter(b=>b.kind==="home");
let families={A:0,B:0,C:0},reachable=0,visited=0,routes=0,openings=0;
for(const h of homes){
 families[h.residence.family]++;
 const step=.20,key=(a,b)=>a+","+b,queue=[[Math.round(h.side*(h.w/2+1)/step),0]],seen=new Set(),free=[];
 for(let i=0;i<queue.length;i++){
  const [a,b]=queue[i],k=key(a,b);if(seen.has(k))continue;seen.add(k);
  const x=h.x+a*step,z=h.z+b*step;
  if(Math.abs(x-h.x)>h.w/2+1.4||Math.abs(z-h.z)>h.d/2-.25||!clearOfBuildings(buildings,x,z,.34))continue;
  visited++;if(Math.abs(x-h.x)<h.w/2-.34&&Math.abs(z-h.z)<h.d/2-.34)free.push([x,z]);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(!seen.has(key(a+dx,b+dz)))queue.push([a+dx,b+dz]);
 }
 for(const f of h.furniture.filter(v=>!v.id.startsWith("partition"))){
  assert(free.some(([x,z])=>Math.hypot(Math.max(Math.abs(x-h.x-f.a)-f.w/2,0),Math.max(Math.abs(z-h.z-f.b)-f.d/2,0))<.8),h.id+" "+f.id);reachable++;
 }
 const wall=craftWallPlan(h);openings+=2*wall.openings.length;
 const area=wall.segments.reduce((n,v)=>n+v.w*v.h,0)+wall.openings.reduce((n,v)=>n+v.w*(v.top-v.sill),0);
 assert(Math.abs(area-h.w*h.ceiling)<1e-6);
 assert(wall.segments.every(s=>s.w>0&&s.h>0));
}
assert(families.A===6&&families.B===5&&families.C===3);
for(const [actors,radius,step] of [[therinsfordRoutes(roadX),.34,.10],[haberthHorseCandidates(roadX),.85,.05]])for(const a of actors)for(let i=0;i<a.route.length;i++){
 const p=a.route[i].position,q=a.route[(i+1)%a.route.length].position,n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[2]-p[2])/step));
 for(let j=0;j<=n;j++){assert(clearOfBuildings(buildings,p[0]+(q[0]-p[0])*j/n,p[2]+(q[2]-p[2])*j/n,a.radius??radius),a.id);routes++;}
}
let meshes=0,disposals=0;class V{constructor(x=0,y=0,z=0){this.set(x,y,z)}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}length(){return Math.hypot(this.x,this.y,this.z)}normalize(){const l=this.length();return this.set(this.x/l,this.y/l,this.z/l)}}
class G{constructor(){this.children=[];this.position=new V();this.rotation={x:0,y:0,z:0};this.quaternion={setFromUnitVectors(){}}}add(x){this.children.push(x)}remove(x){this.children=this.children.filter(y=>y!==x)}clear(){this.children=[]}}
class Geo{constructor(...args){assert(!args.some(x=>typeof x==="number"&&(!Number.isFinite(x)||x<=0)));}setAttribute(){return this}computeVertexNormals(){}dispose(){disposals++}}
class Mesh extends G{constructor(g,m){super();this.geometry=g;this.material=m;meshes++}}
const T={Group:G,Vector3:V,BoxGeometry:Geo,CylinderGeometry:Geo,BufferGeometry:Geo,Float32BufferAttribute:class{},Mesh},root=new G(),M=new Proxy({},{get:(_,x)=>String(x)});
const b=buildTherinsford(T,root,M,walkHeightAt,roadX,()=>{},null);
assert(b.interiorZones.length===17);assert(b.testDestinations.map(x=>x.key).join(",")==="19,20,21");
const doors=b.interactables.filter(x=>x.action==="door.open");assert(doors.length===14);
for(const d of doors){assert(d.setOpen(true));assert(!d.setOpen(true));}
b.update(1,{player:{root:{position:{x:-150,z:26900}}}});
assert(b.colliders.filter(c=>c.id.endsWith("-door-collider")).every(c=>!c.active));
b.dispose();assert(meshes===disposals&&root.children.length===0);
console.log(JSON.stringify({families,reachable,visited,routes,openings,meshes,disposals,doors:doors.length}));
