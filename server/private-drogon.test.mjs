import {strict as a} from "node:assert";
import {once} from "node:events";
import {createHash} from "node:crypto";
import {test} from "node:test";
import {createApi} from "./index.mjs";
import {createPrivateDrogon,drogonConfig,DROGON_PATH} from "./private-drogon.mjs";
const origin="https://elea-private-pilot-uom8.onrender.com",pages="https://eitaluis.github.io";
const invites=["OwnerFixture006_","SecondFixture45_","ThirdFixture834_"];
const bytes=Buffer.from("676c5446020000000c000000","hex");
const sha=createHash("sha256").update(bytes).digest("hex");
const env={RENDER_EXTERNAL_URL:origin,ELEA_DROGON_PRIVATE_ENABLED:"1",ELEA_DROGON_OWNER_SLOT:"1",ELEA_DROGON_PRIVATE_REF:"b".repeat(40),ELEA_SAPHIRA_PRIVATE_REPO:"eitaluis/ELEA-ASSETS",ELEA_SAPHIRA_PRIVATE_TOKEN:"fixture-not-a-token"};
test("Drogon is off if opted out, on any other host, for any other slot, without a verified ref or outside the private repo",()=>{
 a.ok(drogonConfig(env));
 for(const [key,value] of Object.entries({RENDER_EXTERNAL_URL:pages,ELEA_DROGON_PRIVATE_ENABLED:"0",ELEA_DROGON_OWNER_SLOT:"2",ELEA_DROGON_PRIVATE_REF:undefined,ELEA_SAPHIRA_PRIVATE_REPO:"eitaluis/ELEA",ELEA_SAPHIRA_PRIVATE_TOKEN:undefined}))a.equal(drogonConfig({...env,[key]:value}),null,key);
});
test("owner solo only, no public or fetch from other slots, accepts exact pinned bytes",async()=>{
 let calls=[];
 const files={model:{file:"Drogon_Private.glb",size:12,sha},animations:{file:"Drogon_Private_Animations.glb",size:12,sha}};
 const privateDrogon=createPrivateDrogon({invites,files,config:drogonConfig(env),fetcher:async(url,options)=>{calls.push(url);a.equal(options.redirect,"error");return new Response(bytes);}});
 const server=createApi({invites,origins:[origin,pages],privateDrogon});server.listen(0,"127.0.0.1");await once(server,"listening");
 const base="http://127.0.0.1:"+server.address().port;
 const body={part:"model",mode:"solo",invite:invites[0]};
 function request(headers={},patch={},method="POST",path=DROGON_PATH){return fetch(base+path,{method,headers,body:method==="POST"?JSON.stringify({...body,...patch}):undefined});}
 try{
  const h={Origin:origin,"Content-Type":"application/json","Sec-Fetch-Site":"same-origin"};
  for(const [headers,patch,method,path] of [
   [{},{}],[{...h,Origin:pages},{}],[{...h,"Sec-Fetch-Site":"cross-site"},{}],
   [h,{invite:invites[1]}],[h,{invite:invites[2]}],[h,{mode:"multiplayer"}],[h,{part:"constructor"}],
   [h,{},"GET"],[h,{},"OPTIONS"],[h,{},"GET","/Drogon_Private.glb"]
  ]){
   const denied=await request(headers,patch,method,path);
   a.equal(denied.status,404);a.doesNotMatch(denied.headers.get("Content-Type")||"",/gltf/);
   a.notEqual(denied.headers.get("Access-Control-Allow-Origin"),pages);
  }
  a.equal(calls.length,0);
  const ok=await request(h);
  a.equal(ok.status,200);a.equal(ok.headers.get("cache-control"),"private, no-store");a.equal(ok.headers.get("cross-origin-resource-policy"),"same-origin");
  a.deepEqual(Buffer.from(await ok.arrayBuffer()),bytes);
  a.equal((await request(h)).status,200);
  a.equal((await request(h,{part:"animations"})).status,200);
  a.deepEqual(calls,["https://api.github.com/repos/eitaluis/ELEA-ASSETS/contents/Drogon_Private.glb?ref="+"b".repeat(40),"https://api.github.com/repos/eitaluis/ELEA-ASSETS/contents/Drogon_Private_Animations.glb?ref="+"b".repeat(40)]);
 }finally{server.closeAllConnections();server.close();}
});
test("content tampering fails closed and can retry without accepting the wrong file",async()=>{
 let count=0;
 const bad=Buffer.from(bytes);bad[0]=0;
 const svc=createPrivateDrogon({invites,files:{model:{file:"Drogon_Private.glb",size:12,sha}},config:drogonConfig(env),fetcher:async()=>new Response(count++?bytes:bad)});
 const request={invite:invites[0],mode:"solo",part:"model"};
 await a.rejects(()=>svc.load(request),{status:503});a.deepEqual(await svc.load(request),bytes);
});

test("preflight authorizes only configured owner on existing private solo endpoint; never downloads a GLB",async()=>{
 for(const enabled of [false,true]){
  let downloads=0;
  const privateDrogon=createPrivateDrogon({invites,config:drogonConfig({...env,ELEA_OWNER_EXPEDITION_ENABLED:enabled?"1":""}),fetcher:()=>{downloads++;throw Error("Unexpected asset fetch");}});
  const server=createApi({invites,origins:[origin,pages],privateDrogon});server.listen(0,"127.0.0.1");await once(server,"listening");
  const url="http://127.0.0.1:"+server.address().port+DROGON_PATH;
  const body={part:"expedition",mode:"solo",invite:invites[0]};
  const request=(from=origin,fixture={})=>fetch(url,{method:"POST",headers:{"Content-Type":"application/json",...(from?{Origin:from,"Sec-Fetch-Site":"same-origin"}:{})},body:JSON.stringify({...body,...fixture})});
  try{
   for(const [from,entry] of [[pages,{}],[null,{}],[origin,{invite:invites[1]}],[origin,{invite:invites[2]}],[origin,{mode:"online"}]]){
    const res=await request(from,entry);a.equal(res.status,404);a.equal(res.headers.get("access-control-allow-origin")===pages,false);
   }
   const own=await request();
   a.equal(own.status,enabled?200:404);
   if(enabled){a.deepEqual(await own.json(),{ownerExpedition:true});a.match(own.headers.get("cache-control"),/no-store/);a.equal(own.headers.get("cross-origin-resource-policy"),"same-origin");}
   a.equal(downloads,0);
  }finally{server.closeAllConnections();server.close();}
 }
});
