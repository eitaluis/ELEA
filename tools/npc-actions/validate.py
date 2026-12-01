"""Conservative rig compatibility gate. Review outputs only."""
import json,struct
from pathlib import Path
EXPECTED={'Pick up (ground)','Put down / drop (ground)','Carry idle','Carry walk'}
def glb(p):
 b=p.read_bytes();magic,v,total,n,typ=struct.unpack_from('<4sIIII',b);assert (magic,v,total,typ)==(b'glTF',2,len(b),0x4e4f534a),p;return json.loads(b[20:20+n])
def skeleton(j):
 nodes=j['nodes'];ids={i for s in j.get('skins',[]) for i in s['joints']};assert ids
 parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
 result={}
 for i in ids:
  n=nodes[i];name=n['name'];assert name not in result;parent=parents.get(i)
  result[name]=(nodes[parent]['name'] if parent in ids else None,n.get('translation',[0,0,0]),n.get('rotation',[0,0,0,1]),n.get('scale',[1,1,1]),n.get('matrix'))
 return result
def same(a,b):
 if a.keys()!=b.keys():return False
 for k in a:
  x,y=a[k],b[k]
  if x[0]!=y[0] or x[4] is not None or y[4] is not None:return False
  if any(max(abs(p-q) for p,q in zip(x[i],y[i]))>.001 for i in (1,3)):return False
  if abs(sum(p*q for p,q in zip(x[2],y[2])))<.9999:return False
 return True
out=Path('npc-action-review');out.mkdir(exist_ok=True);report={}
for key in ['npc-worker-male','npc-villager-female','npc-healer-elder','npc-young-villager']:
 src=Path('assets/actors')/(key+'.glb');candidates=list((Path('build/npc-actions')/key).rglob('*.glb'))
 if len(candidates)!=1:raise RuntimeError(f'{key}: expected one GLB, got {candidates}')
 target=glb(src);candidate=glb(candidates[0]);a,b=skeleton(target),skeleton(candidate);clips={x['name']:len(x['channels']) for x in candidate.get('animations',[])}
 report[key]={'bytes':candidates[0].stat().st_size,'targetJoints':len(a),'exportJoints':len(b),'sameLocalBind':same(a,b),'clips':clips,'missingClips':sorted(EXPECTED-set(clips))}
 print('NPC_ACTION_RIG',key,json.dumps(report[key]),flush=True)
(out/'rig-review.json').write_text(json.dumps(report,indent=2))
if any(x['missingClips'] or not x['sameLocalBind'] for x in report.values()):raise SystemExit('Bind or clip gate failed; retarget required.')
