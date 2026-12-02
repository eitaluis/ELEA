// User-approved original monumental pine direction; actual approved CC0 scans/materials
// are vendored into ELEA by tools/vendor-east-assets.py. No external asset hotlinks.
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {sampleTerrainHeight} from "../terrain-prototype.mjs?v=east-forest-v1";

const LIMIT=192,STEP=2,COUNT=LIMIT*2/STEP;
const asset=(name)=>new URL("../../../../assets/regions/east/du-weldenvarden/"+name,import.meta.url).href;
const trail=x=>8*Math.sin(x/47)+3*Math.sin(x/17);
const baseHeight=(x,z)=>sampleTerrainHeight(x,z);
const node=(i,j)=>baseHeight(-LIMIT+i*STEP,-LIMIT+j*STEP);
// The same two triangles used by the mesh are used by the actor physics.
export function heightAt(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>LIMIT||Math.abs(z)>LIMIT)return NaN;
 const u=(x+LIMIT)/STEP,v=(z+LIMIT)/STEP,i=Math.min(COUNT-1,Math.floor(u)),j=Math.min(COUNT-1,Math.floor(v)),a=u-i,b=v-j;
 const A=node(i,j),B=node(i+1,j),C=node(i,j+1),D=node(i+1,j+1);
 return a+b<=1?A+(B-A)*a+(C-A)*b:D+(C-D)*(1-a)+(B-D)*(1-b);
}
function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function forestLayout(){
 const rand=random(825073),trees=[];
 for(let x=-174;x<=174;x+=25)for(let z=-174;z<=174;z+=25){
  const px=x+(rand()-.5)*12,pz=z+(rand()-.5)*12,depth=(px+LIMIT)/(LIMIT*2);
  const radius=1.35+depth*1.4+rand()*.7,h=28+depth*24+rand()*10;
  if(Math.abs(pz-trail(px))<11+radius*2.5||Math.abs(px)>177||Math.abs(pz)>177)continue;
  trees.push({x:px,z:pz,h,radius,y:heightAt(px,pz),yaw:rand()*Math.PI*2,variant:Math.floor(rand()*4)});
 }
 return trees;
}
const box=(x,z,r)=>({minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r});
export function forestColliders(trees){return trees.map(t=>box(t.x,t.z,t.radius*2.45));}
export function testSpawns(){return [-160,-35,140].map((x,i)=>({key:21+i,id:"dwv-qa-"+i,label:["Du Weldenvarden · entrada (prévia)","Du Weldenvarden · trilha (prévia)","Du Weldenvarden · bosque antigo (prévia)"][i],position:[x,heightAt(x,trail(x)),trail(x)],yaw:-Math.PI/2}));}

