"""Import only the approved Osilon CC0 maps, validate bytes and provenance."""
import hashlib,json,pathlib,tempfile,urllib.request,io
from PIL import Image
ROOT=pathlib.Path("assets/regions/east/osilon/")
UA={"User-Agent":"ELEA-asset-import/1.0 (eitaluis/ELEA)"}
IDS=("moss_wood","roof_planks","bark_brown_01")
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=90) as r:
        return r.read()
manifest=json.loads((ROOT/"manifest.json").read_text())
with tempfile.TemporaryDirectory() as d:
    tmp=pathlib.Path(d)
    records=[]
    for id in IDS:
        files=json.loads(get("https://api.polyhaven.com/files/"+id))
        entry={"id":id,"source":"https://polyhaven.com/a/"+id,"license":"CC0-1.0","files":[]}
        for kind in ("diff","nor_gl","rough"):
            meta=files[kind]["1k"]["jpg"]
            data=get(meta["url"])
            if meta.get("size") and len(data)!=meta["size"]: raise ValueError("size mismatch "+id)
            if meta.get("md5") and hashlib.md5(data).hexdigest()!=meta["md5"]: raise ValueError("md5 mismatch "+id)
            if len(data)>2_000_000: raise ValueError("map exceeds budget "+id)
            with Image.open(io.BytesIO(data)) as im:
                if im.format!="JPEG" or max(im.size)>1024: raise ValueError("invalid map "+id)
                dimensions=list(im.size);im.verify()
            name=id+"_"+kind+".jpg"
            (tmp/name).write_bytes(data)
            entry["files"].append({"name":name,"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest(),"dimensions":dimensions,"source":meta["url"]})
        records.append(entry)
    for p in tmp.iterdir(): (ROOT/p.name).write_bytes(p.read_bytes())
    manifest["assets"]=records
    manifest["pending"]=[]
    (ROOT/"manifest.json").write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+"\n")
print(json.dumps({"assets":len(records),"bytes":sum(f["bytes"] for a in records for f in a["files"]),"files":sum(len(a["files"]) for a in records)}))
