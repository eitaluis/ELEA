import {makeTerrainColumnStrips,disposeTerrainMesh} from "./mobile-terrain-columns.mjs?v=elea-terrain-columns-qa1";
import {createNorthernPlains} from "../../../east/northern-plains.mjs?v=plains-exit-qa-v1";
import {createMountainExposure} from "./mountain-exposure.js";
import {MOBILE_RESOURCES,terrainResidencyPlan} from "../../../../core/mobile-render-resources.mjs?v=mobile-renderer-2-residency-20261203-elea-mobile-v19-20261211b";
import {terrainRowWindows} from "../../../../core/mobile-gpu-warmup.mjs?v=mobile-gpu-v6";
import {CARVAHALL_AUTUMN} from "./autumn.js";
import {therinsfordPlan} from "./therinsford-plan.js";
import {configureTerrainMaterials} from "./terrain-materials.js?v=mobile-resident-v11-terrain-20261203";
import {SOUTH,bridgeSpan,southDestinations,utgardRelief} from "./south-palancar.js";
import {utgardWeight,utgardChunk,createUtgardMaterialStream} from "./utgard-materials.js?v=ristvak-upper-qa-v2-20261202";
import {FALLS,PADS,REGION_BOUNDS,CORE_END_Z,GARROW_DISTANCE_METERS,garrowRoadAnchor,roadSamples,heightAt,walkHeightAt,analyticHeight,roadX,riverX,riverY,riverHalfWidth,surfaceWeights,GRID_X,GRID_Z,meshX,smooth,gridXAt,terrainVertexHeight,spineReliefActive,RISTVAK_PATCH,RISTVAK_X,RISTVAK_Z,ristvakVertexHeight} from "./topography-ristvak-v1.js";
import {buildWater} from "./water.js?v=mobile-renderer-2-integrated-20261203";
import {FARM,fieldMask} from "./rural-layout.js?v=palancar-topology-cache-v1-20261202";
// A large discontinuity is a test jump (or spawn relocation), not ordinary walking.
// On arrival, load the immediate neighborhood before resuming the one-cell budget.
export function arrivalTerrainPlan(cells,z,previousZ,options={}){
 const range=options.range??MOBILE_RESOURCES.terrainRange,evict=options.evict??MOBILE_RESOURCES.terrainEvict,budget=options.budget??MOBILE_RESOURCES.terrainCellsPerUpdate;
 const arrival=Number.isFinite(previousZ)&&Math.abs(z-previousZ)>Math.min(250,range/2);
 const plan=terrainResidencyPlan(cells,z,{range,evict,budget});
 if(!arrival)return {...plan,arrival:false};
 const nearby=terrainResidencyPlan(cells,z,{range:Math.min(80,range),evict,budget:Infinity});
 return {...plan,add:[...new Set([...nearby.add,...plan.add])],arrival:true};
}
export function buildCarvahallLandscape(T,root,materials,foamTexture=null,renderer=null,{mobile=false}={}){
 const geos=[],owned=[],meshes=[];
 const splitTerrain=mobile&&typeof location!=="undefined"&&new URLSearchParams(location.search).get("mobileTerrainQA")!=="0";
 const plains=createNorthernPlains({bounds:REGION_BOUNDS,columns:GRID_X,meshX,heightAt:walkHeightAt,roadX,riverX,riverY,riverHalfWidth,surfaceWeights});
 const compositeHeight=(x,z)=>z>plains.start?plains.heightAt(x,z):walkHeightAt(x,z);
 function add(name,g,m){const mesh=new T.Mesh(g,m);mesh.name=name;mesh.receiveShadow=true;root.add(mesh);geos.push(g);meshes.push(mesh);return mesh;}
 const coreXs=gridXAt(0),mountainExposure=createMountainExposure(analyticHeight,CARVAHALL_AUTUMN.sun.position);
 const groundMat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.94});groundMat.userData.eleaWetGround=true;owned.push(groundMat);
 const utgardMaterials=createUtgardMaterialStream(T,renderer);
 function makeTerrain(zs,name,xs=GRID_X,patch=false,extension=false,trimStart=0,trimEnd=0,cellStrip=false){
 const count=zs.length*xs.length,p=new Float32Array(count*3),uv=new Float32Array(count*2),colors=new Float32Array(count*3),weights=new Float32Array(count*4),exposure=new Uint8Array(count),idx=new (count>65535?Uint32Array:Uint16Array)((zs.length-1)*(xs.length-1)*6);let v=0,k=0;
 const sand=new T.Color(0xf2e1be),forest=new T.Color(0x718068),rock=new T.Color(0x626d71),bank=new T.Color(0xc4b99b),frost=new T.Color(0xdce1d7),col=new T.Color();
 for(const z of zs)for(const nominal of xs){const i=v%xs.length,x=extension?plains.xs[i]:meshX(nominal,z),y=extension?plains.at(i,Math.round((z-plains.start)/20)):patch?ristvakVertexHeight(x,z):terrainVertexHeight(x,z),w=extension?plains.weights(i,z):surfaceWeights(x,z);p.set([x,y,z],v*3);uv.set([x/2,z/2],v*2);weights.set(w,v*4);exposure[v]=Math.round((extension?mountainExposure.sample(x,plains.start)*(1-smooth(plains.start,plains.start+900,z))+smooth(plains.start,plains.start+900,z):mountainExposure.sample(x,z))*255);col.copy(sand).lerp(forest,w[1]*.84).lerp(bank,w[2]*.65).lerp(rock,w[3]*.84);const icy=smooth(.65,.96,Math.sin(x*.17+z*.11)*Math.cos(z*.13-x*.07))*.20*(1-w[1])*(1-w[2])*(1-w[3]);col.lerp(frost,icy).multiplyScalar(.90+.10*Math.sin(x*.071+z*.047)*Math.cos(z*.093-x*.033));if(fieldMask(x,z))col.multiplyScalar(.80);colors.set([col.r,col.g,col.b],v*3);v++;}
 let indexStart=0,indexEnd=0;
 for(let z=0;z<zs.length-1;z++){if(z===trimStart)indexStart=k;if(z===zs.length-1-trimEnd)indexEnd=k;for(let x=0;x<xs.length-1;x++){const q=RISTVAK_PATCH;if(!patch&&xs[x]>=q.minX&&xs[x+1]<=q.maxX&&zs[z]>=q.minZ&&zs[z+1]<=q.maxZ)continue;const a=z*xs.length+x,b=a+1,c=a+xs.length,d=c+1;idx[k++]=a;idx[k++]=c;idx[k++]=b;idx[k++]=b;idx[k++]=c;idx[k++]=d;}}
 if(!trimEnd)indexEnd=k;
 const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));const uvAttribute=new T.BufferAttribute(uv,2);g.setAttribute("uv",uvAttribute);g.setAttribute("uv2",uvAttribute);g.setAttribute("color",new T.BufferAttribute(colors,3));g.setAttribute("terrainWeights",new T.BufferAttribute(weights,4));g.setAttribute("terrainExposure",new T.BufferAttribute(exposure,1,true));g.setIndex(new T.BufferAttribute(idx.subarray(0,k),1));g.computeVertexNormals();
 if(trimStart||trimEnd)g.setIndex(new T.BufferAttribute(idx.slice(indexStart,indexEnd),1));
 if(!extension&&utgardChunk(zs[0],zs.at(-1))){const mask=new Float32Array(count);for(let i=0;i<count;i++){const x=p[i*3],z=p[i*3+2];mask[i]=utgardWeight(utgardRelief(x,z,roadX(z),riverX(z)));}g.setAttribute("utgardWeight",new T.BufferAttribute(mask,1));}
 if(splitTerrain&&cellStrip&&!g.hasAttribute("utgardWeight")){
  const splitAt=[-500,-180,-65,45,155,450].map(x=>xs.findIndex(c=>c>=x));
  const group=makeTerrainColumnStrips(T,g,xs.length,splitAt,groundMat,name);
  root.add(group);return group;
 }
 const mesh=new T.Mesh(g,groundMat);mesh.name=name;mesh.receiveShadow=true;root.add(mesh);return mesh;}
 const coreRows=GRID_Z.filter(z=>z<=CORE_END_Z),coreName=spineReliefActive()?"Palancar real-DTM northern terrain":"Palancar northern terrain";
 const coreMeshes=mobile?[]:[makeTerrain(coreRows,coreName,coreXs)];
 const coreCells=mobile?terrainRowWindows(coreRows.length).map((w,i)=>({rows:coreRows.slice(w.from,w.to+1),min:coreRows[w.from+w.trimStart],max:coreRows[w.to-w.trimEnd],mesh:null,core:true,name:coreName+" · cell "+i,trimStart:w.trimStart,trimEnd:w.trimEnd})):[];
 let groundMesh=coreMeshes[0]||null;
 const southernRows=GRID_Z.filter(z=>z>=CORE_END_Z),chunks=[];for(let i=0;i<southernRows.length-1;i+=50){const rows=southernRows.slice(i,i+51);chunks.push({rows,min:rows[0],max:rows.at(-1),mesh:null,overlay:null});}
 for(let i=0;i<plains.zs.length-1;i+=20){const rows=plains.zs.slice(i,i+21);chunks.push({rows,min:rows[0],max:rows.at(-1),mesh:null,overlay:null,extension:true});}
 chunks.push({rows:RISTVAK_Z,min:RISTVAK_PATCH.minZ,max:RISTVAK_PATCH.maxZ,mesh:null,overlay:null,patch:true});
 // Shared row vertices on every boundary; render local chunks near the player only.
 function removeOverlay(c){if(c.overlay){root.remove(c.overlay);c.overlay=null;}}
 let lastTerrainZ=null,arrivalStats={count:0,last:null};
 function syncTerrain(z,initial=false){utgardMaterials.update(z);
 if(mobile){const plan=arrivalTerrainPlan([...coreCells,...chunks],z,lastTerrainZ,{budget:initial?Infinity:MOBILE_RESOURCES.terrainCellsPerUpdate});
 if(plan.arrival){arrivalStats.count++;arrivalStats.last={z,loaded:plan.add.length,evicted:plan.drop.length};}
 for(const c of plan.drop){removeOverlay(c);root.remove(c.mesh);disposeTerrainMesh(c.mesh);if(groundMesh===c.mesh)groundMesh=null;c.mesh=null;}
 for(const c of plan.add){c.mesh=makeTerrain(c.rows,c.name||(c.extension?"Northern plains technical terrain "+c.min:c.patch?"Ristvak summit refined terrain":"TEMPORARY Palancar south terrain "+c.min),c.core?coreXs:c.patch?RISTVAK_X:GRID_X,!!c.patch,!!c.extension,c.trimStart||0,c.trimEnd||0,!!c.core);if(!groundMesh&&c.core)groundMesh=c.mesh;}
 }
 for(const c of [...coreCells,...chunks]){if(!mobile){const gap=Math.max(c.min-z,z-c.max,0);if(gap<=5400&&!c.mesh)c.mesh=makeTerrain(c.rows,c.extension?"Northern plains technical terrain "+c.min:c.patch?"Ristvak summit refined terrain":"TEMPORARY Palancar south terrain "+c.min,c.patch?RISTVAK_X:GRID_X,!!c.patch,!!c.extension);else if(gap>6400&&c.mesh){removeOverlay(c);root.remove(c.mesh);disposeTerrainMesh(c.mesh);c.mesh=null;}}
 const m=utgardMaterials.material;if(c.overlay&&c.overlay.material!==m)removeOverlay(c);
 if(m&&c.mesh&&!c.overlay&&c.mesh.geometry?.getAttribute("utgardWeight")){const o=new T.Mesh(c.mesh.geometry,m);o.name="Utgard approved rock and snow surface";o.receiveShadow=true;root.add(o);c.overlay=o;}
 }lastTerrainZ=z;}
 syncTerrain(mobile?60:0,true);
 function blend(maps={}){configureTerrainMaterials(groundMat,maps,{mobile});}
 const rows=[...new Set([...roadSamples(),SOUTH.bridgeStart,SOUTH.bridgeEnd,...plains.zs.slice(1)])].sort((a,b)=>a-b),rp=[],ru=[],ri=[],deckIndices=[];for(let i=0;i<rows.length;i++){const z=rows[i],cx=z>plains.start?plains.roadX(z):roadX(z),w=z>28000?2.05+.15*Math.sin(z*.08):2.55+.15*Math.sin(z*.08);for(let k=0;k<=6;k++){const x=cx+(k/6*2-1)*w;rp.push(x,compositeHeight(x,z)+.10,z);ru.push(k/6,(z+130)/4);}if(i)for(let k=0;k<6;k++){const a=(i-1)*7+k,b=a+1,c=a+7,d=c+1;(bridgeSpan(rows[i-1])&&bridgeSpan(z)?deckIndices:ri).push(a,c,b,b,c,d);}}
 const branchP=[],branchUV=[],branchI=[];for(let i=0;i<=32;i++){const f=i/32,x=FARM.junction[0]+(FARM.house[0]-FARM.junction[0])*f,z=FARM.junction[1];for(const side of [-1,1]){const zz=z+side*.75;branchP.push(x,heightAt(x,zz)+.09,zz);branchUV.push((side+1)/2,f*7);}if(i){const a=(i-1)*2;branchI.push(a,a+2,a+1,a+1,a+2,a+3);}}
 const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(branchP,3));bg.setAttribute('uv',new T.Float32BufferAttribute(branchUV,2));bg.setIndex(branchI);bg.computeVertexNormals();const branch=add('Garrow farm path',bg,materials.dirt);
 const rg=new T.BufferGeometry();rg.setAttribute("position",new T.Float32BufferAttribute(rp,3));rg.setAttribute("uv",new T.Float32BufferAttribute(ru,2));rg.setIndex(ri);rg.computeVertexNormals();const road=add("Graded rural road and TEMPORARY bridge deck",rg,materials.dirt),water=buildWater(T,root,foamTexture,plains,{mobile});
 // Original approved timber deck: exactly the same road vertices, no overlapping dirt surface.
 const deckStart=rows.indexOf(SOUTH.bridgeStart)*7,deckEnd=(rows.indexOf(SOUTH.bridgeEnd)+1)*7;
 const deckGeo=new T.BufferGeometry();deckGeo.setAttribute("position",new T.Float32BufferAttribute(rp.slice(deckStart*3,deckEnd*3),3));deckGeo.setAttribute("uv",new T.Float32BufferAttribute(ru.slice(deckStart*2,deckEnd*2),2));deckGeo.setIndex(deckIndices.map(i=>i-deckStart));deckGeo.computeVertexNormals();add("Therinsford timber bridge deck",deckGeo,materials.plank);
 // Narrow dark seams between boards on the actual piecewise-linear road deck.
 const seamP=[],seamUV=[],seamI=[];
 for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];if(!bridgeSpan(a)||!bridgeSpan(b))continue;
  for(let z=Math.ceil((a+.02)*2)/2;z<b-.02;z+=.5){
   const base=seamP.length/3;
   for(const q of [z-.012,z+.012]){const t=(q-a)/(b-a);for(let k=0;k<=6;k++){const j=((i-1)*7+k)*3,l=(i*7+k)*3;seamP.push(rp[j]+(rp[l]-rp[j])*t,rp[j+1]+(rp[l+1]-rp[j+1])*t+.003,q);seamUV.push(k/6,q);}}
   for(let k=0;k<6;k++){const j=base+k;seamI.push(j,j+7,j+1,j+1,j+7,j+8);}
  }
 }
 const seamGeo=new T.BufferGeometry();seamGeo.setAttribute("position",new T.Float32BufferAttribute(seamP,3));seamGeo.setAttribute("uv",new T.Float32BufferAttribute(seamUV,2));seamGeo.setIndex(seamI);seamGeo.computeVertexNormals();add("Therinsford timber board joints",seamGeo,materials.darkWood);
 // Side faces retain the established deck thickness.
 const bp=[],bi=[];for(const z of rows.filter(bridgeSpan)){const x=roadX(z),w=2.55+.15*Math.sin(z*.08);for(const side of [-1,1]){const xx=x+side*w,yy=walkHeightAt(xx,z)+.10;bp.push(xx,yy,z,xx,yy-.38,z);}const i=bp.length/3-4;if(i>=4)for(const k of [0,2])bi.push(i+k-4,i+k,i+k-3,i+k-3,i+k,i+k+1);}
 const bridgeGeo=new T.BufferGeometry();bridgeGeo.setAttribute("position",new T.Float32BufferAttribute(bp,3));bridgeGeo.setIndex(bi);bridgeGeo.computeVertexNormals();const bridgeMat=new T.MeshStandardMaterial({color:0x665445,side:T.DoubleSide,roughness:1});owned.push(bridgeMat);add("Therinsford bridge timber fascia",bridgeGeo,bridgeMat);
 let seed=1337;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),dummy=new T.Object3D();
 function inst(name,geo,mat,count,place){geos.push(geo);const m=new T.InstancedMesh(geo,mat,count);m.name=name;for(let i=0;i<count;i++){place(i);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();root.add(m);meshes.push(m);return m;}
 const rocks=inst("TEMPORARY bank rock fallback",new T.DodecahedronGeometry(1,0),materials.stone,64,i=>{const z=-140+rand()*280,x=riverX(z)+(i%2?-1:1)*(riverHalfWidth(z)+2+rand()*2.1);dummy.position.set(x,heightAt(x,z)+.10,z);dummy.scale.set(.28+rand()*.4,.17+rand()*.24,.24+rand()*.45);dummy.rotation.set(rand(),rand()*6.28,rand());});
 const grass=inst("TEMPORARY dry grass fallback",new T.ConeGeometry(.055,.35,3),materials.grass,1200,()=>{let x,z;do{x=(rand()-.5)*240;z=(rand()-.5)*300;}while(Math.abs(x-roadX(z))<4||Math.abs(x-riverX(z))<riverHalfWidth(z)+1||PADS.some(([a,b,hx,hz])=>Math.abs(x-a)<hx+1&&Math.abs(z-b)<hz+1));dummy.position.set(x,heightAt(x,z)+.12,z);dummy.scale.setScalar(.7+rand()*.5);dummy.rotation.set(0,rand()*6.28,(rand()-.5)*.25);});
 const trees=inst("TEMPORARY conifer fallback",new T.ConeGeometry(2.1,10,7),materials.leaf,140,i=>{const x=(i%2?-1:1)*(83+rand()*165),z=-210+rand()*420,h=.75+rand()*.85;dummy.position.set(x,heightAt(x,z)+5*h,z);dummy.scale.set(h,h,h);dummy.rotation.set(0,rand()*6.28,0);});
 const site=therinsfordPlan(roadX),townRoads=[];
 for(const path of site.paths){const pp=[],uv=[],idx=[];let length=0;for(let i=0;i<path.points.length;i++){const [x,z]=path.points[i],a=path.points[Math.max(0,i-1)],b=path.points[Math.min(path.points.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz)||1;if(i)length+=Math.hypot(x-a[0],z-a[1]);for(const k of [-1,1]){const xx=x+dz/n*path.width*k/2,zz=z-dx/n*path.width*k/2;pp.push(xx,heightAt(xx,zz)+.10,zz);uv.push((k+1)/2,length/4);}if(i){const v=(i-1)*2;idx.push(v,v+2,v+1,v+1,v+2,v+3);}}const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pp,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();townRoads.push(add("TEMPORARY Therinsford "+path.id,geo,materials.dirt));}
 if(typeof location!=="undefined"&&new URLSearchParams(location.search).get("therinsfordPreview")==="1"){const lineMat=new T.LineBasicMaterial({color:0xdfcf9c});owned.push(lineMat);const pp=[];for(const lot of site.lots){const [x,z]=lot.position,cs=Math.cos(lot.yaw),sn=Math.sin(lot.yaw),corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*lot.w/2*cs-b*lot.depth/2*sn,z+a*lot.w/2*sn+b*lot.depth/2*cs]);for(let i=0;i<4;i++)for(const p of [corners[i],corners[(i+1)%4]])pp.push(p[0],heightAt(...p)+.25,p[1]);}const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pp,3));const lines=new T.LineSegments(geo,lineMat);lines.name="TEMPORARY Therinsford lot outlines";root.add(lines);meshes.push(lines);geos.push(geo);}
 const [gx,gz]=FARM.junction;const pointsOfInterest=[{id:'garrow-farm-approach',name:'Acesso à fazenda de Garrow',category:'farm',position:[gx,heightAt(gx,gz),gz],status:'integrated-awaiting-visual-QA'},{id:'garrow-farm-house',name:'Casa de Garrow',category:'farm',position:[FARM.house[0],heightAt(...FARM.house),FARM.house[1]],status:'integrated-awaiting-visual-QA',distanceMeters:GARROW_DISTANCE_METERS},{id:'garrow-barn',name:'Celeiro de Garrow',category:'farm',position:[FARM.barn[0],heightAt(...FARM.barn),FARM.barn[1]],status:'integrated-awaiting-visual-QA'}];
 for(const p of southDestinations(roadX,riverX,walkHeightAt))pointsOfInterest.push({id:p.id,name:p.label,category:"technical",position:p.position,status:"technical-blockout"});
 for(const lot of site.lots.filter(v=>v.id==="therinsford-mill"||v.id==="therinsford-stable")){const [x,z]=lot.position;pointsOfInterest.push({id:lot.id,name:lot.label+" · lote técnico",category:"technical",position:[x,heightAt(x,z),z],status:"technical-site-plan"});}
 return {heightAt:compositeHeight,plains,get groundMesh(){return groundMesh;},pointsOfInterest,stats:{utgardMaterials:utgardMaterials.status,mountainMaterial:"spine-multiscale-v8",mountainExposure:mountainExposure.stats,water:water.stats,therinsfordPlan:site,summitPatch:{...RISTVAK_PATCH,vertices:RISTVAK_X.length*RISTVAK_Z.length},terrainVertices:coreXs.length*coreRows.length+GRID_X.length*southernRows.length+RISTVAK_X.length*RISTVAK_Z.length,terrainTriangles:2*((coreXs.length-1)*(coreRows.length-1)+(GRID_X.length-1)*(southernRows.length-1)+(RISTVAK_X.length-1)*(RISTVAK_Z.length-1)-10),northColumns:coreXs.length,northRenderCells:mobile?coreCells.length:coreMeshes.length,get arrivalTerrain(){return {count:arrivalStats.count,last:arrivalStats.last};},get residentTerrainCells(){return [...coreCells,...chunks].filter(c=>c.mesh).length+coreMeshes.length;},realSpineRelief:spineReliefActive(),regionalBounds:[REGION_BOUNDS[0],REGION_BOUNDS[1],REGION_BOUNDS[2],plains.end],northernPlains:{status:"technical-blockout",bounds:plains.bounds,lengthMeters:1200,cells:3,fork:plains.fork,get residentCells(){return chunks.filter(c=>c.extension&&c.mesh).length;}},fallHeight:FALLS.height,garrowRoadDistanceMeters:GARROW_DISTANCE_METERS,garrowRoadAnchor:[gx,gz],garrowLayout:FARM,technicalBlockout:true,activeTerrainChunks:()=>chunks.filter(c=>c.mesh).length},setGroundMaterial(m){if(m){groundMat.map=m.map;groundMat.normalMap=m.normalMap;groundMat.roughnessMap=m.roughnessMap;groundMat.aoMap=m.aoMap;groundMat.roughness=1;groundMat.normalScale.set(.82,.82);groundMat.needsUpdate=true;}},setSurfaceMaterials:blend,setRoadMaterial(m){if(m){road.material=m;branch.material=m;for(const mesh of townRoads)mesh.material=m;}},disableFallbackTrees(){root.remove(trees);},disableFallbackGrass(){root.remove(grass);},disableFallbackRocks(){root.remove(rocks);},disableFallbackMountains(){},update(dt,context={}){water.update(dt);const z=context.player?.root?.position?.z;if(Number.isFinite(z))syncTerrain(z);},dispose(){water.dispose();for(const mesh of coreMeshes){root.remove(mesh);mesh.geometry.dispose();}for(const c of [...coreCells,...chunks]){removeOverlay(c);if(c.mesh){root.remove(c.mesh);disposeTerrainMesh(c.mesh);c.mesh=null;}}utgardMaterials.dispose();root.remove(...meshes);geos.forEach(g=>g.dispose());owned.forEach(m=>m.dispose());}};
}
