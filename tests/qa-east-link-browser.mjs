import assert from "node:assert/strict";
import path from "node:path";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const context=await browser.newContext({viewport:{width:640,height:360},deviceScaleFactor:1});
 await context.route("https://unpkg.com/three@0.160.0/**",async route=>{const rel=new URL(route.request().url()).pathname.replace("/three@0.160.0/",""),root=path.resolve("node_modules/three"),file=path.resolve(root,rel);if(!file.startsWith(root+path.sep))return route.abort();try{await route.fulfill({path:file,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"}});}catch{await route.continue();}});
 await context.route("https://fonts.googleapis.com/**",r=>r.abort());await context.route("https://fonts.gstatic.com/**",r=>r.abort());
 const page=await context.newPage();page.on("pageerror",e=>console.error("pageerror",e.message));page.on("console",m=>{if(m.type()==="error")console.log("browser",m.text().slice(0,250));});
 await page.goto("http://127.0.0.1:8765/?publicPreview=1&eastLinkQA=1&render=direct&gpu=safe&cycle=0&particles=0&wind=0",{waitUntil:"domcontentloaded"});
 try{await page.waitForFunction(()=>!document.querySelector("#start-button").disabled,null,{timeout:180000});}catch(e){console.error("EAST_BOOT_DIAGNOSTICS",await page.evaluate(()=>({status:document.querySelector("#loading-status")?.textContent,message:document.querySelector("#loading-message")?.textContent,error:document.querySelector("#error-message")?.textContent,boot:window.ELEA_RUNTIME?.renderDiagnostics?.snapshot()?.bootJournal})));throw e;}
 await page.locator("#start-button").click();
 await page.waitForFunction(()=>document.querySelector("#loading").classList.contains("is-hidden")&&window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=4,null,{timeout:90000});
 const snapshot=()=>page.evaluate(()=>({status:ELEA_RUNTIME.environmentDiagnostics.snapshot().eastLinkQA,render:ELEA_RUNTIME.renderDiagnostics.snapshot(),keys:ELEA_RUNTIME.testTravel.destinations().map(d=>d.key)}));
 const initial=await snapshot();assert.equal(initial.status.forest,"unloaded");assert(initial.keys.includes(47));assert(initial.render.publicSolo);
 await page.evaluate(()=>{window.__eastLinkRuntime=ELEA_RUNTIME;});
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
}finally{await browser.close();}
