import assert from "node:assert/strict";
import path from "node:path";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const context=await browser.newContext({viewport:{width:640,height:360},deviceScaleFactor:1});
 await context.route("https://unpkg.com/three@0.160.0/**",async route=>{
  const rel=new URL(route.request().url()).pathname.replace("/three@0.160.0/","");
  const root=path.resolve("node_modules/three"),file=path.resolve(root,rel);
  if(!file.startsWith(root+path.sep))return route.abort();
  try{await route.fulfill({path:file,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"}});}catch{await route.continue();}
 });
 await context.route("https://fonts.googleapis.com/**",route=>route.abort());
 await context.route("https://fonts.gstatic.com/**",route=>route.abort());
 const page=await context.newPage();page.on("pageerror",e=>console.error("pageerror",e.message));
 await page.goto("http://127.0.0.1:8765/?publicPreview=1&region=du-weldenvarden-west&render=direct&gpu=safe&cycle=0&particles=0&wind=0",{waitUntil:"domcontentloaded",timeout:45000});
 await page.waitForFunction(()=>!document.querySelector("#start-button").disabled,null,{timeout:120000});
 await page.locator("#start-button").click({timeout:30000});
 await page.waitForFunction(()=>document.querySelector("#loading").classList.contains("is-hidden")&&window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>0,null,{timeout:90000});
 const initial=await page.evaluate(()=>({asset:ELEA_RUNTIME.environmentDiagnostics.snapshot().westApproach,keys:ELEA_RUNTIME.testTravel.destinations().map(d=>d.key),render:ELEA_RUNTIME.renderDiagnostics.snapshot()}));
 assert.equal(initial.asset?.continuousToForest,true);assert.equal(initial.asset?.connectedToPalancar,false);assert([21,22,23,41,42].every(k=>initial.keys.includes(k)));assert(!initial.render.frameError&&!initial.render.contextLost);
 assert(await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(41)));
 await page.waitForFunction(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().player[0]<-890,null,{timeout:45000});
 assert(await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(21)));
 await page.waitForFunction(()=>Math.abs(ELEA_RUNTIME.renderDiagnostics.snapshot().player[0]+160)<1,null,{timeout:45000});
 const before=await page.evaluate(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().player);
 await page.keyboard.down("Shift");await page.keyboard.down("s");
 try{await page.waitForFunction(()=>ELEA_RUNTIME.renderDiagnostics.snapshot().player[0]<-193,null,{timeout:150000});}finally{await page.keyboard.up("s");await page.keyboard.up("Shift");}
 const after=await page.evaluate(()=>ELEA_RUNTIME.renderDiagnostics.snapshot());
 assert(after.player.every(Number.isFinite)&&!after.frameError&&!after.contextLost);
 console.log("BROWSER_WEST_APPROACH_QA "+JSON.stringify({keys:initial.keys,before,after:after.player,frames:after.renderedFrames,connectedToPalancar:false}));
}finally{await browser.close();}
