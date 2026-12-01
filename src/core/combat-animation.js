// Shared semantic animation bridge. Only verified, retargeted bone clips are accepted.
export const ACTION_NAMES=Object.freeze(["attack-unarmed","attack-armed","guard","dodge","hit","death"]);
export function actionState(actor,time){
  if(!actor)return null;
  if(actor.mode==="dead")return {key:"death",serial:"death",duration:null,hold:true};
  const a=actor.animation;
  if(a&&time<a.until)return a;
  if(actor.guarding)return {key:"guard",serial:"guard",duration:null,loop:true};
  return null;
}
export function validateClip(THREE,clip,root){
  if(!clip||!ACTION_NAMES.includes(clip.name)||!Number.isFinite(clip.duration)||clip.duration<=0||!clip.tracks?.length)return false;
  const names=new Map();
  root.traverse(node=>{if(node.isBone)names.set(node.name,(names.get(node.name)||0)+1);});
  const bound=new Set();
  for(const track of clip.tracks){
    // Movement stays authoritative in the collision system. Quaternion-only tracks.
    const match=/^([^.[\]]+)\.quaternion$/.exec(track.name);
    if(!match||names.get(match[1])!==1||bound.has(match[1])||track.getValueSize()!==4||!track.times.length||track.values.length!==4*track.times.length)return false;
    bound.add(match[1]);
    if(!Array.from(track.times).every((t,i)=>Number.isFinite(t)&&t>=0&&(i===0||t>track.times[i-1])&&t<=clip.duration+.001)||!Array.from(track.values).every(Number.isFinite))return false;
    for(let i=0;i<track.values.length;i+=4){const n=Math.hypot(...track.values.slice(i,i+4));if(Math.abs(n-1)>.02)return false;}
  }
  return true;
}
export class CombatAnimationDriver {
  constructor(THREE,owner,root){
    this.T=THREE;this.owner=owner;this.root=root;this.clips=new Map();this.active=null;this.serial=null;this.missing=new Set();
  }
  install(clips=[]){
    for(const clip of clips){
      if(!validateClip(this.T,clip,this.root)||this.clips.has(clip.name))continue;
      this.clips.set(clip.name,this.owner.mixer.clipAction(clip));
    }
    return [...this.clips.keys()];
  }
  sync(actor,time){
    const state=actionState(actor,time), next=state&&this.clips.get(state.key);
    if(state&&!next)this.missing.add(state.key);
    if(!next){
      if(this.active){this.active.stop();this.active=null;this.serial=null;this.owner.activeAction=null;}
      return false;
    }
    if(this.active===next&&this.serial===state.serial)return true;
    if(this.active)this.active.stop();
    if(this.owner.activeAction){this.owner.activeAction.stop();this.owner.activeAction=null;}
    next.reset();next.enabled=true;
    next.setLoop(state.loop?this.T.LoopRepeat:this.T.LoopOnce,state.loop?Infinity:1);
    next.clampWhenFinished=!!state.hold||!state.loop;
    next.setEffectiveWeight(1);
    const duration=next.getClip().duration;
    next.setEffectiveTimeScale(state.duration?duration/state.duration:1);
    next.play();this.active=next;this.serial=state.serial;return true;
  }
  snapshot(){return {installed:[...this.clips.keys()],missing:[...this.missing],playing:this.active?.getClip().name||null};}
}
// Empty catalog is deliberate until exact rig mapping and source binaries are checked.
// Files contain AnimationClip.toJSON output, not a second humanoid model.
export async function loadCombatClips(THREE,url){
  if(!url)return [];
  try{
    const r=await fetch(url);if(!r.ok)throw Error("HTTP "+r.status);
    const payload=await r.json();if(!Array.isArray(payload.clips))throw Error("Invalid clip bundle");
    return payload.clips.map(c=>THREE.AnimationClip.parse(c));
  }catch(error){console.warn("ELEA: combat clips unavailable",url,error);return [];}
  }
