// Deterministic production interpretation of the dry, sandy autumn valley.
import {roadX,riverX,riverHalfWidth,PADS,smooth,slopeAt} from "./topography-ristvak-v1.js";
import {fieldMask} from "./rural-layout.js?v=palancar-topology-cache-v1-20261202";
const hash=(x,z)=>{let n=Math.imul(x,374761393)+Math.imul(z,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
function noise(x,z){const a=Math.floor(x),b=Math.floor(z),u=smooth(0,1,x-a),v=smooth(0,1,z-b);const l=hash(a,b)*(1-u)+hash(a+1,b)*u,r=hash(a,b+1)*(1-u)+hash(a+1,b+1)*u;return l*(1-v)+r*v;}
export function meadowCoverage(x,z){return smooth(.23,.75,noise(x*.11,z*.11)*.72+noise(x*.35+71,z*.35-19)*.28);}
export function meadowSpots(heightAt){
 const spots=[];let seed=20261201;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 // More cover along the inhabited, walkable area. Leave the road, doors and fields open.
 for(let gz=-148;gz<148;gz+=2.6)for(let gx=-122;gx<122;gx+=2.6){
  const x=gx+(rnd()-.5)*2.1,z=gz+(rnd()-.5)*2.1;
  if(Math.abs(x-roadX(z))<4.3||Math.abs(x-riverX(z))<riverHalfWidth(z)+1.7||fieldMask(x,z))continue;
  if(PADS.some(([a,b,hx,hz])=>Math.abs(x-a)<hx+2.4&&Math.abs(z-b)<hz+2.4))continue;
  if(slopeAt(x,z)>.65)continue;
  const cover=meadowCoverage(x,z);
  const workingArea=Math.abs(x)<37&&Math.abs(z)<58;
  if(rnd()>(.20+.73*cover)*(workingArea?.42:1))continue;
  spots.push({x,z,y:heightAt(x,z)+.005,scale:.75+rnd()*.67,scaleY:.53+rnd()*.42,yaw:rnd()*Math.PI*2});
 }
 return spots;
}
