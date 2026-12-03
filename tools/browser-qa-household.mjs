import {chromium} from "playwright";
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const output="qa-household",report={commit:process.env.GITHUB_SHA,errors:[],samples:[]};
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage","--no-sandbox"]});
try{
 const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1});
 await context.route("https://unpkg.com/three@0.160.0/**",async route=>{
  const rel=new URL(route.request().url()).pathname.replace("/three@0.160.0/","");
  const base=path.resolve("node_modules/three"),file=path.resolve(base,rel);
  if(!file.startsWith(base+path.sep))return route.abort();
  try{await route.fulfill({path:file,headers:{"access-control-allow-origin":"*"}});}catch{await route.continue();}
 });
 const page=await context.newPage();
 page.on("pageerror",e=>report.errors.push(e.message));
 await page.goto("http://127.0.0.1:8765/?publicPreview=1&region=palancar&hour=22&firePreview=1&gpu=safe",{waitUntil:"domcontentloaded",timeout:45000});
 await page.waitForFunction(()=>!document.querySelector("#start-button")?.disabled||document.querySelector("#error-message")?.classList.contains("visible"),null,{timeout:180000});
 assert.equal(await page.locator("#start-button").isDisabled(),false,await page.locator("#error-message").textContent());
 await page.locator("#start-button").click();
 await page.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=3,null,{timeout:90000});
 report.boot=await page.evaluate(()=>ELEA_RUNTIME.renderDiagnostics.snapshot());
 assert(report.boot.publicSolo&&!report.boot.frameError&&!report.boot.contextLost);
 const room="carvahall-home-west";
 report.probe=await page.evaluate(room=>ELEA_RUNTIME.interiorDiagnostics.probe(room),room);
 assert(report.probe,"safe west-house interior position unavailable");
 await page.waitForFunction(()=>{const f=ELEA_RUNTIME.environmentDiagnostics.snapshot()?.firePilot;return f?.homeSource?.state==="registered"&&f.households?.some(h=>h.roomId==="carvahall-home-west"&&h.state==="registered");},null,{timeout:90000});
 await page.screenshot({path:output+"/west-before.png",timeout:90000});
 for(let i=0;i<30;i++){
  const sample=await page.evaluate(()=>ELEA_RUNTIME.npcDiagnostics.advanceHouseholdQA(8));
  report.samples.push(sample);await fs.writeFile(output+"/report.json",JSON.stringify(report,null,2));
  console.log("HOUSEHOLD_SAMPLE",JSON.stringify({i,ok:sample.ok,reason:sample.reason,actor:sample.actor,doorOpen:sample.doorOpen,homeSource:sample.homeSource,reserved:sample.reserved}));
  assert(sample.ok,JSON.stringify(sample));
  if(sample.actor?.fire?.phase==="done")break;
 }
 const final=report.samples.at(-1);
 report.final=final;
 assert.equal(final.actor?.fire?.phase,"done","Elain must complete actual contact and return");
 assert(final.doorOpen);assert(final.fixtures.fixtures.some(f=>f.id===room+"-candles"&&f.lit));
 assert(final.actor.fire.flameError<=.065);assert(final.actor.fire.returnError<=1e-6);assert.equal(final.actor.fire.held,false);assert.deepEqual(final.reserved,[]);
 assert.equal(report.errors.length,0);
 await page.screenshot({path:output+"/west-after.png",timeout:90000});
 report.passed=true;
}catch(e){report.failure=String(e.stack||e);console.error(report.failure);process.exitCode=1;}
finally{await fs.writeFile(output+"/report.json",JSON.stringify(report,null,2));await browser.close();}
