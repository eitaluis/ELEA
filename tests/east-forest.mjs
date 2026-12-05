import fs from "node:fs";
import {runInNewContext} from "node:vm";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import * as THREE from "three";
import {activeRegion,otherRegion,previewURL,regionPreviewAllowed,FOREST,PALANCAR,EAST_LINK_QA} from "../src/core/region-preview.mjs";
import {heightAt,forestLayout,forestColliders,testSpawns,treeGeometry,needleTexture,rootPaths,trail,extendedHeightAt,approachTestSpawns} from "../src/regions/east/du-weldenvarden-west/scene.js";
import {sampleTerrainHeight} from "../src/regions/east/terrain-prototype.mjs";
const trees=forestLayout(),colliders=forestColliders(trees);
assert(trees.length>270);
const heights=trees.map(t=>t.h);
assert(Math.max(...heights)>80 && Math.min(...heights)>50);
assert(Math.max(...trees.map(t=>t.radius*2))>9.5);
assert(Math.min(...trees.map(t=>t.radius*2))>5.8);
assert.deepEqual(trees,forestLayout());
let min=Infinity,max=-Infinity,rootRelief=0;for(let x=-192;x<=192;x+=1.5)for(let z=-192;z<=192;z+=1.5){const y=heightAt(x,z);assert(Number.isFinite(y));min=Math.min(min,y);max=Math.max(max,y);rootRelief=Math.max(rootRelief,y-sampleTerrainHeight(x,z));}assert(max-min>8&&rootRelief>1);assert(rootPaths(trees[0]).length===6);for(const t of trees){assert(rootPaths(t).every(p=>Math.hypot(p.at(-1).x-t.x,p.at(-1).z-t.z)>3*t.radius));assert(!colliders.some(b=>t.x+t.radius*1.35>b.minX&&t.x+t.radius*1.35<b.maxX&&t.z>b.minZ&&t.z<b.maxZ&&b.minX<=t.x&&b.maxX>=t.x));}
assert(Number.isNaN(heightAt(193,0)));
const safe=(x,z,r)=>Number.isFinite(heightAt(x,z))&&!colliders.some(b=>x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r);
for(const d of testSpawns()){const [x,y,z]=d.position;assert(safe(x,z,.34));assert.equal(y,heightAt(x,z));assert([[0,7],[0,-7],[8,0],[-8,0]].some(([dx,dz])=>safe(x+dx,z+dz,5.8)));for(const dx of [-1,1])for(const dz of [-1,1])assert(Math.abs(heightAt(x+dx,z+dz)-y)<1.5);}
const dir="assets/regions/east/du-weldenvarden/",manifest=JSON.parse(fs.readFileSync(dir+"manifest.json"));
let bytes=0,models={};
for(const a of manifest.assets)for(const f of a.files){const data=fs.readFileSync(dir+f.name);assert.equal(data.length,f.bytes);assert.equal(crypto.createHash("sha256").update(data).digest("hex"),f.sha256);bytes+=f.bytes;if(f.name.endsWith(".glb")){assert.equal(data.toString("ascii",0,4),"glTF");const size=data.readUInt32LE(12),doc=JSON.parse(data.toString("utf8",20,20+size));assert(doc.meshes.length>0);models[f.name]=doc.meshes.reduce((sum,m)=>sum+m.primitives.reduce((s,p)=>s+(doc.accessors[p.indices??p.attributes.POSITION].count/3),0),0);}}
assert.equal(Object.keys(models).length,3);
console.log(JSON.stringify({terrainRelief:max-min,rootRelief,rootPaths:trees.length*6,trees:trees.length,minDiameter:Math.min(...trees.map(t=>t.radius*2)),maxDiameter:Math.max(...trees.map(t=>t.radius*2)),minHeight:Math.min(...heights),maxHeight:Math.max(...heights),spawns:testSpawns().map(x=>x.key),bytes,models},null,2));

