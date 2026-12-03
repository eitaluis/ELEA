// Survey / technical blockout only. No canonical length, final roads, or live
// interregional travel implied. Both boundaries come from the active scene samplers.
import {createRegionFrame} from "../../core/region-frame.mjs?v=forest-grove-view-v1";
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
const bracket=(a,n)=>{let lo=0,hi=a.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(a[m]<=n)lo=m;else hi=m;}return lo;};
export const LINK_CELL=2048,LINK_ROW=64;
export function createEastLink({plains,forest,forestOrigin}){
 if(!plains?.bounds||!plains.zs||typeof plains.heightAt!=="function"||!forest?.bounds||typeof forest.heightAt!=="function")throw Error("Missing live boundary samplers");
 const west=createRegionFrame("palancar",[0,0,0]),east=createRegionFrame("du-weldenvarden-west",forestOrigin);
 const pb=west.worldBounds(plains.bounds),fb=east.worldBounds(forest.bounds),x0=pb[2],x1=fb[0],length=x1-x0;
 if(length<4096)throw Error("Forest placement overlaps plains");
 const hEast=east.worldHeight(forest.heightAt);
 const z0=pb[1],z1=pb[3],z2=fb[1],z3=fb[3];
 // Include all original breakpoints, not a visually close resampling.
 const knots=[...plains.zs.map(z=>(z-z0)/(z1-z0)),...Array.from({length:257},(_,i)=>i/256)];
 const vs=[...new Set(knots)].sort((a,b)=>a-b);
 if(vs[0]!==0||vs.at(-1)!==1)throw Error("Incomplete seam");
 const westY=vs.map(v=>plains.heightAt(x0,mix(z0,z1,v))),eastY=vs.map(v=>hEast(x1,mix(z2,z3,v)));
 if(![...westY,...eastY].every(Number.isFinite))throw Error("Incomplete height boundary");
 const westMid=plains.heightAt(x0,(z0+z1)/2),eastMid=hEast(x1,(z2+z3)/2);
 const cells=Math.ceil(length/LINK_CELL),n=cells*(LINK_CELL/LINK_ROW);
 const xs=Array.from({length:n+1},(_,i)=>i===n?x1:mix(x0,x1,i/n));
 function crossSection(x){const t=smooth((x-x0)/length);return [mix(z0,z2,t),mix(z1,z3,t)];}
 function row(i){const x=xs[i],d=x-x0,[lo,hi]=crossSection(x),t=d/length;
  const w=smooth(d/768),e=smooth((x1-x)/768),base=mix(westMid,eastMid,smooth(t));
  return vs.map((v,j)=>{const z=mix(lo,hi,v);
   const plain=base+.24*Math.sin(d/430)*Math.sin(v*9)+.12*Math.sin(d/187+v*11);
   const y=i===0?westY[j]:i===n?eastY[j]:mix(mix(plain,westY[j],1-w),eastY[j],1-e);
   return [x,y,z];});
 }
 const rowCache=new Map();function cached(i){if(!rowCache.has(i)){rowCache.set(i,row(i));if(rowCache.size>8)rowCache.delete(rowCache.keys().next().value);}return rowCache.get(i);}
 function heightAt(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<x0||x>x1)return NaN;
  const i=bracket(xs,x),t=(x-xs[i])/(xs[i+1]-xs[i]),a=cached(i),b=cached(i+1);
  const lo=mix(a[0][2],b[0][2],t),hi=mix(a.at(-1)[2],b.at(-1)[2],t);
  if(z<lo-1e-8||z>hi+1e-8)return NaN;
  const j=bracket(vs,clamp((z-lo)/(hi-lo))),A=a[j],B=b[j],C=a[j+1],D=b[j+1];
  const low=mix(A[2],B[2],t),diagonal=mix(C[2],B[2],t),high=mix(C[2],D[2],t);
  if(z<=diagonal){const f=(z-low)/(C[2]-A[2]);return A[1]+(B[1]-A[1])*t+(C[1]-A[1])*f;}
  const f=(high-z)/(D[2]-B[2]);return D[1]+(C[1]-D[1])*(1-t)+(B[1]-D[1])*f;
 }
 const cellBounds=Array.from({length:cells},(_,i)=>{const a=xs[i*32],b=xs[(i+1)*32],u=crossSection(a),v=crossSection(b);return [a,Math.min(u[0],v[0]),b,Math.max(u[1],v[1])];});
 function buildCell(T,id,material){
  if(!Number.isInteger(id)||id<0||id>=cells)throw Error("Invalid corridor cell");
  const p=[],uv=[],idx=[],columns=vs.length,first=id*32,origin=xs[first];
  for(let i=0;i<=32;i++)for(const [x,y,z] of row(first+i)){p.push(x-origin,y,z);uv.push(x/2,z/2);}
  for(let i=0;i<32;i++)for(let j=0;j<columns-1;j++){const a=i*columns+j,b=a+columns,c=a+1,d=b+1;idx.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));const uvAttribute=new T.Float32BufferAttribute(uv,2);g.setAttribute("uv",uvAttribute);g.setAttribute("uv2",uvAttribute);g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.position.x=origin;mesh.name="TEMPORARY eastern corridor cell "+id;mesh.receiveShadow=true;return mesh;
 }
 return {west,east,x0,x1,length,cells,vs,xs,cellBounds,crossSection,row,heightAt,buildCell,provisional:true};
}
// Shared caller supplies the already approved technical material. Only nearby
// cell meshes are resident. This does not instantiate or replace an actor.
export function createEastLinkStream(T,root,material,link,{loadDistance=2300,unloadDistance=3000}={}){
 if(loadDistance<0||unloadDistance<loadDistance)throw Error("Invalid streaming radii");
 const resident=new Map();
 function gap(b,x,z){return Math.hypot(Math.max(b[0]-x,x-b[2],0),Math.max(b[1]-z,z-b[3],0));}
 function remove(id){const mesh=resident.get(id);root.remove(mesh);mesh.geometry.dispose();resident.delete(id);}
 return {update(x,z){if(!Number.isFinite(x)||!Number.isFinite(z))return;
  for(const [id] of resident)if(gap(link.cellBounds[id],x,z)>unloadDistance)remove(id);
  for(let i=0;i<link.cells;i++)if(!resident.has(i)&&gap(link.cellBounds[i],x,z)<=loadDistance){const mesh=link.buildCell(T,i,material);root.add(mesh);resident.set(i,mesh);}
 },snapshot:()=>({resident:[...resident.keys()],total:link.cells}),dispose(){for(const [id] of resident)remove(id);}};
}
