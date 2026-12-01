// Bind only explicitly declared, existing locality objects. No new geometry.
import {ObjectReservations} from "../npc/object-actions.mjs?v=transport-pilot-v1";
export function bindSceneEquipment({THREE,city,combat,interactions,npcs,notify=()=>{},active=()=>true}){
  const reservations=npcs?.objectReservations||new ObjectReservations(),entries=[];
  function uniqueBone(root,name){
    const found=[];root.traverse(n=>{if(n.isBone&&n.name===name)found.push(n);});
    return found.length===1?found[0]:null;
  }
  function grip(a){return uniqueBone(a.root,"WeaponR");}
  for(const def of city.combatItems||[]){
    const obj=def.object3D,parent=obj?.parent;
    if(!def.id||!parent||!def.pickup||!Array.isArray(def.gripRotation)||def.gripRotation.length!==3||!def.gripRotation.every(Number.isFinite))continue;
    const original={position:obj.position.clone(),quaternion:obj.quaternion.clone(),scale:obj.scale.clone()};
    const restore=()=>{
      parent.add(obj);obj.position.copy(original.position);obj.quaternion.copy(original.quaternion);obj.scale.copy(original.scale);obj.updateWorldMatrix(true,true);
    };
    const getWorld=()=>obj.getWorldPosition(new THREE.Vector3());
    const proxy={get position(){return getWorld();}};
    const available=()=>obj.parent===parent&&obj.visible;
    const ok=combat.registerItem(def.id,{root:proxy,profile:def.profile,pickup:def.pickup,available,
      canTake:a=>active()&&!!grip(a)&&(!reservations.owners.has(def.id)||reservations.owns(def.id,a.id)),
      onReserve:a=>reservations.reserve(def.id,a.id),
      onRelease:a=>reservations.release(def.id,a.id),
      onTake:a=>{
        const bone=grip(a),hand=uniqueBone(a.root,"RightHand");
        if(!bone||!hand||!available()||!reservations.owns(def.id,a.id))return false;
        const p=getWorld(),b=bone.getWorldPosition(new THREE.Vector3()),h=hand.getWorldPosition(new THREE.Vector3());
        // Refuse to snap a remote tool into the hand. This is a contact tolerance, not IK.
        if(p.distanceTo(h)>.30||p.distanceTo(b)>.34){
          if(a.kind==="player")notify("Não alcançou o cabo. Aproxime-se e tente novamente.");
          return false;
        }
        bone.attach(obj);obj.position.set(0,0,0);obj.rotation.set(...def.gripRotation);obj.updateWorldMatrix(true,true);
        if(a.kind==="player")notify("Ferramenta equipada · teste.");
        return true;
      },
      onDrop:a=>{restore();if(a.kind==="player")notify("Ferramenta devolvida ao suporte.");return true;}
    });
    if(!ok)continue;
    const item=combat.items.get(def.id);
    const unregister=interactions.registerTarget({id:def.id,action:"take",label:def.label,shortLabel:"PEGAR",prompt:"Pegar ferramenta · E",
      getPosition:()=>obj,maxDistance:Math.hypot(def.pickup.distance,def.pickup.maxHeight)+.05,
      priority:2,isAvailable:()=>active()&&combat.canTakeItem(combat.actors.get("eragon"),item),
      onInteract:()=>active()&&combat.take("eragon",def.id)},"combat-equipment");
    entries.push({def,obj,parent,item,restore,unregister});
  }
  return {snapshot:()=>entries.map(e=>({id:e.def.id,owner:e.item.owner,reservedBy:e.item.reservedBy,sharedReservation:reservations.owners.get(e.def.id)||null})),dispose(){
    for(const e of entries){const id=e.item.owner||e.item.reservedBy;if(id){const a=combat.actors.get(id);combat.cancelPickup(a);if(a?.equipment===e.item)a.equipment=null;reservations.release(e.def.id,id);}e.restore();e.unregister();combat.items.delete(e.def.id);}
    entries.length=0;
  }};
}