const detail=[];
for(let seed=7123;seed<7123+4*411;seed+=411){
 const hi=treeGeometry(THREE,seed,false),lo=treeGeometry(THREE,seed,true);
 for(const model of [hi,lo])for(const g of [model.wood,model.leaves]){
  assert(g.index.count>0&&g.index.count%3===0);
  assert(g.attributes.position.array.every(Number.isFinite));assert(g.attributes.normal.array.every(Number.isFinite));assert(g.attributes.uv.array.every(Number.isFinite));
  assert(g.attributes.uv.count===g.attributes.position.count);
  g.computeBoundingBox();assert(g.boundingBox.max.y>30);assert(g.boundingBox.min.x<0&&g.boundingBox.max.x>0);
 }
 const h=(hi.wood.index.count+hi.leaves.index.count)/3,l=(lo.wood.index.count+lo.leaves.index.count)/3;
 assert(l<h*.65);detail.push({seed,nearTriangles:h,farTriangles:l});for(const g of [hi.wood,hi.leaves,lo.wood,lo.leaves])g.dispose();
}
const tex=needleTexture(THREE),alpha=tex.image.data.filter((_,i)=>i%4===3);
assert(tex.image.width===256&&alpha.some(a=>a===0)&&alpha.some(a=>a>200));tex.dispose();
assert.equal(activeRegion("").id,PALANCAR);
assert.equal(activeRegion("?region=du-weldenvarden-west").id,FOREST);
assert.equal(activeRegion("?region=unknown").id,PALANCAR);
assert.equal(otherRegion(FOREST).id,PALANCAR);
assert.equal(previewURL("https://example.test/ELEA/?interiorPreview=1#x",FOREST),"https://example.test/ELEA/?region=du-weldenvarden-west");
assert.equal(previewURL("https://example.test/ELEA/?region=du-weldenvarden-west",PALANCAR),"https://example.test/ELEA/");
assert.equal(previewURL("https://example.test/ELEA/?render=cinematic&clouds=volume&reflections=1&interiorPreview=1",FOREST),"https://example.test/ELEA/?render=cinematic&clouds=volume&reflections=1&region=du-weldenvarden-west");
assert(regionPreviewAllowed({ready:true}));
for(const key of ["online","interior","saphira","busy"])assert(!regionPreviewAllowed({ready:true,[key]:true}));
assert(!regionPreviewAllowed({ready:false}));
assert(testSpawns().every(d=>d.regionLabel==="Du Weldenvarden"&&d.shortLabel));
const main=fs.readFileSync("src/main.js","utf8"),boot=fs.readFileSync("src/boot.js","utf8"),html=fs.readFileSync("index.html","utf8"),menu=fs.readFileSync("src/ui/quick-menu.js","utf8");
assert(main.includes("regionOptions:listRegionPreviews,openRegion:requestRegionPreview"));
// Exercise the actual navigation handler, not one spelling of location.assign.
const navStart=main.indexOf("function requestRegionPreview(id)");
const navEnd=main.indexOf("\nlet cameraYaw",navStart);
assert(navStart>=0&&navEnd>navStart,"runtime navigation handler not found");
const navSource=main.slice(navStart,navEnd);
function checkNavigation({publicSolo=false,privateV24=false,online=false,busy=false,ready=true,current=PALANCAR,id=FOREST,href="https://example.test/ELEA/?mode=solo&hour=10.5&saphira=V24"}={}){
 let assigned=null,persisted=0,resets=0;
 const context={URL,previewURL,regionPreviewAllowed,otherRegion,EAST_LINK_QA,publicSolo,privateV24,
  eastLinkQA:current===EAST_LINK_QA,currentRegion:{id:current},combat:null,isOnline:()=>online,
  interiorPreview:false,saphiraLocalQA:false,started:ready,animationRunning:true,input:{enabled:true,reset(){resets++;}},
  vitals:{ratio:()=>1},joining:busy,disposed:false,guidedFlight:{active:false},nativeSaphiraInstance:null,recall:null,
  eragon:{interactionLocked:false},interactions:{poseState:null},showNotice(){},worldTime:{persist(){persisted++;}},
  location:{href,assign(value){assert.equal(assigned,null);assigned=new URL(value);}}};
 const result=runInNewContext(navSource+"\nrequestRegionPreview(targetId)",{...context,targetId:id});
 return {result,assigned,persisted,resets};
}
let nav=checkNavigation();
assert.equal(nav.result,true);assert.equal(nav.assigned.searchParams.get("region"),FOREST);
assert.equal(nav.assigned.searchParams.get("mode"),"solo");assert.equal(nav.assigned.searchParams.get("hour"),"10.5");
assert.equal(nav.assigned.searchParams.has("saphira"),false);assert.equal(nav.persisted,1);assert.equal(nav.resets,1);
nav=checkNavigation({privateV24:true});assert.equal(nav.assigned.searchParams.get("saphira"),"V24");
nav=checkNavigation({privateV24:true,current:FOREST,id:PALANCAR});assert.equal(nav.assigned.searchParams.get("saphira"),"V24");assert.equal(activeRegion(nav.assigned.search).id,PALANCAR);
nav=checkNavigation({publicSolo:true,id:EAST_LINK_QA,href:"https://example.test/ELEA/?publicPreview=1&hour=10.5&saphira=V24"});
assert.equal(activeRegion(nav.assigned.search).id,EAST_LINK_QA);assert.equal(nav.assigned.searchParams.has("saphira"),false);
for(const options of [{online:true},{busy:true},{ready:false},{id:EAST_LINK_QA},{current:EAST_LINK_QA,id:FOREST},{id:"unknown"}]){
 const blocked=checkNavigation(options);assert.equal(blocked.result,false);assert.equal(blocked.assigned,null);assert.equal(blocked.persisted,0);assert.equal(blocked.resets,0);
}
assert(menu.includes("regionOptions()")&&menu.includes("openRegion(p.id)")&&menu.includes("list.prepend(b)"));
assert(boot.includes('activeRegion(location.search).scene'));
const bootToken=/boot\.js\?v=([\w-]+)/.exec(html)?.[1],mainToken=/main\.js\?v=([\w-]+)/.exec(boot)?.[1];
assert(bootToken&&mainToken&&bootToken===mainToken);
const registryToken=source=>/region-preview\.mjs\?v=([\w-]+)/.exec(source)?.[1];
assert(registryToken(boot)&&registryToken(boot)===registryToken(main));
console.log(JSON.stringify({treeGeometry:detail,needleAlphaCoverage:alpha.filter(x=>x>96).length/alpha.length,regionPreviewNavigation:"passed"},null,2));

