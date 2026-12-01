import { chromium } from "playwright";
import fs from "node:fs/promises";
await fs.mkdir("qa-birds",{recursive:true});
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage","--no-sandbox"]});
const report={commit:process.env.GITHUB_SHA,profiles:[]};
for(const [profile,opts] of [["desktop",{viewport:{width:1280,height:720}}],["mobile",{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
 const result={profile,errors:[],checks:{}};report.profiles.push(result);
 const ctx=await browser.newContext(opts),page=await ctx.newPage();
 page.on("pageerror",e=>result.errors.push(e.message));
 try{
  await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded",timeout:45000});
  await page.waitForFunction(()=>!document.querySelector("#start-button")?.disabled,null,{timeout:180000});
  await page.waitForFunction(()=>window.ELEA_RUNTIME?.npcDiagnostics?.snapshot()?.birds?.loaded===41,null,{timeout:120000});
  const first=await page.evaluate(()=>window.ELEA_RUNTIME.npcDiagnostics.snapshot());
  result.checks.roster=first.total===95&&first.birds.total===41&&first.fauna.total===73&&first.fauna.loaded===73&&Object.keys(first.fauna.errors).length===0;
  await page.locator("#start-button").click({timeout:45000});
  await page.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics?.snapshot()?.renderedFrames>=3,null,{timeout:90000});
  const initial=await page.evaluate(()=>window.ELEA_RUNTIME.npcDiagnostics.snapshot());
  await page.waitForFunction(old=>{
   const s=window.ELEA_RUNTIME.npcDiagnostics.snapshot();
   return s.actors.some(a=>a.bird&&a.visible&&old.some(o=>o.id===a.id&&Math.hypot(o.position[0]-a.position[0],o.position[1]-a.position[1],o.position[2]-a.position[2])>.25))&&s.actors.some(a=>a.bird&&a.visible&&["takeoff","flight","return","land"].includes(a.flight));
  },initial.actors,{timeout:120000});
  const final=await page.evaluate(()=>({npc:window.ELEA_RUNTIME.npcDiagnostics.snapshot(),render:window.ELEA_RUNTIME.renderDiagnostics.snapshot()}));
  result.checks.movement=true;result.checks.flight=true;result.checks.render=final.render.renderedFrames>=3&&!final.render.frameError&&!final.render.contextLost;result.checks.pageErrors=result.errors.length===0;
  result.birds=final.npc.birds;result.visible=final.npc.actors.filter(a=>a.bird&&a.visible).length;
  result.airborne=final.npc.actors.filter(a=>a.bird&&a.visible&&["takeoff","flight","return","land"].includes(a.flight)).map(a=>({id:a.id,flight:a.flight,position:a.position,detail:a.detail}));
  await page.screenshot({path:"qa-birds/"+profile+".png",timeout:45000});
 }catch(e){result.failure=String(e.message||e);result.diagnostics=await page.evaluate(()=>({npc:window.ELEA_RUNTIME?.npcDiagnostics?.snapshot(),render:window.ELEA_RUNTIME?.renderDiagnostics?.snapshot(),loading:document.querySelector("#loading-status")?.textContent})).catch(()=>null);}
 finally{console.log("BIRD_QA "+JSON.stringify(result));await fs.writeFile("qa-birds/report.json",JSON.stringify(report,null,2));await ctx.close();}
}
await browser.close();
if(report.profiles.some(p=>p.failure||Object.values(p.checks).some(v=>!v)))process.exitCode=1;
