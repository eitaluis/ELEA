// Audit only: the visual candidate is not integrated or a traversal permission.
export function auditRistvakStairs({start=Math.PI*.85,opening=[3,4],headroom=1.9}={}){
 const tau=2*Math.PI,sector=a=>Math.floor((((a+Math.PI/8)%tau+tau)%tau)/(tau/8)),floor=5.6,underside=floor-.22;
 const steps=Array.from({length:32},(_,j)=>({a:start+j*tau/32,b:start+j*tau/32+.22,y:j*5.6/32+.16}));
 const last=steps.at(-1),exitSector=sector(last.b+1e-5),exitGap=opening.includes(exitSector);
 let minHeadroom=Infinity,blockedSteps=[];
 for(const [i,s] of steps.entries()){
  let blocked=false;for(let k=0;k<=16;k++){const a=s.a+(s.b-s.a)*k/16;if(!opening.includes(sector(a))){minHeadroom=Math.min(minHeadroom,underside-s.y);if(underside-s.y<headroom)blocked=true;}}
  if(blocked)blockedSteps.push(i);
 }
 return {exitSector,exitGap,exitHeightDelta:floor-last.y,minHeadroom,blockedSteps,ready:!exitGap&&blockedSteps.length===0&&Math.abs(floor-last.y)<.2};
}
export function proposeRistvakStairAlignment(){
 const start=(-Math.PI/8+5*Math.PI/4)-(31*2*Math.PI/32+.22)-1e-6,opening=[1,2,3,4];
 return {start,opening,...auditRistvakStairs({start,opening}),status:"proposed-not-integrated"};
}

