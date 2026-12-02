import {heightAt,FALLS} from "./topography-ristvak-v1.js";
import {fallSection} from "./water.js?v=palancar-topology-cache-v1-20261202";
// Approved rock meshes own the visible face; existing terrain is the physical substrate.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
export function cliffTiles(kind="cliff"){
 if(kind==="mountainside")return [{x:-115,y:155,w:49,h:60,depth:19,tilt:.045},{x:4,y:238,w:47,h:59,depth:17,tilt:-.04}];
 const tiles=[];
 for(let row=0;row<15;row++)for(let col=0;col<8;col++){
  const f=Math.sin(row*2.17+col*1.91),g=Math.cos(row*1.43-col*2.31);
  tiles.push({x:-231+col*48+f*9+(row%2?15:0),y:32+row*53+g*8,w:63+f*9,h:72+g*9,depth:15+4*g+3*f,tilt:.045*Math.sin(row+col*2.1),row});
 }
 return tiles;
}
export function createCliffSurface(terrain=heightAt,water=fallSection){
 const x0=-285,x1=200,dx=5,y0=0,y1=840,dy=5,nx=(x1-x0)/dx+1,ny=(y1-y0)/dy+1;
 const grid=new Float32Array(nx*ny);grid.fill(NaN);
 // Southernmost crossing at each altitude.
 for(let i=0;i<nx;i++){
  const x=x0+i*dx;let prevZ=-600,prevY=terrain(x,prevZ);
  for(let z=-603;z>=-1220;z-=3){
   const h=terrain(x,z);
   if(h>prevY){const lo=Math.max(0,Math.ceil((prevY-y0)/dy)),hi=Math.min(ny-1,Math.floor((h-y0)/dy));
    for(let j=lo;j<=hi;j++){const k=j*nx+i;if(Number.isNaN(grid[k]))grid[k]=mix(prevZ,z,(y0+j*dy-prevY)/(h-prevY));}
   }
   prevZ=z;prevY=h;
  }
 }
 const falls=[];for(let z=FALLS.crestZ;z<=FALLS.baseZ;z++)falls.push(water(z));falls.sort((a,b)=>a.level-b.level);
 function waterAt(y){if(y<falls[0].level||y>falls.at(-1).level)return null;let lo=0,hi=falls.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(falls[m].level<=y)lo=m;else hi=m;}const a=falls[lo],b=falls[hi],t=clamp((y-a.level)/Math.max(.00001,b.level-a.level),0,1);return {left:mix(a.left,b.left,t),right:mix(a.right,b.right,t),z:mix(a.z,b.z,t)};}
 function front(x,y){if(x<x0||x>x1||y<y0||y>y1)return null;const u=(x-x0)/dx,v=(y-y0)/dy,i=Math.min(nx-2,Math.floor(u)),j=Math.min(ny-2,Math.floor(v)),a=u-i,b=v-j;const h=[grid[j*nx+i],grid[j*nx+i+1],grid[(j+1)*nx+i],grid[(j+1)*nx+i+1]];return h.every(Number.isFinite)?mix(mix(h[0],h[1],a),mix(h[2],h[3],a),b):null;}
 return {front,waterAt};
}
export function projectCliffVertex(surface,t,u,v,d){
 const a=(u-.5)*t.w,b=(v-.5)*t.h,co=Math.cos(t.tilt),si=Math.sin(t.tilt);
 const x=t.x+a*co-b*si,y=t.y+a*si+b*co;
 if(y<17||y>788)return null;
 const back=surface.front(x,y);if(back===null)return null;
 let z=back+(d-.30)*t.depth;
 const water=surface.waterAt(y);
 if(water&&x>=water.left-9&&x<=water.right+9){z=Math.min(z,water.z-7);if(z<back-t.depth)return null;}
 return {x,y,z,back,exposed:z>back+1};
}
// Dequantize before applying world transforms: normalized integer buffers
// cannot store metre-scale coordinates without saturation.
export function floatGeometry(T,node){
 const g=node.geometry.clone();
 for(const name of ["position","normal","tangent","uv","uv1","uv2"]){
  const a=g.getAttribute(name);if(!a)continue;
  const arr=new Float32Array(a.count*a.itemSize);
  for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)arr[i*a.itemSize+j]=j===0?a.getX(i):j===1?a.getY(i):j===2?a.getZ(i):a.getW(i);
  g.setAttribute(name,new T.Float32BufferAttribute(arr,a.itemSize));
 }
 g.applyMatrix4(node.matrixWorld);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function buildCliffShell(T,source,box,kind,surface){
 const tiles=cliffTiles(kind),size=box.getSize(new T.Vector3()),meshes=[],geometries=[],used=new Set();
 let triangles=0,exposedTriangles=0,embeddedTriangles=0,sourceTriangles=0;
 try{
 source.traverse(node=>{
  if(!node.isMesh||!node.geometry||node.isSkinnedMesh)return;
  if(Array.isArray(node.material))throw Error("Unexpected multimaterial cliff primitive");
  const original=floatGeometry(T,node),p=original.getAttribute("position"),uv=original.getAttribute("uv"),index=original.index;
  if(!uv){original.dispose();throw Error("Cliff mesh has no UV");}
  const count=index?.count??p.count;sourceTriangles+=Math.floor(count/3);
  try{
   for(let start=0;start<tiles.length;start+=24){
    const positions=[],uvs=[],indices=[];
    for(let k=start;k<Math.min(start+24,tiles.length);k++){
     const tile=tiles[k],projected=[],offset=positions.length/3;
     for(let i=0;i<p.count;i++){
      const q=projectCliffVertex(surface,tile,(p.getX(i)-box.min.x)/size.x,(p.getY(i)-box.min.y)/size.y,(p.getZ(i)-box.min.z)/size.z);
      projected.push(q);positions.push(q?.x??0,q?.y??0,q?.z??0);uvs.push(uv.getX(i),uv.getY(i));
     }
     let visible=0;
     for(let i=0;i+2<count;i+=3){
      const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
      const ps=[projected[a],projected[b],projected[c]];
      if(ps.some(v=>!v))continue;
      let safe=true;
      for(const weights of [[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5]]){
       const x=ps.reduce((s,v,j)=>s+v.x*weights[j],0),y=ps.reduce((s,v,j)=>s+v.y*weights[j],0),z=ps.reduce((s,v,j)=>s+v.z*weights[j],0),w=surface.waterAt(y);
       if(w&&x>w.left-5&&x<w.right+5&&z>w.z-4){safe=false;break;}
      }
      if(!safe)continue;
      indices.push(offset+a,offset+b,offset+c);triangles++;
      if(ps.some(q=>q.exposed)){visible++;exposedTriangles++;}
      if(ps.some(q=>q.z<q.back))embeddedTriangles++;
     }
     if(visible)used.add(k);
    }
    if(!indices.length)continue;
    const remap=new Map(),pp=[],tt=[],ii=[];
    for(const i of indices){if(!remap.has(i)){remap.set(i,pp.length/3);pp.push(...positions.slice(i*3,i*3+3));tt.push(...uvs.slice(i*2,i*2+2));}ii.push(remap.get(i));}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pp,3));g.setAttribute("uv",new T.Float32BufferAttribute(tt,2));g.setAttribute("uv1",g.getAttribute("uv").clone());g.setAttribute("uv2",g.getAttribute("uv").clone());g.setIndex(ii);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    const m=new T.Mesh(g,node.material);m.name="Igualda actual "+kind+" rock geometry "+start;m.receiveShadow=true;geometries.push(g);meshes.push(m);
   }
  }finally{original.dispose();}
 });
 if(!sourceTriangles||!triangles||exposedTriangles<100||embeddedTriangles<100||used.size<(kind==="cliff"?25:1)||triangles>350000)throw Error("Insufficient supported rock surface: "+JSON.stringify({triangles,exposedTriangles,embeddedTriangles,tiles:used.size}));
 return {meshes,geometries,stats:{mode:"asset-mesh-conformed-to-escarpment",tiles:used.size,plannedTiles:tiles.length,triangles,exposedTriangles,embeddedTriangles,sourceTriangles,batches:meshes.length}};
 }catch(e){geometries.forEach(g=>g.dispose());throw e;}
}