const replacement=JSON.parse(fs.readFileSync(dir+"v2/manifest.json"));
const required=["pine_bark","bark_brown_02","tree_bark_03","forest_leaves_02","forrest_ground_03","ground024","fir_tree_01","single_root","moss_01"];
assert(required.every(id=>replacement.assets.some(a=>a.id===id)));
let replacementBytes=0;
for(const a of replacement.assets){assert.equal(a.license,"CC0-1.0");for(const f of a.files){const data=fs.readFileSync(dir+"v2/"+f.name);assert.equal(data.length,f.bytes);assert.equal(crypto.createHash("sha256").update(data).digest("hex"),f.sha256);replacementBytes+=data.length;}}
console.log(JSON.stringify({replacementAssets:required,replacementBytes,pending:replacement.pending.map(a=>a.id)}));

const sceneSource=fs.readFileSync("src/regions/east/du-weldenvarden-west/scene.js","utf8");
assert(sceneSource.includes("buildRootSurfaces(T,root,variants,trees,detailBatches)"));
assert(sceneSource.includes("new T.Mesh(g,variants[v%variants.length])"));
assert(sceneSource.includes("rootScans[v],single?3.3:2.4,detailBatches,variants[v%variants.length]"));

const sourceManifest=JSON.parse(fs.readFileSync(dir+"v3/manifest.json"));
assert(["fir_tree_01","island_tree_01","tree_stump_01"].every(id=>sourceManifest.assets.some(a=>a.id===id)));
for(const a of sourceManifest.assets){assert.equal(a.license,"CC0-1.0");for(const f of a.files){const data=fs.readFileSync(dir+"v3/"+f.name);assert.equal(data.length,f.bytes);assert.equal(crypto.createHash("sha256").update(data).digest("hex"),f.sha256);assert.equal(data.toString("ascii",0,4),"glTF");assert(f.triangles<a.originalTriangles);}}
console.log(JSON.stringify({sourceMeshAssets:sourceManifest.assets.map(a=>({id:a.id,original:a.originalTriangles,lods:a.files.map(f=>({name:f.name,triangles:f.triangles,bytes:f.bytes}))})),pending:sourceManifest.pending.map(a=>a.id)}));

