"""Extract only the validated joint curves; do not export meshes, skins, textures or morph weights."""
import json, struct, zipfile, sys, hashlib, math
from pathlib import Path
EXPECTED={'Pick up (ground)','Put down / drop (ground)','Carry idle','Carry walk'}
ACTORS={'npc-worker-male','npc-villager-female','npc-healer-elder','npc-young-villager'}
def extract(b):
    magic,ver,total,n,typ=struct.unpack_from('<4sIIII',b)
    assert (magic,ver,total,typ)==(b'glTF',2,len(b),0x4e4f534a)
    src=json.loads(b[20:20+n]); size,kind=struct.unpack_from('<II',b,20+n)
    assert kind==0x004e4942 and len(src['buffers'])==1
    data=b[28+n:28+n+size]
    ids=sorted({i for s in src['skins'] for i in s['joints']}); mapping={i:k for k,i in enumerate(ids)}
    nodes=[{'name':src['nodes'][i]['name']} for i in ids]
    assert len(nodes)==66 and len({n['name'] for n in nodes})==66
    dst={'asset':{'version':'2.0','generator':'ELEA Ara bone animation extraction'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'animations':[],'accessors':[],'bufferViews':[],'buffers':[{'byteLength':0}]}
    payload=bytearray();mapped={};original={}
    def accessor(i):
        if i in mapped:return mapped[i]
        a=dict(src['accessors'][i]);v=src['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and not a.get('sparse') and not v.get('byteStride') and v['buffer']==0
        count=a['count'];width={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']];start=v.get('byteOffset',0)+a.get('byteOffset',0);length=count*width*4
        assert start+length<=v.get('byteOffset',0)+v['byteLength']
        raw=data[start:start+length];assert len(raw)==length and all(math.isfinite(x[0]) for x in struct.iter_unpack('<f',raw))
        payload.extend(b'\0'*(-len(payload)%4));a['bufferView']=len(dst['bufferViews']);a['byteOffset']=0
        dst['bufferViews'].append({'buffer':0,'byteOffset':len(payload),'byteLength':length});payload.extend(raw)
        mapped[i]=len(dst['accessors']);dst['accessors'].append(a);original[mapped[i]]=raw;return mapped[i]
    for clip in src['animations']:
        if clip['name'] not in EXPECTED:continue
        out={'name':clip['name'],'samplers':[],'channels':[]}
        for ch in clip['channels']:
            t=ch['target'];node=t['node'];path=t['path']
            if path=='weights':continue
            assert node in mapping and path in ('rotation','translation')
            s=clip['samplers'][ch['sampler']];assert s.get('interpolation','LINEAR')=='LINEAR'
            inp,oup=accessor(s['input']),accessor(s['output']);assert dst['accessors'][inp]['count']==dst['accessors'][oup]['count']
            out['channels'].append({'sampler':len(out['samplers']),'target':{'node':mapping[node],'path':path}});out['samplers'].append({'input':inp,'output':oup,'interpolation':'LINEAR'})
        assert len(out['channels'])==67;dst['animations'].append(out)
    assert {a['name'] for a in dst['animations']}==EXPECTED
    for i,raw in original.items():
        v=dst['bufferViews'][dst['accessors'][i]['bufferView']];assert bytes(payload[v['byteOffset']:v['byteOffset']+v['byteLength']])==raw
    payload.extend(b'\0'*(-len(payload)%4));dst['buffers'][0]['byteLength']=len(payload)
    j=json.dumps(dst,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    return struct.pack('<4sII',b'glTF',2,28+len(j)+len(payload))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(payload),0x004e4942)+payload
def main():
    archive=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
    manifest={'sourceRun':46586775181,'sourceArtifact':15458220055,'sourceArchiveSha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'clips':sorted(EXPECTED),'models':{}}
    assert manifest['sourceArchiveSha256']=='2907f0c82a81a72c9bb7cece67d18803d46e748275b18bae16894a9f252f67ae'
    with zipfile.ZipFile(archive) as z:
        review=json.loads(z.read('npc-action-review/rig-review.json'));assert set(review)==ACTORS and all(x['sameLocalBind'] and not x['missingClips'] for x in review.values())
        for actor in sorted(ACTORS):
            paths=[n for n in z.namelist() if n.startswith('build/npc-actions/'+actor+'/') and n.endswith('.glb')];assert len(paths)==1
            b=z.read(paths[0]);compact=extract(b);dest=out/(actor+'.glb');dest.write_bytes(compact)
            manifest['models'][actor]={'bytes':len(compact),'sourceBytes':len(b),'sha256':hashlib.sha256(compact).hexdigest(),'sourceSha256':hashlib.sha256(b).hexdigest(),'jointTracksPerClip':67}
    (out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps(manifest,indent=2))
if __name__=='__main__':main()
