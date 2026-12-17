"""Extract rotation-only animation JSON from Ara3D bakes on the original ELEA rigs."""
import json, struct, sys, gzip
from pathlib import Path
def pack(source, output, aliases):
    raw=Path(source).read_bytes()
    n=struct.unpack_from('<I',raw,12)[0]
    gltf=json.loads(raw[20:20+n])
    def accessor(i):
        a=gltf['accessors'][i];v=gltf['bufferViews'][a['bufferView']]
        size={'SCALAR':1,'VEC4':4}[a['type']]
        assert a['componentType']==5126 and v.get('byteStride',size*4)==size*4
        return list(struct.unpack_from('<'+'f'*(size*a['count']),raw,28+n+v.get('byteOffset',0)+a.get('byteOffset',0)))
    clips=[]
    for clip in gltf['animations']:
        if clip['name'] not in aliases:continue
        name,upper=aliases[clip['name']]
        tracks=[]
        for c in clip['channels']:
            t=c['target'];bone=gltf['nodes'][t['node']].get('name','')
            if t['path']!='rotation' or upper and not any(s in bone.lower() for s in ['spine','arm','shoulder','hand','neck','head']):continue
            if upper and any(s in bone.lower() for s in ['thumb','finger','index','middle','pinky','ring']):continue
            s=clip['samplers'][c['sampler']]
            tracks.append(dict(name=bone+'.quaternion',type='quaternion',times=[round(x,6) for x in accessor(s['input'])],values=[round(x,5) for x in accessor(s['output'])]))
        assert tracks
        clips.append(dict(name=name,duration=max(max(t['times']) for t in tracks),tracks=tracks))
    assert len(clips)==len(aliases)
    Path(output).write_bytes(gzip.compress(json.dumps({'clips':clips},separators=(',',':'),ensure_ascii=False).encode(),mtime=0))
pack(sys.argv[1],'assets/animations/owner/eragon.json.gz',{
 'Ninja · no ar':('owner-ninja-air',False),'Ninja · aterrissagem':('owner-ninja-land',False),
 'Reação · golpe no peito':('hit',False),'Concentração da metamorfose':('owner-cast-start',True),
 'Arremesso do cajado':('owner-cast-release',True),'Bloqueio defensivo — entrada da proteção':('owner-ward',True),
})
pack(sys.argv[2],'assets/animations/owner/sloan.json.gz',{'Counter Give':('owner-counter-give',True)})
