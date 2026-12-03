// Engine-side action contract: no fake flame, no real-world ignition simulation.
// Region declares source/target and adapter supplies navigation, grip, contact, visual and audio events.
import {ObjectReservations} from "./object-actions.mjs";
export class FireLightingAction{
 constructor({actor,target,source,adapter,reservations=new ObjectReservations()}){Object.assign(this,{actor,target,source,adapter,reservations});this.state="idle";this.held=false;this.lit=false;}
 start(){const a=this.adapter;if(this.state!=="idle"||!a.ready(this.actor,this.source,this.target)||!this.reservations.reserve(this.target,this.actor))return false;this.state="approach-source";return true;}
 tick(dt){if(!Number.isFinite(dt)||dt<=0||["idle","done","cancelled"].includes(this.state))return this.state;
 const a=this.adapter;if(!this.reservations.owns(this.target,this.actor)||!a.valid(this.actor,this.source,this.target)){this.cancel("unavailable");return this.state;}
 if(this.state==="approach-source"||this.state==="approach-target"){const source=this.state==="approach-source";const s=a.approach(source?this.source:this.target,dt,this.held);if(s==="blocked"){this.cancel("blocked");return this.state;}if(s==="arrived"){this.state=source?"pickup":"ignite";if(!a.play(source?"take-fire":"light-fire"))this.cancel("missing-clip");}return this.state;}
 const event=a.contact(this.state,dt);
 if(event==="invalid"){this.cancel("missed-contact");return this.state;}
 if(event==="contact"){
 if(this.state==="pickup"&&!this.held){if(!a.grabLitSource(this.source)){this.cancel("missed-grip");return this.state;}this.held=true;}
 else if(this.state==="ignite"&&!this.lit){if(!this.held||!a.flameContact(this.source,this.target)||!a.ignite(this.target)){this.cancel("no-flame-contact");return this.state;}this.lit=true;}
 }
 if(event==="done"){if(this.state==="pickup"&&this.held){this.state="approach-target";}else if(this.state==="ignite"&&this.lit){a.returnSource(this.source);this.held=false;this.reservations.release(this.target,this.actor);this.state="done";a.resume?.();}else this.cancel("missing-contact");}
 return this.state;}
 cancel(reason){if(["idle","done","cancelled"].includes(this.state))return;try{if(this.held)this.adapter.returnSource(this.source);}finally{this.held=false;this.reservations.release(this.target,this.actor);this.state="cancelled";this.reason=reason;this.adapter.resume?.();}}
}
