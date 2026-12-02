// Quality-only budget: original meshes, rigs, clips, population and gameplay unchanged.
export function textureDimensions(width,height,limit){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!Number.isFinite(limit)||limit<1)return null;
 const factor=Math.min(1,limit/Math.max(width,height));
 return [Math.max(1,Math.round(width*factor)),Math.max(1,Math.round(height*factor))];
}
export function estimateImageBytes(w,h){return w*h*4;}
export function limitModelTextures(root,limit,{createCanvas=()=>document.createElement("canvas")}={}){
 const textures=new Set(),sources=new Map(),images=new Map();
 root.traverse(o=>{for(const mat of Array.isArray(o.material)?o.material:[o.material])for(const t of Object.values(mat||{}))if(t?.isTexture)textures.add(t);});
 for(const t of textures){
  if(!t.source||!t.image)continue;
  const image=t.image;
  if(!images.has(image))images.set(image,new Set());
  images.get(image).add(t.source);
  if(t.isCompressedTexture||t.isDataTexture||t.isVideoTexture||t.isCubeTexture||t.isRenderTargetTexture||Array.isArray(image))continue;
  if(!sources.has(t.source))sources.set(t.source,{image,textures:[]});
  sources.get(t.source).textures.push(t);
 }
 let resized=0,beforeBytes=0,afterBytes=0,failed=0;
 const resizedSources=new Set(),replacement=new Map();
 for(const [source,entry] of sources){
  const image=entry.image,w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  const size=textureDimensions(w,h,limit);
  if(!size)continue;
  beforeBytes+=estimateImageBytes(w,h);
  if(size[0]===w&&size[1]===h){afterBytes+=estimateImageBytes(w,h);continue;}
  try{
   let canvas=replacement.get(image);
   if(!canvas){canvas=createCanvas();canvas.width=size[0];canvas.height=size[1];const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas 2D unavailable");ctx.drawImage(image,0,0,...size);replacement.set(image,canvas);}
   source.data=canvas;for(const t of entry.textures)t.needsUpdate=true;
   resizedSources.add(source);resized++;afterBytes+=estimateImageBytes(...size);
  }catch(error){failed++;afterBytes+=estimateImageBytes(w,h);}
 }
 // An ImageBitmap can be shared by different texture sources; close only when all were replaced.
 for(const [image,refs] of images)if([...refs].every(source=>resizedSources.has(source)))image.close?.();
 return {resized,beforeBytes,afterBytes,failed};
}
// Select species near the player or companion before fetching their visual. Stable order on ties.
export function nearbySpecies(actors,points,radius,loaded=new Set(),failed=new Set()){
 const nearest=new Map();
 for(const a of actors){
  const species=a.definition?.species;
  if(!a.animal||!species||a.life?.consumed||loaded.has(species)||failed.has(species))continue;
  let distance=Infinity;
  for(const p of points)if(p)distance=Math.min(distance,Math.hypot(a.group.position.x-p.x,a.group.position.z-p.z));
  if(distance<=radius)nearest.set(species,Math.min(distance,nearest.get(species)??Infinity));
 }
 return [...nearest].sort((a,b)=>a[1]-b[1]).map(([key])=>key);
}

export function distantResidentSpecies(actors,points,radius,resident){
 if(!points.some(Boolean))return [];
 const keep=new Set(nearbySpecies(actors,points,radius));
 return [...resident].filter(species=>!keep.has(species));
}
