"""Vendor only previously approved NASA/Tevy files; verify content, record actual bytes and SHA256."""
import hashlib,json,struct,urllib.request,pathlib
BASE=pathlib.Path("assets/environment/day-night")
BASE.mkdir(parents=True,exist_ok=True)
items=[
 ("moon-lroc-2k.jpg","https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_2k.jpg","NASA SVS / LRO / Ernie Wright","Public domain","https://svs.gsfc.nasa.gov/4720/",700_000),
 *[(f"{name}-lod{lod}.glb",f"https://tevy.dev/models/{name}/v1/lod{lod}.glb","Tevy","CC0-1.0",f"https://tevy.dev/models/{name}",limit) for name,limits in [("wall-torch-bracket",[500_000,250_000,120_000]),("candle-cluster",[1_300_000,450_000,150_000]),("handheld-torch",[1_500_000,500_000,180_000])] for lod,limit in enumerate(limits)]
]
manifest=[]
for name,url,author,license,source,limit in items:
 req=urllib.request.Request(url,headers={"User-Agent":"ELEA-approved-assets/1.0"})
 with urllib.request.urlopen(req,timeout=60) as r:
  data=r.read(limit+1)
 if not 0<len(data)<=limit: raise ValueError(f"Unexpected size: {name} {len(data)}")
 entry={"file":name,"url":url,"source":source,"author":author,"license":license,"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()}
 if name.endswith(".glb"):
  if data[:4]!=b"glTF" or struct.unpack_from("<II",data,4)!=(2,len(data)): raise ValueError(f"Invalid GLB: {name}")
  n,kind=struct.unpack_from("<I4s",data,12)
  if kind!=b"JSON": raise ValueError("Missing GLB JSON")
  gltf=json.loads(data[20:20+n]);entry["nodes"]=[v.get("name","") for v in gltf.get("nodes",[])];entry["materials"]=[v.get("name","") for v in gltf.get("materials",[])];entry["extensionsRequired"]=gltf.get("extensionsRequired",[])
 else:
  if data[:2]!=b"\xff\xd8" or data[-2:]!=b"\xff\xd9": raise ValueError("Invalid JPEG")
 (BASE/name).write_bytes(data)
 manifest.append(entry)
(BASE/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
print(json.dumps(manifest,indent=2))
