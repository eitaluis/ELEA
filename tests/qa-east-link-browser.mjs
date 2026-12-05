import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs/promises";
const output="qa-east-link-output";await fs.mkdir(output,{recursive:true});
const evidence={commit:process.env.GITHUB_SHA||null,views:[],errors:[],status:"started",profile:"safe · fixed daylight 10:30 · clear weather"};
import {chromium} from "playwright";
const launch=()=>chromium.launch({headless:true,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
let browser=await launch();
async function openSession(viewport){
 const context=await browser.newContext({viewport,deviceScaleFactor:1});
 await context.route("https://unpkg.com/three@0.160.0/**",async route=>{const rel=new URL(route.request().url()).pathname.replace("/three@0.160.0/",""),root=path.resolve("node_modules/three"),file=path.resolve(root,rel);if(!file.startsWith(root+path.sep))return route.abort();try{await route.fulfill({path:file,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"}});}catch{await route.continue();}});
 await context.route("https://fonts.googleapis.com/**",r=>r.abort());await context.route("https://fonts.gstatic.com/**",r=>r.abort());
 const page=await context.newPage();page.on("pageerror",e=>{evidence.errors.push({type:"pageerror",message:e.message});console.error("pageerror",e.message);});page.on("console",m=>{if(m.type()==="error"){const message=m.text();evidence.errors.push({type:/Shader Error|VALIDATE_STATUS|GL_INVALID_OPERATION|WebGLProgram.*error/i.test(message)?"shader":"console",message:message.slice(0,1000)});console.log("browser",message.slice(0,250));}});
 return page;
}
try{
 let page=await openSession({width:640,height:360});
 await page.goto("http://127.0.0.1:8765/?publicPreview=1&eastLinkQA=1&render=direct&gpu=safe&hour=10.5&weather=clear&particles=0&wind=0",{waitUntil:"domcontentloaded",timeout:120000});
 try{await page.waitForFunction(()=>!document.querySelector("#start-button").disabled,null,{timeout:180000});}catch(e){console.error("EAST_BOOT_DIAGNOSTICS",await page.evaluate(()=>({status:document.querySelector("#loading-status")?.textContent,message:document.querySelector("#loading-message")?.textContent,error:document.querySelector("#error-message")?.textContent,boot:window.ELEA_RUNTIME?.renderDiagnostics?.snapshot()?.bootJournal})));throw e;}
 await page.locator("#start-button").click();
 await page.waitForFunction(()=>document.querySelector("#loading").classList.contains("is-hidden")&&window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=4,null,{timeout:90000});
 const snapshot=()=>page.evaluate(()=>({status:ELEA_RUNTIME.environmentDiagnostics.snapshot().eastLinkQA,render:ELEA_RUNTIME.renderDiagnostics.snapshot(),keys:ELEA_RUNTIME.testTravel.destinations().map(d=>d.key)}));
 const initial=await snapshot();assert.equal(initial.status.forest,"unloaded");assert(initial.keys.includes(47));assert(initial.render.publicSolo);
 await page.evaluate(()=>{window.__eastLinkRuntime=ELEA_RUNTIME;});
 // Actual keyboard traversal from Palancar's eastern boundary to corridor.
 assert(await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(45)));
 const westBefore=await snapshot();assert.equal(westBefore.status.sector,"palancar");
 await page.keyboard.down("Shift");await page.keyboard.down("w");
 try{await page.waitForFunction(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot().eastLinkQA.sector==="corridor",null,{timeout:150000});}finally{await page.keyboard.up("w");await page.keyboard.up("Shift");}
 const westAfter=await snapshot();assert(westAfter.render.player[0]>3600);assert(!westAfter.render.frameError&&!westAfter.render.contextLost);
 assert(await page.evaluate(()=>window.__eastLinkRuntime===ELEA_RUNTIME));
 evidence.walkWest={before:westBefore.render.player,after:westAfter.render.player,sameRuntime:true};console.log("EAST_WEST_SEAM_WALK "+JSON.stringify(evidence.walkWest));
 assert(await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(47)));
 await page.waitForFunction(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot().eastLinkQA.forest==="ready",null,{timeout:180000});
 await page.waitForFunction(()=>ELEA_RUNTIME.testTravel.destinations().some(d=>d.key===54),null,{timeout:45000});
 const before=await snapshot();assert.equal(before.status.sector,"corridor");
 if(before.status.groundCover?.status==="approved-meadow-models")await page.waitForFunction(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot().eastLinkQA.groundCover.instances>0,null,{timeout:60000});
 console.log("EAST_COVER_BROWSER",JSON.stringify((await snapshot()).status.groundCover));
 // Walk forward east across the final 12m rather than teleporting across it.
 await page.keyboard.down("Shift");await page.keyboard.down("w");
 try{await page.waitForFunction(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot().eastLinkQA.sector==="forest",null,{timeout:150000});}finally{await page.keyboard.up("w");await page.keyboard.up("Shift");}
 const after=await snapshot();assert(after.render.player[0]>95040);assert(!after.render.frameError&&!after.render.contextLost);assert(await page.evaluate(()=>window.__eastLinkRuntime===ELEA_RUNTIME));
 console.log("EAST_LINK_BROWSER_QA "+JSON.stringify({before:before.render.player,after:after.render.player,keys:after.keys,resident:after.status.resident,sameRuntime:true}));
 evidence.walk={before:before.render.player,after:after.render.player,sameRuntime:true};
 assert.equal(after.status.forestAssets?.sourceTrunks,true);
 assert.equal(after.status.forestAssets?.edgeTrees,143);
 if(after.status.groundCover.material==="approved-meadow-pbr")assert.equal(after.status.forestAssets?.soilTransition,"borrowed-meadow-albedo-to-forest");
 const capture=async(key,name)=>{
  assert(await page.evaluate(key=>ELEA_RUNTIME.testTravel.jump(key),key));
  await page.waitForFunction(()=>{const r=ELEA_RUNTIME.renderDiagnostics.snapshot();return !r.frameError&&!r.contextLost;},null,{timeout:30000});
  const frame=(await snapshot()).render.renderedFrames;
  await page.waitForFunction(n=>ELEA_RUNTIME.renderDiagnostics.snapshot().renderedFrames>=n+12,frame,{timeout:90000});
  const d=await snapshot();
  assert(d.render.worldTime.fixed&&Math.abs(d.render.worldTime.hour-10.5)<.01);
  assert(!d.render.frameError&&!d.render.contextLost);
  await page.screenshot({path:output+"/"+name+".jpg",type:"jpeg",quality:85,timeout:45000});
  evidence.views.push({key,file:name+".jpg",player:d.render.player,camera:d.render.camera,cameraDirection:d.render.cameraDirection,sector:d.status.sector,groundCover:d.status.groundCover,stoneCover:d.status.stoneCover,forestAssets:d.status.forestAssets,renderedFrames:d.render.renderedFrames,atmosphereWeight:d.status.forestAtmosphereWeight,fogWeight:d.status.forestFogWeight,dayNight:d.render.dayNight,lighting:d.render.cinematicLook});
  console.log("EAST_VISUAL_QA "+JSON.stringify(evidence.views.at(-1)));
 };
 await page.setViewportSize({width:960,height:540});
 await capture(46,"01-plains");
 await capture(47,"02-forest-arrival");
 assert.equal(evidence.views.at(-1).fogWeight,0);
 await capture(54,"03a-west-approach");
 await page.waitForFunction(()=>{const c=ELEA_RUNTIME.environmentDiagnostics.snapshot().eastLinkQA.forestAssets.approachCover;return c?.grass.instances>0&&c?.stones.instances>0;},null,{timeout:90000});
 evidence.connectedApproach=(await snapshot()).status.forestAssets.approachCover;
 await page.screenshot({path:output+"/03a-west-approach.jpg",type:"jpeg",quality:85,timeout:45000});
 await capture(55,"03-transition");
 await capture(52,"07-trail-roots");
 await capture(53,"04-ancient-grove");
 assert(evidence.views.at(-1).cameraDirection[0]<-.5&&evidence.views.at(-1).cameraDirection[1]>0,"Grove camera must face west/up into trees");
 assert.equal(evidence.views.at(-1).fogWeight,1);
 await capture(56,"08-interior-seam");
 const extension=(await snapshot()).status.forestAssets.interiorExtension;assert(extension?.stage1Trees===354&&extension.stage2Trees===357&&extension.stage3Trees>100&&extension.cells===6);
 await page.keyboard.down("Shift");await page.keyboard.down("s");
 try{await page.waitForFunction(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().player[0]<96192,null,{timeout:150000});}finally{await page.keyboard.up("s");await page.keyboard.up("Shift");}
 const joined=await snapshot();assert.equal(joined.status.sector,"forest");assert(!joined.render.frameError&&!joined.render.contextLost);
 assert(await page.evaluate(()=>window.__eastLinkRuntime===ELEA_RUNTIME));
 await capture(57,"09-deep-forest");
 await capture(58,"10-depth-seam");
 await page.keyboard.down("Shift");await page.keyboard.down("s");
 try{await page.waitForFunction(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().player[0]<96576,null,{timeout:150000});}finally{await page.keyboard.up("s");await page.keyboard.up("Shift");}
 const depthJoined=await snapshot();assert.equal(depthJoined.status.sector,"forest");assert(!depthJoined.render.frameError&&!depthJoined.render.contextLost);assert(await page.evaluate(()=>window.__eastLinkRuntime===ELEA_RUNTIME));
 await capture(59,"11-depth-interior");
 await capture(60,"12-osilon-approach");
 await page.keyboard.down("Shift");await page.keyboard.down("s");
 try{await page.waitForFunction(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().player[0]<96960,null,{timeout:150000});}finally{await page.keyboard.up("s");await page.keyboard.up("Shift");}
 const siteJoined=await snapshot();assert.equal(siteJoined.status.sector,"forest");assert(!siteJoined.render.frameError&&!siteJoined.render.contextLost);assert(await page.evaluate(()=>window.__eastLinkRuntime===ELEA_RUNTIME));
 await capture(61,"13-osilon-clearing");await capture(62,"14-osilon-reservations");assert.equal((await snapshot()).status.forestAssets.osilon.plots,4);assert.equal((await snapshot()).status.forestAssets.osilon.materialStudies,2);assert.equal((await snapshot()).status.forestAssets.osilon.externalDonorModels,0);console.log("OSILON_MATERIAL_QA "+JSON.stringify((await snapshot()).status.forestAssets.osilon));
 evidence.interior={extension,walkedBackAcrossSeam:true,walkedBackAcrossDepthSeam:true,sameRuntime:true};console.log("EAST_INTERIOR_BROWSER_QA "+JSON.stringify(evidence.interior));
 await page.setViewportSize({width:640,height:360});
 assert((await snapshot()).keys.includes(9),"Guided proxy flight not registered");
 await page.evaluate(()=>{window.__eastFlightActors=ELEA_RUNTIME.getActors();});
 assert(await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(9)));
 await page.waitForFunction(()=>ELEA_RUNTIME.flightDiagnostics.snapshot().active,null,{timeout:45000});
 await page.waitForFunction(()=>!ELEA_RUNTIME.flightDiagnostics.snapshot().active,null,{timeout:180000});
 const air=await snapshot();assert.equal(air.status.sector,"forest");assert(!air.render.frameError&&!air.render.contextLost);
 assert(await page.evaluate(()=>{const a=ELEA_RUNTIME.getActors();return a.eragon===window.__eastFlightActors.eragon&&a.saphira===window.__eastFlightActors.saphira;}));
 evidence.guidedProxyFlight={landing:air.render.player,sameActors:true,mounted:false};console.log("EAST_GUIDED_BROWSER_QA "+JSON.stringify(evidence.guidedProxyFlight));
 // Compare the exact same local grove and quality in a second entry, not
 // two different stages of the approach. The previous context is released.
 const connected=evidence.views.find(v=>v.key===53);
 assert(connected.forestAssets.treeParity?.hash,"Missing real mesh signature");
 await browser.close();
 browser=await launch();
 page=await openSession({width:960,height:540});
 evidence.isolatedSession="fresh Chromium process";
 await page.goto("http://127.0.0.1:8765/?publicPreview=1&region=du-weldenvarden-west&render=direct&gpu=safe&hour=10.5&weather=clear&particles=0&wind=0",{waitUntil:"domcontentloaded",timeout:120000});
 await page.waitForFunction(()=>!document.querySelector("#start-button").disabled,null,{timeout:180000});
 await page.locator("#start-button").click();
 await page.waitForFunction(()=>document.querySelector("#loading").classList.contains("is-hidden")&&window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=4,null,{timeout:90000});
 assert(await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(41)));
 await page.waitForFunction(()=>{const c=ELEA_RUNTIME.environmentDiagnostics.snapshot().approachCover;return c?.grass.instances>0&&c?.stones.instances>0;},null,{timeout:90000});
 evidence.isolatedApproach=await page.evaluate(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot().approachCover);
 assert.deepEqual(evidence.isolatedApproach.signature,evidence.connectedApproach.signature);
 assert.equal(evidence.isolatedApproach.rockSource,evidence.connectedApproach.rockSource);
 await page.screenshot({path:output+"/06-isolated-west-approach.jpg",type:"jpeg",quality:85,timeout:45000});
 console.log("EAST_APPROACH_BROWSER_PARITY "+JSON.stringify({signature:evidence.isolatedApproach.signature,connected:evidence.connectedApproach,isolated:evidence.isolatedApproach}));
 assert(await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(62)));
 const isolatedExtension=await page.evaluate(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot().interiorExtension);assert.equal(isolatedExtension.trees,evidence.interior.extension.trees);assert.equal(isolatedExtension.cells,6);
 assert(await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(23)));
 const frame=await page.evaluate(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().renderedFrames);
 await page.waitForFunction(n=>ELEA_RUNTIME.renderDiagnostics.snapshot().renderedFrames>=n+12,frame,{timeout:90000});
 const isolated=await page.evaluate(()=>({assets:ELEA_RUNTIME.environmentDiagnostics.snapshot(),render:ELEA_RUNTIME.renderDiagnostics.snapshot()}));
 assert.deepEqual(isolated.assets.treeParity,connected.forestAssets.treeParity);
 assert.equal(isolated.assets.replacementAssets.soilTransition,connected.forestAssets.soilTransition);
 assert(!isolated.render.frameError&&!isolated.render.contextLost);
 const local=connected.player.map((v,i)=>v-(i===0?96000:0));
 assert(local.every((v,i)=>Math.abs(v-isolated.render.player[i])<.1));
 assert(connected.cameraDirection.every((v,i)=>Math.abs(v-isolated.render.cameraDirection[i])<.02),"Same local grove should have same camera direction");
 await page.screenshot({path:output+"/05-isolated-grove.jpg",type:"jpeg",quality:85,timeout:45000});
 evidence.parity={geometry:isolated.assets.treeParity,soil:isolated.assets.replacementAssets.soilTransition,connected:connected.player,isolated:isolated.render.player,connectedMeadow:connected.forestAssets.meadowOwnership,isolatedMeadow:isolated.assets.replacementAssets.meadowOwnership,cameraDirection:isolated.render.cameraDirection,lightingEqualNotAsserted:true};
 console.log("EAST_FOREST_PARITY_QA "+JSON.stringify(evidence.parity));
 assert(!evidence.errors.some(e=>e.type==="shader"||e.type==="pageerror"),JSON.stringify(evidence.errors));
 evidence.status="browser-capture-passed";
}catch(e){evidence.status="failed";evidence.failure=String(e);throw e;}
finally{await fs.writeFile(output+"/capture.json",JSON.stringify(evidence,null,2)+"\n");await browser.close();}