// Original octagonal design approved 02/12/2026. Model-only: do not register traversal until the summit foundation is validated.
// Surface candidate: Medieval Blocks 03, CC0, Rob Tuytel; UVs use 2m physical scale.
export function buildRistvakGeometry(lod="near"){
 const near=lod==="near",p=[],uv=[],c=[],groups={wall:0,roof:0,floor:0,stair:0,trim:0,rubble:0},supports={floors:[],stairs:[]},alignment=proposeRistvakStairAlignment();
 const tau=Math.PI*2, R=4.5,thick=.67,angle=i=>-Math.PI/8+i*tau/8;
 function tone(seed){return .82+.17*((Math.sin(seed*127.1+19.3)*43758.5453)%1+1)%1;}
 function face(a,b,d,e,seed,kind){const q=[a,b,d,a,d,e],u=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/2,v=Math.hypot(e[0]-a[0],e[1]-a[1],e[2]-a[2])/2,coords=[[0,0],[u,0],[u,v],[0,0],[u,v],[0,v]],t=tone(seed);for(let i=0;i<6;i++){p.push(...q[i]);uv.push(...coords[i]);c.push(t,t,t);}groups[kind]+=2;}
 function wedge(i,r0,r1,y0,y1,a=0,b=1,kind="wall",seed=1,inner0=r0-thick,inner1=r1-thick){
  const at=(r,y,t)=>{const x=(1-t)*Math.cos(angle(i))+t*Math.cos(angle(i+1)),z=(1-t)*Math.sin(angle(i))+t*Math.sin(angle(i+1));return [r*x,y,r*z];};
  const A=at(r0,y0,a),B=at(r0,y0,b),C=at(r1,y1,b),D=at(r1,y1,a),E=at(inner0,y0,a),F=at(inner0,y0,b),G=at(inner1,y1,b),H=at(inner1,y1,a);
  face(B,A,D,C,seed,kind);face(E,F,G,H,seed+1,kind);face(A,E,H,D,seed+2,kind);face(F,B,C,G,seed+3,kind);face(D,H,G,C,seed+4,kind);face(E,A,B,F,seed+5,kind);
 }
 // Width across vertices 9m; two inhabited-era levels remain, upper level fragmented.
 const rows=near?36:18,dy=18/rows;
 for(let i=0;i<8;i++)for(let j=0;j<rows;j++){
  const y=j*dy,end=y+dy,limit=[18,18,16.2,15.3,18,17.1,18,18][i];if(y>=limit)continue;
  const cuts=near||(i===3&&y<3)?4:2;for(let k=0;k<cuts;k++){
   let a=k/cuts,b=(k+1)/cuts;const middle=(a+b)/2;
   if(i===3&&middle>.24&&middle<.76&&y<2.8)continue;
   if((i===0||i===2||i===4||i===6)&&middle>.24&&middle<.76&&((y>=5.5&&y<7.5)||(y>=12&&y<14)))continue;
   if(near&&((i*23+j*17+k*7)%73===0)&&y>14)continue;
   const gap=near?.002:0,yr=near?.009:0,rad=R-(y/18)*.34,rad1=R-(end/18)*.34;
   wedge(i,rad,rad1,y+yr,Math.min(end-yr,limit),a+gap,b-gap,"wall",i*1000+j*17+k);
  }
 }
 // Restrained carved horizontal bands and projecting sill courses, no heraldry.
 for(const y of [0,3.05,8.8,15.05,17.65])for(let i=0;i<8;i++)if(!(i===3&&y===0)&&!(y>15&&[2,3,5].includes(i)))wedge(i,R-.34*y/18+.14,R-.34*y/18+.14,y,y+.20,0,1,"trim",300+i, R-.34*y/18-.72,R-.34*y/18-.72);
 // Ruined masonry steeple: asymmetrical surviving roof faces taper upward, broken edge remains.
 const roofH=[7.9,6.5,3.2,2.0,4.5,7.1,8,8],roofSteps=near?16:5;
 for(let i=0;i<8;i++)for(let j=0;j<roofSteps;j++){
  const y=j*8/roofSteps,end=Math.min((j+1)*8/roofSteps,roofH[i]);if(y>=roofH[i])continue;
  const r=t=>Math.max(.12,4.15*(1-t/8));wedge(i,r(y),r(end),18+y,18+end,0,1,"roof",900+i*17+j,Math.max(.02,r(y)-.28),Math.max(.02,r(end)-.28));
 }
 // Floors: octagonal sectors; second floor has a stair opening on west sector.
 function floor(y,skip){for(let i=0;i<8;i++){if(skip.includes(i))continue;const r=3.55,a=[Math.cos(angle(i))*r,y,Math.sin(angle(i))*r],b=[Math.cos(angle(i+1))*r,y,Math.sin(angle(i+1))*r],o=[0,y,0];face(b,a,o,o,40+i,"floor");supports.floors.push([b,a,o]);const low=q=>[q[0],q[1]-.22,q[2]];face(low(a),low(b),low(o),low(o),41+i,"floor");face(a,b,low(b),low(a),42+i,"floor");}}
 floor(.08,[]);floor(5.6,alignment.opening);floor(11.2,[0,1,3,4,5]);
 // Visible stone helical stair; collision and walkable levels deliberately not activated.
 if(near)for(let j=0;j<32;j++){const a=j/32*2*Math.PI+alignment.start,b=a+.22,r0=1.75,r1=3.3,y=j*5.6/32+.16,at=(r,t,h)=>[r*Math.cos(t),h,r*Math.sin(t)],A=at(r0,a,y),B=at(r1,a,y),C=at(r1,b,y),D=at(r0,b,y),low=q=>[q[0],q[1]-.18,q[2]];face(D,C,B,A,180+j,"stair");supports.stairs.push([D,C,B],[D,B,A]);face(A,B,low(B),low(A),181+j,"stair");face(B,C,low(C),low(B),182+j,"stair");face(C,D,low(D),low(C),183+j,"stair");face(D,A,low(A),low(D),184+j,"stair");}
 // Broken blocks retained within the footprint, no external clutter or implied battle loot.
 if(near)for(let j=0;j<15;j++){const a=j*2.399,r=2.9-(j%3)*.33,x=r*Math.cos(a),z=r*Math.sin(a),s=.13+(j%4)*.08,h=.12+(j%3)*.09;const A=[x-s,.1,z-s],B=[x+s,.1,z-s],C=[x+s,.1,z+s],D=[x-s,.1,z+s],hi=q=>[q[0]+.06,q[1]+h,q[2]-.03];face(A,B,hi(B),hi(A),j,"rubble");face(B,C,hi(C),hi(B),j+1,"rubble");face(C,D,hi(D),hi(C),j+2,"rubble");face(D,A,hi(A),hi(D),j+3,"rubble");face(hi(D),hi(C),hi(B),hi(A),j+4,"rubble");}
 return {positions:p,uvs:uv,colors:c,triangles:p.length/9,groups,supports};
}
export function surveyRistvakFoundation(heightAt,x,z,width=9){
 if(typeof heightAt!=="function"||!Number.isFinite(x)||!Number.isFinite(z)||!(width>=8&&width<=10))return null;
 const samples=[];for(let dx=-width/2;dx<=width/2;dx+=.25)for(let dz=-width/2;dz<=width/2;dz+=.25){const y=heightAt(x+dx,z+dz);if(!Number.isFinite(y))return null;samples.push(y);}
 const min=Math.min(...samples),max=Math.max(...samples),relief=max-min;
 return {x,z,width,min,max,relief,deck:max+.2,valid:max>1000&&relief<=5};
}
export function createRistvakModel(T,lod="near",maps={}){
 const v=buildRistvakGeometry(lod),g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(v.positions,3));g.setAttribute("uv",new T.Float32BufferAttribute(v.uvs,2));g.setAttribute("color",new T.Float32BufferAttribute(v.colors,3));g.computeVertexNormals();g.computeBoundingSphere();
 const mat=new T.MeshStandardMaterial({color:maps.map?0xffffff:0x9d9a91,vertexColors:true,roughness:1,map:maps.map??null,normalMap:maps.normalMap??null,roughnessMap:maps.roughnessMap??null,side:T.DoubleSide});
 const mesh=new T.Mesh(g,mat);mesh.name="Ristvak’baen — original approved design "+lod;mesh.castShadow=lod==="near";mesh.receiveShadow=true;
 return {mesh,triangles:v.triangles,dispose(){g.dispose();mat.dispose();}};
}
