// Shared technical policy; original geography and interaction objects remain unchanged.
export const MOBILE_RESOURCES=Object.freeze({terrainRange:1100,terrainEvict:1450,terrainCellsPerUpdate:1,propTexture:512,actorTexture:512,propWorkers:1,propBatch:1});
export function rowGap(cell,z){return Math.max(cell.min-z,z-cell.max,0);}
export function terrainResidencyPlan(cells,z,{range=1100,evict=1450,budget=1}={}){
 return {drop:cells.filter(c=>c.mesh&&rowGap(c,z)>evict),add:cells.filter(c=>!c.mesh&&rowGap(c,z)<=range).sort((a,b)=>rowGap(a,z)-rowGap(b,z)).slice(0,budget)};
}
export function uniqueGeometryBytes(root){
 const buffers=new Set();let bytes=0,meshes=0;
 root.traverse(o=>{if(!o.isMesh)return;meshes++;for(const a of [o.geometry?.index,...Object.values(o.geometry?.attributes||{}),o.instanceMatrix]){const v=a?.array||a?.data?.array;if(v&&!buffers.has(v.buffer)){buffers.add(v.buffer);bytes+=v.buffer.byteLength;}}});
 return {bytes,meshes};
}
// Only explicitly registered immutable boxes. Exact dimensions, transforms and UVs.
export function makeStaticBoxBatches(T,root,boxes,{cellSize=24,immutableParents=new Set()}={}){
 root.updateMatrixWorld(true);const inverse=new T.Matrix4().copy(root.matrixWorld).invert(),buckets=new Map(),meshes=[];
 for(const o of boxes){
  if(!o.isMesh||!o.visible||!(o.parent===root||(o.parent?.parent===root&&immutableParents.has(o.parent)&&o.parent.visible))||o.geometry?.type!=="BoxGeometry"||Array.isArray(o.material)||o.material.transparent||o.material.onBeforeCompile!==T.Material.prototype.onBeforeCompile)continue;
  const p=o.geometry.parameters;if(!p||p.widthSegments!==1||p.heightSegments!==1||p.depthSegments!==1)continue;
  const matrix=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld);const position=new T.Vector3().setFromMatrixPosition(matrix);
  const key=[o.material.uuid,Math.floor(position.x/cellSize),Math.floor(position.z/cellSize),o.castShadow,o.receiveShadow].join(":");
  if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push({o,matrix,p});
 }
 const geometry=new T.BoxGeometry(1,1,1),scale=new T.Matrix4();let originals=0;
 for(const list of buckets.values()){
  if(list.length<2)continue;
  const first=list[0].o,mesh=new T.InstancedMesh(geometry,first.material,list.length);
  mesh.name="ELEA static architecture batch";mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
  list.forEach(({o,matrix,p},i)=>{scale.makeScale(p.width,p.height,p.depth);mesh.setMatrixAt(i,matrix.multiply(scale));o.removeFromParent();originals++;});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);meshes.push(mesh);
 }
 return {snapshot:()=>({originals,batches:meshes.length,savedCalls:originals-meshes.length}),dispose(){for(const mesh of meshes){root.remove(mesh);mesh.dispose();}geometry.dispose();}};
}
