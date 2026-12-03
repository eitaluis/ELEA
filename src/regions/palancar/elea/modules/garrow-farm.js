import {INTERIOR_PREVIEW,splitWall,previewLightSources} from "./interior-preview.js";
import {BARN_STORAGE,footprint} from "./approved-interior-layout.js";
import {FARM} from "./rural-layout.js?v=palancar-topology-cache-v1-20261202";
import {createGarrowProps} from "./garrow-props.js?v=mobile-renderer-2-integrated-20261203";
import {roadX,riverX,riverHalfWidth} from "./topography-ristvak-v1.js";
const SOURCES={plaster:"white_plaster_rough_01",wood:"wood_planks_grey",brick:"red_brick",floor:"wood_floor_worn"};
const ELM="https://vinish-models.pages.dev/broadleaf-trees/elm-tree.glb";
export function farmPlan(){const [x,z]=FARM.house;return {house:{x,z,w:9,d:7},porch:{x:x+5.4,z,w:1.8,d:7},barn:{x:FARM.barn[0],z:FARM.barn[1],w:10,d:8},well:{x:x-7,z:z+12}};}
export function farmTestDestinations(heightAt){return [
 {key:1,id:"carvahall",label:"Carvahall",x:0,z:60,yaw:0},
 {key:2,id:"igualda",label:"Igualda · mirante inferior",x:roadX(-425)+12,z:-425,yaw:0},
 {key:3,id:"fields",label:"Campos do vale",x:roadX(2000),z:2000,yaw:Math.PI},
 {key:4,id:"anora",label:"Margem do Anora",x:riverX(8000)+riverHalfWidth(8000)+16,z:8000,yaw:Math.PI/2},
 {key:5,id:"garrow",label:"Fazenda de Garrow · frente da casa",x:FARM.house[0]+9,z:FARM.house[1],yaw:Math.PI/2},
 {key:6,id:"south",label:"Vale sul · trecho de estrada em construção",x:roadX(17500),z:17500,yaw:Math.PI}
 ].map(v=>({...v,position:[v.x,heightAt(v.x,v.z),v.z]}));}
