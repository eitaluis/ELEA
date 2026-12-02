"""Import only the user's approved replacement assets. Never bypass Sketchfab authentication."""
import hashlib, io, json, pathlib, urllib.request, subprocess, tempfile, zipfile, shutil
from PIL import Image
ROOT=pathlib.Path("assets/regions/east/du-weldenvarden/v2")
ROOT.mkdir(parents=True,exist_ok=True)
UA={"User-Agent":"ELEA-asset-import/2.0 (eitaluis/ELEA)"}
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=90) as r: return r.read()
def download(meta,path):
    data=get(meta["url"])
    if meta.get("size") and len(data)!=meta["size"]: raise ValueError("size mismatch "+str(path))
    if meta.get("md5") and hashlib.md5(data).hexdigest()!=meta["md5"]: raise ValueError("md5 mismatch "+str(path))
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
def api(id): return json.loads(get("https://api.polyhaven.com/files/"+id))
def choose(files,aliases):
    keys={k.lower():k for k in files}
    for alias in aliases:
        if alias.lower() in keys:
            d=files[keys[alias.lower()]]["1k"]
            return d.get("jpg") or d.get("png")
    raise ValueError("Missing "+str(aliases)+" in "+str(list(files)))
def texture(id,folder):
    files=api(id)
    for kind,aliases in {"diff":["diff","diffuse","albedo","color"],"nor_gl":["nor_gl","normal_gl","normal (gl)"],"rough":["rough","roughness"]}.items():
        f=folder/(id+"_"+kind+".jpg")
        download(choose(files,aliases),f)
        with Image.open(f) as im:
            im.convert("RGB").save(f,quality=87)
def model(id,folder):
    entry=api(id)["gltf"]["1k"]["gltf"]
    with tempfile.TemporaryDirectory() as tmp:
        base=pathlib.Path(tmp);inp=base/(id+".gltf");download(entry,inp)
        for name,meta in entry.get("include",{}).items():
            p=(base/name).resolve()
            if not p.is_relative_to(base.resolve()): raise ValueError("unsafe dependency")
            download(meta,p)
        subprocess.run(["npx","--yes","@gltf-transform/cli@4.2.1","simplify",str(inp),str(folder/(id+".glb")),"--ratio","0.08","--error","0.015"],check=True)
def fir(folder):
    files=api("fir_tree_01")
    # Prefer real foliage maps; full high-poly source geometry is not suitable for forest instancing.
    try:
        diff=choose(files,["twig_diff","twig_diffuse"])
        alpha=choose(files,["twig_alpha","twig_opacity"])
        with Image.open(io.BytesIO(get(diff["url"]))) as im: rgba=im.convert("RGBA")
        with Image.open(io.BytesIO(get(alpha["url"]))) as im: rgba.putalpha(im.convert("L").resize(rgba.size))
        rgba.save(folder/"fir_tree_01_twig.png",optimize=True)
    except Exception:
        # Some API responses group material maps inside the glTF dependency list.
        entry=files["gltf"]["1k"]["gltf"]; deps=entry.get("include",{})
        print("fir dependencies",list(deps))
        def find(words):
            return next(v for k,v in deps.items() if all(w in k.lower() for w in words))
        diff=find(["twig","diff"]);alpha=find(["twig","alpha"])
        with Image.open(io.BytesIO(get(diff["url"]))) as im: rgba=im.convert("RGBA")
        with Image.open(io.BytesIO(get(alpha["url"]))) as im: rgba.putalpha(im.convert("L").resize(rgba.size))
        rgba.save(folder/"fir_tree_01_twig.png",optimize=True)
def ambient(folder):
    data=get("https://ambientcg.com/get?file=Ground024_1K-JPG.zip")
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for suffix,kind in [("Color.jpg","diff"),("NormalGL.jpg","nor_gl"),("Roughness.jpg","rough")]:
            name=next(n for n in z.namelist() if n.lower().endswith(suffix.lower()))
            (folder/("ground024_"+kind+".jpg")).write_bytes(z.read(name))
tasks=[(id,"https://polyhaven.com/a/"+id,lambda p,id=id:texture(id,p)) for id in ("pine_bark","bark_brown_02","tree_bark_03","forest_leaves_02","forrest_ground_03")]
tasks += [(id,"https://polyhaven.com/a/"+id,lambda p,id=id:model(id,p)) for id in ("single_root","moss_01")]
tasks += [("fir_tree_01","https://polyhaven.com/a/fir_tree_01",fir),("ground024","https://ambientcg.com/view?id=Ground024",ambient)]
records=[];failures=[]
for id,url,fn in tasks:
    try:
        with tempfile.TemporaryDirectory() as tmp:
            folder=pathlib.Path(tmp);fn(folder)
            files=list(folder.iterdir())
            if not files: raise ValueError("no output")
            record={"id":id,"source":url,"license":"CC0-1.0","files":[]}
            for f in files:
                if f.stat().st_size>40*1024*1024: raise ValueError("file exceeds budget")
                record["files"].append({"name":f.name,"bytes":f.stat().st_size,"sha256":hashlib.sha256(f.read_bytes()).hexdigest()})
            for f in files: shutil.copyfile(f,ROOT/f.name)
            records.append(record);print("OK",id,record["files"],flush=True)
    except Exception as e: failures.append({"id":id,"error":str(e)});print("FAILED",id,str(e),flush=True)
manifest={"assets":records,"failures":failures,"pending":[{"id":"pine_trees_pack","author":"LOLIPOP","source":"https://sketchfab.com/3d-models/pine-trees-pack-lowpoly-game-ready-lods-e1e9c07b8e2e445c943fec660beefba2","license":"CC BY","reason":"authenticated download required"},{"id":"tree_roots","author":"falk lochmann","source":"https://sketchfab.com/3d-models/tree-roots-961841eefc0c4896a42648cc8d480482","license":"CC BY","reason":"authenticated download required"}]}
(ROOT/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
if not records: raise SystemExit("No approved assets imported")
