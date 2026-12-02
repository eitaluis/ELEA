"""Fetch only approved CC0 meshes using the official provider API. Preserve source topology/UVs."""
import hashlib,json,pathlib,subprocess,tempfile,urllib.request,shutil
ROOT=pathlib.Path("assets/regions/east/du-weldenvarden/v3")
ROOT.mkdir(parents=True,exist_ok=True)
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"ELEA/3.0 asset import (eitaluis/ELEA)"}),timeout=120) as r:return r.read()
def download(meta,path):
    data=get(meta["url"])
    if meta.get("size") and len(data)!=meta["size"]:raise ValueError("size mismatch")
    if meta.get("md5") and hashlib.md5(data).hexdigest()!=meta["md5"]:raise ValueError("md5 mismatch")
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
def tris(doc):
    return sum(doc["accessors"][p.get("indices",p["attributes"]["POSITION"])]["count"]//3 for m in doc["meshes"] for p in m["primitives"] if p.get("mode",4)==4)
def glbdoc(p):
    b=p.read_bytes();assert b[:4]==b"glTF";return json.loads(b[20:20+int.from_bytes(b[12:16],"little")])
records=[];failures=[]
for id,budget in [("tree_stump_01",10000),("island_tree_01",65000),("fir_tree_01",120000)]:
    try:
        with tempfile.TemporaryDirectory() as tmp:
            base=pathlib.Path(tmp)
            files=json.loads(get("https://api.polyhaven.com/files/"+id))
            entry=files["gltf"]["1k"]["gltf"];inp=base/(id+".gltf");download(entry,inp)
            for name,meta in entry.get("include",{}).items():
                p=(base/name).resolve()
                if not p.is_relative_to(base.resolve()):raise ValueError("unsafe dependency")
                download(meta,p)
            doc=json.loads(inp.read_text());original=tris(doc)
            print("SOURCE",id,original,"nodes",[(n.get("name"),n.get("mesh"),n.get("translation")) for n in doc.get("nodes",[])][:40],flush=True)
            ratio=min(1,budget/max(1,original))
            near=base/"near.glb";far=base/"far.glb"
            cli=["npx","--yes","@gltf-transform/cli@4.2.1"]
            subprocess.run(cli+["simplify",str(inp),str(near),"--ratio",str(ratio),"--error","0.045"],check=True)
            subprocess.run(cli+["simplify",str(near),str(far),"--ratio","0.25","--error","0.09"],check=True)
            rec={"id":id,"source":"https://polyhaven.com/a/"+id,"license":"CC0-1.0","originalTriangles":original,"files":[]}
            for file,lod in [(near,"near"),(far,"far")]:
                d=glbdoc(file);count=tris(d)
                if file.stat().st_size>45*1024*1024 or count>budget*2.5:raise ValueError(f"{lod} exceeds budget: {count} triangles")
                out=ROOT/(id+"_"+lod+".glb");shutil.copyfile(file,out)
                rec["files"].append({"name":out.name,"bytes":out.stat().st_size,"sha256":hashlib.sha256(out.read_bytes()).hexdigest(),"triangles":count,"nodes":[{"name":n.get("name"),"mesh":n.get("mesh"),"translation":n.get("translation")} for n in d.get("nodes",[])][:40],"materials":[{"name":m.get("name"),"alphaMode":m.get("alphaMode","OPAQUE")} for m in d.get("materials",[])]})
            records.append(rec);print("IMPORTED",id,[(f["name"],f["triangles"],f["bytes"]) for f in rec["files"]],flush=True)
    except Exception as e:failures.append({"id":id,"error":str(e)});print("FAILED",id,str(e),flush=True)
pending=[{"id":"tree_trunk_photogrammetry","source":"https://sketchfab.com/3d-models/tree-trunk-photogrammetry-86de736e3fc044aeac2e4be59fd7a1e2","reason":"official download and license verification not available without source access"},{"id":"pine_tree_trunk","source":"https://sketchfab.com/3d-models/pine-tree-trunk-d53616c421fa48ce9745aebc569ac4bd","reason":"official download and license verification not available without source access"},{"id":"massive_tree_trunk","source":"https://blendswap.com/blend/26407","reason":"source page inaccessible; cannot verify license or official download"}]
(ROOT/"manifest.json").write_text(json.dumps({"assets":records,"failures":failures,"pending":pending},indent=2)+"\n")
if not records:raise SystemExit("No mesh imported")
