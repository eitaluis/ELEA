import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs/promises";
import {chromium} from "playwright";
const mode=process.argv[2];
assert(["isolated","connected"].includes(mode),"Choose isolated or connected");
const out="qa-east-normal-"+mode;await fs.mkdir(out,{recursive:true});
const evidence={commit:process.env.GITHUB_SHA||null,mode,requested:"normal WebGL2 / cinematic / fixed 10:30 clear",views:[],errors:[],status:"started"};
const browser=await chromium.launch({headless:true,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const context=await browser.newContext({viewport:{width:640,height:360},deviceScaleFactor:1});
 await context.route("https://unpkg.com/three@0.160.0/**",async route=>{
  const rel=new URL(route.request().url()).pathname.replace("/three@0.160.0/",""),root=path.resolve("node_modules/three"),file=path.resolve(root,rel);
  if(!file.startsWith(root+path.sep))return route.abort();
  try{await route.fulfill({path:file,headers:{"access-control-allow-origin":"*"}});}catch{await route.continue();}
 });
 await context.route("https://fonts.googleapis.com/**",r=>r.abort());
 await context.route("https://fonts.gstatic.com/**",r=>r.abort());
 const page=await context.newPage();
 page.on("pageerror",e=>evidence.errors.push({type:"pageerror",message:e.message}));
 page.on("console",m=>{if(m.type()==="error"){const message=m.text();evidence.errors.push({type:/Shader Error|VALIDATE_STATUS|GL_INVALID_OPERATION|WebGLProgram.*error/i.test(message)?"shader":"console",message:message.slice(0,1000)});}});
 const q=mode==="connected"?"eastLinkQA=1":"region=du-weldenvarden-west";
 await page.goto("http://127.0.0.1:8765/?publicPreview=1&"+q+"&gpu=normal&render=cinematic&hour=10.5&weather=clear",{waitUntil:"domcontentloaded",timeout:120000});
 await page.waitForFunction(()=>{const b=document.querySelector("#start-button");return b&&!b.disabled;},null,{timeout:240000});
 await page.locator("#start-button").click();
 await page.waitForFunction(()=>document.querySelector("#loading").classList.contains("is-hidden")&&window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=4,null,{timeout:180000});
 const read=()=>page.evaluate(()=>({assets:ELEA_RUNTIME.environmentDiagnostics.snapshot(),render:ELEA_RUNTIME.renderDiagnostics.snapshot()}));
 const jump=async key=>{assert(await page.evaluate(k=>ELEA_RUNTIME.testTravel.jump(k),key),"Missing test destination "+key);};
 let first=await read();evidence.boot={graphics:first.render.graphicsStartup,status:first.render.status,probe:first.assets.hdrEnvironment,memory:first.render.memory};
 assert(first.render.publicSolo);
 assert.equal(first.render.graphicsStartup.mode,"webgl2-normal","Normal profile silently fell back");
 if(mode==="connected"){
  await jump(47);
  await page.waitForFunction(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot().eastLinkQA.forest==="ready"&&ELEA_RUNTIME.testTravel.destinations().some(d=>d.key===53),null,{timeout:240000});
 }
 for(const [key,label] of (mode==="connected"?[[52,"roots"],[53,"grove"]]:[[22,"roots"],[23,"grove"]])){
  await jump(key);
  const f=(await read()).render.renderedFrames;
  await page.waitForFunction(n=>ELEA_RUNTIME.renderDiagnostics.snapshot().renderedFrames>=n+12,f,{timeout:180000});
  if(mode==="connected")await page.waitForFunction(()=>{const s=ELEA_RUNTIME.environmentDiagnostics.snapshot().regionalEnvironment;return s.weight>=.999&&s.fogWeight>=.999;},null,{timeout:180000});
  const d=await read(),r=d.render,a=d.assets,forest=mode==="connected"?a.eastLinkQA.forestAssets:a;
  const view={key,label,player:r.player,camera:r.camera,cameraDirection:r.cameraDirection,treeParity:forest.treeParity,graphics:r.graphicsStartup,renderer:r.status,postRendered:r.postRendered,lighting:r.cinematicLook,dayNight:r.dayNight,probe:a.hdrEnvironment,regionalEnvironment:a.regionalEnvironment,drawCalls:r.drawCalls,triangles:r.triangles,memory:r.memory,frameError:r.frameError,contextLost:r.contextLost};
  evidence.views.push(view);
  await page.screenshot({path:out+"/"+label+".jpg",type:"jpeg",quality:90,timeout:120000});
  console.log("EAST_NORMAL_VIEW "+JSON.stringify(view));
  assert(!r.frameError&&!r.contextLost);
  assert(r.worldTime.fixed&&Math.abs(r.worldTime.hour-10.5)<.01);
  assert.equal(r.status,"cinematic-single-pass-desktop","Requested full cinematic path not active");
  assert(r.postRendered&&forest.treeParity?.hash);
  if(label==="grove")assert(r.cameraDirection[0]<-.5&&r.cameraDirection[1]>0);
 }
 assert(!evidence.errors.some(e=>e.type==="shader"||e.type==="pageerror"),JSON.stringify(evidence.errors));
 evidence.status="normal-capture-passed";
}catch(e){evidence.status="failed";evidence.failure=String(e);throw e;}
finally{await fs.writeFile(out+"/capture.json",JSON.stringify(evidence,null,2)+"\n");await browser.close();}
