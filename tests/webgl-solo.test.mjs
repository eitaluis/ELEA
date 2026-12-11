import test from "node:test";import assert from "node:assert/strict";
import {createEleaRenderer,safeGraphicsSearch,safeGraphicsURL,useSafeGraphics} from "../src/core/webgl-startup.mjs";
import {privateGameRedirect,privateGameExpected,publicSoloPreview,companionAccess,PRIVATE_ORIGIN,entryChoice,publicSaphiraRequested} from "../src/core/private-game-entry.mjs";
import {previewURL,FOREST} from "../src/core/region-preview.mjs";
const T={WebGLRenderer:class{constructor(options){this.options=options;}}};
function fakeCanvas(results){const calls=[];return {calls,addEventListener(){},removeEventListener(){},getContext(name,attrs){calls.push({name,attrs});return results.shift()??null;}};}
test("safe WebGL retry uses one successful context",()=>{const context={},c=fakeCanvas([null,context]);const g=createEleaRenderer(T,c);assert.equal(g.mode,"webgl2-safe");assert.equal(g.safe,true);assert.equal(g.renderer.options.context,context);assert.equal(c.calls.length,2);assert.equal(c.calls[1].attrs.antialias,false);});
test("WebGL unavailable is distinct from scene failures",()=>{const c=fakeCanvas([]);assert.throws(()=>createEleaRenderer(T,c),e=>e.code==="ELEA_WEBGL_UNAVAILABLE"&&e.attempts.length===3);});
test("solo links never redirect or enable lobby",()=>{const base="https://eitaluis.github.io/ELEA/";assert.equal(privateGameRedirect(base),null);assert(publicSoloPreview(base));for(const query of ["?render=classic","?render=cinematic","?publicPreview=1","?render=direct&gpu=safe"]){assert.equal(privateGameRedirect(base+query),null);assert(publicSoloPreview(base+query));}assert.equal(privateGameExpected(PRIVATE_ORIGIN+"/?publicPreview=1"),false);assert.deepEqual(companionAccess({publicSolo:true,serverStatus:{protocol:1,privateSaphira:true}}),{online:false,privateSaphira:false});assert(previewURL(base+"?publicPreview=1&gpu=safe",FOREST).includes("gpu=safe"));});

test("safe profile overrides all experimental effects and keeps solo/region",()=>{const s=new URLSearchParams(safeGraphicsSearch("?publicPreview=1&region=du-weldenvarden-west&render=cinematic&clouds=volume&reflections=1",true));assert.equal(s.get("render"),"classic");assert.equal(s.get("particles"),"0");assert.equal(s.has("clouds"),false);assert.equal(s.has("reflections"),false);assert.equal(s.get("region"),"du-weldenvarden-west");assert.equal(s.get("publicPreview"),"1");const u=new URL(safeGraphicsURL("https://eitaluis.github.io/ELEA/?publicPreview=1&region=du-weldenvarden-west&clouds=volume&reflections=1"));assert.equal(u.searchParams.get("render"),"direct");assert.equal(u.searchParams.get("gpu"),"safe");assert(!u.searchParams.has("clouds"));assert(!u.searchParams.has("reflections"));assert.equal(u.searchParams.get("publicPreview"),"1");});

test("mobile defaults to safe while desktop keeps normal; explicit QA override works",()=>{assert.equal(useSafeGraphics("",true),true);assert.equal(useSafeGraphics("",false),false);assert.equal(useSafeGraphics("?gpu=normal",true),false);assert.equal(useSafeGraphics("?gpu=safe",false),true);assert.equal(new URLSearchParams(safeGraphicsSearch("?wind=1&clouds=volume",true)).get("wind"),"0");});

test("Pages stays solo and invite-free even with online query or stale lobby selection",()=>{const base="https://eitaluis.github.io/ELEA/";const selection={character:"arya",online:true,invite:"test-only"};for(const q of ["","?gpu=safe","?mode=online","?publicPreview=1"]){assert.equal(privateGameRedirect(base+q),null);assert.deepEqual(entryChoice(base+q,selection),{character:"eragon",online:false,invite:""});}assert(!publicSaphiraRequested(base));assert(!publicSaphiraRequested(base+"?publicPreview=1"));assert.deepEqual(companionAccess({publicSolo:true,publicSaphira:true,serverStatus:{protocol:1,privateSaphira:true}}),{online:false,privateSaphira:false});assert.deepEqual(entryChoice(PRIVATE_ORIGIN+"/?mode=solo",selection),{character:"eragon",online:false,invite:"test-only"});assert.equal(entryChoice(PRIVATE_ORIGIN+"/",selection).online,true);});

import {mobileEntryPhase,deferredEntryReady,mobileFramePacer} from "../src/core/mobile-entry.mjs";
test("mobile separates initial GPU render, locality streaming and simulation",()=>{assert.deepEqual([0,1,2,3,4].map(mobileEntryPhase),["initial-render","locality-stream","locality-render","simulation","simulation"]);assert(!deferredEntryReady(11,2));assert(!deferredEntryReady(20,1));assert(deferredEntryReady(12,1.5));});

