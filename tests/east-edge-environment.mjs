import assert from "node:assert/strict";
import * as T from "three";
import {createApproachData,approachTreeLayout} from "../src/regions/east/west-approach.mjs";
import {heightAt,trail,forestColliders} from "../src/regions/east/du-weldenvarden-west/scene.js";
import {CollisionWorld} from "../src/core/collision.js";
import {safeTestPoint} from "../src/core/test-travel.js";
import {createCinematicLook,cinematicRegionProfile} from "../src/core/cinematic-look.mjs";
import {blendRegionalCinema,createRegionalEnvironment} from "../src/core/regional-environment.mjs";
const data=createApproachData(heightAt,trail),trees=approachTreeLayout(data);
assert.deepEqual(trees,approachTreeLayout(data));assert(trees.length>30);
const count=Array.from({length:4},(_,i)=>trees.filter(t=>t.x>=-960+i*192&&t.x< -960+(i+1)*192).length);
assert(count[3]>count[0]);assert(trees.every(t=>Number.isFinite(t.y)&&Math.abs(t.z-data.roadZ(t.x))>=13+t.radius*2));
const physics=new CollisionWorld();physics.setColliders(forestColliders(trees));const city={regionBounds:data.bounds,heightAt:data.heightAt};
for(let x=-900;x<=-194;x++){const z=data.roadZ(x);assert(safeTestPoint(city,physics,[x,data.heightAt(x,z),z]));}
for(const d of data.destinations)assert(safeTestPoint(city,physics,d.position));
const scene=new T.Scene();scene.fog=new T.Fog(0xaabbcc,1000,5000);
const sun=new T.DirectionalLight(0xffeeee,2),hemi=new T.HemisphereLight(0xeeeeff,0x555544,1.5),renderer={toneMappingExposure:1.1};
const blend=createRegionalEnvironment(T,scene,renderer,sun,hemi);blend.capture();
const target={sun:{color:0xffe1b3,intensity:1.28},hemisphere:{sky:0x91a58f,ground:0x3e352b,intensity:.52},fog:{color:0x495b48,near:75,far:310},exposure:.76};
let previous=0;for(let i=0;i<100;i++){const p=blend.sample(target,1,.1);blend.apply(p);assert(blend.snapshot().weight>=previous);previous=blend.snapshot().weight;assert(scene.fog.far>scene.fog.near);}
assert(Math.abs(scene.fog.far-310)<.001);assert(Math.abs(hemi.intensity-.52)<.001);
for(let i=0;i<100;i++)blend.apply(blend.sample(null,0,.1));
assert.equal(scene.fog.far,5000);assert.equal(sun.intensity,2);assert.equal(renderer.toneMappingExposure,1.1);
console.log("EAST_EDGE_QA "+JSON.stringify({trees:trees.length,perCell:count,roadClear:true,atmosphereReversible:true}));

// Light may change before fog; returning to the open profile must restore both.
for(let i=0;i<100;i++)blend.apply(blend.sample(target,1,.1,0));
assert(Math.abs(sun.intensity-1.28)<.001);assert.equal(scene.fog.far,5000);assert.equal(blend.snapshot().fogWeight,0);
for(let i=0;i<100;i++)blend.apply(blend.sample(target,1,.1,.5));
assert(Math.abs(scene.fog.far-2655)<.001);assert(Math.abs(blend.snapshot().fogWeight-.5)<.0001);
for(let i=0;i<100;i++)blend.apply(blend.sample(null,0,.1));
assert.equal(scene.fog.far,5000);assert.equal(sun.intensity,2);
console.log("EAST_HORIZON_QA "+JSON.stringify({independentFog:true,reversible:true,halfFogFar:2655}));

// Isolated boot and streamed transition converge to the same lighting endpoint.
const profile={...target,cinematic:{ao:.42,bloom:.025,heightFog:{density:.0007,falloff:.035,color:0x65735c},particles:{density:.85,color:0xd4c9a7}}};
const read=()=>[sun.color.getHex(),sun.intensity,hemi.color.getHex(),hemi.groundColor.getHex(),hemi.intensity,renderer.toneMappingExposure,scene.fog.color.getHex(),scene.fog.near,scene.fog.far];
for(const mode of ["?render=direct","?render=cinematic","?render=classic"]){
 sun.color.setHex(profile.sun.color);sun.intensity=profile.sun.intensity;
 hemi.color.setHex(profile.hemisphere.sky);hemi.groundColor.setHex(profile.hemisphere.ground);hemi.intensity=profile.hemisphere.intensity;
 scene.fog=new T.Fog(profile.fog.color,profile.fog.near,profile.fog.far);renderer.toneMappingExposure=profile.exposure;
 const isolated=createCinematicLook(T,scene,renderer,sun,hemi,{search:mode});isolated.configure(profile.cinematic);
 const expected=read();isolated.dispose();sun.intensity=2;hemi.intensity=1.5;renderer.toneMappingExposure=1.1;
 const connected=createRegionalEnvironment(T,scene,renderer,sun,hemi);connected.capture();
 const p=cinematicRegionProfile(T,profile,mode);
 for(let i=0;i<100;i++)connected.apply(connected.sample(p,1,.1));
 assert(read().every((v,i)=>Math.abs(v-expected[i])<1e-8));
}
const cinema=blendRegionalCinema(T,{ao:.36,bloom:.07},profile.cinematic,1,10,4);
assert(Math.abs(cinema.ao-.42)<1e-8);assert(Math.abs(cinema.bloom-.025)<1e-8);assert(Math.abs(cinema.heightFog.density-.0007)<1e-8);assert.equal(cinema.heightFog.base,4);assert(Math.abs(cinema.particles.density-.85)<1e-8);
console.log("EAST_LIGHT_PARITY_QA "+JSON.stringify({modes:3,isolatedConnectedLightMatch:true,postprocessingEndpoint:true}));
