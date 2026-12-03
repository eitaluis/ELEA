"""Prepare only approved Quaternius UAL2 climbing source motion; no runtime install."""
import hashlib, io, json, math, pathlib, re, struct, urllib.request, zipfile
URL="https://github.com/WaviestSun/atelier-packs/releases/download/packs-2/Universal-Animation-Library-2-Standard.zip"
SHA="4008ea208a604773a2b2177d965f0f5d3195498b5bf838c3f5785d68e95f2a68"
SIZE=18735003
OUT=pathlib.Path("assets/animations/mount-source-v1")
def main():
    with urllib.request.urlopen(urllib.request.Request(URL,headers={"User-Agent":"ELEA CC0 motion preparation"}),timeout=90) as response:
        raw=response.read(SIZE+1)
    if len(raw)!=SIZE or hashlib.sha256(raw).hexdigest()!=SHA:raise ValueError("archive integrity")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        licenses=[n for n in z.namelist() if pathlib.PurePosixPath(n).name.lower()=="license.txt"]
        if not licenses:raise ValueError("missing source license")
        license_text=z.read(licenses[0]).decode("utf-8-sig")
        if not re.search(r"CC0|Creative Commons Zero",license_text,re.I):raise ValueError("source license not CC0")
        candidates=[n for n in z.namelist() if pathlib.PurePosixPath(n).name.lower()=="ual2_standard.glb"]
        if len(candidates)!=1:raise ValueError("source in-place GLB not unique")
        src=z.read(candidates[0])
    if len(src)>24*1024*1024 or src[:4]!=b"glTF" or struct.unpack_from("<II",src,4)!=(2,len(src)):raise ValueError("invalid GLB")
    jlen,jtype=struct.unpack_from("<II",src,12)
    if jtype!=0x4e4f534a:raise ValueError("missing GLB JSON")
    j=json.loads(src[20:20+jlen])
    blen,btype=struct.unpack_from("<II",src,20+jlen)
    if btype!=0x004e4942:raise ValueError("missing GLB binary")
    b=src[28+jlen:28+jlen+blen]
    def accessor(index):
        a=j["accessors"][index]
        if a.get("componentType")!=5126 or "sparse" in a:raise ValueError("unexpected animation accessor")
        width={"SCALAR":1,"VEC3":3,"VEC4":4}[a["type"]]
        view=j["bufferViews"][a["bufferView"]]
        if view.get("buffer",0)!=0:raise ValueError("external buffer")
        stride=view.get("byteStride",width*4)
        offset=view.get("byteOffset",0)+a.get("byteOffset",0)
        n=a["count"]
        if n<1 or n>20000 or stride<width*4 or offset+(n-1)*stride+width*4>len(b):raise ValueError("accessor size")
        vals=[x for i in range(n) for x in struct.unpack_from("<"+"f"*width,b,offset+i*stride)]
        if not all(map(math.isfinite,vals)):raise ValueError("nonfinite values")
        return vals
    # The free library is approved as a source, but only extract climbing/mantle actions.
    selected=[]
    for a in j.get("animations",[]):
        name=a.get("name","")
        if not re.search(r"climb|mantle",name,re.I):continue
        if re.search(r"ladder|wall.?run|jump|attack",name,re.I):continue
        tracks=[]
        for ch in a["channels"]:
            target=ch["target"]
            if target["path"] not in ("translation","rotation","scale"):continue
            sampler=a["samplers"][ch["sampler"]]
            tracks.append({"node":target["node"],"path":target["path"],"interpolation":sampler.get("interpolation","LINEAR"),"times":accessor(sampler["input"]),"values":accessor(sampler["output"])})
        if tracks:selected.append({"name":name,"tracks":tracks})
    # Do not silently choose an unrelated motion if the naming differs.
    if not selected:raise ValueError("no approved climb/mantle clips in archive")
    if len(selected)>30:raise ValueError("unexpectedly broad extraction")
    nodes=[{k:n[k] for k in ("name","children","translation","rotation","scale","matrix") if k in n} for n in j["nodes"]]
    motion={"source":"Quaternius Universal Animation Library 2 Standard","license":"CC0-1.0","sourceUrl":"https://quaternius.com/packs/universalanimationlibrary2.html","archiveSha256":SHA,"glbSha256":hashlib.sha256(src).hexdigest(),"nodes":nodes,"animations":selected,"retargeted":False,"integrated":False}
    payload=json.dumps(motion,separators=(",",":"),allow_nan=False).encode()
    if len(payload)>12*1024*1024:raise ValueError("motion data budget")
    OUT.mkdir(parents=True,exist_ok=True)
    import gzip
    packed=gzip.compress(payload,compresslevel=9,mtime=0)
    (OUT/"climb-source.json.gz").write_bytes(packed)
    (OUT/"LICENSE.txt").write_text(license_text,encoding="utf-8")
    report={"status":"source-extracted-not-retargeted","sourceUrl":motion["sourceUrl"],"archiveUrl":URL,"archiveBytes":SIZE,"archiveSha256":SHA,"sourceGLB":candidates[0],"sourceGLBSha256":motion["glbSha256"],"license":"CC0-1.0","sourceClips":[{"name":a["name"],"tracks":len(a["tracks"]),"duration":max(max(t["times"]) for t in a["tracks"])} for a in selected],"sourceNodeCount":len(nodes),"packedBytes":len(packed),"sha256":hashlib.sha256(packed).hexdigest(),"allSourceClipNames":[a.get("name","") for a in j.get("animations",[])]}
    (OUT/"report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report))
if __name__=="__main__":main()
