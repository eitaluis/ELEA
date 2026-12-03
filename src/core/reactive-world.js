import {CombatSystem} from "./combat.js?v=saphira-native-recall-20261202";
// Bridge to the shared NPC and survival runtime. No duplicate actor health.
export function createReactiveWorld({vitals,city,npcs,eragon,saphira,inventory,notify,active,reachCheck}){
  const combat=new CombatSystem({vitals,colliders:city.colliders||[],notify});
  combat.bounds=city.regionBounds;combat.reachCheck=reachCheck;
  combat.register("eragon",{name:"Eragon",kind:"player",root:eragon.root,radius:.34,heightAt:city.heightAt,
    canAttack:()=>active()&&!inventory.torchEquipped&&!inventory.torchBusy&&eragon.loaded&&eragon.grounded&&!eragon.interactionLocked,
    canMove:()=>active()&&eragon.grounded&&!eragon.interactionLocked,
    hasClip:key=>eragon.combatAnimation?.clips.has(key)===true,
    onMotion:()=>eragon.velocity.set(0,0,0),onDeath:()=>{inventory.stowTorch();eragon.velocity.set(0,0,0);}});
  // The existing dragon controller owns feeding, flight and bite; no duplicate attack path.
  if(saphira?.root)combat.register("saphira",{name:"Saphira",kind:"dragon",root:saphira.root,radius:2,forwardYawOffset:Math.PI/2,canAttack:()=>false,canMove:()=>false});
  for(const actor of npcs?.actors||[]){
    if(actor.encounter)continue;
    const def=actor.definition;
    const interrupt=()=>{npcs._cancelTransport(actor,"combat");actor.life.threat=null;actor.life.fear=0;actor.moving=false;};
    combat.register(def.id,{kind:actor.animal?"animal":"npc",name:def.displayName||def.id,root:actor.group,
      life:actor.life,max:actor.life.maxHealth,radius:actor.radius,
      courage:Number.isFinite(def.combat?.courage)?def.combat.courage:.45,
      allies:Array.isArray(def.combat?.allies)?def.combat.allies:[],
      heightAt:city.heightAt,groundOffset:.04,
      canBeTarget:()=>!!actor.visual&&actor.visible&&!actor.life.consumed,
      canAttack:()=>active()&&actor.visible&&!actor.animal,canMove:()=>actor.visible,
      hasClip:key=>actor.combatAnimation?.clips.has(key)===true,
      isIdle:()=>!actor.animal&&!actor.moving&&!actor.transport&&!actor.definition.transportTask&&actor.state==="idle",
      applyDamage:(amount,source,pos)=>npcs.damage(def.id,amount,source,pos),
      onHit:interrupt,onDeath:()=>{interrupt();actor.state="dead";if(!actor.combatAnimation?.clips.has("death"))npcs._deathPose(actor);}
    });
  }
  if(!combat.registerOwned("eragon","zarroc",{root:eragon.root,profile:{damage:34,reach:2.05,windup:.60,recovery:.933},
    onTake:()=>inventory.placeSword(true),onDrop:()=>inventory.placeSword(false)}))throw Error("Zarroc registration failed");
  inventory.bindCombat(combat);
  return combat;
}
