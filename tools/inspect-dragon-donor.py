#!/usr/bin/env python3
"""Metadata-only inspection of an explicitly downloaded public GLB donor; no asset generation."""
import hashlib, json, math, struct, sys
from pathlib import Path

def inspect(path):
    b = Path(path).read_bytes()
    if len(b) < 20 or len(b) > 64 * 1024 * 1024:
        raise ValueError("Invalid GLB size")
    magic, version, size, json_size, typ = struct.unpack_from("<4sIII4s", b)
    if (magic, version, size, typ) != (b"glTF", 2, len(b), b"JSON") or json_size > len(b)-20:
        raise ValueError("Invalid GLB header")
    j = json.loads(b[20:20+json_size])
    if any("uri" in x for x in j.get("buffers", [])+j.get("images", [])):
        raise ValueError("External URI; no fetch allowed")
    nodes = j.get("nodes", [])
    skins = j.get("skins", [])
    names = {i: n.get("name", "") for i,n in enumerate(nodes)}
    parents = {c:i for i,n in enumerate(nodes) for c in n.get("children", [])}
    joints = sorted({i for s in skins for i in s["joints"]})
    accessors = j.get("accessors", [])
    clips = []
    for a in j.get("animations", []):
        times = [accessors[s["input"]].get("max", [None])[0] for s in a["samplers"]]
        duration = max(times) if times and all(isinstance(t,(int,float)) and math.isfinite(t) and t>=0 for t in times) else None
        paths = {}
        for ch in a["channels"]:
            p = ch["target"]["path"]
            paths[p] = paths.get(p,0)+1
        clips.append({"name":a.get("name"),"durationSeconds":duration,"channels":paths})
    return {"status":"metadata-only-not-retargeted","file":Path(path).name,"size":len(b),"sha256":hashlib.sha256(b).hexdigest(),"copyright":j.get("asset",{}).get("copyright"),"skins":len(skins),"joints":[{"name":names[i],"parent":names.get(parents.get(i))} for i in joints],"clips":clips}

if __name__ == "__main__":
    print(json.dumps(inspect(sys.argv[1]), ensure_ascii=True))
