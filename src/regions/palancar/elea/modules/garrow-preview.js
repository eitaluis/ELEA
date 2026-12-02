import {FARM} from "./rural-layout.js?v=palancar-topology-cache-v1-20261202";
// Optional engineering visualization only; not a final design, no collision or gameplay changes.
export function garrowScalePlan(){
 const [x,z]=FARM.house;
 return [
 {id:"house",x,z,w:9,d:7,height:2.65,roofRise:1.9},
 {id:"enclosed-porch",x:x+5.4,z,w:1.8,d:7,height:2.2,roofRise:0},
 {id:"barn",x:FARM.barn[0],z:FARM.barn[1],w:10,d:8,height:3,roofRise:2.2},
 {id:"well-reserve",x:x-7,z:z+12,w:2,d:2,height:1,roofRise:0}
 ];
}
export function createGarrowScalePreview(T,root,heightAt){
 const enabled=typeof location!=="undefined"&&new URLSearchParams(location.search).get("garrowBlockout")==="1";
 const plan=garrowScalePlan(),group=new T.Group(),geos=[],mat=new T.LineBasicMaterial({color:0xf1d486});
 group.name="TEMPORARY Garrow engineering scale preview — not final art";
 group.visible=false;root.add(group);
 if(enabled)for(const b of plan){
 const base=Math.max(...[-1,1].flatMap(i=>[-1,1].map(j=>heightAt(b.x+i*b.w/2,b.z+j*b.d/2))));
 const g0=new T.BoxGeometry(b.w,b.height,b.d),g=new T.EdgesGeometry(g0);g0.dispose();geos.push(g);
 const mesh=new T.LineSegments(g,mat);mesh.name="TEMPORARY "+b.id;mesh.position.set(b.x,base+b.height/2,b.z);group.add(mesh);
 // Temporary roof envelope, oriented along Z; actual pitch and eaves need approval.
 if(b.roofRise){const p=[],y=base+b.height,L=b.x-b.w/2,R=b.x+b.w/2,N=b.z-b.d/2,S=b.z+b.d/2;
 const point=(a,b)=>p.push(...a,...b);for(const zz of [N,S]){point([L,y,zz],[b.x,y+b.roofRise,zz]);point([b.x,y+b.roofRise,zz],[R,y,zz]);}
 point([b.x,y+b.roofRise,N],[b.x,y+b.roofRise,S]);
 const rg=new T.BufferGeometry();rg.setAttribute("position",new T.Float32BufferAttribute(p,3));geos.push(rg);group.add(new T.LineSegments(rg,mat));}
 }
 return {status:{enabled,temporary:true,plan},update(context={}){const p=context.player?.root?.position;group.visible=!!(enabled&&p&&Math.hypot(p.x-FARM.house[0],p.z-FARM.house[1])<450);},dispose(){root.remove(group);for(const g of geos)g.dispose();mat.dispose();}};
}
