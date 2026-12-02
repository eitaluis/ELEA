// Global reactive combat simulation. No final visual assets; timings are provisional gameplay calibration.
export class CombatSystem {
  constructor({vitals, colliders=[], notify=()=>{}, rng=Math.random}={}) {
    this.vitals=vitals; this.colliders=colliders; this.notify=notify; this.rng=rng;
    this.actors=new Map(); this.items=new Map(); this.time=0; this.events=[]; this.ended=false;
  }
  register(id, config) {
    if(this.actors.has(id)) throw Error("duplicate combat actor "+id);
    const a={id, kind:"npc", health:100, max:100, courage:.45, allies:[], radius:.34, mode:"routine", until:0, cooldown:0, target:null, pending:null, equipment:null, ...config};
    a.memory=new Map();
    this.actors.set(id,a); return a;
  }
  health(a) { return a.kind==="npc"||a.kind==="animal"?(a.life?.health??a.health):this.vitals.snapshot()[a.id+"Health"].current; }
  alive(a) {return !!a && this.health(a)>0 && a.mode!=="dead"&&!a.life?.dead&&!a.life?.consumed;}
  targetable(a){return this.alive(a)&&a.canBeTarget?.()!==false;}
  injuryFactor(a){const ratio=this.health(a)/(a.life?.maxHealth||a.max||100);return ratio<.35?.48:ratio<.7?.77:1;}
  // Seconds of active simulation, not wall-clock time. No permanent hostility or disk persistence.
  memoryStrength(a,id){
    const m=a?.memory.get(id);if(!m)return 0;
    const age=Math.max(0,this.time-m.at);
    if(age>=180)return 0;
    return m.score*Math.min(1,(180-age)/150);
  }
  remember(a,source,points){
    if(a?.kind!=="npc"||!source||source===a||!Number.isFinite(points)||points<=0)return;
    a.memory.set(source.id,{score:Math.min(100,this.memoryStrength(a,source.id)+points),at:this.time});
  }
  memorySnapshot(){
    return {version:2,at:this.time,actors:Object.fromEntries([...this.actors.values()].filter(a=>a.kind==="npc").map(a=>[a.id,Object.fromEntries([...a.memory].filter(([id])=>this.memoryStrength(a,id)>0).map(([id,m])=>[id,{score:m.score,at:m.at}]))]))};
  }
  restoreMemory(data){
    // Session checkpoints only. Reject old numeric-only permanent memory format.
    if(data?.version!==2||!Number.isFinite(data.at)||data.at<0||data.at>this.time||!data.actors||typeof data.actors!=="object"||Array.isArray(data.actors))return false;
    const staged=[];
    for(const a of this.actors.values()){
      if(a.kind!=="npc")continue;
      const entries=data.actors[a.id]??{};
      if(!entries||typeof entries!=="object"||Array.isArray(entries))return false;
      const next=new Map();
      for(const [id,m] of Object.entries(entries)){
        if(!this.actors.has(id)||id===a.id||!m||!Number.isFinite(m.score)||m.score<=0||m.score>100||!Number.isFinite(m.at)||m.at<0||m.at>data.at)return false;
        if(this.time-m.at<180)next.set(id,{score:m.score,at:m.at});
      }
      staged.push([a,next]);
    }
    for(const [a,m] of staged)a.memory=m;
    return true;
  }
  position(a){return a.root.position;}
  distance(a,b){const p=this.position(a),q=this.position(b);return Math.hypot(p.x-q.x,p.z-q.z);}
  clear(a,b){
    const p=this.position(a),q=this.position(b);
    if(Math.abs(p.y-q.y)>2.4 || this.reachCheck?.(p,q)===false) return false;
    for(const box of this.colliders){
      if(!box || box.active===false)continue;
      let lo=0,hi=1;
      for(const [axis,min,max] of [["x",box.minX,box.maxX],["z",box.minZ,box.maxZ]]){
        const d=q[axis]-p[axis];
        if(Math.abs(d)<1e-8){if(p[axis]<=min||p[axis]>=max){lo=2;break;}continue;}
        const x=(min-p[axis])/d,y=(max-p[axis])/d;
        lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));
      }
      if(lo<=hi&&hi>.02&&lo<.98)return false;
    }
    return true;
  }
  face(a,b){const p=this.position(a),q=this.position(b);a.root.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)+(a.forwardYawOffset||0);}
  profile(a){if(a.kind==="dragon")return {reach:3.3,damage:32,windup:.45,recovery:1.25};if(a.equipment){const p=a.equipment.profile;return a.hasClip?.("attack-armed")?{...p,windup:.60,recovery:.933}:p;}return a.hasClip?.("attack-unarmed")?{reach:1.55,damage:12,windup:.30,recovery:.567}:{reach:1.55,damage:12,windup:.22,recovery:.72};}
  registerItem(id,{root,profile,available=()=>true,canTake=()=>true,onTake=()=>{},onDrop=()=>{},onReserve=()=>true,onRelease=()=>{},pickup=null}){
    if(!root||!profile||!(profile.damage>0)||!(profile.reach>0)||!(profile.windup>=.1)||!(profile.recovery>=.2)||this.items.has(id))return false;
    if(pickup&&(![pickup.distance,pickup.minHeight,pickup.maxHeight,pickup.contact,pickup.duration].every(Number.isFinite)||pickup.distance<=0||pickup.distance>1.8||pickup.minHeight>pickup.maxHeight||pickup.contact<=0||pickup.contact>=pickup.duration))return false;
    this.items.set(id,{id,root,profile,available,canTake,onTake,onDrop,onReserve,onRelease,pickup,owner:null,reservedBy:null});return true;
  }
  // Carried items are private inventory, never world pickups.
  equipOwned(id,itemId){
    const a=this.actors.get(id),item=this.items.get(itemId);
    if(this.ended||!this.alive(a)||!item||item.owner||item.carriedBy!==id||a.equipment||a.pending||a.motion||this.animationLocked(a)||a.canAttack?.()===false)return false;
    if(item.onTake(a)===false)return false;
    a.equipment=item;item.owner=id;a.lastPunch=null;a.queuedAttack=null;return true;
  }
  registerOwned(id,itemId,definition){
    if(!this.actors.has(id)||!this.registerItem(itemId,{...definition,available:()=>false}))return false;
    this.items.get(itemId).carriedBy=id;return true;
  }
  canTakeItem(a,item,contact=false){
    if(this.ended||!this.alive(a)||!item||item.carriedBy||item.owner||(item.reservedBy&&item.reservedBy!==a.id)||a.equipment||a.pending||a.motion||a.kind==="dragon"||a.kind==="animal"||a.guarding||a.canAttack?.()===false||a.mode==="stagger"||!item.available()||!item.canTake(a)||!this.clear(a,item))return false;
    if(!contact&&(a.pickupAction||(a.hasClip?.(a.animation?.key)&&this.animationLocked(a))))return false;
    if(!item.pickup)return this.distance(a,item)<=1.8;
    const p=this.position(a),q=this.position(item),h=q.y-p.y;
    return a.hasClip?.("pickup")===true&&this.distance(a,item)<=item.pickup.distance&&h>=item.pickup.minHeight&&h<=item.pickup.maxHeight;
  }
  finishTake(a,item){
    if(item.onTake(a)===false)return false;
    item.owner=a.id;a.equipment=item;a.lastPunch=null;a.queuedAttack=null;return true;
  }
  take(id,itemId){
    const a=this.actors.get(id),item=this.items.get(itemId);
    if(!this.canTakeItem(a,item))return false;
    if(!item.pickup)return this.finishTake(a,item);
    const p=item.pickup;if(item.onReserve(a)===false)return false;this.face(a,item);item.reservedBy=a.id;
    a.pickupAction={itemId,at:this.time+p.contact};a.lastPunch=null;a.queuedAttack=null;
    this.animate(a,"pickup",p.duration);a.onMotion?.("pickup");this.emit("pickup-start",a,null,{item:itemId});return true;
  }
  cancelPickup(a,clearAnimation=true){
    if(!a?.pickupAction)return;
    const item=this.items.get(a.pickupAction.itemId);
    if(item?.reservedBy===a.id){item.reservedBy=null;if(item.owner!==a.id)item.onRelease(a); }
    a.pickupAction=null;if(clearAnimation&&a.animation?.key==="pickup")a.animation=null;
  }
  advancePickup(a){
    if(!a.pickupAction||this.time<a.pickupAction.at)return;
    const item=this.items.get(a.pickupAction.itemId);
    const ok=item?.reservedBy===a.id&&this.canTakeItem(a,item,true)&&this.finishTake(a,item);
    if(ok)this.emit("pickup",a,null,{item:item.id});
    this.cancelPickup(a,!ok);
  }
  drop(id){const a=this.actors.get(id),item=a?.equipment;if(!item)return false;if(this.alive(a)&&(a.pending||a.motion||((item.carriedBy||a.hasClip?.(a.animation?.key))&&this.animationLocked(a))))return false;if(item.onDrop(a)===false)return false;item.owner=null;item.onRelease(a);a.equipment=null;a.lastPunch=null;a.queuedAttack=null;return true;}
  // Small collision-tested displacements, not teleports. The same rules apply to all humanoids.
  displaced(a){return !!a?.motion;}
  moveClear(a,x,z){
    const p=this.position(a),r=a.radius||.34;
    if(this.walkableCheck?.(a,x,z)===false)return false;
    if(this.bounds&&(x<this.bounds[0]+r||x>this.bounds[2]-r||z<this.bounds[1]+r||z>this.bounds[3]-r))return false;
    for(const b of this.colliders){
      if(!b||b.active===false)continue;
      const dx=Math.max(b.minX-x,0,x-b.maxX),dz=Math.max(b.minZ-z,0,z-b.maxZ);
      if(dx*dx+dz*dz<r*r)return false;
    }
    for(const other of this.actors.values()){
      if(other===a||!this.targetable(other)||Math.abs(other.root.position.y-p.y)>1.4)continue;
      const q=this.position(other),min=r+(other.radius||.34);
      const before=Math.hypot(p.x-q.x,p.z-q.z),after=Math.hypot(x-q.x,z-q.z);
      if(after<min&&after<before)return false;
    }
    return true;
  }
  animate(a,key,duration){
    a.animation={key,serial:(a.animationSerial=(a.animationSerial||0)+1),duration,until:this.time+duration};
  }
  animationLocked(a){return !!(a?.animation&&this.time<a.animation.until&&["dodge","hit","attack-armed","attack-unarmed","attack-cross","attack-hook","pickup","block-armed"].includes(a.animation.key));}
  requestDodge(id,dx,dz){
    const a=this.actors.get(id),length=Math.hypot(dx,dz);
    if(this.ended||!this.alive(a)||a.kind==="dragon"||a.kind==="animal"||a.pending||a.motion||this.animationLocked(a)||a.mode==="stagger"||this.time<(a.dodgeAt||0)||a.canAttack?.()===false||!Number.isFinite(length)||length<.01)return false;
    const roll=a.hasClip?.("dodge")===true;
    a.guarding=false;a.queuedAttack=null;a.lastPunch=null;a.dodgeAt=this.time+(roll?1.65:1.15);
    if(roll)a.root.rotation.y=Math.atan2(-dx,-dz);
    a.motion={kind:"dodge",dx:dx/length,dz:dz/length,remaining:roll?.65:.28,speed:roll?2.24:5.2};
    this.animate(a,"dodge",roll?1.467:.28);a.onMotion?.("dodge");this.emit("dodge",a);return true;
  }
  knockback(a,source,amount){
    if(!source||a.kind==="dragon"||!this.alive(a)||amount<3)return;
    const p=this.position(a),q=this.position(source),dx=p.x-q.x,dz=p.z-q.z,len=Math.hypot(dx,dz);
    if(len<.01)return;
    a.motion={kind:"hit",dx:dx/len,dz:dz/len,remaining:.14,speed:Math.min(2.8,amount*.12)};
    a.onMotion?.("hit");
  }
  advanceMotion(a,dt){
    const m=a.motion;if(!m)return;
    const p=this.position(a),duration=Math.min(dt,m.remaining),distance=m.speed*duration;
    const steps=Math.max(1,Math.ceil(distance/.09));
    for(let i=0;i<steps;i++){
      const x=p.x+m.dx*distance/steps,z=p.z+m.dz*distance/steps;
      if(!this.moveClear(a,x,z)){a.motion=null;return;}
      p.x=x;p.z=z;
      if(a.heightAt)p.y=a.heightAt(x,z)+(a.groundOffset||0);
    }
    m.remaining-=duration;if(m.remaining<=1e-6)a.motion=null;
  }
  setGuard(id,enabled){
    const a=this.actors.get(id);if(!this.alive(a))return false;
    if(enabled)a.queuedAttack=null;
    a.guarding=Boolean(enabled)&&a.canAttack?.()!==false&&!a.pending&&!a.motion&&!this.animationLocked(a)&&a.mode!=="stagger"&&!this.ended;return a.guarding;
  }
  // Single buffered attack, only late in the current swing. No input-spam multiplication.
  playerAttack(yaw){
    const a=this.actors.get("eragon");
    if(this.ended||!this.alive(a)||!Number.isFinite(yaw)||a.guarding||a.motion||a.canAttack?.()===false)return false;
    if(this.animationLocked(a)){
      if(!a.equipment&&a.animation.key.startsWith("attack-")&&a.animation.until-this.time<=.35&&!a.queuedAttack){
        a.queuedAttack={yaw,expires:this.time+.55};return true;
      }
      return false;
    }
    if(a.pending||this.time<a.cooldown)return false;
    a.root.rotation.y=yaw;
    return this.requestAttack(a.id);
  }
  requestAttack(id,targetId=null){
    const a=this.actors.get(id), target=this.actors.get(targetId);
    if(this.ended||!this.alive(a)||a.kind==="animal"||a.pending||a.motion||a.guarding||this.animationLocked(a)||this.time<a.cooldown||a.canAttack?.()===false||a.mode==="stagger")return false;
    if(targetId&&(!this.targetable(target)||target===a||(a.kind==="dragon"&&target.kind==="player")||(a.kind==="player"&&target.kind==="dragon")))return false;
    let profile=this.profile(a);
    let key=a.equipment?"attack-armed":"attack-unarmed";
    if(a.kind!=="dragon"&&!a.equipment&&a.hasClip?.("attack-unarmed")&&a.hasClip?.("attack-cross")&&a.hasClip?.("attack-hook")){
      const previous=a.lastPunch;
      const index=previous&&this.time-previous.end<=.55?(previous.index+1)%3:0;
      key=["attack-unarmed","attack-cross","attack-hook"][index];
      if(index===1)profile={...profile,damage:13,windup:.30,recovery:.70};
      if(index===2)profile={...profile,damage:16,windup:.27,recovery:.48};
      a.lastPunch={index,end:this.time+profile.windup+profile.recovery};
    }else a.lastPunch=null;
    if(target)this.face(a,target);
    a.pending={targetId,at:this.time+profile.windup,profile,yaw:a.root.rotation.y};
    a.cooldown=this.time+profile.windup+profile.recovery;
    if(a.kind!=="dragon")this.animate(a,key,profile.windup+profile.recovery);
    a.onAttack?.();this.emit("attack",a,target,{clip:a.kind==="dragon"?null:key});return true;
  }
  inArc(a,b,reach,yaw=a.root.rotation.y){
    yaw-=a.forwardYawOffset||0;
    const p=this.position(a),q=this.position(b),dx=q.x-p.x,dz=q.z-p.z,dist=Math.hypot(dx,dz);
    return dist<=reach+(b.radius||0)&&this.clear(a,b)&&(dist<.05||(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/dist>=.45);
  }
  emit(type,a,b,extra={}){
    const e={type,source:a?.id||null,target:b?.id||null,time:this.time,...extra};this.events.push(e);if(this.events.length>80)this.events.shift();
  }
  threat(a,source,direct=false){
    if(!this.targetable(a)||a===source||!this.targetable(source))return;
    if(a.kind==="player"||a.kind==="animal")return;
    if(a.kind==="dragon"){a.target=source.id;a.mode="defend";a.until=this.time+45;return;}
    const fear=(source.kind==="dragon"?.55:0)+(1-this.health(a)/a.max)*.8;
    const brave=a.courage>fear+.28;
    a.target=source.id;a.mode=brave?"fight":"flee";a.until=this.time+(direct?14:8);
    if(brave&&!a.equipment)for(const item of this.items.values()){if(!item.pickup&&this.take(a.id,item.id))break;}
  }
  witnesses(source,victim){
    for(const a of this.actors.values()){
      if(a===source||a===victim||!this.targetable(a)||a.kind==="player"||a.kind==="animal"||this.distance(a,victim)>12||!this.clear(a,victim))continue;
      if(a.mode==="fight"||a.mode==="flee"||a.mode==="stagger")continue;
      if(a.kind==="dragon"&&victim.kind!=="player")continue;
      if(a.kind==="npc"&&(a.allies.includes(source.id)||source.kind==="npc"&&victim.kind==="dragon"))continue;
      this.remember(a,source,8);
      if(a.kind==="dragon"||a.allies.includes(victim.id)||a.courage>.75)this.threat(a,source);
      else {a.target=source.id;a.mode="flee";a.until=this.time+8;}
    }
  }
  damage(targetId,amount,sourceId=null){
    const a=this.actors.get(targetId),source=this.actors.get(sourceId);
    if(this.ended||!this.targetable(a)||!Number.isFinite(amount)||amount<=0)return 0;
    if(a.kind==="animal"){
      const dealt=a.applyDamage?.(amount,sourceId,source?.root.position)||0;
      if(dealt>0){this.emit("hit",source,a,{amount:dealt});if(!this.alive(a)){a.mode="dead";this.emit("death",source,a);}}
      return dealt;
    }
    if(a.kind==="dragon")amount*=.55;
    const blocked=!!(a.guarding&&source&&this.inArc(a,source,3.8));
    if(blocked){amount*=.35;this.emit("guard",source,a);}
    const applied=a.kind==="npc"?Math.min(this.health(a),amount):this.vitals.damage(a.id,amount,sourceId);
    if(a.kind==="npc"){a.health=this.health(a)-applied;if(a.life){a.life.health=a.health;if(a.health<=0){a.life.dead=true;a.life.deathSource=sourceId;}}}
    if(applied<=0)return 0;
    // Only a real, successful NPC hit on Eragon can start automatic companion intervention.
    if(a.kind==="player"&&source?.kind==="npc"&&source!==a){
      a.lastAggression={id:source.id,at:this.time,serial:(a.lastAggression?.serial||0)+1};
    }
    this.remember(a,source,Math.max(18,applied));
    this.cancelPickup(a);a.pending=null;a.queuedAttack=null;a.lastPunch=null;
    if(a.kind!=="dragon")this.animate(a,blocked&&a.equipment&&a.hasClip?.("block-armed")?"block-armed":"hit",blocked&&a.equipment&&a.hasClip?.("block-armed")?1.233:.38);a.onHit?.(applied,source);this.emit("hit",source,a,{amount:applied});
    if(this.health(a)<=0){
      a.mode="dead";a.animation=null;a.guarding=false;a.motion=null;a.target=null;this.drop(a.id);a.onDeath?.();this.emit("death",source,a);
      if(a.kind!=="npc"){this.ended=true;this.notify(a.name+" caiu. Recarregue para reiniciar o teste.");}
    }else if(source&&source!==a){
      this.threat(a,source,true);
      if(!a.guarding&&a.canMove?.()!==false)this.knockback(a,source,applied);
      if(a.kind==="npc"){a.resumeMode=a.mode;a.mode="stagger";a.untilHit=this.time+.38;}
    }
    if(source){
      this.witnesses(source,a);
      // The Rider bond is not limited to the witness perception radius.
      if(a.kind==="player" && source.kind==="npc" && this.alive(a)) {
        const companion=this.actors.get("saphira");
        if(this.alive(companion)) this.threat(companion,source,true);
      }
    }
    return applied;
  }
  roar(id){
    const a=this.actors.get(id);
    if(this.ended||!this.alive(a)||a.kind!=="dragon"||a.canAttack?.()===false||this.time<(a.roarAt||0))return false;
    a.roarAt=this.time+4;this.emit("roar",a);
    for(const b of this.actors.values())if(b.kind==="npc"&&this.alive(b)&&this.distance(a,b)<13&&this.clear(a,b))this.threat(b,a);
    return true;
  }
  social(id,targetId){
    if(this.ended)return false;
    const a=this.actors.get(id),b=this.actors.get(targetId);
    if(!this.targetable(a)||!this.targetable(b)||a===b||b.kind!=="npc"||b.mode!=="routine"||this.animationLocked(a)||this.animationLocked(b)||this.distance(a,b)>2.4||!this.clear(a,b))return false;
    if(this.memoryStrength(b,a.id)>=15||this.memoryStrength(a,b.id)>=15){if(a.kind==="player")this.notify(b.name+" prefere manter distância.");this.emit("refuse-greeting",a,b);return false;}
    b.mode="social";b.target=a.id;b.until=this.time+3;this.face(b,a);
    if(a.kind==="npc"&&a.mode==="routine"){a.mode="social";a.target=b.id;a.until=b.until;this.face(a,b);}
    this.emit("social",a,b);if(a.kind==="player")this.notify(b.name+" cumprimenta Eragon.");return true;
  }
  step(dt){
    if(this.ended)return;
    this.time+=Math.max(0,Math.min(.1,dt||0));
    for(const a of this.actors.values())for(const [id,m] of a.memory)if(this.time-m.at>=180)a.memory.delete(id);
    for(const a of this.actors.values()){
      if(this.ended)break;
      if(a.kind==="animal")continue;
      if(!this.alive(a)){this.cancelPickup(a);if(a.mode!=="dead"){a.mode="dead";this.drop(a.id);a.onDeath?.();if(a.kind!=="npc")this.ended=true;}continue;}
      this.advanceMotion(a,Math.max(0,Math.min(.1,dt||0)));
      this.advancePickup(a);
      if(a.pending&&a.pending.at<=this.time){
        const {targetId,profile,yaw}=a.pending;a.pending=null;
        const options=targetId?[this.actors.get(targetId)]:[...this.actors.values()].filter(b=>b!==a&&!(a.kind==="dragon"&&b.kind==="player")&&!(a.kind==="player"&&b.kind==="dragon"));
        const b=options.filter(b=>this.targetable(b)&&b!==a&&this.inArc(a,b,profile.reach,yaw)).sort((x,y)=>this.distance(a,x)-this.distance(a,y))[0];
        if(b&&a.canResolveAttack?.(b)!==false)this.damage(b.id,a.kind==="dragon"&&b.kind==="animal"?55:profile.damage,a.id);else this.emit("miss",a);
      }
      if(a.queuedAttack){
        if(this.time>a.queuedAttack.expires||a.guarding||a.motion||!this.alive(a))a.queuedAttack=null;
        else if(!this.animationLocked(a)&&!a.pending&&this.time>=a.cooldown){const q=a.queuedAttack;a.queuedAttack=null;this.playerAttack(q.yaw);}
      }
      if(a.mode==="stagger"&&this.time>=a.untilHit)a.mode=a.resumeMode||"routine";
      if(a.kind!=="player"&&!["routine","dead","stagger"].includes(a.mode)){
        const target=this.actors.get(a.target);
        if(this.time>=a.until||!this.alive(target)){a.mode="routine";a.target=null;a.pending=null;}
      }
      if(a.kind==="dragon"&&a.mode==="defend"&&!a.externalDefense){
        const b=this.actors.get(a.target);if(this.alive(b)&&this.distance(a,b)<=this.profile(a).reach+b.radius&&this.clear(a,b))this.requestAttack(a.id,b.id);
      }
    }
    if(this.time>=(this.nextSocial||0)){
      this.nextSocial=this.time+5;
      const idle=[...this.actors.values()].filter(a=>a.kind==="npc"&&a.mode==="routine"&&this.targetable(a)&&a.isIdle?.());
      for(const a of idle){const b=idle.find(b=>a!==b&&b.mode==="routine"&&this.distance(a,b)<2.2&&this.clear(a,b));if(b&&this.rng()<.45){this.social(a.id,b.id);break;}}
    }
  }
  npcIntent(id){
    const a=this.actors.get(id);
    if(!a||a.kind!=="npc")return null;
    if(a.motion)return {mode:a.motion.kind,dx:0,dz:0};
    if(this.animationLocked(a))return {mode:a.animation.key,dx:0,dz:0};
    if(a.mode==="routine")return null;
    if(["dead","stagger","social"].includes(a.mode)||a.pending)return {mode:a.mode==="fight"?"attack":a.mode,dx:0,dz:0};
    const b=this.actors.get(a.target);if(!this.targetable(b)){a.mode="routine";a.target=null;return null;}
    const p=this.position(a),q=this.position(b),d=this.distance(a,b)||.001;
    if(a.mode==="fight"){
      if(!a.equipment)for(const item of this.items.values()){if(item.pickup&&this.take(id,item.id))return {mode:"pickup",dx:0,dz:0};}
      const reach=this.profile(a).reach+b.radius;
      if(d<=reach&&this.clear(a,b)){this.face(a,b);this.requestAttack(id,b.id);return {mode:"fight",dx:0,dz:0};}
      return {mode:"fight",dx:(q.x-p.x)/d,dz:(q.z-p.z)/d,speed:2.5*this.injuryFactor(a)};
    }
    if(a.mode==="flee")return {mode:"flee",dx:(p.x-q.x)/d,dz:(p.z-q.z)/d,speed:3.4*this.injuryFactor(a)};
    return null;
  }
  snapshot(){return {time:this.time,ended:this.ended,actors:[...this.actors.values()].map(a=>({id:a.id,health:this.health(a),max:a.max,mode:a.mode,motion:a.motion?.kind||null,guarding:!!a.guarding,target:a.target,equipment:a.equipment?.id||null,memory:Object.fromEntries([...a.memory.keys()].map(id=>[id,this.memoryStrength(a,id)]))})),events:this.events.slice()};}
}
