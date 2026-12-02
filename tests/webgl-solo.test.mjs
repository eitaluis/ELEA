import test from "node:test";import assert from "node:assert/strict";
import {createEleaRenderer} from "../src/core/webgl-startup.mjs";
import {privateGameRedirect,privateGameExpected,publicSoloPreview,companionAccess,PRIVATE_ORIGIN} from "../src/core/private-game-entry.mjs";
import {previewURL,FOREST} from "../src/core/region-preview.mjs";
const T={WebGLRenderer:class{constructor(options){this.options=options;}}};
function fakeCanvas(results){const calls=[];return {calls,addEventListener(){},removeEventListener(){},getContext(name,attrs){calls.push({name,attrs});return results.shift()??null;}};}
test("safe WebGL retry uses one successful context",()=>{const context={},c=fakeCanvas([null,context]);const g=createEleaRenderer(T,c);assert.equal(g.mode,"webgl2-safe");assert.equal(g.safe,true);assert.equal(g.renderer.options.context,context);assert.equal(c.calls.length,2);assert.equal(c.calls[1].attrs.antialias,false);});
test("WebGL unavailable is distinct from scene failures",()=>{const c=fakeCanvas([]);assert.throws(()=>createEleaRenderer(T,c),e=>e.code==="ELEA_WEBGL_UNAVAILABLE"&&e.attempts.length===3);});
test("solo links never redirect or enable lobby",()=>{const base="https://eitaluis.github.io/ELEA/";assert(privateGameRedirect(base));for(const query of ["?render=classic","?render=cinematic","?publicPreview=1","?render=direct&gpu=safe"]){assert.equal(privateGameRedirect(base+query),null);assert(publicSoloPreview(base+query));}assert.equal(privateGameExpected(PRIVATE_ORIGIN+"/?publicPreview=1"),false);assert.deepEqual(companionAccess({publicSolo:true,serverStatus:{protocol:1,privateSaphira:true}}),{online:false,privateSaphira:false});assert(previewURL(base+"?publicPreview=1&gpu=safe",FOREST).includes("gpu=safe"));});
