// One forest definition for isolated and connected entries. The origin is
// provisional atlas QA, not a canonical placement.
export const FOREST_ORIGIN=Object.freeze([96000,0,0]);
export const FOREST_SCENE_REVISION="forest-parity-qa-v1";
export const FOREST_BOUNDS=Object.freeze([-960,-192,192,192]);
export const FOREST_QA_BOUNDS=Object.freeze([-960,-192,1344,192]);
// Compare actual generated mesh topology, positions and local instance matrices.
// Ignore world translation and visibility (LOD); never infer parity from counts.
export function treeMeshSignature(batches){
 const cache=new Map(),bytes=new DataView(new ArrayBuffer(4));
 const hash=(values,h=2166136261)=>{for(const value of values){bytes.setFloat32(0,value,true);h=Math.imul(h^bytes.getUint32(0,true),16777619)>>>0;}return h;};
 const geometryHash=g=>{if(!cache.has(g)){let h=hash(g.attributes.position.array);if(g.index)h=hash(g.index.array,h);cache.set(g,h);}return cache.get(g);};
 let h=2166136261,instances=0,meshes=0;
 for(const b of batches){h=hash([b.x,b.z],h);for(const list of [b.near,b.far])for(const m of list){
  h=Math.imul(h^geometryHash(m.geometry),16777619)>>>0;
  h=hash(m.instanceMatrix.array,h);instances+=m.count;meshes++;
 }}
 return {hash:h.toString(16).padStart(8,"0"),meshes,instances,uniqueGeometries:cache.size};
}
