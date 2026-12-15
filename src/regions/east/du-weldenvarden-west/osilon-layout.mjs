import {osilonTerraceTrees,osilonTerraceElevation} from "./osilon-terraces.mjs?v=1";
// Osilon: scale and walking QA only. No canonical survey or approved architecture.
export const OSILON_BOUNDS=Object.freeze([960,-192,1344,192]);
export function createOsilonPlan(trail){
 const x=1248,z=trail(x),radius=64;
 const plots=[[-26,-27],[26,-27],[-26,27],[26,27]].map(([dx,dz],i)=>({id:"osilon-reservation-"+(i+1),x:x+dx,z:z+dz,width:10,depth:8,height:5}));
 const paths=[-1,1].map(sign=>[[x,z],[x,z+sign*44],[x-42,z+sign*44]]).concat([-1,1].map(sign=>[[x,z+sign*44],[x+42,z+sign*44]]));
 return {x,z,radius,plots,paths,excludeTree:(tx,tz,r)=>Math.hypot(tx-x,tz-z)<radius+4.3*r||osilonTerraceTrees(tx-x,tz-z,r),
   gradeGround:(tx,tz,y)=>{const t=Math.max(0,Math.min(1,(radius+12-Math.hypot(tx-x,tz-z))/30));return osilonTerraceElevation(tx-x,tz-z,y*(1-t*t*(3-2*t)));}};
}
export function osilonPlotColliders(plan){return plan.plots.map(p=>({minX:p.x-p.width/2,maxX:p.x+p.width/2,minZ:p.z-p.depth/2,maxZ:p.z+p.depth/2}));}
export function buildOsilonQA(T,root,plan,heightAt){
 const group=new T.Group();group.name="Osilon · TEMPORARY occupancy volumes (not architecture)";
 const material=new T.MeshBasicMaterial({color:0xb5aa85,wireframe:true,transparent:true,opacity:.55,depthWrite:false});
 for(const p of plan.plots){const mesh=new T.Mesh(new T.BoxGeometry(p.width,p.height,p.depth),material);mesh.name=p.id+" · QA only";mesh.position.set(p.x,heightAt(p.x,p.z)+p.height/2,p.z);group.add(mesh);}
 root.add(group);return group;
}

// Two CLOSED technical envelope samples: scale/UV/material tests, not approved architecture.
// Keep all four occupancy boxes conservative; the other two plots remain wireframe.
export function buildOsilonMaterialStudy(T,root,plan,heightAt,materials){
 const group=new T.Group();group.name="Osilon · temporary material and scale studies (not donor models)";
 const mesh=(parent,geometry,material,y,name)=>{const m=new T.Mesh(geometry,material);m.position.y=y;m.name=name;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 for(let i=0;i<2;i++){
  const p=plan.plots[i],g=new T.Group(),floor=heightAt(p.x,p.z);
  g.name=p.id+" · closed envelope QA";g.position.set(p.x,floor-.05,p.z);
  // Hexagonal, two levels or one, preserving the reserved 10x8x5m envelope.
  const r=3.75,lower=i===0?2.5:2.9;
  mesh(g,new T.CylinderGeometry(r,r,lower,6),materials.wall,lower/2,"PBR wall test");
  if(i===0){mesh(g,new T.CylinderGeometry(2.6,2.6,1.3,6),materials.wall,lower+.65,"Upper wall test");mesh(g,new T.CylinderGeometry(.35,3.2,1.05,6),materials.roof,lower+1.3+.525,"Roof material test");}
  else mesh(g,new T.CylinderGeometry(.25,r+.12,1.6,6),materials.roof,lower+.8,"Roof material test");
  mesh(g,new T.CylinderGeometry(r+.08,r+.08,.22,6),materials.trim,lower-.11,"Moss material test");
  group.add(g);
 }
 root.add(group);return group;
}
