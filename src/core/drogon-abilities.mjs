// Fantasy creature ability timing and bounded targeting for authorized Solo only.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const DROGON_ABILITIES=Object.freeze({
 fire:{cast:.85,end:2.7,lock:3.35,cooldown:5,reach:34,width:6,damage:28},
 bite:{cast:.48,end:.55,lock:1.25,cooldown:2.4,reach:6.5,width:2.1,damage:39}
});
export function createDrogonAbilityClock(){
 let casting=null,serial=0,last=null;
 const cooldowns={fire:0,bite:0};
 return {
  request(kind,airborne=false){const cfg=DROGON_ABILITIES[kind];if(!cfg||casting||cooldowns[kind]>0||kind==="bite"&&airborne)return false;
   casting={kind,airborne,time:0,serial:++serial,fired:false};last=kind;cooldowns[kind]=cfg.cooldown;return true;},
  update(dt){dt=clamp(Number(dt)||0,0,.12);for(const k in cooldowns)cooldowns[k]=Math.max(0,cooldowns[k]-dt);
   if(!casting)return null;
   const cfg=DROGON_ABILITIES[casting.kind];casting.time+=dt;
   const impact=!casting.fired&&casting.time>=cfg.cast;if(impact)casting.fired=true;
   const active=casting.time>=cfg.cast&&casting.time<cfg.end;
   const sample={...casting,active,impact,progress:clamp(casting.time/cfg.lock,0,1)};
   if(casting.time>=cfg.lock)casting=null;
   return sample;
  },
  stop(){casting=null;},
  snapshot:()=>({casting:casting?{...casting}:null,cooldowns:{...cooldowns},last,serial})
 };
}
export function drogonConeTargets({origin,forward,candidates,kind,clear=()=>true}){
 const cfg=DROGON_ABILITIES[kind];if(!cfg)return [];
 const norm=Math.hypot(forward.x,forward.y,forward.z);if(!norm)return [];
 const f={x:forward.x/norm,y:forward.y/norm,z:forward.z/norm};
 return candidates.flatMap(v=>{
  if(v.hostile!==true)return [];
  const p=v.position,dx=p.x-origin.x,dy=p.y-origin.y,dz=p.z-origin.z, d=dx*f.x+dy*f.y+dz*f.z;
  if(!Number.isFinite(d)||d<.10||d>cfg.reach)return [];
  const off=Math.max(0,dx*dx+dy*dy+dz*dz-d*d);
  const side=(cfg.width*(kind==="fire"?Math.max(.25,d/cfg.reach):1)+(v.radius||0));
  if(off>side*side||!clear(origin,p))return [];
  return [{...v,reach:d,damage:cfg.damage}];
 }).sort((a,b)=>a.reach-b.reach).slice(0,kind==="bite"?1:4);
}
export function createDrogonEmbers(T,scene,mobile=false){
 const count=mobile?64:165,geo=new T.BufferGeometry(),coordinates=new Float32Array(count*3),phase=new Float32Array(count);
 geo.setAttribute("position",new T.BufferAttribute(coordinates,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute("aPhase",new T.BufferAttribute(phase,1).setUsage(T.DynamicDrawUsage));
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uScale:{value:mobile?140:205}},
 vertexShader:`attribute float aPhase;uniform float uScale;varying float vPhase;
 void main(){vPhase=aPhase;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((2.2+aPhase*6.9)*uScale/max(1.,-mv.z),2.,92.);}`,
 fragmentShader:`varying float vPhase;void main(){float r=length(gl_PointCoord-.5);float a=max(0.,1.-r*2.);a=pow(a,1.43)*(1.-vPhase*.71);vec3 heat=mix(vec3(1.,.43,.085),vec3(.78,.07,.012),vPhase);heat=mix(heat,vec3(1.,.91,.54),a*.65);gl_FragColor=vec4(heat,a*.53);}`});
 const points=new T.Points(geo,material);points.name="Drogon · flame particles";points.frustumCulled=false;points.visible=false;scene.add(points);
 const r=new T.Vector3(),u=new T.Vector3(),p=new T.Vector3();
 return {update(origin,dir,time,reach=DROGON_ABILITIES.fire.reach){
  points.visible=Boolean(origin&&dir&&reach>1);
  if(!points.visible)return;
  r.set(-dir.z,0,dir.x).normalize();u.crossVectors(dir,r).normalize();
  for(let i=0;i<count;i++){const a=(i*2.39996+time*(2.1+(i%5)*.20)),s=((time*(1.17+(i%4)*.035)+i*.618034)%1+1)%1;
   const d=reach*Math.pow(s,1.18),spread=.12+1.15*s+1.25*s*s;p.copy(origin).addScaledVector(dir,d).addScaledVector(r,Math.cos(a)*spread*(.25+.70*Math.sin(i*5.7)**2)).addScaledVector(u,Math.sin(a)*spread+s*.45);
   p.toArray(coordinates,i*3);phase[i]=s;
  }
  geo.attributes.position.needsUpdate=geo.attributes.aPhase.needsUpdate=true;
 },visible:()=>points.visible,dispose(){points.removeFromParent();geo.dispose();material.dispose();}};
}
