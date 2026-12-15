// First playable district, an original interpretation of living elven architecture.
// World geometry and resident routes share these local coordinates.
export function osilonDistrictPlan(base,h){
 const x=base.x,z=base.z,at=(a,b)=>[x+a,h(x+a,z+b),z+b];
 const buildings=[
  {id:'hall',name:'Salão da Ramagem',a:-36,b:-42,r:7.3,ht:12,door:1,leaf:0x4e7357},
  {id:'growers',name:'Casa das Sementes',a:33,b:-44,r:6.4,ht:9.5,door:1,leaf:0x6f8050},
  {id:'weaving',name:'Oficina das Fibras',a:-39,b:43,r:5.8,ht:8.2,door:-1,leaf:0x9b8054},
  {id:'shelter',name:'Abrigo dos Caminhantes',a:31,b:43,r:6.1,ht:10,door:-1,leaf:0x547667}
 ].map(v=>({...v,position:at(v.a,v.b)}));
 const paths=[[[0,0],[0,-26],[-16,-29],[-36,-31],[-36,-42]],[[0,-26],[19,-32],[33,-33],[33,-44]],[[0,0],[0,26],[-18,30],[-39,32],[-39,43]],[[0,26],[14,31],[31,32],[31,43]],[[-57,4],[-33,7],[0,0],[30,6],[46,14]]];
 const node=(a,b,dwell,mode='idle',yaw)=>({position:at(a,b),dwell,mode,yaw,terrain:true});
 const residents=[
  {id:'osilon-lira',displayName:'Lira',profession:'Cultivadora',visualKey:'elfOsilon',speed:1.15,route:[node(27,-33,6,'Tend',-Math.PI/2),node(33,-33,.1),node(33,-39,4,'Inspect'),node(32,-30,1),node(19,-31,5,'Inspect'),node(24,-34,.1)]},
  {id:'osilon-taren',displayName:'Taren',profession:'Vigia da trilha',visualKey:'elfOsilon',speed:1.38,route:[node(-5,-25,3,'Watch',Math.PI/2),node(-24,-31,3,'Watch',Math.PI),node(-35,-32,4,'Greet',-.8),node(-49,-23,6,'Watch',1),node(-35,-21,.1)]},
  {id:'osilon-ienna',displayName:'Ienna',profession:'Tecelã',visualKey:'elfOsilon',speed:1.05,route:[node(-39,34,8,'Tend',Math.PI),node(-39,39,7,'Inspect',Math.PI),node(-39,33,.1),node(-31,31,3,'Greet',-1.6),node(-25,24,6,'Inspect'),node(-36,29,.1)]},
  {id:'osilon-vael',displayName:'Vael',profession:'Cuidador da casa',visualKey:'elfOsilon',speed:1.20,route:[node(31,37,6,'Inspect',Math.PI),node(31,30,.1),node(17,30,5,'Greet',1.4),node(9,25,2),node(20,22,4,'Watch',Math.PI),node(32,32,.1)]}
 ].map(v=>({...v,identityType:'original-osilon',heightM:1.82,scale:1,temperament:'civilian',clipMap:{Tend:'PickUp'}}));
 return {x,z,at,buildings,paths:paths.map(p=>p.map(([a,b])=>[x+a,z+b])),residents};
}

