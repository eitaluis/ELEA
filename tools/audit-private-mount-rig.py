"""Read-only private GLB ground-pose audit; never upload geometry or textures."""
import sys,json,struct,hashlib,math,pathlib
PINS={"Saphira_H12.glb":"5cc1d8cf346113ccc73a23eaeebb57cd64d2dd0c673b1250cc9871bdb4205f12","Saphira_H12_mobile.glb":"41bd1baed529cc00b624a00501f7388459b90901b54e0c0c9d9390ac5427f234"}
def mm(a,b):return [sum(a[r+4*k]*b[k+4*c] for k in range(4)) for c in range(4) for r in range(4)]
def pt(m,p):return [m[r]*p[0]+m[r+4]*p[1]+m[r+8]*p[2]+m[r+12] for r in range(3)]
def trs(n):
 if "matrix" in n:return n["matrix"]
 x,y,z,w=n.get("rotation",[0,0,0,1]);d=math.sqrt(x*x+y*y+z*z+w*w);x,y,z,w=(q/d for q in (x,y,z,w));a,b,c=n.get("scale",[1,1,1]);t=n.get("translation",[0,0,0])
 return [(1-2*(y*y+z*z))*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,2*(x*y-z*w)*b,(1-2*(x*x+z*z))*b,2*(y*z+x*w)*b,0,2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*(x*x+y*y))*c,0,*t,1]
