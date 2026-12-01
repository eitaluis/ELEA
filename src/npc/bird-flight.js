// Shared bird locomotion. Localities provide only refuge, flight range and speeds.
// Existing NPC health and fear remain authoritative.
import { injurySpeed } from "./survival.js?v=birds-v1";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function tickBird(runtime,a,dt,fear,night=false){
 const cfg=a.definition.flight,p=a.group.position,ground=a.definition.groundBird;
 const b=a.flightState??={mode:"ground",timer:4+a.phase%7,angle:cfg.phase||0,flightTime:0,fallSpeed:0};
 const [hx,hz]=cfg.home, floor=(x,z)=>runtime.heightAt(x,z)+.04;
 const h=floor(p.x,p.z);
 const animate=(clip,state,moving)=>{a.state=state;a.moving=moving;runtime._setAnimation(a,clip);a.mixer?.update(dt);};
 const transition=mode=>{b.mode=mode;b.timer=0;};
 if(a.life.dead){
  if(a.life.consumed)return true;
  if(p.y>h+.1){b.mode="fall";b.fallSpeed=Math.min(22,b.fallSpeed+9.81*dt);p.y=Math.max(h,p.y-b.fallSpeed*dt);animate("Glide","fall",false);}
  else {p.y=h;b.mode="dead";a.state="dead";a.moving=false;runtime._deathPose(a);}
  return true;
 }
 const panicked=fear==="flee", threat=a.life.threat;
 const speed=cfg.speed*injurySpeed(a.life), altitude=cfg.cruise+(ground?0:(a.phase%3)*1.2);
 b.timer+=dt;
 if(b.mode==="ground"){
  // Domestic birds walk/peck through the established terrestrial route, taking
  // only brief escape flights. No owl routine flight in the current daylight scene.
  const closeThreat=panicked&&threat&&Math.hypot(threat.x-p.x,threat.z-p.z)<(ground?5:25);
  const ordinary=!ground&&(!cfg.night||night)&&fear==="calm"&&b.timer>7+(a.phase%8);
  if((closeThreat||ordinary)&&a.life.health/a.life.maxHealth>.25){
   b.startX=p.x;b.startZ=p.z;b.flightTime=0;b.mode="takeoff";b.timer=0;
  }else if(ground){return false;}
  else {animate(fear==="calm"?"Peck":"Idle",fear==="calm"?"peck":"alert",false);return true;}
 }
 if(b.mode==="takeoff"){
  const rise=ground?3:Math.max(5,speed*.85);
  p.y=Math.min(h+altitude,p.y+rise*dt);
  animate("Fly","takeoff",true);
  if(p.y>=h+altitude-.1)transition("flight");
  return true;
 }
 if(b.mode==="flight"||b.mode==="return"){
  b.flightTime+=dt;
  let tx=hx,tz=hz;
  if(b.mode==="flight"){
   const radius=ground?Math.min(5,cfg.range*.35):Math.min(42,cfg.range*.38);
   b.angle+=speed*dt/Math.max(2,radius);
   tx=hx+Math.cos(b.angle)*radius;tz=hz+Math.sin(b.angle)*radius;
   if(panicked&&threat){
    const dx=p.x-threat.x,dz=p.z-threat.z,len=Math.hypot(dx,dz)||1;
    const fx=p.x+dx/len*12,fz=p.z+dz/len*12;
    if(Math.hypot(fx-hx,fz-hz)<cfg.range*.8){tx=fx;tz=fz;}
   }
   if((ground&&b.flightTime>2.5)||(!ground&&b.flightTime>18+a.phase%15&&!panicked)||(!ground&&a.life.health/a.life.maxHealth<.25))transition("return");
  }
  if(b.mode==="return"){tx=hx;tz=hz;}
  const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),step=Math.min(d,speed*dt);
  if(d>.01){p.x+=dx/d*step;p.z+=dz/d*step;runtime._face(a,dx,dz,dt);}
  // Wild birds maintain a terrain-relative clearance; not a canopy mesh solver.
  const desired=floor(p.x,p.z)+altitude;
  p.y=Math.max(floor(p.x,p.z)+.15,p.y+clamp(desired-p.y,-5*dt,9*dt));
  animate(!ground&&b.mode==="flight"&&!panicked&&Math.floor(b.flightTime/4)%2===1?"Glide":"Fly",panicked?"flee-flight":b.mode,true);
  if(b.mode==="return"&&d<.25)transition("land");
  return true;
 }
 if(b.mode==="land"){
  if(panicked&&!ground){transition("takeoff");return true;}
  const landing=floor(p.x,p.z);
  p.y=Math.max(landing,p.y-(ground?2.5:6)*dt);
  animate("Fly","landing",true);
  if(p.y<=landing+.03){p.y=landing;transition("ground");animate("Idle","idle",false);}
  return true;
 }
 return false;
}
