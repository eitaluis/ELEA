// Osilon: scale and walking QA only. No canonical survey or approved architecture.
export const OSILON_BOUNDS=Object.freeze([960,-192,1344,192]);
export function createOsilonPlan(trail){
 const x=1248,z=trail(x),radius=64;
 const plots=[[-26,-27],[26,-27],[-26,27],[26,27]].map(([dx,dz],i)=>({id:"osilon-reservation-"+(i+1),x:x+dx,z:z+dz,width:10,depth:8,height:5}));
 const paths=[-1,1].map(sign=>[[x,z],[x,z+sign*44],[x-42,z+sign*44]]).concat([-1,1].map(sign=>[[x,z+sign*44],[x+42,z+sign*44]]));
 return {x,z,radius,plots,paths,excludeTree:(tx,tz,r)=>Math.hypot(tx-x,tz-z)<radius+4.3*r,
   gradeGround:(tx,tz,y)=>{const t=Math.max(0,Math.min(1,(radius+12-Math.hypot(tx-x,tz-z))/30));return y*(1-t*t*(3-2*t));}};
}
export function osilonPlotColliders(plan){return plan.plots.map(p=>({minX:p.x-p.width/2,maxX:p.x+p.width/2,minZ:p.z-p.depth/2,maxZ:p.z+p.depth/2}));}
export function buildOsilonQA(T,root,plan,heightAt){
 const group=new T.Group();group.name="Osilon · TEMPORARY occupancy volumes (not architecture)";
 const material=new T.MeshBasicMaterial({color:0xb5aa85,wireframe:true,transparent:true,opacity:.55,depthWrite:false});
 for(const p of plan.plots){const mesh=new T.Mesh(new T.BoxGeometry(p.width,p.height,p.depth),material);mesh.name=p.id+" · QA only";mesh.position.set(p.x,heightAt(p.x,p.z)+p.height/2,p.z);group.add(mesh);}
 root.add(group);return group;
}
