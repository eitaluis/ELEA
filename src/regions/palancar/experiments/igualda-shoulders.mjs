// Non-production technical comparison using only the approved Kartverket raster.
// The existing central water corridor remains unchanged. No new final asset.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
export function igualdaShoulderWeight(baseline,x,z,d,w,roadDistance,raster,sampleRaster){
 if(!raster||z<=-870||z>=-605||d<=w+18||d>=w+220)return baseline;
 if(z>=-630&&roadDistance<=35)return baseline;
 const height=(a,b)=>sampleRaster(raster,(a+3600)/7200,(b+3600)/7200)*1792.510009765625;
 const dx=(height(x+42,z)-height(x-42,z))/84,dz=(height(x,z+48)-height(x,z-48))/96;
 const terrainGrade=Math.hypot(dx,dz);
 // Vary the width with real terrain gradients rather than repeated strips.
 const width=48+47*smooth(.12,1.5,terrainGrade);
 const transition=smooth(w+18,w+width,d);
 const window=smooth(-870,-805,z)*(1-smooth(-650,-605,z))*(1-smooth(w+145,w+220,d));
 const road=z>=-630?smooth(35,95,roadDistance):1;
 const desired=Math.max(baseline,transition*road);
 return clamp(baseline+(desired-baseline)*window*.93);
}
