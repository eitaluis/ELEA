// QA arrangement of previously approved low dry meadow patches.
// No new model, texture, species or canonical road is introduced.
const clamp=t=>Math.max(0,Math.min(1,t));
function hash(x,z,s){let n=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(s,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
export function createPlainsCoverSampler({heightAt,contains,exclude=()=>false,density=()=>1}){
 return (ix,iz,size)=>{
  const spots=[],step=2,cols=size/step;
  for(let i=0;i<cols;i++)for(let j=0;j<cols;j++){
   const a=ix*cols+i,b=iz*cols+j,x=(a+.15+.7*hash(a,b,1))*step,z=(b+.15+.7*hash(a,b,2))*step;
   if(!contains(x,z)||exclude(x,z))continue;
   const patch=.5+.5*Math.sin(x*.071+Math.sin(z*.043)*2)*Math.cos(z*.063-x*.012);
   if(hash(a,b,3)>(.12+.52*patch)*clamp(density(x,z)))continue;
   const y=heightAt(x,z);
   if(!Number.isFinite(y)||![[.6,0],[-.6,0],[0,.6],[0,-.6]].every(([dx,dz])=>{const h=heightAt(x+dx,z+dz);return Number.isFinite(h)&&Math.abs(h-y)<.30;}))continue;
   spots.push({x,y:y+.015,z,yaw:hash(a,b,4)*Math.PI*2,scale:.68+.55*hash(a,b,5),scaleY:.70+.35*hash(a,b,6)});
  }
  return spots;
 };
}

// Small exposed stones, below step-height: no boulders or collision changes.
// The model owner's normalized source mesh fits within the supplied scale.
export function createPlainsStoneSampler({heightAt,contains,exclude=()=>false,density=()=>1}){
 return (ix,iz,size)=>{
  const spots=[],step=8,cols=size/step;
  for(let i=0;i<cols;i++)for(let j=0;j<cols;j++){
   const a=ix*cols+i,b=iz*cols+j,x=(a+.12+.76*hash(a,b,31))*step,z=(b+.12+.76*hash(a,b,32))*step;
   if(!contains(x,z)||exclude(x,z)||hash(a,b,33)>.28*clamp(density(x,z)))continue;
   const y=heightAt(x,z);if(!Number.isFinite(y)||![[.4,0],[-.4,0],[0,.4],[0,-.4]].every(([dx,dz])=>{const h=heightAt(x+dx,z+dz);return Number.isFinite(h)&&Math.abs(h-y)<.16;}))continue;
   spots.push({x,y:y-.035,z,scale:.09+.14*hash(a,b,34),yaw:hash(a,b,35)*Math.PI*2,variant:Math.floor(hash(a,b,36)*12)});
  }
  return spots;
 };
}

// Smooth continuation of the already approved dry coverage into the wooded edge.
export function approachCoverDensity(distance){const t=clamp(distance/480);return 1-t*t*(3-2*t);}
