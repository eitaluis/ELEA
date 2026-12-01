// Reuse locality-owned geometry; provisional grip calibration only.
const aliases=new Set(["rhand","handr","righthand","righthandbone","mixamorigrighthand","wristr","rwrist","rightwrist"]);
export function findRightHand(root,exactName=null){
  const hits=[];
  root?.traverse?.(node=>{
    if(!node.isBone)return;
    const name=String(node.name||"").toLowerCase().replace(/[^a-z0-9]/g,"");
    if(exactName?node.name===exactName:aliases.has(name))hits.push(node);
  });
  return hits.length===1?hits[0]:null;
}
export function bindSceneEquipment({THREE,combat,interactions,city,notify=()=>{}}){
  const targets=[],restores=[],diagnostics=[];
  for(const def of city.combatItems||[]){
    const obj=def.object3D;
    if(!obj?.parent||!def.id||!def.profile)continue;
    const home={parent:obj.parent,position:obj.position.clone(),quaternion:obj.quaternion.clone(),scale:obj.scale.clone()};
    obj.updateWorldMatrix(true,false);
    const worldScale=obj.getWorldScale(new THREE.Vector3());
    const pos=new THREE.Vector3();
    const proxy={get position(){return obj.getWorldPosition(pos);}};
    const handFor=a=>findRightHand(a.root,a.rightHandBone||null);
    const restore=()=>{home.parent.add(obj);obj.position.copy(home.position);obj.quaternion.copy(home.quaternion);obj.scale.copy(home.scale);obj.updateWorldMatrix(true,true);};
    const ok=combat.registerItem(def.id,{
      root:proxy,profile:def.profile,pickup:def.pickup||null,canTake:a=>a.kind!=="dragon"&&!!handFor(a),
      onTake:a=>{
        const hand=handFor(a);if(!hand)return false;
        const scale=hand.getWorldScale(new THREE.Vector3());
        if([scale.x,scale.y,scale.z].some(x=>!Number.isFinite(x)||Math.abs(x)<1e-6))return false;
        hand.add(obj);obj.position.fromArray(def.gripOffset||[0,0,0]);
        obj.rotation.set(...(def.gripRotation||[0,0,0]));
        obj.scale.set(worldScale.x/scale.x,worldScale.y/scale.y,worldScale.z/scale.z);
        obj.updateWorldMatrix(true,true);
        if(a.kind==="player")notify("Equipado: "+def.label);return true;
      },
      onDrop:a=>{
        const p=a.root.position;let point=null;
        for(let n=0;n<8;n++){
          const angle=a.root.rotation.y+n*Math.PI/4;
          const x=p.x+Math.sin(angle)*.85,z=p.z+Math.cos(angle)*.85;
          if(combat.moveClear(a,x,z)){point=new THREE.Vector3(x,city.heightAt(x,z)+.45,z);break;}
        }
        if(def.pickup||!point)restore();
        else {home.parent.add(obj);home.parent.worldToLocal(point);obj.position.copy(point);obj.quaternion.copy(home.quaternion);obj.scale.copy(home.scale);obj.updateWorldMatrix(true,true);}
        if(a.kind==="player")notify(def.pickup?"Ferramenta devolvida ao suporte de teste.":"Objeto solto.");return true;
      }
    });
    if(!ok)continue;
    restores.push(restore);
    diagnostics.push({id:def.id,status:def.visualStatus||"unverified",playerHand:handFor(combat.actors.get("eragon"))?.name||null});
    targets.push({id:"take-"+def.id,action:"take",label:"Pegar "+def.label,shortLabel:"PEGAR",getPosition:()=>obj,maxDistance:def.pickup?.distance||1.8,
      isAvailable:()=>{const a=combat.actors.get("eragon"),item=combat.items.get(def.id);return combat.canTakeItem(a,item);},
      perform:()=>combat.take("eragon",def.id)});
  }
  interactions.replaceSource("combat-equipment",targets);
  return {snapshot:()=>diagnostics.map(d=>({...d,owner:combat.items.get(d.id)?.owner||null})),dispose(){interactions.unregisterSource("combat-equipment");for(const restore of restores)restore();}};
}
