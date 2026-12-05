import {chromium} from "playwright";
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import {PNG} from "pngjs";
const region=process.env.ELEA_QA_REGION||"palancar";
assert(["palancar","du-weldenvarden-west"].includes(region));
const output="qa-cinematic/"+region;await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage","--no-sandbox"]});
const report={region,commit:process.env.GITHUB_SHA,profiles:[]};
try{
 for(const mode of ["classic","cinematic","safe","night","mist","rain","storm"]){
  const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,reducedMotion:mode==="storm"?"reduce":"no-preference"});
  const profile={mode,errors:[],shaderErrors:[],privateRequests:[]};report.profiles.push(profile);
  try{
   await context.route("https://unpkg.com/three@0.160.0/**",async route=>{
    const rel=new URL(route.request().url()).pathname.replace("/three@0.160.0/","");
    const base=path.resolve("node_modules/three"),file=path.resolve(base,rel);
    if(!file.startsWith(base+path.sep))return route.abort();
    try{await route.fulfill({path:file,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"}});}catch{await route.continue();}
   });
   const page=await context.newPage();
   page.on("pageerror",e=>profile.errors.push(e.message));
   page.on("console",m=>{if(/Shader Error|VALIDATE_STATUS|shader.*compile|shader.*link/i.test(m.text()))profile.shaderErrors.push(m.text().slice(0,3000));});
   page.on("request",r=>{if(/onrender\.com|\/health(?:\?|$)|\/api\/rooms|\/api\/session/i.test(r.url()))profile.privateRequests.push(r.url());});
   const url=new URL("http://127.0.0.1:8765/");url.searchParams.set("publicPreview","1");url.searchParams.set("region",region);url.searchParams.set("hour",mode==="night"?"22":"10.5");url.searchParams.set("render",["safe","night","mist","rain","storm"].includes(mode)?"cinematic":mode);
   // Compare the approved standard moving layer, not the unverified volumetric/reflection previews.
   if(["cinematic","night","mist","rain","storm"].includes(mode))url.searchParams.set("clouds","1");
   if(["mist","rain","storm"].includes(mode))url.searchParams.set("weather",mode);
   if(region==="palancar"&&mode==="night")url.searchParams.set("firePreview","1");
   if(mode==="safe"){url.searchParams.set("gpu","safe");url.searchParams.set("clouds","volume");url.searchParams.set("reflections","1");}
   await page.goto(url.href,{waitUntil:"domcontentloaded",timeout:45000});
   await page.waitForFunction(()=>!document.querySelector("#start-button")?.disabled||document.querySelector("#error-message")?.classList.contains("visible"),null,{timeout:180000});
   assert.equal(await page.locator("#start-button").isDisabled(),false,await page.locator("#error-message").textContent());
   await page.locator("#start-button").click();
   await page.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=3,null,{timeout:90000});
   profile.state=await page.evaluate(()=>({render:ELEA_RUNTIME.renderDiagnostics.snapshot(),network:ELEA_RUNTIME.multiplayer.snapshot()}));
   const g=profile.state.render;assert(g.publicSolo&&!profile.state.network.online&&!profile.state.network.available);assert(!g.contextLost&&!g.frameError);
   if(mode==="safe"){assert(g.graphicsStartup.safe&&!g.postRendered&&g.status==="direct-render-gpu-safe");assert.equal(g.livingLight.clouds,"classic-disabled");assert.equal(g.ambientParticles.enabled,false);assert.equal(g.waterReflection.requested,false);assert.equal(g.livingLight.windMaterials,0);}else{assert(g.postRendered);assert.equal(g.heightFog,mode!=="classic");assert.equal(g.cinematicLook.active,mode!=="classic");assert.equal(g.livingLight.windMaterials>0,mode!=="classic");}
   assert.equal(g.worldTime.hour,mode==="night"?22:10.5);assert(g.dayNight.enabled);assert.equal(g.weather.mode,["mist","rain","storm"].includes(mode)?mode:"clear");if(["rain","storm"].includes(mode)){if(mode==="storm"){assert.equal(g.weather.storm,1);assert.equal(g.weather.flash,0);assert.equal(g.dayNight.stormFlash,0);}assert(g.rainWeather.visible&&g.rainWeather.wetMaterials>0&&g.weather.rain>.8);assert(!g.ambientParticles.visible);assert.equal(g.rainWeather.puddleMode,"sampled-shallow-terrain-ibl");assert(g.rainWeather.puddleSites>=0&&g.rainWeather.puddleSites<=g.rainWeather.puddleLimit);assert.equal(g.rainWeather.splashVisible,g.rainWeather.puddleSites>0);assert(g.livingLight.wetFoliageMaterials>0&&g.livingLight.leafWetness>.8);if(region==="palancar")assert(g.rainWeather.rippleMaterials>0);}else{assert(!g.rainWeather.enabled);}if(mode==="mist"){assert.equal(g.weather.mist,.85);assert.equal(g.weather.overcast,.35);assert(g.dayNight.fogNear<6&&g.dayNight.fogFar<65);assert.equal(g.weatherMist,.85);}
   if(mode==="night"){assert(g.worldTime.night>.9);assert.equal(g.dayNight.lightingFactors?.inside,false);assert(Math.abs(g.dayNight.lightingFactors.hemisphere-.29)<1e-6);assert(Math.abs(g.dayNight.lightingFactors.sun-.20)<1e-6);assert(Math.abs(g.dayNight.lightingFactors.probe-.085)<1e-6);assert(await page.evaluate(()=>document.body.classList.contains("elea-night")));}
   await page.screenshot({path:output+"/"+mode+".png",timeout:120000});
   if(mode==="cinematic"){
    await page.keyboard.press("KeyH");
    await page.waitForFunction(()=>document.querySelector("#quick-dialog").open&&document.querySelectorAll(".control-group").length===3);
    const controlLabels=await page.locator(".control-row > span:first-child").allTextContents();
    for(const name of ["Mover","Olhar","Interagir","Mapa","Inventário","Locais","Controles","Fechar / liberar mouse"])assert(controlLabels.includes(name),"Missing control: "+name);
    await page.screenshot({path:output+"/controls.png",timeout:120000});
    await page.keyboard.press("Escape");await page.waitForFunction(()=>!document.querySelector("#quick-dialog").open);
    await page.keyboard.press("KeyM");
    await page.waitForFunction(()=>document.querySelector("#quick-dialog").open&&document.querySelector(".regional-map-position")?.textContent.includes("Você está"),null,{timeout:15000});
    assert(await page.locator(".regional-map-canvas[data-map-revision='atlas-v4']").isVisible());
    const mapCanvas=page.locator(".regional-map-canvas"),search=page.getByRole("searchbox",{name:"Buscar em todas as regiões"});
    assert.equal(await mapCanvas.getAttribute("data-map-view"),"region");
    await page.getByRole("button",{name:"Atlas",exact:true}).click();
    assert.equal(await mapCanvas.getAttribute("data-map-view"),"atlas");
    await page.screenshot({path:output+"/atlas.png",timeout:120000});
    await page.getByRole("button",{name:"Ver mapa regional",exact:true}).click();
    assert.equal(await mapCanvas.getAttribute("data-map-view"),"region");
    await search.fill(region==="palancar"?"Horst":"Bosque antigo");
    const entry=page.locator(".map-index-item").first();await entry.click();
    assert.equal(await mapCanvas.getAttribute("data-map-view"),"focus");
    assert.match(await page.locator(".map-selection").textContent(),/em linha reta/);
    await search.fill(region==="palancar"?"Osilon":"Seven Sheaves");
    assert.match(await page.locator(".map-directory-list").textContent(),region==="palancar"?/Osilon/:/Seven Sheaves/);
    await search.fill("");
    await page.getByRole("button",{name:"Minha área",exact:true}).click({timeout:60000,noWaitAfter:true});
    assert.equal(await page.getByRole("button",{name:"Minha área",exact:true}).getAttribute("aria-pressed"),"true");
    profile.map={keyboard:true,position:await page.locator(".regional-map-position").textContent(),local:true};
    await page.screenshot({path:output+"/map.png",timeout:120000});
    await page.keyboard.press("Escape");await page.waitForFunction(()=>!document.querySelector("#quick-dialog").open);
   }
   if(region==="palancar"&&["classic","safe","night"].includes(mode)){
    await page.waitForFunction(()=>["registered","failed","unavailable"].includes(ELEA_RUNTIME.environmentDiagnostics.snapshot()?.firePilot?.state),null,{timeout:90000});
    profile.firePilot=await page.evaluate(()=>({pilot:ELEA_RUNTIME.environmentDiagnostics.snapshot().firePilot,fixtures:ELEA_RUNTIME.renderDiagnostics.snapshot().fireFixtures}));
    assert.equal(profile.firePilot.pilot.state,"registered",JSON.stringify(profile.firePilot));assert(profile.firePilot.fixtures.registered>=1);assert(profile.firePilot.fixtures.fixtures.find(f=>f.id==="seven-sheaves-bar-candles")?.lit);await page.waitForFunction(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot()?.firePilot?.torches?.some(t=>t.state==="registered"),null,{timeout:90000});const torchState=await page.evaluate(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot().firePilot.torches);assert(torchState.some(t=>t.state==="registered"&&t.lit));profile.firePilot.torches=torchState;assert.equal(profile.firePilot.pilot.lod,mode==="safe"?2:0);
    if(mode==="night"){
     await page.waitForFunction(()=>{const d=ELEA_RUNTIME.environmentDiagnostics.snapshot()?.villageLights;return d?.fixtures.some(f=>f.v==="carvahall"&&f.kind==="brazier"&&f.state==="registered")&&d.fixtures.some(f=>f.v==="carvahall"&&f.kind==="lantern"&&f.state==="registered")&&d.fixtures.some(f=>f.v==="carvahall"&&f.kind==="torch"&&f.state==="registered");},null,{timeout:90000});
     profile.villageLights=await page.evaluate(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot().villageLights);
     assert(profile.villageLights.planned>0);assert(profile.villageLights.resident>=3);assert.equal(profile.villageLights.supportDrawCalls,2);
     await page.screenshot({path:output+"/carvahall-night-fixtures.png",timeout:120000});

     assert(await page.evaluate(()=>ELEA_RUNTIME.interiorDiagnostics.probe("seven-sheaves")));
     await page.waitForFunction(()=>ELEA_RUNTIME.interiorDiagnostics.snapshot().room==="seven-sheaves"&&ELEA_RUNTIME.renderDiagnostics.snapshot().fireFixtures.activeLights>=1,null,{timeout:45000});
     await page.waitForFunction(()=>{const f=ELEA_RUNTIME.environmentDiagnostics.snapshot()?.firePilot;return f?.portable?.state==="registered"&&f?.torches?.some(t=>t.id==="seven-sheaves-interior-torch"&&t.state==="registered");},null,{timeout:90000});
     profile.firePilot.action=[];
     for(let i=0;i<10;i++){
      const sample=await page.evaluate(()=>ELEA_RUNTIME.npcDiagnostics.advanceFireQA(12));
      profile.firePilot.action.push(sample);
      await fs.writeFile(output+"/report.json",JSON.stringify(report,null,2));
      assert(sample.ok,JSON.stringify(sample));
      if(sample.actor?.fire?.phase==="done")break;
     }
     const final=profile.firePilot.action.at(-1);
     assert.equal(final.actor?.fire?.phase,"done",JSON.stringify(final));
     assert(final.fixtures.fixtures.find(f=>f.id==="seven-sheaves-interior-torch")?.lit);
     assert(final.actor.fire.flameError<=.065);
     assert.equal(final.actor.fire.held,false);
     await page.screenshot({path:output+"/seven-sheaves-fire-preview.png",timeout:120000});
     profile.firePilot.interiorLight=true;
     profile.villageVisits=[];
     for(const [key,village,kinds] of [[5,"garrow",["torch","lantern"]],[19,"therinsford",["torch","lantern","brazier"]]]){
      const destination=await page.evaluate(key=>ELEA_RUNTIME.testTravel.destinations().find(d=>d.key===key),key);
      assert(destination,"Missing village destination "+village);
      assert(await page.evaluate(key=>ELEA_RUNTIME.testTravel.jump(key),key),"Travel rejected "+village);
      await page.waitForFunction(p=>{const q=ELEA_RUNTIME.renderDiagnostics.snapshot().player;return Math.hypot(p[0]-q[0],p[2]-q[2])<5;},destination.position,{timeout:90000});
      await page.waitForFunction(({village,kinds})=>{const d=ELEA_RUNTIME.environmentDiagnostics.snapshot()?.villageLights;return d&&kinds.every(kind=>d.fixtures.some(f=>f.v===village&&f.kind===kind&&f.state==="registered"))&&!d.fixtures.some(f=>f.v!==village&&f.state==="registered");},{village,kinds},{timeout:120000});
      const details=await page.evaluate(()=>({fixtures:ELEA_RUNTIME.environmentDiagnostics.snapshot().villageLights,render:ELEA_RUNTIME.renderDiagnostics.snapshot()}));
      assert.equal(details.fixtures.supportDrawCalls,2);profile.villageVisits.push({village,fixtures:details.fixtures,lights:details.render.fireFixtures,triangles:details.render.triangles,drawCalls:details.render.drawCalls});
      await page.screenshot({path:output+"/"+village+"-night-fixtures.png",timeout:120000});
     }
    }
   }
   assert.equal(profile.errors.length,0);assert.equal(profile.shaderErrors.length,0);assert.equal(profile.privateRequests.length,0);
  }catch(e){profile.failure=String(e.message||e);console.error("PROFILE_FAILURE "+region+" "+mode+" "+profile.failure); }
  finally{await context.close();await fs.writeFile(output+"/report.json",JSON.stringify(report,null,2));}
 }
 const captured=async name=>{try{await fs.access(output+"/"+name+".png");return true;}catch{return false;}};
 const [a,b]=report.profiles.map(p=>p.state?.render);
 report.sameView=!!a&&!!b&&["camera","cameraDirection","player"].every(k=>a[k]?.length===b[k]?.length&&a[k].every((v,i)=>Math.abs(v-b[k][i])<.05))&&a.pixelRatio===b.pixelRatio;
 if(report.sameView&&await captured("classic")&&await captured("cinematic")){
  const a=PNG.sync.read(await fs.readFile(output+"/classic.png")),b=PNG.sync.read(await fs.readFile(output+"/cinematic.png"));
  let changed=0,total=0,sum=0;
  for(let y=Math.floor(a.height*.16);y<a.height*.80;y++)for(let x=Math.floor(a.width*.18);x<a.width*.82;x++){const i=(y*a.width+x)*4;const d=(Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2]))/3;sum+=d;total++;if(d>=12)changed++;}
  report.pixelDifference={changedFraction:changed/total,meanRGBDelta:sum/total,passed:changed/total>=.12&&sum/total>=5};
 }
 const clearView=report.profiles.find(p=>p.mode==="cinematic")?.state?.render,mistView=report.profiles.find(p=>p.mode==="mist")?.state?.render;
 report.weatherSameView=!!clearView&&!!mistView&&["camera","cameraDirection","player"].every(k=>clearView[k]?.length===mistView[k]?.length&&clearView[k].every((v,i)=>Math.abs(v-mistView[k][i])<.05))&&clearView.pixelRatio===mistView.pixelRatio;
 if(report.weatherSameView&&await captured("cinematic")&&await captured("mist")){
  const clear=PNG.sync.read(await fs.readFile(output+"/cinematic.png")),mist=PNG.sync.read(await fs.readFile(output+"/mist.png"));
  let changed=0,total=0,sum=0;
  for(let y=Math.floor(clear.height*.16);y<clear.height*.80;y++)for(let x=Math.floor(clear.width*.18);x<clear.width*.82;x++){const i=(y*clear.width+x)*4;const d=(Math.abs(clear.data[i]-mist.data[i])+Math.abs(clear.data[i+1]-mist.data[i+1])+Math.abs(clear.data[i+2]-mist.data[i+2]))/3;sum+=d;total++;if(d>=12)changed++;}
  report.weatherPixelDifference={changedFraction:changed/total,meanRGBDelta:sum/total,passed:changed/total>=.08&&sum/total>=3};
 }
 await fs.writeFile(output+"/report.json",JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
 if(!report.sameView||!report.pixelDifference?.passed||!report.weatherSameView||!report.weatherPixelDifference?.passed||report.profiles.some(p=>p.failure))process.exitCode=1;
}finally{await browser.close();}
