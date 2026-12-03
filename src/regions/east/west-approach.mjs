// Technical blockout for the western forest approach, not canonical geography
// or final environment art. All coordinates are in the existing forest frame.
// The forest itself owns its boundary heights; never resample its noise.
export const APPROACH_BOUNDS=Object.freeze([-960,-192,-192,192]);
export const APPROACH_CELL_WIDTH=192;
export const STEP_X=6,STEP_Z=1.5;
const [X0,Z0,X1,Z1]=APPROACH_BOUNDS,NX=(X1-X0)/STEP_X,NZ=(Z1-Z0)/STEP_Z;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function createApproachData(forestHeight,forestTrail){
 if(typeof forestHeight!=="function"||typeof forestTrail!=="function")throw Error("Forest seam samplers required");
 const edgeTrail=forestTrail(X1),edgeGrade=forestTrail(X1+.5)-forestTrail(X1-.5);
 // Approach from the west; the curve matches the existing trail at the seam.
 function roadZ(x){const d=x-X1;return edgeTrail+edgeGrade*d*Math.exp(d/75)+19*Math.sin(d/160)*smooth(-d/100);}
 const edge=Array.from({length:NZ+1},(_,j)=>forestHeight(X1,Z0+j*STEP_Z));
 if(!edge.every(Number.isFinite))throw Error("Missing forest edge");
 const roadY=forestHeight(X1,edgeTrail);
 const grid=new Float32Array((NX+1)*(NZ+1));
 const at=(i,j)=>grid[j*(NX+1)+i];
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){
  const x=X0+i*STEP_X,z=Z0+j*STEP_Z,d=X1-x;
  const w=smooth(d/120),distance=Math.abs(z-roadZ(x)),shoulder=smooth((distance-4)/35);
  const grade=roadY+1.6*Math.sin(d/105)+1.2*Math.sin(d/41);
  const hills=grade+shoulder*(4.4*Math.sin(x/64+z/78)+2.6*Math.cos(z/51-x/106)+.8*Math.sin((x-z)/14));
  grid[j*(NX+1)+i]=i===NX?edge[j]:mix(edge[j],hills,w);
 }
 function heightAt(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<X0||x>X1||z<Z0||z>Z1)return NaN;
  const u=(x-X0)/STEP_X,v=(z-Z0)/STEP_Z,i=Math.min(NX-1,Math.floor(u)),j=Math.min(NZ-1,Math.floor(v)),a=u-i,b=v-j;
  const A=at(i,j),B=at(i+1,j),C=at(i,j+1),D=at(i+1,j+1);
  return a+b<=1?A+(B-A)*a+(C-A)*b:D+(C-D)*(1-a)+(B-D)*(1-b);
 }
 const destinations=[[-900,41,"approach-west","Aproximação oeste"],[-420,42,"approach-forest","Caminho para a floresta"]].map(([x,key,id,shortLabel])=>{
  const z=roadZ(x);return {key,id,label:shortLabel+" (blockout)",shortLabel,regionLabel:"Aproximação de Du Weldenvarden",position:[x,heightAt(x,z),z],yaw:-Math.PI/2,technical:true};
 });
 return {heightAt,roadZ,at,destinations,roadPoints:Array.from({length:NX+1},(_,i)=>{const x=X0+i*STEP_X;return [x,roadZ(x)];}),bounds:[...APPROACH_BOUNDS]};
}
// 4 render cells; shared height buffer and edge samples prevent geometric cracks.
// Reuse the already-approved forest ground material for technical QA only.
export function buildWestApproach(T,root,ground,data,forestColor){
 const surfaces=[];
 const cellColumns=APPROACH_CELL_WIDTH/STEP_X;
 for(let c=0;c<4;c++){
  const p=[],uv=[],col=[],idx=[],stride=cellColumns+1;
  for(let j=0;j<=NZ;j++)for(let i=0;i<=cellColumns;i++){
   const k=c*cellColumns+i,x=X0+k*STEP_X,z=Z0+j*STEP_Z;
   p.push(x,data.at(k,j),z);uv.push(x/2.1,z/2.1);
   const blend=smooth((X1-x)/120),distance=Math.abs(z-data.roadZ(x)),track=1-smooth((distance-2.6)/5);
   const field=.71+.10*Math.sin(x/36+z/41)*Math.cos(z/27);
   const plain=[field*(.97+.08*track),field*(.92+.09*track),field*(.71+.17*track)];
   const edge=forestColor(x,z);for(let n=0;n<3;n++)col.push(mix(edge[n],plain[n],blend));
  }
  for(let j=0;j<NZ;j++)for(let i=0;i<cellColumns;i++){const a=j*stride+i,b=a+1,d=a+stride+1,c=a+stride;idx.push(a,c,b,b,c,d);}
  const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(p,3));geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geometry.setAttribute("color",new T.Float32BufferAttribute(col,3));geometry.setIndex(idx);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const mesh=new T.Mesh(geometry,ground);mesh.name="Western approach · technical blockout cell "+c;mesh.receiveShadow=true;root.add(mesh);
  surfaces.push({mesh,bounds:[X0+c*APPROACH_CELL_WIDTH,Z0,X0+(c+1)*APPROACH_CELL_WIDTH,Z1]});
 }
 return surfaces;
}

// Reuse the approved forest tree templates, with progressively closer stands.
// Technical composition preview; no new model/material or canonical species claim.
export function approachTreeLayout(data){
 const trees=[];let seed=198427;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let x=-925;x<=-218;x+=27)for(let z=-165;z<=165;z+=27){
  const xx=x+(rand()-.5)*15,zz=z+(rand()-.5)*15;
  const depth=smooth((xx+940)/748),chance=.06+.76*depth;
  if(rand()>chance)continue;
  const radius=1.05+depth*1.65+rand()*.45,h=20+depth*34+rand()*8;
  if(xx>-208||Math.abs(zz-data.roadZ(xx))<13+radius*2)continue;
  if(data.destinations.some(d=>Math.hypot(xx-d.position[0],zz-d.position[2])<20+radius))continue;
  if(trees.some(t=>Math.hypot(xx-t.x,zz-t.z)<(radius+t.radius)*2.2))continue;
  const y=data.heightAt(xx,zz);if(!Number.isFinite(y))continue;
  trees.push({x:xx,y,z:zz,radius,h,yaw:rand()*Math.PI*2,variant:Math.floor(rand()*4)});
 }
 return trees;
}
