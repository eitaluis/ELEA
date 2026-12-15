import {buildOsilonTerraces,osilonTerracePlan} from "./osilon-terraces.mjs?v=1";
import {osilonResidentClips,tintOsilonResident} from "./osilon-residents.mjs?v=osilon-terraces-1";
import {buildOsilonDistrict,osilonDistrictPlan} from "./osilon-district.mjs?v=osilon-living-district-1";
import {NpcRuntime} from "../../../npc/npc-runtime.js?v=osilon-regional-residents-1";
import {extendInteriorData,buildInteriorSurfaces,INTERIOR_BOUNDS} from "./interior-extension.mjs?v=osilon-terraces-v1";
import {loadMeadowGrass,normalizeRockTemplates,createRockField} from "../../../core/landscape-cover-assets.mjs?v=forest-cover-parity-v1";
import {createApproachCoverSamplers,createApproachCover} from "./approach-cover.mjs?v=forest-cover-parity-v1";
// User-approved original monumental pine direction; actual approved CC0 scans/materials
// are vendored into ELEA by tools/vendor-east-assets.py. No external asset hotlinks.
import {FOREST_ORIGIN,treeMeshSignature} from "./region-definition.mjs?v=osilon-site-qa-v1";
import {OSILON_BOUNDS} from "./osilon-layout.mjs?v=osilon-pack-a-qa-v1";
import {loadOsilonMaterials} from "./osilon-materials.mjs?v=osilon-pack-a-qa-v1";
import {loadMeadowAlbedo} from "../../../core/landscape-meadow.mjs?v=forest-parity-qa-v1";
import {createApproachData,buildWestApproach,approachTreeLayout} from "../west-approach.mjs?v=west-edge-qa-v2";
import {loadSourceTrees} from "./source-trees.js?v=forest-trunk-radius-v1";
import {forestMaterials,assetURL} from "./forest-materials.js?v=east-stone-qa-v1";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {sampleTerrainHeight} from "../terrain-prototype.mjs?v=east-forest-v1";

import {forestFlightCanopy} from "../mounted-airspace.mjs?v=east-mounted-solo-v1";

const LIMIT=192,STEP=1.5,COUNT=LIMIT*2/STEP,SIDE=COUNT+1;
const asset=(name)=>new URL("../../../../assets/regions/east/du-weldenvarden/"+name,import.meta.url).href;
export const trail=x=>8*Math.sin(x/47)+3*Math.sin(x/17);
const spawnXs=[-160,-35,140];
function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
// Jittered staggered stands, with clearances only where the shared actor needs them.
function makeLayout(){
 const rand=random(825073),trees=[];
 for(let i=0;i<21;i++)for(let j=0;j<21;j++){
  const x=-180+i*18+(rand()-.5)*9,z=-180+j*18+(i%2?6:0)+(rand()-.5)*9;
  const depth=(x+LIMIT)/(2*LIMIT),radius=2.95+depth*1.35+rand()*.80,h=52+depth*23+rand()*10;
  const yaw=rand()*Math.PI*2,variant=Math.floor(rand()*4);
  if(Math.abs(x)>180||Math.abs(z)>180||Math.abs(z-trail(x))<4.2+radius*1.45)continue;
  if(spawnXs.some(s=>Math.hypot(x-s,z-trail(s))<14+radius))continue;
  if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<(t.radius+radius)*1.38))continue;
  trees.push({x,z,h,radius,yaw,variant});
 }
 return trees;
}
// Reversible technical arrival clearing; not a final visual design.
export const COMPANION_ARRIVAL=Object.freeze({x:-111,z:-45,radius:36});
const layout=makeLayout().filter(t=>Math.hypot(t.x-COMPANION_ARRIVAL.x,t.z-COMPANION_ARRIVAL.z)>=COMPANION_ARRIVAL.radius+6*t.radius);
export function rootPaths(tree){
 const rand=random(Math.round((tree.x+200)*10007+(tree.z+200)*131)),paths=[];
 for(let k=0;k<6;k++){
  const phase=random(7123+tree.variant*411)()*6.28;
  const a=phase-tree.yaw+k*Math.PI/3,L=tree.radius*(3.0+rand()*1.15),bend=(rand()-.5)*1.55;
  const points=[];
  for(let j=0;j<=12;j++){const t=j/12,angle=a+bend*Math.sin(t*Math.PI*.8),r=tree.radius*.62+L*t;
   points.push({x:tree.x+Math.cos(angle)*r,z:tree.z+Math.sin(angle)*r,width:Math.max(.30,tree.radius*(.44*(1-t)**1.2+.055)),rise:Math.max(.04,tree.radius*(.56*(1-t)**2.05+.018))});}
  paths.push(points);
 }
 return paths;
}
const roots=layout.flatMap(rootPaths);
// Rasterize the root relief into the same height grid used by rendering and physics.
const heights=new Float32Array(SIDE*SIDE),relief=new Float32Array(SIDE*SIDE);
for(let j=0;j<SIDE;j++)for(let i=0;i<SIDE;i++){
 const x=-LIMIT+i*STEP,z=-LIMIT+j*STEP;
 heights[j*SIDE+i]=sampleTerrainHeight(x,z)+.38*Math.sin(x/3.8+z/5.9)*Math.cos(z/4.9)+.28*Math.cos((x-z)/8.1);
}
for(const path of roots)for(let k=1;k<path.length;k++){
 const a=path[k-1],b=path[k],dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz,w=Math.max(a.width,b.width)*1.2;
 const i0=Math.max(0,Math.floor((Math.min(a.x,b.x)-w+LIMIT)/STEP)),i1=Math.min(COUNT,Math.ceil((Math.max(a.x,b.x)+w+LIMIT)/STEP));
 const j0=Math.max(0,Math.floor((Math.min(a.z,b.z)-w+LIMIT)/STEP)),j1=Math.min(COUNT,Math.ceil((Math.max(a.z,b.z)+w+LIMIT)/STEP));
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
  const x=-LIMIT+i*STEP,z=-LIMIT+j*STEP,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/len));
  const d=Math.hypot(x-a.x-t*dx,z-a.z-t*dz),width=a.width+(b.width-a.width)*t;
  if(d<width){const q=1-(d/width)**2,v=(a.rise+(b.rise-a.rise)*t)*q*q;relief[j*SIDE+i]=Math.max(relief[j*SIDE+i],v);}
 }
}
for(let i=0;i<heights.length;i++)heights[i]+=relief[i];
const node=(i,j)=>heights[j*SIDE+i];
export function heightAt(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>LIMIT||Math.abs(z)>LIMIT)return NaN;
 const u=(x+LIMIT)/STEP,v=(z+LIMIT)/STEP,i=Math.min(COUNT-1,Math.floor(u)),j=Math.min(COUNT-1,Math.floor(v)),a=u-i,b=v-j;
 const A=node(i,j),B=node(i+1,j),C=node(i,j+1),D=node(i+1,j+1);
 return a+b<=1?A+(B-A)*a+(C-A)*b:D+(C-D)*(1-a)+(B-D)*(1-b);
}
export function forestLayout(){return layout.map(t=>({...t,y:heightAt(t.x,t.z)}));}
const box=(x,z,r)=>({minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r});
// Three overlapping rectangles approximate the visible trunk cross section;
// the ground-following roots remain walkable, not an invisible exclusion zone.
export function forestColliders(trees){return trees.flatMap(t=>{
 // Cover the restored ground-level radius (2.8/2.5) in every direction.
 const r=t.radius*1.30;
 return [{minX:t.x-r,maxX:t.x+r,minZ:t.z-r*.48,maxZ:t.z+r*.48},
 {minX:t.x-r*.72,maxX:t.x+r*.72,minZ:t.z-r*.82,maxZ:t.z+r*.82},
 {minX:t.x-r*.45,maxX:t.x+r*.45,minZ:t.z-r,maxZ:t.z+r}];
 });}
