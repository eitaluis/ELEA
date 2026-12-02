import assert from "node:assert/strict";
import {igualdaShoulderWeight as w} from "../src/regions/palancar/experiments/igualda-shoulders.mjs";
let checks=0,changed=0;
for(const z of [-1000,-870,-850,-805,-760,-705,-650,-630,-610,-605,-500])for(const d of [0,8,16,26,40,65,90,145,180,228,400])for(const r of [0,25,45,110,300])for(const sampler of [(_,u,v)=>.5,(_,u,v)=>Math.min(1,Math.max(0,u*.6+v*.3)),(_,u,v)=>Math.min(1,Math.max(0,u*u*.5+v*.25))]){
 const b=.25,v=w(b,40,z,d,8,r,{},sampler);assert.ok(Number.isFinite(v)&&v>=b&&v<=1);checks++;
 if(z<=-870||z>=-605||d<=26||d>=228||(z>=-630&&r<=35)){assert.equal(v,b);checks++;}
 if(v>b)changed++;
}
assert.ok(changed>100);
console.log(JSON.stringify({checks,changed}));
