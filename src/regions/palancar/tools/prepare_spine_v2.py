#!/usr/bin/env python3
"""Prepare approved terrain sources only, with actual elevation and provenance."""
import hashlib,json,pathlib,tempfile,urllib.request,urllib.parse,struct
import numpy as np
from scipy.ndimage import map_coordinates,distance_transform_edt
from PIL import Image
import rasterio
from rasterio.transform import rowcol
from pyproj import Transformer

OUT=pathlib.Path("assets/prepared/spine-v2")
OUT.mkdir(parents=True,exist_ok=True)
N=1024
UA="ELEA terrain preparation/2.0 (+https://github.com/eitaluis/CARVAHALL)"
def fetch(url,path,limit=180*1024*1024):
    req=urllib.request.Request(url,headers={"User-Agent":UA})
    n=0;sha=hashlib.sha256()
    with urllib.request.urlopen(req,timeout=90) as r,path.open("wb") as f:
        while True:
            b=r.read(1024*1024)
            if not b:break
            n+=len(b)
            if n>limit:raise ValueError("Download limit exceeded")
            f.write(b);sha.update(b)
    if not n:raise ValueError("Empty download")
    return {"url":url,"bytes":n,"sha256":sha.hexdigest()}

def output(name,arr,meta):
    if arr.shape!=(N,N) or not np.isfinite(arr).all():raise ValueError("Invalid prepared elevations")
    lo,hi=float(arr.min()),float(arr.max())
    if hi-lo<100:raise ValueError("Insufficient mountain relief")
    data=np.rint((arr-lo)/(hi-lo)*65535).astype("<u2")
    p=OUT/(name+".u16le");p.write_bytes(data.tobytes())
    # Actual elevation-derived preview, not an artistic rendering.
    gy,gx=np.gradient(arr);slope=np.sqrt(gx*gx+gy*gy)
    shade=np.clip((.78+(.6*gx-.8*gy)/(np.sqrt(1+slope*slope)*1.8)),.16,1)
    rgb=np.stack([.67*shade,.70*shade,.68*shade],axis=-1)
    Image.fromarray(np.rint(rgb*255).astype(np.uint8)).resize((768,768)).save(OUT/(name+"-hillshade.png"))
    return {**meta,"width":N,"height":N,"min":lo,"max":hi,"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"file":p.name}

def norway(tmp):
    # Trollveggen reference location, and the adjacent Romsdalen valley.
    # Rotate in world registration so game +Z points toward the real valley.
    tx=Transformer.from_crs(4326,25833,always_xy=True)
    east,north=tx.transform(7.7288,62.4824)
    e2,n2=tx.transform(7.760,62.497)
    dz=np.array([e2-east,n2-north]);dz/=np.linalg.norm(dz)
    dx=np.array([dz[1],-dz[0]])
    # World (river crossing x=-58,z=-725) is anchored at the reference cliff.
    x=np.linspace(-3600,3600,N);z=np.linspace(-3600,3600,N)
    xx,zz=np.meshgrid(x+58,z+725)
    E=east+xx*dx[0]+zz*dz[0];Q=north+xx*dx[1]+zz*dz[1]
    bounds=[float(E.min()-60),float(Q.min()-60),float(E.max()+60),float(Q.max()+60)]
    bbox=",".join(map(str,bounds))
    base="https://hoydedata.no/arcgis/rest/services/las_dtm_somlos/ImageServer/exportImage"
    params={"bbox":bbox,"bboxSR":"25833","imageSR":"25833","size":"1600,1600","format":"tiff","pixelType":"F32","interpolation":"RSP_BilinearInterpolation","f":"image"}
    wcs="https://hoydedata.no/arcgis/services/las_dtm_somlos/ImageServer/WCSServer"
    candidates=[base+"?"+urllib.parse.urlencode(params),wcs+"?"+urllib.parse.urlencode({"SERVICE":"WCS","VERSION":"1.0.0","REQUEST":"GetCoverage","COVERAGE":"las_dtm","CRS":"EPSG:25833","BBOX":bbox,"WIDTH":1600,"HEIGHT":1600,"FORMAT":"GeoTIFF"})]
    errors=[]
    for url in candidates:
        try:
            p=tmp/"norway.tif";source=fetch(url,p,60*1024*1024)
            with rasterio.open(p) as ds:
                if ds.count!=1 or ds.crs is None or ds.crs.to_epsg()!=25833:raise ValueError("Unexpected DEM CRS/bands")
                a=ds.read(1,masked=True).astype(np.float32).filled(np.nan)
                a[(a< -100)|(a>2600)]=np.nan
                valid=np.isfinite(a)
                if valid.mean()<.98:raise ValueError("Incomplete DEM")
                if not valid.all():
                    nearest=distance_transform_edt(~valid,return_distances=False,return_indices=True);a[~valid]=a[tuple(nearest[:,~valid])]
                inv=~ds.transform;cols,rows=inv*(E,Q)
                if min(cols.min(),rows.min())<.5 or cols.max()>ds.width-.5 or rows.max()>ds.height-.5:raise ValueError("DEM does not cover target footprint")
                arr=map_coordinates(a,[rows-.5,cols-.5],order=1,mode="nearest")
                if float(arr.max()-arr.min())<800:raise ValueError("Not enough real relief")
                return output("Kartverket-Romsdalen",arr,{"source":source,"license":"CC BY 4.0","attribution":"Kartverket / Norwegian Mapping Authority; adapted, rotated and resampled for ELEA","sourceCRS":"EPSG:25833","sourceBounds":list(ds.bounds),"sourcePixelSize":list(ds.res),"reference":[7.7288,62.4824],"worldBounds":[-3600,-3600,3600,3600],"rowDirection":"game +Z","columnDirection":"game +X","sourceService":"National seamless DTM; actual export resampled, not 1 m game geometry","previousErrors":errors})
        except Exception as e:errors.append(str(e))
    raise ValueError("Kartverket export failed: "+"; ".join(errors))

def terrain002(tmp):
    # Wikimedia stores the original approved CC0 model, same fallback as Terrain001.
    filename="Terrain002_1K.stl";md5=hashlib.md5(filename.encode()).hexdigest()
    url=f"https://upload.wikimedia.org/wikipedia/commons/{md5[0]}/{md5[:2]}/{filename}"
    p=tmp/filename;source=fetch(url,p)
    with p.open("rb") as f:header=f.read(84)
    n=struct.unpack_from("<I",header,80)[0]
    if p.stat().st_size!=84+n*50:raise ValueError("Invalid STL")
    dtype=np.dtype([("normal","<f4",(3,)),("vertices","<f4",(3,3)),("attr","<u2")])
    v=np.memmap(p,dtype=dtype,mode="r",offset=84,shape=(n,))["vertices"].reshape(-1,3)
    if not np.isfinite(v).all():raise ValueError("Nonfinite vertices")
    lo=v.min(axis=0);extent=v.max(axis=0)-lo;up=int(np.argmin(extent));a,b=[i for i in range(3) if i!=up]
    if min(extent)<=0 or not .7<extent[a]/extent[b]<1.4 or not .1<extent[up]/max(extent[a],extent[b])<.75:raise ValueError("Unexpected STL extent")
    x=np.rint((v[:,a]-lo[a])/extent[a]*(N-1)).astype(np.int32);z=np.rint((v[:,b]-lo[b])/extent[b]*(N-1)).astype(np.int32)
    raster=np.full(N*N,-np.inf,np.float32);np.maximum.at(raster,z*N+x,v[:,up]);raster=raster.reshape(N,N)
    missing=~np.isfinite(raster);coverage=1-float(missing.mean())
    if coverage<.85:raise ValueError("Insufficient raster coverage")
    if missing.any():
        nearest=distance_transform_edt(missing,return_distances=False,return_indices=True);raster[missing]=raster[tuple(nearest[:,missing])]
    # Native model units may be normalized, use published nominal vertical extent.
    raster=(raster-raster.min())/(raster.max()-raster.min())*2000
    return output("Terrain002",raster,{"source":source,"license":"CC0 1.0","attribution":"ambientCG / Lennart Demes","coverage":coverage,"sourceSamples":int(len(v)),"sourceAxes":{"up":up,"column":a,"row":b},"orientation":"source axes; production complement","nominalExtent":[5000,5000,2000]})

def main():
    report={"status":"prepared","assets":{}}
    with tempfile.TemporaryDirectory() as d:
        for name,fn in [("kartverket",norway),("terrain002",terrain002)]:
            try:report["assets"][name]=fn(pathlib.Path(d));print(name,json.dumps(report["assets"][name]),flush=True)
            except Exception as e:report["status"]="failed";report["assets"][name]={"error":str(e)};print(name,str(e),flush=True)
    (OUT/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    if report["status"]!="prepared":raise SystemExit("Terrain preparation incomplete")
if __name__=="__main__":main()
