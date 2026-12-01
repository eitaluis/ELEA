import {chromium} from 'playwright';
import fs from 'node:fs/promises';
await fs.mkdir('qa-transport',{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
const page=await browser.newPage({viewport:{width:1000,height:650}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:8765/?interiorPreview=1',{waitUntil:'domcontentloaded',timeout:45000});
 await page.waitForFunction(()=>!document.querySelector('#start-button')?.disabled||document.querySelector('#error-message')?.classList.contains('visible'),null,{timeout:180000});
 if(await page.locator('#start-button').isDisabled())throw Error('boot failed');
 await page.locator('#start-button').click();
 await page.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=3,null,{timeout:90000});
 const placed=await page.evaluate(()=>ELEA_RUNTIME.interiorDiagnostics.probe('garrow-barn'));if(!placed)throw Error('barn probe failed');
 await page.waitForFunction(()=>ELEA_RUNTIME.environmentDiagnostics.snapshot()?.garrow?.furniture?.basket?.state==='loaded',null,{timeout:180000});
 const report=[];
 for(let i=0;i<44;i++){
  const s=await page.evaluate(()=>ELEA_RUNTIME.npcDiagnostics.advanceTransportQA(1));
  if(!s)throw Error('QA hook refused');
  const row={actor:s.npc.actors.find(a=>a.id==='garrow'),transport:s.npc.transport,basket:s.objects.find(a=>a.id==='garrow-approved-storage-3')};
  report.push(row);console.log('LIVE_TRANSPORT '+JSON.stringify(row));await fs.writeFile('qa-transport/report.json',JSON.stringify({report,errors},null,2));
  if(row.transport.completed>=2)break;
 }
 const last=report.at(-1);if(last.transport.completed<2)throw Error('Actual scene transport incomplete: '+JSON.stringify(last));
 if(!report.some(x=>x.basket?.collider===false))throw Error('Basket never held');
 if(errors.length)throw Error(errors.join('; '));
 await page.screenshot({path:'qa-transport/barn.png',timeout:60000});
}finally{await browser.close();}
