import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {tickStation,restoreStationPose,releaseStation} from '../src/npc/station-runtime.mjs';

const bytes=await fs.readFile('assets/actors/npc-worker-male.glb');
const j=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
const boneIds=new Set(j.skins[0].joints);
const nodes=j.nodes.map((n,i)=>{const o=boneIds.has(i)?new T.Bone():new T.Group();o.name=n.name;if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;});
j.nodes.forEach((n,i)=>n.children?.forEach(c=>nodes[i].add(nodes[c])));
const root=new T.Group(),group=new T.Group(),visual=new T.Group(),model=new T.Group();root.add(group);group.add(visual);visual.add(model);visual.rotation.y=Math.PI;
for(const i of j.scenes[0].nodes)model.add(nodes[i]);
const bounds=j.meshes.flatMap(m=>m.primitives.map(p=>j.accessors[p.attributes.POSITION]));
const lo=[0,1,2].map(i=>Math.min(...bounds.map(a=>a.min[i]))),hi=[0,1,2].map(i=>Math.max(...bounds.map(a=>a.max[i])));
model.position.set(-(lo[0]+hi[0])/2,-lo[1],-(lo[2]+hi[2])/2);

group.position.set(.12,.14,2.05);group.scale.setScalar(1.01);
const handle=new T.Group();root.add(handle);handle.position.set(.12,1.44,1.56);
const actor={definition:{id:'baldor'},group,visual};
let owner=null,strokes=0;const record={id:'bellows',kind:'station',object:handle,grip:[0,.22,0],claim(id){if(owner&&owner!==id)return false;owner=id;return true;},stroke(id,v){if(owner!==id)return false;handle.rotation.x=v;strokes++;return true;},release(id){if(owner===id){owner=null;handle.rotation.x=0;}}};
for(let i=0;i<240;i++){restoreStationPose(actor);assert(tickStation(T,actor,record,1/60),JSON.stringify(actor.stationDiagnostic));}
assert(actor.stationDiagnostic.strokes>=2);assert(strokes>100);assert(actor.stationDiagnostic.residual<.065);releaseStation(actor,'interrupt');assert.equal(owner,null);assert.equal(handle.rotation.x,0);
console.log('BELLOW_CONTACT_OK actual worker rig',strokes);
