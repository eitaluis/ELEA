import json,hashlib,struct,pathlib,urllib.request
out=pathlib.Path("assets/animals/birds")
cat=json.loads((out/"catalog.json").read_text())
def read_glb(b):
    assert len(b)>20
    magic,version,total,n,kind=struct.unpack_from("<4sIII4s",b)
    assert magic==b"glTF" and version==2 and total==len(b) and kind==b"JSON" and 20+n<=len(b)
    return json.loads(b[20:20+n])
def verify(b,m,original):
    d=read_glb(b)
    assert not any(v.get("uri") and not v["uri"].startswith("data:") for v in d.get("buffers",[])+d.get("images",[]))
    clips=[a["name"] for a in d.get("animations",[])]
    assert {"idle","fly","glide","peck"}.issubset({c.lower() for c in clips}), clips
    assert {"walk","hop"}&{c.lower() for c in clips}, clips
    tris=sum(d["accessors"][p.get("indices",p["attributes"]["POSITION"])]["count"]//3 for mesh in d["meshes"] for p in mesh["primitives"] if p.get("mode",4)==4)
    if original:
        assert tris==m["triangles"],(tris,m["triangles"])
        credit=d["asset"].get("copyright","")
        assert "vinish.dev" in credit.lower() and "CC BY 4.0" in credit,credit
    else:
        assert 0<tris<m["triangles"], (tris,m["triangles"])
    return dict(bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),triangles=tris,clips=clips,skins=len(d.get("skins",[])),credit=d["asset"].get("copyright",""))
if __name__=="__main__":
    import sys
    report={}
    for m in cat["models"]:
        p=out/m["file"]
        if "--download" in sys.argv and not p.exists():
            req=urllib.request.Request(m["source"],headers={"User-Agent":"ELEA/1.0"})
            with urllib.request.urlopen(req,timeout=40) as r: b=r.read(12*1024*1024+1)
            assert len(b)<12*1024*1024
            verify(b,m,True);p.write_bytes(b)
        orig=verify(p.read_bytes(),m,True)
        if "--download" in sys.argv: continue
        lod=verify((out/m["lodFile"]).read_bytes(),m,False)
        assert set(orig["clips"])==set(lod["clips"]) and orig["skins"]==lod["skins"], (orig,lod)
        report[m["species"]]={"file":m["file"],"lodFile":m["lodFile"],"source":m["source"],"original":orig,"lod":lod}
    if "--download" not in sys.argv:
        (out/"validation.json").write_text(json.dumps(report,indent=2)+"\n")
        print(json.dumps(report))
