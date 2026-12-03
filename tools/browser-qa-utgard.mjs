import {chromium} from "playwright";
import fs from "node:fs/promises";
await fs.mkdir("qa-utgard",{recursive:true});
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage","--no-sandbox"]});
const report={profiles:[],commit:process.env.GITHUB_SHA};
for(const [name,options] of [["desktop",{viewport:{width:1280,height:720}}],["mobile",{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
 const context=await browser.newContext(options),page=await context.newPage(),p={name,errors:[],captures:[],checks:{}};report.profiles.push(p);
 page.on("pageerror",e=>p.errors.push(e.message));page.on("console",m=>{if(/Shader Error|VALIDATE_STATUS|shader.*compile|shader.*link/i.test(m.text()))p.errors.push(m.text().slice(0,10000));});
 try{
 await page.goto("http://127.0.0.1:8765/?publicPreview=1",{waitUntil:"domcontentloaded",timeout:45000});
 await page.waitForFunction(()=>!document.querySelector("#start-button")?.disabled||document.querySelector("#error-message")?.classList.contains("visible"),null,{timeout:180000});
 if(await page.locator("#start-button").isDisabled())throw Error("Boot failed");
 await page.locator("#start-button").click();
 await page.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=3,null,{timeout:90000});
 const snapshot=()=>page.evaluate(()=>({render:ELEA_RUNTIME.renderDiagnostics.snapshot(),material:ELEA_RUNTIME.environmentDiagnostics.snapshot()?.topography?.utgardMaterials,destinations:ELEA_RUNTIME.testTravel.destinations()}));
 const initial=await snapshot();p.checks.initialIdle=initial.material?.state==="idle";p.checks.destinations=[22,23,24].every(k=>initial.destinations.some(d=>d.key===k));
 for(const key of [22,23,24]){
  if(!await page.evaluate(key=>ELEA_RUNTIME.testTravel.jump(key),key))throw Error("Jump failed "+key);
  await page.waitForFunction(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot()?.topography?.utgardMaterials?.state==="textures-loaded-awaiting-render-qa",null,{timeout:240000});
  const s=await snapshot(),target=s.destinations.find(d=>d.key===key),before=s.render.renderedFrames;
  await page.waitForFunction(({pos,before})=>{const r=ELEA_RUNTIME.renderDiagnostics.snapshot();return Math.hypot(r.player[0]-pos[0],r.player[2]-pos[2])<5&&r.renderedFrames>before+2&&!r.frameError&&!r.contextLost;},{pos:target.position,before},{timeout:45000});
  await page.screenshot({path:"qa-utgard/"+name+"-"+key+".png",timeout:90000});const after=await snapshot();p.captures.push({key,material:after.material,render:after.render});
  if(key===22){const v=target.lookAt;if(!v)throw Error("missing tower sightline");const d=v.map((x,i)=>x-after.render.camera[i]),len=Math.hypot(...d);p.checks.towerFacing=d.reduce((sum,x,i)=>sum+x*after.render.cameraDirection[i],0)/len>.995;}
 }
 p.checks.local=p.captures.length===3&&p.captures.every(c=>c.material.delivery==="prepared-local"&&c.material.transferBytes>0&&c.material.transferBytes<=8388608&&!c.render.frameError&&!c.render.contextLost);
 if(!await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(1)))throw Error("Return failed");
 await page.waitForFunction(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot()?.topography?.utgardMaterials?.state==="unloaded",null,{timeout:45000});p.checks.release=true;p.checks.noErrors=p.errors.length===0;
 }catch(e){p.failure=String(e.message||e);try{p.diagnostic=await page.evaluate(()=>({boot:document.querySelector("#loading-status")?.textContent,error:document.querySelector("#error-message")?.textContent,render:window.ELEA_RUNTIME?.renderDiagnostics?.snapshot(),material:window.ELEA_RUNTIME?.environmentDiagnostics?.snapshot()?.topography?.utgardMaterials}));await page.screenshot({path:"qa-utgard/"+name+"-failure.png",timeout:15000});}catch{}}finally{await fs.writeFile("qa-utgard/report.json",JSON.stringify(report,null,2));console.log("UTGARD_QA "+JSON.stringify(p));await context.close();}
}
await browser.close();report.passed=report.profiles.every(p=>!p.failure&&Object.values(p.checks).every(Boolean));await fs.writeFile("qa-utgard/report.json",JSON.stringify(report,null,2));if(!report.passed)process.exitCode=1;
