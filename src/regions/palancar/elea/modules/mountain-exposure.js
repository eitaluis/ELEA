// Low-resolution terrain horizon visibility. Same geography and samples on both devices.
export function createMountainExposure(height,sun,{minX=-3000,maxX=3000,minZ=-3000,maxZ=1500,step=50}={}){
 const nx=Math.ceil((maxX-minX)/step)+1,nz=Math.ceil((maxZ-minZ)/step)+1;
 const heights=new Float32Array(nx*nz),values=new Uint8Array(nx*nz);
 const length=Math.hypot(sun[0],sun[2]),dx=sun[0]/length,dz=sun[2]/length,grade=sun[1]/length;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)heights[j*nx+i]=height(minX+i*step,minZ+j*step);
 function at(x,z){
  const i=clamp(x,0,nx-1),j=clamp(z,0,nz-1),a=Math.floor(i),b=Math.floor(j),c=Math.min(a+1,nx-1),d=Math.min(b+1,nz-1),u=i-a,v=j-b;
  return (heights[b*nx+a]*(1-u)+heights[b*nx+c]*u)*(1-v)+(heights[d*nx+a]*(1-u)+heights[d*nx+c]*u)*v;
 }
 let shadowed=0;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const y=heights[j*nx+i];let horizon=-Infinity;
  for(const r of [1,2,3,5,8,12,18,26,38]){
   const x=i+dx*r,z=j+dz*r;if(x<0||z<0||x>nx-1||z>nz-1)break;
   horizon=Math.max(horizon,(at(x,z)-y-3)/(r*step));
  }
  const visibility=1-smooth(grade-.07,grade+.12,horizon);
  const edge=Math.min(i,j,nx-1-i,nz-1-j);
  const value=1-(1-visibility)*smooth(0,4,edge);
  values[j*nx+i]=Math.round(value*255);if(value<.5)shadowed++;
 }
 function sample(x,z){
  const i=(x-minX)/step,j=(z-minZ)/step;
  if(i<0||i>nx-1||j<0||j>nz-1)return 1;
  const a=Math.floor(i),b=Math.floor(j),c=Math.min(a+1,nx-1),d=Math.min(b+1,nz-1),u=i-a,v=j-b;
  return ((values[b*nx+a]*(1-u)+values[b*nx+c]*u)*(1-v)+(values[d*nx+a]*(1-u)+values[d*nx+c]*u)*v)/255;
 }
 return {sample,stats:{revision:"terrain-horizon-v1",grid:[nx,nz],step,shadowedSamples:shadowed,sampleCount:nx*nz}};
}
