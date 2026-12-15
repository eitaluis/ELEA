import {test} from "node:test";
import assert from "node:assert/strict";
import {SPELLS,createCastEngine,makeStations,tickStations,applyStationSpell} from "../src/magic/ancient-spells.mjs";
import {VitalsController} from "../src/core/vitals.js";
function mock(){
 const r=new VitalsController({eragon:{regenerationPerSecond:4,regenerationDelay:1.6},magic:{regenerationPerSecond:8,regenerationDelay:.95},maxForegroundStep:.2});
 const stations=makeStations(),records=[];let target=null,enabled=true;
 const c=createCastEngine({resources:r,choose:(s,locked)=>locked&&locked!==target?null:target,present:p=>records.push(["pose",p?.spell.kind||null]),eligible:()=>enabled,resolve:p=>records.push(["impact",p.spell.id])});
 return {r,stations,c,records,enabled:v=>{enabled=v;},target:id=>{target=id?{id,data:stations[id]}:null;},tick:n=>{for(let i=0;i<n;i++)c.step(.1);}};
}
test("10 unique spells resolve once, animated before spending, source-specific effects and distinct gesture families",()=>{
 assert.equal(SPELLS.length,10);assert.equal(new Set(SPELLS.map(x=>x.id)).size,10);
 assert.equal(new Set(SPELLS.map(s=>s.kind)).size,4);
 for(const s of SPELLS){
  const f=mock();if(s.items.length)f.target(s.items[0]);if(s.id==="waise-heill")f.r.damage("eragon",40);if(s.id==="letta")f.stations.wheel.active=false;
  assert.equal(f.c.begin(s.id),true,s.id);assert.equal(f.r.snapshot().eragonMagic.current,100);
  f.tick(10);
  assert.equal(f.c.snapshot().castCount,1,s.id);assert.equal(f.r.snapshot().eragonMagic.current,100-s.cost);
  assert.equal(f.records[0][0],"pose");assert.deepEqual(f.records.filter(x=>x[0]==="impact"),[["impact",s.id]]);
  if(s.items.length){
   if(s.id==="thrysta")assert.equal(f.stations.weight.hits,1);
   else assert.equal(f.stations[s.items[0]].active,true);
  }
  if(s.id==="waise-heill")assert.equal(f.r.snapshot().eragonHealth.current,86);
  if(s.id==="garjzla")assert.ok(f.c.snapshot().light>70);
  if(s.id==="skolir")assert.ok(f.c.snapshot().ward>4);
 }
});
test("enemy hit, invalid target, no range, lost line of sight and pause before impact spend nothing",()=>{
 const f=mock();f.target("weight");assert.equal(f.c.begin("brisingr"),false);f.target("brazier");assert.equal(f.c.begin("brisingr"),true);f.target(null);f.tick(5);assert.equal(f.r.snapshot().eragonMagic.current,100);
 f.target("brazier");assert.equal(f.c.begin("brisingr"),true);f.r.damage("eragon",3);f.tick(5);assert.equal(f.r.snapshot().eragonMagic.current,100);
 f.target("brazier");assert.equal(f.c.begin("brisingr"),true);f.enabled(false);f.tick(5);assert.equal(f.r.snapshot().eragonMagic.current,100);
 assert.equal(f.c.snapshot().castCount,0);assert.equal(f.stations.brazier.active,false);
});
test("guard affects one valid Eragon-only hit, never turns death into healing",()=>{
 const f=mock();f.r.damageModifier=f.c.absorb;assert.ok(f.c.begin("skolir"));f.tick(8);
 for(const o of [NaN,-20,Infinity])assert.equal(f.r.damage("eragon",o),0);
 assert.equal(f.r.damage("saphira",20),20);assert.ok(f.c.snapshot().ward);
 assert.equal(f.r.damage("eragon",20),4.4);assert.equal(f.c.snapshot().ward,0);
 assert.equal(f.r.damage("eragon",20),20);f.r.damage("eragon",100, "fixture");f.r.update(9);assert.equal(f.r.snapshot().eragonHealth.current,0);
});
test("life/energy grow after independent delays without capped-frame or pause catch-up; full health cure not chargeable",()=>{
 const f=mock();assert.equal(f.c.begin("waise-heill"),false);
 f.r.damage("eragon",60);f.r.spendMagic(50);
 for(let k=0;k<9;k++)f.r.update(.1);assert.equal(f.r.snapshot().eragonHealth.current,40);assert.equal(f.r.snapshot().eragonMagic.current,50);
 for(let k=0;k<8;k++)f.r.update(.1);assert.ok(Math.abs(f.r.snapshot().eragonHealth.current-40.4)<1e-6);
 assert.ok(Math.abs(f.r.snapshot().eragonMagic.current-56)<1e-6);
 f.r.update(30);assert.ok(Math.abs(f.r.snapshot().eragonHealth.current-41.2)<1e-6);
});
test("Letta resets manipulation, stationary wheel, repeated bash blocked",()=>{
 const f=mock();f.target("basin");assert.equal(f.c.begin("letta"),false);assert.ok(f.c.begin("adurna-risa"));f.tick(8);assert.equal(f.stations.basin.active,true);
 assert.ok(f.c.begin("letta"));f.tick(8);assert.equal(f.stations.basin.active,false);
 f.target("weight");for(let k=0;k<3;k++){assert.ok(f.c.begin("thrysta"));f.tick(8);}assert.equal(f.stations.weight.hits,3);assert.equal(f.c.begin("thrysta"),false);
 tickStations(f.stations,27);assert.equal(f.stations.weight.hits,0);
 assert.equal(applyStationSpell("undeclared", {id:"stone",data:f.stations.stone}),false);
});
