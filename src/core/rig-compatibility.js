// Exact signatures of verified animation-compatible skeletons; not visual approval.
// Eragon: current GLB re-export verified against source bind data (docs/COMPATIBILIDADE-RIGS.md).
export const EXPECTED_RIGS=Object.freeze({eragon:["22218e7c"],workerMale:["515e9c2f"],adultFemale:["d4f6891b"],elderFemale:["a04400a0"],youngFemale:["b893a81b"]});
const quant=x=>{if(!Number.isFinite(x))throw Error("Invalid rest transform");return Math.round(x*100000)||0;};
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(c>127)throw Error("Unsupported joint name");h=Math.imul(h^c,16777619)>>>0;}return h.toString(16).padStart(8,"0");}
export async function rigSignatures(json,readAccessor){
  if(!json?.skins?.length||!Array.isArray(json.nodes))throw Error("Missing skin");
  const nodes=json.nodes,parents=new Map();
  nodes.forEach((n,i)=>(n.children||[]).forEach(j=>{if(parents.has(j))throw Error("Ambiguous hierarchy");parents.set(j,i);}));
  const row=i=>{const n=nodes[i];if(!n||n.matrix)throw Error("Unsupported matrix node");let r=n.rotation||[0,0,0,1];if(r[3]<0)r=r.map(x=>-x);return [n.name||"",...[...(n.translation||[0,0,0]),...r,...(n.scale||[1,1,1])].map(quant)];};
  const signatures=[];
  for(const s of json.skins){
    if(!Array.isArray(s.joints)||!s.joints.length||s.inverseBindMatrices===undefined)throw Error("Incomplete skin");
    const values=await readAccessor(s.inverseBindMatrices);if(values.length!==16*s.joints.length)throw Error("Invalid inverse bind");
    const names=new Set(),rows=[];
    for(let k=0;k<s.joints.length;k++){
      const i=s.joints[k],joint=row(i);if(!joint[0]||names.has(joint[0]))throw Error("Ambiguous joint");names.add(joint[0]);
      const chain=[],seen=new Set([i]);let p=parents.get(i);
      while(p!==undefined){if(seen.has(p))throw Error("Cyclic rig");seen.add(p);chain.push(row(p));p=parents.get(p);}
      rows.push([joint,chain,Array.from(values.slice(k*16,k*16+16),quant)]);
    }
    rows.sort((a,b)=>a[0][0]<b[0][0]?-1:a[0][0]>b[0][0]?1:0);
    signatures.push(hash(JSON.stringify(rows)));
  }
  return [...new Set(signatures)].sort();
}
export async function verifyRig(gltf,key){
  try{
    const parser=gltf?.parser;
    const actual=await rigSignatures(parser?.json,async index=>{
      const a=await parser.getDependency("accessor",index);
      if(!a?.array||a.isInterleavedBufferAttribute||a.itemSize!==16)throw Error("Unsupported bind accessor");
      return a.array;
    });
    const expected=EXPECTED_RIGS[key]||[];
    return {ok:expected.length>0&&JSON.stringify(expected)===JSON.stringify(actual),key,expected,actual};
  }catch(e){return {ok:false,key,error:String(e.message||e)};}
}
