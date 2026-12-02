// Opt-in regional triangle supports; legacy single heightfield remains unchanged outside their bounds.
export function triangleHeight(t,x,z){
 const [a,b,c]=t,ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],det=ux*vz-uz*vx;
 if(Math.abs(det)<1e-9)return null;
 const u=((x-a[0])*vz-(z-a[2])*vx)/det,w=(ux*(z-a[2])-uz*(x-a[0]))/det;
 if(u< -1e-6||w< -1e-6||u+w>1+1e-6)return null;
 return a[1]+u*(b[1]-a[1])+w*(c[1]-a[1]);
}
export function createSurfaceNavigator(city,collisionWorld){
 const surfaces=(city?.walkableSurfaces||[]).filter(s=>s.type==="stacked"&&Array.isArray(s.bounds)&&s.bounds.length===4&&Array.isArray(s.triangles));
 const inBounds=(b,x,z,pad=0)=>x>=b[0]-pad&&x<=b[2]+pad&&z>=b[1]-pad&&z<=b[3]+pad;
 function active(x,z){return surfaces.some(s=>inBounds(s.bounds,x,z,.65));}
 function heights(x,z){const result=[];const ground=city?.heightAt?.(x,z);if(Number.isFinite(ground))result.push({y:ground,bottom:null});for(const s of surfaces){if(!inBounds(s.bounds,x,z))continue;for(const t of s.triangles){const y=triangleHeight(t,x,z);if(Number.isFinite(y))result.push({y,bottom:s.ceilingThickness>0?y-s.ceilingThickness:null});}}return result;}
 function support(x,z,y,rise=.30){let best=-Infinity;for(const h of heights(x,z))if(h.y<=y+rise+1e-6)best=Math.max(best,h.y);return Number.isFinite(best)?best:null;}
 function headroom(x,z,feet,height){let cap=Infinity;for(const h of heights(x,z))if(Number.isFinite(h.bottom)&&h.bottom>=feet+.32)cap=Math.min(cap,h.bottom-height-.025);return cap;}
 function fits(x,z,feet,height){return headroom(x,z,feet,height)>=feet-1e-5;}
 function resolveHorizontal(pos,height){collisionWorld?.resolve(pos,.34,height);}
 function probe(x,z,y,height){const feet=support(x,z,y,.03);if(!Number.isFinite(feet)||Math.abs(feet-y)>.04||!fits(x,z,feet,height))return null;const q={x,y:feet,z};resolveHorizontal(q,height);return Math.hypot(q.x-x,q.z-z)<.01?q:null;}
 return {active,support,headroom,fits,resolveHorizontal,probe,hasSurfaces:surfaces.length>0};
}
export function advanceStackedVertical(nav,state,dt,{jump=false,jumpSpeed=4.3,height=1.71}={}){
 let {x,y,z,grounded,velocity}=state;
 if(grounded){const s=nav.support(x,z,y,.30);if(Number.isFinite(s)&&y-s<=.35){y=s;velocity=0;}else{grounded=false;velocity=0;}}
 if(grounded&&jump){grounded=false;velocity=jumpSpeed;}
 if(!grounded){const before=y;velocity-=9.8*dt;y+=velocity*dt;if(velocity>0){const cap=nav.headroom(x,z,before,height);if(Number.isFinite(cap)&&y>cap){y=Math.max(before,cap);velocity=0;}}if(velocity<=0){const s=nav.support(x,z,before,.025);if(Number.isFinite(s)&&y<=s){y=s;velocity=0;grounded=true;}}}
 return {y,velocity,grounded};
}
