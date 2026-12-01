// Browser smoke test: exact production loader + actual pinned population.
// This tests runtime behavior in a controlled rendering fixture; the full scene test is separate.
import { chromium } from "../.qa/node_modules/playwright/index.mjs";
import { mkdir,writeFile } from "node:fs/promises";
const base="http://127.0.0.1:8765";
await mkdir("qa-fauna",{recursive:true});
const browser=await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
try{
 await page.goto(base+"/tests/fauna-browser.html",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>window.faunaQA?.done===true,{},{timeout:90000});
 const result=await page.evaluate(()=>window.faunaQA);
 console.log("CONTROLLED_RUNTIME",JSON.stringify(result));
 await page.screenshot({path:"qa-fauna/runtime.png"});
 await writeFile("qa-fauna/runtime.json",JSON.stringify({result,errors},null,2));
 if(!result.ok)throw Error(result.error||"Runtime QA failed");
 // Actual ELEA app: verify full scene boots, all animals load, visible NPCs move.
 const game=await browser.newPage({viewport:{width:960,height:540}});
 const gameErrors=[];game.on("pageerror",e=>gameErrors.push(e.message));
 try{
  await game.goto(base+"/index.html",{waitUntil:"domcontentloaded",timeout:45000});
  await game.waitForFunction(()=>window.ELEA_RUNTIME?.npcDiagnostics?.snapshot()?.fauna?.loaded===32,{},{timeout:120000});
  await game.locator("#start-button").click({timeout:120000});
  await game.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>4,{},{timeout:60000});
  const before=await game.evaluate(()=>window.ELEA_RUNTIME.npcDiagnostics.snapshot());
  await game.waitForFunction(b=>{
   const s=window.ELEA_RUNTIME.npcDiagnostics.snapshot();
   return s.actors.some(a=>a.kind==="animal"&&a.visible&&b.some(v=>v.id===a.id&&Math.hypot(v.position[0]-a.position[0],v.position[2]-a.position[2])>.3));
  },before.actors,{timeout:90000});
  const after=await game.evaluate(()=>({npc:window.ELEA_RUNTIME.npcDiagnostics.snapshot(),render:window.ELEA_RUNTIME.renderDiagnostics.snapshot()}));
  await game.screenshot({path:"qa-fauna/game.png",timeout:30000});
  await writeFile("qa-fauna/game.json",JSON.stringify({ok:true,before,after,errors:gameErrors},null,2));
  console.log("FULL_GAME",JSON.stringify({loaded:after.npc.fauna.loaded,visible:after.npc.actors.filter(a=>a.kind==="animal"&&a.visible).length,frames:after.render.renderedFrames}));
 }catch(e){
  const details=await game.evaluate(()=>({npc:window.ELEA_RUNTIME?.npcDiagnostics?.snapshot(),render:window.ELEA_RUNTIME?.renderDiagnostics?.snapshot(),loading:document.getElementById("loading-message")?.textContent})).catch(()=>null);
  await writeFile("qa-fauna/game.json",JSON.stringify({ok:false,error:e.message,details,errors:gameErrors},null,2));
  console.log("FULL_GAME_FAILED",e.message,JSON.stringify(details));
  throw e;
 }finally{await game.close();}
}finally{await browser.close();}
