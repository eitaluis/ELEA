import test from "node:test";
import assert from "node:assert/strict";
import {planVillageLights,createVillageLights} from "../src/regions/palancar/elea/modules/village-lights.mjs";
import {therinsfordBuildings} from "../src/regions/palancar/elea/modules/therinsford-blockout.js";
const roadX=()=>0,riverX=()=>500,heightAt=()=>0,riverHalfWidth=()=>6;
const carvahall=Array.from({length:8},(_,i)=>({id:"home-"+i,x:20+i*10,z:100,width:8,depth:7}));
const therinsford=therinsfordBuildings(roadX).map(b=>({...b,floorY:0}));
const farm={house:{x:-27,z:16000,w:9,d:7},barn:{x:-27,z:16030,w:10,d:8}};
test("approved allocation and road clearance",()=>{const plan=planVillageLights({carvahall,therinsford,farm,roadX,riverX,heightAt,riverHalfWidth});assert.equal(plan.rejected.length,0);for(const [v,n] of [["carvahall",20],["therinsford",28],["garrow",4]])assert.equal(plan.specs.filter(s=>s.v===v).length,n);assert.equal(new Set(plan.specs.map(s=>s.id)).size,52);assert(plan.specs.filter(s=>s.kind!=="torch").every(s=>Math.abs(s.position[0]-roadX(s.position[2]))>3.3+s.radius));});
test("invalid terrain rejects ground fixtures",()=>{const plan=planVillageLights({carvahall,therinsford,farm,roadX,riverX,heightAt:()=>NaN,riverHalfWidth});assert.equal(plan.specs.filter(s=>s.kind!=="torch").length,0);assert(plan.rejected.length>=26);});

test("lantern support batching follows residency and disposes shared buffers",async()=>{
 const children=new Set(),registered=new Set(),root={add(o){children.add(o);},remove(o){children.delete(o);}};
 class Geometry{dispose(){this.disposed=true;}}
 class Matrix{makeTranslation(x,y,z){this.xyz=[x,y,z];return this;}}
 class Instances{constructor(g,m,n){this.geometry=g;this.capacity=n;this.instanceMatrix={setUsage(){}};this.transforms=[];}setMatrixAt(i,m){this.transforms[i]=m.xyz.slice();}computeBoundingBox(){}computeBoundingSphere(){}dispose(){this.disposed=true;}}
 const T={BoxGeometry:Geometry,Matrix4:Matrix,InstancedMesh:Instances,DynamicDrawUsage:1};
 const service={async placeOutdoorSource({id,parent,position}){const model={root:{id,position}};parent.add(model.root);registered.add(id);return model;},unregister(id){registered.delete(id);}};
 const specs=[0,5,10,15].map((x,i)=>({v:"carvahall",id:"l"+i,kind:"lantern",position:[x,0,0],radius:.42}));
 const v=createVillageLights(T,root,service,{}, {specs,rejected:[]},{mobile:true}),ctx=x=>({player:{root:{position:{x,z:0}}}});
 v.update(1,ctx(0));await Promise.resolve();await Promise.resolve();await Promise.resolve();
 v.update(1,ctx(0));await Promise.resolve();await Promise.resolve();await Promise.resolve();
 assert.equal(v.snapshot().resident,4);assert.equal(v.snapshot().supportInstances,4);assert.equal(v.snapshot().supportDrawCalls,2);
 assert.equal(v.colliders.filter(c=>c.active).length,4);assert.equal(children.size,6);
 v.update(1,ctx(500));assert.equal(v.snapshot().resident,0);assert.equal(v.snapshot().supportInstances,0);assert.equal(registered.size,0);assert.equal(v.colliders.filter(c=>c.active).length,0);
 v.dispose();assert.equal(children.size,0);
});
