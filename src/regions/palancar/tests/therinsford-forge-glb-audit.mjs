import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
// Binary preflight only; decoded geometry and visual QA are separate.
export function auditForgeGlb(bytes,lod){
 const limits=[10000,7000,1800],maxBytes=[2500000,1000000,250000];
 const require=(ok,msg)=>{if(!ok)throw Error(msg)};
 require(Number.isInteger(lod)&&lod>=0&&lod<=2,"Invalid LOD");
 require(bytes.length>=20&&bytes.length<=maxBytes[lod],"Unexpected size");
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 require(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===bytes.length,"Invalid GLB header");
 let j=null,bin=0;
 for(let p=12;p<bytes.length;){
  require(p+8<=bytes.length,"Truncated chunk header");
  const n=d.getUint32(p,true),type=d.getUint32(p+4,true);p+=8;
  require(n%4===0&&p+n<=bytes.length,"Invalid chunk length");
  if(type===0x4e4f534a){require(j===null,"Duplicate JSON");j=JSON.parse(new TextDecoder().decode(bytes.subarray(p,p+n)).trim());}
  if(type===0x004e4942){require(bin===0,"Duplicate BIN");bin=n;}
  p+=n;
 }
 require(j?.asset?.version==="2.0"&&j.meshes?.length&&bin>0,"Missing GLB content");
 require(j.buffers?.length===1&&!j.buffers[0].uri&&j.buffers[0].byteLength<=bin,"Unexpected buffer dependencies");
 require((j.images||[]).every(i=>!i.uri&&Number.isInteger(i.bufferView)),"External image dependency");
 let triangles=0;
 for(const mesh of j.meshes)for(const p of mesh.primitives||[]){
  require((p.mode??4)===4,"Non-triangle primitive");
  const a=j.accessors?.[p.indices??p.attributes?.POSITION];
  require(Number.isInteger(a?.count)&&a.count>0&&a.count%3===0,"Invalid triangle accessor");
  triangles+=a.count/3;
 }
 require(triangles>0&&triangles<=limits[lod],"Triangle budget exceeded");
 return {lod,bytes:bytes.length,triangles,extensions:j.extensionsUsed||[],nodes:(j.nodes||[]).map(n=>n.name||null),animations:(j.animations||[]).map(a=>({name:a.name||null,channels:(a.channels||[]).map(c=>({node:c.target?.node,path:c.target?.path}))}))};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const paths=process.argv.slice(2);if(paths.length!==3)throw Error("Usage: node therinsford-forge-glb-audit.mjs lod0.glb lod1.glb lod2.glb");
 const result=paths.map((path,lod)=>{const b=readFileSync(path);return {...auditForgeGlb(b,lod),sha256:createHash("sha256").update(b).digest("hex")}});
 console.log(JSON.stringify(result,null,2));
}
