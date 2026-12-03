// Shared translation-only regional coordinate contract, in metres.
// X east, Y up, -Z north. No runtime singleton, asset or scene dependency.
export function createRegionFrame(id,origin){
 if(typeof id!=="string"||!id||!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isFinite))throw Error("Invalid region frame");
 const [ox,oy,oz]=origin;
 const vector=p=>{if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw Error("Invalid XYZ");return p;};
 const toWorld=p=>{const [x,y,z]=vector(p);return [x+ox,y+oy,z+oz];};
 const toLocal=p=>{const [x,y,z]=vector(p);return [x-ox,y-oy,z-oz];};
 function worldBounds(b){if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[0]>b[2]||b[1]>b[3])throw Error("Invalid XZ bounds");return [b[0]+ox,b[1]+oz,b[2]+ox,b[3]+oz];}
 function worldCollider(c){
  const out={...c,minX:c.minX+ox,maxX:c.maxX+ox,minZ:c.minZ+oz,maxZ:c.maxZ+oz};
  if(Number.isFinite(c.minY))out.minY=c.minY+oy;if(Number.isFinite(c.maxY))out.maxY=c.maxY+oy;
  return out;
 }
 function worldHeight(sample){if(typeof sample!=="function")throw Error("Missing height sampler");return (x,z)=>{const y=sample(x-ox,z-oz);return Number.isFinite(y)?y+oy:NaN;};}
 return Object.freeze({id,origin:Object.freeze([...origin]),toWorld,toLocal,worldBounds,worldCollider,worldHeight,worldDestination:d=>({...d,position:toWorld(d.position),...(d.lookAt?{lookAt:toWorld(d.lookAt)}:{})}),worldFeature:f=>({...f,points:f.points.map(([x,z])=>[x+ox,z+oz])})});
}
