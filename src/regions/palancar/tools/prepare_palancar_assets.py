#!/usr/bin/env python3
"""Prepare only the explicitly approved Palancar assets. Never writes gameplay files."""
import hashlib, json, os, pathlib, struct, subprocess, tempfile, urllib.request, urllib.parse, zipfile
import numpy as np
from PIL import Image
import OpenEXR, Imath

OUT = pathlib.Path("assets/prepared/palancar-v1")
OUT.mkdir(parents=True, exist_ok=True)
REPORT = {}
UA = "ELEA-Palancar-AssetPreparation/1.0 (+https://github.com/eitaluis/CARVAHALL)"
LIMIT = 90 * 1024 * 1024
def fetch(url, path, expected=None, md5=None, limit=LIMIT):
    path.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=45) as r, path.open("wb") as f:
        n = 0
        while True:
            block = r.read(1024*1024)
            if not block: break
            n += len(block)
            if n > limit: raise ValueError("Download exceeds allowed size: "+url)
            f.write(block)
    b = path.read_bytes()
    if not b or (expected is not None and len(b)!=int(expected)): raise ValueError("Invalid file size: "+url)
    if md5 and hashlib.md5(b).hexdigest().lower()!=md5.lower(): raise ValueError("MD5 mismatch: "+url)
    return {"source":url,"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest()}

def glb_check(path):
    data=path.read_bytes()
    magic, version, size=struct.unpack_from("<4sII",data)
    if magic!=b"glTF" or version!=2 or size!=len(data): raise ValueError("Invalid GLB header")
    n,kind=struct.unpack_from("<I4s",data,12)
    if kind!=b"JSON" or 20+n>len(data): raise ValueError("Invalid GLB JSON chunk")
    doc=json.loads(data[20:20+n])
    if any(v.get("uri") and not v["uri"].startswith("data:") for v in doc.get("buffers",[])+doc.get("images",[])):
        raise ValueError("External references in GLB")
    count=0
    for mesh in doc.get("meshes",[]):
        for p in mesh["primitives"]:
            if p.get("mode",4)!=4: continue
            index=p.get("indices",p["attributes"]["POSITION"])
            count+=doc["accessors"][index]["count"]//3
    if not count: raise ValueError("No triangle primitives")
    return {"triangles":count,"extensions":doc.get("extensionsRequired",[])}

def ktx_check(path):
    b=path.read_bytes()
    if len(b)<80 or b[:12]!=bytes.fromhex("ab4b5458203230bb0d0a1a0a"): raise ValueError("Invalid KTX2")
    w,h=struct.unpack_from("<II",b,20)
    if not (w and h): raise ValueError("Invalid KTX2 size")
    return {"width":w,"height":h}

def terrain(tmp):
    p=tmp/"Terrain001_2K.exr"
    # Resolve official rawLink/downloadLink, trying the exact approved terrain only.
    errors=[]
    candidates=[]
    try:
        meta=tmp/"terrain-catalog.json"
        fetch("https://ambientcg.com/api/v2/full_json?id=Terrain001&include=downloadData",meta)
        def walk(v):
            if isinstance(v,dict):
                for key in ("rawLink","downloadLink"):
                    if isinstance(v.get(key),str): yield v[key]
                for value in v.values(): yield from walk(value)
            elif isinstance(v,list):
                for value in v: yield from walk(value)
        for link in walk(json.loads(meta.read_text())):
            u=urllib.parse.urlparse(link)
            decoded=urllib.parse.unquote(link).lower()
            host=u.hostname or ""
            if u.scheme=="https" and (host=="ambientcg.com" or host.endswith(".ambientcg.com") or host.endswith(".struffelproductions.com")) and "terrain001" in decoded and (".exr" in decoded) and ("2k" in decoded or "4k" in decoded):
                candidates.append(link)
    except Exception as e:
        errors.append("catalog: "+str(e))
    candidates.extend(["https://ambientcg.com/get?file=Terrain001_2K.exr","https://ambientcg.com/get?file=Terrain001_4K.exr"])
    candidates=sorted(dict.fromkeys(candidates),key=lambda u:("4k" in u.lower(),"get?file=" in u))
    for link in candidates:
        try:
            src=fetch(link,p)
            if p.read_bytes()[:4]!=bytes.fromhex("762f3101"): raise ValueError("Not an OpenEXR binary")
            break
        except Exception as e:
            errors.append(link+": "+str(e))
    else:
        return terrain_mesh_fallback(tmp,errors)
    exr=OpenEXR.InputFile(str(p)); header=exr.header(); dw=header["dataWindow"]
    w,h=dw.max.x-dw.min.x+1,dw.max.y-dw.min.y+1
    channels=header["channels"]; channel=next((k for k in ("Y","R","Z") if k in channels),None)
    if channel is None: raise ValueError("No known height channel")
    arr=np.frombuffer(exr.channel(channel,Imath.PixelType(Imath.PixelType.FLOAT)),dtype=np.float32).reshape(h,w)
    exr.close()
    if not np.isfinite(arr).all(): raise ValueError("Nonfinite heightmap")
    lo,hi=float(arr.min()),float(arr.max())
    if hi<=lo: raise ValueError("Flat heightmap")
    if "G" in channels and "B" in channels and channel=="R":
        # A terrain export must be scalar; never silently treat a color image as elevation.
        exr=OpenEXR.InputFile(str(p))
        for k in ("G","B"):
            other=np.frombuffer(exr.channel(k,Imath.PixelType(Imath.PixelType.FLOAT)),dtype=np.float32).reshape(h,w)
            if not np.allclose(arr,other,rtol=1e-4,atol=1e-5): raise ValueError("RGB channels differ; inspect height encoding")
        exr.close()
    # Preserve the source range and orientation; actual world registration is a separate QA step.
    img=Image.fromarray((arr-lo)/(hi-lo)).resize((1024,1024),Image.Resampling.BILINEAR)
    result=np.clip(np.asarray(img),0,1)
    path=OUT/"Terrain001-height.u16le"; path.write_bytes(np.rint(result*65535).astype("<u2").tobytes())
    meta={"width":1024,"height":1024,"format":"uint16 little-endian row-major","originalRange":[lo,hi],"originalShape":[h,w],"channel":channel,"orientation":"source row order; world registration pending","nominalSourceExtentMeters":[5000,5000,2000]}
    (OUT/"Terrain001-height.json").write_text(json.dumps(meta,indent=2)+"\n")
    return {"input":src,"output":meta}

def terrain_mesh_fallback(tmp, errors):
    # Same approved Terrain001, alternative representation. No new visual asset.
    # Select up axis from the documented 5 x 5 x 2 km proportions.
    from scipy.ndimage import distance_transform_edt
    sources=[
        ("obj","https://ambientcg.com/get?file=Terrain001_1K.obj"),
        ("stl","https://upload.wikimedia.org/wikipedia/commons/0/08/Terrain001_1K.stl")
    ]
    for fmt,url in sources:
        try:
            p=tmp/("Terrain001_1K."+fmt)
            src=fetch(url,p,limit=180*1024*1024)
            if fmt=="obj":
                with p.open("rb") as f:
                    verts=np.asarray([tuple(map(float,line.split()[1:4])) for line in f if line.startswith(b"v ")],dtype=np.float32)
            else:
                # Binary STL: 80-byte header, uint32 triangle count, 50-byte records.
                with p.open("rb") as f:
                    header=f.read(84)
                n=struct.unpack_from("<I",header,80)[0]
                if p.stat().st_size!=84+n*50: raise ValueError("Invalid binary STL length")
                dtype=np.dtype([("normal","<f4",(3,)),("vertices","<f4",(3,3)),("attr","<u2")])
                verts=np.memmap(p,dtype=dtype,mode="r",offset=84,shape=(n,))["vertices"].reshape(-1,3)
            if verts.ndim!=2 or verts.shape[1]!=3 or len(verts)<100000 or not np.isfinite(verts).all(): raise ValueError("Invalid terrain vertex data")
            lo=verts.min(axis=0); hi=verts.max(axis=0); extent=hi-lo
            up=int(np.argmin(extent)); horizontal=[i for i in range(3) if i!=up]
            a,b=horizontal
            if min(extent)<=0 or not .7<extent[a]/extent[b]<1.4 or not .1<extent[up]/max(extent[a],extent[b])<.75:
                raise ValueError("Terrain proportions unexpected: "+str(extent.tolist()))
            # Preserve full range; map the regular source grid to a 1024² top surface.
            # The highest sample wins in bins that also include side/bottom faces.
            nx=1024
            xx=np.rint((verts[:,a]-lo[a])/extent[a]*(nx-1)).astype(np.int32)
            zz=np.rint((verts[:,b]-lo[b])/extent[b]*(nx-1)).astype(np.int32)
            idx=zz*nx+xx
            heights=np.full(nx*nx,-np.inf,dtype=np.float32)
            np.maximum.at(heights,idx,verts[:,up])
            heights=heights.reshape(nx,nx)
            missing=~np.isfinite(heights); coverage=1-float(missing.mean())
            if coverage<.85: raise ValueError("Insufficient raster coverage: "+str(coverage))
            if missing.any():
                nearest=distance_transform_edt(missing,return_distances=False,return_indices=True)
                heights[missing]=heights[tuple(nearest[:,missing])]
            low,high=float(heights.min()),float(heights.max())
            if high<=low: raise ValueError("Flat reconstructed terrain")
            data=np.rint(np.clip((heights-low)/(high-low),0,1)*65535).astype("<u2")
            (OUT/"Terrain001-height.u16le").write_bytes(data.tobytes())
            meta={"width":nx,"height":nx,"format":"uint16 little-endian row-major","originalRange":[low,high],"originalShape":[nx,nx],"channel":"mesh height","orientation":"source axes; world registration pending","sourceFormat":fmt,"sourceAxes":{"column":a,"row":b,"up":up},"sourceMin":lo.tolist(),"sourceMax":hi.tolist(),"sourceVertexSamples":int(len(verts)),"rasterCoverage":coverage,"nominalSourceExtentMeters":[5000,5000,2000]}
            (OUT/"Terrain001-height.json").write_text(json.dumps(meta,indent=2)+"\n")
            return {"input":src,"output":meta,"previousErrors":errors}
        except Exception as e:
            errors.append(fmt+" "+url+": "+str(e))
    raise ValueError("All approved Terrain001 formats failed: "+"; ".join(errors))

def foam(tmp):
    p=tmp/"Foam001_1K-JPG.zip"
    src=fetch("https://ambientcg.com/get?file=Foam001_1K-JPG.zip",p)
    with zipfile.ZipFile(p) as z:
        names=[n for n in z.namelist() if pathlib.PurePosixPath(n).name.lower().endswith(("_opacity.jpg","_color.jpg"))]
        name=next((n for n in names if n.lower().endswith("_opacity.jpg")),None) or next((n for n in names if n.lower().endswith("_color.jpg")),None)
        if name is None: raise ValueError("No opacity or color map")
        if z.getinfo(name).file_size>20*1024*1024: raise ValueError("Unexpected image size")
        import io
        im=Image.open(io.BytesIO(z.read(name))).convert("L").resize((512,512),Image.Resampling.LANCZOS)
        if np.std(np.asarray(im))<2: raise ValueError("Foam mask is nearly constant")
        im.save(OUT/"Foam001-mask.png",optimize=True)
    return {"input":src,"channel":name,"output":"512x512 grayscale mask; opacity preferred"}

def mountainside(tmp):
    meta=tmp/"mountainside-files.json"
    fetch("https://api.polyhaven.com/files/mountainside",meta)
    doc=json.loads(meta.read_text())
    item=doc["gltf"]["1k"]["gltf"]
    def source_file(v,path):
        u=v["url"]; host=urllib.parse.urlparse(u).hostname or ""
        if urllib.parse.urlparse(u).scheme!="https" or not (host=="polyhaven.com" or host.endswith(".polyhaven.com") or host=="polyhaven.org" or host.endswith(".polyhaven.org")):
            raise ValueError("Unexpected Poly Haven host")
        return fetch(u,path,v.get("size"),v.get("md5"))
    folder=tmp/"mountainside"; folder.mkdir()
    input_path=folder/pathlib.PurePosixPath(urllib.parse.urlparse(item["url"]).path).name
    src=source_file(item,input_path)
    model=json.loads(input_path.read_text())
    includes=item.get("include",{})
    for v in model.get("buffers",[])+model.get("images",[]):
        uri=v.get("uri")
        if not uri or uri.startswith("data:"): continue
        rel=pathlib.PurePosixPath(urllib.parse.unquote(uri))
        if rel.is_absolute() or ".." in rel.parts: raise ValueError("Unsafe relative dependency")
        info=includes.get(uri) or includes.get(str(rel)) or includes.get("./"+str(rel))
        if info is None: raise ValueError("Missing dependency metadata: "+uri)
        source_file(info,folder/pathlib.Path(*rel.parts))
    path=OUT/"Mountainside-lod.glb"
    subprocess.run(["blender","-b","-t","2","--python-exit-code","1","--python","tools/decimate_palancar.py","--",str(input_path.resolve()),str(path.resolve())],check=True,timeout=240)
    result=glb_check(path)
    if result["triangles"]>65000: raise ValueError("Mountainside exceeds triangle budget")
    return {"input":src,"output":result}

def tevy(tmp):
    jobs=[]
    models={"mountain-peak":[2],"mountain-ridge":[2],"cliff-face":[2],"rock-outcrop":[1],"scree-slope":[2],"granite-river-boulder":[1],"fallen-log":[1],"young-spruce":[0,1,2]}
    for slug,levels in models.items():
        for level in levels:
            jobs.append(("models",slug,"lod%d.glb"%level,glb_check))
    for slug in ("granite-rock","frost-grass"):
        for res in ("1k","2k"):
            for channel in ("color","normal","orm"):
                jobs.append(("materials",slug,channel+"-"+res+".ktx2",ktx_check))
    failures=[]
    for kind,slug,name,check in jobs:
        rel=kind+"/"+slug+"/v1/"+name
        p=tmp/rel
        try:
            info=fetch("https://tevy.dev/"+rel,p); info.update(check(p))
            dest=OUT/"tevy"/rel;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(p.read_bytes())
            REPORT["tevy/"+rel]={"status":"prepared",**info}
        except Exception as e:
            REPORT["tevy/"+rel]={"status":"failed","reason":str(e)}
            failures.append(rel)
    if failures: raise ValueError("Tevy failed: "+", ".join(failures))
    return {"files":len(jobs)}

def main():
    failures=[]
    with tempfile.TemporaryDirectory() as d:
        tmp=pathlib.Path(d)
        for name,fn in (("Terrain001",terrain),("Foam001",foam),("Mountainside",mountainside),("Tevy",tevy)):
            try:
                REPORT[name]={"status":"prepared",**fn(tmp)}
            except Exception as e:
                REPORT[name]={"status":"failed","reason":str(e)}
                failures.append(name)
            print(name,REPORT[name],flush=True)
    outputs={}
    for p in sorted(OUT.rglob("*")):
        if p.is_file() and p.name!="preparation-report.json":
            data=p.read_bytes();outputs[str(p.relative_to(OUT))]={"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()}
    report={"license":"CC0 1.0","status":"failed" if failures else "prepared","checks":REPORT,"outputs":outputs}
    (OUT/"preparation-report.json").write_text(json.dumps(report,indent=2)+"\n")
    if failures: raise SystemExit("Preparation failed: "+", ".join(failures))

if __name__=="__main__": main()
