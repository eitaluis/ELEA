import {createCastEngine} from "./ancient-spells.mjs?v=school-1";
import {createAncientSchool} from "./ancient-school.js?v=spell-cinema-1";
import {createCastingPose} from "./casting-pose.js?v=owner-motions-1";
import {createGrimoire} from "./grimoire.js?v=spell-cinema-1";
const inView=(a,b,colliders)=>{
 for(const c of colliders||[]){
  if(!c||c.active===false||![c.minX,c.maxX,c.minZ,c.maxZ].every(Number.isFinite))continue;
  const floors=[c.minX,Number.isFinite(c.minY)?c.minY:-Infinity,c.minZ],tops=[c.maxX,Number.isFinite(c.maxY)?c.maxY:Infinity,c.maxZ];
  let lo=.02,hi=.98;for(const [i,k] of ["x","y","z"].entries()){
   const d=b[k]-a[k];if(Math.abs(d)<1e-7){if(a[k]<floors[i]||a[k]>tops[i]){hi=-1;break;}continue;}
   const m=(floors[i]-a[k])/d,n=(tops[i]-a[k])/d;
   lo=Math.max(lo,Math.min(m,n));hi=Math.min(hi,Math.max(m,n));if(lo>hi)break;
  }if(lo<=hi)return false;
 }
 return true;
};
export function attachAncientMagic(T,{app,hud,scene,city,actor,resources,input,region,allowed,ready,canReach,safe,notify,low,cinematic=false}){
 const base=actor.root.position.clone(),yaw=actor.root.rotation.y,place=[];
 // At the ordinary Carvahall arrival keep the village road itself walkable.
 const shoulder=Math.abs(base.x)<1.25&&base.z>48&&base.z<71?5.65:0;
 function findPosition(index){
  if(region!=="palancar")return null;
  const lane=index%4,row=index>=4?1:0;
  for(const [dist,turn] of [[0,0],[.8,0],[0,.72],[.7,-.65],[1.35,.8],[1.35,-.83],[2.0,1.31],[-.6,-1.27],[.9,Math.PI],[2.2,Math.PI],[3.8,-Math.PI/2],[3.8,Math.PI/2]]){
   const x=shoulder+(lane-(row?1:1.5))*1.82,z=-3.4-row*1.78-dist,a=yaw+turn;
   const p=safe([base.x+Math.cos(a)*x+Math.sin(a)*z,base.y,base.z-Math.sin(a)*x+Math.cos(a)*z],.55);
   if(!p||Math.abs(p.y-base.y)>1.18||place.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<1.55))continue;
   const start=base.clone().add(new T.Vector3(0,1.16,0));
   if(!inView(start,new T.Vector3(p.x,p.y+.78,p.z),city.colliders))continue;
   place.push(p);return p;
  }return null;
 }
 const pose=createCastingPose(T,actor);
 const school=createAncientSchool(T,{scene,region,actor,findPosition,canReach,blocks:(a,b)=>!inView(a,b,city.colliders),low,cinematic});
 let currentPose=null,available=false,inFrame=false;
 const engine=createCastEngine({resources,choose:(s,x)=>school.choose(s,x),eligible:()=>allowed()&&!ui.active()&&pose.snapshot().ready,
  present:c=>{currentPose=c;school.present(c);},resolve:c=>{school.cast(c);notify(c.spell.name+" · "+c.spell.label);},notify});
 const ui=createGrimoire({app,hud,openAllowed:allowed,numberKeys:cinematic,onSelect:()=>{},onCast:id=>engine.begin(id),
  onOpen:()=>{engine.cancel("");input.reset();document.exitPointerLock?.();},onClose:()=>input.reset()});
 function before(dt,controls=null){
  pose.clear();inFrame=true;available=ready();
  if(!allowed()||ui.active())engine.cancel("");
  if(controls&&(Math.hypot(controls.axisX||0,controls.axisY||0)>.13||controls.jump||controls.attack||controls.guard||controls.dodge||controls.interact||controls.stow||controls.recall||controls.mount))engine.cancel("Conjuração interrompida.");
  if(available&&!document.hidden&&!ui.active())engine.step(dt);
 }
 function after(dt){
  if(!inFrame)before(dt);
  inFrame=false;school.root.visible=available;if(!available){ui.update(false,null,false);return;}
  if(currentPose)pose.apply(currentPose);
  const s=ui.selected(),target=s.items.length?school.choose(s):null;
  school.step(document.hidden||ui.active()?0:dt,engine.snapshot(),s);
  ui.update(available,target?.banner?({brazier:"braseiro",prism:"prisma",stone:"pedra",basin:"bacia",wheel:"roda",plaque:"placa",weight:"contrapeso"})[target.id]:null,engine.casting());
 }
 const prior=resources.damageModifier;resources.damageModifier=(key,value)=>engine.absorb(key,prior?.(key,value)??value,school.shieldImpact);
 return {before,after,useNumber:ui.useNumber,isOpen:ui.active,snapshot:()=>({...engine.snapshot(),selected:ui.selected().id,pose:pose.snapshot(),targets:school.snapshot(),visuals:school.visualSnapshot()}),
  dispose(){pose.clear();school.dispose();ui.dispose();resources.damageModifier=prior;}};
}
