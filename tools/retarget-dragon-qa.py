#!/usr/bin/env python3
"""Offline rotation-only GLB donor transfer. Explicit bone map; QA output, never production."""
import argparse, copy, hashlib, json, math, struct
from pathlib import Path

I = (0., 0., 0., 1.)
def unit(q):
    n = math.sqrt(sum(x*x for x in q))
    if not math.isfinite(n) or n < 1e-8: raise ValueError('Invalid quaternion')
    return tuple(x/n for x in q)
def inv(q): return (-q[0], -q[1], -q[2], q[3])
def mul(a,b):
    x,y,z,w=a; X,Y,Z,W=b
    return (w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z)
def read(path):
    b=Path(path).read_bytes(); magic,version,size=struct.unpack_from('<4sII',b)
    if (magic,version,size)!=(b'glTF',2,len(b)): raise ValueError('Not GLB 2')
    n,t=struct.unpack_from('<I4s',b,12); end=20+n
    if t!=b'JSON': raise ValueError('Missing JSON')
    j=json.loads(b[20:end]); k,t=struct.unpack_from('<I4s',b,end)
    if t!=b'BIN\0' or end+8+k!=len(b) or len(j['buffers'])!=1 or 'uri' in j['buffers'][0]: raise ValueError('Expected embedded BIN')
    return j,bytearray(b[end+8:end+8+k]),hashlib.sha256(b).hexdigest()
def rig(j):
    if len(j['skins'])!=1: raise ValueError('Expected one skin')
    nodes=j['nodes']; parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
    names={}; world={}
    for i in j['skins'][0]['joints']:
        name=nodes[i].get('name')
        if not name or name in names: raise ValueError('Unnamed or duplicate joint')
        names[name]=i
    def orientation(i):
        if i not in world:
            n=nodes[i]; s=n.get('scale',[1,1,1])
            if 'matrix' in n or any(v<=0 for v in s) or max(s)-min(s)>1e-6: raise ValueError('Unsupported matrix or scale in rig ancestry')
            world[i]=unit(mul(orientation(parents[i]) if i in parents else I,unit(n.get('rotation',I))))
        return world[i]
    for i in names.values(): orientation(i)
    return names,world
def accessor(j,b,i,kind):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; width={'SCALAR':1,'VEC4':4}[kind]
    if a['componentType']!=5126 or a['type']!=kind or 'sparse' in a or v['buffer']!=0: raise ValueError('Unsupported animation accessor')
    off=v.get('byteOffset',0)+a.get('byteOffset',0); stride=v.get('byteStride',4*width)
    if a['count']<1 or stride<4*width or off+(a['count']-1)*stride+4*width>min(len(b),v.get('byteOffset',0)+v['byteLength']): raise ValueError('Accessor out of range')
    values=[struct.unpack_from('<'+'f'*width,b,off+k*stride) for k in range(a['count'])]
    if not all(math.isfinite(x) for row in values for x in row): raise ValueError('Nonfinite animation')
    return values
def append(j,b,values,kind):
    b.extend(b'\0'*(-len(b)%4)); off=len(b); width=len(values[0]); raw=b''.join(struct.pack('<'+'f'*width,*v) for v in values); b.extend(raw)
    views=j.setdefault('bufferViews',[]); views.append({'buffer':0,'byteOffset':off,'byteLength':len(raw)})
    a={'bufferView':len(views)-1,'componentType':5126,'count':len(values),'type':kind}
    if kind=='SCALAR': a.update(min=[values[0][0]],max=[values[-1][0]])
    acc=j.setdefault('accessors',[]); acc.append(a); return len(acc)-1
def transfer(source,target,mapping,clips):
    sj,sb,sh=source; tj,tb,th=target; j=copy.deepcopy(tj); b=bytearray(tb)
    sn,sw=rig(sj); tn,tw=rig(tj)
    if not mapping or len(set(mapping.values()))!=len(mapping) or not set(mapping)<=set(tn) or not set(mapping.values())<=set(sn): raise ValueError('Map must be nonempty, one-to-one, exact joint names (target: source)')
    if not clips or len(set(clips))!=len(clips): raise ValueError('Choose distinct source clips')
    lookup={a['name']:a for a in sj['animations']}; existing={a.get('name') for a in j.get('animations',[])}
    report={'status':'rotation-only-qa-not-released','sourceSha256':sh,'targetSha256':th,'map':mapping,'clips':[]}
    for name in clips:
        a=lookup[name]; out={'name':'Donor_QA_'+name,'samplers':[],'channels':[]}; tracks={}
        if out['name'] in existing: raise ValueError('QA clip already exists')
        for ch in a['channels']:
            if ch['target']['path']!='rotation': continue
            node=ch['target']['node']
            if node in tracks: raise ValueError('Duplicate rotation channel')
            tracks[node]=a['samplers'][ch['sampler']]
        for t,s in mapping.items():
            si,ti=sn[s],tn[t]
            if si not in tracks: continue
            tr=tracks[si]; mode=tr.get('interpolation','LINEAR')
            if mode not in ('LINEAR','STEP'): raise ValueError('Unsupported interpolation')
            times=accessor(sj,sb,tr['input'],'SCALAR'); src=accessor(sj,sb,tr['output'],'VEC4')
            if len(times)!=len(src) or times[0][0]<0 or any(y[0]<=x[0] for x,y in zip(times,times[1:])): raise ValueError('Invalid key times')
            sr=unit(sj['nodes'][si].get('rotation',I)); tar=unit(tj['nodes'][ti].get('rotation',I)); axes=unit(mul(inv(tw[ti]),sw[si])); values=[]
            for q in src:
                delta=mul(inv(sr),unit(q)); result=unit(mul(tar,mul(mul(axes,delta),inv(axes))))
                if values and sum(x*y for x,y in zip(values[-1],result))<0: result=tuple(-x for x in result)
                values.append(result)
            inp=append(j,b,times,'SCALAR'); output=append(j,b,values,'VEC4'); out['channels'].append({'sampler':len(out['samplers']),'target':{'node':ti,'path':'rotation'}}); out['samplers'].append({'input':inp,'output':output,'interpolation':mode})
        if not out['channels']: raise ValueError('No mapped rotation channels in '+name)
        j.setdefault('animations',[]).append(out); report['clips'].append({'name':out['name'],'tracks':len(out['channels'])})
    j['buffers'][0]['byteLength']=len(b); raw=json.dumps(j,separators=(',',':')).encode(); raw+=b' '*(-len(raw)%4); b.extend(b'\0'*(-len(b)%4)); result=struct.pack('<4sII',b'glTF',2,28+len(raw)+len(b))+struct.pack('<I4s',len(raw),b'JSON')+raw+struct.pack('<I4s',len(b),b'BIN\0')+b
    report['outputSha256']=hashlib.sha256(result).hexdigest(); return result,report

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('source'); p.add_argument('target'); p.add_argument('--map',required=True); p.add_argument('--clips',nargs='+',required=True); p.add_argument('--output',required=True); a=p.parse_args()
    out=Path(a.output); report=out.with_suffix('.report.json')
    if out.exists() or report.exists(): raise SystemExit('Refusing to overwrite existing QA files')
    result,meta=transfer(read(a.source),read(a.target),json.loads(Path(a.map).read_text()),a.clips)
    out.write_bytes(result); report.write_text(json.dumps(meta,indent=2)+'\n'); print(json.dumps(meta,indent=2))
if __name__=='__main__': main()
