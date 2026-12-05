// Reversible QA extension of the existing woodland; not canonical distances.
import {sampleTerrainHeight} from "../terrain-prototype.mjs?v=east-forest-v1";
import {createOsilonPlan,OSILON_BOUNDS} from "./osilon-layout.mjs?v=osilon-site-qa-v1";
export const FIRST_INTERIOR_BOUNDS=Object.freeze([192,-192,576,192]);
export const SECOND_INTERIOR_BOUNDS=Object.freeze([576,-192,960,192]);
export const INTERIOR_BOUNDS=Object.freeze([192,-192,1344,192]);
export const INTERIOR_CELL_WIDTH=192;
const [X0,Z0,X1,Z1]=INTERIOR_BOUNDS,STEP=1.5,NX=(X1-X0)/STEP,NZ=(Z1-Z0)/STEP;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function createInteriorData({edgeHeight,trail,existingTrees,rootPaths,bounds=FIRST_INTERIOR_BOUNDS,seed=914035,spawnXs=[204,480],keyStart=56,excludeTree=()=>false,gradeGround=(x,z,y)=>y,regionLabel="Du Weldenvarden",labels=["Continuação do bosque","Interior de Du Weldenvarden"],shortLabels=["Continuação do bosque","Interior da floresta"]}){
 const [X0,Z0,X1,Z1]=bounds,NX=(X1-X0)/STEP,NZ=(Z1-Z0)/STEP;
 const trees=[];
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let x=X0+10;x<=X1-12;x+=18)for(let z=Z0+12;z<=Z1-12;z+=18){
  const xx=x+(rand()-.5)*9,zz=z+(rand()-.5)*9,radius=4.1+rand()*.8,h=65+rand()*18,yaw=rand()*Math.PI*2,variant=Math.floor(rand()*4);
  if(xx<X0+6||xx>X1-9||Math.abs(zz)>180||Math.abs(zz-trail(xx))<4.2+radius*1.45)continue;
  if(excludeTree(xx,zz,radius))continue;
  if(spawnXs.some(s=>Math.hypot(xx-s,zz-trail(s))<14+radius))continue;
  if([...existingTrees,...trees].some(t=>Math.hypot(xx-t.x,zz-t.z)<(radius+t.radius)*1.38))continue;
  trees.push({x:xx,z:zz,radius,h,yaw,variant});
 }
 const grid=new Float32Array((NX+1)*(NZ+1)),relief=new Float32Array(grid.length),edge=Array.from({length:NZ+1},(_,j)=>edgeHeight(X0,Z0+j*STEP));
 if(!edge.every(Number.isFinite))throw Error("Missing interior seam");
 const at=(i,j)=>grid[j*(NX+1)+i];
 const base=(x,z)=>sampleTerrainHeight(x,z)+.38*Math.sin(x/3.8+z/5.9)*Math.cos(z/4.9)+.28*Math.cos((x-z)/8.1);
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=X0+i*STEP,z=Z0+j*STEP,w=smooth((x-X0)/48);grid[j*(NX+1)+i]=i===0?edge[j]:edge[j]*(1-w)+gradeGround(x,z,base(x,z))*w;}
 // Existing root relief is continued using the same root paths and local ridge profile.
 for(const tree of [...existingTrees.filter(t=>t.x>X0-30),...trees])for(const path of rootPaths(tree))for(let k=1;k<path.length;k++){
  const a=path[k-1],b=path[k],dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz,w=Math.max(a.width,b.width)*1.2;
  for(let j=Math.max(0,Math.floor((Math.min(a.z,b.z)-w-Z0)/STEP));j<=Math.min(NZ,Math.ceil((Math.max(a.z,b.z)+w-Z0)/STEP));j++)for(let i=Math.max(1,Math.floor((Math.min(a.x,b.x)-w-X0)/STEP));i<=Math.min(NX,Math.ceil((Math.max(a.x,b.x)+w-X0)/STEP));i++){
   const x=X0+i*STEP,z=Z0+j*STEP,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/len,0,1),d=Math.hypot(x-a.x-t*dx,z-a.z-t*dz),width=a.width+(b.width-a.width)*t;
   if(d<width){const q=1-(d/width)**2,v=(a.rise+(b.rise-a.rise)*t)*q*q*smooth((x-X0)/18);const idx=j*(NX+1)+i;relief[idx]=Math.max(relief[idx],v);}
  }
 }
 for(let j=0;j<=NZ;j++)for(let i=1;i<=NX;i++)grid[j*(NX+1)+i]+=relief[j*(NX+1)+i];
 function heightAt(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<X0||x>X1||z<Z0||z>Z1)return NaN;
  const u=(x-X0)/STEP,v=(z-Z0)/STEP,i=Math.min(NX-1,Math.floor(u)),j=Math.min(NZ-1,Math.floor(v)),a=u-i,b=v-j,A=at(i,j),B=at(i+1,j),C=at(i,j+1),D=at(i+1,j+1);
  return a+b<=1?A+(B-A)*a+(C-A)*b:D+(C-D)*(1-a)+(B-D)*(1-b);
 }
 return {heightAt,at,trees:trees.map(t=>({...t,y:heightAt(t.x,t.z)})),roadPoints:Array.from({length:(X1-X0)/4+1},(_,i)=>{const x=X0+4*i;return [x,trail(x)];}),destinations:spawnXs.map((x,i)=>({key:keyStart+i,id:"dwv-interior-qa-"+(keyStart-56+i),label:labels[i]+" (QA)",shortLabel:shortLabels[i],regionLabel,position:[x,heightAt(x,trail(x)),trail(x)],yaw:-Math.PI/2,technical:true}))};
}
export function extendInteriorData(options){
 const first=createInteriorData(options),boundary=FIRST_INTERIOR_BOUNDS[2],offset=(boundary-X0)/STEP;
 const next=createInteriorData({...options,bounds:SECOND_INTERIOR_BOUNDS,edgeHeight:first.heightAt,existingTrees:[...options.existingTrees,...first.trees],seed:914036,spawnXs:[588,864],keyStart:58,labels:["Continuidade do interior","Floresta profunda"],shortLabels:["Continuidade do interior","Floresta profunda"]});
 const osilon=createOsilonPlan(options.trail),end=SECOND_INTERIOR_BOUNDS[2],offset2=(end-X0)/STEP;
 const site=createInteriorData({...options,bounds:OSILON_BOUNDS,edgeHeight:next.heightAt,existingTrees:[...options.existingTrees,...first.trees,...next.trees],seed:914037,spawnXs:[972,1176,1248],keyStart:60,labels:["Aproximação de Osilon","Limite da clareira de Osilon","Osilon · núcleo reservado"],shortLabels:["Aproximação de Osilon","Clareira de Osilon","Osilon · núcleo QA"],regionLabel:"Osilon · implantação técnica",excludeTree:osilon.excludeTree,gradeGround:osilon.gradeGround});
 return {heightAt:(x,z)=>x<=boundary?first.heightAt(x,z):x<=end?next.heightAt(x,z):site.heightAt(x,z),at:(i,j)=>i<=offset?first.at(i,j):i<=offset2?next.at(i-offset,j):site.at(i-offset2,j),trees:[...first.trees,...next.trees,...site.trees],roadPoints:[...first.roadPoints,...next.roadPoints.slice(1),...site.roadPoints.slice(1)],destinations:[...first.destinations,...next.destinations,...site.destinations],stage1Trees:first.trees.length,stage2Trees:next.trees.length,stage3Trees:site.trees.length,osilon};
}
export function buildInteriorSurfaces(T,root,material,data,color){
 const surfaces=[],columns=INTERIOR_CELL_WIDTH/STEP;
 for(let k=0;k<(X1-X0)/INTERIOR_CELL_WIDTH;k++){
  const p=[],uv=[],colors=[],idx=[],stride=columns+1;
  for(let j=0;j<=NZ;j++)for(let i=0;i<=columns;i++){const x=X0+(k*columns+i)*STEP,z=Z0+j*STEP;p.push(x,data.at(k*columns+i,j),z);uv.push(x/2.1,z/2.1);colors.push(...color(x,z));}
  for(let j=0;j<NZ;j++)for(let i=0;i<columns;i++){const a=j*stride+i,b=a+1,c=a+stride,d=c+1;idx.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.name="Du Weldenvarden · interior QA cell "+k;mesh.receiveShadow=true;root.add(mesh);surfaces.push({mesh,bounds:[X0+k*INTERIOR_CELL_WIDTH,Z0,X0+(k+1)*INTERIOR_CELL_WIDTH,Z1]});
 }
 return surfaces;
}
