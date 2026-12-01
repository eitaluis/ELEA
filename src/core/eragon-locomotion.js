// Quaternius CC0; Carter-source sprint/jump/landing, new walk from same library.
const URL_BUNDLE=new URL("../../assets/animations/locomotion/eragon.json.gz?v=carter-locomotion-20261201a",import.meta.url).href;
const EXPECTED=new Set(["CarterWalk","CarterRun","CarterJump","CarterAir","CarterLand"]);
export async function loadEragonLocomotion(THREE,root){
  try{
    const r=await fetch(URL_BUNDLE);if(!r.ok)throw Error("HTTP "+r.status);
    const bytes=new Uint8Array(await r.arrayBuffer());
    const payload=bytes[0]===31&&bytes[1]===139
      ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json()
      : JSON.parse(new TextDecoder().decode(bytes));
    const bones=new Map();root.traverse(n=>{if(n.isBone)bones.set(n.name,(bones.get(n.name)||0)+1);});
    const clips=payload.clips.map(c=>THREE.AnimationClip.parse(c));
    if(clips.length!==5||new Set(clips.map(c=>c.name)).size!==5)throw Error("Incomplete locomotion pack");
    for(const clip of clips){
      if(!EXPECTED.has(clip.name)||!(clip.duration>0)||!clip.tracks.length)throw Error("Invalid locomotion clip");
      const tracks=new Set();
      for(const t of clip.tracks){
        const m=/^([^.[\]]+)\.(quaternion|position)$/.exec(t.name);
        if(!m||bones.get(m[1])!==1||tracks.has(t.name)||(m[2]==="position"&&m[1]!=="Hips")||!Array.from(t.values).every(Number.isFinite)||!Array.from(t.times).every((v,i)=>Number.isFinite(v)&&(i===0||v>t.times[i-1])))throw Error("Unbound locomotion track "+t.name);
        tracks.add(t.name);
      }
    }
    return clips;
  }catch(e){console.warn("ELEA: Carter locomotion fallback to embedded GLB clips",e);return [];}
}
export function locomotionState({grounded,airTime,landTime,speed,sprint,pose}){
  if(pose)return "Idle";
  if(!grounded)return airTime<.34?"CarterJump":"CarterAir";
  if(landTime>0)return "CarterLand";
  return speed>.1?(sprint?"CarterRun":"CarterWalk"):"Idle";
}
