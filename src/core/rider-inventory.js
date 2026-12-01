import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const asset=name=>new URL("../../assets/weapons/"+name+".glb?v=zarroc-hud-20261201a",import.meta.url).href;
export class RiderInventory {
  constructor({THREE,eragon}){Object.assign(this,{THREE,eragon});this.owned=false;this.equipped=false;this.busy=false;this.disposed=false;this.sword=null;this.scabbard=null;this.mount=null;}
  uniqueBone(name){const found=[];this.eragon.root.traverse(n=>{if(n.isBone&&n.name===name)found.push(n);});return found.length===1?found[0]:null;}
  async grantTest(){
    if(this.disposed||this.busy||this.owned||!this.eragon.loaded)return false;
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
      this.hand=hand;this.hips=hips;
      this.mount=new this.THREE.Group();this.mount.name="Zarroc · hip attachment candidate";
      hips.add(this.mount);this.mount.position.set(.22,-.04,0);
      this.mount.rotation.set(.24,0,Math.PI-.18);
      this.mount.add(this.scabbard);this.scabbard.position.set(0,0,0);
      this.owned=true;this.placeSword(false);return true;
    }finally{this.busy=false;}
  }
  bindCombat(combat){
    this.combat=combat;
    return combat.registerOwned("eragon","zarroc",{root:this.eragon.root,profile:{damage:34,reach:2.05,windup:.60,recovery:.933},onTake:()=>this.placeSword(true),onDrop:()=>this.placeSword(false)});
  }
  setEquipped(enabled){
    if(!this.owned||this.disposed||!this.sword)return false;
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
  clearTest(force=false){if(!force&&this.equipped&&!this.setEquipped(false))return false;this.sword?.removeFromParent();this.scabbard?.removeFromParent();this.mount?.removeFromParent();this.mount=null;this.owned=false;this.equipped=false;return true;}
  snapshot(){return {owned:this.owned,equipped:this.equipped,busy:this.busy,mode:"test-only",items:this.owned?[{id:"zarroc",name:"Zar’roc",equipped:this.equipped}]:[]};}
  releaseMeshes(){const geo=new Set(),mat=new Set();for(const root of [this.sword,this.scabbard])root?.traverse(n=>{if(n.isMesh){geo.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material])mat.add(m);}});for(const g of geo)g?.dispose();for(const m of mat)m?.dispose();this.sword=null;this.scabbard=null;}
  dispose(){this.disposed=true;this.clearTest(true);this.releaseMeshes();}
}
