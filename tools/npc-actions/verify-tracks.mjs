import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const path='assets/animations/npc-transport';
const manifest=JSON.parse(await fs.readFile(path+'/manifest.json','utf8'));
for(const actor of Object.keys(manifest.models)){
 const bytes=await fs.readFile(path+'/'+actor+'.glb');
 const source=await fs.readFile('assets/actors/'+actor+'.glb');
 const json=JSON.parse(source.subarray(20,20+source.readUInt32LE(12)).toString());
 const jointIds=new Set(json.skins.flatMap(s=>s.joints));
 const joints=new Map([...jointIds].map(i=>[json.nodes[i].name,json.nodes[i]]));
 const root=new T.Group();for(const [name,n] of joints){const b=new T.Bone();b.name=name;if(n.translation)b.position.fromArray(n.translation);if(n.rotation)b.quaternion.fromArray(n.rotation);if(n.scale)b.scale.fromArray(n.scale);root.add(b);}
 const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 assert.equal(gltf.animations.length,4);
 const mixer=new T.AnimationMixer(root);
 for(const clip of gltf.animations){
  assert(clip.validate());assert.equal(clip.tracks.length,67);assert(clip.tracks.every(t=>joints.has(t.name.split('.')[0])));
  const hips=root.getObjectByName('Hips');const before=hips.position.clone();
  const action=mixer.clipAction(clip);action.reset().play();mixer.update(clip.duration*.45);
  assert(root.children.every(b=>b.position.toArray().concat(b.quaternion.toArray()).every(Number.isFinite)));
  if(clip.name==='Pick up (ground)')assert(hips.position.distanceTo(before)>.01);
  mixer.stopAllAction();
 }
 console.log('THREE_TRACK_BINDINGS_OK',actor,bytes.length);
}
