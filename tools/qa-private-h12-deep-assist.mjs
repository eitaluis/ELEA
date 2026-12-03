import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {solveH12MountAssist} from "../src/player/h12-mount-ik.js";
import {createHash} from "node:crypto";
const pins=["5cc1d8cf346113ccc73a23eaeebb57cd64d2dd0c673b1250cc9871bdb4205f12","41bd1baed529cc00b624a00501f7388459b90901b54e0c0c9d9390ac5427f234"];
// Remove only material/image references from a transient in-memory GLB, no source asset modified.
function stripped(raw){
 const len=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+len));delete j.images;delete j.textures;delete j.samplers;delete j.materials;
 for(const m of j.meshes)for(const p of m.primitives)delete p.material;
 const oldBin=raw.subarray(20+len),js=Buffer.from(JSON.stringify(j)),pad=(4-js.length%4)%4,b=Buffer.alloc(20+js.length+pad+oldBin.length,0x20);
 b.writeUInt32LE(0x46546c67,0);b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(js.length+pad,12);b.writeUInt32LE(0x4e4f534a,16);js.copy(b,20);oldBin.copy(b,20+js.length+pad);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
let failures=0;
for(const [i,file] of process.argv.slice(2).entries()){
 const raw=fs.readFileSync(file);if(createHash("sha256").update(raw).digest("hex")!==pins[i])throw Error("Pin mismatch");
 const gltf=await new GLTFLoader().parseAsync(stripped(raw),""),root=new T.Group(),visual=gltf.scene;visual.rotation.y=-Math.PI/2;root.add(visual);
 const clip=gltf.animations.find(a=>a.name==="Ground_Compact_H11_Test");if(!clip)throw Error("Missing ground pose");
 const mixer=new T.AnimationMixer(visual);mixer.clipAction(clip).play();mixer.update(0);root.updateMatrixWorld(true);visual.position.y-=new T.Box3().setFromObject(root,true).min.y;root.updateMatrixWorld(true);
 for(const side of ["left","right"]){let passed=null;for(const [drop,lean,pitch,neckBias] of [[1.3,7,12,0],[1.3,7,12,5],[1.3,7,12,-5],[1.5,7,10,0],[1.5,7,10,5],[1.5,7,10,-5],[1.1,7,14,0],[1.1,7,14,5],[1.1,7,14,-5],[1.6,5,8,0],[1.6,5,8,5],[1.6,5,8,-5]]){
  try{const fit=solveH12MountAssist(T,root,visual,{side,drop,lean,pitch,deep:true,neckBias});console.log("H12_DEEP_ASSIST "+JSON.stringify({file,side,requestedDrop:drop,lean,pitch,neckBias,...fit.report}));if(fit.report.ok){passed=fit.report;fit.apply(1);fit.restore();break;}}
  catch(e){console.log("H12_DEEP_ASSIST "+JSON.stringify({file,side,requestedDrop:drop,lean,pitch,neckBias,ok:false,reason:String(e.message||e)}));}
 }if(!passed)failures++;}
 mixer.stopAllAction();mixer.uncacheRoot(visual);
}
if(process.argv.length!==4||failures)process.exitCode=1;
