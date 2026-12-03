import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {rigSignatures,EXPECTED_RIGS} from '../../src/core/rig-compatibility.js';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function glb(path){const b=fs.readFileSync(path);assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);const n=b.readUInt32LE(12);assert.equal(b.readUInt32LE(16),0x4e4f534a);const j=JSON.parse(b.subarray(20,20+n));assert.equal(b.readUInt32LE(24+n),0x004e4942);const bin=b.subarray(28+n);assert.equal(bin.length,b.readUInt32LE(20+n));assert.equal(j.buffers[0].byteLength,bin.length);return {j,bin,b};}
function view(g,i){const v=g.j.bufferViews[i];return g.bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);}
function acc(g,i){const a=g.j.accessors[i];const {bufferView,...meta}=a;let sparse=null;if(meta.sparse){sparse={...meta.sparse,indices:{...meta.sparse.indices,bufferView:hash(view(g,meta.sparse.indices.bufferView))},values:{...meta.sparse.values,bufferView:hash(view(g,meta.sparse.values.bufferView))}};delete meta.sparse;}return {meta,sparse,bytes:bufferView===undefined?null:hash(view(g,bufferView))};}
function floats(g,i){const a=g.j.accessors[i];assert.equal(a.componentType,5126);const b=view(g,a.bufferView);const n=a.count*({MAT4:16,VEC4:4}[a.type]);const result=new Float32Array(n);for(let k=0;k<n;k++)result[k]=b.readFloatLE((a.byteOffset||0)+k*4);return result;}
const original=glb(process.argv[2]),candidate=glb(process.argv[3]);assert.equal(hash(candidate.b),'6d10d43d1d6897247b000788e608eedb248aec59e56d5df285efdb249f8b0e5a');assert.equal(hash(original.b),'853716b8faf17f7f3b18962e1cb3468a562dce3d7fc41f13d14624d350c3186a','Current Eragon changed; rebase/revalidate');
for(const g of [original,candidate])assert.deepEqual(await rigSignatures(g.j,i=>floats(g,i)),EXPECTED_RIGS.eragon);
assert.equal(candidate.j.skins[0].joints.length,69);
assert.deepEqual(original.j.skins[0].joints,candidate.j.skins[0].joints);
for(const i of candidate.j.skins[0].joints)assert.deepEqual(candidate.j.nodes[i],original.j.nodes[i]);
assert.deepEqual(acc(original,original.j.skins[0].inverseBindMatrices),acc(candidate,candidate.j.skins[0].inverseBindMatrices));
for(const a of original.j.animations){const b=candidate.j.animations.find(x=>x.name===a.name);assert(b);assert.deepEqual(a.channels,b.channels);assert.equal(a.samplers.length,b.samplers.length);a.samplers.forEach((s,i)=>{const t=b.samplers[i];assert.equal(s.interpolation,t.interpolation);assert.deepEqual(acc(original,s.input),acc(candidate,t.input));assert.deepEqual(acc(original,s.output),acc(candidate,t.output));});}
assert.deepEqual(candidate.j.animations.map(x=>x.name).sort(),['Idle','Run','Walk']);
const oldBody=original.j.meshes[0],newBody=candidate.j.meshes[0];assert.equal(oldBody.primitives.length,newBody.primitives.length);
for(let i=0;i<oldBody.primitives.length;i++){const a=oldBody.primitives[i],b=newBody.primitives[i];assert.deepEqual(Object.keys(a.attributes).sort(),Object.keys(b.attributes).sort());for(const k in a.attributes)assert.deepEqual(acc(original,a.attributes[k]),acc(candidate,b.attributes[k]));assert.deepEqual(acc(original,a.indices),acc(candidate,b.indices));assert.equal((a.targets||[]).length,(b.targets||[]).length);for(let t=0;t<(a.targets||[]).length;t++)for(const k in a.targets[t])assert.deepEqual(acc(original,a.targets[t][k]),acc(candidate,b.targets[t][k]));}
const wardrobe=candidate.j.nodes.find(n=>n.name==='Wardrobe_Inheritance');assert(wardrobe&&wardrobe.skin===0);assert.equal(candidate.j.nodes.filter(n=>n.name?.startsWith('Wardrobe_')&&n.mesh!==undefined).length,1);
const garment=candidate.j.meshes[wardrobe.mesh].primitives[0];assert.equal(candidate.j.accessors[garment.indices].count/3,24996);
const weights=floats(candidate,garment.attributes.WEIGHTS_0);for(let i=0;i<weights.length;i+=4){let s=0;for(let k=i;k<i+4;k++){assert(Number.isFinite(weights[k])&&weights[k]>=0);s+=weights[k];}assert(Math.abs(s-1)<1e-5);}
assert(candidate.b.length<15000000);assert(!candidate.j.extensionsRequired?.length);
console.log('ERAGON_WARDROBE_VERIFIED',JSON.stringify({sha256:hash(candidate.b),rig:EXPECTED_RIGS.eragon,bytes:candidate.b.length,triangles:56332,body:'unchanged',animation:'byte-identical',wardrobeTriangles:24996}));
