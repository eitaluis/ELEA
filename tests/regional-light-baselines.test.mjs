import test from "node:test";import assert from "node:assert/strict";
import {createRegionalEnvironment} from "../src/core/regional-environment.mjs";
class Color{constructor(v){this.v=v;}clone(){return new Color(this.v);}copy(c){this.v=c.v;return this;}lerp(c,t){this.v+=(c.v-this.v)*t;return this;}}
const T={Color};
function fixture(){
 const scene={fog:{color:new Color(10),near:75,far:310}},renderer={toneMappingExposure:.76},sun={color:new Color(20),intensity:1.28},hemi={color:new Color(30),groundColor:new Color(40),intensity:.52};
 const env=createRegionalEnvironment(T,scene,renderer,sun,hemi);env.captureInterior();sun.intensity=1.7664;hemi.intensity=.3744;scene.fog.near=28.5;scene.fog.far=235.6;renderer.toneMappingExposure=.7296;env.capture();return {env,scene,renderer,sun,hemi};
}
test("day/night baseline is raw indoors, approved cinematic outdoors, and reversible",()=>{const {env,scene,sun,hemi,renderer}=fixture();for(const inside of [false,true,false,true]){const p=env.sample(null,0,.016,0,inside);env.apply(p);assert.equal(sun.intensity,inside?1.28:1.7664);assert.equal(hemi.intensity,inside?.52:.3744);assert.equal(scene.fog.far,inside?310:235.6);assert.equal(renderer.toneMappingExposure,inside?.76:.7296);}});
test("streaming fog weight remains independent and interior origin survives transition",()=>{const {env}=fixture();const target={sun:{color:50,intensity:2},hemisphere:{sky:70,ground:80,intensity:.8},exposure:1,fog:{color:20,near:100,far:1000}};let p;for(let i=0;i<100;i++)p=env.sample(target,1,.1,0,true);assert.equal(p.sunIntensity,2);assert.equal(p.far,310);for(let i=0;i<100;i++)p=env.sample(null,0,.1,0,true);assert.equal(p.sunIntensity,1.28);assert.equal(p.far,310);});
test("legacy capture-only caller still works",()=>{const {env}=fixture();const p=env.sample(null,0,.016);assert.equal(p.sunIntensity,1.7664);});
