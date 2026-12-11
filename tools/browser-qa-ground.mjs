import {chromium} from "playwright";
import fs from "node:fs/promises";
await fs.mkdir("qa-output",{recursive:true});
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage","--no-sandbox"]});
const report={commit:process.env.GITHUB_SHA,renderer:"Chromium / SwiftShader (software WebGL)",profiles:[]};
for(const [name,options] of [["desktop",{viewport:{width:1280,height:720}}],["mobile",{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
 const context=await browser.newContext(options),page=await context.newPage();
 const result={name,errors:[],shaderErrors:[],network:[],retiredRequests:[],checks:{}};report.profiles.push(result);
 page.on("request",r=>{if(/eitaluis\/CARVAHALL|assets\/prepared\/garrow-v1\//i.test(r.url()))result.retiredRequests.push(r.url());});
 page.on("pageerror",e=>result.errors.push(e.message));
 page.on("console",m=>{if(/Shader Error|VALIDATE_STATUS|shader.*compile|shader.*link/i.test(m.text()))result.shaderErrors.push(m.text().slice(0,12000));});
 page.on("requestfailed",r=>result.network.push({url:r.url(),error:r.failure()?.errorText}));
 page.on("response",r=>{if(r.status()>=400)result.network.push({url:r.url(),status:r.status()});});
 try{
  await page.goto("http://127.0.0.1:8765/?publicPreview=1",{waitUntil:"domcontentloaded",timeout:45000});
  await page.waitForFunction(()=>!document.querySelector("#start-button")?.disabled||document.querySelector("#error-message")?.classList.contains("visible"),null,{timeout:180000});
  result.boot=await page.evaluate(()=>({disabled:document.querySelector("#start-button").disabled,status:document.querySelector("#loading-status").textContent,error:document.querySelector("#error-message").textContent}));
  if(result.boot.disabled)throw Error("Boot failed");
  await page.locator("#start-button").click();
  await page.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=3,null,{timeout:90000});
  const snapshot=()=>page.evaluate(()=>({render:window.ELEA_RUNTIME.renderDiagnostics.snapshot(),env:window.ELEA_RUNTIME.environmentDiagnostics.snapshot(),destinations:window.ELEA_RUNTIME.testTravel.destinations()}));
  result.initial=await snapshot();const {render,env,destinations}=result.initial;
  result.checks.solo=render.publicSolo===true&&await page.evaluate(()=>ELEA_RUNTIME.multiplayer.snapshot().online===false&&ELEA_RUNTIME.multiplayer.snapshot().available===false);
  Object.assign(result.checks,{frames:render.renderedFrames>=3&&!render.contextLost&&!render.frameError,meadowPBR:env?.meadowGround===true,meadowGLB:env?.meadowGrass===true,meadowCount:env?.meadowInstances>=2500,renderProfile:name==='mobile'?(render.status==='direct-render-mobile-safe'||(render.status==='direct-render-gpu-safe'&&render.graphicsStartup?.safe===true)||render.postRendered===true):render.postRendered===true,cliffPBR:env?.polyHaven?.cliff==='loaded-pbr',realSpine:env?.spineRelief?.status==='real-dem-active'&&env?.topography?.realSpineRelief===true,modularCliffRemoved:env?.approvedLandscape?.cliff?.state==='retired-as-dominant-surface'&&env?.approvedLandscape?.mountainside?.state==='retired-as-dominant-surface',northGrid:env?.topography?.northColumns>309,mountainV8:env?.topography?.mountainMaterial==='spine-multiscale-v8'&&env?.topography?.mountainExposure?.revision==='terrain-horizon-v1'&&env?.topography?.mountainExposure?.shadowedSamples>0,waterV7:(env?.topography?.water?.cascadeRevision??env?.topography?.water?.revision)==='seam-continuous-advected-foam-v7'&&env?.topography?.water?.foamMask===true&&env?.topography?.water?.fallRows>=91,granitePBR:env?.graniteRock==='loaded-pbr',forestCount:env?.forestInstances>10000,forestAdult:env?.spruce===true,forestYoung:env?.youngSpruce==='loaded',forestFarAdult:env?.forestFarLOD?.adult===true,forestFarYoung:env?.forestFarLOD?.young===true});
  await page.screenshot({path:"qa-output/"+name+"-village.png",timeout:120000});
  if(name==="mobile"){
   await page.locator('button[data-quick="mobile-menu"]').tap({timeout:60000,noWaitAfter:true});
   await page.locator("#quick-dialog").getByRole("button",{name:"Mapa",exact:true}).tap({timeout:60000,noWaitAfter:true});
   await page.waitForFunction(()=>document.querySelector("#quick-dialog").open&&document.querySelector(".regional-map-position")?.textContent.includes("Você está"),null,{timeout:15000});
   result.checks.mobileMap=await page.locator(".regional-map-canvas").isVisible();
   await page.screenshot({path:"qa-output/mobile-map.png",timeout:120000});
   await page.locator("#quick-close").tap({timeout:60000,noWaitAfter:true});
  }
  const target=destinations.find(d=>d.key===2);
  result.checks.igualdaDestination=!!target;
  const jump=!!target&&await page.evaluate(()=>window.ELEA_RUNTIME.testTravel.jump(2));
  result.checks.igualdaJump=!!jump;
  if(jump){
   await page.waitForFunction(p=>{const a=window.ELEA_RUNTIME.renderDiagnostics.snapshot().player;return Math.hypot(a[0]-p[0],a[2]-p[2])<5;},target.position,{timeout:45000});
   await page.screenshot({path:"qa-output/"+name+"-igualda.png",timeout:120000});
   result.river=await snapshot();
   if(name==="desktop"){
    try{
     if(!await page.evaluate(()=>!!document.pointerLockElement))await page.locator("#world").click({position:{x:640,y:360},timeout:10000});
     await page.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:10000});
     await page.evaluate(()=>document.dispatchEvent(new MouseEvent("mousemove",{movementX:0,movementY:-510,bubbles:true})));
     await page.waitForFunction(()=>window.ELEA_RUNTIME.renderDiagnostics.snapshot().cameraDirection?.[1]>.35,null,{timeout:30000});
     await page.screenshot({path:"qa-output/"+name+"-igualda-up.png",timeout:120000});
     result.panorama=await snapshot();
    }catch(e){result.panoramaWarning=String(e.message||e);}
   }
  }
  result.checks.noRetiredRepoRequests=result.retiredRequests.length===0;result.checks.noMissingLocalPackages=!result.network.some(r=>r.url.includes("/src/regions/palancar/assets/prepared/"));result.checks.shaders=result.shaderErrors.length===0;result.checks.pageErrors=result.errors.length===0;
 }catch(e){result.failure=String(e.message||e);try{await page.screenshot({path:"qa-output/"+name+"-failure.png",timeout:15000});}catch{}}
 finally{console.log("QA_PROFILE "+JSON.stringify(result));await fs.writeFile("qa-output/report.json",JSON.stringify(report,null,2));await context.close();}
}
await browser.close();
const counts=report.profiles.map(p=>p.initial?.env?.meadowInstances);
report.samePopulation=counts.length===2&&counts.every(n=>Number.isInteger(n)&&n===counts[0]);
const forestCounts=report.profiles.map(p=>p.initial?.env?.forestInstances);
report.sameForestPopulation=forestCounts.length===2&&forestCounts.every(n=>Number.isInteger(n)&&n===forestCounts[0]);
await fs.writeFile("qa-output/report.json",JSON.stringify(report,null,2));
console.log("QA_SUMMARY "+JSON.stringify({samePopulation:report.samePopulation,sameForestPopulation:report.sameForestPopulation,profiles:report.profiles.map(p=>({name:p.name,checks:p.checks,failure:p.failure,render:p.initial?.render?.status,meadowInstances:p.initial?.env?.meadowInstances,forestInstances:p.initial?.env?.forestInstances,forestFarLOD:p.initial?.env?.forestFarLOD,spineRelief:p.initial?.env?.spineRelief,panoramaCaptured:!!p.panorama,panoramaWarning:p.panoramaWarning,topography:p.initial?.env?.topography,cliffComposition:p.initial?.env?.approvedLandscape?.cliff,mountainsideComposition:p.initial?.env?.approvedLandscape?.mountainside,triangles:p.initial?.render?.triangles,drawCalls:p.initial?.render?.drawCalls}))}));
if(!report.samePopulation||!report.sameForestPopulation||report.profiles.some(p=>p.failure||Object.values(p.checks).some(v=>!v)))process.exitCode=1;
