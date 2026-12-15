import {createDrogonEmbers,drogonConeTargets,DROGON_ABILITIES} from "./drogon-abilities.mjs?v=drogon-abilities-1";
// The existing owner-only loaded actor is the sole enable switch.
export function createDrogonEncounterFX({T,scene,audio,lowMemory=false,world=()=>null,combat=()=>null}){
 let flame=null,preload=null,lastWing=0,lastRoar=0;
 const stats={fire:0,bite:0,roar:0,lastDamage:0,wingbeats:0,assets:[]};
 function samples(){if(preload||!audio.context)return;
  preload=Promise.allSettled(Object.entries({"dragon.fire":"drogon-fire","dragon.bite":"drogon-bite","dragon.drogonRoar":"drogon-roar","dragon.wingbeat":"drogon-wingbeat"}).map(async ([key,name])=>{
   if(await audio.registerSample(key,new URL("../../assets/audio/drogon/"+name+".ogg",import.meta.url).href))stats.assets.push(key);
  }));
 }
 function clear(a,b){
  const city=world(),n=Math.max(2,Math.ceil(a.distanceTo(b)/1.25)),r=.11;if(!city)return false;
  for(let i=1;i<n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
   const h=city.heightAt(x,z);if(!Number.isFinite(h)||y<h+.18)return false;
   for(const c of city.colliders||[]){if(c.active===false||x<c.minX-r||x>c.maxX+r||z<c.minZ-r||z>c.maxZ+r)continue;
    if(y>=((Number.isFinite(c.minY)?c.minY:h)-r)&&y<=((Number.isFinite(c.maxY)?c.maxY:h+4)+r))return false;
   }
  }
  return true;
 }
 const fb=document.getElementById("drogon-fire-tap"),bb=document.getElementById("drogon-bite-tap");
 function tick(dt,instance,motion){
  const active=instance?.capabilities.abilities===true&&motion&&["grounded","airborne"].includes(motion.phase);
  if(fb)fb.hidden=!active;if(bb)bb.hidden=!active||motion.phase!=="grounded";
  if(!active){flame?.update(null);return;}
  samples();
  const sample=instance.abilityFrame(dt);
  const wing=instance.wingbeat?.()??0;
  const roar=instance.roarCue?.()??0;
  if(roar>lastRoar){lastRoar=roar;if(audio.emit("dragon.drogonRoar",{position:instance.mouthPose(false).origin,volume:.85,actorId:"drogon"}))stats.roar++;}
  if(wing>lastWing){lastWing=wing;if(audio.emit("dragon.wingbeat",{position:instance.mouthPose(false).origin,volume:.52,actorId:"drogon"}))stats.wingbeats++;}
  if(!sample||(!sample.active&&!sample.impact)){flame?.update(null);return;}
  const {origin,direction}=instance.mouthPose(sample.airborne),cfg=DROGON_ABILITIES[sample.kind];
  if(sample.kind==="fire"){
   flame??=createDrogonEmbers(T,scene,lowMemory);let reach=cfg.reach;
   const end=origin.clone();
   for(let step=4;step<=reach;step+=2){end.copy(origin).addScaledVector(direction,step);if(!clear(origin,end)){reach=step-2;break;}}
   flame.update(sample.active?origin:null,direction,sample.time,reach);
  }else flame?.update(null);
  if(sample.impact){
   stats[sample.kind]++;audio.emit("dragon."+sample.kind,{position:origin,volume:.94,actorId:"drogon"});
   const worldCombat=combat();
   const hostile=[...(worldCombat?.actors.values()||[])].filter(a=>a.kind==="npc"&&(a.target==="eragon"||a.target==="saphira")&&["fight","stagger","windup","attack"].includes(a.mode)&&worldCombat.targetable(a));
   const candidates=hostile.map(a=>({id:a.id,hostile:true,radius:a.radius,position:a.root.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.9,0))}));
   stats.lastDamage=drogonConeTargets({origin,forward:direction,candidates,kind:sample.kind,clear}).reduce((n,h)=>n+(worldCombat.damage(h.id,h.damage,"saphira")||0),0);
  }
 }
 return {tick, snapshot:()=>({...stats,flameVisible:flame?.visible()||false}),dispose(){flame?.dispose();if(fb)fb.hidden=true;if(bb)bb.hidden=true;}};
}
