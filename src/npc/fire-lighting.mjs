// Engine-side action contract: no fake flame, no real-world ignition simulation.
// Region declares source/target and adapter supplies navigation, grip, contact, visual and audio events.
import {ObjectReservations} from "./object-actions.mjs";
export class FireLightingAction{
 constructor({actor,target,source,adapter,reservations=new ObjectReservations()}){Object.assign(this,{actor,target,source,adapter,reservations});this.state="idle";this.held=false;this.lit=false;}
 start(){const a=this.adapter;if(this.state!=="idle"||this.source===this.target||!a.ready(this.actor,this.source,this.target)||!this.reservations.reserve(this.target,this.actor))return false;if(!this.reservations.reserve(this.source,this.actor)){this.reservations.release(this.target,this.actor);return false;}this.state="approach-source";return true;}
 tick(dt){if(!Number.isFinite(dt)||dt<=0||["idle","done","cancelled"].includes(this.state))return this.state;
 const a=this.adapter;if(!this.reservations.owns(this.target,this.actor)||!this.reservations.owns(this.source,this.actor)||!a.valid(this.actor,this.source,this.target)){this.cancel("unavailable");return this.state;}
 if(this.state==="approach-source"||this.state==="approach-target"){const source=this.state==="approach-source";const s=a.approach(source?this.source:this.target,dt,this.held);if(s==="blocked"){this.cancel("blocked");return this.state;}if(s==="arrived"){this.state=source?"pickup":"ignite";if(!a.play(source?"take-fire":"light-fire"))this.cancel("missing-clip");}return this.state;}
 if(this.state==="return-source"){
 const s=a.approach(this.source,dt,true);if(s==="blocked")this.cancel("return-blocked");
 else if(s==="arrived"){this.state="put-source";if(!a.play("put-fire"))this.cancel("missing-return-clip");}return this.state;
 }
 const event=a.contact(this.state,dt);
 if(event==="invalid"){this.cancel("missed-contact");return this.state;}
 if(event==="contact"){
 if(this.state==="pickup"&&!this.held){if(!a.grabLitSource(this.source)){this.cancel("missed-grip");return this.state;}this.held=true;}
 else if(this.state==="ignite"&&!this.lit){if(!this.held||!a.flameContact(this.source,this.target)||!a.ignite(this.target)){this.cancel("no-flame-contact");return this.state;}this.lit=true;}
 else if(this.state==="put-source"&&this.held){if(a.returnSource(this.source)===false){this.cancel("missed-return-contact");return this.state;}this.held=false;}
 }
 if(event==="done"){if(this.state==="pickup"&&this.held){this.state="approach-target";}else if(this.state==="ignite"&&this.lit){this.state="return-source";}else if(this.state==="put-source"&&!this.held){this.reservations.release(this.target,this.actor);this.reservations.release(this.source,this.actor);this.state="done";a.resume?.();}else this.cancel("missing-contact");}
 return this.state;}
 cancel(reason){if(["idle","done","cancelled"].includes(this.state))return;try{if(this.held){if(this.adapter.abortCarry)this.adapter.abortCarry(this.source);else this.adapter.returnSource(this.source);}}finally{this.held=false;this.reservations.release(this.target,this.actor);this.reservations.release(this.source,this.actor);this.state="cancelled";this.reason=reason;this.adapter.resume?.();}}
}
