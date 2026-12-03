// Original approved Brom design. No default body dimensions or bone guesses; measured profile required.
export function buildSaddleGeometry(profile){
 // Fit profile is measured on the real dragon in the seat-local frame, not generated from its bounding box.
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),norm=a=>{const n=Math.hypot(...a);if(n<1e-8)throw Error("degenerate saddle fit");return mul(a,1/n);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const mark=m=>m&&vec(m.p)&&vec(m.n)&&Math.abs(Math.hypot(...m.n)-1)<.01;
 const required=["neckLoop","bellyFront","bellyBack","legLeft","legRight","chestStem","chestLeft","chestRight"];
 if(!profile||!Array.isArray(profile.panels)||profile.panels.length!==3||!required.every(k=>profile.straps?.[k]))throw Error("Three fitted panels and all Brom harness paths required");
 const pos=[],uv=[],groups={panels:0,edges:0,straps:0};
 function face(a,b,c,d,kind){const u=Math.hypot(...sub(b,a))/.4,v=Math.hypot(...sub(d,a))/.4;for(const [p,t] of [[a,[0,0]],[b,[u,0]],[c,[u,v]],[a,[0,0]],[c,[u,v]],[d,[0,v]]]){pos.push(...p);uv.push(...t);}groups[kind]+=2;}
 const thickness=profile.paddingThickness??.045;if(!Number.isFinite(thickness)||thickness<.02||thickness>.10)throw Error("thin padding outside approved profile");
 for(const grid of profile.panels){
   if(!Array.isArray(grid)||grid.length<3||grid.length>32||!Array.isArray(grid[0])||grid[0].length<3||grid[0].length>32||grid.some(r=>r.length!==grid[0].length||!r.every(mark)))throw Error("invalid measured panel");
   const w=grid[0].length,h=grid.length,at=(i,j,top)=>add(grid[i][j].p,mul(grid[i][j].n,top?thickness:.008));
   for(let i=0;i<h-1;i++)for(let j=0;j<w-1;j++){face(at(i,j,true),at(i+1,j,true),at(i+1,j+1,true),at(i,j+1,true),"panels");face(at(i,j,false),at(i,j+1,false),at(i+1,j+1,false),at(i+1,j,false),"panels");}
   for(let j=0;j<w-1;j++)for(const i of [0,h-1])face(at(i,j,true),at(i,j+1,true),at(i,j+1,false),at(i,j,false),"edges");
   for(let i=0;i<h-1;i++)for(const j of [0,w-1])face(at(i,j,true),at(i+1,j,true),at(i+1,j,false),at(i,j,false),"edges");
 }
 for(const k of required){
   const s=profile.straps[k];if(!Array.isArray(s.points)||s.points.length<3||s.points.length>128||!s.points.every(mark)||!Number.isFinite(s.width)||s.width<.025||s.width>.6)throw Error("invalid fitted strap "+k);
   const rings=s.points.map((m,i)=>{const tangent=norm(sub(s.points[Math.min(i+1,s.points.length-1)].p,s.points[Math.max(0,i-1)].p)),side=mul(norm(cross(m.n,tangent)),s.width/2),p=add(m.p,mul(m.n,.025));return [add(p,side),sub(p,side)];});
   for(let i=0;i<rings.length-1;i++)face(rings[i][0],rings[i][1],rings[i+1][1],rings[i+1][0],"straps");
 }
 if(pos.length/9>12000||!pos.every(Number.isFinite)||!uv.every(Number.isFinite))throw Error("saddle budget or invalid fit");
 return {positions:pos,uvs:uv,groups,triangles:pos.length/9,fitRequired:true};
}
export function createBromSaddle(T,profile,maps){if(!maps?.map||!maps?.normalMap||!maps?.roughnessMap)throw Error("Approved Brown Leather maps required");const v=buildSaddleGeometry(profile),g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(v.positions,3));g.setAttribute("uv",new T.Float32BufferAttribute(v.uvs,2));g.computeVertexNormals();g.computeBoundingSphere();const m=new T.MeshStandardMaterial({color:0xffffff,map:maps.map,normalMap:maps.normalMap,roughnessMap:maps.roughnessMap,roughness:1,side:T.DoubleSide});const mesh=new T.Mesh(g,m);mesh.name="Brom saddle — measured-fit candidate";mesh.castShadow=true;mesh.receiveShadow=true;return {mesh,triangles:v.triangles,dispose(){g.dispose();m.dispose();}};}
