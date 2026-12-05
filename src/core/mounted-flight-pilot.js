// Shared technical flight controller. Actor adapter supplies seat and clearance.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const approach=(v,t,d)=>v+clamp(t-v,-d,d);
// Approved gameplay targets in m/s; not canonical dragon speed measurements.
export const MOUNTED_FLIGHT_SPEED=Object.freeze({cruise:45,sprint:70,acceleration:14,braking:20});
export function mountedFlightVisual(phase,speed,steady=false){
 if(phase==="idle"||phase==="grounded")return "idle";
 if(phase==="takeoff"||phase==="landing"||speed<2)return "hover";
 return steady&&speed>=MOUNTED_FLIGHT_SPEED.cruise*.94?"glide":"fly";
}
export function mountedCameraDistance({native=false,speed=0,grounded=false}={}){
 const ratio=clamp((Number(speed)||0)/MOUNTED_FLIGHT_SPEED.sprint,0,1);
 return native?(grounded?30:34+8*ratio):(grounded?11:13+7*ratio);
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
export function createMountedFlightPilot({root,heightAt,airFloor,clearGround,exitPoint,groundBlockReason=()=>null,canMount=()=>true,onMount=()=>{},onRelease=()=>{},follow=()=>{},notify=()=>{},proxyOnly=true}){
 let phase="idle",speed=0,vertical=0,targetY=0,lastBlock=null,steady=false;
 const p=root.position;
 function mount(){
  if(phase!=="idle")return false;
  if(!clearGround(p.x,p.z)){notify("Montaria bloqueada: Saphira precisa de uma clareira livre. Afaste-se de obstáculos e chame com Q.");return false;}
  if(!exitPoint()){notify("Montaria bloqueada: sem ponto seguro para desmontar.");return false;}
  const y=heightAt(p.x,p.z);if(!Number.isFinite(y)||Math.abs(p.y-y)>.2){notify("Montaria bloqueada: Saphira precisa estar em solo.");return false;}
  if(!Number.isFinite(airFloor(p.x,p.z))){notify("Montaria bloqueada: sem espaço aéreo dentro da região.");return false;}
  if(!canMount())return false;
  phase="grounded";speed=vertical=0;steady=false;targetY=y;onMount();follow();notify(proxyOnly?"Montaria técnica · proxy. Espaço/Subir para decolar.":"Saphira · montaria experimental. Espaço/Subir para decolar.");return true;
 }
 function takeoff(){const floor=airFloor(p.x,p.z);if(!Number.isFinite(floor))return false;phase="takeoff";targetY=Math.max(p.y,floor+2);speed=vertical=0;steady=false;return true;}
 function exit(){
  if(phase==="idle")return false;
  if(phase==="grounded"){const out=clearGround(p.x,p.z)&&exitPoint();if(!out){notify("Sem espaço seguro para desmontar.");return false;}phase="idle";speed=vertical=0;onRelease(out);notify("Desmontagem técnica concluída.");return true;}
  if(phase!=="airborne"){notify("Aguarde a manobra terminar.");return false;}
  if(!clearGround(p.x,p.z)){lastBlock=groundBlockReason(p.x,p.z)||"terreno ou área de contato indisponível.";notify("Pouso bloqueado: "+lastBlock);return false;}
  lastBlock=null;phase="landing";speed=vertical=0;steady=false;return true;
 }
 function altitude(y,dt,max=8){
  const diff=y-p.y;const v=approach(vertical,clamp(diff*2,-max,max),dt*5);
  if(Math.abs(diff)<.06||Math.abs(v*dt)>=Math.abs(diff)&&Math.sign(v)===Math.sign(diff)){p.y=y;vertical=0;return true;}
  p.y+=v*dt;vertical=v;return false;
 }
 function update(dt,controls={}){
  if(phase==="idle")return;dt=clamp(Number(dt)||0,0,.05);steady=false;
  const y=heightAt(p.x,p.z);
  if(!Number.isFinite(y)){speed=vertical=0;return;}
  if(phase==="grounded"){p.y=y;if(controls.jump){if(!clearGround(p.x,p.z)||!takeoff())notify("Decolagem bloqueada: aguarde a área ficar livre.");}follow();return;}
  if(phase==="landing"){
   if(!clearGround(p.x,p.z)){lastBlock=groundBlockReason(p.x,p.z)||"área de contato indisponível.";takeoff();notify("Pouso interrompido: "+lastBlock);follow();return;}
   if(altitude(y,dt,5)){phase="grounded";targetY=y;notify(exitPoint()?"Saphira em solo · E para desmontar.":"Saphira em solo · permaneça montado: sem saída segura.");}follow();return;
  }
  const floor=airFloor(p.x,p.z);if(!Number.isFinite(floor)){speed=vertical=0;follow();return;}
  if(phase==="takeoff"){if(altitude(Math.max(targetY,floor+2),dt)){phase="airborne";targetY=p.y;notify("Voo técnico · W/A/S/D, Espaço sobe, F desce, E pousa.");}follow();return;}
  if(controls.jump)targetY+=12;if(controls.attack)targetY-=12;
  targetY=clamp(targetY,floor,Math.max(floor,y+220));
  const turn=clamp(Number(controls.axisX)||0,-1,1),throttle=clamp(Number(controls.axisY)||0,0,1);
  const yawRate=1.1-.45*clamp(speed/MOUNTED_FLIGHT_SPEED.sprint,0,1),heading=root.rotation.y-turn*dt*yawRate;
  root.rotation.y=Math.atan2(Math.sin(heading),Math.cos(heading));
  const desired=throttle*(controls.sprint?MOUNTED_FLIGHT_SPEED.sprint:MOUNTED_FLIGHT_SPEED.cruise);
  speed=approach(speed,desired,dt*(desired<speed?MOUNTED_FLIGHT_SPEED.braking:MOUNTED_FLIGHT_SPEED.acceleration));
  const nx=p.x+Math.cos(root.rotation.y)*speed*dt,nz=p.z-Math.sin(root.rotation.y)*speed*dt,there=airFloor(nx,nz);
  if(!Number.isFinite(there)||there>y+220){speed=0;altitude(targetY,dt);follow();return;}
  // Climb before moving into a higher footprint. Never descend below the current or next footprint.
  if(p.y<Math.max(floor,there)-.03){speed=0;targetY=Math.max(targetY,there);altitude(Math.max(targetY,floor,there),dt);follow();return;}
  altitude(Math.max(targetY,floor,there),dt);
  if(p.y>=there-.03){p.x=nx;p.z=nz;steady=throttle>=.95&&!controls.sprint&&Math.abs(turn)<.08&&!controls.jump&&!controls.attack&&Math.abs(vertical)<.5&&Math.abs(speed-desired)<.25;}else speed=0;
  follow();
 }
 return {mount,exit,update,get active(){return phase!=="idle";},get grounded(){return phase==="grounded";},get flightState(){return phase==="airborne"?"fly":phase==="landing"?"land":phase==="takeoff"?"takeoff":"idle";},refreshRider(){if(phase!=="idle")follow();},get visualState(){return mountedFlightVisual(phase,speed,steady);},snapshot:()=>({phase,speed,vertical,targetY,visualState:mountedFlightVisual(phase,speed,steady),technical:true,proxyOnly,lastLandingBlock:lastBlock})};
}