export function testSpawns(){return spawnXs.map((x,i)=>({key:21+i,id:"dwv-qa-"+i,label:["Du Weldenvarden · entrada (prévia)","Du Weldenvarden · trilha (prévia)","Du Weldenvarden · bosque antigo (prévia)"][i],position:[x,heightAt(x,trail(x)),trail(x)],yaw:i===2?Math.PI/2:-Math.PI/2,...(i===2?{lookAt:[65,heightAt(65,trail(65))+32,trail(65)]}:{}),regionLabel:"Du Weldenvarden",shortLabel:["Entrada","Trilha","Bosque antigo"][i]}));}
// The root bark follows the rendered triangulation, including the raised ridges.
// Clip at the region edge and subdivide longitudinally to avoid floating bridges.
function buildRootSurfaces(T,root,variants,trees,detailBatches,sample=heightAt,bounds=[-LIMIT,-LIMIT,LIMIT,LIMIT]){
 // Same bark material for each trunk and every root belonging to that tree.
 for(let v=0;v<4;v++){
 const groups=cells(trees.filter(t=>t.variant===v).flatMap(tree=>rootPaths(tree).map(points=>({x:points[0].x,z:points[0].z,points,tree}))));
 for(const cell of groups){const p=[],uv=[],idx=[];
  for(const item of cell.items){const points=item.points;let distance=0,prev=null;
   for(let k=0;k<points.length-1;k++){const a=points[k],b=points[k+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),n=Math.ceil(len/.45);
    for(let j=0;j<n;j++){const t=j/n,x=a.x+dx*t,z=a.z+dz*t,w=a.width+(b.width-a.width)*t;
     if(x-w<=bounds[0]||x+w>=bounds[2]||z-w<=bounds[1]||z+w>=bounds[3]){prev=null;continue;}
     const i=p.length/3;
     for(let q=0;q<=6;q++){const u=q/6*2-1,px=x-dz/len*w*u,pz=z+dx/len*w*u;const shoulder=Math.pow(Math.max(0,1-u*u),1.2);p.push(px,sample(px,pz)+.012+.12*shoulder*Math.min(1,w)-.045*Math.pow(Math.abs(u),6),pz);uv.push(u*w/1.7,distance/1.7);}
     if(prev!==null)for(let q=0;q<6;q++){const a=prev+q,b=i+q;idx.push(a,a+1,b,b,a+1,b+1);}
     prev=i;distance+=len/n;
    }
   }
  }
  if(!idx.length)continue;
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,variants[v%variants.length]);mesh.name="Tree-matched root network";mesh.userData.barkVariant=v%variants.length;mesh.receiveShadow=true;mesh.castShadow=false;root.add(mesh);detailBatches.push({mesh,x:cell.x,z:cell.z});
 }
 }
}
function forestGroundColor(x,z){
 const shade=.67+.15*Math.sin(x/11+z/14)*Math.cos(z/13)+.11*Math.sin((x-z)/3.9),moss=Math.max(0,Math.sin(x/8.7)*Math.cos(z/11.2));
 return [shade*(1-.17*moss),shade*(1-.02*moss),shade*(.84-.15*moss)];
}
const approachData=createApproachData(heightAt,trail);
export function extendedHeightAt(x,z){return x< -LIMIT?approachData.heightAt(x,z):heightAt(x,z);}
let interiorData=null;
export function getInteriorData(){return interiorData??=extendInteriorData({edgeHeight:heightAt,trail,existingTrees:forestLayout(),rootPaths});}
export function interiorHeightAt(x,z){return x>LIMIT?getInteriorData().heightAt(x,z):extendedHeightAt(x,z);}
export function interiorTestSpawns(){return getInteriorData().destinations.map(d=>({...d,position:[...d.position]}));}
export function approachTestSpawns(){return approachData.destinations.map(d=>({...d,position:[...d.position]}));}
function terrainGeometry(T){
 const p=[],uv=[],ind=[],colors=[];
 for(let j=0;j<=COUNT;j++)for(let i=0;i<=COUNT;i++){
  const x=-LIMIT+i*STEP,z=-LIMIT+j*STEP;
  p.push(x,node(i,j),z);uv.push(x/2.1,z/2.1);
  colors.push(...forestGroundColor(x,z));
 }
 for(let j=0;j<COUNT;j++)for(let i=0;i<COUNT;i++){const a=j*(COUNT+1)+i,b=a+1,c=a+COUNT+1,d=c+1;ind.push(a,c,b,b,c,d);}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setIndex(ind);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
async function material(T,id,repeat=1){
 const loader=new T.TextureLoader(),maps=await Promise.all(["diff","nor_gl","rough"].map(k=>loader.loadAsync(asset(id+"_"+k+".jpg"))));
 for(const tex of maps){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeat,repeat);tex.anisotropy=4;}
 maps[0].colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({map:maps[0],normalMap:maps[1],roughnessMap:maps[2],roughness:1,metalness:0});
}
// Original sculpted tapered ring geometry; buttress flares and curved roots are
// continuous bark geometry, not primitive cylinders or isolated cone crowns.
export function treeGeometry(T,seed,low=false,skipTrunk=false){
 const rand=random(seed),p=[],uv=[],idx=[];
 function tube(points,radii,sides,phase=0,flare=false){
  points=points.map(v=>new T.Vector3(v.x*2.5,v.y*45,v.z*2.5));radii=radii.map(r=>r*2.5);
  const start=p.length/3;let length=0;
  for(let j=0;j<points.length;j++){
   if(j)length+=points[j].distanceTo(points[j-1]);
   const direction=points[Math.min(j+1,points.length-1)].clone().sub(points[Math.max(0,j-1)]).normalize();
   const axis=new T.Vector3(1,0,0);if(Math.abs(direction.dot(axis))>.95)axis.set(0,0,1);
   const a=new T.Vector3().crossVectors(direction,axis).normalize(),b=new T.Vector3().crossVectors(a,direction).normalize();
   for(let k=0;k<=sides;k++){
    const th=k/sides*Math.PI*2,r=radii[j]*(1+.09*Math.sin(5*th+phase)+.065*Math.cos(9*th+phase+j*.21)+.025*Math.sin(17*th+j*.45)+(flare&&j<4?.29*(1-j/4)*Math.pow(Math.abs(Math.cos(3*(th-phase-Math.PI/2))),4):0));
    const v=points[j].clone().addScaledVector(a,r*Math.cos(th)).addScaledVector(b,r*Math.sin(th));p.push(v.x,v.y,v.z);uv.push(k/sides*2*Math.PI*radii[0]/1.7,length/1.7);
   }
  }
  for(let j=0;j<points.length-1;j++)for(let k=0;k<sides;k++){const a=start+j*(sides+1)+k,b=a+1,c=a+sides+1,d=c+1;idx.push(a,c,b,b,c,d);}
 }
 const V=(x,y,z)=>new T.Vector3(x,y,z),phase=rand()*6.28;
 const lean=(rand()-.5)*.16,twist=(rand()-.5)*.12;
 const trunk=[V(0,-.065,0),V(0,0,0),V(.012,.018,-.009),V(.025,.042,-.015),V(.03,.085,0),V(.018,.15,.013),V(-.035,.28,.015),V(lean*.3,.43,twist*.4),V(lean*.65,.62,twist*.7),V(lean,.81,twist),V(lean*.8,.94,twist*1.2),V(lean*.75,1,twist*1.3)];
 // Normalized radius is 1; vertical dimension is independently scaled.
 if(!skipTrunk)tube(trunk,[1.14,1.06,1.00,.94,.88,.83,.74,.62,.47,.30,.14,.018],low?16:32,phase,true);
 const foliage=[];
 // Shared skeleton across LODs. Irregular whorls, curved primaries, tapering secondary branches.
 for(let tier=0;tier<11;tier++){
  const branchRand=random(seed+7919*(tier+1)),y=.32+tier*.062+(branchRand()-.5)*.048;
  const r=(4.85-tier*.365)*(1+branchRand()*.27),n=5+(tier%3);
  for(let j=0;j<n;j++){
   const a=phase+tier*.83+j*6.283/n+(branchRand()-.5)*.34,c=Math.cos(a),s=Math.sin(a);
   const reach=r*(.78+branchRand()*.36),rise=.014+branchRand()*.035;
   const main=[V(0,y,0),V(c*reach*.3,y-.022,s*reach*.3),V(c*reach*.66,y-.014,s*reach*.66),V(c*reach,y+rise,s*reach)];
   tube(main,[.18,.12,.055,.009],low?5:9,a);
   for(let q=0;q<9;q++){
    const t=.26+q*.081,side=q%2?1:-1,beta=a+side*(.54+branchRand()*.42);
    const start=V(c*reach*t,y-.015+rise*t*t,s*reach*t);
    const len=(.75-.38*t)*(.78+branchRand()*.55),end=V(start.x+Math.cos(beta)*len,start.y+.012+branchRand()*.018,start.z+Math.sin(beta)*len);
    if(!low||q%2===0)tube([start,start.clone().lerp(end,.55).add(V(0,-.004,0)),end],[.047,.022,.006],low?4:6,beta);
    for(let k=0;k<3;k++){
     const origin=start.clone().lerp(end,.28+k*.32),bearing=beta+(k-1)*.50+(branchRand()-.5)*.30;
     const length=(.92+branchRand()*.64)*(1-.13*k),width=.47+branchRand()*.30;
     const roll=(branchRand()-.5)*.75;
     if(!low||k===1)foliage.push({origin,bearing,length,width,roll});
    }
   }
   // Needle spray near each primary tip, independent from the branchlet LOD.
   foliage.push({origin:main[2].clone().lerp(main[3],.66),bearing:a,length:.73,width:.36,roll:.25});
  }
 }
 const wood=new T.BufferGeometry();wood.setAttribute("position",new T.Float32BufferAttribute(p,3));wood.setAttribute("uv",new T.Float32BufferAttribute(uv,2));wood.setIndex(idx);wood.computeVertexNormals();
 const fp=[],fu=[],fi=[],fc=[],colors=[new T.Color(0xc4d0b4),new T.Color(0xb5c6a5),new T.Color(0xd3d4b9)];
 // Each card follows an actual twig in 3D. Crossed planes preserve volume viewed from below.
 for(const f of foliage){
  const center=new T.Vector3(f.origin.x*2.5,f.origin.y*45,f.origin.z*2.5);
  const along=new T.Vector3(Math.cos(f.bearing),.24,Math.sin(f.bearing)).normalize().multiplyScalar(f.length*2.5);
  const side=new T.Vector3(-Math.sin(f.bearing),0,Math.cos(f.bearing));
  const normal=new T.Vector3().crossVectors(along,side).normalize();
  const color=colors[Math.floor(rand()*colors.length)];
  for(let k=0;k<2;k++){
   const angle=f.roll+k*Math.PI/2;
   const cross=side.clone().multiplyScalar(Math.cos(angle)*f.width*2.5).addScaledVector(normal,Math.sin(angle)*f.width*2.5);
   const tip=center.clone().add(along),i=fp.length/3;
   for(const v of [center.clone().sub(cross),center.clone().add(cross),tip.clone().add(cross),tip.clone().sub(cross)]){fp.push(v.x,v.y,v.z);fc.push(color.r,color.g,color.b);}
   fu.push(0,0,0,1,1,1,1,0);fi.push(i,i+1,i+2,i,i+2,i+3);
  }
 }
 const leaves=new T.BufferGeometry();leaves.setAttribute("position",new T.Float32BufferAttribute(fp,3));leaves.setAttribute("uv",new T.Float32BufferAttribute(fu,2));leaves.setAttribute("color",new T.Float32BufferAttribute(fc,3));leaves.setIndex(fi);leaves.computeVertexNormals();return {wood,leaves};
}
// Original needle-spray texture (not a new downloaded asset). Fine needles and woody twig,
// alpha-tested, mipmapped; used by both LODs and both device profiles.
export function needleTexture(T){
 const n=256,data=new Uint8Array(n*n*4),rand=random(94133);
 function stroke(x0,y0,x1,y1,w,r,g,b){
  const steps=Math.ceil(Math.hypot(x1-x0,y1-y0)*1.6);
  for(let i=0;i<=steps;i++){const t=i/Math.max(1,steps),x=x0+(x1-x0)*t,y=y0+(y1-y0)*t,rad=Math.max(.65,w*(1-.65*t));
   for(let yy=Math.floor(y-rad);yy<=Math.ceil(y+rad);yy++)for(let xx=Math.floor(x-rad);xx<=Math.ceil(x+rad);xx++){
    if(xx<0||yy<0||xx>=n||yy>=n)continue;const a=Math.round(255*Math.max(0,Math.min(1,rad+.45-Math.hypot(xx-x,yy-y)))),p=(yy*n+xx)*4;
    if(a>data[p+3]){data[p]=r;data[p+1]=g;data[p+2]=b;data[p+3]=a;}
   }
  }
 }
 stroke(4,128,251,130,2.4,103,82,49);
 for(let i=0;i<118;i++){
  const x=10+i*1.92,side=i%2?1:-1,t=x/255,len=(.52+.48*Math.sin(Math.PI*t))*(39+rand()*72),dy=side*len;
  const r=39+Math.floor(rand()*35),g=66+Math.floor(rand()*46),b=27+Math.floor(rand()*25);
  stroke(x,128+(rand()-.5)*7,Math.min(253,x+13+rand()*31),128+dy,2.1+rand()*.9,r,g,b);
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}

function instance(T,root,geo,mat,items,transform){
 const mesh=new T.InstancedMesh(geo,mat,items.length),o=new T.Object3D();
 items.forEach((it,i)=>{transform(o,it);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;
}
function cells(items){const groups=new Map();for(const item of items){const x=Math.floor(item.x/64),z=Math.floor(item.z/64),key=x+","+z;if(!groups.has(key))groups.set(key,{x:(x+.5)*64,z:(z+.5)*64,items:[]});groups.get(key).items.push(item);}return [...groups.values()];}
function scanInstances(T,root,model,items,width,detailBatches,materialOverride=null){
 model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(!Number.isFinite(size.x)||Math.max(size.x,size.z)<.001)throw Error("Invalid scan bounds");
 const scale=width/Math.max(size.x,size.z);
 const offset=new T.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z),S=new T.Matrix4().makeScale(scale,scale,scale);
 model.traverse(n=>{if(!n.isMesh)return;const geometry=n.geometry.clone().applyMatrix4(n.matrixWorld).applyMatrix4(offset).applyMatrix4(S);
 if(materialOverride){const p=geometry.attributes.position,uv=[];const axis=size.x>=size.z;for(let i=0;i<p.count;i++)uv.push((axis?p.getZ(i):p.getX(i))/1.7,(axis?p.getX(i):p.getZ(i))/1.7);geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));}
 for(const cell of cells(items)){const mesh=instance(T,root,geometry,materialOverride||n.material,cell.items,(o,t)=>{o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.yaw||0,0);o.scale.setScalar(t.scale||1);});detailBatches.push({mesh,x:cell.x,z:cell.z});}
 // The same source scan is reused for each material variant; release it after all batches.
 });
}
export async function createEleaScene({THREE:T,worldRoot,onProgress=()=>{},lowMemory=false,sharedGround=null,renderer=null,extendForestQA=false,mountedEastQA=false}){
 if(!T||!worldRoot)throw Error("ELEA context required");
 const root=new T.Group();root.name="Du Weldenvarden · prévia regional";
 let approachCover=null,grassOwner=null,disposed=false,residents=null;
 const owned=new Set(),dispose=()=>{if(disposed)return;disposed=true;residents?.dispose();approachCover?.dispose();grassOwner?.dispose();root.traverse(n=>{if(n.geometry)owned.add(n.geometry);for(const m of (Array.isArray(n.material)?n.material:n.material?[n.material]:[])){owned.add(m);for(const v of Object.values(m))if(v?.isTexture)owned.add(v);}});for(const v of owned)v.dispose?.();worldRoot.remove(root);};
 try{
  onProgress("Carregando materiais aprovados",.1);
  // Same meadow source and canonical QA texture coordinates for either entry.
  let meadow=sharedGround?.material?.map?sharedGround.material:null,meadowOwnership=meadow?"borrowed":"unavailable";
  if(!meadow&&renderer){try{meadow=await loadMeadowAlbedo(T,renderer,lowMemory);if(meadow?.map){owned.add(meadow.map);meadowOwnership="owned";}}catch(e){console.warn("Forest meadow albedo unavailable",e);}}
  const {bark,variants,ground,foliage,records,status}=await forestMaterials(T,owned,meadow?{material:meadow,origin:FOREST_ORIGIN}:null);
  status.meadowOwnership=meadowOwnership;
  let meadowFactory=sharedGround?.meadowFactory||null,grassOwnership=meadowFactory?"borrowed":"unavailable";
  if(!meadowFactory&&renderer){try{grassOwner=await loadMeadowGrass(T,renderer,lowMemory);if(grassOwner){meadowFactory=grassOwner.createField;grassOwnership="owned";}}catch(e){console.warn("Forest approach meadow grass unavailable",e);}}
  const single=records.has("single_root"),moss=records.has("moss_01");
  const scans=await Promise.all([new GLTFLoader().loadAsync(assetURL(single?"single_root.glb":"pine_roots.glb",single)),new GLTFLoader().loadAsync(assetURL("rock_moss_set_01.glb")),moss?new GLTFLoader().loadAsync(assetURL("moss_01.glb",true)):Promise.resolve(null)]);
  status[single?"active":"fallback"].push(single?"single_root":"pine_roots");if(moss)status.active.push("moss_01");
  for(const m of new Set(variants)){m.color.setHex(0xc0a78c);m.normalScale.set(1.25,1.25);m.side=T.DoubleSide;}
  ground.userData.eleaWetGround=true;ground.vertexColors=true;ground.color.setHex(0xc7bcaa);ground.needsUpdate=true;
  const terrain=new T.Mesh(terrainGeometry(T),ground);terrain.receiveShadow=true;root.add(terrain);
  const approachSurfaces=buildWestApproach(T,root,ground,approachData,forestGroundColor);
  const trees=forestLayout(),edgeTrees=approachTreeLayout(approachData),interior=extendForestQA?getInteriorData():null,interiorTrees=interior?.trees||[],sample=interior?interiorHeightAt:extendedHeightAt,interiorSurfaces=interior?buildInteriorSurfaces(T,root,ground,interior,forestGroundColor):[],allTrees=[...trees,...edgeTrees,...interiorTrees],colliders=forestColliders(allTrees),treeBatches=[],detailBatches=[];
  const osilon=interior?.osilon||null;
  const osilonMaterials=osilon?await loadOsilonMaterials(T,owned,variants.at(-1)):null;
  const districtPlan=osilon?osilonDistrictPlan(osilon,sample):null;
  const district=osilon?buildOsilonDistrict(T,root,districtPlan,sample,owned,{...osilonMaterials,ground},lowMemory):null;
  const terracePlan=osilon?osilonTerracePlan(osilon,sample):null;
  const terraces=terracePlan?buildOsilonTerraces(T,root,terracePlan,sample,owned,lowMemory,{...osilonMaterials,ground}):null;
  if(district)colliders.push(...district.colliders,...terraces.colliders);
  const osilonStatus=district?{status:"two-playable-neighborhoods",bounds:[...OSILON_BOUNDS],buildings:district.buildings,lanterns:district.lanternCount,materials:osilonMaterials.status,canonicalPlacement:false,npcPopulationIntegrated:false,npcCount:districtPlan.residents.length+terracePlan.residents.length,neighborhoods:2,terracePaths:terracePlan.paths.length,terraceDraws:terraces.draws}:null;
  const outfit=(name)=>new URL("../../../../assets/regions/east/osilon/"+name+".glb",import.meta.url).href;
  function updateOsilon(dt,p,context){
   if(!district)return;
   const distance=Math.hypot(p.x-osilon.x,p.z-osilon.z);
   district.group.visible=distance<(lowMemory?160:260);
   const terraceDistance=Math.hypot(p.x-terracePlan.center[0],p.z-terracePlan.center[2]);
   terraces.group.visible=terraceDistance<(lowMemory?155:240);
   if(Math.min(distance,terraceDistance)<115&&!residents){
    residents=new NpcRuntime(T,root,{actors:[...districtPlan.residents,...terracePlan.residents],periodId:"osilon-two-neighborhoods"},{colliders,heightAt:sample,lowMemory,visibleDistance:68,simulationDistance:85,modelUrls:{elfOsilon:outfit("elf-osilon")},prepareAmbientClips:osilonResidentClips,prepareAmbientVisual:tintOsilonResident});
    residents.ready.then(({errors}={})=>{if(!disposed&&errors)osilonStatus.npcPopulationIntegrated=!errors.length;}).catch(e=>{if(!disposed)osilonStatus.residentError=String(e);});
   }
   if(residents){
    // Preserve actual world coordinates in the shared runtime; the corridor scene provides both forms.
    residents.update(dt,{player:context?.worldPlayer||context?.player});
    osilonStatus.npcSnapshot=residents.snapshot();
   }
  }
  const interiorStatus=interior?{status:"technical-blockout",bounds:[...INTERIOR_BOUNDS],lengthMeters:INTERIOR_BOUNDS[2]-INTERIOR_BOUNDS[0],cells:interiorSurfaces.length,trees:interiorTrees.length,stage1Trees:interior.stage1Trees,stage2Trees:interior.stage2Trees,stage3Trees:interior.stage3Trees,residentCells:[],canonicalPlacement:false}:null;
  let sourceTrees=null,sourceError=null;
  try{sourceTrees=await loadSourceTrees(T,owned);}catch(error){sourceError=String(error);console.error("Approved source trunks failed to load",error);throw new Error("Du Weldenvarden: falha ao carregar as novas malhas de tronco: "+sourceError);}
  const leaves=new T.MeshStandardMaterial({map:foliage||needleTexture(T),vertexColors:true,roughness:.94,side:T.DoubleSide,alphaTest:.33});
  leaves.userData.eleaFoliage=true;
  bark.side=T.DoubleSide;buildRootSurfaces(T,root,variants,trees,detailBatches);
  if(interior)buildRootSurfaces(T,root,variants,[...trees.filter(t=>t.x>LIMIT-30),...interiorTrees],detailBatches,sample,INTERIOR_BOUNDS);
  for(let i=0;i<4;i++){
   const template=sourceTrees.templates[i%3],g=treeGeometry(T,7123+i*411,false,true),lo=treeGeometry(T,7123+i*411,true,true),items=allTrees.filter(t=>t.variant===i),xf=(o,t)=>{o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.yaw,0);o.scale.set(t.radius/2.5,t.h/45,t.radius/2.5);};
   for(const cell of cells(items)){
    const barkVariant=variants[i%variants.length];
    const meshParts=parts=>parts.map(p=>instance(T,root,p.geometry,p.usesTreeBark?barkVariant:p.material,cell.items,xf));
    const near=[...meshParts(template.near),instance(T,root,g.wood,barkVariant,cell.items,xf),instance(T,root,g.leaves,leaves,cell.items,xf)];
    const far=[...meshParts(template.far),instance(T,root,lo.wood,barkVariant,cell.items,xf),instance(T,root,lo.leaves,leaves,cell.items,xf)];
    if(sourceTrees)for(const p of sourceTrees.baseParts){const mesh=instance(T,root,p.geometry,barkVariant,cell.items,xf);mesh.name="Island Tree original root collar";detailBatches.push({mesh,x:cell.x,z:cell.z});}
    far.forEach(m=>{m.visible=false;m.castShadow=false;});treeBatches.push({x:cell.x,z:cell.z,near,far});
   }
  }
  const treeParity=treeMeshSignature(treeBatches);
  onProgress("Instanciando raízes e rochas",.65);
  const rand=random(9321),rootScans=[[],[],[],[]],rocks=[],mossPatches=[];
  trees.forEach((t,i)=>{
   const a=t.yaw+1.6,x=t.x+Math.cos(a)*t.radius*1.45,z=t.z+Math.sin(a)*t.radius*1.45;
   // A scan extends the outer root, not the trunk collar; match its wood material.
   if(i%2===0){const p=rootPaths(t)[i%6][8],y=heightAt(p.x,p.z);if(Number.isFinite(y)&&!spawnXs.some(s=>Math.hypot(p.x-s,p.z-trail(s))<9)&&Math.hypot(p.x-COMPANION_ARRIVAL.x,p.z-COMPANION_ARRIVAL.z)>COMPANION_ARRIVAL.radius+4)rootScans[t.variant].push({x:p.x,z:p.z,y:y-.32,yaw:t.yaw,scale:.65+t.radius*.075});}
   if(moss)for(let k=0;k<2;k++){const a=t.yaw+k*2.1+rand(),r=t.radius*(1.35+rand()*1.4),x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r,y=heightAt(x,z);if(Number.isFinite(y))mossPatches.push({x,z,y:y-.08,yaw:a,scale:.7+rand()*.65});}
   if(i%3===0){const x=t.x+Math.cos(a+2)*t.radius*2,z=t.z+Math.sin(a+2)*t.radius*2,scale=.55+rand()*.55;if(Number.isFinite(heightAt(x,z))&&!spawnXs.some(s=>Math.hypot(x-s,z-trail(s))<11)){rocks.push({x,z,y:heightAt(x,z)-.08,yaw:a,scale});colliders.push(box(x,z,1.15*scale));}}
  });
  for(let v=0;v<4;v++)if(rootScans[v].length)scanInstances(T,root,scans[0].scene,rootScans[v],single?3.3:2.4,detailBatches,variants[v%variants.length]);scanInstances(T,root,scans[1].scene,rocks,2.4,detailBatches);if(scans[2])scanInstances(T,root,scans[2].scene,mossPatches,1.25,detailBatches);
  const stoneTemplates=normalizeRockTemplates(T,scans[1].scene,owned);
  // Source geometries are not attached; the cloned batches are owned by the scene.
  for(const scan of scans)scan?.scene.traverse(n=>{if(n.geometry)n.geometry.dispose();if(n.material)for(const m of (Array.isArray(n.material)?n.material:[n.material])){owned.add(m);for(const x of Object.values(m))if(x?.isTexture)owned.add(x);}});
  let stumpCount=0;
  if(sourceTrees){
   const stumps=trees.filter((t,i)=>i%17===0).map(t=>{const a=t.yaw+2.7,x=t.x+Math.cos(a)*t.radius*2.0,z=t.z+Math.sin(a)*t.radius*2.0;return {x,z,y:heightAt(x,z)-.12,yaw:a,scale:.8};}).filter(t=>Number.isFinite(t.y)&&!spawnXs.some(s=>Math.hypot(t.x-s,t.z-trail(s))<12)&&Math.hypot(t.x-COMPANION_ARRIVAL.x,t.z-COMPANION_ARRIVAL.z)>COMPANION_ARRIVAL.radius+5&&!colliders.some(b=>t.x>b.minX-1.5&&t.x<b.maxX+1.5&&t.z>b.minZ-1.5&&t.z<b.maxZ+1.5));
   if(stumps.length){scanInstances(T,root,sourceTrees.stump,stumps,2.2,detailBatches);for(const t of stumps)colliders.push(box(t.x,t.z,.65));stumpCount=stumps.length;}
   sourceTrees.stump.traverse(n=>{if(n.geometry)owned.add(n.geometry);if(n.material){owned.add(n.material);for(const t of Object.values(n.material))if(t?.isTexture)owned.add(t);}});
  }
  const approachRoot=new T.Group();approachRoot.name="Du Weldenvarden · shared approach cover";root.add(approachRoot);
  const samplers=createApproachCoverSamplers({heightAt:extendedHeightAt,roadPoints:approachData.roadPoints,colliders});
  approachCover=createApproachCover({samplers,lowMemory,grassFactory:meadowFactory?(spots=>meadowFactory(approachRoot,spots)):null,stoneFactory:stoneTemplates.length?(spots=>createRockField(T,approachRoot,stoneTemplates,spots)):null});
  const coverStatus={...approachCover.snapshot(),grassOwnership,rockSource:"vendored-rock-moss-set-01"};
  const destinations=[...testSpawns(),...approachTestSpawns(),...(interior?interiorTestSpawns():[])];worldRoot.add(root);onProgress("Floresta preparada",1);
  const forestCanopy=mountedEastQA?forestFlightCanopy(allTrees,sample):null;
  return {id:"du-weldenvarden-west",version:interior?"0.8.0-osilon-living-district":"0.7.5-forest-trunk-radius-qa",root,colliders,walkableSurfaces:[{mesh:terrain,bounds:[-LIMIT,-LIMIT,LIMIT,LIMIT]},...approachSurfaces,...interiorSurfaces],heightAt:sample,regionBounds:[approachData.bounds[0],-LIMIT,interior?INTERIOR_BOUNDS[2]:LIMIT,LIMIT],mapFeatures:[{kind:"road",points:[...approachData.roadPoints,...Array.from({length:96},(_,i)=>{const x=-LIMIT+2*LIMIT*(i+1)/96;return [x,trail(x)];}),...(interior?interior.roadPoints.slice(1):[])]},...(districtPlan?[...districtPlan.paths,...terracePlan.paths].map(points=>({kind:"road",points})):[])],companionLandingSites:[COMPANION_ARRIVAL,...(mountedEastQA&&osilon?[{id:"osilon-mounted-clearing",label:"Clareira de pouso · Osilon",x:osilon.x,z:osilon.z,radius:osilon.radius}]:[])],flightCanopyAt:forestCanopy?(x,z,r)=>Math.max(forestCanopy(x,z,r),district?.canopyAt(x,z,r)??-Infinity,terraces?.canopyAt(x,z,r)??-Infinity):null,spawnPoints:[destinations[0]],testDestinations:destinations,pointsOfInterest:[...destinations.map(d=>({id:d.id,name:d.label,position:d.position})),...((districtPlan?.buildings||[]).map(b=>({id:"osilon-"+b.id,name:b.name,position:b.position}))),...(terracePlan?.landmarks||[])],portals:[],interactables:[],audioProfile:{surfaceAt:()=>"dirt",acousticAt(x,z){let localTrees=0;for(const t of allTrees){if((t.x-x)**2+(t.z-z)**2<24**2)localTrees++;}const canopy=Math.min(1,localTrees/7);return {canopy,exposure:0,zone:canopy>.48?"woodland":"open"};}},environmentProfile:{fallbackSky:0x84978c,fog:{color:0x495b48,near:75,far:310},hemisphere:{sky:0x91a58f,ground:0x3e352b,intensity:.52},sun:{color:0xffe1b3,intensity:1.28,position:[-80,110,55]},exposure:.76,cinematic:{contrast:1.13,saturation:1.02,ao:.42,bloom:.025,particles:{density:.85,color:0xd4c9a7},heightFog:{density:.0007,falloff:.035,color:0x65735c}}},assetStatus:{treeParity,osilon:osilonStatus,interiorExtension:interiorStatus,approachCover:coverStatus,westApproach:{status:"technical-blockout",lengthMeters:768,cells:4,continuousToForest:true,connectedToPalancar:false,edgeTrees:edgeTrees.length,composition:"progressive approved tree instances; visual QA pending"},terrain:"heightfield-triangulated-with-root-relief",trees:trees.length,treeDesign:"Original Fir Tree trunk geometry, previous approved canopy retained; Island collar disabled after visual QA",sourceTreeMeshes:{active:true,mode:"source-trunks-only",sourceCanopyActive:false,islandCollarActive:false,templates:sourceTrees?.templates.map(t=>t.source)||[],fit:sourceTrees.templates.map(t=>({source:t.source,...t.fit,...t.proportions})),stumps:stumpCount,error:sourceError,pending:sourceTrees?.manifest.pending||[]},rootMaterialContinuity:true,replacementAssets:status,mossPatches:mossPatches.length,rootPaths:roots.length,bark:status.active.filter(x=>/bark/.test(x)),ground:status.active.filter(x=>/ground|forest_leaves/.test(x)),roots:single?"single_root + walkable root network":"pine_roots + walkable root network",rocks:"rock_moss_set_01",fauna:"not-yet-integrated"},update(dt,context){const p=context?.player?.root?.position;if(!p)return;updateOsilon(dt,p,context);if(interiorStatus){interiorStatus.residentCells=[];interiorSurfaces.forEach((s,i)=>{const dx=Math.max(s.bounds[0]-p.x,0,p.x-s.bounds[2]);s.mesh.visible=dx<(lowMemory?420:900);if(s.mesh.visible)interiorStatus.residentCells.push(i);});}approachCover.update(p.x,p.z,context.camera,dt);Object.assign(coverStatus,approachCover.snapshot());for(const b of treeBatches){const distance=Math.hypot(p.x-b.x,p.z-b.z),near=distance<(lowMemory?35:sourceTrees?55:75);b.near.forEach(m=>m.visible=near);b.far.forEach(m=>m.visible=!near&&distance<(lowMemory?650:2200));}for(const b of detailBatches){const near=Math.hypot(p.x-b.x,p.z-b.z)<(lowMemory?65:120);b.mesh.visible=near;}},dispose};
 }catch(error){dispose();throw error;}
}
