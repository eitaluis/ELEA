// Approved public CC0 material study; never access restricted donor files or live source APIs.
const base=new URL("../../../../assets/regions/east/osilon/",import.meta.url);
export const OSILON_MATERIAL_IDS=Object.freeze(["moss_wood","roof_planks","bark_brown_01"]);
export async function loadOsilonMaterials(T,owned,fallback){
 const out={wall:fallback,roof:fallback,trim:fallback,status:{active:[],fallback:[...OSILON_MATERIAL_IDS],errors:[]}};
 let records;
 try{const r=await fetch(new URL("manifest.json",base),{cache:"no-cache"});if(!r.ok)throw Error("manifest HTTP "+r.status);records=new Map((await r.json()).assets.map(a=>[a.id,a]));}catch(e){out.status.errors.push(String(e));return out;}
 const loader=new T.TextureLoader();
 for(const [slot,id] of [["wall","bark_brown_01"],["roof","roof_planks"],["trim","moss_wood"]]){
  const record=records.get(id);
  if(!record)continue;
  try{
   if(record.license!=="CC0-1.0")throw Error("Unapproved license "+id);
   const maps=[];
   for(const kind of ["diff","nor_gl","rough"]){
    const name=id+"_"+kind+".jpg",file=record.files.find(f=>f.name===name);
    if(!file||!Number.isSafeInteger(file.bytes)||file.bytes<=0||!(/^[a-f0-9]{64}$/.test(file.sha256)))throw Error("Invalid record "+name);
    const t=await loader.loadAsync(new URL(name,base).href);owned.add(t);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(kind==="diff")t.colorSpace=T.SRGBColorSpace;maps.push(t);
   }
   const material=new T.MeshStandardMaterial({map:maps[0],normalMap:maps[1],roughnessMap:maps[2],roughness:1,metalness:0});owned.add(material);out[slot]=material;out.status.active.push(id);out.status.fallback=out.status.fallback.filter(x=>x!==id);
  }catch(e){out.status.errors.push(id+": "+String(e));}
 }
 return out;
}
