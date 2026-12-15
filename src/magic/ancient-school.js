import {createCinematicSpells} from "./cinematic-spells.js?v=spell-cinema-1";
import {makeStations,tickStations,STATION_KINDS} from "./ancient-spells.mjs?v=school-1";
const names={brazier:"Braseiro",prism:"Prisma",stone:"Pedra",basin:"Bacia",wheel:"Roda",plaque:"Placa de argila",weight:"Contrapeso"};
export function createAncientSchool(T,{scene,actor,region,findPosition,canReach,blocks,low=false,cinematic=false}){
 const root=new T.Group();root.name="Clareira de prática · Língua Antiga";
 scene.add(root);
 const fx=cinematic?createCinematicSpells(T,{root,actor,low}):null;
 const state=makeStations(),station=[],clock={t:0};
 const v=new T.Vector3(),from=new T.Vector3(),turn=new T.Vector3();
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.73,metalness:.08,...extra});
 const lightMat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1});
 const rock=mat(0x555b68),iron=mat(0x40363b,{metalness:.54}),bronze=mat(0x967153,{metalness:.38}),timber=mat(0x48322b),lime=mat(0xaddb9c);
 const glimmer=lightMat(0xa3e7ff,.79),ember=lightMat(0xffad67,.84),water=lightMat(0x70d7ff,.63),etch=lightMat(0xffecab,.91);
 const geo={box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(.5,.5,1,12),rock:new T.DodecahedronGeometry(.55,0),ball:new T.IcosahedronGeometry(.5,1),cone:new T.ConeGeometry(.5,1,7),ring:new T.TorusGeometry(1,.028,6,36),circle:new T.CircleGeometry(1,32)};
 function mesh(type,material,parent,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(geo[type],material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;}
 const discs=new Set();
 function label(text,parent){
  const c=document.createElement("canvas");c.width=216;c.height=48;const ctx=c.getContext("2d");
  ctx.fillStyle="#151c22";ctx.fillRect(0,3,216,44);ctx.strokeStyle="#a98952";ctx.strokeRect(1,4,214,42);
  ctx.fillStyle="#f6e7bf";ctx.font="600 21px serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,108,25,210);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;discs.add(tex);
  const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));s.position.y=1.57;s.scale.set(1.48,.33,1);parent.add(s);return s;
 }
 const isVisible=(a,b)=>!blocks?.(a,b);
 function setup(s,i){
  const p=findPosition(i);if(!p)return;
  const g=new T.Group(),target=new T.Vector3(p.x,p.y+.78,p.z);
  g.position.set(p.x,p.y,p.z);root.add(g);const banner=label(names[s],g);
  mesh("cylinder",rock,g,0,.12,0,1.16,.22,1.16);const base=mesh("ring",bronze,g,0,.24,0,.50,.50,.50);base.rotation.x=Math.PI/2;
  const pool=[];
  const stationEntry={id:s,g,target,banner,data:state[s],pool};station.push(stationEntry);
  switch(s){
  case "brazier":
   mesh("cylinder",iron,g,0,.59,0,.83,.22,.83);mesh("cylinder",bronze,g,0,.40,0,.35,.30,.35);
   for(let k=0;k<6;k++){const a=k*Math.PI/3;pool.push(mesh("cone",ember,g,Math.cos(a)*.21,.78,Math.sin(a)*.21,.21,.42,.21));}break;
  case "prism":
   mesh("box",timber,g,0,.50,.20,.83,.55,.20);mesh("rock",glimmer,g,0,.85,0,.56,.61,.52);
   for(let k=0;k<3;k++){const o=mesh("box",etch,g,0,.62+k*.13,.09,.42-k*.06,.026,.03);pool.push(o);}
   const beamIn=mesh("box",glimmer,g,-.36,.86,0,.69,.023,.026),beamOut=mesh("box",etch,g,.35,.76,.2,.76,.024,.023);
   beamOut.rotation.y=-.58;beamOut.rotation.z=-.22;pool.push(beamIn,beamOut);break;
  case "stone":
   pool.push(mesh("rock",rock,g,0,.46,0,.74,.62,.73));pool.push(mesh("ring",glimmer,g,0,.40,0,.46,.46,.46));pool[1].rotation.x=Math.PI/2;break;
  case "basin":
   mesh("cylinder",bronze,g,0,.51,0,1.01,.16,1.01);mesh("cylinder",water,g,0,.602,0,.82,.045,.82);
   for(let k=0;k<6;k++){const a=k*Math.PI/3;pool.push(mesh("ball",water,g,Math.cos(a)*.25,.65,Math.sin(a)*.27,.20,.20,.20));}break;
  case "wheel":{
   mesh("box",timber,g,0,.50,0,.11,.65,.23);
   const rotor=new T.Group();rotor.position.set(0,.90,.12);g.add(rotor);pool.push(rotor);
   mesh("ring",bronze,rotor,0,0,0,.46,.46,.46);for(let k=0;k<4;k++){const o=mesh("box",bronze,rotor,0,0,0,.78,.045,.045);o.rotation.z=k*Math.PI/4;}break;
  }
  case "plaque":{
   mesh("box",timber,g,0,.57,.14,.72,.70,.15);pool.push(mesh("box",bronze,g,0,.83,0,.76,.50,.09));
   for(let k=0;k<6;k++)pool.push(mesh("rock",bronze,g,0,.83,0,.23,.25,.22));break;
  }
  case "weight":
   mesh("box",timber,g,0,.42,0,1.51,.12,.44);mesh("box",lime,g,.48,.484,0,.06,.018,.47);
   pool.push(mesh("box",iron,g,-.52,.66,0,.34,.34,.39));break;
  }
  return stationEntry;
 }
 let initialized=false;
 function ensure(){if(initialized)return;initialized=true;STATION_KINDS.forEach(setup);}
 const orb=mesh("ball",glimmer,root,0,0,0,.23,.23,.23),glow=mesh("ring",glimmer,root,0,0,0,.28,.28,.28);
 const orbLight=(!low&&new T.PointLight(0x89cdff,2.8,6,2))||null;if(orbLight)root.add(orbLight);
 const ward=mesh("ring",etch,root,0,0,0,.64,.64,.64);
 const aim=mesh("ring",etch,root,0,0,0,.57,.57,.57);aim.rotation.x=Math.PI/2;aim.visible=false;
 const muzzle=mesh("ball",glimmer,root,0,0,0,.16,.16,.16);
 const tex=(()=>{const c=document.createElement("canvas");c.width=c.height=32;const x=c.getContext("2d");const gradient=x.createRadialGradient(16,16,0,16,16,16);gradient.addColorStop(0,"#fff");gradient.addColorStop(.6,"#fff9");gradient.addColorStop(1,"#fff0");x.fillStyle=gradient;x.fillRect(0,0,32,32);return new T.CanvasTexture(c);})();
 discs.add(tex);
 const particles=new T.BufferGeometry(),count=low?20:40,coords=new Float32Array(count*3);particles.setAttribute("position",new T.BufferAttribute(coords,3));
 const points=new T.Points(particles,new T.PointsMaterial({map:tex,size:.16,color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));points.frustumCulled=false;root.add(points);points.visible=false;
 let burst=null,pose=null;
 function choose(s,locked=null){
  ensure();const foot=actor.root.position;from.copy(foot);from.y+=1.22;turn.set(-Math.sin(actor.root.rotation.y),0,-Math.cos(actor.root.rotation.y));let best=null,score=-Infinity;
  for(const e of locked?[locked]:station){
   if(!s.items.includes(e.id))continue;
   v.subVectors(e.target,foot);v.y=0;const d=v.length();const dot=d>.001?v.multiplyScalar(1/d).dot(turn):1;
   if(d>s.reach||dot<.35||!isVisible(from,e.target)||canReach?.(from,e.target)===false)continue;
   const rank=dot*7-d*.19;if(rank>score){score=rank;best=e;}
  }return best;
 }
 function flash(color,point,kind){burst={p:point.clone(),time:.67,total:.67,kind};points.material.color.setHex(color);points.visible=true;}
 function cast(c){
  const p=c.target?.target||actor.root.position.clone().add(new T.Vector3(0,1,0));if(fx)fx.cast(c.spell.id,p,actor.root.rotation.y);else flash(c.spell.color,p,c.spell.id);
 }
 function step(dt,display,selection){
  ensure();clock.t+=dt;tickStations(state,dt);
  const foot=actor.root.position;
  const visible=e=>Math.hypot(e.g.position.x-foot.x,e.g.position.z-foot.z)<17;
  for(const e of station){e.g.visible=root.visible&&visible(e);if(!e.g.visible)continue;
   const {id,pool:p,data:d}=e,t=clock.t;
   e.banner.visible=Math.hypot(e.g.position.x-foot.x,e.g.position.z-foot.z)<10;
   if(id==="brazier")p.forEach((o,i)=>{o.visible=d.active&&!fx;o.scale.y=.36+Math.sin(t*10+i*2)*.14;o.position.y=.78+(.49+Math.sin(t*12+i))*.12;});
   if(id==="prism")p.forEach((o,i)=>{o.visible=d.active&&(!fx||i<3);o.rotation.y=Math.sin(t*2+i)*.28;});
   if(id==="stone"){p[0].position.y=T.MathUtils.lerp(p[0].position.y,d.active?1.38+Math.sin(t*1.8)*.13:.46,Math.min(1,dt*5));if(d.active)p[0].rotation.y+=dt*.55;p[1].visible=d.active&&!fx;}
   if(id==="basin")p.forEach((o,i)=>{o.visible=d.active&&!fx;const a=i*Math.PI/3+t*2;o.position.set(Math.cos(a)*.23,.65+(1+Math.sin(t*5+i))*.47,Math.sin(a)*.23);});
   if(id==="wheel"&&!d.active)p[0].rotation.z-=dt*2.3;
   if(id==="plaque"){p[0].visible=!d.active;for(let i=1;i<p.length;i++){p[i].visible=d.active;if(d.active){const f=Math.min(1,(22-d.time)*1.2);p[i].position.set((i-3.5)*.19*f,.83-.54*f,.17*Math.cos(i)*f);p[i].rotation.set(i*.62,i*1.1,i*.31);}}}
   if(id==="weight")p[0].position.x=T.MathUtils.lerp(p[0].position.x,-.52+.33*d.hits,Math.min(1,dt*7));
  }
  const target=selection?.items.length?choose(selection):null;
  aim.visible=!!target;if(target)aim.position.set(target.g.position.x,target.g.position.y+.245,target.g.position.z);
  orb.visible=glow.visible=display.light>0&&!fx;if(orbLight)orbLight.visible=display.light>0;
  if(display.light>0){orb.position.copy(foot).add(v.set(Math.cos(clock.t*1.6)*.64,1.85+Math.sin(clock.t*2)*.13,Math.sin(clock.t*1.6)*.64));glow.position.copy(orb.position);glow.rotation.y=clock.t;if(orbLight)orbLight.position.copy(orb.position);}
  ward.visible=display.ward>0&&!fx;
  if(ward.visible){ward.position.copy(foot).add(v.set(0,1.07,0));ward.rotation.set(.1,actor.root.rotation.y+.28,clock.t*.48);}
  const hand=pose&&actor.model?.getObjectByName("RightHand");muzzle.visible=!!hand&&!fx;if(muzzle.visible){hand.getWorldPosition(muzzle.position);muzzle.scale.setScalar(pose.hit?.22:.14);muzzle.material=pose.spell.id==="brisingr"?ember:glimmer;}
  if(fx)fx.step(dt,clock.t,display,pose,station);
  if(burst){burst.time-=dt;if(burst.time<=0){burst=null;points.visible=false;}else{
   const u=1-burst.time/burst.total;points.material.opacity=(1-u)*.83;
   for(let i=0;i<count;i++){const r=i%7*0.10+.05,a=i*2.399963;
    coords[i*3]=burst.p.x+Math.cos(a)*u*r*2.2;
    coords[i*3+1]=burst.p.y+(i%6)*.09*u+Math.sin(u*Math.PI)*.37;
    coords[i*3+2]=burst.p.z+Math.sin(a)*u*r*2.2;}
   particles.attributes.position.needsUpdate=true;
  }}
 }
 function dispose(){fx?.dispose();const g=new Set([particles,...Object.values(geo)]),materials=new Set([rock,iron,bronze,timber,lime,glimmer,ember,water,etch,points.material]);root.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)materials.add(o.material);});for(const x of g)x.dispose();for(const x of materials)x.dispose();for(const x of discs)x.dispose();root.removeFromParent();}
 return {root,region,ensure,step,choose,cast,present:c=>{pose=c;},shieldImpact:()=>{const p=actor.root.position.clone().add(new T.Vector3(0,1,0));if(fx)fx.cast("ward",p,actor.root.rotation.y);else flash(0xffdd80,p,"ward");},visualSnapshot:()=>fx?.snapshot()||null,snapshot:()=>station.map(s=>({id:s.id,label:names[s.id],p:s.g.position.toArray(),active:s.data.active,hits:s.data.hits})),dispose};
}
