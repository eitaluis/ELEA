import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {surveyH12Saddle} from "../src/player/h12-saddle-survey.js";
import {solveH12MountAssist} from "../src/player/h12-mount-ik.js";
import {verifyRig} from "../src/core/rig-compatibility.js";
import {createHash} from "node:crypto";
const pins=["5cc1d8cf346113ccc73a23eaeebb57cd64d2dd0c673b1250cc9871bdb4205f12","41bd1baed529cc00b624a00501f7388459b90901b54e0c0c9d9390ac5427f234"];
// Remove only material/image references from a transient in-memory GLB, no source asset modified.
function stripped(raw){
 const len=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+len));delete j.images;delete j.textures;delete j.samplers;delete j.materials;
 for(const m of j.meshes)for(const p of m.primitives)delete p.material;
 const oldBin=raw.subarray(20+len),js=Buffer.from(JSON.stringify(j)),pad=(4-js.length%4)%4,b=Buffer.alloc(20+js.length+pad+oldBin.length,0x20);
 b.writeUInt32LE(0x46546c67,0);b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(js.length+pad,12);b.writeUInt32LE(0x4e4f534a,16);js.copy(b,20);oldBin.copy(b,20+js.length+pad);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
// Measure the real Eragon rig (same world scale as runtime; no resizing).
const eragonRaw=fs.readFileSync("assets/actors/eragon.glb");
const eragon=await new GLTFLoader().parseAsync(stripped(eragonRaw),"");
const rig=await verifyRig(eragon,"eragon");if(!rig.ok)throw Error("Eragon rig signature differs");
const e=eragon.scene;e.updateMatrixWorld(true);
const eb=new T.Box3().setFromObject(e,true),height=eb.max.y-eb.min.y;
const pos=n=>{const b=e.getObjectByName(n);if(!b?.isBone)throw Error("Missing rider bone "+n);return b.getWorldPosition(new T.Vector3());};
const len=(...n)=>n.slice(1).reduce((a,b,i)=>a+pos(n[i]).distanceTo(pos(b)),0);
const rider={height,hipWidth:pos("LeftUpLeg").distanceTo(pos("RightUpLeg")),legLeft:len("LeftUpLeg","LeftLeg","LeftFoot"),legRight:len("RightUpLeg","RightLeg","RightFoot"),armLeft:len("LeftArm","LeftForeArm","LeftHand"),armRight:len("RightArm","RightForeArm","RightHand"),shoulderHeight:(pos("LeftArm").y+pos("RightArm").y)/2-eb.min.y};
console.log("RIDER_REACH "+JSON.stringify({rig:rig.actual,sha256:createHash("sha256").update(eragonRaw).digest("hex"),...rider}));
let failures=0;
for(const [i,file] of process.argv.slice(2).entries()){
 const raw=fs.readFileSync(file);if(createHash("sha256").update(raw).digest("hex")!==pins[i])throw Error("Pin mismatch");
 const gltf=await new GLTFLoader().parseAsync(stripped(raw),""),root=new T.Group(),visual=gltf.scene;visual.rotation.y=-Math.PI/2;root.add(visual);
 const clip=gltf.animations.find(a=>a.name==="Ground_Compact_H11_Test");if(!clip)throw Error("Missing ground pose");
 const mixer=new T.AnimationMixer(visual);mixer.clipAction(clip).play();mixer.update(0);root.updateMatrixWorld(true);visual.position.y-=new T.Box3().setFromObject(root,true).min.y;root.updateMatrixWorld(true);
 const rest=surveyH12Saddle(T,root,visual,{rider});console.log("PAIR_REACH "+JSON.stringify({file,pose:"rest",reach:rest.riderReach,central:rest.centralPanel,approach:rest.approach,saddleStation:rest.saddleStation}));
 for(const side of ["left","right"]){const fit=solveH12MountAssist(T,root,visual,{side,drop:1.3,lean:7,pitch:12,deep:true,neckBias:5});if(!fit.report.ok)throw Error("Deep assist rejected");try{fit.apply(1);const r=surveyH12Saddle(T,root,visual,{rider});console.log("PAIR_REACH "+JSON.stringify({file,pose:side,reach:r.riderReach,central:r.centralPanel,approach:r.approach,saddleStation:r.saddleStation}));if(!r.centralPanel.complete||!r.riderReach.candidateCount)failures++;}finally{fit.restore();}}
 if(!rest.centralPanel.complete||!rest.riderReach.candidateCount)failures++;mixer.stopAllAction();mixer.uncacheRoot(visual);
}
if(process.argv.length!==4||failures)process.exitCode=1;