const hybrid=treeGeometry(THREE,7123,false,true),previous=treeGeometry(THREE,7123,false);
assert(hybrid.wood.index.count<previous.wood.index.count);assert.equal(hybrid.leaves.index.count,previous.leaves.index.count);
for(const g of [hybrid.wood,hybrid.leaves,previous.wood,previous.leaves])g.dispose();
const sourceLoader=fs.readFileSync("src/regions/east/du-weldenvarden-west/source-trees.js","utf8");
assert(sourceLoader.includes("export function trunkFit"));assert(sourceLoader.includes("baseParts:[]"));

 // Exercise the actual GLTFLoader with local GLBs; image decoding is stubbed
 // only for this geometry test. The browser capture tests real textures.
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}});
globalThis.ProgressEvent??=class ProgressEvent {constructor(type,init){this.type=type;Object.assign(this,init);}};
const originalFetch=globalThis.fetch;
globalThis.fetch=async(resource,opts)=>{
 const u=typeof resource==="string"?resource:resource.url??resource.href;
 if(u?.startsWith("file:")){const data=fs.readFileSync(new URL(u));return new Response(data,{headers:{"content-length":String(data.length)}});}
 return originalFetch(resource,opts);
};
const ownedSource=new Set();
try{
 const {loadSourceTrees}=await import("../src/regions/east/du-weldenvarden-west/source-trees.js");
 const source=await loadSourceTrees(THREE,ownedSource);
 assert.equal(source.templates.length,3);
 assert.equal(source.baseParts.length,0);
 for(const t of source.templates){assert(t.fit.scale>0&&Number.isFinite(t.fit.scale));assert(t.fit.adaptedExtent<=8.500001);assert(t.fit.adaptedBodyExtent<=2.800001);for(const p of [...t.near,...t.far])assert(p.geometry.attributes.position.array.every(Number.isFinite));}
 // The actual mapped trunk vertices, not just the intended layout radius.
 const {trunkRadiusAt}=await import("../src/regions/east/du-weldenvarden-west/source-trees.js");
 const representative=forestColliders([{x:0,z:0,radius:2.5}]);
 for(let i=0;i<3600;i++){const a=i*Math.PI/1800,x=2.8*Math.cos(a),z=2.8*Math.sin(a);assert(representative.some(b=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ));}
 for(const t of source.templates){
  assert(Math.abs(t.proportions.radiusRatio-1)<1e-9);
  assert(t.fit.groundExtent<=2.800001);
  for(const part of [...t.near,...t.far]){
   const pos=part.geometry.attributes.position;
   for(let j=0;j<pos.count;j++){
    const x=pos.getX(j),z=pos.getZ(j),y=pos.getY(j),r=Math.hypot(x,z);
    assert(r<=8.500002);
    if(y<=8.68-1e-6)assert(r<=2.800002);
   }
  }
 }
 assert.equal(trunkRadiusAt(2.5,.1),2.5);
 assert(trunkRadiusAt(5,.1)>2.5&&trunkRadiusAt(5,.1)<2.8);
 const bounds=source.templates.map(t=>({source:t.source,fit:t.fit,proportions:t.proportions,near:t.near.map(p=>({min:p.geometry.boundingBox.min.toArray(),max:p.geometry.boundingBox.max.toArray(),vertices:p.geometry.attributes.position.count})),far:t.far.length}));
 console.log("ACTUAL_SOURCE_TRUNKS "+JSON.stringify(bounds));
 console.log("TRUNK_RADIUS_RESTORED_QA "+JSON.stringify({variants:source.templates.map(t=>({source:t.source,...t.proportions,groundExtent:t.fit.groundExtent})),collisionEnvelopeVerified:true}));
}finally{globalThis.fetch=originalFetch;for(const o of ownedSource)o.dispose?.();}

