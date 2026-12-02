import test from "node:test";
import assert from "node:assert/strict";
import {textureDimensions,limitModelTextures,nearbySpecies,distantResidentSpecies} from "../src/core/mobile-memory.mjs";
test("budget preserves aspect, never enlarges and rejects invalid dimensions",()=>{
 assert.deepEqual(textureDimensions(4096,2048,512),[512,256]);
 assert.deepEqual(textureDimensions(128,64,512),[128,64]);
 assert.equal(textureDimensions(0,32,512),null);
});
test("shared bitmap is resized once and closed only after every source is replaced",()=>{
 let closed=0,draws=0;const img={width:2048,height:1024,close(){closed++;}};
 const a={data:img},b={data:img};const t1={source:a,image:img,isTexture:true},t2={source:b,image:img,isTexture:true};
 const root={traverse(fn){fn({material:{map:t1,normalMap:t2}});}};
 const stats=limitModelTextures(root,512,{createCanvas:()=>({getContext:()=>({drawImage(){draws++;}})})});
 assert.equal(stats.resized,2);assert.equal(draws,1);assert.equal(closed,1);assert.equal(a.data,b.data);assert.equal(a.data.width,512);
 assert.equal(t1.needsUpdate,true);assert.ok(stats.afterBytes<stats.beforeBytes);
});
test("compressed/unsupported source is preserved and prevents closing shared image",()=>{
 let closed=0;const img={width:1024,height:1024,close(){closed++;}};
 const a={data:img},b={data:img};const root={traverse(fn){fn({material:{map:{source:a,image:img,isTexture:true},normalMap:{source:b,image:img,isTexture:true,isCompressedTexture:true}}});}};
 limitModelTextures(root,512,{createCanvas:()=>({getContext:()=>({drawImage(){}})})});
 assert.equal(closed,0);assert.equal(b.data,img);
});
test("nearby fauna queue preserves roster, prioritizes both players and avoids duplicate species",()=>{
 const actor=(species,x,consumed=false)=>({animal:true,definition:{species},group:{position:{x,z:0}},life:{consumed}});
 const actors=[actor("cow",40),actor("cow",80),actor("deer",10),actor("sheep",400),actor("goat",5,true)];
 assert.deepEqual(nearbySpecies(actors,[{x:0,z:0},{x:400,z:0}],90,new Set(["deer"])),["sheep","cow"]);
 assert.equal(actors.length,5);
});

test("evict species outside both actor radii, not the roster",()=>{const actor=(species,x,consumed=false)=>({animal:true,definition:{species},group:{position:{x,z:0}},life:{consumed}});const roster=[actor("cow",40),actor("cow",900),actor("deer",410),actor("goat",900),actor("sheep",2,true)];const resident=new Set(["cow","deer","goat","sheep"]);assert.deepEqual(distantResidentSpecies(roster,[{x:0,z:0},{x:400,z:0}],100,resident),["goat","sheep"]);assert.deepEqual(distantResidentSpecies(roster,[],100,resident),[]);assert.equal(roster.length,5);assert.equal(resident.size,4);});
