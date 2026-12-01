// Guided technical traversal, not a final mounting or dragon locomotion system.
// Localities supply waypoints. The global runtime owns actor movement and lifecycle.
export function createGuidedFlight(){
 let route=null,index=0,along=0,position=null,heading=[0,-1];
 function start(value){
  if(route||!value?.technical||!Array.isArray(value.points)||value.points.length<2||!value.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))||!Array.isArray(value.landing)||value.landing.length!==3||!value.landing.every(Number.isFinite))return false;
  route=value;index=0;along=0;position=[...route.points[0]];heading=[0,-1];return true;
 }
 function update(dt){
  if(!route)return null;
  let remaining=Math.max(0,Math.min(.1,dt));
  while(index<route.points.length-1){
   const a=route.points[index],b=route.points[index+1],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],length=Math.hypot(dx,dy,dz);
   if(length<.001){index++;along=0;continue;}
   const horizontal=Math.hypot(dx,dz);
   if(horizontal>.01)heading=[dx/horizontal,dz/horizontal];
   const speed=horizontal<1?55:78,step=Math.min(length-along,speed*remaining);
   along+=step;remaining-=step/speed;
   const f=along/length;position=a.map((v,i)=>v+(b[i]-v)*f);
   if(along>=length-.00001){index++;along=0;if(remaining>0)continue;}
   break;
  }
  const done=index>=route.points.length-1;
  const result={position:[...position],heading:[...heading],done,landing:[...route.landing]};
  if(done)route=null;
  return result;
 }
 return {start,update,get active(){return !!route;},cancel(){route=null;},snapshot:()=>({active:!!route,route:route?.id??null,segment:index,position:position&&[...position],heading:[...heading],technical:true})};
}
