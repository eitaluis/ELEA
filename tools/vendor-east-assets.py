"""Vendor the explicitly approved Poly Haven CC0 assets into ELEA, never hotlink in gameplay."""
import hashlib, json, pathlib, urllib.request, subprocess, tempfile
ROOT=pathlib.Path("assets/regions/east/du-weldenvarden")
ROOT.mkdir(parents=True,exist_ok=True)
UA={"User-Agent":"ELEA-asset-import/1.0 (eitaluis/ELEA)"}
MODELS=("pine_roots","root_cluster_01","rock_moss_set_01")
TEXTURES=("knotted_pine_bark","forest_floor")
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=90) as r:
        return r.read()
def download(meta,path):
    data=get(meta["url"])
    if meta.get("size") and len(data)!=meta["size"]: raise ValueError("size mismatch: "+str(path))
    if meta.get("md5") and hashlib.md5(data).hexdigest()!=meta["md5"]: raise ValueError("hash mismatch: "+str(path))
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(data)
def safe(base,name):
    p=(base/name).resolve()
    if not p.is_relative_to(base.resolve()): raise ValueError("unsafe dependency path")
    return p
records=[]
for id in (*MODELS,*TEXTURES):
    files=json.loads(get("https://api.polyhaven.com/files/"+id))
    if id in TEXTURES:
        for kind in ("diff","nor_gl","rough"):
            aliases={"diff":("diff","diffuse","albedo","color","base_color"),"nor_gl":("nor_gl","normal_gl","normal (gl)","normal opengl"),"rough":("rough","roughness")}
            match=next((k for k in files if k.lower() in aliases[kind]),None)
            if match is None: raise ValueError(f"{id}: missing {kind}; available {list(files)}")
            download(files[match]["1k"]["jpg"],ROOT/(id+"_"+kind+".jpg"))
    else:
        entry=files["gltf"]["1k"]["gltf"]
        with tempfile.TemporaryDirectory() as tmp:
            base=pathlib.Path(tmp)
            inp=base/(id+".gltf")
            download(entry,inp)
            for name,meta in entry.get("include",{}).items(): download(meta,safe(base,name))
            doc=json.loads(inp.read_text())
            for item in doc.get("buffers",[])+doc.get("images",[]):
                uri=item.get("uri")
                if uri and not uri.startswith("data:") and not safe(base,uri).is_file(): raise ValueError("missing dependency "+uri)
            subprocess.run(["npx","--yes","@gltf-transform/cli@4.2.1","simplify",str(inp),str(ROOT/(id+".glb")),"--ratio","0.12","--error","0.01"],check=True)
    records.append({"id":id,"source":"https://polyhaven.com/a/"+id,"license":"CC0-1.0","files":[{"name":p.name,"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()} for p in sorted(ROOT.glob(id+"*"))]})
(ROOT/"manifest.json").write_text(json.dumps({"provider":"Poly Haven","license":"https://polyhaven.com/license","assets":records},indent=2)+"\n")
