import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {NpcRuntime} from '../../src/npc/npc-runtime.js';
import {createGarrowFarm,farmPlan} from 'https://cdn.jsdelivr.net/gh/eitaluis/CARVAHALL@88614477ccc8941f2756e6203de140dc050780f7/elea/modules/garrow-farm.js';
import {PALANCAR_REGIONAL_HUMANS} from 'https://cdn.jsdelivr.net/gh/eitaluis/CARVAHALL@88614477ccc8941f2756e6203de140dc050780f7/elea/regional-population.js';
import {heightAt} from 'https://cdn.jsdelivr.net/gh/eitaluis/CARVAHALL@88614477ccc8941f2756e6203de140dc050780f7/elea/modules/topography.js';
const scene=new T.Scene(),root=new T.Group();scene.add(root);
const renderer=new T.WebGLRenderer({antialias:false});renderer.setSize(640,480);document.body.append(renderer.domElement);
const plan=farmPlan(),b=plan.barn,player={root:new T.Group()};player.root.position.set(b.x+.3,heightAt(b.x,b.z),b.z);root.add(player.root);
const farm=createGarrowFarm(T,root,heightAt,renderer);
const definition=PALANCAR_REGIONAL_HUMANS.find(a=>a.id==='garrow');
if(!definition?.transportTask)throw Error('Garrow task absent');
class SingleActorHarness extends NpcRuntime {
 async _loadVisuals(){
  const loader=new GLTFLoader();
  const source=await loader.loadAsync(new URL('../../assets/actors/npc-worker-male.glb',import.meta.url).href);
  this.modelLibrary.set('workerMale',source);this._attachVisual(this.actors[0],'workerMale',source);
  await this._loadTransportClips(loader);
 }
}
const runtime=new SingleActorHarness(T,root,{actors:[definition]},{heightAt,colliders:farm.colliders,getActionObjects:farm.getNpcActionObjects});
farm.update(.016,{player});
window.reportFarm=()=>({actor:runtime.snapshot().actors[0],transport:runtime.snapshot().transport,furniture:farm.status.furniture,basket:farm.getNpcActionObjects().filter(o=>o.kind==='basket').map(o=>({id:o.id,dimensions:o.dimensions,position:o.object.position.toArray(),collider:o.collider})),definition,colliders:farm.colliders.filter(c=>c.id.includes('barn')||c.id.includes('storage')||c.id.includes('wagon')||c.id.includes('stall'))});
await runtime.ready;
window.stepFarm=(seconds)=>{for(let i=0;i<Math.round(seconds*60);i++)runtime.update(1/60,{player});return window.reportFarm();};
window.drawFarm=()=>{const a=runtime.actors[0].group.position;const camera=new T.PerspectiveCamera(50,640/480,.05,30);camera.position.set(a.x+2.5,a.y+1.65,a.z+1.4);camera.lookAt(a.x,a.y+.85,a.z);scene.add(new T.HemisphereLight(0xffffff,0x444444,2));renderer.render(scene,camera);};
document.querySelector('#status').textContent='Runtime ready; real object loader active';
