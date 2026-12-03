import json,hashlib,shutil,re
from pathlib import Path
src=Path('wardrobe-input/eragon-inheritance-candidate.glb');dst=Path('assets/actors/eragon.glb')
b=src.read_bytes();assert hashlib.sha256(b).hexdigest()=='6d10d43d1d6897247b000788e608eedb248aec59e56d5df285efdb249f8b0e5a'
assert hashlib.sha256(dst.read_bytes()).hexdigest()=='853716b8faf17f7f3b18962e1cb3468a562dce3d7fc41f13d14624d350c3186a'
info={'bytes':len(b),'gitBlobSha':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest(),'sha256':hashlib.sha256(b).hexdigest(),'triangles':56332,'bones':69,'materials':13,'clips':['Idle','Walk','Run']}
shutil.copyfile(src,dst)
url='https://sketchfab.com/3d-models/medieval-clothing-free-4df74f937a074e8daa9b512dc600422e'
p=Path('assets/actors/export-files.json');d=json.loads(p.read_text());m=next(m for m in d['models'] if m['file'].endswith('eragon.glb'));m.update(info);m['sourceArchive']='Existing Eragon rig/body + user-approved Red_Ilya Medieval Clothing Free';p.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
p=Path('data/assets.json');d=json.loads(p.read_text());m=next(m for m in d['integratedCandidates'] if m['file'].endswith('eragon.glb'));m.update(info);m.update(wardrobeSource=url,status='inheritance-wardrobe-technical-candidate-awaiting-in-game-visual-QA',license='MakeHuman CC0 1.0 body; CMU motion terms; Red_Ilya outfit CC Attribution (see source)');m.setdefault('limitations',[]).append('New fitted outfit; shoulder/armhole and movement clipping need in-game inspection; face remains first-book candidate.');p.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
p=Path('assets/actors/README.md');p.write_text(p.read_text()+'\n## Eragon Inheritance wardrobe candidate\n\nRed_Ilya, [Medieval Clothing Free]('+url+'), CC Attribution as indicated on source listing. Adapted to the current Eragon rig, fitted to existing body, recalculated skin weights, 1K maps. Original body and motion attribution unchanged. Only Eragon modified; all NPC models unchanged. Technical candidate; no visual approval or full end-of-series anatomy claim.\n')
p=Path('docs/ERAGON-HERANCA.md');p.write_text(p.read_text()+'\n### Novo figurino — candidato técnico\nFBX original do usuário, 24.996 triângulos de roupa, 56.332 total; GLB 12,7 MB. Rig 22218e7c e dados Idle/Walk/Run preservados. Rosto e anatomia ainda não alterados. Inspeção de pose estática local; movimento, montaria, combate e mobile pendentes. NPCs preservados.\n')
def replace(path,pattern,repl):
 p=Path(path);s,n=re.subn(pattern,repl,p.read_text());assert n==1,(path,pattern,n);p.write_text(s)
replace('src/player/eragon.js',r'(../../assets/actors/eragon\.glb\?v=)[^"]+',r'\g<1>inheritance-wardrobe-v1')
replace('src/player/eragon.js',r'triangleCount: \d+','triangleCount: 56332')
for path,pat in [('src/main.js',r'(\./player/eragon\.js\?v=)([^"]+)'),('src/boot.js',r'(\./main\.js\?v=)([^"]+)'),('index.html',r'(\./src/boot\.js\?v=)([^"]+)')]:
 replace(path,pat,lambda m:m.group(1)+m.group(2)+'-inheritance-wardrobe-v1')