export function buildOsilonDistrict(T,root,plan,h,owned,materials,lowMemory=false){
 const group=new T.Group();group.name='Osilon · Bairro da Ramagem';root.add(group);
 const colliders=[],ring=new T.SphereGeometry(1,7,4),seg=new T.CylinderGeometry(.72,1,1,7);owned.add(ring);owned.add(seg);
 const mk=(color,more={})=>{const m=new T.MeshStandardMaterial({color,roughness:.94,...more});owned.add(m);return m;};
 const bark=materials.wall?.map?mk(0x9d8063,{map:materials.wall.map,normalMap:materials.wall.normalMap,roughnessMap:materials.wall.roughnessMap}):mk(0x71604c),heart=mk(0x503728),beam=mk(0x756447),copper=mk(0xaf8051),pathM=mk(0x9f8f6a,{map:materials.ground?.map||null,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),tileM=mk(0x685d4a),moss=mk(0x394e33),fiber=mk(0x9a8261),leaf=new Map(),glow=mk(0xfbb978,{emissive:0xf39e51,emissiveIntensity:.82});
 const plates=[],sprigs=[],lamps=[],forestBed=[],accent=[],understory=[],crowns=new Map();
 function foliageGeometry(clusters,minLength,maxLength){
  const vs=[],indices=[];
  for(let i=0;i<clusters;i++){
   const a=i*2.39996,q=i/clusters,L=minLength+(maxLength-minLength)*(.5+.5*Math.sin(i*4.29));
   const b0=[Math.sin(a)*q*.32,q*.21,Math.cos(a)*q*.26],x=b0[0],y=b0[1],z=b0[2];
   const W=L*.36,dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx,b=vs.length/3;
   vs.push(x,y,z, x+dx*L*.48+px*W,y+L*.46,z+dz*L*.48+pz*W,
    x+dx*L*.43,y+L*.57,z+dz*L*.43,
    x+dx*L*.48-px*W,y+L*.46,z+dz*L*.48-pz*W,
    x+dx*L*1.12,y+L*.64,z+dz*L*1.12);
   indices.push(b,b+1,b+2,b,b+2,b+3,b+1,b+4,b+2,b+2,b+4,b+3);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(indices);g.computeVertexNormals();owned.add(g);return g;
 }
 const herbGeo=foliageGeometry(9,.33,1.06),vineGeo=foliageGeometry(14,.52,1.38),crownGeo=foliageGeometry(17,.75,1.66);
 const leafM=(c)=>{if(!leaf.has(c))leaf.set(c,mk(c,{side:T.DoubleSide}));return leaf.get(c);};
 const part=(g,mat,px,py,pz,sx,sy,sz,parent=group)=>{const m=new T.Mesh(g,mat);m.position.set(px,py,pz);m.scale.set(sx,sy,sz);m.receiveShadow=true;parent.add(m);return m;};
 const link=(a,b,r,mat,parent=group)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),k=A.addScaledVector(v,.5),m=part(seg,mat,k.x,k.y,k.z,r,v.length(),r,parent);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;};
 let seed=2977;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(const line of plan.paths){
  const vertices=[],faces=[],uv=[];
  for(let i=1;i<line.length;i++){
   const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz),steps=Math.ceil(d/1.15),w=i===1?1.85:1.5;
   for(let j=0;j<=steps;j++){const u=j/steps,x=ax+dx*u,z=az+dz*u,jag=.13*Math.sin(x*1.7+z);for(const k of [-1,1]){const xx=x+k*(w+jag)*-dz/d,zz=z+k*(w+jag)*dx/d;vertices.push(xx,h(xx,zz)+.04,zz);uv.push(xx*.43,zz*.43);}if(j){const n=vertices.length/3-4;faces.push(n,n+2,n+1,n+1,n+2,n+3);}}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(faces);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();geo.computeBoundingSphere();owned.add(geo);const walk=new T.Mesh(geo,pathM);walk.material.side=T.DoubleSide;walk.receiveShadow=true;group.add(walk);
 }
 function box(x,z,xw,zw){colliders.push({minX:x-xw,maxX:x+xw,minZ:z-zw,maxZ:z+zw});}
 function layerRibs(parent,r,height){
  for(let i=0;i<12;i++){const a=2*Math.PI*i/12;
   const from=[Math.cos(a)*r*.96,.22,Math.sin(a)*r*.96],mid=[Math.cos(a)*r*.89,height*.56,Math.sin(a)*r*.89],top=[Math.cos(a)*r*.38,height*.91,Math.sin(a)*r*.38];
   if(Math.abs(from[0])<2&&from[2]*parent.userData.door>0)continue;
   link(from,mid,.25+i%3*.08,beam,parent);link(mid,top,.25,beam,parent);
  }
 }
 for(const b of plan.buildings){
  const [x,y,z]=b.position, r=b.r,d=b.door,q=b.ht;
  for(let i=0;i<(lowMemory?25:48);i++){const a=i*2.39996, rr=r+1.0+3.6*rand(),xx=x+Math.cos(a)*rr,zz=z+Math.sin(a)*rr;
   if(Math.abs(xx-x)<3.6&&(zz-z)*d>0)continue;
   const yy=h(xx,zz),sz=.15+rand()*.53;
   forestBed.push([xx,yy+.13,zz,sz*1.45,sz*.65,sz,a]);
   if(i%3===0)accent.push([xx+.09,yy+.39,zz,sz*.32,sz*.45,sz*.28,a]);
  }

  const house=new T.Group();house.name=b.name;house.position.set(x,y,z);house.userData.door=d;group.add(house);
  const shellCells=28;
  // Full-height open ring interrupted at the door and slit windows; walkable ground stays the shared heightfield.
  for(let i=0;i<shellCells;i++){
   const a=2*Math.PI*i/shellCells, aa=2*Math.PI*(i+1)/shellCells,
    mid=(a+aa)/2, sx=Math.cos(mid)*r,sz=Math.sin(mid)*r, door=Math.abs(sx)<2.65&&sz*d>0,window=!door&&i%5===0;
   const corners=(t0,t1,y0,y1,zr=1)=>{
    const v=[Math.cos(t0)*r*zr,y0,Math.sin(t0)*r*zr,Math.cos(t1)*r*zr,y0,Math.sin(t1)*r*zr,Math.cos(t0)*r*.84*zr,y1,Math.sin(t0)*r*.84*zr,Math.cos(t1)*r*.84*zr,y1,Math.sin(t1)*r*.84*zr];
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));owned.add(g);return g;
   };
   const add=(y0,y1,k)=>part(corners(a,aa,y0,y1,k),bark,0,0,0,1,1,1,house);
   if(window){add(-.2,1.25,1);add(2.75,q*.62,.97);}
   else add(door?3.8:-.23,q*.63,1);
   if(!door)box(x+sx,z+sz,Math.max(.6,r*.20*Math.abs(Math.sin(mid))),Math.max(.6,r*.20*Math.abs(Math.cos(mid))));
  }
  bark.side=T.DoubleSide;layerRibs(house,r,q);
  // Irregular wood branches carry layered faceted leaves instead of solid spherical roofs.
  for(let i=0;i<17;i++){
   const a=i*2.39996,t=.58+.35*rand(),outer=r*t,k=Math.cos(a),j=Math.sin(a);
   const Y=q*(.79+.32*rand()),xx=k*outer*.83,zz=j*outer*.84;
   if(i<9)link([k*r*.25,q*.55,j*r*.25],[xx,Y,zz],.19+rand()*.10,beam,house);
   const c=i%6===0?b.leaf+0x090600:b.leaf,kc=crowns.get(c)||[];
   const spread=(.90+rand()*.57)*r*.22;
   kc.push([x+xx,y+Y-.60,z+zz,spread,1.2+rand()*.65,spread,a]);
   if(i%2===0){kc.push([x+xx*.69,y+Y+.25,z+zz*.69,spread,.97,spread,a+1.3]);}
   crowns.set(c,kc);
  }
  // Continuous living cap catches the exposed wood roof without showing opaque canopy balls.
  const cap=new T.ConeGeometry(r*.72,1.75,20);owned.add(cap);
  part(cap,bark,0,q*.79,0,1,1,1,house);
  for(let i=0;i<8;i++){let a=i*2.39996;const A=[r*Math.cos(a),1.08,r*Math.sin(a)],B=[(r+2.6)*Math.cos(a+.21),.03,(r+2.6)*Math.sin(a+.21)];
   if(Math.abs(B[0])<3.6&&B[2]*d>0)continue;
   link(A,B,.43+rand()*.35,bark,house);const p=part(ring,moss,B[0],.12,B[2],1.35,.18,.9,house);p.rotation.y=a; }
  for(const a of [-1,1]){link([a*2.15,.03,d*(r-.12)],[a*1.88,2.9,d*(r-.56)],.39,beam,house);link([a*1.88,2.9,d*(r-.56)],[a*.68,4.2,d*(r-.92)],.28,beam,house);link([a*.68,4.2,d*(r-.92)],[0,4.3,d*(r-.88)],.28,beam,house);}
  // Low central furnishings are offset to leave a through-readable doorway.
  const altar=part(ring,heart,.74,.52,-d*2.55,1.88,.47,.75,house);
  part(ring,fiber,.8,.94,-d*2.52,1.9,.14,.81,house);box(x+.74,z-d*2.55,1.91,.79);
  for(const j of [-1,1]){const yy=h(x+j*2.58,z+d*(r+.25));lamps.push([x+j*2.58,yy,z+d*(r+.25)]);}
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
   const c=canvas.getContext('2d');
   if(c){c.fillStyle='#332d20';c.fillRect(0,0,256,64);
    c.strokeStyle='#9b8961';c.lineWidth=2;c.strokeRect(5,5,246,54);
    c.fillStyle='#eee2bc';c.font='bold 19px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(b.name,128,32,228);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;owned.add(map);
    const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide});owned.add(mat);const g=new T.PlaneGeometry(2.15,.54);owned.add(g);
    const sign=part(g,mat,0,3.25,d*(r-.10),1,1,1,house);if(d<0)sign.rotation.y=Math.PI;
   }
  }
 }
 // Harvest terrace as landscape; low crops do not obstruct the playable circuit.
 for(let i=0;i<4;i++)for(let j=0;j<(lowMemory?5:8);j++){
  const x=plan.x+17+i*1.5,z=plan.z-39-j*1.24,y=h(x,z);if(!Number.isFinite(y))continue;
  plates.push([x,y+.06,z,.65,.10,.51,0]);
  for(let k=0;k<3;k++)sprigs.push([x+(rand()-.5)*.65,y+.18,z+(rand()-.5)*.69,.20,.38,.12,rand()*Math.PI]);
 }
 for(const [a,z] of [[-13,-26],[14,-25],[-13,26],[13,25],[22,34],[-23,34]]){
  const [x,y,w]=plan.at(a,z);
  if(Math.hypot(a,z)>27)lamps.push([x,y,w]);
 }
 function batch(items,mat,geometry=ring){if(!items.length)return;const m=new T.InstancedMesh(geometry,mat,items.length),d=new T.Object3D();for(let i=0;i<items.length;i++){const [x,y,z,a,b,c,r]=items[i];d.position.set(x,y,z);d.scale.set(a,b,c);d.rotation.y=r;d.updateMatrix();m.setMatrixAt(i,d.matrix);}m.instanceMatrix.needsUpdate=true;m.receiveShadow=true;group.add(m);}
 batch(plates,heart);batch(sprigs,leafM(0x5e7845),herbGeo);
 for(let i=0;i<(lowMemory?55:110);i++){
   const a=i*2.39996,radius=34+23*rand(),x=plan.x+Math.cos(a)*radius,z=plan.z+Math.sin(a)*radius;
   if(plan.paths.some(path=>path.some(([u,v])=>Math.hypot(x-u,z-v)<3.2)))continue;
   const size=.34+rand()*.62,y=h(x,z);understory.push([x,y+.12,z,size*1.7,size*.46,size,a]);
 }
 batch(forestBed,leafM(0x596a3e),herbGeo);batch(accent,leafM(0x977850),herbGeo);batch(understory,leafM(0x627451),vineGeo);
 // One batch per cool/warm canopy palette, even after color variation.
 for(const [color,items] of crowns)batch(items,leafM(color),crownGeo);
 const lanterns=[];
 for(const [x,y,z] of lamps){link([x+.38,y,z],[x,y+2.1,z],.09,beam);link([x,y+2.1,z],[x-.52,y+1.76,z],.065,copper);lanterns.push([x-.52,y+1.64,z,.17,.23,.17,0]);}
 batch(lanterns,glow);
 // Consolidate original static architecture into shared-material batches.
 const all=[];group.traverse(n=>{if(n.isMesh&&!n.isInstancedMesh)all.push(n);});group.updateMatrixWorld(true);
 const bins=new Map(),inv=group.matrixWorld.clone().invert();
 for(const m of all){if(!bins.has(m.material))bins.set(m.material,[]);bins.get(m.material).push(m);}
 for(const [mat,list] of bins){const pos=[],uv=[],ind=[];for(const mesh of list){const g=mesh.geometry,a=g.attributes.position,t=g.attributes.uv,idx=g.index,off=pos.length/3,mm=inv.clone().multiply(mesh.matrixWorld),vv=new T.Vector3();for(let i=0;i<a.count;i++){vv.fromBufferAttribute(a,i).applyMatrix4(mm);pos.push(vv.x,vv.y,vv.z);uv.push(t?.getX(i)||0,t?.getY(i)||0);}for(let i=0;i<(idx?.count||a.count);i++)ind.push(off+(idx?idx.getX(i):i));mesh.parent.remove(mesh);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();g.computeBoundingSphere();owned.add(g);const m=new T.Mesh(g,mat);m.receiveShadow=true;m.name='Osilon · batch';group.add(m);
 }
 // Conservative roof bounds affect native mounted flight while leaving the landing circle clear.
 const canopyAt=(x,z,r)=>plan.buildings.reduce((top,b)=>Math.hypot(x-b.position[0],z-b.position[2])<b.r+3+r?Math.max(top,b.position[1]+b.ht*1.32):top,-Infinity);
 return {group,colliders,canopyAt,lanternCount:lanterns.length,buildings:plan.buildings.length};
}