import {createApproachData,buildWestApproach,APPROACH_BOUNDS} from "../src/regions/east/west-approach.mjs";
import {safeTestPoint} from "../src/core/test-travel.js";
import {CollisionWorld} from "../src/core/collision.js";
const approach=createApproachData(heightAt,trail);
const world=new THREE.Group(),mat=new THREE.MeshStandardMaterial({vertexColors:true});
const surfaces=buildWestApproach(THREE,world,mat,approach,()=>[.5,.5,.5]);
assert.equal(surfaces.length,4);assert.equal(world.children.length,4);
let seamError=0,cellError=0,maximumGrade=0;
for(let i=0;i<=1024;i++){const z=-192+384*i/1024;seamError=Math.max(seamError,Math.abs(approach.heightAt(-192,z)-heightAt(-192,z)));}
assert(seamError<1e-6);
for(let c=0;c<surfaces.length;c++){
 const a=surfaces[c].mesh.geometry.attributes.position,cols=33;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
  assert(Math.abs(y-extendedHeightAt(x,z))<1e-6);
  if(c<3&&i%cols===cols-1){const b=surfaces[c+1].mesh.geometry.attributes.position,j=Math.floor(i/cols)*cols;cellError=Math.max(cellError,Math.abs(y-b.getY(j)));assert.equal(x,b.getX(j));assert.equal(z,b.getZ(j));}
 }
}
assert.equal(cellError,0);
assert(Math.abs(approach.roadZ(-192)-trail(-192))<1e-9);
const physics=new CollisionWorld();physics.setColliders(colliders);
const composite={heightAt:extendedHeightAt,regionBounds:[APPROACH_BOUNDS[0],-192,192,192]};
assert.deepEqual(approachTestSpawns().map(d=>d.key),[41,42]);
for(const d of approachTestSpawns()){assert(safeTestPoint(composite,physics,d.position));assert(d.technical);assert(d.position.every(Number.isFinite));}
let prev=null;
for(let x=-900;x<=-160;x++){
 const z=x<-192?approach.roadZ(x):trail(x),y=extendedHeightAt(x,z);
 assert(Number.isFinite(y));assert(safeTestPoint(composite,physics,[x,y,z]));
 if(prev)maximumGrade=Math.max(maximumGrade,Math.abs(y-prev.y)/Math.hypot(x-prev.x,z-prev.z));prev={x,y,z};
}
assert(maximumGrade<.65);
assert(Number.isNaN(extendedHeightAt(-961,0)));
const regional=JSON.parse(fs.readFileSync("src/regions/east/manifest.json"));
assert.equal(regional.productionEnabled,false);assert.equal(regional.coordinates.globalOriginMeters,null);assert(regional.connections.every(c=>c.status==="planned"));
for(const surface of surfaces)surface.mesh.geometry.dispose();mat.dispose();
console.log("WEST_APPROACH_QA "+JSON.stringify({cells:surfaces.length,length:768,seamError,cellError,maximumGrade,destinations:approachTestSpawns().map(d=>d.key),connectedToPalancar:false}));
