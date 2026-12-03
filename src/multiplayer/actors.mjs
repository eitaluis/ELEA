import {RiderInventory} from "../core/rider-inventory.js?v=inventory-shared-v1-20261203-torch-v1";
import {clone} from "three/addons/utils/SkeletonUtils.js";
import {riderById} from "./characters.mjs";
function marker(T,dragon=false){
  // Temporary neutral geometry only: not character art or canonical scale.
  const geometry=dragon?new T.BoxGeometry(2,1,3):new T.CapsuleGeometry(.24,1.12,3,8);
  const material=new T.MeshStandardMaterial({color:0x858d8a,roughness:1});
  const root=new T.Group(),mesh=new T.Mesh(geometry,material);
  mesh.position.y=dragon?.5:.8;root.add(mesh);
  return {root,dispose(){geometry.dispose();material.dispose();root.removeFromParent();}};
}
export function selectLocalActor(T,actor,dragon,character){
  const identity=riderById(character);if(!identity)throw Error("Personagem inválido.");
  actor.root.name=identity.name;dragon.root.name=identity.dragon+(character==="eragon"?"":" · proxy técnico");
  if(character!=="eragon"){actor.visualRoot.visible=false;const proxy=marker(T);actor.root.add(proxy.root);actor.model=proxy.root;}
  const labels=document.querySelectorAll("#vitals-hud .vital-heading > span:first-child");
  [identity.name+" · VIDA",identity.dragon+" · VIDA",identity.name+" · MAGIA"].forEach((name,i)=>{if(labels[i])labels[i].textContent=name.toUpperCase();});
  const fills=document.querySelectorAll("#vitals-hud [data-vital-fill]");
  [identity.name+" vida",identity.dragon+" vida",identity.name+" magia"].forEach((name,i)=>fills[i]?.setAttribute("aria-label",name));
  return identity;
}
export class RemoteActors{
  constructor(T,scene,template,dragonTemplate,saphiraFactory=null,fireFixtures=null,getRoomId=()=>null){Object.assign(this,{T,scene,template,dragonTemplate,saphiraFactory,fireFixtures,getRoomId});this.peers=new Map();}
  create(p){
    const T=this.T,rider=marker(T),dragon=marker(T,true),identity=riderById(p.character);
    rider.root.name=identity.name+" · remoto";dragon.root.name=identity.dragon+" · proxy remoto";
    let dragonVisual=null;
    if(p.character==="eragon"&&this.saphiraFactory){
      dragonVisual=this.saphiraFactory.create();dragon.root.children[0].visible=false;dragon.root.add(dragonVisual.root);dragon.root.name="Saphira · "+(this.saphiraFactory.stats.version||"H12")+" remoto";
    }else if(this.dragonTemplate?.root){
      // Copy only the neutral geometry; never assign Saphira to another rider.
      const visual=new T.Group();for(const o of this.dragonTemplate.root.children){if(o.userData.eleaSaphiraNative)continue;const c=o.clone(true);c.visible=true;visual.add(c);}
      dragon.root.children[0].visible=false;dragon.root.add(visual);
    }
    const labelCanvas=document.createElement("canvas");labelCanvas.width=512;labelCanvas.height=96;const ctx=labelCanvas.getContext("2d");ctx.fillStyle="#202527";ctx.fillRect(0,0,512,96);ctx.fillStyle="#ffffff";ctx.font="48px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(identity.name,256,48);const labelTexture=new T.CanvasTexture(labelCanvas),labelMaterial=new T.SpriteMaterial({map:labelTexture});const label=new T.Sprite(labelMaterial);label.scale.set(1.65,.31,1);label.position.y=2;rider.root.add(label);
    let mixer=null,actions=null;
    if(p.character==="eragon"&&this.template?.visualRoot){
      const visual=clone(this.template.visualRoot);visual.visible=true;
      // Preserve the shared production model and all authored child visibility.
      rider.root.children[0].visible=false;rider.root.add(visual);
      mixer=new T.AnimationMixer(visual.children[0]);
      actions=new Map(this.template.clips.map(clip=>[clip.name.toLowerCase(),mixer.clipAction(clip)]));
    }
    this.scene.add(rider.root,dragon.root);
    const inventory=mixer?new RiderInventory({THREE:T,eragon:{root:rider.root,loaded:true},canManage:()=>false,fireFixtures:this.fireFixtures,torchId:'peer-torch-'+p.id,getRoomId:this.getRoomId}):null;
    const peer={rider,dragon,dragonVisual,mixer,actions,labelTexture,labelMaterial,inventory,active:null,target:null,character:p.character};
    this.peers.set(p.id,peer);return peer;
  }
  remove(id){const p=this.peers.get(id);if(!p)return;p.mixer?.stopAllAction();p.inventory?.dispose();p.dragonVisual?.dispose();p.labelTexture.dispose();p.labelMaterial.dispose();p.rider.dispose();p.dragon.dispose();this.peers.delete(id);}
  apply(players,self){
    const present=new Set();
    for(const p of players||[]){
      if(p.id===self||!p.state||!riderById(p.character))continue;
      present.add(p.id);const peer=this.peers.get(p.id)||this.create(p);
      if(!peer.target){peer.rider.root.position.fromArray(p.state.rider.position);peer.dragon.root.position.fromArray(p.state.dragon.position);}
      peer.target=p.state;
      if(p.inventory&&peer.inventory)void peer.inventory.applyReplica(p.inventory).catch(error=>console.warn("Remote inventory:",error.message));
    }
    for(const id of this.peers.keys())if(!present.has(id))this.remove(id);
  }
  update(dt){
    const T=this.T;
    for(const p of this.peers.values()){
      const target=p.target;if(!target)continue;let speed=0;
      for(const key of ["rider","dragon"]){
        const root=p[key].root,dest=new T.Vector3().fromArray(target[key].position);
        const distance=root.position.distanceTo(dest);if(key==="rider")speed=distance;
        if(distance>15)root.position.copy(dest);else root.position.lerp(dest,1-Math.exp(-14*dt));
        const yaw=target[key].yaw-root.rotation.y;
        root.rotation.y+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*(1-Math.exp(-14*dt));
      }
      if(target.rider.mounted&&p.character==="eragon"&&p.dragonVisual){
       const offset=new T.Vector3().fromArray(target.rider.position).sub(new T.Vector3().fromArray(target.dragon.position));offset.applyAxisAngle(new T.Vector3(0,1,0),p.dragon.root.rotation.y-target.dragon.yaw);p.rider.root.position.copy(p.dragon.root.position).add(offset);p.rider.root.rotation.y=p.dragon.root.rotation.y-Math.PI/2;
      }
      const name=target.rider.mounted&&p.character==="eragon"?"idle":speed>.45?"run":speed>.04?"walk":"idle",next=p.actions?.get(name);
      if(next&&next!==p.active){p.active?.fadeOut(.15);next.reset().fadeIn(.15).play();p.active=next;}
      p.mixer?.update(dt);if(p.dragonVisual){p.dragonVisual.setRecallState(target.dragon.animation==="fly"?"fly":"idle");p.dragonVisual.update(dt);}
    }
  }
  dispose(){for(const id of this.peers.keys())this.remove(id);}
}
