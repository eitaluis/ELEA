import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {riderCatalogue,validRiderSelection,inventoryActions} from "./rider-inventory-catalog.mjs?v=inventory-shared-v1-20261203";
const asset=name=>new URL("../../assets/weapons/"+name+".glb?v=zarroc-hud-20261201a",import.meta.url).href;
export class RiderInventory {
  constructor({THREE,eragon,canManage=()=>true}){Object.assign(this,{THREE,eragon,canManage});this.selectedId="zarroc";this.owned=false;this.equipped=false;this.busy=false;this.disposed=false;this.sword=null;this.scabbard=null;this.mount=null;}
  uniqueBone(name){const found=[];this.eragon.root.traverse(n=>{if(n.isBone&&n.name===name)found.push(n);});return found.length===1?found[0]:null;}
  async grantTest(){if(this.networkAction)return this.command("grant");return this.attachTest();}
  async attachTest(replica=false,epoch=this.replicaEpoch){
    if(this.disposed||this.busy||this.owned||!this.eragon.loaded||(!replica&&!this.canManage()))return false;
    this.busy=true;
    try{
      const hand=this.uniqueBone("WeaponR"),hips=this.uniqueBone("Hips");
      if(!hand||!hips)throw Error("Rig sem âncoras compatíveis");
      if(!this.sword){
        const loader=new GLTFLoader();
        const [s,q]=await Promise.all([loader.loadAsync(asset("zarroc")),loader.loadAsync(asset("zarroc-scabbard"))]);
        this.sword=s.scene;this.scabbard=q.scene;
        for(const root of [this.sword,this.scabbard])root.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
        if(this.disposed){this.releaseMeshes();return false;}
      }
      if(this.disposed||(replica?epoch!==this.replicaEpoch:!this.canManage()))return false;
      this.hand=hand;this.hips=hips;
      this.mount=new this.THREE.Group();this.mount.name="Zarroc · hip attachment candidate";
      hips.add(this.mount);this.mount.position.set(.22,-.04,0);
      this.mount.rotation.set(.24,0,Math.PI-.18);
      this.mount.add(this.scabbard);this.scabbard.position.set(0,0,0);
      this.owned=true;this.placeSword(false);return true;
    }finally{this.busy=false;}
  }
  bindCombat(combat){this.combat=combat;}
  bindNetwork(action){this.networkAction=action;this.replicaEpoch=(this.replicaEpoch||0)+1;this.replicaState=null;this.retryAt=0;this.clearTest(true);}
  async command(action){
    if(!this.networkAction||this.commandPending||this.busy||this.disposed||!this.canManage())return false;
    const send=this.networkAction,epoch=this.replicaEpoch;this.commandPending=true;
    try{const state=await send(action);if(this.disposed||this.networkAction!==send||epoch!==this.replicaEpoch)return false;await this.applyReplica(state,true);return this.owned===state.owned&&this.equipped===state.equipped;}
    finally{this.commandPending=false;}
  }
  applyReplica(state,immediate=false){
    if(this.disposed||!state||!Number.isSafeInteger(state.revision)||state.revision<0||typeof state.owned!=="boolean"||typeof state.equipped!=="boolean"||(!state.owned&&state.equipped))return Promise.resolve(false);
    if(this.replicaState&&state.revision<this.replicaState.revision)return this.replicaTask||Promise.resolve(false);
    this.replicaState={...state};
    if(this.replicaTask)return this.replicaTask;
    if(!immediate&&Date.now()<(this.retryAt||0))return Promise.resolve(false);
    if(this.owned===state.owned&&this.equipped===state.equipped)return Promise.resolve(true);
    const epoch=this.replicaEpoch;
    const task=(async()=>{
      while(!this.disposed&&epoch===this.replicaEpoch&&this.replicaState){
        const desired=this.replicaState;
        if(desired.owned&&!this.owned){if(!await this.attachTest(true,epoch))return false;}
        if(this.disposed||epoch!==this.replicaEpoch)return false;
        if(!desired.owned)this.clearTest(true);else this.placeSword(desired.equipped);
        if(this.replicaState===desired)return true;
      }
      return false;
    })();
    this.replicaTask=task.catch(error=>{this.retryAt=Date.now()+2000;throw error;}).finally(()=>{this.replicaTask=null;});
    return this.replicaTask;
  }
  setEquipped(enabled){
    if(this.networkAction)return this.command(enabled?"equip":"stow");
    if(!this.owned||this.disposed||!this.sword||this.busy||!this.canManage())return false;
    if(this.equipped===!!enabled)return true;
    if(this.combat)return enabled?this.combat.equipOwned("eragon","zarroc"):this.combat.drop("eragon");
    return this.placeSword(enabled);
  }
  placeSword(enabled){
    if(!this.owned||this.disposed||!this.sword)return false;
    if(enabled){
      this.hand.add(this.sword);this.sword.position.set(0,0,0);this.sword.rotation.set(0,Math.PI/2,0);
    }else{this.mount.add(this.sword);this.sword.position.set(0,0,0);this.sword.rotation.set(0,0,0);}
    this.equipped=!!enabled;return true;
  }
  clearTest(force=false){if(!force&&this.networkAction)return this.command("remove");if(!force&&(this.busy||!this.canManage()))return false;if(!force&&this.equipped&&!this.setEquipped(false))return false;this.sword?.removeFromParent();this.scabbard?.removeFromParent();this.mount?.removeFromParent();this.mount=null;this.owned=false;this.equipped=false;return true;}
  select(id){if(this.disposed||!validRiderSelection(id))return false;this.selectedId=id;return true;}
  equipSelected(){const s=this.snapshot(),item=s.catalog.find(x=>x.id===s.selectedId);if(!inventoryActions(item,s).equip)return false;return this.setEquipped(!item.equipped);}
  attachmentDiagnostics(){
    const clips=[...(this.eragon.combatAnimation?.clips?.keys()||[])];
    const result={rig:this.eragon.rigCompatibility||null,installedClips:clips,transition:"instant-test-only",anchors:{hand:!!this.uniqueBone("WeaponR"),hips:!!this.uniqueBone("Hips"),leftHand:!!this.uniqueBone("LeftHand"),back:!!this.uniqueBone("Spine2")},owned:this.owned,equipped:this.equipped,attachment:null};
    if(!this.owned||!this.sword||!this.hand||!this.mount||!this.scabbard)return result;
    const point=(object,x=0,y=0,z=0)=>object.localToWorld(new this.THREE.Vector3(x,y,z));
    const hand=point(this.hand),grip=point(this.sword),stowedGrip=point(this.mount),throat=point(this.scabbard,0,.1015,0);
    const rounded=n=>Number(n.toFixed(4));
    result.attachment={parent:this.sword.parent===this.hand?"hand":this.sword.parent===this.mount?"hip":"unexpected",scabbardOnHip:this.scabbard.parent===this.mount,handToGripMeters:rounded(hand.distanceTo(grip)),handToStowedGripMeters:rounded(hand.distanceTo(stowedGrip)),handToScabbardThroatMeters:rounded(hand.distanceTo(throat)),swordGripToStowedGripMeters:rounded(grip.distanceTo(stowedGrip))};
    return result;
  }
  snapshot(){return {owned:this.owned,equipped:this.equipped,busy:!!(this.busy||this.commandPending),online:!!this.networkAction,manageable:!this.disposed&&this.eragon.loaded&&this.canManage(),selectedId:this.selectedId,mode:"test-only",catalog:riderCatalogue(this),items:this.owned?[{id:"zarroc",name:"Zar’roc",equipped:this.equipped}]:[]};}
  releaseMeshes(){const geo=new Set(),mat=new Set();for(const root of [this.sword,this.scabbard])root?.traverse(n=>{if(n.isMesh){geo.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material])mat.add(m);}});for(const g of geo)g?.dispose();for(const m of mat)m?.dispose();this.sword=null;this.scabbard=null;}
  dispose(){this.disposed=true;this.clearTest(true);this.releaseMeshes();}
}
