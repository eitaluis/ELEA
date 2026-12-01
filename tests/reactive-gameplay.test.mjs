import assert from "node:assert/strict";
import { CombatSystem } from "../src/core/combat.js";
import { CompanionRecall } from "../src/core/companion-recall.js";
import { VitalsController } from "../src/core/vitals.js";
const root=(x,z)=>({position:{x,y:0,z},rotation:{y:0}});
const tick=(c,n=10)=>{for(let i=0;i<n;i++)c.step(.05);};
const create=(colliders=[])=>{
  const vitals=new VitalsController(), c=new CombatSystem({vitals,colliders,rng:()=>1});
  c.register("eragon",{kind:"player",root:root(0,0)});
  c.register("saphira",{kind:"dragon",root:root(0,50)});
  c.register("npc",{root:root(0,-1),courage:.2});
  return {c,vitals};
};
{
 const {c}=create();assert.ok(c.requestAttack("eragon"));assert.equal(c.requestAttack("eragon"),false);
 c.actors.get("eragon").root.rotation.y=Math.PI;tick(c,6);
 assert.equal(c.actors.get("npc").health,88);tick(c,10);
 assert.equal(c.npcIntent("npc").mode,"flee");
 c.damage("npc",100,"eragon");assert.equal(c.npcIntent("npc").mode,"dead");
 assert.equal(c.requestAttack("npc"),false);
}
{
 const {c}=create([{minX:-1,maxX:1,minZ:-.6,maxZ:-.4}]);c.requestAttack("eragon");tick(c);
 assert.equal(c.actors.get("npc").health,100);
}
{
 const {c,vitals}=create();assert.ok(c.setGuard("eragon",true));assert.equal(c.requestAttack("eragon"),false);
 c.damage("eragon",20,"npc");assert.equal(vitals.snapshot().eragonHealth.current,93);
 assert.equal(c.actors.get("saphira").mode,"defend");
 c.actors.get("npc").root.position.z=1;c.damage("eragon",20,"npc");
 assert.equal(vitals.snapshot().eragonHealth.current,73);
 assert.equal(c.requestAttack("saphira","eragon"),false);
 c.damage("saphira",200,"npc");assert.ok(c.ended);
 for(let i=0;i<100;i++)vitals.update(.1);assert.equal(vitals.snapshot().saphiraHealth.current,0);
}
{
 const {c}=create();const item=root(0,-.5);
 assert.ok(c.registerItem("tool",{root:item,profile:{damage:25,reach:2,windup:.2,recovery:.6}}));
 assert.ok(c.take("eragon","tool"));assert.equal(c.take("npc","tool"),false);
 c.requestAttack("eragon");tick(c,5);assert.equal(c.actors.get("npc").health,75);
 assert.ok(c.drop("eragon"));tick(c,12);assert.ok(c.take("npc","tool"));
}
{
 const p=root(50,0),s=root(0,0),ground=(x,z)=>x>18&&x<25?40:0;
 const r=new CompanionRecall({root:s,playerRoot:p,heightAt:ground,bounds:[-100,-100,100,100]});
 assert.ok(r.request());let crossed=false;
 for(let i=0;i<2400&&r.state!=="arrived";i++){
  if(i===100)p.position.z=20;r.update(.05);
  if(s.position.x>18&&s.position.x<25){crossed=true;assert.ok(s.position.y>=ground(s.position.x,s.position.z)+19.8);}
 }
 assert.ok(crossed);assert.equal(r.state,"arrived");assert.ok(r.dist(s.position,p.position)<12);assert.ok(s.position.y<.1);
}
{
 const r=new CompanionRecall({root:root(0,0),playerRoot:root(50,0),colliders:[{minX:34,maxX:66,minZ:-16,maxZ:16}]});
 assert.ok(r.request());for(let i=0;i<2400&&r.state!=="arrived";i++)r.update(.05);
 assert.equal(r.state,"arrived");assert.ok(r.clear(r.destination.x,r.destination.z));
}
{
 const {c}=create();const a=c.actors.get("eragon");assert.ok(c.requestDodge("eragon",1,0));
 assert.equal(c.requestDodge("eragon",1,0),false);assert.equal(c.requestAttack("eragon"),false);
 tick(c,6);assert.ok(a.root.position.x>1.3&&a.root.position.x<1.5);
}
{
 const {c}=create([{minX:.6,maxX:.8,minZ:-1,maxZ:1}]);assert.ok(c.requestDodge("eragon",1,0));tick(c,8);
 assert.ok(c.actors.get("eragon").root.position.x<=.27);
}
{
 const {c}=create();const a=c.actors.get("eragon");c.damage("eragon",20,"npc");tick(c,3);
 assert.ok(a.root.position.z>.2);assert.equal(a.motion,null);
}
{
 const {c}=create();let calls=0;
 assert.ok(c.registerItem("locked",{root:root(0,-.5),profile:{damage:25,reach:2,windup:.2,recovery:.6},canTake:()=>false,onTake:()=>{calls++;}}));
 assert.equal(c.take("eragon","locked"),false);assert.equal(calls,0);
 assert.ok(c.registerItem("bad",{root:root(0,-.5),profile:{damage:25,reach:2,windup:.2,recovery:.6},onTake:()=>false}));
 assert.equal(c.take("eragon","bad"),false);assert.equal(c.items.get("bad").owner,null);
}
{
 const {c}=create();const a=c.actors.get("eragon");a.hasClip=()=>true;
 assert.ok(c.requestDodge("eragon",1,0));assert.equal(a.animation.duration,1.467);
 tick(c,14);assert.ok(a.root.position.x>1.4&&a.root.position.x<1.5);
 assert.equal(c.requestAttack("eragon"),false);tick(c,20);
 assert.ok(c.requestAttack("eragon"));assert.equal(a.pending.profile.windup,.30);
}
{
 const {c}=create();const a=c.actors.get("eragon");a.hasClip=()=>true;
 assert.ok(c.playerAttack(0));assert.equal(a.animation.key,"attack-unarmed");
 tick(c,12);assert.ok(c.playerAttack(0));assert.equal(c.playerAttack(0),false);
 tick(c,6);assert.equal(a.animation.key,"attack-cross");
 tick(c,15);assert.ok(c.playerAttack(0));tick(c,6);assert.equal(a.animation.key,"attack-hook");
 c.damage("eragon",10,"npc");assert.equal(a.queuedAttack,null);assert.equal(a.lastPunch,null);
}
{
 const {c}=create();const a=c.actors.get("eragon");a.hasClip=()=>true;
 assert.ok(c.registerItem("tool",{root:root(0,-.5),profile:{damage:25,reach:2,windup:.2,recovery:.6}}));
 assert.ok(c.take("eragon","tool"));assert.ok(c.setGuard("eragon",true));
 c.damage("eragon",10,"npc");assert.equal(a.animation.key,"block-armed");
}
{
 const {c}=create();const a=c.actors.get("eragon");let held=false;
 assert.ok(c.registerOwned("eragon","zarroc",{root:a.root,profile:{damage:34,reach:2.05,windup:.60,recovery:.933},onTake:()=>{held=true;return true;},onDrop:()=>{held=false;return true;}}));
 assert.equal(c.take("npc","zarroc"),false);assert.equal(c.equipOwned("npc","zarroc"),false);
 assert.ok(c.equipOwned("eragon","zarroc"));assert.ok(held);assert.equal(c.profile(a).damage,34);
 assert.ok(c.requestAttack("eragon"));assert.equal(c.drop("eragon"),false);tick(c,13);assert.equal(c.actors.get("npc").health,66);tick(c,20);
 assert.ok(c.drop("eragon"));assert.equal(held,false);assert.equal(c.profile(a).damage,12);
}
{
 const {c}=create();const a=c.actors.get("eragon"),npc=c.actors.get("npc");a.hasClip=n=>n==="pickup";npc.hasClip=a.hasClip;
 const tool=root(0,-.5);tool.position.y=1.25;let took=0;
 const config={root:tool,profile:{damage:22,reach:1.9,windup:.34,recovery:.95},pickup:{distance:.85,minHeight:.9,maxHeight:1.65,contact:.733,duration:2},onTake:()=>{took++;return true;}};
 assert.ok(c.registerItem("rack",config));
 assert.ok(c.take("eragon","rack"));assert.equal(a.equipment,null);assert.equal(c.take("npc","rack"),false);assert.equal(c.requestAttack("eragon"),false);
 tick(c,14);assert.equal(took,0);tick(c,1);assert.equal(took,1);assert.equal(a.equipment.id,"rack");assert.equal(c.items.get("rack").reservedBy,null);assert.equal(c.drop("eragon"),false);
 tick(c,27);assert.ok(c.drop("eragon"));
}
{
 const {c}=create();const a=c.actors.get("eragon");a.hasClip=n=>n==="pickup";
 const item=root(0,-.5);item.position.y=1.25;
 assert.ok(c.registerItem("rack",{root:item,profile:{damage:22,reach:1.9,windup:.34,recovery:.95},pickup:{distance:.85,minHeight:.9,maxHeight:1.65,contact:.733,duration:2}}));
 assert.ok(c.take("eragon","rack"));c.damage("eragon",5);tick(c,16);assert.equal(a.equipment,null);assert.equal(c.items.get("rack").reservedBy,null);
 assert.ok(c.take("eragon","rack"));item.position.z=-5;tick(c,16);assert.equal(a.equipment,null);assert.equal(c.items.get("rack").reservedBy,null);
}
{
 const {c}=create();const a=c.actors.get("npc");c.damage("npc",20,"eragon");assert.equal(c.memoryStrength(a,"eragon"),20);a.mode="routine";a.target=null;a.animation=null;a.motion=null;
 a.root.position.z=-1;assert.equal(c.social("eragon","npc"),false);assert.equal(c.events.at(-1).type,"refuse-greeting");
 const saved=c.memorySnapshot();a.memory.clear();assert.ok(c.restoreMemory(saved));assert.equal(c.memoryStrength(a,"eragon"),20);assert.equal(c.restoreMemory({version:2,at:c.time,actors:{npc:{eragon:{score:101,at:0}}}}),false);assert.equal(c.memoryStrength(a,"eragon"),20);
}
{
 const {c}=create();const npc=c.actors.get("npc");npc.life={health:100,maxHealth:100,dead:false,consumed:false};
 assert.equal(c.damage("npc",68,"eragon"),68);assert.equal(npc.life.health,32);assert.equal(c.injuryFactor(npc),.48);assert.equal(c.damage("npc",40,"eragon"),32);assert.ok(npc.life.dead);assert.equal(c.ended,false);
}
{
 const {c}=create();const life={health:80,maxHealth:80,dead:false,consumed:false};
 c.register("deer",{kind:"animal",root:root(0,-.6),life,applyDamage:(n)=>{const dealt=Math.min(life.health,n);life.health-=dealt;life.dead=life.health===0;return dealt;}});
 c.requestAttack("eragon");tick(c,6);assert.equal(life.health,68);assert.equal(c.actors.get("npc").health,100);
 assert.equal(c.requestAttack("deer"),false);assert.equal(c.npcIntent("deer"),null);c.damage("deer",100,"eragon");assert.ok(life.dead);assert.equal(c.ended,false);assert.equal(c.damage("deer",1,"eragon"),0);
}
{
 const {c}=create();const npc=c.actors.get("npc"),r=c.actors.get("eragon");
 c.remember(npc,r,100);
 tick(c,600);assert.ok(Math.abs(c.memoryStrength(npc,"eragon")-100)<.001);
 tick(c,1500);assert.ok(Math.abs(c.memoryStrength(npc,"eragon")-50)<.001);
 const checkpoint=c.memorySnapshot();assert.ok(c.restoreMemory(checkpoint));
 tick(c,1501);assert.equal(c.memoryStrength(npc,"eragon"),0);assert.equal(npc.memory.size,0);
 assert.ok(c.restoreMemory(checkpoint));assert.equal(npc.memory.size,0);
 assert.ok(c.social("eragon","npc"));
}
{
 const {c}=create();const npc=c.actors.get("npc"),r=c.actors.get("eragon");
 c.remember(npc,r,40);tick(c,2100);assert.ok(Math.abs(c.memoryStrength(npc,"eragon")-20)<.001);
 c.remember(npc,r,20);assert.ok(Math.abs(c.memoryStrength(npc,"eragon")-40)<.001);
 tick(c,3601);assert.equal(c.memoryStrength(npc,"eragon"),0);
}
console.log("Reactive gameplay: all 21 scenarios passed.");