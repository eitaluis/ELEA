// Technical surveys only. Never register a landing site or grant access here.
// H12 runtime minimum 36 m; actual model radius may be larger.
export function sampleLandingFootprint(heightAt,bounds,survey,x,z,radius=36,maxRelief=4){
 if(!survey||!Array.isArray(bounds)||bounds.length!==4||![x,z,radius,maxRelief].every(Number.isFinite)||radius<36||maxRelief<0)return null;
 if(x-radius<bounds[0]||x+radius>bounds[2]||z-radius<bounds[1]||z+radius>bounds[3])return null;
 // Conservative exclusion of the entire tower and collision margin.
 if(Math.hypot(x-survey.x,z-survey.z)<radius+survey.width/Math.SQRT2+.5)return null;
 const center=heightAt(x,z);if(!Number.isFinite(center))return null;
 let low=center,high=center;for(let ring=1;ring<=4;ring++)for(let i=0;i<32;i++){
  const a=i*Math.PI/16,d=radius*ring/4,y=heightAt(x+Math.cos(a)*d,z+Math.sin(a)*d);
  if(!Number.isFinite(y))return null;low=Math.min(low,y);high=Math.max(high,y);
 }
 return {position:[x,center,z],radius,relief:high-low,minY:low,maxY:high,verticalDifference:survey.deck-center,footprintPass:high-low<=maxRelief,landingEnabled:false};
}
export function sampleFootRoute(heightAt,points,{step=.5,halfWidth=.7,maxGrade=.35,maxCrossGrade=.25}={}){
 if(typeof heightAt!=="function"||!Array.isArray(points)||points.length<2||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))||![step,halfWidth,maxGrade,maxCrossGrade].every(Number.isFinite)||step<=0||halfWidth<=0||maxGrade<=0||maxCrossGrade<=0)return null;
 let grade=0,crossGrade=0,length=0,samples=0;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);if(d<.001)continue;length+=d;const n=Math.ceil(d/step),nx=-dz/d,nz=dx/d;let last=null;
  for(let j=0;j<=n;j++){const x=a[0]+dx*j/n,z=a[1]+dz*j/n,ys=[-halfWidth,0,halfWidth].map(w=>heightAt(x+nx*w,z+nz*w));if(ys.some(y=>!Number.isFinite(y)))return null;crossGrade=Math.max(crossGrade,Math.abs(ys[1]-ys[0])/halfWidth,Math.abs(ys[2]-ys[1])/halfWidth);if(last)for(let k=0;k<3;k++)grade=Math.max(grade,Math.abs(ys[k]-last[k])/(d/n));last=ys;samples++;}
 }
 return {length,samples,maxGrade:grade,maxCrossGrade:crossGrade,terrainPass:grade<=maxGrade&&crossGrade<=maxCrossGrade,routeEnabled:false};
}
export function scanRistvakLanding(heightAt,bounds,survey,{radius=36,searchRadius=320,grid=8,drop=180}={}){
 if(!survey||![radius,searchRadius,grid,drop].every(Number.isFinite)||radius<36||grid<2||searchRadius>500||searchRadius<=radius||drop<0)return null;
 const evaluated=[];for(let dx=-searchRadius;dx<=searchRadius;dx+=grid)for(let dz=-searchRadius;dz<=searchRadius;dz+=grid){const d=Math.hypot(dx,dz);if(d<radius+survey.width||d>searchRadius)continue;const x=survey.x+dx,z=survey.z+dz,y=heightAt(x,z);if(!Number.isFinite(y)||y<survey.deck-drop||y>survey.deck+20)continue;const a=sampleLandingFootprint(heightAt,bounds,survey,x,z,radius);if(a)evaluated.push(a);}
 evaluated.sort((a,b)=>a.relief-b.relief);return {radius,searchRadius,grid,evaluated:evaluated.length,footprintPasses:evaluated.filter(a=>a.footprintPass).length,best:evaluated.slice(0,5),landingEnabled:false};
}
