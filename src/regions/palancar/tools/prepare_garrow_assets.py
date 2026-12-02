#!/usr/bin/env python3
"""Prepare explicitly approved Palancar props into an isolated candidate package."""
import hashlib,json,pathlib,struct,subprocess,tempfile,urllib.request,urllib.parse,os
from pack_garrow_gltf import pack_gltf
OUT=pathlib.Path("assets/prepared/interiors-v2")
SPECS=json.loads(pathlib.Path("tools/garrow-approved.json").read_text())
OUT.mkdir(parents=True,exist_ok=True)
def get(url,path,expected=None,md5=None):
    parsed=urllib.parse.urlparse(url); host=parsed.hostname or ""
    if parsed.scheme!="https" or not (host=="tevy.dev" or host=="api.polyhaven.com" or host.endswith(".polyhaven.org") or host.endswith(".polyhaven.com")): raise ValueError("unexpected host "+url)
    path.parent.mkdir(parents=True,exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"ELEA-Garrow/1.0 (+https://github.com/eitaluis/CARVAHALL)"}),timeout=45) as r,path.open("wb") as f:
        n=0
        while True:
            b=r.read(1048576)
            if not b:break
            n+=len(b)
            if n>64*1048576:raise ValueError("input budget")
            f.write(b)
    b=path.read_bytes()
    if not b or expected is not None and len(b)!=int(expected):raise ValueError("size mismatch")
    if md5 and hashlib.md5(b).hexdigest()!=md5.lower():raise ValueError("MD5 mismatch")
    return b
def check(path,s):
    b=path.read_bytes()
    if len(b)>8388608:raise ValueError("output size budget")
    magic,version,size=struct.unpack_from("<4sII",b)
    if magic!=b"glTF" or version!=2 or size!=len(b):raise ValueError("GLB header")
    n,kind=struct.unpack_from("<I4s",b,12)
    if kind!=b"JSON" or n+20>len(b):raise ValueError("GLB JSON")
    d=json.loads(b[20:20+n])
    if any(x.get("uri") and not x["uri"].startswith("data:") for x in d.get("buffers",[])+d.get("images",[])):raise ValueError("external dependencies")
    count=sum(d["accessors"][p.get("indices",p["attributes"]["POSITION"])]["count"]//3 for m in d.get("meshes",[]) for p in m["primitives"] if p.get("mode",4)==4)
    if not 0<count<=s["triLimit"]:raise ValueError("triangle budget "+str(count))
    return {"id":s["id"],"source":("https://tevy.dev/models/" if s.get("provider")=="tevy" else "https://polyhaven.com/a/")+s["id"],"license":"CC0","bytes":len(b),"sha256":hashlib.sha256(b).hexdigest(),"triangles":count,"extensions":d.get("extensionsRequired",[])}
def prepare(s,tmp):
    folder=tmp/s["key"];folder.mkdir()
    target=OUT/(s["key"]+".glb")
    if s.get("provider")=="tevy":
        get("https://tevy.dev/models/"+s["id"]+"/v1/lod"+str(s["lod"])+".glb",target)
    else:
        data=json.loads(get("https://api.polyhaven.com/files/"+s["id"],folder/"metadata.json"))
        item=data["gltf"]["1k"]["gltf"]
        src=folder/"source.gltf"
        model=json.loads(get(item["url"],src,item.get("size"),item.get("md5")))
        for v in model.get("buffers",[])+model.get("images",[]):
            uri=v.get("uri")
            if not uri or uri.startswith("data:"):continue
            rel=pathlib.PurePosixPath(urllib.parse.unquote(uri))
            if rel.is_absolute() or ".." in rel.parts or ":" in str(rel):raise ValueError("unsafe dependency")
            info=item.get("include",{}).get(uri) or item.get("include",{}).get(str(rel)) or item.get("include",{}).get("./"+str(rel))
            if not info:raise ValueError("missing dependency "+uri)
            get(info["url"],folder/pathlib.Path(*rel.parts),info.get("size"),info.get("md5"))
        if not s.get("preparedOnly"):
            try:
                pack_gltf(src,target)
                entry=check(target,s);entry["method"]="lossless-glb";return entry
            except Exception as e:
                print(s["key"],"lossless packing not suitable:",str(e),flush=True)
                target.unlink(missing_ok=True)
        cmd=[os.environ.get("ELEA_BLENDER","blender"),"-b","-t","2","--python-exit-code","1","--python","tools/convert_garrow_prop.py","--",str(src.resolve()),str(target.resolve()),str(s["triLimit"]),s["key"]]
        run=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,errors="replace",timeout=240)
        (OUT/(s["key"]+".conversion.log")).write_text(run.stdout)
        if run.returncode:raise RuntimeError("Blender exit "+str(run.returncode)+": "+run.stdout[-3500:])
        entry=check(target,s);entry["method"]="blender-4.2.9";return entry
    entry=check(target,s);entry["method"]="pinned-tevy";return entry
def main():
    entries={};errors={};previous={}
    try:previous=json.loads((OUT/"report.json").read_text()).get("assets",{})
    except (OSError,ValueError):pass
    with tempfile.TemporaryDirectory() as d:
        for s in SPECS:
            try:
                key=s["key"];target=OUT/(key+".glb");old=previous.get(key,{})
                if old.get("id")==s["id"] and target.exists():
                    try:
                        entry=check(target,s)
                        if entry["sha256"]==old.get("sha256") and entry["bytes"]==old.get("bytes"):
                            entries[key]={**entry,"method":old.get("method","revalidated-previous")}
                            print(key,"revalidated",flush=True);continue
                    except Exception as e:print(key,"cached file rejected",str(e),flush=True)
                entries[key]=prepare(s,pathlib.Path(d));print(key,entries[key],flush=True)
            except Exception as e:
                (OUT/(s["key"]+".glb")).unlink(missing_ok=True)
                errors[s["key"]]=str(e);print(s["key"],str(e),flush=True)
    report={"version":2,"status":("partial" if entries else "failed") if errors else "prepared","assets":entries,"errors":errors,"sourceCommit":os.environ.get("GITHUB_SHA"),"converterRevision":"lossless-or-official-blender-4.2.9"}
    (OUT/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    if not entries:raise SystemExit("No validated asset; do not publish empty package")
if __name__=="__main__":main()
