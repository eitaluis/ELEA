import {sampleRaster,SPINE_META} from "./spine-relief.js";
// Technical comparison of a different registration of the already approved
// Kartverket raster. No new model, texture or canonical geographic claim.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
export const IGUALDA_REGISTRATION=Object.freeze({
 revision:"registered-datum-escarpment-v10-preview",
 sourceCenter:[480,-760],downstreamAngleDegrees:60,horizontalSourcePerWorld:2,
 sourceHalfSpan:135,sourceSelection:"real raster scan; coherent crest and toe across both sides",
});
export function createIgualdaRegistration(raster,{crestX,baseX,crestZ,baseZ,crestY,baseY}){
 const m=SPINE_META.kartverket;
 const mid=(crestZ+baseZ)*.5;
 const angle=IGUALDA_REGISTRATION.downstreamAngleDegrees*Math.PI/180;
 const dx=Math.cos(angle),dz=Math.sin(angle),ax=dz,az=-dx;
 const scale=IGUALDA_REGISTRATION.horizontalSourcePerWorld;
 const [sx,sz]=IGUALDA_REGISTRATION.sourceCenter;
 function raw(x,z){
  const center=mix(crestX,baseX,clamp((z-crestZ)/(baseZ-crestZ)));
  const u=(x-center)*scale,v=(z-mid)*scale;
  return m.min+sampleRaster(raster,(sx+ax*u+dx*v+3600)/7200,(sz+az*u+dz*v+3600)/7200)*(m.max-m.min);
 }
 const toe=raw(baseX,baseZ),crest=raw(crestX,crestZ),drop=crest-toe;
 if(!(drop>550&&drop<1100))throw Error("Igualda source drop outside validated range");
 const verticalScale=(crestY-baseY)/drop;
 function height(x,z){
  const relative=(raw(x,z)-toe)*verticalScale;
  // Compress depressions below the valley datum; avoid kilometre-deep pits.
  const floor=relative<0?relative/(1+Math.abs(relative)/12):relative;
  return baseY+floor;
 }
 function blend(baseline,x,z,d,w,roadDistance){
  if(d<=w+18||z<=-1160||z>=-420||d>=850)return baseline;
  const zone=smooth(-1160,-850,z)*(1-smooth(-610,-420,z));
  const lateral=1-smooth(420,850,d);
  const channel=smooth(w+18,w+72,d);
  const road=mix(1,smooth(35,95,roadDistance),smooth(-655,-630,z));
  const weight=zone*lateral*channel*road;
  return weight>0?mix(baseline,height(x,z),weight):baseline;
 }
 return {height,blend,stats:{...IGUALDA_REGISTRATION,sourceToe:toe,sourceCrest:crest,sourceDrop:drop,verticalScale,worldCrest:crestY,worldToe:baseY}};
}
