// Original game interpretation of agricultural Osilon. Render and routing share the continuous heightfield.
const roads=[
 [[-18,30],[-20,49],[-21,65],[-23,81],[-19,103],[-13,116],[-9,117],[19,119],[45,120]],
 [[14,31],[15,49],[19,64],[24,77],[34,77],[36,86],[53,94],[54,109],[45,120]],
 [[-23,81],[-16,83],[3,82],[24,77]],
 [[-19,103],[-9,101],[12,101],[31,101],[53,94]],
];
const beds=[[-8,89],[9,89],[-7,96],[10,96]];
const valley=(a,b)=>Math.hypot((a-8)/51,(b-94)/38);
export function osilonTerraceTrees(a,b,r){
 return valley(a,b)<1+Math.min(.21,r*.08)||roads.some(line=>line.slice(1).some(([X,Z],i)=>{
  const [x,z]=line[i],dx=X-x,dz=Z-z,t=Math.min(1,Math.max(0,((a-x)*dx+(b-z)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(a-x-dx*t,b-z-dz*t)<3.7+3.2*r;
 }));
}
export function osilonTerraceElevation(a,b,y){
 const q=Math.max(0,Math.min(1,(1.21-valley(a,b))/.78)),t=q*q*(3-2*q);
 return y*(1-t)+t*(-1.45+.028*(a-4)+.042*(b-91));
}
export function osilonTerracePlan(base,h){
 const {x,z}=base,at=(a,b)=>[x+a,h(x+a,z+b),z+b];
 const N=(a,b,dwell,mode='idle',yaw)=>({position:at(a,b),dwell,mode,yaw,terrain:true});
 const residents=[
  ['seren','Seren','Colhedora',1.06,[N(-19,103,1),N(-8,101,6,'Tend',Math.PI),N(8,101,8,'Tend',Math.PI),N(2,107,4,'Inspect'),N(-16,106,3,'Greet')]],
  ['maelor','Maelor','Vigia da copa',1.3,[N(45,120,8,'Watch',.8),N(54,109,.1),N(53,94,5,'Greet'),N(36,86,4,'Inspect'),N(41,101,3,'Watch')]],
  ['nera','Nera','Guardadora da água',.97,[N(-20,81,.1),N(4,82,5,'Watch'),N(24,77,.1),N(30,78,7,'Inspect'),N(24,80,.1),N(23,94,.1),N(21,103,6,'Inspect'),N(-17,104,5,'Inspect'),N(-20,94,.1)]],
 ].map(([id,displayName,profession,speed,route])=>({id:'osilon-'+id,displayName,profession,speed,route,identityType:'original-osilon',visualKey:'elfOsilon',heightM:1.82,scale:1,temperament:'civilian',clipMap:{Tend:'PickUp'}}));
 const landmarks=[['terraces','Socalcos Cantantes',2,83],['water','Fonte dos Socalcos',30,79],['gathering','Pavilhão da Colheita',-6,111],['lookout','Mirante das Copas',45,120]].map(([id,name,a,b])=>({id:'osilon-'+id,name,position:at(a,b)}));
 return {x,z,at,center:at(12,97),landmarks,residents,paths:roads.map(p=>p.map(([a,b])=>[x+a,z+b]))};
}
export function buildOsilonTerraces(T,root,p,h,owned,lowMemory=false,materials={}){
 const group=new T.Group();group.name='Osilon · Socalcos Cantantes';root.add(group);
 const bins=new Map(),O=new T.Object3D(),axis=new T.Vector3(0,1,0);
 function mat(c,opt={}){const m=new T.MeshStandardMaterial({color:c,roughness:.92,...opt});owned.add(m);return m;}
 const dirt=mat(materials.ground?.map?0xb4a17b:0x92805a,{map:materials.ground?.map||null,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),wood=mat(materials.wall?.map?0xa08267:0x766049,{map:materials.wall?.map||null}),plank=mat(0xb08b5e),soil=mat(0x483a2b),rock=mat(0x68785f),green=mat(0x7f9a4c),amber=mat(0xd5ad58),leaf=mat(0x537951),water=mat(0x427369,{roughness:.38,metalness:.13}),light=mat(0xffb76b,{emissive:0xfcae59,emissiveIntensity:.78});
 const box=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,0),pole=new T.CylinderGeometry(.74,1,1,7),shoot=new T.BufferGeometry();
 const leaves=[],leafIndices=[];
 for(let i=0;i<6;i++){const a=i*2.39996,c=Math.cos(a),s=Math.sin(a),k=leaves.length/3,y=.43+i*.10;leaves.push(0,-.42,0,c*.52-s*.22,y*.57,s*.52+c*.22,c*.56+s*.22,y*.57,s*.56-c*.22,c*(.82-i*.06),y-.1,s*(.82-i*.06));leafIndices.push(k,k+1,k+2,k+2,k+1,k+3);}
 shoot.setAttribute("position",new T.Float32BufferAttribute(leaves,3));shoot.setIndex(leafIndices);shoot.computeVertexNormals();green.side=amber.side=T.DoubleSide;
 for(const g of [box,ball,pole,shoot])owned.add(g);
 function part(g,m,v,s,r=0,q=null){
  let b=bins.get(m);if(!b)bins.set(m,b=new Map());let l=b.get(g);if(!l)b.set(g,l=[]);
  O.position.fromArray(v);O.scale.fromArray(s);if(q)O.quaternion.copy(q);else O.rotation.set(0,r,0);O.updateMatrix();l.push(O.matrix.clone());
 }
 function link(a,b,r){
  const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),l=d.length();
  part(pole,wood,A.addScaledVector(d,.5).toArray(),[r,l,r],0,new T.Quaternion().setFromUnitVectors(axis,d.normalize()));
 }
 const at=(a,b,y=0)=>{const v=p.at(a,b);v[1]+=y;return v;};
 const pos=[],ind=[];
 for(const line of p.paths)for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],[c,d]=line[i],dx=c-a,dz=d-b,L=Math.hypot(dx,dz),n=Math.ceil(L/.75);
  for(let j=0;j<=n;j++){
   const q=j/n,x=a+dx*q,z=b+dz*q,w=1.52+.18*Math.sin(x*.82+z);
   for(const s of [-1,1]){const X=x-s*w*dz/L,Z=z+s*w*dx/L;pos.push(X,h(X,Z)+.055,Z);}
   if(j){const k=pos.length/3-4;ind.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
 }
 for(const l of p.paths)for(const [x,z] of l){
  let k=pos.length/3;pos.push(x,h(x,z)+.057,z);
  for(let i=0;i<12;i++){const a=i*Math.PI/6,A=x+Math.cos(a)*1.49,B=z+Math.sin(a)*1.49;pos.push(A,h(A,B)+.057,B);ind.push(k,k+i+1,k+((i+1)%12)+1);}
 }
 const uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]*.43,pos[i+2]*.43);
 const geo=new T.BufferGeometry();geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ind);geo.computeVertexNormals();owned.add(geo);const trail=new T.Mesh(geo,dirt);trail.receiveShadow=true;group.add(trail);
 for(const [a,b] of beds){
  for(let i=-4;i<=4;i++)for(let row=-1;row<=1;row++){
   const u=a+i*1.14,v=b+row*1.12;part(ball,soil,at(u,v,.16),[.93,.43,.68],i*.45);
   if(lowMemory&&i%2&&row!==0)continue;
   for(let k=0;k<3;k++)part(shoot,(i+row+20)%4?green:amber,at(u+Math.sin(k*2.1)*.21,v+Math.cos(k*2.1)*.23,.53),[.49,.79+k%2*.26,.46],k*1.7);
  }
  for(const side of [-1,1])for(let i=-4;i<=4;i++)part(ball,rock,at(a+i*1.14,b+side*1.98,.2),[.74,.45,.43],.45*i);
 }
 const colliders=[],[cx,cy,cz]=p.at(-6,111);
 function block([x,,z],r){colliders.push({minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r});}
 for(const s of [-1,1])for(const t of [-1,1]){
  const g=at(-6+s*3.6,111+t*2.7), k=[g[0]-s*.28,cy+3.3,g[2]-t*.31],v=[cx+s*.85,cy+5.4,cz+t*.72];link(g,k,.24);link(k,v,.24);block(g,.27);
 }
 for(let i=0;i<23;i++){const a=i*2.39996,r=1.2+2.8*((i*13)%23)/23;part(ball,i%3?leaf:green,[cx+r*Math.cos(a),cy+4.65+.70*Math.sin(i),cz+r*.82*Math.sin(a)],[1.82,.46,1.47],a);}
 for(let i=0;i<13;i++){const a=i*Math.PI*2/13;part(ball,rock,at(30+Math.cos(a)*1.62,82+Math.sin(a)*1.62,.48),[.62,.57,.58],a);}
 part(pole,water,at(30,82,.47),[1.57,.13,1.57]);block(at(30,82),1.94);
 for(let i=0;i<=8;i++){const a=41+i,b=123+.38*Math.sin(i);part(ball,rock,at(a,b,.32),[.72,.68,.49],i);block(at(a,b),.44);}
 for(const [a,b] of [[-19,56],[17,59],[-25,82],[24,74],[-18,106],[0,109],[33,103],[44,122],[49,117]]){
  link(at(a,b),at(a,b,2),.09);part(ball,light,at(a,b,1.73),[.19,.32,.19]);
 }
 for(const [a,b] of [[-14,111],[1,114],[50,121]]){
  part(box,plank,at(a,b,.50),[2.05,.17,.52]);for(const s of [-1,1])part(box,wood,at(a+s*.76,b,.22),[.14,.54,.47]);
 }
 for(const [m,B] of bins)for(const [g,l] of B){const mesh=new T.InstancedMesh(g,m,l.length);l.forEach((M,i)=>mesh.setMatrixAt(i,M));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);}
 const canopyAt=(x,z,r)=>Math.hypot(cx-x,cz-z)<5+r?cy+5.95:-Infinity;
 return {group,canopyAt,colliders,draws:group.children.length};
}
