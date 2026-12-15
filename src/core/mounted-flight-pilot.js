// Shared technical flight controller. Actor adapter supplies seat and clearance.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const approach=(v,t,d)=>v+clamp(t-v,-d,d);
// Approved gameplay targets in m/s; not canonical dragon speed measurements.
// Experimental higher flight ceiling; world footprint boundaries and clearance still apply.
export const MOUNTED_VERTICAL=Object.freeze({ceiling:1500,climb:30,descend:36,landing:32,acceleration:16,tap:35});
// Ground gait is a conservative test pace matching the measured BGE foot excursion, not final dragon speed.
export const BGE_GROUND_SPEED=Object.freeze({walk:.6,run:1.2});
export const MOUNTED_FLIGHT_SPEED=Object.freeze({cruise:45,sprint:70,acceleration:14,braking:20});
// Solo-only higher speed experiment; online pilot limits remain unchanged.
export const SOLO_FLIGHT_SPEED=Object.freeze({cruise:75,sprint:110,acceleration:32,braking:38});
export const DROGON_FLIGHT_SPEED=Object.freeze({cruise:100,sprint:135,acceleration:37,braking:50});
export const SOLO_VERTICAL=Object.freeze({...MOUNTED_VERTICAL,climb:46,descend:50,landing:44,acceleration:27,tap:45});
// The private Drogon uses body-relative flight. Look deltas only orbit its camera.
export function mountedLookFrame({freeOrbit,look,axisState,cameraYaw,cameraPitch}){
 const dx=Number(look?.x)||0,dy=Number(look?.y)||0;
 const yaw=freeOrbit?Math.atan2(Math.sin(cameraYaw-dx*.0026),Math.cos(cameraYaw-dx*.0026)):cameraYaw;
 return {yaw,pitch:clamp(cameraPitch+dy*.0021,.10,.85),controls:{...axisState,steerX:freeOrbit?0:dx,attack:freeOrbit?axisState.descendHeld&&axisState.attack:axisState.attack}};
}
export function soloWingRate(visual,speed=0,vertical=0,phase="airborne"){
 const ratio=clamp(speed/SOLO_FLIGHT_SPEED.sprint,0,1);
 if(visual==="fly")return 1.35+.5*ratio+.12*clamp(vertical/46,0,1);
 if(visual==="hover")return phase==="takeoff"?1.65:phase==="landing"?1.35:1.45;
 return 1;
}
export function mountedFlightVisual(phase,speed,steady=false){
 if(phase==="idle"||phase==="grounded")return "idle";
 if(phase==="takeoff"||phase==="landing"||speed<2)return "hover";
 return steady&&speed>=MOUNTED_FLIGHT_SPEED.cruise*.94?"glide":"fly";
}
export function mountedCameraDistance({native=false,speed=0,grounded=false,fastSolo=false}={}){
 const ratio=clamp((Number(speed)||0)/(fastSolo?SOLO_FLIGHT_SPEED.sprint:MOUNTED_FLIGHT_SPEED.sprint),0,1);
 return native?(grounded?30:34+(fastSolo?15:8)*ratio):(grounded?11:13+7*ratio);
}
// Spawn places the rider outside the dragon's conservative radius (radius + 5).
// A pilot mount is explicitly instant: don't require an unreachable exact lateral point.
export function mountReach(radius,native){
 if(!Number.isFinite(radius)||radius<=0)return 0;
 return native?radius+10:radius+4;
}
export function withinMountReach(player,dragon,radius,native){
 if(!player||!dragon||![player.x,player.y,player.z,dragon.x,dragon.y,dragon.z].every(Number.isFinite))return false;
 const range=mountReach(radius,native);
 return range>0&&Math.hypot(player.x-dragon.x,player.y-dragon.y,player.z-dragon.z)<=range;
}
export function proxyAirFloor({heightAt,bounds,colliders=[]},x,z,radius=5.8){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!bounds||bounds.length!==4||x-radius<bounds[0]||x+radius>bounds[2]||z-radius<bounds[1]||z+radius>bounds[3])return null;
 let peak=heightAt(x,z);
 if(!Number.isFinite(peak))return null;
 for(let i=0;i<8;i++){const a=i*Math.PI/4,y=heightAt(x+radius*Math.cos(a),z+radius*Math.sin(a));if(!Number.isFinite(y))return null;peak=Math.max(peak,y);}
 for(const b of colliders){
  if(!b||b.active===false||![b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite))continue;
  const dx=Math.max(b.minX-x,0,x-b.maxX),dz=Math.max(b.minZ-z,0,z-b.maxZ);
  if(dx*dx+dz*dz>=radius*radius)continue;
  const ground=heightAt(x+clamp(0,b.minX-x,b.maxX-x),z+clamp(0,b.minZ-z,b.maxZ-z));
  if(!Number.isFinite(ground))return null;
  // Unknown blocker height: conservative provisional clearance; not certified canopy collision.
  peak=Math.max(peak,Number.isFinite(b.maxY)?b.maxY:ground+50);
 }
 return peak+20;
}
export function createMountedFlightPilot({root,heightAt,airFloor,clearGround,exitPoint,groundBlockReason=()=>null,canMount=()=>true,onMount=()=>{},onRelease=()=>{},follow=()=>{},notify=()=>{},proxyOnly=true,groundLocomotion=false,fastSolo=false,freeOrbit=false,companionLabel="Saphira",makeMountTransition=null,makeDismountTransition=null}){
 let phase="idle",speed=0,vertical=0,targetY=0,lastBlock=null,steady=false,bank=0,pitch=0,groundVisual="idle";
 const help=freeOrbit?'Drogon · W avança, A/D viram; mouse gira a câmera. Espaço sobe, F desce, E pousa.':'Voo técnico · W/A/S/D, Espaço sobe, F desce, E pousa.';
 const p=root.position,flight=freeOrbit?DROGON_FLIGHT_SPEED:fastSolo?SOLO_FLIGHT_SPEED:MOUNTED_FLIGHT_SPEED,vert=fastSolo?SOLO_VERTICAL:MOUNTED_VERTICAL;
 let airTime=0,brakeTime=0,steadyAirTime=0,transition=null,transitionExit=null;
 function visual(){if(phase==="mounting"||phase==="dismounting")return "ground";if(phase==="grounded")return groundVisual;if(phase==="braking")return speed>2?"fly":"hover";if(fastSolo&&phase==="airborne"&&speed>=2){
  // Sustained straight flight, not a brief slot on the global flight timer.
  if(freeOrbit)return steady&&steadyAirTime%5.25>=1.35?"glide":"fly";
  return steady&&airTime%6>=4.5?"glide":"fly";
 }return mountedFlightVisual(phase,speed,steady);}
 function mount(){
  if(phase!=="idle")return false;
  if(!clearGround(p.x,p.z)){notify("Montaria bloqueada: "+companionLabel+" precisa de uma clareira livre. Afaste-se de obstáculos e chame com Q.");return false;}
  if(!exitPoint()){notify("Montaria bloqueada: sem ponto seguro para desmontar.");return false;}
  const y=heightAt(p.x,p.z);if(!Number.isFinite(y)||Math.abs(p.y-y)>.2){notify("Montaria bloqueada: "+companionLabel+" precisa estar em solo.");return false;}
  if(!Number.isFinite(airFloor(p.x,p.z))){notify("Montaria bloqueada: sem espaço aéreo dentro da região.");return false;}
  if(!canMount())return false;
  phase="grounded";speed=vertical=0;steady=false;airTime=brakeTime=steadyAirTime=0;targetY=y;transition=makeMountTransition?.()||null;if(transition)phase="mounting";onMount();if(!transition)follow();notify(proxyOnly?"Montaria técnica · proxy. Espaço/Subir para decolar.":companionLabel+" · montaria experimental. Espaço/Subir para decolar.");return true;
 }
 function takeoff(){groundVisual="idle";const floor=airFloor(p.x,p.z);if(!Number.isFinite(floor))return false;phase="takeoff";targetY=Math.max(p.y,floor+2);speed=vertical=0;steady=false;steadyAirTime=0;return true;}
 function exit(){
  if(phase==="idle")return false;
  if(phase==="grounded"){const out=clearGround(p.x,p.z)&&exitPoint();if(!out){notify("Sem espaço seguro para desmontar.");return false;}transition=makeDismountTransition?.(out)||null;if(transition){transitionExit=out;phase="dismounting";speed=vertical=0;return true;}phase="idle";speed=vertical=0;onRelease(out);notify("Desmontagem técnica concluída.");return true;}
  if(phase!=="airborne"){notify("Aguarde a manobra terminar.");return false;}
  if(!clearGround(p.x,p.z)){lastBlock=groundBlockReason(p.x,p.z)||"terreno ou área de contato indisponível.";notify("Pouso bloqueado: "+lastBlock);return false;}
  lastBlock=null;steady=false;if(fastSolo&&speed>2){phase="braking";brakeTime=0;return true;}phase="landing";speed=vertical=0;return true;
 }
 function altitude(y,dt,maxUp=vert.climb,maxDown=vert.descend){
  const diff=y-p.y,a=vert.acceleration;
  const desired=Math.sign(diff)*Math.min(diff>=0?maxUp:maxDown,Math.abs(diff)*2,Math.sqrt(2*a*Math.abs(diff)));
  const v=approach(vertical,desired,dt*a);
  if(Math.abs(diff)<.06||Math.abs(v*dt)>=Math.abs(diff)&&Math.sign(v)===Math.sign(diff)){p.y=y;vertical=0;return true;}
  p.y+=v*dt;vertical=v;return false;
 }
 function step(dt,controls={}){
  if(phase==="idle")return;dt=clamp(Number(dt)||0,0,.05);steady=false;
  if(phase!=="airborne"){bank=approach(bank,0,dt*1.5);if(phase!=="takeoff"||!fastSolo)pitch=approach(pitch,0,dt*1.5);}
  const y=heightAt(p.x,p.z);
  if(!Number.isFinite(y)){speed=vertical=0;return;}
  if(phase==="mounting"||phase==="dismounting"){
   let result="abort";try{result=transition.update(dt);}catch{}
   if(result==="pending")return;
   const wasMount=phase==="mounting";if(result==="done"){transition=null;if(wasMount){phase="grounded";follow();notify("Montaria QA concluída · Espaço para decolar.");}else{phase="idle";onRelease(transitionExit);notify("Desmontagem QA concluída.");}transitionExit=null;return;}
   const recovery=transition?.abort?.();transition=null;transitionExit=null;if(wasMount&&recovery){phase="idle";onRelease(recovery);}else{phase="grounded";follow();}notify("Sequência QA interrompida; posição segura restaurada.");return;
  }
  if(phase==="grounded"){p.y=y;speed=0;groundVisual="idle";if(controls.jump||controls.climbHeld){if(!clearGround(p.x,p.z)||!takeoff())notify("Decolagem bloqueada: aguarde a área ficar livre.");}else if(groundLocomotion&&clearGround(p.x,p.z)){const throttle=clamp(Number(controls.axisY)||0,0,1),mouse=freeOrbit?0:clamp((Number(controls.steerX)||0)/Math.max(1,dt*750),-1,1),turn=clamp((Number(controls.axisX)||0)+mouse,-1,1),heading=root.rotation.y-turn*dt*.55;
   if(freeOrbit&&throttle<=.08&&Math.abs(turn)>.08)root.rotation.y=Math.atan2(Math.sin(heading),Math.cos(heading));
   if(throttle>.08){const desired=throttle*(controls.sprint?BGE_GROUND_SPEED.run:BGE_GROUND_SPEED.walk),nx=p.x+Math.cos(heading)*desired*dt,nz=p.z-Math.sin(heading)*desired*dt,ny=heightAt(nx,nz);if(Number.isFinite(ny)&&Math.abs(ny-y)<=.15&&clearGround(nx,nz)){p.x=nx;p.y=ny;p.z=nz;root.rotation.y=Math.atan2(Math.sin(heading),Math.cos(heading));speed=desired;groundVisual=controls.sprint?"run":"walk";}}}follow();return;}
  if(phase==="braking"){
   if(!clearGround(p.x,p.z)){lastBlock=groundBlockReason(p.x,p.z)||"área de contato indisponível.";phase="airborne";notify("Pouso interrompido: "+lastBlock);follow();return;}
   brakeTime+=dt;speed=approach(speed,0,dt*flight.braking);vertical=0;targetY=p.y;
   const nx=p.x+Math.cos(root.rotation.y)*speed*dt,nz=p.z-Math.sin(root.rotation.y)*speed*dt,there=airFloor(nx,nz);
   if(Number.isFinite(there)&&p.y>=there&&clearGround(nx,nz)){p.x=nx;p.z=nz;}else speed=0;
   if(speed<.05||brakeTime>4){phase="landing";speed=0;}follow();return;
  }
  if(phase==="landing"){
   if(!clearGround(p.x,p.z)){lastBlock=groundBlockReason(p.x,p.z)||"área de contato indisponível.";takeoff();notify("Pouso interrompido: "+lastBlock);follow();return;}
   if(altitude(y,dt,12,vert.landing)){phase="grounded";groundVisual="idle";targetY=y;notify(companionLabel+(exitPoint()?" em solo · E para desmontar.":" em solo · permaneça montado: sem saída segura."));}follow();return;
  }
  const floor=airFloor(p.x,p.z);if(!Number.isFinite(floor)){speed=vertical=0;follow();return;}
  if(phase==="takeoff"){
   // Keep the rise continuous when the player holds climb/forward. Only enter
   // horizontal flight once the full air footprint is clear.
   const continuing=fastSolo&&(controls.climbHeld||Number(controls.axisY)>.08);
   if(continuing&&p.y>=floor+.5){phase="airborne";airTime=0;targetY=controls.climbHeld?p.y+vert.climb*1.1:Math.max(p.y,floor+2);notify(help);follow();return;}
   const reached=altitude(continuing?Math.max(targetY,floor+Math.min(12,vert.climb*.3)):Math.max(targetY,floor+2),dt);
   if(fastSolo&&p.y-y>10)pitch=approach(pitch,.16,dt*1.5);
   if(reached){phase="airborne";airTime=0;targetY=p.y;notify(help);}follow();return;
  }
  airTime+=dt;
  const up=!!controls.climbHeld,down=!!controls.descendHeld;
  const verticalIntent=Number(up)-Number(down);
  if(controls.jump&&!down)targetY+=vert.tap;
  if(controls.attack&&!up)targetY-=vert.tap;
  if(verticalIntent>0)targetY=Math.max(targetY,p.y+vert.climb*1.1);
  if(verticalIntent<0)targetY=Math.min(targetY,p.y-vert.descend*1.1);
  targetY=clamp(targetY,floor,Math.max(floor,y+vert.ceiling));
  const mouse=freeOrbit?0:clamp((Number(controls.steerX)||0)/Math.max(1,dt*750),-1,1);
  const turn=clamp((Number(controls.axisX)||0)+mouse,-1,1),throttle=clamp(Number(controls.axisY)||0,0,1);
  bank=approach(bank,turn*.52,dt*1.8);
  pitch=approach(pitch,clamp((targetY-p.y)*.012,-.30,.26),dt*1.2);
  const yawRate=1.1-.45*clamp(speed/flight.sprint,0,1),heading=root.rotation.y-turn*dt*yawRate;
  root.rotation.y=Math.atan2(Math.sin(heading),Math.cos(heading));
  const desired=throttle*(controls.sprint?flight.sprint:flight.cruise);
  const feel=freeOrbit&&desired>speed?.65+.35*clamp(speed/32,0,1):1;
  speed=approach(speed,desired,dt*(desired<speed?flight.braking:flight.acceleration*feel));
  const nx=p.x+Math.cos(root.rotation.y)*speed*dt,nz=p.z-Math.sin(root.rotation.y)*speed*dt,there=airFloor(nx,nz);
  if(!Number.isFinite(there)||there>y+vert.ceiling){speed=0;altitude(targetY,dt);follow();return;}
  // Climb before moving into a higher footprint. Never descend below the current or next footprint.
  if(p.y<Math.max(floor,there)-.03){speed=0;targetY=Math.max(targetY,there);altitude(Math.max(targetY,floor,there),dt);follow();return;}
  altitude(Math.max(targetY,floor,there),dt);
  if(p.y>=there-.03){p.x=nx;p.z=nz;steady=throttle>=(freeOrbit?.50:.95)&&(!freeOrbit||speed>=38)&&!controls.sprint&&Math.abs(turn)<.08&&!controls.jump&&!controls.attack&&!verticalIntent&&Math.abs(vertical)<.5&&Math.abs(speed-desired)<.25;}else speed=0;
  follow();
 }
 function update(dt,controls={}){const total=clamp(Number(dt)||0,0,fastSolo?.20:.05);if(!total)return;const count=Math.ceil(total/.05),slice=total/count;for(let i=0;i<count;i++){step(slice,{...controls,steerX:(Number(controls.steerX)||0)/count,jump:i===0&&controls.jump,attack:i===0&&controls.attack});if(freeOrbit)steadyAirTime=phase==="airborne"&&steady?steadyAirTime+slice:0;}}
 return {mount,exit,update,get active(){return phase!=="idle";},get grounded(){return phase==="grounded";},get flightState(){return phase==="airborne"||phase==="braking"?"fly":phase==="landing"?"land":phase==="takeoff"?"takeoff":"idle";},refreshRider(){if(phase!=="idle"&&phase!=="mounting"&&phase!=="dismounting")follow();},get visualState(){return visual();},get attitude(){return {bank:phase==="airborne"?bank:0,pitch:phase==="airborne"||fastSolo&&phase==="takeoff"?pitch:0};},snapshot:()=>({phase,sequence:transition?.snapshot?.()||null,speed,vertical,targetY,bank,pitch,ceiling:vert.ceiling,visualState:visual(),fastSolo,wingRate:fastSolo?soloWingRate(visual(),speed,vertical,phase):1,groundLocomotion,freeOrbit,speedCap:flight.cruise,boostCap:flight.sprint,technical:true,proxyOnly,lastLandingBlock:lastBlock})};
}
