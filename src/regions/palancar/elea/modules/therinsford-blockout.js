import {createInteriorProps} from "./garrow-props.js";
// Original approved residential, mill and stable direction; first architecture pass, visual QA pending. Dimensions and NPC counts are inferred.
import {therinsfordPlan} from "./therinsford-plan.js";
// Deterministic lot assignment: six rural, five family, three larger homes.
export function residenceProfile(lot){
 const n=Number(lot.id.match(/home-(\d+)$/)?.[1]);
 if(!Number.isInteger(n))return null;
 const family=[4,10,12].includes(n)?"C":[2,7,8,11,13].includes(n)?"B":"A";
 return {family,n,sign:n%2?1:-1,rise:(family==="A"?1.65:family==="B"?1.95:2.25)+.12*(n%3),roof:family==="A"?"thatch":family==="C"?"shingles":n%2?"shingles":"thatch",wall:family==="A"?"stone":"plaster"};
}
export function therinsfordBuildings(roadX){
 return therinsfordPlan(roadX).lots.map((lot,i)=>{
 const kind=lot.id.endsWith("-stable")?"stable":lot.id.endsWith("-mill")?"mill":lot.id.endsWith("-smith")?"smith":"home";
 const [x,z]=lot.position,w=lot.w,d=lot.depth,side=lot.offset<60?-1:1,door=kind==="stable"?3.6:kind==="home"?1.5:2;
 const residence=kind==="home"?residenceProfile(lot):null;
 const ceiling=kind==="stable"?4.1:kind==="mill"?3.5:kind==="smith"?3.2:residence.family==="C"?3:residence.family==="B"?2.85:2.7;
 const solids=[],furniture=[];
 const add=(id,a,b,ww,dd)=>solids.push({id:lot.id+"-"+id,minX:x+a-ww/2,maxX:x+a+ww/2,minZ:z+b-dd/2,maxZ:z+b+dd/2,active:true});
 const prop=(id,a,b,ww,dd,hh,mat)=>{furniture.push({id,a,b,w:ww,d:dd,h:hh,mat});add(id,a,b,ww,dd);};
 add("back",-side*w/2,0,.24,d);for(const k of [-1,1]){add("side"+k,0,k*d/2,w,.24);add("entry"+k,side*w/2,k*(d+door)/4,.24,(d-door)/2);}
 if(kind==="stable"){
   for(const sign of [-1,1])for(let j=0;j<5;j++)prop("stall-"+sign+"-"+j,-w/2+2.1+j*3.0,sign*(d/2-2.5),.15,4.2,1.35,"wood");
   // Five furnished bays on each row, leaving the central aisle unobstructed.
   for(const sign of [-1,1])for(let j=0;j<5;j++)prop("trough-"+sign+"-"+j,-w/2+3.6+j*3,sign*(d/2-.45),1.7,.58,.76,"wood");
   prop("tack-rack",-side*(w/2-.45),0,.50,3.8,1.65,"darkWood");
   // Doors are fully open against the facade (as described in Therinsford).
   for(const k of [-1,1])add("open-leaf-"+k,side*(w/2+.18),k*door*.75,.26,door/2);
 }else if(kind==="mill"){
   prop("millstone",-side*(w/2-2.1),-d/2+2.15,2.15,2.15,.85,"stone");
   prop("grain-storage",-side*(w/2-1.5),d/2-1.3,1.6,1.4,.75,"plank");
   prop("bench",0,-d/2+.65,2.2,.85,.82,"darkWood");
 }else if(kind==="smith"){
   prop("hearth",-side*(w/2-1.3),-d/2+1.25,1.8,1.6,1.05,"stone");
   prop("anvil",0,-d/2+1.15,.9,.8,.9,"iron");
   prop("workbench",-side*(w/2-1.4),d/2-.8,1.8,.9,.82,"wood");
 }else{
   const {family,sign}=residence,large=family==="C",divided=family!=="A";
   prop("bed",-side*(w/2-1.35),sign*(d/2-1.45),1.2,2.05,.52,"plank");
   prop("table",side*w*.20,sign*(d/2-1.2),large?1.65:1.35,.8,.8,"wood");
   prop("hearth",side*(w/2-1.25),-sign*(d/2-1.1),1.15,.95,1,"stone");
   prop("storage",-side*(w/2-1.0),-sign*(d/2-.75),.85,.7,.72,"darkWood");
   if(divided)for(const k of [-1,1])prop("partition-"+k,-side*w*.12,k*(d+1.7)/4,.16,(d-1.7)/2,ceiling-.12,"wood");
   if(large)prop("store-sack",-side*w*.26,-sign*(d/2-.65),.55,.55,.65,"plank");
 }
 return {...lot,x,z,w,d,kind,side,door,ceiling,residence,solids,furniture,entry:[x+side*(w/2+1.2),z]};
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
// Actual wall apertures, not dark decals. High sills and timber bars preserve
// the solid collision envelope; the opening is for light/ventilation, not travel.
export function craftWallPlan(b){
 if(!["mill","stable","home"].includes(b.kind))return null;
 const n=Math.ceil(b.w/2.5),bay=b.w/n,sill=b.kind==="stable"?2.15:b.kind==="home"?1.35:1.45,top=b.kind==="stable"?3.2:b.kind==="home"?2.18:2.5;
 const openings=b.residence? (b.residence.family==="A"?[-.25]:[-.30,.23]).map(q=>({x:q*b.w,w:b.residence.family==="A"?.72:.98,sill,top})):Array.from({length:n},(_,j)=>j).filter(j=>j%2===1).map(j=>({x:-b.w/2+(j+.5)*bay,w:Math.min(1.12,bay-.55),sill,top}));
 const segments=[];let edge=-b.w/2;
 for(const o of openings){const left=o.x-o.w/2,right=o.x+o.w/2;
  if(left>edge)segments.push({x:(edge+left)/2,w:left-edge,y:b.ceiling/2,h:b.ceiling});
  segments.push({x:o.x,w:o.w,y:sill/2,h:sill},{x:o.x,w:o.w,y:(top+b.ceiling)/2,h:b.ceiling-top});
  edge=right;
 }
 if(edge<b.w/2)segments.push({x:(edge+b.w/2)/2,w:b.w/2-edge,y:b.ceiling/2,h:b.ceiling});
 return {openings,segments};
}
export function buildTherinsford(T,root,M,ground,roadX,notify=()=>{},renderer=null){
 const group=new T.Group();group.name="Therinsford — original residential, mill and stable architecture; forge technical";root.add(group);group.visible=false;
 const geometries=new Set(),buildings=therinsfordBuildings(roadX),colliders=[],interactables=[],interiorZones=[],doors=[],floors=[],placements={};
 // Locally owned lime-plaster interpretation; shares the existing stone roughness, no new texture.
 const plaster=M.stone.clone?.()||M.stone;if(plaster!==M.stone)plaster.color.set(0xc4b9a2);
 function place(key,point,fallback=null){const p=placements[key]||(placements[key]={points:[],fallback:[],...(key==="bed"?{longAxis:"z"}:{})});p.points.push(point);if(fallback)p.fallback.push(fallback);}
 function mesh(parent,g,mat,x,y,z){geometries.add(g);const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function box(parent,x,y,z,w,h,d,mat){return mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);}
 function baseFor(b){let top=-Infinity;for(let x=-b.w/2;x<=b.w/2+.001;x+=.5)for(let z=-b.d/2;z<=b.d/2+.001;z+=.5)top=Math.max(top,ground(b.x+x,b.z+z));return top+.015;}
 for(const [i,b] of buildings.entries()){
  const {x,z,w,d,door,side,ceiling:h}=b,y=baseFor(b),p=new T.Group();p.name=b.id+(b.kind!=="smith"?" · original architecture — QA pending":" · temporary");group.add(p);
  floors.push({x,z,w,d,y});
  box(p,x,y-.18,z,w,.36,d,b.kind==="stable"?M.strawFloor:M.plank);
  colliders.push(...b.solids);
  const crafted=b.kind==="mill"||b.kind==="stable",wall=b.residence?(b.residence.wall==="stone"?M.stone:plaster):b.kind==="mill"?M.stone:M.wood,wallPlan=craftWallPlan(b);
  box(p,x-side*w/2,y+h/2,z,.24,h,d,wall);
  for(const k of [-1,1]){
   if(!wallPlan)box(p,x,y+h/2,z+k*d/2,w,h,.24,wall);
   else{
    const zz=z+k*d/2;
    for(const a of wallPlan.segments)box(p,x+a.x,y+a.y,zz,a.w,a.h,.24,wall);
    for(const o of wallPlan.openings){
     const xx=x+o.x,hh=o.top-o.sill,cy=y+(o.top+o.sill)/2;
     for(const j of [-1,1]){
      box(p,xx+j*(o.w/2-.055),cy,zz,.11,hh,.26,M.darkWood);
      box(p,xx,y+(j<0?o.sill+.055:o.top-.055),zz,o.w,.11,.27,M.darkWood);
     }
     for(const j of [-1,0,1])box(p,xx+j*o.w*.23,cy,zz,.055,hh-.22,.10,M.darkWood);
    }
   }
   box(p,x+side*w/2,y+h/2,z+k*(d+door)/4,.24,h,(d-door)/2,wall);
  }
  const dh=b.kind==="stable"?3:2.1;
  box(p,x+side*w/2,y+(h+dh)/2,z,.24,h-dh,door,wall);
  const span=d/2+.35,rise=b.residence?.rise??(b.kind==="stable"?4.2:b.kind==="mill"?3.1:1.8+(i%3)*.20),len=Math.hypot(span,rise),roof=b.residence?M[b.residence.roof]:crafted?M.shingles:i%3?M.shingles:M.thatch;
  for(const k of [-1,1]){const o=box(p,x,y+h+rise/2,z+k*span/2,w+.75,.16,len,roof);o.rotation.x=k*Math.atan2(rise,span);}
  for(const k of [-1,1]){
   const g=new T.BufferGeometry(),xx=x+k*w/2;g.setAttribute("position",new T.Float32BufferAttribute([xx,y+h,z-d/2,xx,y+h,z+d/2,xx,y+h+rise,z,xx,y+h,z+d/2,xx,y+h,z-d/2,xx,y+h+rise,z],3));g.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,.5,1,1,0,0,0,.5,1],2));g.computeVertexNormals();mesh(p,g,wall,0,0,0);
  }
  if(crafted)buildCraftDetails(T,p,M,b,y,h,rise,box,mesh);
  if(b.residence)buildResidenceDetails(T,p,M,b,y,h,rise,box);
  for(const f of b.furniture){
 const xx=x+f.a,zz=z+f.b;
 if(f.id==="millstone"){buildMillstoneStudy(T,p,M,xx,y,zz,f,box,mesh);continue;}
 if(b.kind==="stable"&&f.id.startsWith("stall-")){for(let j=0;j<5;j++)box(p,xx,y+.14+j*.24,zz,f.w,.21,f.d,M.plank);for(const end of [-1,1])box(p,xx,y+.675,zz+end*(f.d/2-.11),f.w,1.35,.22,M.darkWood);box(p,xx,y+1.29,zz,f.w,.12,f.d,M.darkWood);continue;}
 if(b.kind==="stable"&&f.id.startsWith("trough-")){
  // A hollow wooden feed trough, not a solid box. Outer envelope matches collider.
  const t=.075;
  for(const dx of [-1,1])for(const dz of [-1,1])box(p,xx+dx*(f.w/2-.12),y+.17,zz+dz*(f.d/2-.09),.14,.34,.14,M.darkWood);
  box(p,xx,y+.39,zz,f.w,.10,f.d,M.plank);
  for(const k of [-1,1]){
   box(p,xx,y+.58,zz+k*(f.d/2-t/2),f.w,.34,t,M.wood);
   box(p,xx+k*(f.w/2-t/2),y+.58,zz,t,.34,f.d-2*t,M.wood);
  }
  continue;
 }
 if(b.kind==="stable"&&f.id==="tack-rack"){for(let j=0;j<3;j++)box(p,xx,y+.35+j*.58,zz,.38,.13,f.d,M.darkWood);for(const end of [-1,1])box(p,xx,y+.825,zz+end*(f.d/2-.08),f.w,1.65,.16,M.wood);continue;}
 if(b.residence&&f.id==="hearth"){
  const t=.18;box(p,xx,y+.09,zz,f.w,.18,f.d,M.stone);
  box(p,xx+b.side*(f.w/2-t/2),y+.52,zz,t,.86,f.d,M.stone);
  for(const k of [-1,1])box(p,xx,y+.52,zz+k*(f.d/2-t/2),f.w,.86,t,M.stone);
  box(p,xx,y+.91,zz,f.w,.18,f.d,M.stoneDark);
  continue;
 }
 const fallback=box(p,xx,y+f.h/2,zz,f.w,f.h,f.d,M[f.mat]||M.wood);
 const key=b.kind==="home"?({bed:"bed",table:"table",storage:"dresser","store-sack":"sack"}[f.id]):null;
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
   if(b.kind==="stable")for(const k of [-1,1]){
    const xx=x+side*(w/2+.18),zz=z+k*door*.75,leaf=door/2;
    for(let j=0;j<6;j++)box(p,xx,y+dh/2,zz-leaf/2+(j+.5)*leaf/6,.13,dh,leaf/6-.008,M.wood);
    for(const yy of [.22,dh-.22])box(p,xx+side*.083,y+yy,zz,.06,.20,leaf-.05,M.darkWood);
    const brace=box(p,xx+side*.083,y+dh/2,zz,.06,Math.hypot(dh-.62,leaf-.28),.14,M.darkWood);
    brace.rotation.x=k*Math.atan2(leaf-.28,dh-.62);
    for(const yy of [.48,dh-.48])box(p,xx+side*.081,y+yy,z+k*(door/2+.24),.07,.10,.42,M.iron);
   }
   const label=b.kind==="mill"?"Examinar mós":b.kind==="stable"?"Examinar baias":"Examinar bigorna";
   const f=b.furniture.find(v=>v.id===(b.kind==="mill"?"millstone":b.kind==="stable"?"tack-rack":"anvil"));
   const anchor=b.kind==="stable"?[x+f.a+b.side*1.2,y,z]:[x+f.a,y,z+f.b+f.d/2+.75];
   interactables.push({id:b.id+"-inspect",action:"inspect",label,shortLabel:"EXAMINAR",prompt:label+" · E",position:anchor,maxDistance:1.65,onInteract(){notify(b.kind==="mill"?"Mós de Dempton — equipamento em revisão técnica.":b.kind==="stable"?"Baias e área de arreios de Haberth.":label+" — estrutura técnica provisória.");return true;}});
  }
  interiorZones.push({id:b.id,kind:b.kind,bounds:[x-w/2,z-d/2,x+w/2,z+d/2],floorY:y,ceilingY:y+h,wallInset:.24,cameraBlockers:b.solids.filter(c=>c.id.includes("-stall-")||c.id.endsWith("-tack-rack")||c.id.includes("-partition-")),profile:b.id,detailStatus:crafted||b.residence?"approved-original-architecture-first-pass-qa-pending":"technical-blockout-not-final"});
 }
 const floorHeight=(x,z)=>{if(z<26760||z>27160)return ground(x,z);const f=floors.find(b=>Math.abs(x-b.x)<=b.w/2&&Math.abs(z-b.z)<=b.d/2);return f?Math.max(ground(x,z),f.y):ground(x,z);};
 const testDestinations=[["mill",19],["stable",20],["smith",21]].map(([id,key])=>{const b=buildings.find(v=>v.id==="therinsford-"+id),[x,z]=b.entry;return {key,id:b.id+"-entrance",label:b.label+" · entrada (blockout)",position:[x,floorHeight(x,z),z],yaw:b.side*Math.PI/2,technical:true};});
 const props=renderer?createInteriorProps(T,group,placements,renderer):null;
 const status={state:"residential-mill-stable-original-architecture-first-pass",residentialArchitecture:{families:Object.fromEntries(["A","B","C"].map(k=>[k,buildings.filter(b=>b.residence?.family===k).length])),divided:buildings.filter(b=>b.residence&&b.residence.family!=="A").length,visualQA:"pending"},craftArchitecture:{mill:"original-stone-and-timber-shell",stable:"original-timber-shell-and-ten-stall-partitions",stableTroughs:buildings.find(b=>b.kind==="stable").furniture.filter(f=>f.id.startsWith("trough-")).length,stableOpenDoors:2,realWindowOpenings:buildings.reduce((n,b)=>n+2*(craftWallPlan(b)?.openings.length||0),0),millMechanism:"static-technical-millstones; hydraulic survey rejected nearby sites; M2/M3 binary validation pending",visualQA:"pending"},buildings:buildings.length,homes:buildings.filter(b=>b.kind==="home").length,finalAssets:0,visible:false,approvedPropInstances:Object.values(placements).reduce((a,p)=>a+p.points.length,0),furniture:props?.status||{}};
 return {heightAt:floorHeight,colliders,interactables,interiorZones,testDestinations,status,
 update(dt,context){const pos=context.player?.root?.position;group.visible=!!pos&&Math.abs(pos.z-26960)<1200;status.visible=group.visible;props?.update(!!pos&&Math.abs(pos.z-26960)<340&&Math.abs(pos.x-buildings[0].x)<300);for(const d of doors)if(!d.target.enabled){d.pivot.rotation.y=d.side*Math.min(Math.PI/2,Math.abs(d.pivot.rotation.y)+Math.max(0,dt)*2.8);if(Math.abs(d.pivot.rotation.y)>1.42)d.c.active=false;}},
 dispose(){props?.dispose();root.remove(group);for(const g of geometries)g.dispose();if(plaster!==M.stone)plaster.dispose();group.clear();}
 };
}

