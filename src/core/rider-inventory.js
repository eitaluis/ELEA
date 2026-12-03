import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {riderCatalogue,validRiderSelection,inventoryActions} from "./rider-inventory-catalog.mjs?v=inventory-shared-v1-20261203-torch-v1";
const asset=name=>new URL("../../assets/weapons/"+name+".glb?v=zarroc-hud-20261201a",import.meta.url).href;
export class RiderInventory {
  constructor({THREE,eragon,canManage=()=>true,fireFixtures=null,torchId='eragon-inventory-torch',getRoomId=()=>null}){Object.assign(this,{THREE,eragon,canManage,fireFixtures,torchId,getRoomId});this.torchOwned=false;this.torchEquipped=false;this.torchBusy=false;this.torchEpoch=0;this.selectedId="zarroc";this.owned=false;this.equipped=false;this.busy=false;this.disposed=false;this.sword=null;this.scabbard=null;this.mount=null;}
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
  bindNetwork(action){this.networkAction=action;this.replicaEpoch=(this.replicaEpoch||0)+1;this.replicaState=null;this.retryAt=0;this.clearTest(true);this.clearTorch();}
  async command(action,item='zarroc'){
    if(!this.networkAction||this.commandPending||this.busy||this.torchBusy||this.disposed||!this.canManage())return false;
    const send=this.networkAction,epoch=this.replicaEpoch;this.commandPending=true;
    try{const state=await send(action,item);if(this.disposed||this.networkAction!==send||epoch!==this.replicaEpoch)return false;await this.applyReplica(state,true);return this.matchesReplica(state);}
    finally{this.commandPending=false;}
  }
  matchesReplica(state){return this.owned===state.owned&&this.equipped===state.equipped&&this.torchOwned===(state.torchOwned===true)&&this.torchEquipped===(state.torchEquipped===true);}
  applyReplica(state,immediate=false){
    if(this.disposed||!state||!Number.isSafeInteger(state.revision)||state.revision<0||typeof state.owned!=="boolean"||typeof state.equipped!=="boolean"||(!state.owned&&state.equipped)||(state.torchOwned!==undefined&&typeof state.torchOwned!=='boolean')||(state.torchEquipped!==undefined&&typeof state.torchEquipped!=='boolean')||(state.torchEquipped&&(!state.torchOwned||state.equipped)))return Promise.resolve(false);
    if(this.replicaState&&state.revision<this.replicaState.revision)return this.replicaTask||Promise.resolve(false);
    this.replicaState={...state};
    if(this.replicaTask)return this.replicaTask;
    if(!immediate&&Date.now()<(this.retryAt||0))return Promise.resolve(false);
    if(this.matchesReplica(state))return Promise.resolve(true);
    const epoch=this.replicaEpoch;
    const task=(async()=>{
      while(!this.disposed&&epoch===this.replicaEpoch&&this.replicaState){
        const desired=this.replicaState;
        if(!desired.torchEquipped)this.stowTorch();this.torchOwned=desired.torchOwned===true;
        if(desired.owned&&!this.owned){if(!await this.attachTest(true,epoch))return false;}
        if(this.disposed||epoch!==this.replicaEpoch)return false;
        if(!desired.owned)this.clearTest(true);else this.placeSword(desired.equipped);
        if(desired.torchEquipped&&!this.torchEquipped&&!await this.attachTorch(true,epoch))return false;
        if(this.replicaState===desired)return this.matchesReplica(desired);
      }
      return false;
    })();
    this.replicaTask=task.catch(error=>{this.retryAt=Date.now()+2000;throw error;}).finally(()=>{this.replicaTask=null;});
    return this.replicaTask;
  }
  setEquipped(enabled){
    if(enabled&&(this.torchEquipped||this.torchBusy))return false;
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
  grantSelected(){return this.selectedId==='torch'?this.grantTorch():this.grantTest();}
  removeSelected(){return this.selectedId==='torch'?this.removeTorch():this.clearTest();}
  equipSelected(){const s=this.snapshot(),item=s.catalog.find(x=>x.id===s.selectedId);if(!inventoryActions(item,s).equip)return false;return item.id==='torch'?this.setTorchEquipped(!item.equipped):this.setEquipped(!item.equipped);}
  torchCanEquip(){return !!this.fireFixtures&&!this.equipped&&!this.combat?.actors.get('eragon')?.equipment&&!this.torchBusy&&!this.disposed;}
  grantTorch(){if(!this.fireFixtures||!this.canManage()||this.torchBusy||this.torchOwned||this.disposed)return false;if(this.networkAction)return this.command('grant','torch');this.torchOwned=true;return true;}
  setTorchEquipped(enabled){if(!this.torchOwned||this.disposed||!this.canManage()||this.torchBusy||(enabled&&!this.torchCanEquip()))return false;if(this.networkAction)return this.command(enabled?'equip':'stow','torch');return enabled?this.attachTorch():this.stowTorch();}
  removeTorch(){if(!this.canManage()||this.torchBusy||this.disposed)return false;if(this.networkAction)return this.command('remove','torch');this.clearTorch();return true;}
  async attachTorch(replica=false,epoch=this.replicaEpoch){
    if(!this.fireFixtures||this.disposed||!this.torchOwned||this.torchBusy||(!replica&&!this.torchCanEquip()))return false;
    if(this.torchEquipped)return true;
    const hand=this.uniqueBone('WeaponR');if(!hand)throw Error('Rig sem âncora WeaponR para a tocha');
    const T=this.THREE,parent=this.eragon.root,token=++this.torchEpoch;this.torchBusy=true;
    let placed=null;
    try{
      // Use the existing approved portable model and light marker, not a new light or mesh.
      let grip=null;const target=new T.Vector3(),world=new T.Vector3(),q=new T.Quaternion(),offset=new T.Vector3();
      const follow=root=>{if(!grip||!root.parent)return undefined;hand.getWorldPosition(target);root.quaternion.copy(parent.getWorldQuaternion(q).invert());root.position.copy(parent.worldToLocal(world.copy(target))).sub(offset.copy(grip).applyQuaternion(root.quaternion));root.updateWorldMatrix(true,true);return this.getRoomId(parent.position);};
      placed=await this.fireFixtures.placePortable({id:this.torchId,parent,position:[0,0,0],roomId:this.getRoomId(parent.position),follow,audioProfile:'wood-fire'});
      if(!placed)return false;
      if(this.disposed||token!==this.torchEpoch||(replica?epoch!==this.replicaEpoch:!this.canManage()||!!this.combat?.actors.get('eragon')?.equipment||this.equipped)){this.fireFixtures.unregister(this.torchId);placed.root.removeFromParent();return false;}
      grip=new T.Vector3(...placed.grip);follow(placed.root);this.torch=placed;this.torchEquipped=true;return true;
    }catch(e){if(placed){this.fireFixtures.unregister(this.torchId);placed.root.removeFromParent();}throw e;}finally{this.torchBusy=false;}
  }
  stowTorch(){this.torchEpoch++;if(this.torch){this.fireFixtures.unregister(this.torchId);this.torch.root.removeFromParent();this.torch=null;}this.torchEquipped=false;return true;}
  clearTorch(){this.stowTorch();this.torchOwned=false;}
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
  snapshot(){return {owned:this.owned,equipped:this.equipped,busy:!!(this.busy||this.commandPending||this.torchBusy),torchAvailable:!!this.fireFixtures,torchCanEquip:this.torchCanEquip(),torchOwned:this.torchOwned,torchEquipped:this.torchEquipped,online:!!this.networkAction,manageable:!this.disposed&&this.eragon.loaded&&this.canManage(),selectedId:this.selectedId,mode:"test-only",catalog:riderCatalogue(this),items:[...(this.owned?[{id:'zarroc',name:'Zar’roc',equipped:this.equipped}]:[]),...(this.torchOwned?[{id:'torch',name:'Tocha acesa',equipped:this.torchEquipped}]:[])]};}
  releaseMeshes(){const geo=new Set(),mat=new Set();for(const root of [this.sword,this.scabbard])root?.traverse(n=>{if(n.isMesh){geo.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material])mat.add(m);}});for(const g of geo)g?.dispose();for(const m of mat)m?.dispose();this.sword=null;this.scabbard=null;}
  dispose(){this.disposed=true;this.clearTorch();this.clearTest(true);this.releaseMeshes();}
}
