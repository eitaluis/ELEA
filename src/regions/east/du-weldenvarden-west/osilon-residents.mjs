// Quaternius CC0 ambient elf rig; shared geometry, cloth recolours independently.
export function osilonResidentClips(T,gltf){
 const idle=gltf.animations.find(a=>a.name==="Idle");
 if(!idle)return gltf.animations;
 const rig=gltf.scene;
 const generate=(name,duration,personality)=>{
  const tracks=idle.tracks.map(t=>{
   const m=/^(.+)\.quaternion$/.exec(t.name);
   if(!m)return t.clone();
   const suffix=m[1],bone=rig.getObjectByName(suffix),delta=personality(suffix);
   if(!bone||!delta)return t.clone();
   const phase=idle.duration*.36,original=t.createInterpolant().evaluate(phase),q=new T.Quaternion().fromArray(original),vals=[],times=[];
   for(let i=0;i<=24;i++){
    const u=i/24,out=delta(u),rot=new T.Quaternion().setFromEuler(new T.Euler(...out,'YXZ'));
    const posed=q.clone().multiply(rot);
    times.push(u*duration);vals.push(...posed.toArray());
   }
   return new T.QuaternionKeyframeTrack(t.name,times,vals);
  });
  return new T.AnimationClip(name,duration,tracks);
 };
 const pulse=(u)=>Math.sin(Math.PI*u)**2, rhythm=(u)=>Math.sin(2*Math.PI*u)*pulse(u);
 const watch=generate('Watch',3.75,n=>n==='Head'||n==='Neck'?u=>[.04*pulse(u),.28*rhythm(u),-.055*pulse(u)]:null);
 const inspect=generate('Inspect',3.8,n=>n==='Head'?u=>[.32*pulse(u),-.13*rhythm(u),.035*pulse(u)]:n==='Torso'?u=>[.18*pulse(u),0,.045*rhythm(u)]:n==='LowerArmR'?u=>[.20*pulse(u),.18*rhythm(u),0]:null);
 const greet=generate('Greet',2.65,n=>n==='Head'?u=>[.16*rhythm(u),0,.04*pulse(u)]:n==='UpperArmR'?u=>[.18*rhythm(u),.12*pulse(u),-.28*pulse(u)]:n==='LowerArmR'?u=>[.37*pulse(u),.2*rhythm(u),0]:null);
 return [...gltf.animations,watch,inspect,greet];
}
const palettes={
 'osilon-lira':[0x637c6d,0x465f4e,0xa98053],
 'osilon-taren':[0x40566d,0x283d48,0xa38467],
 'osilon-ienna':[0x96725e,0x6c4f4e,0xb49979],
 'osilon-vael':[0x736b74,0x504e58,0x98826a],
 'osilon-seren':[0x90985c,0x626243,0xb29055],
 'osilon-maelor':[0x668a89,0x3e6364,0xadb68f],
 'osilon-nera':[0x967654,0x654634,0xc6a071]
};
export function tintOsilonResident(visual,definition,disposeOnExit){
 const colors=palettes[definition.id];if(!colors)return;
 const slots={Clothes:0,Hat:1,Belt:2};
 visual.traverse(obj=>{if(!obj.isMesh)return;
  function tint(m){const slot=slots[m.name];if(slot===undefined)return m;const copy=m.clone();copy.color.setHex(colors[slot]);disposeOnExit.push(copy);return copy;}
  obj.material=Array.isArray(obj.material)?obj.material.map(tint):tint(obj.material);
 });
}
