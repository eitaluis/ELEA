import {chromium} from 'playwright';
import fs from 'node:fs/promises';
await fs.mkdir('qa-transport',{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
const page=await browser.newPage({viewport:{width:1000,height:650}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>{if(/basket|npc-transport|garrow/i.test(r.url()))errors.push(r.url()+':'+r.failure()?.errorText)});
const snap=()=>page.evaluate(()=>({actor:ELEA_RUNTIME.npcDiagnostics.snapshot()?.actors.find(a=>a.id==='garrow'),transport:ELEA_RUNTIME.npcDiagnostics.snapshot()?.transport,furniture:ELEA_RUNTIME.environmentDiagnostics.snapshot()?.garrow?.furniture,render:ELEA_RUNTIME.renderDiagnostics.snapshot()}));
try{
 await page.goto('http://127.0.0.1:8765/?interiorPreview=1',{waitUntil:'domcontentloaded',timeout:45000});
 await page.waitForFunction(()=>!document.querySelector('#start-button')?.disabled||document.querySelector('#error-message')?.classList.contains('visible'),null,{timeout:180000});
 if(await page.locator('#start-button').isDisabled())throw Error('boot failed');
 await page.locator('#start-button').click();
 await page.waitForFunction(()=>window.ELEA_RUNTIME?.renderDiagnostics.snapshot().renderedFrames>=3,null,{timeout:90000});
 const placed=await page.evaluate(()=>ELEA_RUNTIME.interiorDiagnostics.probe('garrow-barn'));if(!placed)throw Error('barn probe failed');
 for(let i=0;i<20;i++){await page.waitForTimeout(3000);const s=await snap();console.log('LIVE_TRANSPORT '+JSON.stringify({actor:s.actor,transport:s.transport,furniture:s.furniture?.basket,frameError:s.render.frameError,frames:s.render.renderedFrames}));await fs.writeFile('qa-transport/last.json',JSON.stringify({s,errors},null,2));if(s.transport?.completed>0)break;}
 await page.screenshot({path:'qa-transport/barn.png',timeout:60000});
 const s=await snap();if(!(s.transport?.completed>0))throw Error('No completed transport in actual scene');
}finally{await browser.close();}
