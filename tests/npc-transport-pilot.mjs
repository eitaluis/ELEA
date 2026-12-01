import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createTransportSession} from '../src/npc/transport-runtime.mjs';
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
const b=await fs.readFile('assets/animations/npc-transport/npc-worker-male.glb');
const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const mixer=new T.AnimationMixer(model),actions=new Map(gltf.animations.map(c=>[c.name.toLowerCase(),mixer.clipAction(c)]));
const actor={group,visual,mixer,actions,definition:{id:'garrow'},speed:.58,radius:.28,life:{dead:false},visible:true,blockedTime:0};
group.position.set(.95,0,.15);
const object=new T.Group();root.add(object);object.position.set(.95,0,-2.9);
const collider={minX:.72,maxX:1.18,minZ:-3.13,maxZ:-2.67,active:true};
let settled=object.position.clone(),commits=0;
const record={id:'basket',kind:'basket',object,collider,dimensions:[.46,.142146,.351719],commitPlacement(p,yaw){const dx=p[0]-settled.x,dz=p[2]-settled.z;collider.minX+=dx;collider.maxX+=dx;collider.minZ+=dz;collider.maxZ+=dz;collider.active=true;object.position.fromArray(p);settled.copy(object.position);object.rotation.y=yaw;commits++;return true;}};
const runtime={T,root,actors:[actor],colliders:[collider],objectReservations:new ObjectReservations(),getActionObjects:()=>[record],_blocked(a,x,z){return collider.active&&x>collider.minX-a.radius&&x<collider.maxX+a.radius&&z>collider.minZ-a.radius&&z<collider.maxZ+a.radius;},_move(a,x,z){const p=a.group.position;if(this._blocked(a,p.x+x,p.z+z))return false;p.x+=x;p.z+=z;return true;},_face(a,x,z,dt){const y=Math.atan2(-x,-z);let d=Math.atan2(Math.sin(y-a.group.rotation.y),Math.cos(y-a.group.rotation.y));a.group.rotation.y+=d*(1-Math.exp(-8*dt));},_setAnimation(){}};
const task={stations:[[.95,-2.9],[.95,-.7]],yaw:0};
for(let round=0;round<2;round++){
 const session=createTransportSession(runtime,actor,record,task,o=>o.clone(true));assert(session,'actual rig stance rejected: '+JSON.stringify(actor.transportDiagnostic));
 let seen=new Set(),held=false,raised=false;
 for(let i=0;i<2200;i++){
  const state=session.tick(1/60);seen.add(state);if(!collider.active){held=true;raised ||= object.position.y>.20;}
  if(state==='cancelled')throw Error('pilot cancelled: '+session.action.reason+' '+JSON.stringify(actor.transportDiagnostic));
  if(state==='done')break;
 }
 assert(seen.has('done'),'cycle timeout');assert(held&&raised,'object not actually carried');assert(collider.active);
 assert(Math.abs(object.position.z-task.stations[1-round][1])<1e-6);assert.equal(commits,round+1);
 console.log('ACTUAL_RIG_TRANSPORT_OK',round,[...seen].join(','),object.position.toArray());
}
