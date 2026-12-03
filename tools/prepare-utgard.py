"""Prepare only approved originals. No resampling or visual modifications."""
import hashlib,json,pathlib,urllib.request,urllib.parse,io,os,tempfile,sys
from PIL import Image
OUT=pathlib.Path("src/regions/palancar/assets/prepared/utgard-v1")
SPECS={"rock":"dark_rock","snow":"snow_02"}
if "--ristvak" in sys.argv:
    OUT=OUT.parent/"ristvak-v1"
    SPECS={"tower":"medieval_blocks_03"}
if "--saddle" in sys.argv:
    OUT=pathlib.Path("assets/actors/approved-saddle-leather-v1")
    SPECS={"leather":"brown_leather"}
def fetch(url,limit):
    p=urllib.parse.urlparse(url)
    if p.scheme!="https" or not p.hostname or not any(p.hostname==h or p.hostname.endswith("."+h) for h in ("polyhaven.com","polyhaven.org")):raise ValueError("Unexpected host "+url)
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"ELEA CC0 preparation/1.0"}),timeout=60) as res:raw=res.read(limit+1)
    if len(raw)>limit:raise ValueError("Transfer budget exceeded")
    return raw
def choose(meta,keys):
    for k,v in meta.items():
        if k.lower() in keys:
            for ext,f in v.get("1k",{}).items():
                if ext.lower()=="jpg":return f
    raise ValueError("Missing approved JPEG 1K channel: "+str(keys))
def main():
    assets={}
    with tempfile.TemporaryDirectory() as temp:
        tmp=pathlib.Path(temp)
        for key,id in SPECS.items():
            meta=json.loads(fetch("https://api.polyhaven.com/files/"+id,2097152))
            channels={};total=0
            for slot,keys in [("map",("diff","diffuse")),("normalMap",("nor_gl",)),("roughnessMap",("rough",))]:
                f=choose(meta,keys);size=int(f["size"])
                if size<=0 or total+size>4194304:raise ValueError("Material budget "+id)
                raw=fetch(f["url"],size)
                if len(raw)!=size or not f.get("md5") or hashlib.md5(raw).hexdigest()!=f["md5"].lower():raise ValueError("Source integrity "+id)
                with Image.open(io.BytesIO(raw)) as im:
                    if im.size!=(1024,1024) or im.format!="JPEG":raise ValueError("Invalid resolution/format "+id)
                    im.verify()
                file=id+"-"+slot+".jpg";(tmp/file).write_bytes(raw);total+=size
                channels[slot]={"file":file,"size":size,"sha256":hashlib.sha256(raw).hexdigest(),"width":1024,"height":1024,"source":f["url"],"md5":f["md5"]}
            assets[key]={"id":id,"bytes":total,"channels":channels}
        report={"version":1,"status":"prepared","sourceCommit":os.getenv("GITHUB_SHA"),"assets":assets,"totalBytes":sum(a["bytes"] for a in assets.values()),"license":"CC0-1.0"}
        (tmp/"report.json").write_text(json.dumps(report,indent=2)+"\n")
        OUT.mkdir(parents=True,exist_ok=True)
        for p in tmp.iterdir():(OUT/p.name).write_bytes(p.read_bytes())
        print(json.dumps(report))
if __name__=="__main__":main()
