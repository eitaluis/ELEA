import {CompanionRecall} from "../src/core/companion-recall.js";

function check(ok,message){if(!ok)throw Error(message)}
function setup(proxy=false,heightAt=()=>0){
 const root={position:{x:0,y:0,z:0},rotation:{y:0}},playerRoot={position:{x:180,y:0,z:0}};
 const r=new CompanionRecall({root,playerRoot,temporaryProxy:proxy,radius:1,rings:[10],walkLimit:0,cruiseHeight:20,nearDistance:2,heightAt});
 return {root,playerRoot,r};
}
function run(dt,proxy=false,ridge=false){
 const heightAt=(x)=>ridge&&x>55&&x<115?30:0;
 const {r,root}=setup(proxy,heightAt);check(r.request(),"request");
 let frames=0,firstUp=null,firstMove=null,firstDown=null,maxY=0,maxHorizontal=0,minDuringMotion=Infinity;
 const visited=new Set();
 while(r.inProgress()&&frames++<10000){
  const before={...root.position};visited.add(r.state);r.update(dt);
  const dx=Math.hypot(root.position.x-before.x,root.position.z-before.z),dy=root.position.y-before.y;
  if(firstUp===null&&dy>0)firstUp=dy/dt;
  if(firstMove===null&&dx>0)firstMove=dx/dt;
  if(firstDown===null&&dy<0)firstDown=-dy/dt;
  check(Number.isFinite(root.position.y)&&root.position.y>=heightAt(root.position.x)-.001,"terrain clearance");
  if(dx>0)minDuringMotion=Math.min(minDuringMotion,root.position.y-heightAt(root.position.x));
  maxY=Math.max(maxY,root.position.y);maxHorizontal=Math.max(maxHorizontal,dx/dt);
 }
 check(r.state==="arrived","arrived");
 check(["takeoff","fly","land"].every(v=>visited.has(v)),"states");
 check(Math.abs(root.position.y)<.05&&Math.abs(root.position.x-170)<.05,"touchdown");
 check(maxHorizontal<=15.0001,"speed limit");
 if(!proxy){
  check(firstUp<=3*dt+1e-8,"climb ramp");
  check(firstMove<=5*dt+1e-8,"horizontal ramp");
  check(firstDown<=3*dt+1e-8,"descent ramp");
 }else{
  check(Math.abs(firstUp-6)<1e-8&&Math.abs(firstMove-15)<1e-8,"proxy unchanged");
 }
 if(ridge)check(maxY>=50&&minDuringMotion>=19.8,"ridge clearance");
 return {dt,proxy,ridge,seconds:frames*dt,maxY};
}
const results=[run(.05),run(1/60),run(1/120),run(.05,true),run(1/60,false,true)];
check(Math.abs(results[0].seconds-results[2].seconds)<.6,"frame convergence");
{
 const {r,root}=setup();r.request();for(let i=0;i<10;i++)r.update(.05);
 r.reset();check(!r.inProgress()&&r.flightVelocity.horizontal===0&&r.flightVelocity.vertical===0,"reset");
}
{
 const {r,root}=setup();r.request();let frames=0;
 while(r.state!=="land"&&frames++<10000)r.update(.05);
 check(r.state==="land","landing start");r.occupied=()=>true;
 const y=root.position.y;r.update(.05);check(r.state==="hold"&&root.position.y>=y,"unsafe landing rejected");
}
console.log(JSON.stringify({results,reset:"pass",blockedLanding:"pass"}));
