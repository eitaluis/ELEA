// Offline candidate; the gameplay runtime must never consume this without contact/visual QA.
import fs from "node:fs";
import {createHash} from "node:crypto";
import {gunzipSync,gzipSync} from "node:zlib";
import * as T from "three";
import {rigSignatures,EXPECTED_RIGS} from "../src/core/rig-compatibility.js";
const sha=b=>createHash("sha256").update(b).digest("hex");
const reviewTargets=Object.freeze({
 "arya-a01":{rig:["cd0d46e5"],sha:"f74023da7b1ffc6f3af04ffd125fabbf350e54204ff7bf0f2ec232f8f120e93a"},
 "murtagh-m01":{rig:["2d9ea7eb"],sha:"41b53d0fc6a5edc919be251323a0fa29ec0d09e1b90c3ddc08c9784575669ddb"}
});
const review=process.env.ELEA_RIDER_REVIEW||null;
if(review!==null&&!Object.hasOwn(reviewTargets,review))throw Error("Unknown review target");
const target=review?"review/"+review+"/"+review+".glb":"assets/actors/eragon.glb";
const sourceDir="assets/animations/mount-source-v1/",out=review?"review/"+review+"/climb/":"assets/animations/mount-climb-ara-v1/";
const raw=fs.readFileSync(target),source=fs.readFileSync(sourceDir+"climb-source.json.gz"),sr=JSON.parse(fs.readFileSync(sourceDir+"report.json")),s=JSON.parse(gunzipSync(source));
if(review&&sha(raw)!==reviewTargets[review].sha)throw Error("Review target hash mismatch");
if(sha(source)!==sr.sha256||s.license!=="CC0-1.0")throw Error("Source integrity");
if(raw.readUInt32LE(0)!==0x46546c67||raw.readUInt32LE(4)!==2||raw.readUInt32LE(8)!==raw.length)throw Error("GLB invalid");
const chunks=new Map();for(let i=12;i<raw.length;){const n=raw.readUInt32LE(i),k=raw.readUInt32LE(i+4);i+=8;if(i+n>raw.length||chunks.has(k))throw Error("Invalid GLB chunks");chunks.set(k,raw.subarray(i,i+n));i+=n;}
const j=JSON.parse(chunks.get(0x4e4f534a)),bin=chunks.get(0x004e4942);
const sig=await rigSignatures(j,i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],p=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||64;if(a.type!=="MAT4"||a.componentType!==5126||a.sparse||v.buffer!==0||p+(a.count-1)*stride+64>bin.length)throw Error("Invalid bind accessor");return Array.from({length:a.count*16},(_,k)=>bin.readFloatLE(p+Math.floor(k/16)*stride+k%16*4));});
if(JSON.stringify(sig)!==JSON.stringify(review?reviewTargets[review].rig:EXPECTED_RIGS.eragon))throw Error("Target rig changed");
function rig(nodes){
 const root=new T.Group(),p=new Map(),b=nodes.map(n=>{const o=new T.Object3D();o.name=n.name||"";if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{o.position.fromArray(n.translation||[0,0,0]);o.quaternion.fromArray(n.rotation||[0,0,0,1]).normalize();o.scale.fromArray(n.scale||[1,1,1]);}return o;});
 nodes.forEach((n,i)=>(n.children||[]).forEach(c=>{if(!b[c]||p.has(c)||i===c)throw Error("Ambiguous hierarchy");p.set(c,i);}));
 for(let i=0;i<b.length;i++){let k=i,seen=new Set();while(p.has(k)){if(seen.has(k))throw Error("Cyclic hierarchy");seen.add(k);k=p.get(k);} }
 b.forEach((o,i)=>(p.has(i)?b[p.get(i)]:root).add(o));root.updateMatrixWorld(true);
 const rest=b.map(o=>({p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),w:o.getWorldQuaternion(new T.Quaternion()),v:o.getWorldPosition(new T.Vector3())}));
 const find=(names,allowed)=>{const hits=b.map((o,i)=>({o,i})).filter(({o,i})=>(!allowed||allowed.has(i))&&names.some(n=>n.toLowerCase()===o.name.toLowerCase()));if(hits.length!==1)throw Error("Missing/ambiguous "+names.join("/")+" found "+hits.map(h=>h.o.name));return hits[0].i;};
 const reset=()=>{b.forEach((o,i)=>{o.position.copy(rest[i].p);o.quaternion.copy(rest[i].q);o.scale.copy(rest[i].s);});root.updateMatrixWorld(true);};
 const depth=i=>{let n=0;while(p.has(i)){i=p.get(i);n++;}return n;};
 const ancestor=(a,c)=>{while(p.has(c)){c=p.get(c);if(a===c)return true;}return false;};
 return {root,b,p,rest,find,reset,depth,ancestor};
}
const from=rig(s.nodes),to=rig(j.nodes),allowed=new Set(j.skins.flatMap(s=>s.joints));
console.log("Source nodes:",from.b.map(b=>b.name).join(","));
console.log("Target joints:",[...allowed].map(i=>to.b[i].name).join(","));
const names={Hips:["pelvis","hips"],Spine:["spine_01","spine"],Spine1:["spine_02","spine1"],Spine2:["spine_03","spine2"],Neck:["neck_01","neck"],Head:["head"]};
for(const [side,k] of [["Left","l"],["Right","r"]])Object.assign(names,{[side+"Shoulder"]:["clavicle_"+k,side+"shoulder"],[side+"Arm"]:["upperarm_"+k,side+"arm"],[side+"ForeArm"]:["lowerarm_"+k,side+"forearm"],[side+"Hand"]:["hand_"+k,side+"hand"],[side+"UpLeg"]:["thigh_"+k,side+"upleg"],[side+"Leg"]:["calf_"+k,side+"leg"],[side+"Foot"]:["foot_"+k,side+"foot"]});
const map=new Map(Object.entries(names).map(([name,alias])=>[name,{a:from.find(alias),b:to.find([name],allowed)}]));
for(const chain of [["Hips","Spine","Spine1","Spine2","Neck","Head"],...["Left","Right"].flatMap(k=>[[k+"Shoulder",k+"Arm",k+"ForeArm",k+"Hand"],[k+"UpLeg",k+"Leg",k+"Foot"]])])for(let i=1;i<chain.length;i++){const a=map.get(chain[i-1]),b=map.get(chain[i]);if(!from.ancestor(a.a,b.a)||!to.ancestor(a.b,b.b))throw Error("Invalid chain "+chain.join("/"));}
function basis(r,k){const v=n=>r.rest[map.get(n)[k]].v,up=v("Head").clone().sub(v("Hips")).normalize(),right=v("RightArm").clone().sub(v("LeftArm"));right.addScaledVector(up,-right.dot(up)).normalize();const front=right.clone().cross(up).normalize();if([up,right,front].some(a=>a.length()<.99))throw Error("Degenerate anatomical basis");return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,front));}
const C=basis(to,"b").multiply(basis(from,"a").invert()).normalize(),Ci=C.clone().invert();
const clip=s.animations.find(c=>c.name==="ClimbUp_1m");if(!clip)throw Error("Missing approved clip");
for(const tr of clip.tracks){const n=tr.path==="rotation"?4:3;if(!from.b[tr.node]||!["rotation","translation","scale"].includes(tr.path)||!["STEP","LINEAR"].includes(tr.interpolation)||!tr.times.length||tr.values.length!==n*tr.times.length||!tr.values.every(Number.isFinite)||!tr.times.every((t,i)=>Number.isFinite(t)&&t>=0&&(!i||t>tr.times[i-1])))throw Error("Invalid source track "+tr.node);}
function sample(tr,t){let i=0;while(i+1<tr.times.length&&tr.times[i+1]<=t)i++;const j=Math.min(i+1,tr.times.length-1),u=i===j||tr.interpolation==="STEP"?0:T.MathUtils.clamp((t-tr.times[i])/(tr.times[j]-tr.times[i]),0,1);if(tr.path==="rotation")return new T.Quaternion().fromArray(tr.values,i*4).normalize().slerp(new T.Quaternion().fromArray(tr.values,j*4).normalize(),u).normalize();return new T.Vector3().fromArray(tr.values,i*3).lerp(new T.Vector3().fromArray(tr.values,j*3),u);}
const duration=Math.max(...clip.tracks.map(t=>t.times.at(-1))),frames=Math.round(duration*30)+1,times=Array.from({length:frames},(_,i)=>i*duration/(frames-1)),order=[...map].sort((a,b)=>to.depth(a[1].b)-to.depth(b[1].b)),curves=new Map(order.map(([n])=>[n,[]])),angles={},pelvis=[];
for(const t of times){
 from.reset();to.reset();for(const tr of clip.tracks){const o=from.b[tr.node],v=sample(tr,t);o[{rotation:"quaternion",translation:"position",scale:"scale"}[tr.path]].copy(v);}from.root.updateMatrixWorld(true);
 pelvis.push(from.b[map.get("Hips").a].getWorldPosition(new T.Vector3()).toArray());
 for(const [n,{a,b}] of order){const dst=to.b[b],delta=from.b[a].getWorldQuaternion(new T.Quaternion()).multiply(from.rest[a].w.clone().invert()),want=C.clone().multiply(delta).multiply(Ci).multiply(to.rest[b].w).normalize(),q=dst.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(want).normalize(),v=curves.get(n);if(!q.toArray().every(Number.isFinite))throw Error("Nonfinite target");if(v.length&&q.dot(new T.Quaternion().fromArray(v,v.length-4))<0)q.set(-q.x,-q.y,-q.z,-q.w);v.push(...q.toArray());dst.quaternion.copy(q);dst.updateWorldMatrix(true,true);angles[n]=Math.max(angles[n]||0,q.angleTo(to.rest[b].q)*180/Math.PI);if(dst.position.distanceTo(to.rest[b].p)>1e-8||dst.scale.distanceTo(to.rest[b].s)>1e-8)throw Error("Target proportions changed");}
}
const tracks=[...curves].map(([n,v])=>new T.QuaternionKeyframeTrack(n+".quaternion",times,v)),candidate=new T.AnimationClip("mount-climb-1m-candidate",duration,tracks);if(!candidate.validate()||tracks.length!==Object.keys(names).length)throw Error("Invalid result");
const bytes=gzipSync(Buffer.from(JSON.stringify({clips:[T.AnimationClip.toJSON(candidate)]})),{level:9}),report={status:"retargeted-candidate-not-integrated",targetSha256:sha(raw),targetRigSignatures:sig,sourceSha256:sha(source),sourceClip:clip.name,duration,frames,mappedBones:order.map(([target,{a}])=>({target,source:from.b[a].name})),sourcePelvisFirst:pelvis[0],sourcePelvisLast:pelvis.at(-1),maxLocalAnglesDegrees:angles,packedBytes:bytes.length,sha256:sha(bytes),license:"CC0-1.0",rootMotion:"none; rotation-only",contactIK:false,visualQA:false,releaseAllowed:false};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+"climb-ara-candidate.json.gz",bytes);fs.writeFileSync(out+"report.json",JSON.stringify(report,null,2)+"\n");fs.copyFileSync(sourceDir+"LICENSE.txt",out+"LICENSE.txt");console.log(JSON.stringify(report));
