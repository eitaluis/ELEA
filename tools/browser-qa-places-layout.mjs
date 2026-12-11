import {chromium,webkit} from "playwright";
import assert from "node:assert/strict";
const mobile=process.env.ELEA_PLACES_BROWSER==="webkit";
const browser=await (mobile?webkit:chromium).launch();
const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile});
try{
 const page=await context.newPage();
 await page.route("**/*",route=>{const url=new URL(route.request().url());if(url.hostname!=="127.0.0.1"||url.pathname==="/src/boot.js")return route.abort();return route.continue();});
 await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 await page.evaluate(async()=>{
  document.querySelector("#loading")?.classList.add("is-hidden");
  document.body.classList.toggle("input-mobile",matchMedia("(pointer:coarse)").matches);
  const {bindQuickMenu}=await import("/src/ui/quick-menu.js");
  const entries=Array.from({length:80},(_,i)=>({key:i+1,id:"qa-"+i,label:"Destino "+(i+1)+" — nome longo para teste de quebra de linha",regionLabel:"Região QA "+(Math.floor(i/10)+1)}));
  window.__placesQA={last:null};
  window.__placesQA.menu=bindQuickMenu({input:{reset(){},mobile:matchMedia("(pointer:coarse)").matches},inventory:{},canOpen:()=>true,destinations:()=>entries,travel:key=>{window.__placesQA.last=key;return true;}});
  window.__placesQA.menu.show();
 });
 const open=async()=>{if(mobile){await page.locator('[data-quick="mobile-menu"]').tap();await page.locator("#quick-dialog").getByRole("button",{name:"Locais",exact:true}).tap();}else await page.keyboard.press("KeyO");await page.locator("#quick-dialog[open].places-panel").waitFor();};
 const measure=()=>page.evaluate(()=>{const d=document.querySelector("#quick-dialog"),c=document.querySelector("#quick-content"),h=d.querySelector(".quick-heading"),last=c.querySelector(".region-items button:last-child");const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height};};return {viewport:{width:innerWidth,height:innerHeight},dialog:rect(d),header:rect(h),close:rect(document.querySelector("#quick-close")),content:rect(c),scrollHeight:c.scrollHeight,clientHeight:c.clientHeight,scrollTop:c.scrollTop,dialogScroll:d.scrollTop,overflow:getComputedStyle(c).overflowY,count:c.querySelectorAll(".region-items button").length};});
 for(const viewport of mobile?[{width:844,height:390},{width:667,height:320}]:[{width:1280,height:720},{width:1024,height:480},{width:800,height:300}]){
  await page.setViewportSize(viewport);
  await open();
  const before=await measure();
  assert.equal(before.count,80);assert(before.dialog.top>=0&&before.dialog.bottom<=viewport.height+1&&before.dialog.left>=0&&before.dialog.right<=viewport.width+1,JSON.stringify(before));
  assert(before.content.height>0&&before.scrollHeight>before.clientHeight);assert.equal(before.overflow,"auto");
  if(!mobile){await page.locator("#quick-content").hover();await page.mouse.wheel(0,650);await page.waitForFunction(()=>document.querySelector("#quick-content").scrollTop>0);}
  await page.locator("#quick-content").evaluate(e=>{e.scrollTop=e.scrollHeight;});
  const after=await measure();assert(after.scrollTop>0&&after.dialogScroll===0);assert(Math.abs(after.header.top-before.header.top)<1);assert(after.close.bottom<=viewport.height);
  const last=page.locator(".region-items button").last();const box=await last.boundingBox();assert(box&&box.y+box.height<=after.content.bottom+1&&box.y>=after.content.top-1,JSON.stringify({box,after}));
  if(mobile)await last.tap();else await last.click();assert.equal(await page.evaluate(()=>window.__placesQA.last),80);await page.locator("#quick-dialog:not([open])").waitFor({state:"hidden"});
  console.log("PLACES_LAYOUT_QA "+JSON.stringify({browser:mobile?"webkit":"chromium",viewport,rows:before.count,scroll:after.scrollTop,headerFixed:true,lastReachable:true}));
 }
}finally{await context.close();await browser.close();}
