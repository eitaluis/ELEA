import assert from "node:assert/strict";
import {CombatSystem} from "../src/core/combat.js";
import {VitalsController} from "../src/core/vitals.js";
import {CompanionDefense} from "../src/core/companion-defense.js";
const root=(x,z,y=0)=>({position:{x,y,z},rotation:{y:0}});
function setup({courage=.45,dragonZ=50,wall=false}={}){
 const c=new CombatSystem({vitals:new VitalsController(),colliders:wall?[{minX:-1,maxX:1,minZ:-3,maxZ:-2}]:[],rng:()=>1});
 const p=c.register("eragon",{kind:"player",root:root(0,0)});
 const d=c.register("saphira",{kind:"dragon",root:root(0,dragonZ),radius:2});
 const n=c.register("npc",{root:root(0,-1),courage});
 const innocent=c.register("innocent",{root:root(1,0)});
 const recall={calls:0,flight:false,heightAt:()=>0,inProgress(){return this.flight;},request(){this.calls++;this.flight=true;return true;}};
 let enabled=true;const defense=new CompanionDefense({combat:c,recall,active:()=>enabled});
 const harm=()=>{n.mode="fight";n.target="eragon";n.until=c.time+14;c.damage("eragon",10,"npc");};
 return {c,p,d,n,innocent,recall,defense,harm,disable(){enabled=false;}};
}
{
 const {c,d,n,innocent,recall,defense,harm}=setup();
 defense.update();assert.equal(recall.calls,0);harm();defense.update();assert.equal(recall.calls,1);
 defense.update();assert.equal(recall.calls,1);d.root.position.z=-4;recall.flight=false;
 defense.update();assert.equal(n.mode,"flee");assert.equal(n.target,"saphira");assert.equal(n.health,100);assert.equal(innocent.health,100);
 assert.equal(defense.state,"deterred");assert.equal(d.pending,null);
}
{
 const {c,d,n,innocent,defense,harm}=setup({courage:1,dragonZ:-4});
 harm();defense.update();assert.equal(n.mode,"fight");assert.equal(d.pending,null);
 for(let i=0;i<18;i++){c.step(.05);defense.update();}
 assert.ok(d.pending);n.mode="flee";defense.update();assert.equal(d.pending,null);
 for(let i=0;i<20;i++)c.step(.05);
 assert.equal(n.health,100);assert.equal(innocent.health,100);
}
{
 const {c,d,n,defense,harm}=setup({courage:1,dragonZ:-4});
 harm();defense.update();for(let i=0;i<18;i++){c.step(.05);defense.update();}
 assert.ok(d.pending);for(let i=0;i<12;i++){c.step(.05);defense.update();}
 assert.equal(n.health,68);assert.equal(d.pending,null);
}
{
 const {c,d,n,defense,harm}=setup({wall:true,dragonZ:-4});
 harm();defense.update();assert.equal(defense.state,"standby");assert.equal(n.mode,"fight");assert.equal(d.pending,null);
 d.root.position.y=20;defense.update();assert.equal(defense.state,"approach");
}
{
 const {c,n,recall,defense,harm,disable}=setup();
 harm();disable();defense.update();assert.equal(recall.calls,0);
 assert.equal(defense.suspended,true);assert.equal(n.health,100);
}
{
 const {c,d,n,recall,defense,harm}=setup({courage:1,dragonZ:-49});
 recall.temporaryProxy=false;recall.nearDistance=54;
 harm();defense.update();assert.equal(defense.warned,true);
 for(let i=0;i<25;i++){c.step(.05);defense.update();}
 assert.equal(d.pending,null);assert.equal(n.health,100);
}
console.log("Companion defense: 6 scenarios passed.");
