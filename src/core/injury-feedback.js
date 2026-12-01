// Technical injury feedback candidate. The native locomotion clips are not replaced.
export function injuryProfile(ratio){
  const health=Number.isFinite(ratio)?Math.max(0,Math.min(1,ratio)):1;
  const severity=Math.max(0,(.75-health)/.75);
  return {health,severity,dead:health===0,speed:health===0?0:1-.45*severity,
    cadence:1-.45*severity,jump:1-.25*severity,bend:severity,edge:.52*severity};
}
export function injuryCue(previous,ratio,pulse,dt,reducedMotion=false){
  const p=injuryProfile(ratio);
  const hit=Number.isFinite(previous)?Math.max(0,previous-p.health):0;
  const decay=Math.max(0,pulse||0)*Math.exp(-Math.max(0,Math.min(.1,Number(dt)||0))*5);
  const next=reducedMotion?0:Math.min(.55,Math.max(decay,hit*1.5));
  return {pulse:next,opacity:Math.min(.65,p.edge+next)};
}
// Procedural upper-body preview, layered only over original grounded locomotion.
// Restore the exact mixer pose before each update; never accumulate bone rotation.
export class InjuryPose{
  constructor(T,model){
    this.T=T;this.model=model;this.entries=[];this.amount=0;
    const weights={Spine:.10,Spine1:.10,Spine2:.09,Neck:.06};
    for(const [name,angle] of Object.entries(weights)){
      const found=[];model.traverse(n=>{if(n.isBone&&n.name===name)found.push(n);});
      if(found.length===1&&found[0].parent)this.entries.push({bone:found[0],angle,base:new T.Quaternion()});
    }
    // Fail closed on an incomplete or ambiguous skeleton. No guess based on bone count.
    if(this.entries.length!==Object.keys(weights).length)this.entries=[];
    this.axis=new T.Vector3();this.qModel=new T.Quaternion();this.qParent=new T.Quaternion();this.offset=new T.Quaternion();this.applied=false;
  }
  clear(){
    if(this.applied){for(const e of this.entries)e.bone.quaternion.copy(e.base);this.applied=false;}
  }
  apply(target,dt){
    this.clear();
    this.amount+=(Math.max(0,Math.min(1,target))-this.amount)*(1-Math.exp(-7*Math.max(0,dt)));
    if(this.amount<.0001||!this.entries.length)return;
    this.model.getWorldQuaternion(this.qModel);
    for(const e of this.entries){
      e.base.copy(e.bone.quaternion);
      e.bone.parent.getWorldQuaternion(this.qParent);
      // The Ara mesh faces +Z. Rotate around the visual model's right axis,
      // expressed in the parent bone frame, preserving the existing gait/feet.
      this.axis.set(1,0,0).applyQuaternion(this.qModel).applyQuaternion(this.qParent.invert()).normalize();
      this.offset.setFromAxisAngle(this.axis,e.angle*this.amount);
      e.bone.quaternion.premultiply(this.offset).normalize();
      e.bone.updateWorldMatrix(true,false);
    }
    this.applied=true;
  }
  reset(){this.clear();this.amount=0;}
}
