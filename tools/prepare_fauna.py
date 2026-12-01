#!/usr/bin/env python3
"""Publish only the six already approved, byte-identical Vinish GLBs.
Optionally use the original user-supplied ZIPs via --archives DIR, offline.
"""
import argparse, hashlib, io, json, pathlib, struct, urllib.request, zipfile
ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/animals"
CAT = json.loads((OUT / "catalog.json").read_text())
LIMIT = 32 * 1024 * 1024
def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent":"ELEA-ApprovedFauna/1.0"})
    with urllib.request.urlopen(req, timeout=35) as r:
        data = r.read(LIMIT+1)
    if not data or len(data)>LIMIT: raise ValueError("Download size invalid")
    return data
def validate(b, model):
    if len(b)!=model["bytes"] or hashlib.sha256(b).hexdigest()!=model["sha256"]:
        raise ValueError("Approved binary hash/size mismatch: "+model["file"])
    magic,version,total=struct.unpack_from("<4sII",b)
    n,kind=struct.unpack_from("<I4s",b,12)
    if magic!=b"glTF" or version!=2 or total!=len(b) or kind!=b"JSON" or 20+n>len(b):
        raise ValueError("Invalid GLB")
    doc=json.loads(b[20:20+n])
    if any(v.get("uri") and not v["uri"].startswith("data:") for v in doc.get("buffers",[])+doc.get("images",[])):
        raise ValueError("External asset reference")
    clips=[a["name"] for a in doc.get("animations",[])]
    if not {"Idle","Walk"}.issubset(clips) or not ({"Run","Gallop"}&set(clips)):
        raise ValueError("Missing locomotion clips")
    tris=sum(doc["accessors"][p.get("indices",p["attributes"]["POSITION"])]["count"]//3
        for m in doc["meshes"] for p in m["primitives"] if p.get("mode",4)==4)
    if tris!=model["triangles"]: raise ValueError("Unexpected geometry count")
    if doc["asset"].get("extras",{}).get("license")!="CC BY 4.0": raise ValueError("License metadata mismatch")
    return {"file":model["file"],"bytes":len(b),"sha256":model["sha256"],"triangles":tris,"clips":clips,
            "credit":doc["asset"]["copyright"]}
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--archives",type=pathlib.Path)
    ap.add_argument("--verify-only",action="store_true")
    args=ap.parse_args()
    archives={}; validated=[]
    for m in CAT["models"]:
        path=OUT/m["file"]; folder=m["archivePath"].split("/")[0]
        if args.verify_only or path.exists(): b=path.read_bytes()
        elif args.archives:
            with zipfile.ZipFile(args.archives/(folder+".zip")) as z: b=z.read(m["archivePath"])
        else:
            try:
                b=fetch(m["source"]); validate(b,m)
            except Exception as e:
                print("Individual download failed; try original ZIP:",m["file"],str(e),flush=True)
                if folder not in archives: archives[folder]=fetch(CAT["sourceArchives"][folder])
                with zipfile.ZipFile(io.BytesIO(archives[folder])) as z: b=z.read(m["archivePath"])
        report=validate(b,m); validated.append((path,b,report))
        print(json.dumps(report),flush=True)
    # All six must validate before writing anything.
    if not args.verify_only:
        for path,b,_ in validated: path.write_bytes(b)
        (OUT/"validation.json").write_text(json.dumps([r for _,_,r in validated],indent=2)+"\n")
    print("VERIFIED",len(validated),"original approved GLBs")
if __name__=="__main__": main()
