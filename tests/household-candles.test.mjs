import test from "node:test";
import assert from "node:assert/strict";
import {createHouseholdCandles,householdTableSurface} from "../src/core/household-candles.mjs";

const flush=async()=>{for(let i=0;i<15;i++)await Promise.resolve();};
function fixture(){
 const pending=[],removed=[],lit=new Map();
 const manager=createHouseholdCandles({
  place:spec=>new Promise(resolve=>pending.push({spec,resolve})),
  remove:model=>{removed.push(model.id);lit.delete(model.id);},
  isLit:id=>lit.get(id)===true,
  setLit:(id,v)=>{lit.set(id,v);return true;}
 });
 const complete=()=>{const {spec,resolve}=pending.shift();lit.set(spec.id,spec.lit);resolve({id:spec.id,root:{},anchor:spec.position});return spec;};
 return {manager,pending,removed,lit,complete};
}
const surface=householdTableSurface([-1,.16,-.5],[1,.98,.5]);
test("bounds place candles on real tabletop; reject unusable surface",()=>{
 assert.deepEqual(surface,{position:[0,.98,0],maxFootprint:.48});
 assert.equal(householdTableSurface([0,0,0],[1,.8,.4]),null);
 assert.equal(householdTableSurface([0,0,0],[1,2,1]),null);
 assert.equal(householdTableSurface([0,0,0],[1,NaN,1]),null);
});
test("five unique household targets start dark and wait for loaded models",async()=>{
 const {manager,pending,complete}=fixture();
 for(const room of ["west","east","south","northwest","southeast"]){
  assert(manager.attach(room,surface));assert(!manager.attach(room,surface));
 }
 assert.equal(manager.targets().length,0);await flush();
 assert.equal(pending.length,5);
 while(pending.length){const spec=complete();assert.equal(spec.lit,false);assert.equal(spec.kind,"candle");}
 await flush();
 const targets=manager.targets();assert.equal(targets.length,5);assert.equal(new Set(targets.map(t=>t.id)).size,5);
 assert(targets.every(t=>!t.isLit()));assert(targets[0].ignite());
 assert.equal(targets.filter(t=>t.isLit()).length,1);
 manager.dispose();assert.equal(manager.targets().length,0);
});
test("late load discarded and replacement registered without duplication",async()=>{
 const {manager,pending,complete,removed}=fixture();
 manager.attach("home",surface);await flush();manager.detach("home");manager.attach("home",surface);
 complete();await flush();assert.equal(removed.length,1);assert.equal(pending.length,1);
 complete();await flush();assert.equal(manager.targets().length,1);
});
test("ignited state survives streaming; dispose cleans late result",async()=>{
 const {manager,pending,complete,removed}=fixture();
 manager.attach("home",surface);await flush();complete();await flush();
 assert(manager.targets()[0].ignite());manager.detach("home");manager.attach("home",surface);await flush();
 assert.equal(pending[0].spec.lit,true);manager.dispose();complete();await flush();
 assert.equal(removed.length,2);assert.equal(manager.targets().length,0);
});

test("stale target cannot ignite replacement fixture after streaming",async()=>{
 const {manager,complete}=fixture();manager.attach("home",surface);await flush();complete();await flush();
 const stale=manager.targets()[0];manager.detach("home");manager.attach("home",surface);await flush();complete();await flush();
 assert.equal(stale.isLit(),false);assert.equal(stale.ignite(),false);assert.equal(manager.targets()[0].isLit(),false);
});
