// Reversible living-idle candidate for the H12 rig. Retains the exact ground pose at the base.
// All angles use the GLB's verified world-aligned bind basis; no per-frame rig scaling.
const TAU=2*Math.PI,DURATION=16,KEYS=81,RAD=Math.PI/180;
const targets=Object.freeze({Neck1:[.45,.25,.10],Neck2:[.55,.35,.12],Neck3:[.65,.5,.15],Neck4:[.8,.7,.2],Neck5:[.9,.9,.25],Neck6:[1.05,1.1,.3],Neck7:[1.2,1.3,.35],Head1:[2.2,4.4,1.1],Tail3:[.12,.6,0],Tail5:[.17,.8,0],Tail7:[.22,1.1,0],Tail9:[.25,1.35,0],Tail11:[.3,1.5,0],Tail13:[.35,1.7,0],Tail15:[.4,1.9,0]});
export function idleAngles(name,t){
 const a=targets[name];if(!a)return null;
 const phase=TAU*t/DURATION,tail=name.startsWith("Tail"),n=Number(name.match(/\d+$/)?.[0])||1;
 const breath=Math.sin(phase*3),look=Math.sin(phase)+.22*Math.sin(phase*2);
 return [a[0]*(tail?Math.sin(phase*2-n*.24):.76*breath+.24*Math.sin(phase))*RAD,a[1]*(tail?Math.sin(phase*2-n*.25):look)*RAD,a[2]*Math.sin(phase*2)*RAD];
}
export function breathAt(t){return .5-.5*Math.cos(TAU*t*3/DURATION);}
const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
export function chestOffset(x,y,z,torso){
 const w=smooth(.2,.8,torso)*smooth(3.8,5.1,y)*(1-smooth(7.6,8.6,y))*smooth(-5,-3.5,z)*(1-smooth(1.6,3.4,z));
 return [.023*x*w,.035*w*(y-6.3),0];
}
export function buildLivingIdle(THREE,source,visual){
 if(!source?.tracks?.length||!visual)return null;
 // Only accept a static base: do not replace a genuine future performance clip.
 for(const t of source.tracks){const size=t.getValueSize();for(let i=size;i<t.values.length;i++)if(Math.abs(t.values[i]-t.values[i%size])>1e-5)return null;}
 const times=Float32Array.from({length:KEYS},(_,i)=>i*DURATION/(KEYS-1)),tracks=[],animated=new Set();
 const makeTrack=(name,base,trackName)=>{
  const values=[],euler=new THREE.Euler(),delta=new THREE.Quaternion(),q=new THREE.Quaternion();
  for(const t of times){const a=idleAngles(name,t);euler.set(a[0],a[1],a[2],"XYZ");delta.setFromEuler(euler);q.copy(base).multiply(delta).normalize();values.push(q.x,q.y,q.z,q.w);}
  tracks.push(new THREE.QuaternionKeyframeTrack(trackName,times,values));animated.add(name);
 };
 for(const track of source.tracks){
  const i=track.name.lastIndexOf("."),name=track.name.slice(0,i),kind=track.name.slice(i+1);
  if(kind==="quaternion"&&targets[name]&&track.values.length>=4)makeTrack(name,new THREE.Quaternion().fromArray(track.values),track.name);
  else{const v=Array.from(track.values.slice(0,track.getValueSize())),copy=track.clone();copy.times=Float32Array.of(0,DURATION);copy.values=Float32Array.from([...v,...v]);tracks.push(copy);}
 }
 for(const name of Object.keys(targets)){
  if(animated.has(name))continue;
  const bone=visual.getObjectByName(name);if(!bone?.isBone)continue;
  makeTrack(name,bone.quaternion.clone(),name+".quaternion");
 }
 if(!animated.has("Head1")||animated.size<8)return null;
 // Chest surface only, using actual bind-space position and spine weights. Feet, wing and head stay unchanged.
 visual.traverse(mesh=>{
  const g=mesh.geometry,p=g?.attributes.position,si=g?.attributes.skinIndex,sw=g?.attributes.skinWeight;
  if(!mesh.isSkinnedMesh||!mesh.name||!p||!si||!sw||g.morphAttributes.position?.length)return;
  const names=mesh.skeleton.bones.map(b=>b.name),d=new Float32Array(p.count*3);let affected=0;
  for(let i=0;i<p.count;i++){
   let torso=0;for(let j=0;j<4;j++){const id=si.array[i*4+j],w=sw.array[i*4+j];if(/^Spine[123]$/.test(names[id]||""))torso+=w;}
   const a=chestOffset(p.getX(i),p.getY(i),p.getZ(i),torso);
   d.set(a,i*3);if(Math.hypot(...a)>1e-6)affected++;
  }
  if(affected<10)return;
  g.morphAttributes.position=[new THREE.Float32BufferAttribute(d,3)];g.morphTargetsRelative=true;mesh.updateMorphTargets();
  tracks.push(new THREE.NumberKeyframeTrack(mesh.name+".morphTargetInfluences[0]",times,Array.from(times,breathAt)));
 });
 const clip=new THREE.AnimationClip("Ground_Living_Idle_H12_Candidate",DURATION,tracks);return clip.validate()?clip:null;
}
