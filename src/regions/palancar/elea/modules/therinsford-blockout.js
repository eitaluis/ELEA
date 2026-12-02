import {createInteriorProps} from "./garrow-props.js";
// Technical blockout only. No final assets. All new dimensions and NPC counts are inferred.
import {therinsfordPlan} from "./therinsford-plan.js";
export function therinsfordBuildings(roadX){
 return therinsfordPlan(roadX).lots.map((lot,i)=>{
 const kind=lot.id.endsWith("-stable")?"stable":lot.id.endsWith("-mill")?"mill":lot.id.endsWith("-smith")?"smith":"home";
 const [x,z]=lot.position,w=lot.w,d=lot.depth,side=lot.offset<60?-1:1,door=kind==="stable"?3.6:kind==="home"?1.5:2;
 const ceiling=kind==="stable"?4.1:kind==="mill"?3.5:kind==="smith"?3.2:2.7;
 const solids=[],furniture=[];
 const add=(id,a,b,ww,dd)=>solids.push({id:lot.id+"-"+id,minX:x+a-ww/2,maxX:x+a+ww/2,minZ:z+b-dd/2,maxZ:z+b+dd/2,active:true});
 const prop=(id,a,b,ww,dd,hh,mat)=>{furniture.push({id,a,b,w:ww,d:dd,h:hh,mat});add(id,a,b,ww,dd);};
 add("back",-side*w/2,0,.24,d);for(const k of [-1,1]){add("side"+k,0,k*d/2,w,.24);add("entry"+k,side*w/2,k*(d+door)/4,.24,(d-door)/2);}
 if(kind==="stable"){
   for(const sign of [-1,1])for(let j=0;j<5;j++)prop("stall-"+sign+"-"+j,-w/2+2.1+j*3.0,sign*(d/2-2.5),.15,4.2,1.35,"wood");
   prop("tack-rack",-side*(w/2-.45),0,.50,3.8,1.65,"darkWood");
 }else if(kind==="mill"){
   prop("millstone",-side*(w/2-2.1),-d/2+2.15,2.15,2.15,.85,"stone");
   prop("grain-storage",-side*(w/2-1.5),d/2-1.3,1.6,1.4,.75,"plank");
   prop("bench",0,-d/2+.65,2.2,.85,.82,"darkWood");
 }else if(kind==="smith"){
   prop("hearth",-side*(w/2-1.3),-d/2+1.25,1.8,1.6,1.05,"stone");
   prop("anvil",0,-d/2+1.15,.9,.8,.9,"iron");
   prop("workbench",-side*(w/2-1.4),d/2-.8,1.8,.9,.82,"wood");
 }else{
   prop("bed",-side*(w/2-1.5),(i%2?1:-1)*(d/2-1.3),1.2,2.05,.52,"plank");
   prop("table",0,(i%2?-1:1)*(d/2-1.25),1.35,.8,.8,"wood");
   prop("hearth",-side*(w/2-.85),0,1.15,.95,1,"stone");
   prop("storage",side*(w/2-.9),(i%2?1:-1)*(d/2-.65),.85,.7,.72,"darkWood");
 }
 return {...lot,x,z,w,d,kind,side,door,ceiling,solids,furniture,entry:[x+side*(w/2+1.2),z]};
 });
}
export function clearOfBuildings(buildings,x,z,r=.34){return !buildings.some(b=>b.solids.some(c=>c.active&&x>c.minX-r&&x<c.maxX+r&&z>c.minZ-r&&z<c.maxZ+r));}
export function therinsfordRoutes(roadX){
 const site=therinsfordBuildings(roadX),at=(offset,z)=>[roadX(z)-offset,z];
 const node=([x,z,dwell,mode="idle"])=>({position:[x,0,z],terrain:true,dwell,mode});
 const work=(id,displayName,profession,lot,evidence)=>{
 const b=site.find(v=>v.id==="therinsford-"+lot);
 // Staging at the actual work furniture, not a point inside its collider.
 const f=b.furniture.find(p=>p.id===(lot==="mill"?"millstone":lot==="smith"?"anvil":"tack-rack"));
 const station=lot==="stable"?[b.x+f.a+b.side*1.2,b.z]:[b.x+f.a,b.z+f.b+f.d/2+.75];
 const turn=[station[0],b.z];
 return {id,displayName,profession,identityType:lot==="smith"?"anonymous":"named",zone:"therinsford",visualKey:"workerMale",visualStatus:"temporary-existing-generic-archetype",canonStatus:"occupation textual; routine inferred",evidence,speed:.60,scale:1,route:[[...b.entry,5],[b.x,b.z,1],[...turn,1],[...station,18,"work"],[...turn,1],[b.x,b.z,1]].map(node)};
 };
 const actors=[
 work("dempton","Dempton","Moleiro","mill","Eragon, A Name of Power: mill expansion, large millstones."),
 work("haberth","Haberth","Criador de cavalos","stable","Eragon, Therinsford: breeder, stable with two stall rows and tack."),
 work("therinsford-smith","Ferreiro","Ferreiro","smith","Eragon, A Name of Power: unnamed local smith.")
 ];
 for(let i=0;i<10;i++){
 const z=26835+i*23,offset=i%2?116:60,pts=[at(offset,z),at(offset,z+8),at(offset,z+16),at(offset,z+8)];
 actors.push({id:"therinsford-resident-"+(i+1),displayName:i%2?"Moradora":"Morador",profession:"Habitante de Therinsford",identityType:"anonymous",zone:"therinsford",visualKey:i%2?"adultFemale":"workerMale",visualStatus:"temporary-existing-generic-archetype",canonStatus:"ambientação interpretativa; não censo",evidence:"Eragon, Therinsford: inhabited village larger than Carvahall; routes inferred.",speed:.65+i%3*.06,scale:.96+i%3*.025,route:pts.map(([x,z],j)=>node([x,z,j===0?10:2]))});
 }
 return actors;
}
export function buildTherinsford(T,root,M,ground,roadX,notify=()=>{},renderer=null){
 const group=new T.Group();group.name="TEMPORARY Therinsford architectural blockout";root.add(group);group.visible=false;
 const geometries=new Set(),buildings=therinsfordBuildings(roadX),colliders=[],interactables=[],interiorZones=[],doors=[],floors=[],placements={};
 function place(key,point,fallback=null){const p=placements[key]||(placements[key]={points:[],fallback:[],...(key==="bed"?{longAxis:"z"}:{})});p.points.push(point);if(fallback)p.fallback.push(fallback);}
 function mesh(parent,g,mat,x,y,z){geometries.add(g);const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function box(parent,x,y,z,w,h,d,mat){return mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);}
 function baseFor(b){let top=-Infinity;for(let x=-b.w/2;x<=b.w/2+.001;x+=.5)for(let z=-b.d/2;z<=b.d/2+.001;z+=.5)top=Math.max(top,ground(b.x+x,b.z+z));return top+.015;}
 for(const [i,b] of buildings.entries()){
  const {x,z,w,d,door,side,ceiling:h}=b,y=baseFor(b),p=new T.Group();p.name=b.id+" · temporary";group.add(p);
  floors.push({x,z,w,d,y});
  box(p,x,y-.18,z,w,.36,d,b.kind==="stable"?M.strawFloor:M.plank);
  colliders.push(...b.solids);
  const wall=M.wood;
  box(p,x-side*w/2,y+h/2,z,.24,h,d,wall);
  for(const k of [-1,1]){
   box(p,x,y+h/2,z+k*d/2,w,h,.24,wall);
   box(p,x+side*w/2,y+h/2,z+k*(d+door)/4,.24,h,(d-door)/2,wall);
  }
  const dh=b.kind==="stable"?3:2.1;
  box(p,x+side*w/2,y+(h+dh)/2,z,.24,h-dh,door,wall);
  const span=d/2+.35,rise=(b.kind==="home"?1.3:1.8)+(i%3)*.20,len=Math.hypot(span,rise),roof=i%3?M.shingles:M.thatch;
  for(const k of [-1,1]){const o=box(p,x,y+h+rise/2,z+k*span/2,w+.75,.16,len,roof);o.rotation.x=k*Math.atan2(rise,span);}
  for(const k of [-1,1]){
   const g=new T.BufferGeometry(),xx=x+k*w/2;g.setAttribute("position",new T.Float32BufferAttribute([xx,y+h,z-d/2,xx,y+h,z+d/2,xx,y+h+rise,z,xx,y+h,z+d/2,xx,y+h,z-d/2,xx,y+h+rise,z],3));g.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,.5,1,1,0,0,0,.5,1],2));g.computeVertexNormals();mesh(p,g,wall,0,0,0);
  }
  for(const f of b.furniture){
 const xx=x+f.a,zz=z+f.b;
 if(f.id==="millstone"){mesh(p,new T.CylinderGeometry(f.w/2,f.w/2,f.h,20),M.stone,xx,y+f.h/2,zz);continue;}
 const fallback=box(p,xx,y+f.h/2,zz,f.w,f.h,f.d,M[f.mat]||M.wood);
 const key=b.kind==="home"?({bed:"bed",table:"table",storage:"dresser"}[f.id]):null;
 if(key)place(key,{x:xx,y,z:zz,limits:[f.w,f.h,f.d],yaw:0},fallback);
 if(b.kind==="mill"&&f.id==="grain-storage")for(const dx of [-.38,.38])place("sack",{x:xx+dx,y:y+f.h,z:zz,limits:[.50,.65,.55],yaw:0});
 if(b.kind==="smith"&&f.id==="workbench")place("hammer",{x:xx,y:y+f.h,z:zz,limits:[.32,.16,.32],yaw:.5});
 }
  if(b.kind==="home"){
   const pivot=new T.Group();pivot.position.set(x+side*w/2,y,z-door/2);p.add(pivot);box(pivot,0,dh/2,door/2,.14,dh,door,M.darkWood);
   const c={id:b.id+"-door-collider",minX:x+side*w/2-.10,maxX:x+side*w/2+.10,minZ:z-door/2,maxZ:z+door/2,active:true};colliders.push(c);
   const target={id:b.id+"-door-open",action:"door.open",label:"Abrir porta",shortLabel:"ABRIR",prompt:"Abrir porta · E",position:[b.entry[0],ground(...b.entry),b.entry[1]],maxDistance:1.8,enabled:true,setOpen(open){if(!open||!this.enabled)return false;this.enabled=false;return true;}};
   interactables.push(target);doors.push({pivot,c,target,side});
  }else{
   if(b.kind==="stable")for(const k of [-1,1])box(p,x+side*(w/2+.10),y+dh/2,z+k*door*.75,.15,dh,door/2,M.darkWood);
   const label=b.kind==="mill"?"Examinar mós":b.kind==="stable"?"Examinar baias":"Examinar bigorna";
   interactables.push({id:b.id+"-inspect",action:"inspect",label,shortLabel:"EXAMINAR",prompt:label+" · E",position:[x,y,z],maxDistance:1.65,onInteract(){notify(label+" — estrutura técnica provisória.");return true;}});
  }
  interiorZones.push({id:b.id,kind:b.kind,bounds:[x-w/2,z-d/2,x+w/2,z+d/2],floorY:y,ceilingY:y+h,wallInset:.24,cameraBlockers:b.solids.filter(c=>c.id.includes("-stall-")||c.id.endsWith("-tack-rack")),profile:b.id,detailStatus:"technical-blockout-not-final"});
 }
 const floorHeight=(x,z)=>{if(z<26760||z>27160)return ground(x,z);const f=floors.find(b=>Math.abs(x-b.x)<=b.w/2&&Math.abs(z-b.z)<=b.d/2);return f?Math.max(ground(x,z),f.y):ground(x,z);};
 const testDestinations=[["mill",19],["stable",20],["smith",21]].map(([id,key])=>{const b=buildings.find(v=>v.id==="therinsford-"+id),[x,z]=b.entry;return {key,id:b.id+"-entrance",label:b.label+" · entrada (blockout)",position:[x,floorHeight(x,z),z],yaw:b.side*Math.PI/2,technical:true};});
 const props=renderer?createInteriorProps(T,group,placements,renderer):null;
 const status={state:"technical-blockout-with-approved-interior-reuse",buildings:buildings.length,homes:buildings.filter(b=>b.kind==="home").length,finalAssets:0,visible:false,approvedPropInstances:Object.values(placements).reduce((a,p)=>a+p.points.length,0),furniture:props?.status||{}};
 return {heightAt:floorHeight,colliders,interactables,interiorZones,testDestinations,status,
 update(dt,context){const pos=context.player?.root?.position;group.visible=!!pos&&Math.abs(pos.z-26960)<1200;status.visible=group.visible;props?.update(!!pos&&Math.abs(pos.z-26960)<340&&Math.abs(pos.x-buildings[0].x)<300);for(const d of doors)if(!d.target.enabled){d.pivot.rotation.y=d.side*Math.min(Math.PI/2,Math.abs(d.pivot.rotation.y)+Math.max(0,dt)*2.8);if(Math.abs(d.pivot.rotation.y)>1.42)d.c.active=false;}},
 dispose(){props?.dispose();root.remove(group);for(const g of geometries)g.dispose();group.clear();}
 };
}

// Generic horse previews, not final representations of the named horses or coats.
export function haberthHorseCandidates(roadX){
 const b=therinsfordBuildings(roadX).find(v=>v.kind==="stable");
 return [[-5.4,-9.3],[-2.4,9.3],[.6,-9.3]].map(([dx,dz],i)=>{
 const x=b.x+dx,z=b.z+dz,route=[[x,z],[x,z+.4],[x,z-.4]].map(([x,z])=>({position:[x,0,z],terrain:true,dwell:16+i*3,mode:"idle"}));
 return {id:"haberth-horse-preview-"+(i+1),kind:"animal",species:"horse",visualKey:"animal:horse",displayName:"Cavalo de Haberth (prévia)",zone:"therinsford",wild:false,radius:.85,speed:.35,fleeSpeed:.35,scale:1,territory:{x,z,radius:.60},route,visualStatus:"generic-temporary-not-named-coat",evidence:"Eragon, Therinsford: Snowfire white stallion, light bay, roan. Earlier occupancy and coats require visual review."};});
}