def audit(path):
 raw=path.read_bytes()
 if hashlib.sha256(raw).hexdigest()!=PINS[path.name] or struct.unpack_from("<III",raw)!=(0x46546c67,2,len(raw)):raise ValueError("Pinned GLB mismatch")
 chunks={};i=12
 while i<len(raw):
  n,k=struct.unpack_from("<II",raw,i);i+=8
  if i+n>len(raw) or k in chunks:raise ValueError("invalid chunks")
  chunks[k]=memoryview(raw)[i:i+n];i+=n
 j=json.loads(bytes(chunks[0x4e4f534a]));binary=chunks[0x004e4942]
 def acc(i):
  a=j["accessors"][i];v=j["bufferViews"][a["bufferView"]]
  if "sparse" in a or v.get("buffer",0)!=0 or v.get("extensions"):raise ValueError("unsupported accessor")
  f={5120:"b",5121:"B",5122:"h",5123:"H",5125:"I",5126:"f"}[a["componentType"]];w={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4,"MAT4":16}[a["type"]];s=struct.Struct("<"+f*w);stride=v.get("byteStride",s.size);start=v.get("byteOffset",0)+a.get("byteOffset",0)
  if stride<s.size or start+(a["count"]-1)*stride+s.size>len(binary):raise ValueError("accessor bounds")
  rows=[s.unpack_from(binary,start+k*stride) for k in range(a["count"])]
  if a.get("normalized"):
   d={5120:127,5121:255,5122:32767,5123:65535,5125:4294967295}[a["componentType"]];rows=[tuple(max(-1,x/d) for x in r) for r in rows]
  return rows
 nodes=[dict(n) for n in j["nodes"]];parent={}
 for i,n in enumerate(nodes):
  for k in n.get("children",[]):
   if k in parent:raise ValueError("multiple parents")
   parent[k]=i
 joints=set(k for s in j["skins"] for k in s["joints"]);names={nodes[k]["name"] for k in joints}
 if len(joints)!=350 or len(names)!=350:raise ValueError("unexpected rig")
 clip=next(a for a in j["animations"] if a["name"]=="Ground_Compact_H11_Test");dynamic=0
 for ch in clip["channels"]:
  t=ch["target"];kind=t["path"]
  if kind not in ("rotation","translation","scale"):continue
  a=clip["samplers"][ch["sampler"]]
  if a.get("interpolation","LINEAR") not in ("LINEAR","STEP"):raise ValueError("unsupported interpolation")
  values=acc(a["output"]);dynamic+=int(any(max(abs(x-y) for x,y in zip(values[0],v))>1e-5 for v in values[1:]));nodes[t["node"]][kind]=values[0]
 world={};active=set()
 def get(k):
  if k in world:return world[k]
  if k in active:raise ValueError("cyclic hierarchy")
  active.add(k);m=trs(nodes[k]);world[k]=mm(get(parent[k]),m) if k in parent else m;active.remove(k);return world[k]
 for k in range(len(nodes)):get(k)
 orient=lambda p:[-p[2],p[1],p[0]]
 lo=[math.inf]*3;hi=[-math.inf]*3;ext={};count=0
 for k,n in enumerate(nodes):
  if "mesh" not in n:continue
  for prim in j["meshes"][n["mesh"]]["primitives"]:
   a=prim["attributes"];pos=acc(a["POSITION"]);skin=j["skins"][n["skin"]] if "skin" in n else None
   if skin:
    js=skin["joints"];ib=acc(skin["inverseBindMatrices"]);mats=[mm(world[q],b) for q,b in zip(js,ib)];ids=acc(a["JOINTS_0"]);weights=acc(a["WEIGHTS_0"])
    if "JOINTS_1" in a or len(ib)!=len(js) or len(ids)!=len(pos) or len(weights)!=len(pos):raise ValueError("skin unsupported")
   for i,v in enumerate(pos):
    count+=1;name=None
    if skin:
     w=weights[i];q=ids[i];s=sum(w)
     if s<=0:raise ValueError("zero weights")
     p=[0.,0.,0.]
     for qi,wi in zip(q,w):
      if wi<=0:continue
      a=pt(mats[qi],v)
      for d in range(3):p[d]+=a[d]*wi/s
     name=nodes[js[q[max(range(4),key=lambda z:w[z])]]]["name"]
    else:p=pt(world[k],v)
    p=orient(p)
    for d in range(3):lo[d]=min(lo[d],p[d]);hi[d]=max(hi[d],p[d])
    if name:
     row=ext.setdefault(name,[0,p,p]);row[0]+=1
     if p[1]<row[1][1]:row[1]=p
     if p[1]>row[2][1]:row[2]=p
 if not all(map(math.isfinite,lo+hi)):raise ValueError("invalid bounds")
 rel=lambda p:[round(p[0],5),round(p[1]-lo[1],5),round(p[2],5)]
 markers={}
 for k in sorted(joints,key=lambda k:nodes[k]["name"]):
  name=nodes[k]["name"];row=ext.get(name);m={"parent":nodes[parent[k]].get("name") if k in parent else None,"origin":rel(orient(pt(world[k],[0,0,0])))}
  if row:m.update(count=row[0],low=rel(row[1]),high=rel(row[2]))
  markers[name]=m
 summary={"file":path.name,"joints":len(joints),"vertices":count,"clips":[a["name"] for a in j["animations"]],"dynamicGroundChannels":dynamic,"bounds":{"min":rel(lo),"max":rel(hi),"floorCorrection":round(-lo[1],5),"radius":round(max(36,math.hypot(max(abs(lo[0]),abs(hi[0])),max(abs(lo[2]),abs(hi[2])))+2),5)},"releaseAllowed":False}
 print("PRIVATE_MOUNT_SUMMARY "+json.dumps(summary))
 for name,m in markers.items():print("PRIVATE_MOUNT_MARKER "+json.dumps({"file":path.name,"name":name,**m}))
 return markers
if __name__=="__main__":
 if len(sys.argv)!=3:raise ValueError("desktop and mobile required")
 a,b=[audit(pathlib.Path(p)) for p in sys.argv[1:]]
 same=set(a)==set(b) and all(a[k]["parent"]==b[k]["parent"] for k in a)
 delta=max(math.dist(a[k]["origin"],b[k]["origin"]) for k in a.keys()&b.keys())
 print("PRIVATE_MOUNT_PARITY "+json.dumps({"sameNamesHierarchy":same,"maxGroundOriginDeltaM":delta,"releaseAllowed":False}))
 if not same or delta>.05:raise ValueError("desktop/mobile ground rig differs")
