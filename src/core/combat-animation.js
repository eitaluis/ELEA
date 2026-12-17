// Shared semantic animation bridge. Only verified, retargeted bone clips are accepted.
export const ACTION_NAMES=Object.freeze(["attack-unarmed","attack-armed","attack-cross","attack-hook","block-armed","social","guard","dodge","hit","death","pickup","armed-idle","work-harvest","work-plant","owner-counter-give"]);
export function actionState(actor,time,routine=null){
  if(!actor)return routine;
  if(actor.mode==="dead")return {key:"death",serial:"death",duration:null,hold:true};
  const a=actor.animation;
  if(a&&time<a.until)return a;
  if(actor.mode==="social")return {key:"social",serial:"social",duration:null,loop:true};
  if(actor.guarding)return {key:"guard",serial:"guard",duration:null,loop:true};
  return routine;
}
export function validateClip(THREE,clip,root){
  if(!clip||!ACTION_NAMES.includes(clip.name)||!Number.isFinite(clip.duration)||clip.duration<=0||!clip.tracks?.length)return false;
  const names=new Map(),nodes=new Map();
  root.traverse(node=>{if(node.isBone){names.set(node.name,(names.get(node.name)||0)+1);nodes.set(node.name,node);}});
  const bound=new Set();
  for(const track of clip.tracks){
    const match=/^([^.[\]]+)\.(quaternion|position)$/.exec(track.name);
    if(!match||names.get(match[1])!==1||bound.has(track.name))return false;
    const vertical=match[2]==="position",size=vertical?3:4;
    if(vertical&&match[1]!=="Hips")return false;
    if(track.getValueSize()!==size||!track.times.length||track.values.length!==size*track.times.length)return false;
    bound.add(track.name);
    if(!Array.from(track.times).every((t,i)=>Number.isFinite(t)&&t>=0&&(i===0||t>track.times[i-1])&&t<=clip.duration+.001)||!Array.from(track.values).every(Number.isFinite))return false;
    if(vertical){
      const p=nodes.get("Hips").position;
      if(!p)return false;
      // Only vertical pelvis movement, no horizontal root motion or change to the bind coordinates.
      for(let i=0;i<track.values.length;i+=3)if(Math.abs(track.values[i]-p.x)>.0001||Math.abs(track.values[i+2]-p.z)>.0001||Math.abs(track.values[i+1]-p.y)>1.6)return false;
    }else for(let i=0;i<track.values.length;i+=4){const n=Math.hypot(...track.values.slice(i,i+4));if(Math.abs(n-1)>.02)return false;}
  }
  return true;
}
export class CombatAnimationDriver {
  constructor(THREE,owner,root){
    this.T=THREE;this.owner=owner;this.root=root;this.clips=new Map();this.active=null;this.serial=null;this.missing=new Set();
  }
  install(clips=[],replace=false){
    for(const clip of clips){
      if(!validateClip(this.T,clip,this.root)||(!replace&&this.clips.has(clip.name)))continue;
      this.clips.set(clip.name,this.owner.mixer.clipAction(clip));
    }
    return [...this.clips.keys()];
  }
  sync(actor,time,routine=null){
    const state=actionState(actor,time,routine), next=state&&this.clips.get(state.key);
    if(state&&!next)this.missing.add(state.key);
    if(!next){
      if(this.active){this.active.stop();this.active=null;this.serial=null;this.owner.activeAction=null;}
      return false;
    }
    if(this.active===next&&this.serial===state.serial)return true;
    if(this.active)this.active.stop();
    // A faded native action may still have residual weight; clear it before exclusive action.
    this.owner.mixer.stopAllAction();this.owner.activeAction=null;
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
// Gzip bundles contain only retargeted AnimationClip JSON, not a second model.
export async function loadCombatClips(THREE,url,{timeoutMs=12000}={}){
  if(!url)return [];
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    const r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error("HTTP "+r.status);
    const bytes=new Uint8Array(await r.arrayBuffer());
    let payload;
    if(bytes[0]===31&&bytes[1]===139){
      if(typeof DecompressionStream!=="function")throw Error("Gzip decompression unavailable");
      payload=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
    }else payload=JSON.parse(new TextDecoder().decode(bytes));
    if(!Array.isArray(payload.clips))throw Error("Invalid clip bundle");
    return payload.clips.map(c=>THREE.AnimationClip.parse(c));
  }catch(error){console.warn("ELEA: combat clips unavailable",url,error);return [];}
  finally{clearTimeout(timer);}
  }
