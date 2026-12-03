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
 const items=[],lights=[];const point=new T.Vector3();
 scene.traverseVisible(o=>{
  if(!o.layers.test(camera.layers))return;
  if(o.isLight){lights.push(o);return;}
  if(!(o.isMesh||o.isLine||o.isPoints||o.isSprite)||o.isInstancedMesh&&o.count===0)return;
  if(o.frustumCulled&&!o.isSprite&&!o.isSkinnedMesh&&!frustum.intersectsObject(o))return;
  o.getWorldPosition(point);
  const mats=Array.isArray(o.material)?o.material:[o.material],textures=new Set();
  for(const mat of mats)for(const v of Object.values(mat||{}))if(v?.isTexture)textures.add(v);
  const bytes=geometryBytes(o.geometry)+(o.instanceMatrix?.array?.byteLength||0)+[...textures].reduce((sum,t)=>sum+textureBytes(t),0);
  items.push({object:o,bytes,distance:point.distanceTo(camera.position),name:o.name||o.parent?.name||o.type,materials:mats.map(m=>m?.name||m?.type||"unknown"),textures:textures.size});
 });
 items.sort((a,b)=>a.distance-b.distance);
 const {selected,bytes}=selectWarmupPrefix(items),batches=planWarmup(selected,{maxObjects:12,maxBytes:3*1024*1024});let index=0;
 return {snapshot:()=>({done:index,total:batches.length,objects:items.length,selected:selected.length,estimatedBytes:bytes,next:(batches[index]||[]).map(v=>({name:v.name.slice(0,100),bytes:v.bytes,materials:v.materials.slice(0,4),textures:v.textures}))}),step(render){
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

// Estimate actual source allocation rather than the number of texture wrappers.
// Compressed mip levels use their byte lengths; decoded images assume RGBA+mips.
export function textureBytes(t){
 if(t?.isCompressedTexture&&t.mipmaps?.length)return t.mipmaps.reduce((n,m)=>n+(m.data?.byteLength||0),0);
 const i=t?.image;if(!i)return 0;
 if(i.data?.byteLength)return Math.ceil(i.data.byteLength*(t.generateMipmaps?4/3:1));
 const w=i.width||i.naturalWidth||0,h=i.height||i.naturalHeight||0;
 return Math.ceil(w*h*4*(t.generateMipmaps?4/3:1));
}
export function selectWarmupPrefix(items,{maxObjects=96,maxBytes=12*1024*1024}={}){
 const selected=[];let bytes=0;
 for(const item of items){if(selected.length>=maxObjects)break;const size=Math.max(0,item.bytes||0);if(bytes+size>maxBytes)continue;selected.push(item);bytes+=size;}
 return {selected,bytes};
}
