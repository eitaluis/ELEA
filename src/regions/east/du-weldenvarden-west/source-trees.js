// Real approved source meshes. Adapt proportions; preserve original branches,
 // UVs and leaf material. No procedural trunk/branch geometry on imported trees.
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
const base=new URL("../../../../assets/regions/east/du-weldenvarden/v3/",import.meta.url);
const url=name=>new URL(name,base).href;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function collect(T,node,owned){
 node.updateWorldMatrix(true,true);const parts=[];
 node.traverse(n=>{if(!n.isMesh)return;
  const geometry=n.geometry.clone().applyMatrix4(n.matrixWorld);
  const material=n.material;
  if(Array.isArray(material))throw Error("Unexpected multi-material mesh; GLTFLoader must split primitives");
  owned.add(geometry);owned.add(n.geometry);owned.add(material);
  for(const v of Object.values(material))if(v?.isTexture)owned.add(v);
  parts.push({geometry,material,name:material.name||n.name});
 });
 return parts;
}
function bounds(T,parts){const box=new T.Box3();for(const p of parts){p.geometry.computeBoundingBox();box.union(p.geometry.boundingBox);}return box;}
function isLeaf(p){return /twig|leaf|leaves|foliage/i.test(p.name)||p.material.transparent||p.material.alphaTest>0;}
function isTrunk(p){return /trunk/i.test(p.name);}
function treeNodes(scene){const found=[];scene.traverse(n=>{if(/fir_tree_01_[abc](?:_LOD\d+)?$/i.test(n.name))found.push(n);});if(found.length!==3)throw Error("Expected three original Fir Tree nodes, found "+found.length);return found.sort((a,b)=>a.name.localeCompare(b.name));}
export function normalization(T,parts){
 const box=bounds(T,parts),h=box.max.y-box.min.y;
 if(!Number.isFinite(h)||h<1)throw Error("Invalid source tree bounds");
 const trunk=parts.filter(isTrunk);if(!trunk.length)throw Error("Missing original trunk primitive");
 const low=[];
 for(const p of trunk){const a=p.geometry.attributes.position;for(let i=0;i<a.count;i++){const y=(a.getY(i)-box.min.y)/h;if(y>.025&&y<.17)low.push([a.getX(i),a.getZ(i)]);}}
 if(low.length<8)throw Error("Insufficient lower trunk samples");
 const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
 const cx=median(low.map(p=>p[0])),cz=median(low.map(p=>p[1]));
 const rs=low.map(p=>Math.hypot(p[0]-cx,p[1]-cz)).sort((a,b)=>a-b);
 const r=rs[Math.floor(rs.length*.86)],crown=Math.max(Math.abs(box.min.x-cx),Math.abs(box.max.x-cx),Math.abs(box.min.z-cz),Math.abs(box.max.z-cz));
 if(r<.025||crown<r)throw Error("Invalid source trunk radius");
 return {cx,cz,y:box.min.y,h,r,crown};
}
// Keep original triangle topology and preserve the bark mapping.
// UV seam is split per triangle to avoid a long stretched stripe.
export function trunkUV(T,geometry){
 const g=geometry.index?geometry.toNonIndexed():geometry.clone(),a=g.attributes.position,uv=new Float32Array(a.count*2);
 for(let i=0;i<a.count;i+=3){
  const angles=[0,1,2].map(k=>Math.atan2(a.getZ(i+k),a.getX(i+k)));
  for(let k=1;k<3;k++){while(angles[k]-angles[0]>Math.PI)angles[k]-=2*Math.PI;while(angles[k]-angles[0]<-Math.PI)angles[k]+=2*Math.PI;}
  for(let k=0;k<3;k++){uv[(i+k)*2]=angles[k]*2.5/1.7;uv[(i+k)*2+1]=a.getY(i+k)/1.7;}
 }
 g.setAttribute("uv",new T.BufferAttribute(uv,2));return g;
}
// Restore the approved body radius without uniformly shrinking the entire
// trunk to accommodate exceptional root flare/lean. Continuous monotone
// radial mapping, identical in both LODs; original topology stays intact.
export const TRUNK_REFERENCE_RADIUS=2.5;
export const TRUNK_GROUND_CAP=2.8;
export function trunkRadiusAt(rawRadius,y){
 const cap=TRUNK_GROUND_CAP+(8.5-TRUNK_GROUND_CAP)*smooth(.20,.55,y);
 if(rawRadius<=TRUNK_REFERENCE_RADIUS)return rawRadius;
 const headroom=cap-TRUNK_REFERENCE_RADIUS;
 return TRUNK_REFERENCE_RADIUS+headroom*(-Math.expm1(-(rawRadius-TRUNK_REFERENCE_RADIUS)/headroom));
}
export function trunkFit(parts,n){
 let full=0,body=0,adaptedExtent=0,adaptedBodyExtent=0,groundExtent=0;
 const scale=TRUNK_REFERENCE_RADIUS/n.r;
 if(!Number.isFinite(scale)||scale<=0)throw Error("Invalid source trunk scale");
 for(const p of parts.filter(isTrunk)){
  const a=p.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   const r=Math.hypot(a.getX(i)-n.cx,a.getZ(i)-n.cz),y=(a.getY(i)-n.y)/n.h,adapted=trunkRadiusAt(r*scale,y);
   full=Math.max(full,r);adaptedExtent=Math.max(adaptedExtent,adapted);
   if(y>=.018&&y<=.09){body=Math.max(body,r);adaptedBodyExtent=Math.max(adaptedBodyExtent,adapted);}
   if(y<=.20)groundExtent=Math.max(groundExtent,adapted);
  }
 }
 if(!Number.isFinite(full)||full<=0||!Number.isFinite(body))throw Error("Invalid source trunk dimensions");
 return {mode:"reference-radius-local-flare-cap",scale,originalRadius:n.r,sourceExtent:full,sourceBodyExtent:body,adaptedExtent,adaptedBodyExtent,groundExtent};
}
export function measureTrunkProportions(fit){
 const reference=TRUNK_REFERENCE_RADIUS,actual=trunkRadiusAt(fit.originalRadius*fit.scale,.1);
 return {referenceRadius:reference,actualRadius:actual,radiusRatio:actual/reference,uncappedScale:reference/fit.originalRadius,bodyExtentAtReference:fit.sourceBodyExtent*reference/fit.originalRadius,fullExtentAtReference:fit.sourceExtent*reference/fit.originalRadius};
}
function adapt(T,parts,n,fit,owned){
 return parts.filter(isTrunk).map(p=>{
  const a=p.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   const y=(a.getY(i)-n.y)/n.h,x=(a.getX(i)-n.cx)*fit.scale,z=(a.getZ(i)-n.cz)*fit.scale,r=Math.hypot(x,z),k=r>0?trunkRadiusAt(r,y)/r:1;
   a.setXYZ(i,x*k,y*45-.32,z*k);
  }
  a.needsUpdate=true;p.geometry.computeVertexNormals();
  const g=trunkUV(T,p.geometry);g.computeBoundingBox();g.computeBoundingSphere();owned.add(g);
  if(!g.attributes.position.array.every(Number.isFinite))throw Error("Nonfinite adapted trunk");
  return {...p,geometry:g,usesTreeBark:true};
 });
}
function collar(T,parts,owned){
 const wood=parts.filter(p=>!isLeaf(p)&&!/branches/i.test(p.name));if(!wood.length)throw Error("Missing Island Tree trunk mesh");
 const box=bounds(T,wood),h=box.max.y-box.min.y;
 // Keep the original gnarled lower wood only; no tropical foliage or crown.
 const cutoff=box.min.y+h*.29,lowBox=new T.Box3();
 for(const p of wood){const a=p.geometry.attributes.position;for(let i=0;i<a.count;i++)if(a.getY(i)<=cutoff)lowBox.expandByPoint(new T.Vector3().fromBufferAttribute(a,i));}
 const center=lowBox.getCenter(new T.Vector3()),size=lowBox.getSize(new T.Vector3());
 if(!Number.isFinite(size.x)||size.y<.05||Math.max(size.x,size.z)<.05)throw Error("Invalid Island Tree root section");
 const result=[];
 for(const p of wood){const src=p.geometry.index?p.geometry.toNonIndexed():p.geometry.clone(),a=src.attributes.position,positions=[];
  for(let i=0;i<a.count;i+=3){if(Math.max(a.getY(i),a.getY(i+1),a.getY(i+2))>cutoff)continue;
   for(let k=0;k<3;k++){const j=i+k,y=clamp((a.getY(j)-lowBox.min.y)/size.y,0,1),t=smooth(.30,.88,y),s=(8.3/Math.max(size.x,size.z))*(1-.64*t);positions.push((a.getX(j)-center.x)*s,5.3*y-.8,(a.getZ(j)-center.z)*s);}
  }
  src.dispose();if(!positions.length)continue;const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));const mapped=trunkUV(T,g);g.dispose();mapped.computeVertexNormals();mapped.computeBoundingSphere();owned.add(mapped);result.push({geometry:mapped,usesTreeBark:true});
 }
 if(!result.length)throw Error("Empty source root collar");return result;
}
export async function loadSourceTrees(T,owned){
 const response=await fetch(url("manifest.json"),{cache:"no-cache"});if(!response.ok)throw Error("Missing source tree manifest");
 const manifest=await response.json(),ids=new Set(manifest.assets.map(a=>a.id));
 for(const id of ["fir_tree_01","island_tree_01","tree_stump_01"])if(!ids.has(id))throw Error("Missing approved source mesh "+id);
 const loader=new GLTFLoader();
 const [near,far,stump]=await Promise.all(["fir_tree_01_near.glb","fir_tree_01_far.glb","tree_stump_01_near.glb"].map(f=>loader.loadAsync(url(f))));
 const nearNodes=treeNodes(near.scene),farNodes=treeNodes(far.scene),templates=[];
 for(let i=0;i<3;i++){const a=collect(T,nearNodes[i],owned),b=collect(T,farNodes[i],owned),n=normalization(T,a),fit=trunkFit([...a,...b],n);templates.push({near:adapt(T,a,n,fit,owned),far:adapt(T,b,n,fit,owned),source:nearNodes[i].name,fit,proportions:measureTrunkProportions(fit)});}
 if(templates.some(t=>!t.near.length||!t.far.length))throw Error("Missing original trunk geometry");
 // Island collar remains imported but disabled: prior visual QA found floating flaps.
 return {templates,baseParts:[],stump:stump.scene,manifest};
}
