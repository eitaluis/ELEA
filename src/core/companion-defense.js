// Technical behavior for the existing neutral proxy, not a dragon animation or final visual asset.
// The shared CombatSystem owns health, attacks and timing; CompanionRecall alone owns travel.
export class CompanionDefense {
  constructor({combat,recall,active=()=>true,notify=()=>{}}){
    Object.assign(this,{combat,recall,active,notify});
    this.state="idle";this.targetId=null;this.incident=0;this.warned=false;this.warnedAt=-Infinity;
    this.nextRequest=0;this.bites=0;this.suspended=false;
    const dragon=combat.actors.get("saphira");
    if(dragon){
      dragon.externalDefense=true;
      dragon.canAttack=()=>this.canBite(this.target());
      dragon.canResolveAttack=target=>this.canBite(target,true);
    }
  }
  target(){return this.combat.actors.get(this.targetId);}
  actors(){return [this.combat.actors.get("eragon"),this.combat.actors.get("saphira")];}
  hostile(target){
    const [player]=this.actors(),c=this.combat;
    if(!c.alive(player)||!c.targetable(target)||target.kind!=="npc")return false;
    const hit=player.lastAggression;
    if(!hit||hit.id!==target.id||c.time-hit.at>14||c.distance(player,target)>18)return false;
    return target.target==="eragon"&&(target.mode==="fight"||(target.mode==="stagger"&&target.resumeMode==="fight"));
  }
  grounded(dragon){
    const p=dragon.root.position,y=this.recall?.heightAt(p.x,p.z);
    return Number.isFinite(y)&&Math.abs(p.y-y)<.2&&!this.recall.inProgress();
  }
  canBite(target,resolving=false){
    const [player,dragon]=this.actors(),c=this.combat;
    if(!this.active()||c.ended||!this.recall||this.recall.temporaryProxy===false||!c.alive(dragon)||!this.hostile(target)||target.id!==this.targetId||!this.warned||c.time-this.warnedAt<.8||(!resolving&&this.bites>=1)||!this.grounded(dragon))return false;
    return c.distance(player,dragon)<=13&&c.distance(dragon,target)<=c.profile(dragon).reach+target.radius&&c.clear(dragon,target);
  }
  stop(reason="idle"){
    const [,dragon]=this.actors();
    if(dragon){dragon.pending=null;if(dragon.mode==="defend"){dragon.mode="routine";dragon.target=null;}}
    this.targetId=null;this.warned=false;this.bites=0;this.state=reason;
    // Do not reset or snap an in-flight recall when the threat ends.
  }
  update(){
    const c=this.combat,[player,dragon]=this.actors();
    if(!this.active()){this.suspended=true;return;}
    if(c.ended||!this.recall||!c.alive(player)||!c.alive(dragon)){this.stop();return;}
    this.suspended=false;
    const hit=player.lastAggression,target=hit&&c.actors.get(hit.id);
    if(!this.hostile(target)){if(this.targetId)this.stop("resolved");return;}
    if(hit.serial!==this.incident||this.targetId!==target.id){
      if(this.targetId!==target.id){this.stop();this.warnedAt=-Infinity;}
      this.incident=hit.serial;this.targetId=target.id;
    }
    dragon.mode="defend";dragon.target=target.id;dragon.until=c.time+15;
    const approach=this.recall.temporaryProxy===false?this.recall.nearDistance+8:13;
    if(!this.grounded(dragon)||c.distance(player,dragon)>approach){
      this.state="approach";
      if(!this.recall.inProgress()&&c.time>=this.nextRequest){
        this.nextRequest=c.time+3;this.recall.request();
      }
      return;
    }
    // No pursuit into houses, no warning through a wall and no collateral attacks.
    if(c.distance(dragon,target)>(this.recall.temporaryProxy===false?approach+12:12)||!c.clear(dragon,target)){this.state="standby";return;}
    if(!this.warned){
      this.warned=true;this.warnedAt=c.time;this.state="warning";
      c.emit("companion-warning",dragon,target);this.notify("Saphira tenta afastar o agressor.");
      const fear=.55+(1-c.health(target)/target.max)*.8;
      if(target.courage<=fear+.28){
        target.pending=null;target.queuedAttack=null;c.cancelPickup(target);
        target.mode="flee";target.resumeMode="flee";target.target=dragon.id;target.until=c.time+8;
        this.stop("deterred");return;
      }
    }
    if(this.canBite(target)&&c.requestAttack(dragon.id,target.id)){
      this.bites++;this.state="defending";
    }else if(this.state!=="defending")this.state="standby";
  }
  reset(){this.stop();this.incident=this.actors()[0]?.lastAggression?.serial||0;const player=this.actors()[0];if(player)player.lastAggression=null;this.nextRequest=0;}
  snapshot(){return {state:this.state,target:this.targetId,warned:this.warned,bites:this.bites,suspended:this.suspended,temporaryProxy:this.recall?.temporaryProxy!==false};}
}
