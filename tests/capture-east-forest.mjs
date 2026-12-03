import fs from "node:fs/promises";
import path from "node:path";
import {chromium} from "playwright";
const output=path.resolve("docs/qa/east-forest");
await fs.mkdir(output,{recursive:true});
for(const name of await fs.readdir(output)){if(/^(game-|scene-).*\.jpg$/.test(name)||name==="capture.json")await fs.rm(path.join(output,name));}
const browser=await chromium.launch({headless:true,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const base="http://127.0.0.1:8765";
const errors=[];
const context=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1});
await context.route("https://unpkg.com/three@0.160.0/**",async route=>{
 const rel=new URL(route.request().url()).pathname.replace("/three@0.160.0/","");
 const file=path.resolve("node_modules/three",rel);
 if(!file.startsWith(path.resolve("node_modules/three")+path.sep))return route.abort();
 try{await route.fulfill({path:file,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"}});}catch{await route.continue();}
});
await context.route("https://fonts.googleapis.com/**",route=>route.abort());
await context.route("https://fonts.gstatic.com/**",route=>route.abort());
const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));
page.on("console",m=>{if(m.type()==="error")console.log("browser:",m.text().slice(0,300));});
const metadata={commit:process.env.GITHUB_SHA||null,scene:"actual current regional module",gameplay:null,views:[]};
try{
 await page.goto(base+"/?publicPreview=1&region=du-weldenvarden-west",{waitUntil:"domcontentloaded",timeout:30000});
 await page.waitForFunction(()=>!document.querySelector("#start-button").disabled,{timeout:120000});
 await page.locator("#start-button").click({timeout:20000});
 await page.waitForFunction(()=>document.querySelector("#loading").classList.contains("is-hidden")&&window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>0,{timeout:60000});
 await page.evaluate(()=>document.exitPointerLock?.());
 await page.screenshot({path:output+"/game-entrance.jpg",type:"jpeg",quality:82,timeout:30000});
 metadata.gameplay=await page.evaluate(()=>({activeScene:ELEA_RUNTIME.activeScene,render:ELEA_RUNTIME.renderDiagnostics.snapshot(),assets:ELEA_RUNTIME.environmentDiagnostics.snapshot()}));
 metadata.views.push("game-entrance.jpg");
 const active=metadata.gameplay.assets?.replacementAssets?.active||[];
 if(!["pine_bark","fir_tree_01","single_root","moss_01","ground024","forest_leaves_02","forrest_ground_03"].every(id=>active.includes(id)))throw Error("Replacement assets not active: "+JSON.stringify(active));
 if(metadata.gameplay.render.contextLost||metadata.gameplay.render.frameError)throw Error("Rendering diagnostics report failure");
 if(metadata.gameplay.assets?.rootMaterialContinuity!==true)throw Error("Current root continuity revision not active");
 if(metadata.gameplay.assets?.sourceTreeMeshes?.mode!=="source-trunks-only")throw Error("Corrected source trunk revision not active: "+JSON.stringify(metadata.gameplay.assets?.sourceTreeMeshes));
 if(metadata.gameplay.assets.sourceTreeMeshes.fit?.length!==3)throw Error("Measured trunk fit revision not active");
 const accepted=await page.evaluate(()=>ELEA_RUNTIME.testTravel.jump(23));
 if(accepted){await page.waitForTimeout(1600);await page.screenshot({path:output+"/game-grove.jpg",type:"jpeg",quality:82,timeout:30000});metadata.views.push("game-grove.jpg");}
}catch(e){metadata.gameplay={error:String(e),loading:await page.locator("#loading-message").textContent().catch(()=>null),errors};console.log("Game capture:",metadata.gameplay);}
await page.close();
// Same game, touch-sized viewport, direct render for a realistic mobile memory budget.
const mobile=await context.newPage();
await mobile.setViewportSize({width:844,height:390});
try{
 await mobile.goto(base+"/?publicPreview=1&region=du-weldenvarden-west&render=direct",{waitUntil:"domcontentloaded",timeout:30000});
 await mobile.waitForFunction(()=>!document.querySelector("#start-button").disabled,null,{timeout:120000});
 await mobile.locator("#start-button").click({timeout:20000});
 await mobile.waitForFunction(()=>document.querySelector("#loading").classList.contains("is-hidden")&&window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>0,null,{timeout:60000});
 await mobile.evaluate(()=>document.exitPointerLock?.());
 await mobile.screenshot({path:output+"/game-small-viewport.jpg",type:"jpeg",quality:82,timeout:30000});
 metadata.views.push("game-small-viewport.jpg");metadata.smallViewport=await mobile.evaluate(()=>({render:ELEA_RUNTIME.renderDiagnostics.snapshot(),assets:ELEA_RUNTIME.environmentDiagnostics.snapshot()}));
}catch(e){metadata.smallViewport={error:String(e)};console.log("small viewport:",String(e));}finally{await mobile.close();}
const html=`<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden;background:#121b17}canvas{display:block}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script></head><body><script type="module">
import * as T from "three";
import {createEleaScene,forestLayout,heightAt} from "/src/regions/east/du-weldenvarden-west/scene.js";
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;document.body.append(renderer.domElement);
const world=new T.Scene(),cam=new T.PerspectiveCamera(58,innerWidth/innerHeight,.1,900);
const local=await createEleaScene({THREE:T,worldRoot:world,renderer});
if(local.assetStatus.sourceTreeMeshes?.mode!=="source-trunks-only"||local.assetStatus.sourceTreeMeshes.fit?.length!==3)throw Error("Measured trunk fit revision not active: "+JSON.stringify(local.assetStatus.sourceTreeMeshes));
const p=local.environmentProfile;world.background=new T.Color(p.fallbackSky);world.fog=new T.Fog(p.fog.color,p.fog.near,p.fog.far);renderer.toneMappingExposure=p.exposure;
world.add(new T.HemisphereLight(p.hemisphere.sky,p.hemisphere.ground,p.hemisphere.intensity));
const sun=new T.DirectionalLight(p.sun.color,p.sun.intensity);sun.position.fromArray(p.sun.position);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:300});sun.shadow.bias=-.00015;world.add(sun,sun.target);
const trees=forestLayout(),t=trees.filter(t=>t.x>70&&t.x<150&&Math.abs(t.z)<60).sort((a,b)=>b.h-a.h)[0];
window.view=function(which){let x,z,y,tx,ty,tz;if(which==="trunk"){x=t.x+12;z=t.z+10;y=heightAt(x,z)+1.7;tx=t.x;ty=t.y+5;tz=t.z;}else if(which==="canopy"){x=t.x+19;z=t.z+14;y=heightAt(x,z)+3;tx=t.x;ty=t.y+t.h*.68;tz=t.z;}else{x=t.x-13;z=t.z+15;y=heightAt(x,z)+1.75;tx=t.x+13;ty=heightAt(tx,t.z)+3;tz=t.z;}
cam.position.set(x,y,z);cam.lookAt(tx,ty,tz);sun.position.set(x+p.sun.position[0],p.sun.position[1]+y,z+p.sun.position[2]);sun.target.position.set(x,0,z);sun.target.updateMatrixWorld();local.update(0,{player:{root:{position:cam.position}},camera:cam});renderer.render(world,cam);return {tree:t,camera:cam.position.toArray(),target:[tx,ty,tz],triangles:renderer.info.render.triangles};};
window.view("trunk");window.ready=true;
</script></body></html>`;
await fs.writeFile(".east-forest-capture.html",html);
const review=await context.newPage();review.on("pageerror",e=>console.log("review error:",e.message));
try{
 await review.goto(base+"/.east-forest-capture.html",{waitUntil:"domcontentloaded"});
 await review.waitForFunction(()=>window.ready===true,{timeout:120000});
 for(const v of ["trunk","canopy","grove"]){const details=await review.evaluate(v=>window.view(v),v);await review.screenshot({path:output+"/scene-"+v+".jpg",type:"jpeg",quality:85,timeout:30000});metadata.views.push("scene-"+v+".jpg");console.log("view",v,JSON.stringify(details));}
}finally{await browser.close();await fs.rm(".east-forest-capture.html",{force:true});}
await fs.writeFile(output+"/capture.json",JSON.stringify(metadata,null,2)+"\n");
console.log(JSON.stringify({views:metadata.views,gameplay:!!metadata.gameplay&&!metadata.gameplay.error,errors}));
