// Bound individual GPU submissions; preserve all original geometry and material visibility.
export function planWarmup(items,{maxObjects=32,maxBytes=4*1024*1024}={}){
 const batches=[];let batch=[],bytes=0;
 for(const item of items){const size=Math.max(0,item.bytes||0);
  if(batch.length&&(batch.length>=maxObjects||bytes+size>maxBytes)){batches.push(batch);batch=[];bytes=0;}
  batch.push(item);bytes+=size;
 }
 if(batch.length)batches.push(batch);return batches;
}
export function geometryBytes(g){const buffers=new Set();let bytes=0;for(const a of [g?.index,...Object.values(g?.attributes||{})]){const array=a?.array||a?.data?.array;if(array&&!buffers.has(array.buffer)){buffers.add(array.buffer);bytes+=array.byteLength;}}return bytes;}
export function createMobileGpuWarmup(T,scene,camera){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const items=[],lights=[],seen=new Set();
 scene.traverseVisible(o=>{
  if(!o.layers.test(camera.layers))return;
  if(o.isLight){lights.push(o);return;}
  if(!(o.isMesh||o.isLine||o.isPoints||o.isSprite)||o.isInstancedMesh&&o.count===0)return;
  if(o.frustumCulled&&!o.isSprite&&!o.isSkinnedMesh&&!frustum.intersectsObject(o))return;
  let bytes=0;if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);bytes+=geometryBytes(o.geometry);}
  bytes+=o.instanceMatrix?.array?.byteLength||0;
  items.push({object:o,bytes});
 });
 const batches=planWarmup(items);let index=0;
 return {snapshot:()=>({done:index,total:batches.length,objects:items.length}),step(render){
  if(index>=batches.length)return false;
  const batch=batches[index],oldCamera=camera.layers.mask,changed=[];
  try{
   camera.layers.set(30);
   for(const o of [...lights,...batch.map(v=>v.object)]){changed.push([o,o.layers.mask]);o.layers.enable(30);}
   render();index++;
  }finally{camera.layers.mask=oldCamera;for(const [o,mask] of changed)o.layers.mask=mask;}
  return index<batches.length;
 }};
}
export function terrainRowWindows(length,intervals=48){
 const windows=[];for(let start=0;start<length-1;start+=intervals){const end=Math.min(length-1,start+intervals),from=Math.max(0,start-1),to=Math.min(length-1,end+1);windows.push({from,to,trimStart:start-from,trimEnd:to-end});}return windows;
}
