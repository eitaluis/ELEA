// Exact Carter idle, walk, two sprint clips, jump and landing, baked to Eragon.
// Only visual motion is transferred. Ground and air displacement belong to EragonActor.
const PACK_URL = new URL("../../assets/animations/locomotion/eragon-carter-v2.json", import.meta.url);
export const NAMES = ["carter-idle","carter-walk","carter-run","carter-run-armed","carter-jump","carter-land"];
const required = ["Hips","Spine","Head","LeftUpLeg","LeftLeg","LeftFoot","RightUpLeg","RightLeg","RightFoot","LeftArm","RightArm"];
const HIPS = "@hips";
const allowedBone = /^(?:Hips|Spine[12]?|Neck|Head|(?:Left|Right)(?:Shoulder|Arm|ForeArm|Hand(?:(?:Thumb|Index|Middle|Ring|Pinky)[1-4])?|UpLeg|Leg|Foot|ToeBase|Toe_End))$/;

function shortValues(s){
  const v=Uint8Array.from(atob(s), c=>c.charCodeAt(0));
  if(v.length%2)throw Error("Invalid locomotion data");
  const d=new DataView(v.buffer);
  return Array.from({length:v.length/2},(_,i)=>d.getInt16(i*2,true));
}
export function decodeCarterGround(THREE,model,data,restHips){
  if(data.version!==2||!Array.isArray(data.clips)||data.clips.length!==NAMES.length)throw Error("Not a Carter ground pack");
  const bones=new Map();
  model.traverse(node=>{
    if(node.isBone)bones.set(node.name,bones.has(node.name)?null:node);
  });
  const names = new Set();
  return data.clips.map(({name,t,tracks})=>{
    if(!NAMES.includes(name)||names.has(name)||!Array.isArray(t)||t.length<2||t.length>120||t[0]!==0||!t.every((x,i)=>Number.isFinite(x)&&x>=0&&x<=4&&(i===0||x>t[i-1]))||![...required,HIPS].every(n=>typeof tracks?.[n]==="string"))throw Error("Incomplete Carter ground clip");
    names.add(name);
    const clips=[];
    for(const [node,packed] of Object.entries(tracks)){
      if(node!==HIPS&&!allowedBone.test(node))throw Error("Carter ground contains a non-locomotion track");
      if(!bones.get(node===HIPS?"Hips":node))throw Error("Carter ground unbound bone "+node);
      const v=shortValues(packed);
      if(node===HIPS){
        if(v.length!==t.length||v.some(y=>Math.abs(y)>5500))throw Error("Invalid Carter hip samples");
        const p=restHips??bones.get("Hips").position;
        clips.push(new THREE.VectorKeyframeTrack("Hips.position",t,v.flatMap(y=>[p.x,p.y+y/10000,p.z])));
      }else{
        if(v.length!==4&&v.length!==4*t.length)throw Error("Invalid Carter rotation samples");
        for(let i=0;i<v.length;i+=4){
          const norm=Math.hypot(v[i],v[i+1],v[i+2],v[i+3]);
          if(norm<32750||norm>32785)throw Error("Non-unit Carter rotation");
          for(let k=0;k<4;k++)v[i+k]/=norm;
        }
        clips.push(new THREE.QuaternionKeyframeTrack(node+".quaternion",v.length===4?[0]:t,v));
      }
    }
    return new THREE.AnimationClip(name,t.at(-1),clips);
  });
}
export async function fetchCarterGround(){
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),6500);
  try{
    const r=await fetch(PACK_URL,{signal:controller.signal});
    if(!r.ok)throw Error("HTTP "+r.status);
    return await r.json();
  }finally{clearTimeout(timeout);}
}

export function stepCarterGround(previous,{grounded,rising,blocked,speed,sprint,dt}){
  if(blocked)return {air:false,landing:0,name:null};
  if(!grounded){
    const air=previous.air||rising;
    return {air,landing:0,name:air?"carter-jump":null};
  }
  const landing=previous.air?1.266667:Math.max(0,previous.landing-dt);
  if(landing>0&&(speed<=.1||landing>1.086667))return {air:false,landing,name:"carter-land"};
  return {air:false,landing:0,name:speed>.1?(sprint?"carter-run":"carter-walk"):null};
}


// Match Carter's Ara idle/walk/run solver, without replacing the shared
// mixer or touching displacement, combat actions or Saphira's riding pose.
const clamp01=x=>Math.max(0,Math.min(1,x));
export const analogSprintBlend=forward=>clamp01(((Number(forward)||0)-.70)/.30);
export function carterGaitFrame(previous,speed,dt,height,walkDuration,runDuration){
  const scale=height/1.78,walkSpeed=1.5*scale,runSpeed=3.7*scale;
  const target=Math.max(0,speed||0);
  let smooth=previous+(target-previous)*(1-Math.exp(-dt/.18));
  if(Math.abs(smooth-target)<.001)smooth=target;
  const moving=clamp01(smooth/(walkSpeed*.5)),running=clamp01((smooth-walkSpeed)/(runSpeed-walkSpeed));
  const walkStride=walkSpeed*walkDuration,runStride=runSpeed*runDuration;
  const stride=walkStride+(runStride-walkStride)*running;
  const cycles=Math.max(smooth,walkSpeed*.45)/stride;
  return {smooth,weights:[1-moving,moving*(1-running),moving*running],rates:[1,cycles*walkDuration,cycles*runDuration]};
}
export class CarterGait {
  constructor(actions){
    this.actions=actions;
    this.active=[];
    this.smooth=0;
  }
  release(retain=null){
    for(const a of this.active)if(a!==retain)a.stop();
    this.active=[];
    this.smooth=0;
  }
  update(dt,speed,height,armed,previous){
    const next=['carter-idle','carter-walk',armed?'carter-run-armed':'carter-run'].map(key=>this.actions.get(key));
    const [,walk,run]=next;
    if(!this.active.length){
      if(previous&&!next.includes(previous))previous.fadeOut(.13);
      for(const a of next)a.reset().setEffectiveWeight(0).play();
    }else if(this.active[2]!==run){
      this.active[2].stop();
      run.reset().setEffectiveWeight(0).play();
    }
    this.active=next;
    const wd=walk.getClip().duration,rd=run.getClip().duration;
    const frame=carterGaitFrame(this.smooth,speed,dt,height,wd,rd);
    this.smooth=frame.smooth;
    run.time=walk.time/wd*rd;
    next.forEach((a,i)=>a.setEffectiveWeight(frame.weights[i]).setEffectiveTimeScale(frame.rates[i]));
    return next[frame.weights.indexOf(Math.max(...frame.weights))];
  }
}
