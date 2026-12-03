import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createNpcFireSession} from '../src/npc/fire-runtime.mjs';
import {ObjectReservations} from '../src/npc/object-actions.mjs';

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


const sourceGLB=await fs.readFile('assets/environment/day-night/handheld-torch-lod2.glb'),wallGLB=await fs.readFile('assets/environment/day-night/wall-torch-bracket-lod2.glb');
const readJSON=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
const sg=readJSON(sourceGLB),wg=readJSON(wallGLB),markerDef=sg.nodes.find(n=>n.name==='light'),wallFlame=wg.nodes.find(n=>n.name==='flame');
assert(markerDef&&wallFlame);
const body=sg.nodes.find(n=>n.name?.includes('body_lod2')),bodyAcc=sg.accessors[sg.meshes[body.mesh].primitives[0].attributes.POSITION];
const minY=body.translation[1]+body.scale[1]*bodyAcc.min[1]/32767;
const object=new T.Group(),marker=new T.Group();root.add(object);object.add(marker);marker.position.fromArray(markerDef.translation);
const floor=0,sourceX=.65,sourceZ=2.0;object.position.set(sourceX,1.40-minY,sourceZ);
const targetObject=new T.Group();root.add(targetObject);targetObject.position.set(0,1.15,.195);
const anchor=targetObject.position.clone().add(new T.Vector3(...wallFlame.translation)).toArray();
const task={sourceStance:[.83,1.48,Math.PI],targetStance:[-.15,.82,0],routeIndex:0};
group.position.set(0,.14,1.15);group.scale.setScalar(1.03);
let lit=false;const source={id:'source',kind:'fire-source',object,marker,grip:[0,minY+.15,0],isLit:()=>true};const target={id:'target',kind:'fire-target',object:targetObject,anchor,isLit:()=>lit,ignite:()=>{lit=true;return true;}};
const actor={definition:{id:'morn'},group,visual,life:{dead:false},speed:.53,routeIndex:0};
const runtime={T,objectReservations:new ObjectReservations(),heightAt:()=>floor,_setAnimation(){},_move(a,dx,dz){a.group.position.x+=dx;a.group.position.z+=dz;return true;},_blocked:(a,x,z)=>z<.51||z>1.63,_face(a,dx,dz,dt){const yaw=Math.atan2(-dx,-dz),delta=Math.atan2(Math.sin(yaw-a.group.rotation.y),Math.cos(yaw-a.group.rotation.y));a.group.rotation.y+=delta*(1-Math.exp(-8*dt));}};
const initial=object.position.clone(),session=createNpcFireSession(runtime,actor,task,source,target);assert(session);
const states=new Set();
for(let i=0;i<1200;i++){const state=session.tick(1/60);states.add(state);if(state==='done'||state==='cancelled')break;}
console.log('ACTUAL_FIRE_RIG',JSON.stringify({states:[...states],result:session.snapshot(),anchor,source:object.position.toArray()}));
assert.equal(session.action.state,'done');assert(lit);assert(states.has('approach-target')&&states.has('return-source'));assert(object.position.distanceTo(initial)<1e-6);assert(session.snapshot().flameError<=.065);assert.equal(runtime.objectReservations.owners.size,0);
// A contact failure must not light a target or leave a source in hand.
lit=false;group.position.set(0,.14,1.15);
const invalid=createNpcFireSession(runtime,actor,task,source,{...target,anchor:[0,9,0]});assert(invalid);
for(let i=0;i<1200;i++){const state=invalid.tick(1/60);if(state==='cancelled'||state==='done')break;}
assert.equal(invalid.action.state,'cancelled');assert(!lit);assert(object.position.distanceTo(initial)<1e-6);assert.equal(runtime.objectReservations.owners.size,0);
