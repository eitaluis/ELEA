"""Resize only new wardrobe textures to 1024px; retain all GLB non-image data."""
import io, json, struct, sys
from pathlib import Path
from PIL import Image
import numpy as np

def optimize(src, dest):
    data=src.read_bytes()
    magic,version,total,jlen,jtype=struct.unpack_from('<4sIIII',data)
    assert magic==b'glTF' and version==2 and total==len(data) and jtype==0x4e4f534a
    doc=json.loads(data[20:20+jlen]); blen,btype=struct.unpack_from('<II',data,20+jlen)
    assert btype==0x004e4942 and len(doc['buffers'])==1 and 28+jlen+blen==len(data)
    binary=data[28+jlen:]
    roles={}
    for mat in doc['materials']:
        if not mat.get('name','').startswith('Red_Ilya_'):continue
        pbr=mat.get('pbrMetallicRoughness',{})
        for role,info in [('base',pbr.get('baseColorTexture')),('orm',pbr.get('metallicRoughnessTexture')),('normal',mat.get('normalTexture'))]:
            if info is None:continue
            i=doc['textures'][info['index']]['source']; view=doc['images'][i]['bufferView']
            assert view not in roles or roles[view]==role
            roles[view]=role
    assert len(roles)==12, f'Expected 12 garment textures, got {len(roles)}'
    for a in doc['accessors']:
        assert a.get('bufferView') not in roles
        for q in a.get('sparse',{}).values():
            if isinstance(q,dict):assert q.get('bufferView') not in roles
    buf=bytearray(); report=[]
    for i,v in enumerate(doc['bufferViews']):
        assert v['buffer']==0 and not v.get('extensions')
        offset=v.get('byteOffset',0); chunk=binary[offset:offset+v['byteLength']]
        assert len(chunk)==v['byteLength']
        if i in roles:
            role=roles[i]; img=Image.open(io.BytesIO(chunk)); old=img.size; img.thumbnail((1024,1024),Image.Resampling.LANCZOS)
            out=io.BytesIO()
            if role=='base':
                assert img.mode=='RGB' or img.mode=='RGBA' and img.getchannel('A').getextrema()==(255,255)
                img.convert('RGB').save(out,'JPEG',quality=90,optimize=True)
                mime='image/jpeg'
            elif role=='normal':
                a=np.asarray(img.convert('RGB'),dtype=np.float32)/127.5-1
                a=a/np.maximum(np.linalg.norm(a,axis=2,keepdims=True),1e-6)
                Image.fromarray(np.uint8(np.clip((a+1)*127.5+.5,0,255))).save(out,'PNG',optimize=True)
                mime='image/png'
            else:
                img.convert('RGB').save(out,'PNG',optimize=True); mime='image/png'
            for im in doc['images']:
                if im.get('bufferView')==i:im['mimeType']=mime
            new=out.getvalue(); report.append({'role':role,'from':old,'to':img.size,'bytes_before':len(chunk),'bytes_after':len(new)});chunk=new
        buf.extend(b'\0'*(-len(buf)%4));v['byteOffset']=len(buf);v['byteLength']=len(chunk);buf.extend(chunk)
        if i not in roles:assert bytes(buf[v['byteOffset']:v['byteOffset']+v['byteLength']])==binary[offset:offset+v['byteLength']]
    buf.extend(b'\0'*(-len(buf)%4));doc['buffers'][0]['byteLength']=len(buf)
    j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    dest.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(j)+len(buf))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf)
    assert dest.stat().st_size < src.stat().st_size
    return {'input':src.stat().st_size,'output':dest.stat().st_size,'textures':report}

if __name__=='__main__':
    for arg in sys.argv[1:]:
        src=Path(arg); dest=src.with_name(src.stem+'-optimized.glb'); report=optimize(src,dest);dest.with_suffix('.json').write_text(json.dumps(report,indent=2));print('OPTIMIZED',src.name,json.dumps(report),flush=True)
