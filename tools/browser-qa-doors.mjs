import {chromium} from "playwright";
import fs from "node:fs/promises";
await fs.mkdir("qa-doors",{recursive:true});
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage","--no-sandbox"]}),report={commit:process.env.GITHUB_SHA,profiles:[]};
for(const [name,opts] of [["desktop",{viewport:{width:1280,height:720}}],["mobile",{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
 const ctx=await browser.newContext(opts),page=await ctx.newPage(),p={name,checks:{},errors:[]};report.profiles.push(p);
 page.on("pageerror",e=>p.errors.push(e.message));page.on("console",m=>{if(/Shader Error|VALIDATE_STATUS/.test(m.text()))p.errors.push(m.text().slice(0,1000));});
 let cdp=null,touch=false,key=null;
 const stop=async()=>{if(key){await page.keyboard.up(key);key=null;}if(touch){await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});touch=false;}};
 const move=async forward=>{
  await stop();
  if(name==="desktop"){key=forward?"w":"s";await page.keyboard.down(key);}
  else{cdp??=await ctx.newCDPSession(page);const r=await page.locator("#move-pad").boundingBox();if(!r)throw Error("Missing move pad");await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2+(forward?-1:1)*r.width*.29,id:1}]});touch=true;}
 };
 const state=()=>page.evaluate(()=>{
  const rt=ELEA_RUNTIME,actor=rt.getActors().eragon;let root=actor;while(root.parent)root=root.parent;
  const door=root.getObjectByName("carvahall-home-west-door-hinge"),target=rt.interactions.getCurrent();
  return {player:actor.position.toArray(),door:door?{angle:door.rotation.y,opened:!!door.userData.opened,opening:!!door.userData.opening}:null,target:target?{id:target.id,action:target.action}:null,interior:rt.interiorDiagnostics.snapshot().room,frame:rt.renderDiagnostics.snapshot().renderedFrames};
 });
 try{
  await page.goto("http://127.0.0.1:8765/?publicPreview=1&interiorPreview=1",{waitUntil:"domcontentloaded",timeout:45000});
  await page.waitForFunction(()=>!document.querySelector("#start-button")?.disabled||document.querySelector("#error-message")?.classList.contains("visible"),null,{timeout:180000});
  if(await page.locator("#start-button").isDisabled())throw Error("Boot failed");
  await page.locator("#start-button").click();await page.waitForFunction(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().renderedFrames>=3,null,{timeout:90000});
  const setup=await page.evaluate(()=>{
   const rt=ELEA_RUNTIME,room=rt.interiorDiagnostics.snapshot().zones.find(z=>z.id==="carvahall-home-west");if(!room||!rt.interiorDiagnostics.probe(room.id))return null;
   const actor=rt.getActors().eragon;let root=actor;while(root.parent)root=root.parent;
   const door=root.getObjectByName(room.id+"-door-hinge");if(!door)return null;
   const x=(room.bounds[0]+room.bounds[2])/2,z=room.bounds[3];
   actor.position.set(x,door.position.y,z+1.35);return {x,z};
  });
  if(!setup)throw Error("Missing door QA start");p.setup=setup;
  await page.waitForFunction(()=>ELEA_RUNTIME.interactions.getCurrent()?.id==="carvahall-home-west-door-open",null,{timeout:90000});
  p.before=await state();p.checks.initialClosed=!!p.before.door&&!p.before.door.opened&&Math.abs(p.before.door.angle)<.01;
  await move(true);await page.waitForFunction(z=>ELEA_RUNTIME.getActors().eragon.position.z<z+.72,setup.z,{timeout:90000});
  const frame=(await state()).frame;await page.waitForFunction(f=>ELEA_RUNTIME.renderDiagnostics.snapshot().renderedFrames>f+8,frame,{timeout:90000});await stop();
  p.blocked=await state();p.checks.closedCollider=p.blocked.player[2]>setup.z+.26&&p.blocked.interior!== "carvahall-home-west";
  if(name==="desktop")await page.keyboard.press("e");else await page.locator("#interact-tap").tap({timeout:30000});
  await page.waitForFunction(()=>{let r=ELEA_RUNTIME.getActors().eragon;while(r.parent)r=r.parent;return r.getObjectByName("carvahall-home-west-door-hinge")?.userData.opened===true;},null,{timeout:90000});
  p.opened=await state();p.checks.openedOnce=p.opened.door.opened&&p.opened.door.angle>1.42&&p.opened.target?.id!=="carvahall-home-west-door-open";
  // The real open prompt must stay absent; don't trigger a different furniture action.
  const openFrame=p.opened.frame;await page.waitForFunction(f=>ELEA_RUNTIME.renderDiagnostics.snapshot().renderedFrames>f+4,openFrame,{timeout:90000});
  const again=await state();p.checks.noRepeatPrompt=again.target?.id!=="carvahall-home-west-door-open"&&again.door.opened;
  await move(true);await page.waitForFunction(z=>ELEA_RUNTIME.getActors().eragon.position.z<z-.50&&ELEA_RUNTIME.interiorDiagnostics.snapshot().room==="carvahall-home-west",setup.z,{timeout:90000});await stop();
  p.inside=await state();p.checks.walkInside=p.inside.interior==="carvahall-home-west";await page.screenshot({path:"qa-doors/"+name+"-inside.png",timeout:60000});
  await move(false);await page.waitForFunction(z=>ELEA_RUNTIME.getActors().eragon.position.z>z+.55&&!ELEA_RUNTIME.interiorDiagnostics.snapshot().room,setup.z,{timeout:90000});await stop();
  p.outside=await state();p.checks.walkOutside=p.outside.interior===null;p.checks.remainsOpen=p.outside.door.opened&&p.outside.door.angle===p.opened.door.angle&&p.outside.target?.id!=="carvahall-home-west-door-open";await page.screenshot({path:"qa-doors/"+name+"-outside.png",timeout:60000});
  p.checks.noErrors=p.errors.length===0;
 }catch(e){p.failure=String(e.message||e);try{await stop();await page.screenshot({path:"qa-doors/"+name+"-failure.png",timeout:15000});}catch{}}
 finally{console.log("DOOR_QA "+JSON.stringify(p));await fs.writeFile("qa-doors/report.json",JSON.stringify(report,null,2));await ctx.close();}
}
await browser.close();report.passed=report.profiles.length===2&&report.profiles.every(p=>!p.failure&&Object.values(p.checks).every(Boolean)&&["initialClosed","closedCollider","openedOnce","noRepeatPrompt","walkInside","walkOutside","remainsOpen","noErrors"].every(k=>p.checks[k]===true));await fs.writeFile("qa-doors/report.json",JSON.stringify(report,null,2));if(!report.passed)process.exitCode=1;