// Approved original architecture pass. All structural details remain inside
// existing wall/furniture envelopes or above actor headroom; no new blockers.
function buildCraftDetails(T,p,M,b,y,h,rise,box,mesh){
 const {x,z,w,d,side,door,kind}=b;
 const beam=(a,c,thick=.18,mat=M.darkWood)=>{
  const v=new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
  const o=box(p,(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,thick,v.length(),thick,mat);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
 };
 // Foundation strips share the existing wall footprint. Leave the doorway open.
 for(const k of [-1,1]){
  box(p,x,y+.22,z+k*d/2,w,.44,.254,M.stone);
  box(p,x+side*w/2,y+.22,z+k*(d+door)/4,.254,.44,(d-door)/2,M.stone);
  box(p,x,y+h-.13,z+k*d/2,w,.25,.254,M.darkWood);
 }
 box(p,x-side*w/2,y+.22,z,.254,.44,d,M.stone);
 box(p,x-side*w/2,y+h-.13,z,.254,.25,d,M.darkWood);
 // Vertical timber framing on both faces of the long walls; shallow geometry
 // is contained within the 24 cm wall, so existing collider remains valid.
 for(const k of [-1,1]){
  for(let j=0;j<=Math.ceil(w/2.5);j++){
   const xx=x-w/2+j*w/Math.ceil(w/2.5);
   box(p,xx,y+h/2,z+k*d/2,.18,h,.246,M.darkWood);
  }
 }
 for(const k of [-1,1]){
  box(p,x+side*w/2,y+(h/2),z+k*door/2,.245,h,.18,M.darkWood);
  box(p,x+side*w/2,y+h-.12,z+k*(d+door)/4,.245,.24,(d-door)/2,M.darkWood);
  box(p,x-side*w/2,y+h/2,z+k*(d/2-.12),.245,h,.2,M.darkWood);
 }
 box(p,x+side*w/2,y+(kind==="stable"?3:2.1)+.10,z,.245,.20,door+.18,M.darkWood);
 // Exposed trusses: ties, inclined rafters, king posts. All above h-.25.
 const count=Math.ceil(w/3);
 for(let j=0;j<=count;j++){
  const xx=x-w/2+j*w/count;
  beam([xx,y+h-.13,z-d/2],[xx,y+h-.13,z+d/2],.20);
  beam([xx,y+h,z-d/2],[xx,y+h+rise,z],.18);
  beam([xx,y+h+rise,z],[xx,y+h,z+d/2],.18);
  beam([xx,y+h-.13,z],[xx,y+h+rise,z],.16);
 }
 beam([x-w/2,y+h+rise,z],[x+w/2,y+h+rise,z],.22);
 // Gable battens over the existing closed gable, not fake openings.
 for(const k of [-1,1])for(let j=-3;j<=3;j++){
  const dz=j*d/8,hh=rise*(1-Math.abs(dz)/(d/2));
  if(hh>.18)box(p,x+k*w/2,y+h+hh/2,z+dz,.08,hh,.13,M.darkWood);
 }
}
function buildResidenceDetails(T,p,M,b,y,h,rise,box){
 const {x,z,w,d,side,door,residence:r}=b;
 // Framing follows the actual wall footprint; no beams across window holes.
 for(const k of [-1,1]){
  box(p,x,y+.19,z+k*d/2,w,.38,.25,M.stone);
  box(p,x,y+h-.09,z+k*d/2,w,.18,.25,M.darkWood);
  for(const end of [-1,1])box(p,x+end*(w/2-.09),y+h/2,z+k*d/2,.18,h,.25,M.darkWood);
  if(r.family!=="A"){
   box(p,x+w*.04,y+h/2,z+k*d/2,.15,h,.25,M.darkWood);
   if(r.family==="C")box(p,x,y+.93,z+k*d/2,w,.14,.25,M.darkWood);
  }
  box(p,x+side*w/2,y+h/2,z+k*(door/2+.09),.25,h,.18,M.darkWood);
 }
 box(p,x+side*w/2,y+2.21,z,.25,.20,door+.36,M.darkWood);
 // Internal roof ties maintain walkable headroom.
 for(const dx of [-w*.30,w*.30])box(p,x+dx,y+h-.10,z,.16,.20,d,M.darkWood);
 const f=b.furniture.find(v=>v.id==="hearth"),xx=x+f.a,zz=z+f.b,top=h+rise+.42;
 box(p,xx,y+(top+1)/2,zz,.58,top-1,.58,M.stone);
 box(p,xx,y+top-.08,zz,.76,.16,.76,M.stoneDark);
}
function buildMillstoneStudy(T,p,M,x,y,z,f,box,mesh){
 // Honest interim original mechanism study; no moving machinery without
 // verified water supply. Fits the existing 2.15m collider envelope.
 const r=f.w/2;
 for(const dx of [-.65,.65])for(const dz of [-.65,.65])box(p,x+dx,y+.16,z+dz,.20,.32,.20,M.darkWood);
 box(p,x,y+.32,z,1.75,.14,1.75,M.wood);
 mesh(p,new T.CylinderGeometry(r*.91,r*.91,.23,48),M.stone,x,y+.50,z);
 mesh(p,new T.CylinderGeometry(r*.94,r*.94,.24,48),M.stoneDark,x,y+.745,z);
 mesh(p,new T.CylinderGeometry(.10,.10,.26,16),M.iron,x,y+.99,z);
}

// Generic horse previews, not final representations of the named horses or coats.
export function haberthHorseCandidates(roadX){
 const b=therinsfordBuildings(roadX).find(v=>v.kind==="stable");
 return [[-5.4,-9.3],[-2.4,9.3],[.6,-9.3]].map(([dx,dz],i)=>{
 const x=b.x+dx,z=b.z+dz,route=[[x,z],[x,z+.4],[x,z-.4]].map(([x,z])=>({position:[x,0,z],terrain:true,dwell:16+i*3,mode:"idle"}));
 return {id:"haberth-horse-preview-"+(i+1),kind:"animal",species:"horse",visualKey:"animal:horse",displayName:"Cavalo de Haberth (prévia)",zone:"therinsford",wild:false,radius:.85,speed:.35,fleeSpeed:.35,scale:1,territory:{x,z,radius:.60},route,visualStatus:"generic-temporary-not-named-coat",evidence:"Eragon, Therinsford: Snowfire white stallion, light bay, roan. Earlier occupancy and coats require visual review."};});
}
