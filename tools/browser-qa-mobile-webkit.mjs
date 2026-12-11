import {webkit,devices} from "playwright";
import fs from "node:fs/promises";
await fs.mkdir("qa-output",{recursive:true});
const report={commit:process.env.GITHUB_SHA,engine:"Playwright WebKit on Linux, iPhone emulation (not physical iOS)",attempts:[]};
const browser=await webkit.launch();
const options={...devices["iPhone 13"],viewport:{width:844,height:390},screen:{width:844,height:390},deviceScaleFactor:2};
const context=await browser.newContext(options);
const url="http://127.0.0.1:8765/?publicPreview=1&gpu=safe";
try{
 for(let i=0;i<2;i++){
  const page=await context.newPage(),result={attempt:i+1,errors:[],navigations:0,crashed:false};
  report.attempts.push(result);
  page.on("crash",()=>{result.crashed=true;});
  page.on("pageerror",e=>result.errors.push(e.message));
  page.on("framenavigated",frame=>{if(frame===page.mainFrame())result.navigations++;});
  try{
   await page.goto(url,{waitUntil:"domcontentloaded",timeout:45000});
   await page.waitForFunction(()=>!document.querySelector("#start-button")?.disabled||document.querySelector("#error-message")?.classList.contains("visible"),null,{timeout:180000});
   result.boot=await page.evaluate(()=>({title:document.querySelector("#loading-title").textContent,status:document.querySelector("#loading-status").textContent,error:document.querySelector("#error-message").textContent,disabled:document.querySelector("#start-button").disabled}));
   if(result.boot.disabled||result.boot.title==="Entrada interrompida")throw Error("World boot not ready");
   await page.locator("#start-button").tap({timeout:30000});
   await page.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics.snapshot().entryFrames>=4,null,{timeout:180000});
   await page.locator("#move-pad").tap({timeout:30000});
   await page.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics.snapshot().entryFrames>=60,null,{timeout:90000});
   await page.locator('button[data-quick="mobile-menu"]').tap({timeout:30000});
   await page.locator("#quick-dialog").getByRole("button",{name:"Mapa",exact:true}).tap({timeout:30000});
   await page.locator(".regional-map-canvas[data-map-revision='atlas-v4']").waitFor({timeout:30000});
   await page.getByRole("button",{name:"Atlas",exact:true}).tap();
   if(await page.locator(".regional-map-canvas").getAttribute("data-map-view")!=="atlas")throw Error("Mobile atlas not rendered");
   await page.getByRole("button",{name:"Ver mapa regional",exact:true}).tap();
   if(await page.locator(".regional-map-canvas").getAttribute("data-map-view")!=="region")throw Error("Mobile map did not restore");
   await page.getByRole("searchbox",{name:"Buscar em todas as regiões"}).fill("Horst");
   if(!await page.locator(".map-index-item").count())throw Error("Mobile map directory missing Horst");
   await page.locator("#quick-close").tap();
   result.map={revision:"atlas-v4",touch:true,search:true};
   result.render=await page.evaluate(()=>ELEA_RUNTIME.renderDiagnostics.snapshot());
   result.budget={triangles:result.render.triangles,calls:result.render.drawCalls,policy:result.render.mobileRenderPolicy,resources:result.render.memory?.resources};
   result.ok=!result.crashed&&result.navigations===1&&!result.render.frameError&&!result.render.contextLost&&result.render.mobile&&result.render.publicSolo&&result.errors.length===0;
  }catch(e){result.failure=String(e.message||e);result.ok=false;}
  finally{
   const diag=await context.newPage();try{await diag.goto(new URL("diagnostic.html",url).href,{timeout:15000});result.journal=await diag.locator("#journal").textContent({timeout:10000});}catch{}await diag.close();
   console.log("MOBILE_WEBKIT "+JSON.stringify(result));await fs.writeFile("qa-output/mobile-webkit.json",JSON.stringify(report,null,2));await page.close().catch(()=>{});
  }
  if(!result.ok)break;
 }
 // Independently test that an interrupted entry never imports the world automatically.
 const recovery=await context.newPage();
 await recovery.addInitScript(()=>localStorage.setItem("elea.bootJournal.v1",JSON.stringify([{stage:"entry-gpu-batch",updatedAt:Date.now()-2000,closed:false}])));
 await recovery.goto(url,{waitUntil:"domcontentloaded",timeout:45000});
 await recovery.getByText("Entrada interrompida",{exact:true}).waitFor({timeout:15000});
 report.recovery=await recovery.evaluate(()=>!window.ELEA_RUNTIME&&document.querySelector("#start-button").textContent==="TENTAR NOVAMENTE");
 await recovery.close();
}catch(e){report.failure=String(e.message||e);}
finally{await context.close();await browser.close();await fs.writeFile("qa-output/mobile-webkit.json",JSON.stringify(report,null,2));}
if(report.failure||!report.recovery||report.attempts.length!==2||report.attempts.some(a=>!a.ok))process.exitCode=1;
