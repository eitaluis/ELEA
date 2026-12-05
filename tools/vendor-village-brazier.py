"""Import exact approved Standing Iron Brazier v1 LODs."""
import hashlib,json,struct,urllib.request,pathlib
base=pathlib.Path("assets/environment/day-night")
source="https://tevy.dev/models/standing-iron-brazier"
entries=[]
for lod,limit,tri_limit in [(0,200000,3200),(1,90000,1500),(2,50000,600)]:
 name=f"standing-iron-brazier-lod{lod}.glb"
 url=f"{source}/v1/lod{lod}.glb"
 with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"ELEA-approved-assets/1.0"}),timeout=60) as r:data=r.read(limit+1)
 if len(data)<20 or len(data)>limit or struct.unpack_from("<III",data)!=(0x46546c67,2,len(data)):raise ValueError("invalid GLB "+name)
 n,kind=struct.unpack_from("<I4s",data,12)
 if kind!=b"JSON":raise ValueError("invalid JSON chunk")
 j=json.loads(data[20:20+n]);access=j["accessors"]
 if any("uri" in b for b in j.get("buffers",[])+j.get("images",[])):raise ValueError("external resources")
 tris=sum(access[p["indices"]]["count"]//3 if "indices" in p else access[p["attributes"]["POSITION"]]["count"]//3 for m in j["meshes"] for p in m["primitives"] if p.get("mode",4)==4)
 if not 0<tris<=tri_limit:raise ValueError("triangle budget "+str(tris))
 if not set(j.get("extensionsRequired",[]))<= {"EXT_meshopt_compression","KHR_mesh_quantization","KHR_texture_basisu"}:raise ValueError("unsupported decoder")
 entries.append((name,data,{"file":name,"url":url,"source":source,"author":"Tevy","license":"CC0-1.0","bytes":len(data),"sha256":hashlib.sha256(data).hexdigest(),"triangles":tris,"nodes":[x.get("name","") for x in j.get("nodes",[])],"materials":[x.get("name","") for x in j.get("materials",[])],"extensionsRequired":j.get("extensionsRequired",[])}))
for name,data,entry in entries:(base/name).write_bytes(data)
manifest=base/"manifest.json"
current=[r for r in json.loads(manifest.read_text()) if not r["file"].startswith("standing-iron-brazier-")]
manifest.write_text(json.dumps(current+[x[2] for x in entries],indent=2)+"\n")
print(json.dumps([x[2] for x in entries],indent=2))