import {planWarmup,terrainRowWindows} from "../src/core/mobile-gpu-warmup.mjs";
test("mobile GPU batches bound object and geometry work without dropping items",()=>{const items=[1,2,3,4,5].map(bytes=>({bytes}));const b=planWarmup(items,{maxObjects:2,maxBytes:6});assert.deepEqual(b.flat(),items);assert(b.every(v=>v.length<=2&&v.reduce((s,x)=>s+x.bytes,0)<=6));assert.deepEqual(planWarmup([{bytes:99}],{maxBytes:6}),[[{bytes:99}]]);});
test("terrain windows preserve all intervals with one-row normal padding",()=>{const w=terrainRowWindows(101,48);assert.deepEqual(w,[{from:0,to:49,trimStart:0,trimEnd:1},{from:47,to:97,trimStart:1,trimEnd:1},{from:95,to:100,trimStart:1,trimEnd:0}]);assert.equal(w.reduce((s,v)=>s+v.to-v.from-v.trimStart-v.trimEnd,0),100);});

import {selectResidentCells} from "../src/core/spatial-residency.mjs";
test("visual cell residency prioritizes proximity, limits allocation and releases distant cells",()=>{const cells=new Map([["a",{minX:0,maxX:10,minZ:0,maxZ:10}],["b",{minX:20,maxX:30,minZ:0,maxZ:10}],["c",{minX:500,maxX:510,minZ:0,maxZ:10}]]);assert.deepEqual(selectResidentCells(cells,{x:5,z:5},40,new Set(["c"]),{budget:1,hysteresis:10}),{drop:["c"],add:["a"]});assert.deepEqual(selectResidentCells(cells,{x:5,z:5},40,new Set(["a"]),{budget:1}),{drop:[],add:["b"]});assert.equal(cells.size,3);});

import {readFileSync as readEntrySource} from "node:fs";
import {createRegionalEnvironment} from "../src/core/regional-environment.mjs";
test("runtime imports regional environment factory before using it",()=>{const source=readEntrySource(new URL("../src/main.js",import.meta.url),"utf8");assert.match(source,/import\s*\{[^}]*\bcreateRegionalEnvironment\b[^}]*\}\s*from\s*["']\.\/core\/regional-environment\.mjs(?:\?[^"']*)?["']/);assert.equal(typeof createRegionalEnvironment,"function");});

import {createStreamingBudget,frameCheckpoint} from "../src/core/mobile-frame-budget.mjs";
test("mobile vegetation shares one allocation slot across all fields",()=>{const b=createStreamingBudget(.35);b.begin(0);assert(b.take());assert(!b.take());b.begin(.2);assert(!b.take());b.begin(.16);assert(b.take());assert(!b.take());assert(frameCheckpoint(4));assert(frameCheckpoint(120));assert(!frameCheckpoint(121));});

import {MOBILE_RENDER_PROFILE,createMobileRenderPolicy} from "../src/core/mobile-render-profile.mjs";
test("mobile render policy reacts to sustained over-budget work and respects lower limits",()=>{const p=createMobileRenderPolicy();for(let i=0;i<11;i++)p.sample({triangles:3000000,calls:1200,cpuMs:100});assert.equal(p.snapshot().far,900);p.sample({triangles:3000000,calls:1200,cpuMs:100});assert.equal(p.snapshot().far,720);for(let i=0;i<200;i++)p.sample({triangles:3000000,calls:1200,cpuMs:100});assert.equal(p.snapshot().far,350);assert.equal(p.snapshot().ratio,MOBILE_RENDER_PROFILE.minPixelRatio);assert.equal(p.snapshot().targetTriangles,300000);for(let i=0;i<100;i++)p.sample({triangles:100,calls:1,cpuMs:1});assert.equal(p.snapshot().far,350);});

import {terrainResidencyPlan} from "../src/core/mobile-render-resources.mjs";
test("terrain residency allocates closest cells and evicts distant buffers",()=>{const cells=[{min:0,max:100,mesh:null},{min:200,max:300,mesh:null},{min:2000,max:2100,mesh:{}}];const q=terrainResidencyPlan(cells,60,{range:1100,evict:1450,budget:1});assert.deepEqual(q.add,[cells[0]]);assert.deepEqual(q.drop,[cells[2]]);});

import {selectWarmupPrefix,textureBytes} from "../src/core/mobile-gpu-warmup.mjs";
test("mobile optional prewarm has a cumulative estimated byte and object cap",()=>{const a=[{bytes:8},{bytes:4},{bytes:2},{bytes:99}];assert.deepEqual(selectWarmupPrefix(a,{maxObjects:2,maxBytes:10}),{selected:[a[0],a[2]],bytes:10});assert.equal(textureBytes({image:{width:512,height:512},generateMipmaps:false}),1048576);assert.equal(textureBytes({isCompressedTexture:true,mipmaps:[{data:new Uint8Array(16)},{data:new Uint8Array(4)}]}),20);});

