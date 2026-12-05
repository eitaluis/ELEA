import assert from "node:assert/strict";
import {roadX,riverX,riverHalfWidth,heightAt,slopeAt} from "../elea/modules/topography-ristvak-v1.js";
import {regionalFieldMask} from "../elea/modules/forest-biome.js";
// Survey existing agricultural masks, not new assets or approved farm layout.
let count=0;const fields=[];
for(let k=0;k<4;k++){
 const z=26000+k*130+65,offset=55+(k%2)*30;let maxSlope=0,road=Infinity,river=Infinity,min=Infinity,max=-Infinity;
 for(let zz=z-42;zz<=z+42;zz+=2)for(let dx=-24;dx<=24;dx+=2){
  const x=roadX(zz)+offset+dx,y=heightAt(x,zz);
  assert(regionalFieldMask(x,zz,roadX(zz),riverX(zz),riverHalfWidth(zz)));
  assert(Number.isFinite(y));min=Math.min(min,y);max=Math.max(max,y);
  maxSlope=Math.max(maxSlope,slopeAt(x,zz));road=Math.min(road,Math.abs(x-roadX(zz)));river=Math.min(river,Math.abs(x-riverX(zz))-riverHalfWidth(zz));count++;
 }
 assert(maxSlope<.15&&road>=30&&river>=50);
 // Candidate cross-field approach; not an obstacle or vegetation clearance test.
 let approachSlope=0,previous=heightAt(roadX(z),z);
 for(let dx=.5;dx<=offset-26;dx+=.5){const y=heightAt(roadX(z)+dx,z);approachSlope=Math.max(approachSlope,Math.abs(y-previous)/.5);previous=y;}
 fields.push({k,z,offset,maxSlope,road,river,min,max,approachSlope});
}
assert(count===4300);
console.log(JSON.stringify({count,fields}));