export function createGarrowFarm(T,root,heightAt,renderer,notify=()=>{},{mobile=false}={}){
 const plan=farmPlan(),group=new T.Group(),geo=new Set(),mats=new Set(),tex=new Set(),colliders=[],interactables=[],doors=[],roofs=[];
 group.name="Garrow farm — original approved architecture";root.add(group);group.visible=false;
 let disposed=false,requested=false;const status={architecture:"integrated-awaiting-visual-QA",textures:{},elm:"not-requested",visible:false};
 const mat=(color,roughness=.92)=>{const m=new T.MeshStandardMaterial({color,roughness});mats.add(m);return m;};
 const M={plaster:mat(0xdcd6bf),wood:mat(0x77644c),brick:mat(0x9a5941),floor:mat(0x8a7250),dark:mat(0x453b2e),stone:mat(0x77736a),iron:mat(0x333a39,.65)};
 function mesh(g,m,x,y,z,parent=group){geo.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function box(x,y,z,w,h,d,m,parent=group){const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv;for(let i=0;i<uv.count;i++){const face=Math.floor(i/4);uv.setXY(i,uv.getX(i)*(face<2?d:w)/1.5,uv.getY(i)*(face<4?h:d)/1.5);}return mesh(g,m,x,y,z,parent);}
 function cyl(x,y,z,r,h,m){return mesh(new T.CylinderGeometry(r,r,h,12),m,x,y,z);}
 function block(id,x,z,w,d){const c={id:"garrow-"+id,minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,active:true};colliders.push(c);return c;}
 function wall(id,x,z,w,d,base,h,m){box(x,base+h/2,z,w,h,d,m);block(id,x,z,w,d);}
 function door(id,x,z,base,width=1.4){const pivot=new T.Group();pivot.position.set(x,base,z-width/2);group.add(pivot);box(0,1.05,width/2,.12,2.1,width,M.wood,pivot);for(const y of [.45,1.55])box(.09,y,width/2,.07,.12,width*.93,M.dark,pivot);box(.12,1,width-.17,.14,.08,.1,M.iron,pivot);
 const c=block(id,x,z,.23,width),target={id:"garrow-"+id+"-open",action:"door.open",label:"Abrir porta",shortLabel:"ABRIR",prompt:"Abrir porta · E",position:[x+.7,base,z],maxDistance:1.7,enabled:true,setOpen(open){if(!open||!target.enabled)return false;target.enabled=false;return true;}};interactables.push(target);doors.push({pivot,c,target});}
 function east(id,x,z,d,base,h,m,width=1.4){const len=(d-width)/2;for(const sign of [-1,1])wall(id+sign,x,z+sign*(width/2+len/2),.24,len,base,h,m);box(x,base+(h+2.1)/2,z,.24,h-2.1,width,m);door(id,x,z,base,width);}
 function triangle(a,b,c,m,parent){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute([...a,...b,...c],3));g.setAttribute("uv",new T.Float32BufferAttribute([0,0,3,0,1.5,2],2));g.computeVertexNormals();return mesh(g,m,0,0,0,parent);}
 function roof(b,base,h,rise,m){const g=new T.Group();group.add(g);const span=b.w/2+.55,depth=b.d+1.1,angle=Math.atan2(rise,span),len=Math.hypot(span,rise);for(const side of [-1,1]){const p=box(b.x+side*span/2,base+h+rise/2,b.z,len,.13,depth,M.wood,g);p.rotation.z=-side*angle;for(let i=0;i<10;i++){const f=(i+.5)/10,q=box(b.x+side*span*f,base+h+rise*(1-f)+.095,b.z,len/10+.045,.06,depth,M.wood,g);q.rotation.z=-side*angle;}}
 for(const side of [-1,1]){const z=b.z+side*b.d/2,a=[b.x-b.w/2,base+h,z],c=[b.x+b.w/2,base+h,z],d=[b.x,base+h+rise,z];triangle(a,c,d,m,g);triangle(c,a,d,m,g);}roofs.push({group:g,b});}
 function shell(b,h,rise,m,id,width){const base=heightAt(b.x,b.z);box(b.x,base-.09,b.z,b.w,.20,b.d,M.floor);if(INTERIOR_PREVIEW&&id==="house"){const x=b.x-b.w/2;block(id+"-west",x,b.z,.24,b.d);const lo=b.z-b.d/2,hi=b.z+b.d/2,holes=[b.z-2.1,b.z+2.1].map(z=>[z-.45,z+.45]);box(x,base+.525,b.z,.24,1.05,b.d,m);box(x,base+(1.95+h)/2,b.z,.24,h-1.95,b.d,m);for(const [l,r] of splitWall(lo,hi,holes))box(x,base+1.5,(l+r)/2,.24,.90,r-l,m);}else wall(id+"-west",b.x-b.w/2,b.z,.24,b.d,base,h,m);for(const k of [-1,1])wall(id+"-side"+k,b.x,b.z+k*b.d/2,b.w,.24,base,h,m);east(id+"-east",b.x+b.w/2,b.z,b.d,base,h,m,width);roof(b,base,h,rise,m);return base;}
 const H=plan.house,B=plan.barn,P=plan.porch,hb=shell(H,2.65,1.9,M.plaster,"house",1.35),pb=heightAt(P.x,P.z);
 box(P.x,pb-.09,P.z,P.w,.20,P.d,M.floor);for(const k of [-1,1])wall("porch-side"+k,P.x,P.z+k*P.d/2,P.w,.20,pb,2.3,M.wood);east("porch-east",P.x+P.w/2,P.z,P.d,pb,2.3,M.wood,1.35);
 const porchRoof=new T.Group();group.add(porchRoof);box(P.x,pb+2.42,P.z,P.w+.65,.12,P.d+.65,M.wood,porchRoof).rotation.z=-.11;roofs.push({group:porchRoof,b:P});
 box(H.x-2.9,hb+3.65,H.z-1.7,.64,2.75,.62,M.brick);box(H.x-2.9,hb+5.06,H.z-1.7,.78,.18,.76,M.brick);
 for(const zz of [H.z-2.1,H.z+2.1]){if(!INTERIOR_PREVIEW)box(H.x-H.w/2-.14,hb+1.5,zz,.08,.90,.95,M.dark);for(const dz of (INTERIOR_PREVIEW?[-.45,.45]:[-.35,.35]))box(H.x-H.w/2-(INTERIOR_PREVIEW?.14:.20),hb+1.5,zz+dz,.08,.95,.12,M.wood);if(INTERIOR_PREVIEW)for(const yy of [1.05,1.95])box(H.x-H.w/2-.14,hb+yy,zz,.14,.11,1.02,M.wood);}
 // Kitchen furniture: approved assets replace temporary geometry only after successful load.
 const tx=H.x+.5,tz=H.z-1.65,tableFallback=[],stoolFallback=[];
 tableFallback.push(box(tx,hb+.76,tz,1.45,.12,.78,M.wood));for(const dx of [-.57,.57])for(const dz of [-.30,.30])tableFallback.push(box(tx+dx,hb+.36,tz+dz,.11,.72,.11,M.dark));block("table",tx,tz,1.45,.78);
 const stools=[{x:tx-1.25,z:tz},{x:tx,z:tz+1.03}];
 for(const [i,v] of stools.entries()){stoolFallback.push(box(v.x,hb+.46,v.z,.44,.09,.44,M.wood));for(const dx of [-.16,.16])for(const dz of [-.16,.16])stoolFallback.push(box(v.x+dx,hb+.22,v.z+dz,.065,.44,.065,M.dark));block("stool"+i,v.x,v.z,.50,.50);}
 // Technical layout of the private room. Final bedroom props still await their own approval.
 const partitionZ=H.z+.80,doorX=H.x+2.55,doorW=1.25,partitionBlocks=[];
 for(const [lo,hi] of [[H.x-H.w/2,doorX-doorW/2],[doorX+doorW/2,H.x+H.w/2]]){wall("bedroom-partition-"+lo,(lo+hi)/2,partitionZ,hi-lo,.18,hb,2.65,M.wood);partitionBlocks.push(colliders.at(-1));}
 box(doorX,hb+2.38,partitionZ,doorW,.54,.18,M.wood);
 const bedroomPivot=new T.Group();bedroomPivot.name="Garrow second interior door";bedroomPivot.position.set(doorX-doorW/2,hb,partitionZ);group.add(bedroomPivot);box(doorW/2,1.05,0,doorW,2.1,.10,M.wood,bedroomPivot);
 const bedroomCollider=block("bedroom-door",doorX,partitionZ,doorW,.18),bedroomTarget={id:"garrow-bedroom-door-open",action:"door.open",label:"Abrir porta do quarto",shortLabel:"ABRIR",prompt:"Abrir porta · E",position:[doorX,hb,partitionZ-.65],maxDistance:1.65,priority:2,enabled:true,setOpen(open){if(!open||!this.enabled)return false;this.enabled=false;return true;}};
 interactables.push(bedroomTarget);doors.push({pivot:bedroomPivot,c:bedroomCollider,target:bedroomTarget});partitionBlocks.push(bedroomCollider);
 const bedroom=new T.Group();bedroom.name="Eragon bedroom — approved props with temporary fallbacks";group.add(bedroom);
 const bedFallback=[],nightFallback=[],dresserFallback=[],shelfFallback=[];
 const bedX=H.x-2.8,bedZ=H.z+2.53;
 bedFallback.push(box(bedX,hb+.23,bedZ,2.05,.40,1.05,M.dark,bedroom),box(bedX,hb+.48,bedZ,1.96,.19,.98,M.floor,bedroom));block("bedroom-bed",bedX,bedZ,2.05,1.05);
 nightFallback.push(box(H.x-1.25,hb+.20,bedZ,.55,.40,.50,M.wood,bedroom));block("bedroom-nightstand",H.x-1.25,bedZ,.55,.50);
 dresserFallback.push(box(H.x+.2,hb+.45,H.z+3.02,1.10,.90,.52,M.wood,bedroom));block("bedroom-dresser",H.x+.2,H.z+3.02,1.10,.52);
 const shelfX=H.x+1.50,shelfZ=H.z+3.14;let shelfTop=hb+1.55;for(const y of [.52,1.02,1.50])shelfFallback.push(box(shelfX,hb+y,shelfZ,1.15,.10,.32,M.wood,bedroom));block("bedroom-shelf",shelfX,shelfZ,1.15,.32);
 let tableTop=hb+.82;
 const lanternLight=new T.PointLight(0xffbc71,9,5.5,2);lanternLight.position.set(tx-.40,tableTop+.32,tz);lanternLight.castShadow=false;lanternLight.visible=false;group.add(lanternLight);let lampOn=true;
 const barnStorage={};for(const [i,p] of BARN_STORAGE.entries()){const x=B.x+p.x,z=B.z+p.z,k=p.key,entry=barnStorage[k]||(barnStorage[k]={points:[],colliders:[],onLoaded(){for(const c of this.colliders)c.active=true;},onUnloaded(){for(const c of this.colliders)c.active=false;}});const placement={x,z,y:heightAt(B.x,B.z),limits:p.limits,yaw:p.yaw};entry.points.push(placement);if(p.solid){const [w,d]=footprint(p),c=block("approved-storage-"+i,x,z,w,d);entry.colliders.push(c);c.active=false;if(k==='sack'||k==='basket'){placement.actionId=c.id;placement.actionCollider=c;}}}
 const props=createGarrowProps(T,group,{
 table:{limits:[1.45,.82,.78],points:[{x:tx,y:hb,z:tz}],fallback:tableFallback,onLoaded(h){tableTop=hb+h;lanternLight.position.y=tableTop+.32;}},
 stool:{limits:[.48,.52,.48],points:stools.map(v=>({...v,y:hb})),fallback:stoolFallback},
 lantern:{limits:[.28,.43,.28],points:[{x:tx-.4,y:()=>tableTop,z:tz}]},
 bowl:{limits:[.22,.12,.22],points:[{x:tx+.38,y:()=>tableTop,z:tz+.02}]},
 bed:{limits:[2.05,.94,1.05],modelYaw:Math.PI/2,points:[{x:bedX,y:hb,z:bedZ}],fallback:bedFallback},
 nightstand:{limits:[.55,.43,.50],points:[{x:H.x-1.25,y:hb,z:bedZ}],fallback:nightFallback},
 dresser:{limits:[1.10,.90,.52],points:[{x:H.x+.2,y:hb,z:H.z+3.02,yaw:Math.PI}],fallback:dresserFallback},
 shelf:{limits:[1.15,1.55,.32],points:[{x:shelfX,y:hb,z:shelfZ,yaw:Math.PI}],fallback:shelfFallback,onLoaded(h){shelfTop=hb+h;}},
 stone:{limits:[.085,.075,.085],points:[{x:shelfX-.12,y:()=>shelfTop,z:shelfZ}]},
 shell:{limits:[.072,.055,.075],points:[{x:shelfX+.12,y:()=>shelfTop,z:shelfZ,yaw:1.1}]},
 pan:{limits:[.44,.15,.34],points:[{x:H.x-3.25,y:hb+1.24,z:H.z-1.83,yaw:.4}]},
 pot:{limits:[.30,.30,.30],points:[{x:H.x-2.72,y:hb+1.24,z:H.z-1.58}]},
 ...barnStorage
 },renderer,{mobile});
  box(H.x-3,hb+.58,H.z-1.7,1.3,1.15,1.1,M.brick);box(H.x-3,hb+1.19,H.z-1.7,1.4,.10,1.2,M.iron);block("stove",H.x-3,H.z-1.7,1.3,1.1);
 for(let i=0;i<12;i++)cyl(P.x,pb+.16+Math.floor(i/4)*.21,P.z+2.35+(i%4)*.22,.11,.7,M.wood).rotation.z=Math.PI/2;block("firewood",P.x,P.z+2.7,.75,1.15);
 for(let i=0;i<3;i++){cyl(P.x,pb+.76,P.z-2.35-i*.23,.025,1.4,M.wood).rotation.x=.12;box(P.x,pb+.15,P.z-2.35-i*.23,.13,.25,.18,M.iron);}
 const bb=shell(B,3,2.2,M.wood,"barn",2.5);
 for(let i=0;i<2;i++){const z=B.z-2.5+i*2.4;for(const dx of [-3.5,-1.2])box(B.x+dx,bb+.65,z,.12,1.3,2,M.dark);box(B.x-2.35,bb+.7,z-1,2.3,.15,.15,M.wood);block("stall"+i,B.x-2.35,z,2.6,1.9);}
 const wx=B.x+2.5,wz=B.z+1.7;box(wx,bb+.65,wz,1.45,.16,2.25,M.wood);for(const side of [-1,1])for(const dz of [-.8,.8]){mesh(new T.TorusGeometry(.43,.055,6,18),M.dark,wx+side*.78,bb+.43,wz+dz).rotation.y=Math.PI/2;for(let i=0;i<6;i++)box(wx+side*.78,bb+.43,wz+dz,.06,.76,.045,M.wood).rotation.x=i*Math.PI/6;}block("wagon",wx,wz,1.9,2.3);
 // Existing built props use the same global context actions as village furniture.
 for(const [i,v] of stools.entries())interactables.push({id:"garrow-stool-"+i+"-sit",action:"sit",label:"Sentar no banco",shortLabel:"SENTAR",prompt:"Sentar no banco · E",position:[v.x,hb,v.z+.67],posePosition:[v.x,hb+.50,v.z],yaw:0,maxDistance:1.35});
 interactables.push({id:"garrow-lantern-toggle",action:"use",label:"Lanterna",shortLabel:"LUZ",prompt:"Acender/apagar lanterna · E",position:[tx-.4,hb,tz+.55],maxDistance:1.6,priority:1,isAvailable:()=>props.status.lantern?.state==="loaded",onInteract(){lampOn=!lampOn;notify(lampOn?"Lanterna acesa.":"Lanterna apagada.");return true;}});
 interactables.push({id:"garrow-bedroom-rest",action:"lie-down",label:"Descansar",shortLabel:"DESCANSAR",prompt:"Descansar · E",position:[bedX,hb,bedZ-.90],posePosition:[bedX,hb+.58,bedZ],yaw:Math.PI/2,maxDistance:1.45});
 function inspect(id,label,x,y,z,message){interactables.push({id:"garrow-"+id,action:"inspect",label,shortLabel:"EXAMINAR",prompt:label+" · E",position:[x,y,z],maxDistance:1.65,onInteract(context){notify(message);return true;}});}
 inspect("stove-inspect","Examinar fogão a lenha",H.x-2.1,hb,H.z-1.7,"Fogão a lenha da cozinha de Garrow.");
 inspect("table-inspect","Examinar mesa antiga",tx,hb,tz-.85,"Mesa de madeira antiga da família.");
 inspect("shelf-inspect","Examinar coleção",shelfX,hb,shelfZ-.72,"Eragon guarda pedras, fragmentos de conchas, madeira retorcida e outros achados aqui.");
 inspect("dresser-inspect","Examinar cômoda",H.x+.2,hb,H.z+2.23,"A pequena cômoda do quarto de Eragon.");
 inspect("cookware-inspect","Examinar utensílios",H.x-2.1,hb,H.z-1.2,"Utensílios de cozinha junto ao fogão a lenha.");
 inspect("tools-inspect","Examinar ferramentas",P.x,pb,P.z-1.55,"Ferramentas da fazenda guardadas na varanda.");
 inspect("wagon-inspect","Examinar carroça",wx-1.1,bb,wz,"Carroça guardada entre as baias do celeiro.");
 const W=plan.well,wb=heightAt(W.x,W.z);for(let i=0;i<16;i++){const a=i*Math.PI/8;box(W.x+Math.cos(a)*.77,wb+.45,W.z+Math.sin(a)*.77,.32,.9,.36,M.stone).rotation.y=-a;}block("well",W.x,W.z,1.85,1.85);
 async function loadPbr(key,id){status.textures[key]="loading";const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),10000);try{const res=await fetch("https://api.polyhaven.com/files/"+id,{signal:ctl.signal,cache:"force-cache"});if(!res.ok)throw Error("metadata "+res.status);const data=await res.json(),quality=(typeof navigator!=="undefined"&&navigator.maxTouchPoints>0)?"1k":"2k";const channels=[["diff","map"],["nor_gl","normalMap"],["rough","roughnessMap"]];const result=await Promise.allSettled(channels.map(async ([channel,slot])=>{const name=Object.keys(data).find(k=>k.toLowerCase()===channel||channel==="diff"&&k.toLowerCase()==="diffuse"),files=data[name]?.[quality]||data[name]?.["1k"],f=files?.jpg||files?.png;if(!f?.url)throw Error("map unavailable "+channel);const url=new URL(f.url);if(url.protocol!=="https:"||!/(^|\.)polyhaven\.(org|com)$/.test(url.hostname))throw Error("unexpected host");const texture=await new T.TextureLoader().loadAsync(f.url);if(disposed){texture.dispose();return;}tex.add(texture);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.colorSpace=slot==="map"?T.SRGBColorSpace:T.NoColorSpace;texture.anisotropy=Math.min(4,renderer?.capabilities?.getMaxAnisotropy?.()||1);M[key][slot]=texture;if(slot==="map")M[key].color.setHex(0xffffff);M[key].needsUpdate=true;return {size:f.size,md5:f.md5,url:f.url};}));status.textures[key]={state:result.every(x=>x.status==="fulfilled")?"loaded-pbr":"partial-or-fallback",files:result.map(x=>x.status==="fulfilled"?x.value:String(x.reason))};}catch(e){status.textures[key]="fallback: "+e.message;}finally{clearTimeout(timer);}}
 async function loadElm(){status.elm="loading";try{const {GLTFLoader}=await import("https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js");const gltf=await new GLTFLoader().loadAsync(ELM),model=gltf.scene;model.traverse(o=>{if(!o.isMesh)return;geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v);if(/leav|foliage/i.test(o.name+" "+m.name)&&m.color){m.color.setHex(0xb3a06c);m.needsUpdate=true;}}});if(disposed){for(const g of geo)g.dispose();for(const m of mats)m.dispose();for(const t of tex)t.dispose();return;}for(const [dx,dz,scale] of [[-9,5,.75],[-15,-6,.8],[-8,-7,.69],[-18,7,.72]]){const x=FARM.junction[0]+dx,z=FARM.junction[1]+dz,o=model.clone(true);o.position.set(x,heightAt(x,z),z);o.scale.setScalar(scale);o.rotation.y=dx*.4;group.add(o);}status.elm="loaded-recoloured";}catch(e){status.elm="fallback-no-tree: "+e.message;}}
 const interiorZones=[[H,'garrow-house','farmhouse',hb,2.65],[P,'garrow-porch','enclosed-porch',pb,2.3],[B,'garrow-barn','barn',bb,3]].map(([b,id,kind,base,h])=>({id,kind,bounds:[b.x-b.w/2,b.z-b.d/2,b.x+b.w/2,b.z+b.d/2],floorY:base,ceilingY:base+h,wallInset:.16,cameraBlockers:id==='garrow-house'?partitionBlocks:[],profile:id,previewLights:INTERIOR_PREVIEW?previewLightSources(kind,b.x,b.z,b.w,b.d,base):[],detailStatus:id==='garrow-house'?'approved-interior-loaders-visual-QA-pending':'existing-props-not-final'}));
 status.furniture=props.status;
 return {status,colliders,interactables,interiorZones,getNpcActionObjects:()=>props.getNpcActionObjects(),update(dt,context={}){const p=context.player?.root?.position;if(!p)return;const near=Math.hypot(p.x-H.x,p.z-H.z)<650;group.visible=near;status.visible=near;const furnitureNear=Math.hypot(p.x-H.x,p.z-H.z)<90;if(renderer)props.update(furnitureNear);if(!furnitureNear){tableTop=hb+.82;shelfTop=hb+1.55;}lanternLight.visible=near&&lampOn&&props.status.lantern?.state==='loaded'&&Math.abs(p.x-H.x)<H.w/2&&Math.abs(p.z-H.z)<H.d/2;if(near&&!requested&&renderer){requested=true;for(const [k,id] of Object.entries(SOURCES))void loadPbr(k,id);void loadElm();}if(!near)return;for(const d of doors)if(!d.target.enabled){d.pivot.rotation.y=Math.min(Math.PI*.5,d.pivot.rotation.y+dt*3);if(d.pivot.rotation.y>1.42)d.c.active=false;}/* roofs remain visible; shared indoor camera owns framing */},dispose(){disposed=true;props.dispose();root.remove(group);for(const g of geo)g.dispose();for(const m of mats)m.dispose();for(const t of tex)t.dispose();}};
}
