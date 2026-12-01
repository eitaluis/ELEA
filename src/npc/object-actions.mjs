// Shared NPC transport state machine; real scene objects and navigation supplied by adapters.
export const transportClips=Object.freeze({pick:"Pick up (ground)",hold:"Carry idle",walk:"Carry walk",put:"Put down / drop (ground)"});
export class ObjectReservations{
 constructor(){this.owners=new Map();}
 reserve(id,actor){if(!id||!actor||this.owners.has(id))return false;this.owners.set(id,actor);return true;}
 owns(id,actor){return this.owners.get(id)===actor;}
 release(id,actor){if(!this.owns(id,actor))return false;this.owners.delete(id);return true;}
}
export class TransportAction{
 constructor({actorId,objectId,destination,adapter,reservations,clips}){Object.assign(this,{actorId,objectId,destination,adapter,reservations,clips});this.state="idle";this.attached=false;this.eventDone=false;}
 start(){if(this.state!=="idle"||!Object.values(transportClips).every(n=>Number.isFinite(this.clips[n])&&this.clips[n]>0))return false;if(!this.adapter.available(this.objectId)||!this.reservations.reserve(this.objectId,this.actorId))return false;this.state="approach";return true;}
 begin(state,clip,loop=false){this.state=state;this.eventDone=false;if(this.adapter.play(clip,loop)===false){this.cancel("missing-clip");return false;}return true;}
 tick(dt){
  if(!Number.isFinite(dt)||dt<=0||["idle","done","cancelled"].includes(this.state))return this.state;
  const a=this.adapter,C=transportClips;
  if(!this.reservations.owns(this.objectId,this.actorId)||!a.available(this.objectId)){this.cancel("object-unavailable");return this.state;}
  if(this.state==="approach"){const status=a.approach(this.objectId,dt);if(status==="blocked")this.cancel("blocked");else if(status==="arrived")this.begin("pickup",C.pick);return this.state;}
  if(this.state==="carry"){
   const status=a.moveTo(this.destination,dt);
   if(status==="blocked")this.cancel("blocked");
   else if(status==="arrived"){if(!a.canDeposit(this.destination,this.objectId))this.cancel("destination-unavailable");else this.begin("putdown",C.put);}
   else{const next=status==="moving"?C.walk:C.hold;if(this.carryClip!==next){if(a.play(next,true)===false)this.cancel("missing-clip");else this.carryClip=next;}}
   return this.state;
  }
  // Adapter uses clamped one-shot mixer time and updated bone transforms.
  const pick=this.state==="pickup",clip=pick?C.pick:C.put,duration=this.clips[clip],t=a.clipTime(clip);
  if(!Number.isFinite(t)||t<0){this.cancel("invalid-clip-clock");return this.state;}
  if(!this.eventDone&&t>=duration*(pick?1.5/3.4:1.6/3.4)){
   if(pick){if(!a.grab(this.objectId)){this.cancel("missed-grip");return this.state;}this.attached=true;}
   else{if(!a.deposit(this.objectId,this.destination)){this.cancel("missed-release");return this.state;}this.attached=false;}
   this.eventDone=true;
  }
  if(t>=duration-1e-4){
   if(!this.eventDone)this.cancel("missing-contact");
   else if(pick){if(this.begin("carry",C.hold,true))this.carryClip=C.hold;}
   else{this.reservations.release(this.objectId,this.actorId);this.state="done";a.finish?.();}
  }
  return this.state;
 }
 cancel(reason="cancelled"){if(["done","cancelled","idle"].includes(this.state))return;try{if(this.attached)this.adapter.abortCarry(this.objectId);}finally{this.attached=false;this.reservations.release(this.objectId,this.actorId);this.state="cancelled";this.reason=reason;this.adapter.finish?.();}}
}
