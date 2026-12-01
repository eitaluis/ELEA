import {chromium} from 'playwright';
import fs from 'node:fs/promises';
await fs.mkdir('qa-farm',{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
const page=await browser.newPage({viewport:{width:800,height:600}});
const errors=[],rows=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE_ERROR',e.message)});page.on('requestfailed',r=>console.log('NET_FAIL',r.url(),r.failure()?.errorText));page.on('response',r=>{if(r.status()>=400)console.log('HTTP_FAIL',r.status(),r.url())});
const save=async()=>fs.writeFile('qa-farm/report.json',JSON.stringify({rows,errors},null,2));
try{
 await page.goto('http://127.0.0.1:8765/tests/qa/garrow-real-farm.html',{waitUntil:'domcontentloaded',timeout:45000});
 for(let i=0;i<40;i++){
  const r=await page.evaluate(()=>window.reportFarm?.()||null);
  if(r){rows.push(r);console.log('FARM_LOAD',JSON.stringify({basket:r.basket,transport:r.transport,furniture:r.furniture?.basket}));await save();if(r.basket.length&&r.actor.transport?.clipsReady)break;}
  await page.waitForTimeout(1500);
 }
 if(!await page.evaluate(()=>window.reportFarm?.()?.basket?.length&&!!window.stepFarm))throw Error('Actual farm basket or rig unavailable');
 for(let i=0;i<45;i++){
  const r=await page.evaluate(()=>window.stepFarm(1));
  rows.push(r);console.log('FARM_STEP',JSON.stringify({actor:r.actor,transport:r.transport,basket:r.basket}));await save();
  if(r.actor.transport?.diagnostic?.reason&& !['started','waiting-for-object'].includes(r.actor.transport.diagnostic.reason))break;
  if(r.transport.completed>=2)break;
 }
 const last=rows.at(-1);if(last.transport.completed<2)throw Error('Real farm cycles failed: '+JSON.stringify(last.actor));
 if(!rows.some(r=>r.basket?.some(b=>b.collider?.active===false)))throw Error('Basket never attached');
 await page.evaluate(()=>window.drawFarm());await page.screenshot({path:'qa-farm/real-farm.png',timeout:45000});
}finally{await save();await browser.close();}
