import {chromium} from "playwright";
import fs from "node:fs/promises";
await fs.mkdir("qa-interiors",{recursive:true});
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage","--no-sandbox"]});
const report={commit:process.env.GITHUB_SHA,renderer:"Chromium / software WebGL",mode:"opt-in technical preview",profiles:[]};
for(const [name,options] of [["desktop",{viewport:{width:1280,height:720}}],["mobile",{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
 const ctx=await browser.newContext(options),page=await ctx.newPage(),p={name,rooms:[],errors:[],network:[],retiredRequests:[],checks:{}};report.profiles.push(p);
 page.on("request",r=>{if(/eitaluis\/CARVAHALL|assets\/prepared\/garrow-v1\//i.test(r.url()))p.retiredRequests.push(r.url());});
 page.on("pageerror",e=>p.errors.push(e.message));
 page.on("console",m=>{if(/Shader Error|VALIDATE_STATUS|shader.*compile|shader.*link/i.test(m.text()))p.errors.push(m.text().slice(0,4000));});
 page.on("requestfailed",r=>p.network.push({url:r.url(),error:r.failure()?.errorText}));
 page.on("response",r=>{if(r.status()>=400)p.network.push({url:r.url(),status:r.status()});});
 const snapshot=()=>page.evaluate(()=>({interior:ELEA_RUNTIME.interiorDiagnostics.snapshot(),render:ELEA_RUNTIME.renderDiagnostics.snapshot(),assets:ELEA_RUNTIME.environmentDiagnostics.snapshot(),online:ELEA_RUNTIME.multiplayer.snapshot()}));
 try{
 await page.goto("http://127.0.0.1:8765/?publicPreview=1&interiorPreview=1",{waitUntil:"domcontentloaded",timeout:45000});
 await page.waitForFunction(()=>!document.querySelector("#start-button")?.disabled||document.querySelector("#error-message")?.classList.contains("visible"),null,{timeout:180000});
 if(await page.locator("#start-button").isDisabled())throw Error("boot failed");
 await page.locator("#start-button").click();
 await page.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=3,null,{timeout:90000});
 const initial=await snapshot();p.checks.solo=initial.online.online===false;p.checks.preview=initial.interior.lighting.enabled===true;p.checks.rooms=initial.interior.zones.length>=11;
 for(const room of initial.interior.zones){
  const result={id:room.id};p.rooms.push(result);
  try{
   const before=await page.evaluate(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().renderedFrames);
   result.placement=await page.evaluate(id=>ELEA_RUNTIME.interiorDiagnostics.probe(id),room.id);
   if(!result.placement)throw Error("No safe position");
   await page.waitForFunction(({id,before})=>{const d=ELEA_RUNTIME.interiorDiagnostics.snapshot(),r=ELEA_RUNTIME.renderDiagnostics.snapshot();return d.room===id&&r.renderedFrames>before+2&&!r.frameError;},{id:room.id,before},{timeout:45000});
   const s=await snapshot();const [x,y,z]=s.render.camera,[x0,z0,x1,z1]=room.bounds;
   result.checks={cameraInside:x>x0&&x<x1&&z>z0&&z<z1&&y>room.floorY&&y<room.ceilingY,mode:["shoulder","eye"].includes(s.interior.mode),lightPool:s.interior.lighting.count<=2,context:!s.render.contextLost&&!s.render.frameError};
   result.render=s.render;result.lighting=s.interior.lighting;result.assets={garrow:s.assets?.garrow?.furniture,village:s.assets?.villageFurniture};
   await page.screenshot({path:"qa-interiors/"+name+"-"+room.id+".png",timeout:45000});
  }catch(e){result.failure=String(e.message||e);}
 }
 // Validate the second floor separately; QA placement is not a flight or walk test.
 const tower=initial.interior.zones.find(r=>r.id==="ristvak-baen-interior");
 if(tower){const level=tower.previewLevels?.find(v=>v.id==="upper");if(!level)throw Error("Missing upper level contract");const before=await page.evaluate(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().renderedFrames);const placement=await page.evaluate(()=>ELEA_RUNTIME.interiorDiagnostics.probe("ristvak-baen-interior","upper"));if(!placement)throw Error("Upper level placement rejected");await page.waitForFunction(({y,before})=>{const r=ELEA_RUNTIME.renderDiagnostics.snapshot(),d=ELEA_RUNTIME.interiorDiagnostics.snapshot();return Math.abs(r.player[1]-y)<.08&&r.renderedFrames>before+2&&d.room==="ristvak-baen-interior"&&d.mode==="eye"&&!r.frameError&&!r.contextLost;},{y:level.position[1],before},{timeout:45000});await page.screenshot({path:"qa-interiors/"+name+"-ristvak-upper.png",timeout:45000});p.checks.ristvakUpper=true;}
 else p.checks.ristvakUpper=false;
 // Confirm lighting turns off outside and camera exits interior mode.
 const before=await page.evaluate(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().renderedFrames);
 if(await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(1))){
  await page.waitForFunction(b=>{const d=ELEA_RUNTIME.interiorDiagnostics.snapshot(),r=ELEA_RUNTIME.renderDiagnostics.snapshot();return !d.room&&d.lighting.count===0&&r.renderedFrames>b+2;},before,{timeout:45000});
  p.checks.exit=true;
 }else p.checks.exit=false;
 p.checks.noErrors=p.errors.length===0;p.checks.noRetiredRepoRequests=p.retiredRequests.length===0;p.checks.noMissingLocalPackages=!p.network.some(r=>r.url.includes("/src/regions/palancar/assets/prepared/"));
 }catch(e){p.failure=String(e.message||e);try{await page.screenshot({path:"qa-interiors/"+name+"-failure.png",timeout:15000});}catch{}}
 finally{await fs.writeFile("qa-interiors/report.json",JSON.stringify(report,null,2));await ctx.close();}
}
await browser.close();
report.sameRooms=report.profiles.length===2&&report.profiles.every(p=>p.rooms.length>=11)&&JSON.stringify(report.profiles[0].rooms.map(r=>r.id))===JSON.stringify(report.profiles[1].rooms.map(r=>r.id));
report.passed=report.sameRooms&&report.profiles.every(p=>!p.failure&&Object.values(p.checks).every(Boolean)&&p.rooms.every(r=>!r.failure&&Object.values(r.checks||{}).every(Boolean)));
await fs.writeFile("qa-interiors/report.json",JSON.stringify(report,null,2));
console.log("INTERIOR_QA "+JSON.stringify({passed:report.passed,sameRooms:report.sameRooms,profiles:report.profiles.map(p=>({name:p.name,checks:p.checks,failure:p.failure,rooms:p.rooms.map(r=>({id:r.id,checks:r.checks,failure:r.failure}))}))}));
if(!report.passed)process.exitCode=1;
