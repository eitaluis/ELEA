import {createPrivateDrogon,drogonConfig,DROGON_PATH} from "./private-drogon.mjs";
import http from "node:http";
import {createRoom,RoomError,validateInvites,MULTIPLAYER_REGIONS} from "./room.mjs";
import {serveStatic} from "./static.mjs";
import {createPrivateSaphira,privateAssetConfig} from "./private-saphira.mjs";
import {pathToFileURL} from "node:url";
import {createPrivateEncounters} from "./private-encounters.mjs";
import {createHostedEncounters} from "./hosted-encounters.mjs";
import {createEncounterSimulation} from "../src/npc/encounter-behavior.mjs";
import {prepareEncounterRoster} from "../src/regions/palancar/west-encounters/contract.mjs";
const JSON_LIMIT=8192;
function send(res,status,body){
  res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
  res.end(JSON.stringify(body));
}
async function readJson(req){
  if(!/^application\/json(?:;|$)/i.test(req.headers["content-type"]||""))throw new RoomError(415,"Use application/json.");
  let size=0;const parts=[];
  for await(const part of req){
    size+=part.length;if(size>JSON_LIMIT)throw new RoomError(413,"Mensagem grande demais.");
    parts.push(part);
  }
  try{const data=JSON.parse(Buffer.concat(parts).toString("utf8"));if(!data||typeof data!=="object"||Array.isArray(data))throw Error();return data;}
  catch{throw new RoomError(400,"JSON inválido.");}
}
export function createApi({invites,origins,now,ttl,privateSaphira=null,privateDrogon=null,privateEncounters=null,revision=process.env.RENDER_GIT_COMMIT}={}){
  if(!Array.isArray(origins)||!origins.length||origins.some(o=>{try{return new URL(o).origin!==o||!/^https?:\/\//.test(o);}catch{return true;}}))
    throw Error("Configure ELEA_ORIGINS com origens exatas, sem barras finais.");
  const pack=privateEncounters?.list();
  const encounterDefs=pack?.layout?.validated?prepareEncounterRoster({pack,layout:pack.layout,authorization:{privateSession:true,authorizedByServer:true,publicReleaseVerified:pack.publicationMode==="owner-requested-unverified-v07"},verifiedSpecies:new Set(pack.species.map(s=>s.id))}):[];
  const encounterSimulation=encounterDefs.length?createEncounterSimulation(encounterDefs,{now:now||Date.now}):null;
  const room=createRoom({invites,now,ttl,encounterSimulation,saphiraVersion:privateSaphira?.version||null});
  const allowed=new Set(origins),attempts=new Map(),failures=new Map();
  const server=http.createServer(async(req,res)=>{
    const origin=req.headers.origin;
    const path=(req.url||"").split("?")[0];
    if(path===DROGON_PATH){
      res.setHeader("Cache-Control","private, no-store");
      res.setHeader("Cross-Origin-Resource-Policy","same-origin");
      res.setHeader("X-Content-Type-Options","nosniff");
      if(!privateDrogon||req.method!=="POST"||!origin||origin!==privateDrogon.origin||(req.headers["sec-fetch-site"]&&req.headers["sec-fetch-site"]!=="same-origin")){send(res,404,{error:"Rota inexistente."});return;}
    }
    // Pages may request only the same authenticated asset; no room access is added.
    const pagesAsset=!!privateSaphira&&origin==="https://eitaluis.github.io"&&((path==="/health"&&["GET","OPTIONS"].includes(req.method))||(path==="/api/private-assets/saphira"&&["POST","OPTIONS"].includes(req.method)));
    if(origin&&!allowed.has(origin)&&!pagesAsset){send(res,403,{error:"Origem não autorizada."});return;}
    if(origin){res.setHeader("Access-Control-Allow-Origin",origin);res.setHeader("Vary","Origin");}
    res.setHeader("Access-Control-Allow-Headers","Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");
    if(req.method==="OPTIONS"){res.writeHead(204);res.end();return;}
    if(req.method==="GET"&&path==="/health"){send(res,200,{ok:true,protocol:1,privateSaphira:!!privateSaphira,saphiraVersion:privateSaphira?.version||null,...(privateDrogon?{privateSoloCompanion:true}:{}),saphiraV24QA:!!privateSaphira?.candidateV24,multiplayerRegions:MULTIPLAYER_REGIONS,revision:/^[0-9a-f]{40}$/i.test(revision||"")?revision.toLowerCase():null});return;}
    if(req.method!=="POST"||!["/api/join","/api/sync","/api/leave","/api/inventory","/api/private-assets/saphira",DROGON_PATH,"/api/private-encounters/list","/api/private-encounters/model"].includes(path)){if(await serveStatic(req,res))return;send(res,404,{error:"Rota inexistente."});return;}
    let authIP=null;
    try{
      if(path==="/api/join"||path==="/api/private-assets/saphira"||path===DROGON_PATH){
        const time=Date.now(),ip=req.socket.remoteAddress||"unknown";
        for(const [k,v] of attempts)if(time-v.at>=60000)attempts.delete(k);
        for(const [k,v] of failures)if(time-v.at>=300000)failures.delete(k);
        if((failures.get(ip)?.count||0)>=5){res.setHeader("Retry-After",String(Math.max(1,Math.ceil((failures.get(ip).at+300000-time)/1000))));throw new RoomError(429,"Muitas senhas incorretas. Tente novamente em alguns minutos.");}
        authIP=ip;
        const entry=attempts.get(ip)||{at:time,count:0};entry.count++;attempts.set(ip,entry);
        if(entry.count>20)throw new RoomError(429,"Muitas tentativas. Tente mais tarde.");
        const body=await readJson(req);
        if(path===DROGON_PATH){
          if(body.part==="expedition"){send(res,200,privateDrogon.authorizeExpedition(body));return;}
          const bytes=await privateDrogon.load(body);
          if(res.destroyed)return;
          res.writeHead(200,{"Content-Type":"model/gltf-binary","Content-Length":bytes.length,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"});
          res.end(bytes);return;
        }
        if(path==="/api/private-assets/saphira"){
          if(!privateSaphira)throw new RoomError(404,"Modelo privado não configurado.");
          const bytes=await privateSaphira.load(body);
          if(res.destroyed)return;
          res.writeHead(200,{"Content-Type":"model/gltf-binary","Content-Length":bytes.length,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"});
          res.end(bytes);return;
        }
        privateSaphira?.authorize(body.invite);
        send(res,200,room.join(body));return;
      }
      const key=(req.headers.authorization||"").match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
      if(!key)throw new RoomError(401,"Sessão obrigatória.");
      const body=await readJson(req);
      if(path.startsWith("/api/private-encounters/")){
        room.authorize(key);
        if(!privateEncounters)throw new RoomError(404,"Pack privado indisponível.");
        if(path.endsWith("/list")){send(res,200,privateEncounters.list());return;}
        const bytes=privateEncounters.load(body.id);
        res.writeHead(200,{"Content-Type":"model/gltf-binary","Content-Length":bytes.length,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"});
        res.end(bytes);return;
      }
      send(res,200,path==="/api/sync"?room.sync(key,body):path==="/api/inventory"?room.inventory(key,body):room.leave(key));
    }catch(error){
      if(authIP&&error instanceof RoomError&&error.status===403){const time=Date.now();const previous=failures.get(authIP);const entry=previous&&time-previous.at<300000?previous:{at:time,count:0};entry.count++;failures.set(authIP,entry);}
      if(!res.headersSent&&!res.destroyed)send(res,error instanceof RoomError?error.status:500,{error:error instanceof RoomError?error.message:"Falha interna."});
    }
  });
  server.requestTimeout=10000;server.headersTimeout=10000;
  return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let configured;try{configured=process.env.ELEA_INVITES?JSON.parse(process.env.ELEA_INVITES):[process.env.ELEA_INVITE_1,process.env.ELEA_INVITE_2,process.env.ELEA_INVITE_3];}catch{throw Error("ELEA_INVITES precisa ser uma lista JSON válida de três senhas.");}
  const invites=validateInvites(configured);
  const privateSaphira=createPrivateSaphira({invites,config:privateAssetConfig()});
  const privateDrogon=createPrivateDrogon({invites,config:drogonConfig()});
  const hostedEncounters=await createHostedEncounters().catch(error=>{console.warn("Hosted encounters unavailable:",error.message);return null;});
  const privateEncounters=hostedEncounters||await createPrivateEncounters({directory:process.env.ELEA_WEST_PACK_DIR}).catch(error=>{console.warn('Optional private encounter pack unavailable:',error.message);return null;});
  const server=createApi({invites,privateSaphira,privateDrogon,privateEncounters,origins:[...(process.env.ELEA_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean),...(process.env.RENDER_EXTERNAL_URL?[new URL(process.env.RENDER_EXTERNAL_URL).origin]:[])]});
  server.listen(Number(process.env.PORT)||8787,"0.0.0.0",()=>console.log("ELEA multiplayer pilot listening"));
}