import {entryViewLimit,entryFogLimits} from "../src/core/mobile-entry-guard.mjs";
test("mobile first render uses a limited view and expands gradually within policy",()=>{assert.equal(entryViewLimit(0,900),85);assert.equal(entryViewLimit(4,900),120);assert.equal(entryViewLimit(60,900),250);assert.equal(entryViewLimit(120,900),350);assert.equal(entryViewLimit(120,200),200);assert.equal(entryFogLimits(100,200,850).far,94);assert(Math.abs(entryFogLimits(100,200,850).near-42.3)<1e-9);});

import {cameraCellVisible,selectCameraCells} from "../src/core/spatial-residency.mjs";
test("camera streaming keeps near ring, rejects rear cells and bounds residency",()=>{const cells=new Map([["near",{minX:-5,maxX:5,minZ:-5,maxZ:5}],["front",{minX:-5,maxX:5,minZ:80,maxZ:90}],["rear",{minX:-5,maxX:5,minZ:-90,maxZ:-80}]]);const p={x:0,z:0},d={x:0,z:1};assert(cameraCellVisible(cells.get("near"),p,d));assert(!cameraCellVisible(cells.get("rear"),p,d));assert.deepEqual(selectCameraCells(cells,p,d,100,new Set(["rear"]),{maxResident:2,budget:2}),{drop:["rear"],add:["near","front"]});});

import {withResourceDeadline} from "../src/core/optional-resource-deadline.mjs";
test("startup deadline rejects stalled models and disposes late completions",async()=>{let resolve,disposed=0;const pending=new Promise(r=>{resolve=r});await assert.rejects(withResourceDeadline(()=>pending,{ms:5,label:"NPC test",onLate:()=>disposed++}),/NPC test: timeout/);resolve({});await new Promise(r=>setTimeout(r,0));assert.equal(disposed,1);assert.equal(await withResourceDeadline(()=>Promise.resolve(42),{ms:100}),42);});


test("mobile pacing holds 30 submits each second at 60Hz and resumes without catch-up",()=>{
 const p=mobileFramePacer(30);
 for(const hz of [60,90,120]){
  p.reset();let submitted=0;
  for(let i=0;i<hz;i++)if(p.run(i*1000/hz))submitted++;
  assert.equal(submitted,30);
 }
 assert(p.run(9000));assert(!p.run(9001));
 p.reset();assert(p.run(9002));
});
test("mobile geometry pressure lowers range, not resolution, while sustained fast frames sharpen",()=>{
 const p=createMobileRenderPolicy();
 for(let i=0;i<60;i++)p.sample({triangles:2000000,calls:1000,cpuMs:35,frameMs:54});
 assert.equal(p.snapshot().ratio,MOBILE_RENDER_PROFILE.minPixelRatio);
 for(let i=0;i<120;i++)p.sample({triangles:2000000,calls:1000,cpuMs:10,frameMs:33});
 assert.equal(p.snapshot().far,MOBILE_RENDER_PROFILE.minFar);
 assert(p.snapshot().ratio>MOBILE_RENDER_PROFILE.pixelRatio);
});

import {loadPolyHavenEnvironment,prefetchPolyHavenMetadata,APPROVED_POLYHAVEN,bankRockBuckets} from "../src/regions/palancar/elea/modules/polyhaven.js";
test("safe solo defers optional rock metadata and model, while other surfaces settle before entry",async()=>{
 const nativeFetch=globalThis.fetch,calls=[];
 globalThis.fetch=async url=>{const id=url.split("/").at(-1);calls.push(id);return{ok:true,json:async()=>({})};};
 try{
  const opts={skipSky:true,deferRocks:true},root={remove(){}};
  const metadata=prefetchPolyHavenMetadata(opts);
  const result=await loadPolyHavenEnvironment({},root,{},"mobile",()=>{},metadata,opts);
  assert.equal(result.status.sky,"not-requested-safe-graphics");
  assert.equal(result.status.rocks,"deferred-decorative");
  assert.deepEqual(calls,[APPROVED_POLYHAVEN.soil,APPROVED_POLYHAVEN.forest,APPROVED_POLYHAVEN.bank,APPROVED_POLYHAVEN.cliff]);
  assert.equal(result.rocksLoaded,false);
  assert.equal(await result.startDeferredRocks(),false);
  assert.equal(await result.startDeferredRocks(),false);
  assert.equal(calls.at(-1),APPROVED_POLYHAVEN.rocks);
  assert.equal(calls.length,5);
  assert.match(result.status.rocks,/fallback/);
  result.dispose();
 }finally{globalThis.fetch=nativeFetch;}
});

test("mobile subdivides riverbank batches without modifying or dropping rock placements",()=>{
 const spots=[{x:-43,z:-1},{x:0,z:0},{x:32,z:35},{x:0,z:36},{x:2,z:120}];
 assert.deepEqual(bankRockBuckets(spots,false),[spots]);
 const buckets=bankRockBuckets(spots,true);
 assert.deepEqual(buckets,[[spots[0]],[spots[1],spots[2]],[spots[3]],[spots[4]]]);
 assert.deepEqual(buckets.flat(),spots);
});
