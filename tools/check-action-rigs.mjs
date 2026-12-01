import {readFileSync} from "node:fs";
import {EXPECTED_RIGS,rigSignatures} from "../src/core/rig-compatibility.js";
const models={eragon:"eragon.glb",workerMale:"npc-worker-male.glb",adultFemale:"npc-villager-female.glb",elderFemale:"npc-healer-elder.glb",youngFemale:"npc-young-villager.glb"};
export function parseGLB(bytes){
  if(bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length)throw Error("Invalid GLB");
  const chunks=new Map();let offset=12;
  while(offset<bytes.length){const len=bytes.readUInt32LE(offset),type=bytes.readUInt32LE(offset+4);offset+=8;if(offset+len>bytes.length||chunks.has(type))throw Error("Invalid chunk");chunks.set(type,bytes.subarray(offset,offset+len));offset+=len;}
  const json=JSON.parse(chunks.get(0x4e4f534a).toString("utf8")),bin=chunks.get(0x004e4942);
  return {json,readAccessor:i=>{
    const a=json.accessors[i],v=json.bufferViews[a.bufferView];if(a.type!=="MAT4"||a.componentType!==5126||a.sparse||v.buffer!==0||!bin)throw Error("Unsupported inverse bind accessor");
    const start=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||64,values=[];
    if(start+(a.count-1)*stride+64>bin.length)throw Error("Accessor exceeds GLB");
    for(let k=0;k<a.count;k++)for(let j=0;j<16;j++)values.push(bin.readFloatLE(start+k*stride+j*4));
    return values;
  }};
}
let failures=0;
const folder=process.argv[2]||"assets/actors";
for(const [key,file] of Object.entries(models)){
  try{
    const {json,readAccessor}=parseGLB(readFileSync(folder+"/"+file));
    const actual=await rigSignatures(json,readAccessor),expected=EXPECTED_RIGS[key];
    const ok=JSON.stringify(actual)===JSON.stringify(expected);
    console.log(JSON.stringify({key,file,ok,actual,expected}));
    if(!ok)failures++;
  }catch(e){failures++;console.log(JSON.stringify({key,file,ok:false,error:String(e.message||e)}));}
}
console.log("Compatible rigs: "+(5-failures)+"/5; changed rigs require retarget or validated rest-pose mapping.");
if(failures)process.exitCode=1;
