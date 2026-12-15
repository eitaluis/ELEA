const source=name=>new URL("../../assets/vfx/ancient/"+name,import.meta.url).href;
const TAU=Math.PI*2;
const colors={brisingr:0xff8b34,garjzla:0x8dc8ff,"garjzla-letta":0xe3d2ff,"waise-heill":0xa7fbbb,"stenr-reisa":0xd3bdff,"adurna-risa":0x75d5fc,letta:0xffe4b0,jierda:0xeeb480,thrysta:0xffc66d,skolir:0xffdda2,ward:0xfff1b8};
function installFire(T,loader){
 const noise=loader.load(source("nzw.png"),undefined,undefined,()=>{}),ramp=loader.load(source("firetex.png"),undefined,undefined,()=>{});
 noise.wrapS=noise.wrapT=T.RepeatWrapping;ramp.colorSpace=T.SRGBColorSpace;
 const uniforms={noiseTex:{value:noise},ramp:{value:ramp},time:{value:0},seed:{value:0}};
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec2 vUv;uniform sampler2D noiseTex,ramp;uniform float time,seed;
 void main(){
 vec2 p=vUv; float t=time;
 float d=texture2D(noiseTex,vec2(p.x*1.36+seed,p.y*.58-t*.62)).r;
 float f=texture2D(noiseTex,vec2(p.x*2.8+seed,p.y*1.35-t*.83)).g;
 float tip=1.-smoothstep(.25,.98,p.y);float y=p.y;
 float w=abs(p.x-.5 + (d-.5)*(.1+y*.28) + sin(t*3.+y*5.+seed)*y*.078);
 float a=1.-smoothstep(tip*.1+.013,tip*.26+.023,w);
 a*=smoothstep(.0,.09,y)*(1.-smoothstep(.51,1.,y+(f-.5)*.4));
 float hot=clamp(a*(1.-y*.77)*(.63+.55*f),0.,1.);
 vec3 base=mix(vec3(.89,.12,.018),vec3(1.,.78,.33),smoothstep(.15,.79,hot));
 base=mix(base,texture2D(ramp,vec2(.5,hot)).rgb,.20);
 gl_FragColor=vec4(base,a*(.64+.28*f));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }
 `});
 const geo=new T.PlaneGeometry(1,1);
 const group=new T.Group();
 for(let i=0;i<3;i++){
  const m=new T.Mesh(geo,i===0?mat:mat.clone());m.material.uniforms.noiseTex.value=noise;m.material.uniforms.ramp.value=ramp;m.material.uniforms.seed.value=i*.357;
  m.position.set(Math.sin(i*3)*.13,.72+Math.sin(i*2)*.09,Math.cos(i*2)*.12);
  m.rotation.y=i*Math.PI/3;m.scale.set(.69+i*.04,1.06-i*.13,1);m.renderOrder=5;group.add(m);
 }return {group,tick(t){group.children.forEach((m,i)=>{m.material.uniforms.time.value=t;m.scale.y=(1.05-i*.14)*(1+.12*Math.sin(t*8+i*2)+.06*Math.sin(t*17+i));});},dispose(){group.removeFromParent();group.children.forEach(m=>m.material.dispose());geo.dispose();noise.dispose();ramp.dispose();}};
}
export function createCinematicSpells(T,{root,actor,low}){
 const group=new T.Group();group.name="Língua Antiga · efeitos de conjuração";root.add(group);
 const loader=new T.TextureLoader(),textures={}, pool=[],position=new T.Vector3(),origin=new T.Vector3(),dir=new T.Vector3();
 // Soft neutral mask remains readable if a texture download fails.
 const mask=new T.DataTexture(new Uint8Array(Array.from({length:32*32},(_,i)=>{const r=Math.hypot((i%32-15.5)/16,(Math.floor(i/32)-15.5)/16);return [255,255,255,Math.max(0,Math.round(255*(1-Math.min(1,r))**2))];}).flat()),32,32);mask.needsUpdate=true;
 for(const [key,name] of Object.entries({glow:"magic-01",smoke:"smoke-03",spark:"spark-07",ray:"slash-02",ring:"circle-03"})){
  loader.load(source("kenney-"+name+".png"),t=>{if(closed){t.dispose();return;}t.colorSpace=T.SRGBColorSpace;textures[key]=t;},undefined,()=>{});
 }
 const fire=installFire(T,loader);group.add(fire.group);fire.group.visible=false;
 let closed=false,burst=null,fireAt=null,used=0,lastCast=null,budget=0;
 function draw(style,x,y,z,sx,sy,color,alpha,spin=0){
  if(alpha<.012||used>=budget)return;
  let o=pool[used++];if(!o){o=new T.Sprite(new T.SpriteMaterial({map:mask,depthWrite:false,transparent:true}));group.add(o);pool.push(o);}
  const m=o.material,map=textures[style]||mask,blend=style==="smoke"?T.NormalBlending:T.AdditiveBlending;
  if(m.map!==map)m.map=map;if(m.blending!==blend)m.blending=blend;
  m.color.setHex(color);m.opacity=Math.min(1,alpha);m.rotation=spin;
  o.position.set(x,y,z);o.scale.set(sx,sy,1);o.visible=true;
 }
 function hand(out){
  const bone=actor.model?.getObjectByName("RightHand");if(bone)return bone.getWorldPosition(out);
  return out.copy(actor.root.position).add(new T.Vector3(0,1.22,0));
 }
 function cast(id,p,actorFacing){
  hand(origin);burst={id,p:p.clone(),o:origin.clone(),yaw:actorFacing,t:0};lastCast=id;
 }
 function step(dt,time,display,pose,stations){
  used=0;budget=burst?(low?34:49):(low?50:75);const foot=actor.root.position;
  const hearth=stations.find(e=>e.id==="brazier"&&e.data.active&&e.g.visible);
  fireAt=hearth?.g.position||null;
  fire.group.visible=!!fireAt;
  if(fireAt){fire.group.position.copy(fireAt);fire.tick(time);
   for(let i=0;i<(low?7:12);i++){
    const u=(time*.69+i*.173)%1,a=i*2.399+time*.45;
    draw(u>.72?"smoke":"spark",fireAt.x+Math.cos(a)*u*.83,fireAt.y+.72+u*1.9,fireAt.z+Math.sin(a)*u*.56,u>.72?.72:.055,u>.72?.96:.10,u>.72?0x3b302d:0xffa052,(1-u)*.61,a);
   }
  }
  for(const e of stations){
   if(!e.data.active||!e.g.visible)continue;const p=e.g.position;
   if(e.id==="basin"){for(let i=0;i<(low?7:12);i++){const a=i*2.399+time*3.3,r=.16+.13*Math.sin(i*1.9);draw(i%3?"spark":"glow",p.x+Math.cos(a)*r,p.y+.68+.55*(.49+Math.sin(i*2+time*6)*.49),p.z+Math.sin(a)*r,.13,.29,i%3===0?0x7bd8ff:0xb1e7fc,.37,a);}}
   if(e.id==="prism"){for(let i=0;i<9;i++){const f=i/8;draw("spark",p.x+.11+f*.77,p.y+.85+f*.16+(i%3-1)*.075,p.z+.05+f*.27,.119,.071,[0xceafff,0x95d4ff,0xffd598][i%3],.32+Math.sin(i+time*5)*.10);}}
   if(e.id==="stone"){for(let i=0;i<5;i++){const a=i*TAU/5+time*.88;draw("spark",p.x+Math.cos(a)*.48,p.y+.67+(i%3)*.18,p.z+Math.sin(a)*.48,.07,.18,0xc7abef,.34,a);}}
  }
  if(display.light>0){
   position.set(foot.x+Math.cos(time*1.7)*.64,foot.y+1.85+Math.sin(time*2)*.13,foot.z+Math.sin(time*1.7)*.64);
   draw("soft",position.x,position.y,position.z,.77,.77,colors.garjzla,.84,time*.30);
   draw("soft",position.x,position.y,position.z,.29,.29,0xe5f5ff,.99,-time*.45);
   for(let i=0;i<5;i++){const a=i*2.39-time*1.8,r=.16+.055*i;draw("spark",position.x+Math.cos(a)*r,position.y+Math.sin(a*1.3)*.19,position.z+Math.sin(a)*r,.10,.15,0xcde9ff,.46,a);}
  }
  if(display.ward>0){
   const a=actor.root.rotation.y,taper=Math.min(1,display.ward*3); const x=foot.x-Math.sin(a)*.65,z=foot.z-Math.cos(a)*.65;
   draw("ring",x,foot.y+1.09,z,1.64,1.97,colors.skolir,.40*taper,time*.11);
   for(let i=0;i<8;i++){const b=i*TAU/8+time*.9;draw("spark",x+Math.cos(b)*Math.cos(a)*.76,foot.y+1.1+Math.sin(b)*.85,z-Math.cos(b)*Math.sin(a)*.76,.10,.15,colors.skolir,.58*taper,b);}
  }
  if(pose&&!pose.hit){
   hand(position); draw("glow",position.x,position.y,position.z,.24,.24,colors[pose.spell.id],.47);
  }
  budget=low?50:75;
  if(burst){
   burst.t+=dt;const {id,p,o,t,yaw}=burst,u=Math.min(1,t/.86),fade=Math.pow(1-u,.75),a=2.399963;
   if(u>=1)burst=null;
   else{
    dir.subVectors(p,o).normalize();
    const count=low?12:24;
    switch(id){
     case "brisingr":
      for(let i=0;i<count;i++){const k=((i/count)+u*1.9)%1;draw("spark",o.x+(p.x-o.x)*k+Math.sin(i)*(.13+k*.16),o.y+(p.y-o.y)*k+Math.sin(k*Math.PI)*.62+Math.cos(i)*.21,o.z+(p.z-o.z)*k+Math.cos(i*3)*.19,.13,.25,colors[id],fade*(.44+k*.53),i+u);}
      draw("glow",p.x,p.y+.28,p.z,.93,1.21,0xff681c,fade*.66);break;
     case "garjzla":
      for(let i=0;i<count;i++){const b=i*a+u*3,r=.15+u*(.4+(i%4)*.11);draw(i%6===0?"glow":"spark",p.x+Math.cos(b)*r,p.y+.94*u+Math.sin(b*1.7)*r*.7,p.z+Math.sin(b)*r,.12,.18,colors[id],fade*.74,b);}
      break;
     case "garjzla-letta":
      for(let i=0;i<count;i++){const k=i/(count-1),incoming=i<count/3,x=incoming?o.x+(p.x-o.x)*k*3:p.x+(k-.33)*2.8,y=incoming?o.y+(p.y-o.y)*k*3:p.y+(k-.33)*.57+.12*Math.sin(i),z=incoming?o.z+(p.z-o.z)*k*3:p.z+(k-.33)*1.17;draw("spark",x,y,z,.15,.13,[0xffaa91,0x88dfff,0xbb92fb,0xffecab][i%4],fade*(.68+.31*Math.sin(i*.5+t*40)));}
      draw("glow",p.x,p.y+.09,p.z,.69,.47,0xdfd2ff,fade*.74);break;
     case "waise-heill":
      for(let i=0;i<count;i++){const b=i*a+u*7,r=.24+(i%5)*.09,dy=(i/count+u*.72)%1;draw(i%4===0?"glow":"spark",p.x+Math.cos(b)*r,p.y-.75+dy*1.82,p.z+Math.sin(b)*r,.18,.26,colors[id],fade*(.33+.56*dy),b);}
      break;
     case "stenr-reisa":
      for(let i=0;i<count;i++){const b=i*a+u*2,r=.22+(i%7)*(.04+u*.04);draw(i%3===0?"smoke":"spark",p.x+Math.cos(b)*r,p.y-.34+u*(i%6)*.21,p.z+Math.sin(b)*r,i%3===0?.46:.09,i%3===0?.41:.17,i%3===0?0x655961:colors[id],fade*.73,b);}
      break;
     case "adurna-risa":
      for(let i=0;i<count;i++){const b=i*a+u*9,k=i/count,r=.18+k*.17;draw(i%2?"glow":"spark",p.x+Math.cos(b)*r,p.y+.68*Math.sin(k*Math.PI)+u*.53,p.z+Math.sin(b)*r,.12,.27,i%3===0?0xc7f5ff:colors[id],fade*.79,b);}
      break;
     case "letta":
      for(let i=0;i<3;i++){const q=Math.max(0,u-i*.115),size=.19+q*1.2;draw("ring",p.x,p.y+i*.13,p.z,size,size*.73,colors[id],fade*(.82-i*.17),i);}
      for(let i=0;i<count/2;i++){const b=i*a,r=(1-u)*.79;draw("spark",p.x+Math.cos(b)*r,p.y+.14+Math.sin(b*1.3)*r,p.z+Math.sin(b)*r,.11,.14,colors[id],fade*.42);}
      break;
     case "jierda":
      for(let i=0;i<count;i++){const b=i*a,r=.05+u*(.24+i%7*.19);draw(i%3?"spark":"smoke",p.x+Math.cos(b)*r,p.y+Math.sin(u*Math.PI)*(i%7)*.13-u*.37,p.z+Math.sin(b)*r,i%3?.12:.79,i%3?.19:.49,i%3?colors[id]:0xaa714e,fade*.79,b);}
      break;
     case "thrysta":
      for(let i=0;i<5;i++){const d=Math.min(1,u*2.2-i*.12),s=.35+i*.14; if(d>=0)draw("ray",o.x+(p.x-o.x)*d,o.y+(p.y-o.y)*d,o.z+(p.z-o.z)*d,s,s*.79,colors[id],fade*(.79-i*.11),-.66+i*.09);}
      for(let i=0;i<count/2;i++){const k=u*(i%4)*.21;draw("smoke",p.x+dir.x*k+Math.sin(i)*.32,p.y-.15+i*.014,p.z+dir.z*k+Math.cos(i)*.34,.48,.23,0x85623e,fade*.40,i);}
      break;
     case "skolir":case "ward":
      for(let i=0;i<count;i++){const b=i*a,r=.21+u*(.55+(i%7)*.09);draw(i%6===0?"ray":"spark",p.x+Math.cos(b)*r*Math.cos(yaw),p.y+Math.sin(b)*r,p.z-Math.cos(b)*r*Math.sin(yaw),.14+i%4*.06,.19,colors[id],fade*.78,b);}
      break;
    }
   }
  }
  for(let i=used;i<pool.length;i++)pool[i].visible=false;
 }
 return {cast,step,snapshot:()=>({active:burst?.id||null,lastCast,visible:used,hearth:!!fireAt,loaded:Object.keys(textures).length}),dispose(){closed=true;fire.dispose();pool.forEach(o=>o.material.dispose());Object.values(textures).forEach(t=>t.dispose());mask.dispose();group.removeFromParent();}};
}
