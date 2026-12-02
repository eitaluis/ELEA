import assert from "node:assert/strict";
import {cliffTiles,createCliffSurface,projectCliffVertex} from "../elea/modules/igualda-cliff-composition.js";
import {FALLS} from "../elea/modules/topography.js";
const surface=createCliffSurface();
let exposed=0,embedded=0,valid=0,tiles=0;
for(const t of cliffTiles()){
 let n=0;
 for(const u of [0,.25,.5,.75,1])for(const v of [0,.25,.5,.75,1])for(const d of [0,.5,1]){
  const p=projectCliffVertex(surface,t,u,v,d);if(!p)continue;
  valid++;if(p.exposed){n++;exposed++;}if(p.z<p.back)embedded++;
  assert.ok([p.x,p.y,p.z,p.back].every(Number.isFinite));assert.ok(p.y>=17&&p.y<=788);
  const w=surface.waterAt(p.y);if(w&&p.x>=w.left-9&&p.x<=w.right+9)assert.ok(p.z<=w.z-7+.00001);
 }
 if(n)tiles++;
}
assert.ok(tiles>=25);assert.ok(exposed>100&&embedded>100);assert.deepEqual(cliffTiles(),cliffTiles());
console.log(JSON.stringify({valid,exposed,embedded,tiles,fallHeight:FALLS.height}));