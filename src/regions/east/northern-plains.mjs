// Technical transition out of the active Palancar terrain. No canonical distances,
// final road layout, flora, or new materials are asserted by this blockout.
export const PLAINS_LENGTH=1200,PLAINS_STEP=20;
export function createNorthernPlains({bounds,columns,meshX,heightAt,roadX,riverX,riverY,riverHalfWidth,surfaceWeights}){
 const [minX,,maxX,start]=bounds,end=start+PLAINS_LENGTH,N=PLAINS_LENGTH/PLAINS_STEP;
 const xs=columns.map(x=>meshX(x,start));
 if(xs[0]!==minX||xs.at(-1)!==maxX||xs.some((x,i)=>i>0&&x<=xs[i-1]))throw Error("Invalid Palancar seam columns");
 const zs=Array.from({length:N+1},(_,i)=>start+i*PLAINS_STEP),width=xs.length;
 const center=riverX(start),half=riverHalfWidth(start),water=riverY(start),road=roadX(start),plain=heightAt(road,start);
 if(![center,half,water,road,plain].every(Number.isFinite))throw Error("Invalid Palancar seam reference");
 const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
 // Maintain the current channel at the seam. Its canonical northward turn is
 // reserved for the later hydrology/atlas pass; do not assert the temporary strip as final.
 const riverCenter=z=>center,riverLevel=z=>water-.0008*(z-start),riverWidth=z=>half;
 const routeX=z=>road+2*Math.sin((z-start)/165)*smooth((z-start)/180);
 const edge=xs.map(x=>heightAt(x,start)),edgeWeights=xs.map(x=>surfaceWeights(x,start));
 if(!edge.every(Number.isFinite))throw Error("Nonfinite terrain seam");
 const grid=new Float32Array(width*zs.length);
 for(let j=0;j<zs.length;j++)for(let i=0;i<width;i++){
  const z=zs[j],x=xs[i],d=z-start,w=smooth(d/900),dist=Math.abs(x-center);
  const dry=plain+.42*Math.sin((x-road)/130)*Math.sin(d/140)+.14*Math.sin(d/73);
  const level=riverLevel(z),bed=level-1.55-.65*(1-clamp(dist/half));
  const target=mix(bed,Math.max(dry,level+.75),smooth((dist-half*.82)/5.4));
  grid[j*width+i]=j===0?edge[i]:mix(edge[i],target,w);
 }
 const at=(i,j)=>grid[j*width+i],bracket=(arr,n)=>{let l=0,r=arr.length-1;while(r-l>1){const m=(l+r)>>1;if(arr[m]<=n)l=m;else r=m;}return l;};
 function sample(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<minX||x>maxX||z<start||z>end)return NaN;
  const i=bracket(xs,x),j=bracket(zs,z),a=(x-xs[i])/(xs[i+1]-xs[i]),b=(z-zs[j])/PLAINS_STEP;
  const A=at(i,j),B=at(i+1,j),C=at(i,j+1),D=at(i+1,j+1);
  return a+b<=1?A+(B-A)*a+(C-A)*b:D+(C-D)*(1-a)+(B-D)*(1-b);
 }
 function weights(i,z){
  const x=xs[i],d=z-start,w=smooth(d/900),bank=1-smooth((Math.abs(x-center)-half)/8);
  const target=[.85*(1-bank),0,bank,0];
  return edgeWeights[i].map((v,k)=>mix(v,target[k],w));
 }
 // The fork itself is a reserved location, not three invented roads. The book
 // specifies north to Ceunon, east to Yazuac, and a southern branch.
 const forkZ=start+1000,forkX=routeX(forkZ);
 const destinations=[[43,start+180,"plains-descent","Saída do vale · descida para as planícies"],[44,forkZ,"plains-fork","Planícies · futura bifurcação"]].map(([key,z,id,label])=>{
  const x=routeX(z);return {key,id,label:label+" (blockout)",shortLabel:key===43?"Descida":"Bifurcação",regionLabel:"Planícies do norte",position:[x,sample(x,z),z],yaw:Math.PI,technical:true};
 });
 return {start,end,xs,zs,at,heightAt:sample,weights,roadX:routeX,riverX:riverCenter,riverY:riverLevel,riverHalfWidth:riverWidth,bounds:[minX,start,maxX,end],destinations,fork:{position:[forkX,sample(forkX,forkZ),forkZ],branches:[{bearing:"north",towards:"Ceunon",status:"reserved"},{bearing:"east",towards:"Yazuac",status:"reserved"},{bearing:"south",towards:null,status:"reserved"}]},roadPoints:zs.map(z=>[routeX(z),z]),riverPoints:zs.map(z=>[center,z])};
}
