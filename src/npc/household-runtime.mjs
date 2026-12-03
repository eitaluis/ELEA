import {householdWalk} from "./household-navigation.mjs?v=household-nav-v1";
import {createNpcFireSession,cancelNpcFire} from "./fire-runtime.mjs?v=household-fire-v2";

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const at=(a)=>[a.group.position.x,a.group.position.z];
const inside=(p,b)=>p[0]>b[0]&&p[0]<b[2]&&p[1]>b[1]&&p[1]<b[3];
function setStage(s,stage){s.stage=stage;s.nav={};s.retry=0;s.blocked=false;}
function animate(runtime,actor,dt,indoor){const p=actor.group.position;p.y=runtime.heightAt(p.x,p.z)+(indoor ? .14 : .04);runtime._setAnimation(actor,actor.moving?"Walk":"Idle");actor.mixer?.update(dt);}
function walk(runtime,actor,s,goal,dt,home){
 if(s.retry>0){s.retry=Math.max(0,s.retry-dt);actor.moving=false;return false;}
 const result=householdWalk(runtime,actor,goal,dt,s.nav);
 if(result==="blocked"){s.blocked=true;s.nav={};s.retry=2;}else s.blocked=false;
 return result==="arrived";
}
function finishFire(actor,dt){
 const phase=actor.fireWork.tick(dt);actor.fireDiagnostic=actor.fireWork.snapshot();
 if(phase==="done"||phase==="cancelled"){actor.fireWork=null;actor.fireRetry=phase==="done"?0:4;return phase;}
 return null;
}
// Global routine. Regional records own all door and surface coordinates.
// No NPC action depends on player input or creates its own interaction listener.
export function tickHousehold(runtime,actor,dt,night){
 const roomId=actor.definition.household;if(!roomId)return false;
 const records=runtime.getActionObjects(),home=records.find(o=>o.kind==="household"&&o.id===roomId);
 if(!home)return false;
 let s=actor.householdState;
 if(!s){if(!night)return false;s=actor.householdState={stage:inside(at(actor),home.bounds)?"settle":"approach",nav:{},retry:0,blocked:false};}
 if(!night&&!["leave-inside","leave-door","resume"].includes(s.stage)){
  cancelNpcFire(actor,"daybreak");setStage(s,inside(at(actor),home.bounds)?"leave-inside":"leave-door");
 }
 if(night&&["home","settle"].includes(s.stage)&&!inside(at(actor),home.bounds)){cancelNpcFire(actor,"left-house");setStage(s,"approach");}
 const done=goal=>walk(runtime,actor,s,goal,dt,home);
 actor.moving=false;actor.state="household-"+s.stage;
 if(s.stage==="approach"){
  if(done(home.outside))setStage(s,"door");
 }else if(s.stage==="door"){
  if(home.isOpen())setStage(s,"entry");else home.requestOpen();
 }else if(s.stage==="entry"){
  if(done(home.inside))setStage(s,"settle");
 }else if(s.stage==="settle"){
  const spot=home.settle;
  if(runtime._blocked(actor,spot[0],spot[1])){if(done(home.inside))setStage(s,"home");}
  else if(done(spot))setStage(s,"home");
 }else if(s.stage==="home"){
  if(actor.fireWork){const phase=finishFire(actor,dt);if(phase)setStage(s,"settle");return true;}
  actor.fireRetry=Math.max(0,(actor.fireRetry||0)-dt);
  const task=home.fireTask,source=task&&records.find(o=>o.kind==="fire-source"&&o.id===task.sourceId),target=task&&records.find(o=>o.kind==="fire-target"&&o.id===task.targetId);
  if(!task||!source||!target){actor.fireDiagnostic={phase:"waiting-for-objects",reason:!task?"no-contact-task":!source?"source-unavailable":"target-unavailable"};}
  if(task&&source&&target&&!target.isLit()&&actor.fireRetry===0){
   actor.fireWork=createNpcFireSession(runtime,actor,task,source,target);
   if(actor.fireWork){finishFire(actor,dt);return true;}
   actor.fireDiagnostic={phase:"unavailable"};actor.fireRetry=4;
  }
 }else if(s.stage==="leave-inside"){
  if(done(home.inside))setStage(s,"leave-door");
 }else if(s.stage==="leave-door"){
  if(!home.isOpen()){if(inside(at(actor),home.bounds))home.requestOpen();else setStage(s,"resume");}
  else if(done(home.outside))setStage(s,"resume");
 }else if(s.stage==="resume"){
  if(s.resumeIndex===undefined){const here=at(actor);s.resumeIndex=actor.route.map((n,i)=>({i,d:distance(here,[n.position[0],n.position[2]])})).sort((a,b)=>a.d-b.d)[0]?.i??0;}
  const goal=actor.route[s.resumeIndex].position;
  if(done([goal[0],goal[2]])){
   actor.routeIndex=s.resumeIndex;actor.dwell=Math.max(.5,actor.route[actor.routeIndex].dwell||6);actor.householdState=null;
  }
 }
 animate(runtime,actor,dt,inside(at(actor),home.bounds));
 return true;
}
export function householdDiagnostic(actor){const s=actor.householdState;return actor.definition.household?{roomId:actor.definition.household,stage:s?.stage||"day",blocked:s?.blocked||false}:null;}