function terrainGeometry(T){
 const p=[],uv=[],ind=[];
 for(let j=0;j<=COUNT;j++)for(let i=0;i<=COUNT;i++){
  const x=-LIMIT+i*STEP,z=-LIMIT+j*STEP;
  p.push(x,node(i,j),z);uv.push(x/2.1,z/2.1);
 }
 for(let j=0;j<COUNT;j++)for(let i=0;i<COUNT;i++){const a=j*(COUNT+1)+i,b=a+1,c=a+COUNT+1,d=c+1;ind.push(a,c,b,b,c,d);}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
async function material(T,id,repeat=1){
 const loader=new T.TextureLoader(),maps=await Promise.all(["diff","nor_gl","rough"].map(k=>loader.loadAsync(asset(id+"_"+k+".jpg"))));
 for(const tex of maps){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeat,repeat);tex.anisotropy=4;}
 maps[0].colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({map:maps[0],normalMap:maps[1],roughnessMap:maps[2],roughness:1,metalness:0});
}
// Original sculpted tapered ring geometry; buttress flares and curved roots are
// continuous bark geometry, not primitive cylinders or isolated cone crowns.
function treeGeometry(T,seed,low=false){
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
    const th=k/sides*Math.PI*2,r=radii[j]*(1+.09*Math.sin(5*th+phase)+.045*Math.cos(9*th+phase+j*.21)+(flare&&j<3?.33*(1-j/3)*Math.pow(Math.abs(Math.cos(th*3+phase)),5):0));
    const v=points[j].clone().addScaledVector(a,r*Math.cos(th)).addScaledVector(b,r*Math.sin(th));p.push(v.x,v.y,v.z);uv.push(k/sides*2*Math.PI*radii[0]/1.7,length/1.7);
   }
  }
  for(let j=0;j<points.length-1;j++)for(let k=0;k<sides;k++){const a=start+j*(sides+1)+k,b=a+1,c=a+sides+1,d=c+1;idx.push(a,c,b,b,c,d);}
 }
 const V=(x,y,z)=>new T.Vector3(x,y,z),phase=rand()*6.28;
 const trunk=[V(0,-.07,0),V(0,0,0),V(.025,.035,-.015),V(.03,.13,0),V(-.035,.28,.015),V(.01,.50,.025),V(.055,.72,0),V(.02,.89,-.04),V(.015,1,0)];
 // Normalized radius is 1; vertical dimension is independently scaled.
 tube(trunk,[1.12,1.02,.83,.67,.53,.39,.27,.12,.015],20,phase,true);
 for(let i=0;i<7;i++){const th=phase+i*6.283/7+(rand()-.5)*.3,L=1.8+rand()*.6,c=Math.cos(th),s=Math.sin(th);tube([V(c*.45,.028,s*.45),V(c*1.05,.016,s*1.05),V(c*1.65,.003,s*1.65),V(c*L,-.015,s*L)],[.38,.30,.18,.025],8,th);}
 const foliage=[];
 for(let tier=0;tier<9;tier+=low?2:1){
  const y=.48+tier*.056,r=(2.65-tier*.22)*(1+rand()*.12),n=5+(tier%2);
  for(let j=0;j<n;j++){
   const a=phase+tier*.71+j*6.283/n,c=Math.cos(a),s=Math.sin(a);
   const end=V(c*r,y+.03,s*r);tube([V(0,y,0),V(c*r*.35,y-.018,s*r*.35),V(c*r*.73,y+.002,s*r*.73),end],[.16,.11,.065,.012],7,a);
   for(let q=0;q<8;q++){const t=.35+q*.085,side=q%2?1:-1;foliage.push({x:c*r*t+s*side*.24,y:y+.012+(q%3)*.006,z:s*r*t-c*side*.24,angle:a+side*.65,size:.35+rand()*.27});}
  }
 }
 const wood=new T.BufferGeometry();wood.setAttribute("position",new T.Float32BufferAttribute(p,3));wood.setAttribute("uv",new T.Float32BufferAttribute(uv,2));wood.setIndex(idx);wood.computeVertexNormals();
 const fp=[],fc=[],colors=[new T.Color(0x233c27),new T.Color(0x3b5833),new T.Color(0x52633a)];
 for(const f of foliage)for(let k=0;k<(low?5:16);k++){
  const a=f.angle+(rand()-.5)*2.3,l=f.size*(.35+rand()*.8),cx=f.x+(rand()-.5)*.28,cy=f.y+(rand()-.5)*.014,cz=f.z+(rand()-.5)*.28,dx=Math.cos(a),dz=Math.sin(a),w=.055+rand()*.03;
  fp.push(cx-dz*w,cy,cz+dx*w,cx+dz*w,cy,cz-dx*w,cx+dx*l,cy+.008+rand()*.013,cz+dz*l);
  const color=colors[Math.floor(rand()*3)];for(let v=0;v<3;v++)fc.push(color.r,color.g,color.b);
 }
 const leaves=new T.BufferGeometry();for(let i=0;i<fp.length;i+=3){fp[i]*=2.5;fp[i+1]*=45;fp[i+2]*=2.5;}
 leaves.setAttribute("position",new T.Float32BufferAttribute(fp,3));leaves.setAttribute("color",new T.Float32BufferAttribute(fc,3));leaves.computeVertexNormals();return {wood,leaves};
}
function instance(T,root,geo,mat,items,transform){
 const mesh=new T.InstancedMesh(geo,mat,items.length),o=new T.Object3D();
 items.forEach((it,i)=>{transform(o,it);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;
}
function cells(items){const groups=new Map();for(const item of items){const x=Math.floor(item.x/64),z=Math.floor(item.z/64),key=x+","+z;if(!groups.has(key))groups.set(key,{x:(x+.5)*64,z:(z+.5)*64,items:[]});groups.get(key).items.push(item);}return [...groups.values()];}
function scanInstances(T,root,model,items,width,detailBatches){
 model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(!Number.isFinite(size.x)||Math.max(size.x,size.z)<.001)throw Error("Invalid scan bounds");
 const scale=width/Math.max(size.x,size.z);
 const offset=new T.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z),S=new T.Matrix4().makeScale(scale,scale,scale);
 model.traverse(n=>{if(!n.isMesh)return;const geometry=n.geometry.clone().applyMatrix4(n.matrixWorld).applyMatrix4(offset).applyMatrix4(S);
 for(const cell of cells(items)){const mesh=instance(T,root,geometry,n.material,cell.items,(o,t)=>{o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.yaw||0,0);o.scale.setScalar(t.scale||1);});detailBatches.push({mesh,x:cell.x,z:cell.z});}
 n.geometry.dispose();
 });
}
export async function createEleaScene({THREE:T,worldRoot,onProgress=()=>{}}){
 if(!T||!worldRoot)throw Error("ELEA context required");
 const root=new T.Group();root.name="Du Weldenvarden · prévia regional";
 const owned=new Set(),dispose=()=>{root.traverse(n=>{if(n.geometry)owned.add(n.geometry);for(const m of (Array.isArray(n.material)?n.material:n.material?[n.material]:[])){owned.add(m);for(const v of Object.values(m))if(v?.isTexture)owned.add(v);}});for(const v of owned)v.dispose?.();worldRoot.remove(root);};
 try{
  onProgress("Carregando materiais aprovados",.1);
  const [bark,ground,...scans]=await Promise.all([material(T,"knotted_pine_bark"),material(T,"forest_floor"),...["pine_roots","root_cluster_01","rock_moss_set_01"].map(id=>new GLTFLoader().loadAsync(asset(id+".glb")))]);
  owned.add(bark);owned.add(ground);
  const terrain=new T.Mesh(terrainGeometry(T),ground);terrain.receiveShadow=true;root.add(terrain);
  const trees=forestLayout(),colliders=forestColliders(trees),treeBatches=[],detailBatches=[];
  const leaves=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
  for(let i=0;i<4;i++){
   const g=treeGeometry(T,7123+i*411),lo=treeGeometry(T,7123+i*411,true),items=trees.filter(t=>t.variant===i),xf=(o,t)=>{o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.yaw,0);o.scale.set(t.radius/2.5,t.h/45,t.radius/2.5);};
   for(const cell of cells(items)){
    const near=[instance(T,root,g.wood,bark,cell.items,xf),instance(T,root,g.leaves,leaves,cell.items,xf)];
    const far=[instance(T,root,lo.wood,bark,cell.items,xf),instance(T,root,lo.leaves,leaves,cell.items,xf)];
    far.forEach(m=>{m.visible=false;m.castShadow=false;});treeBatches.push({x:cell.x,z:cell.z,near,far});
   }
  }
  onProgress("Instanciando raízes e rochas",.65);
  const rand=random(9321),rootsA=[],rootsB=[],rocks=[];
  trees.forEach((t,i)=>{
   const a=t.yaw+1.6,x=t.x+Math.cos(a)*t.radius*1.45,z=t.z+Math.sin(a)*t.radius*1.45;
   (i%2?rootsA:rootsB).push({x,z,y:heightAt(x,z)-.12,yaw:t.yaw,scale:.75+t.radius*.14});
   if(i%3===0){const x=t.x+Math.cos(a+2)*t.radius*2,z=t.z+Math.sin(a+2)*t.radius*2,scale=.55+rand()*.55;rocks.push({x,z,y:heightAt(x,z)-.08,yaw:a,scale});colliders.push(box(x,z,1.15*scale));}
  });
  scanInstances(T,root,scans[0].scene,rootsA,2.4,detailBatches);scanInstances(T,root,scans[1].scene,rootsB,3.4,detailBatches);scanInstances(T,root,scans[2].scene,rocks,2.4,detailBatches);
  const destinations=testSpawns();worldRoot.add(root);onProgress("Floresta preparada",1);
  return {id:"du-weldenvarden-west",version:"0.1.0-visual-preview",root,colliders,walkableSurfaces:[{mesh:terrain,bounds:[-LIMIT,-LIMIT,LIMIT,LIMIT]}],heightAt,regionBounds:[-LIMIT,-LIMIT,LIMIT,LIMIT],spawnPoints:[destinations[0]],testDestinations:destinations,pointsOfInterest:destinations.map(d=>({id:d.id,name:d.label,position:d.position})),portals:[],interactables:[],audioProfile:{surfaceAt:()=>"dirt"},environmentProfile:{fallbackSky:0x9aac9c,fog:{color:0x9aaa92,near:75,far:385},hemisphere:{sky:0xb8d0bd,ground:0x534e39,intensity:1.12},sun:{color:0xffe7c4,intensity:2.05,position:[-105,150,75]},exposure:1.02},assetStatus:{terrain:"heightfield-triangulated",trees:trees.length,treeDesign:"original-approved-direction-pending-visual-QA",bark:"knotted_pine_bark",ground:"forest_floor",roots:"pine_roots + root_cluster_01",rocks:"rock_moss_set_01",fauna:"not-yet-integrated"},update(dt,context){const p=context?.player?.root?.position;if(!p)return;for(const b of treeBatches){const near=Math.hypot(p.x-b.x,p.z-b.z)<115;b.near.forEach(m=>m.visible=near);b.far.forEach(m=>m.visible=!near);}for(const b of detailBatches){const near=Math.hypot(p.x-b.x,p.z-b.z)<150;b.mesh.visible=near;}},dispose};
 }catch(error){dispose();throw error;}
}
