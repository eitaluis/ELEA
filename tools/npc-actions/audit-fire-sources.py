"""Audit original CC0 source animation archives against the actual Morn rig. No animation installed."""
import hashlib,json,struct,urllib.request,zipfile,io,re,pathlib
URLS=[("UAL1","https://github.com/WaviestSun/atelier-packs/releases/download/characters-1/UAL1_Standard.glb","69591853d817488edaa8fd9bf8fc1d821eaeaf789f8627b3cd23b41c4ed67997",8_000_000),("UAL2","https://github.com/WaviestSun/atelier-packs/releases/download/packs-2/Universal-Animation-Library-2-Standard.zip","4008ea208a604773a2b2177d965f0f5d3195498b5bf838c3f5785d68e95f2a68",20_000_000)]
def glb(data):
 if data[:4]!=b"glTF" or struct.unpack_from("<II",data,4)!=(2,len(data)):raise ValueError("bad GLB")
 n,kind=struct.unpack_from("<I4s",data,12)
 if kind!=b"JSON":raise ValueError("bad GLB JSON")
 return json.loads(data[20:20+n])
def rig(g):
 ids={i for s in g.get("skins",[]) for i in s["joints"]}
 return sorted(g["nodes"][i].get("name","") for i in ids)
target=glb(pathlib.Path("assets/actors/npc-worker-male.glb").read_bytes())
report={"targetRig":rig(target),"sources":[],"readyForRuntime":False,"note":"Name/track audit only; no rest-pose retarget, hand contact or visual approval."}
for label,url,digest,limit in URLS:
 with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"ELEA-motion-audit"}),timeout=60) as r:data=r.read(limit+1)
 if len(data)>limit or hashlib.sha256(data).hexdigest()!=digest:raise ValueError("source checksum/size mismatch")
 if label=="UAL2":
  with zipfile.ZipFile(io.BytesIO(data)) as z:
   files=[n for n in z.namelist() if n.endswith("UAL2_Standard.glb") and not n.startswith("__MACOSX")]
   if len(files)!=1:raise ValueError("cannot identify in-place source GLB")
   data=z.read(files[0])
 g=glb(data);names=[a.get("name","") for a in g.get("animations",[])]
 candidates=[n for n in names if re.search(r"torch|interact|pick.?up|pickup|put.?down",n,re.I)]
 report["sources"].append({"id":label,"source":url,"archiveSha256":digest,"rig":rig(g),"sameJointNames":rig(g)==report["targetRig"],"clips":names,"possibleCandidates":candidates})
pathlib.Path("qa-fire-motion").mkdir(exist_ok=True)
pathlib.Path("qa-fire-motion/report.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report))
