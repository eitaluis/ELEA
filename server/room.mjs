import {riderInventoryTransition} from "../src/core/rider-inventory-catalog.mjs";
import {randomBytes, createHash, timingSafeEqual} from "node:crypto";
import {RIDERS,riderById,PROTOCOL} from "../src/multiplayer/characters.mjs";

export class RoomError extends Error {
  constructor(status,message){super(message);this.status=status;}
}
const digest = value => createHash("sha256").update(value).digest();
const token = () => randomBytes(32).toString("base64url");
const finite = (n,limit) => typeof n==="number"&&Number.isFinite(n)&&Math.abs(n)<=limit;
const vector = v => Array.isArray(v)&&v.length===3&&v.every(n=>finite(n,20000));
const actor = v => v&&vector(v.position)&&finite(v.yaw,Math.PI*2);
const cleanActor = v => ({position:[...v.position],yaw:v.yaw});
export const MULTIPLAYER_REGIONS=Object.freeze(["palancar","du-weldenvarden-west"]);
const validRegion=region=>MULTIPLAYER_REGIONS.includes(region);
export function sanitizeState(state){
  if(!state||!validRegion(state.scene)||!actor(state.rider)||!actor(state.dragon))
    throw new RoomError(400,"Estado de ator inválido.");
  const dragon=cleanActor(state.dragon);
  if(state.dragon.animation!==undefined){if(!["idle","fly"].includes(state.dragon.animation))throw new RoomError(400,"Animação de dragão inválida.");dragon.animation=state.dragon.animation;}
  const rider=cleanActor(state.rider);
  if(state.rider.mounted!==undefined){
    if(typeof state.rider.mounted!=="boolean")throw new RoomError(400,"Estado de montaria inválido.");
    if(state.rider.mounted){const [x,y,z]=rider.position,[dx,dy,dz]=dragon.position;if(Math.hypot(x-dx,z-dz)>12||y-dy<.1||y-dy>20)throw new RoomError(400,"Cavaleiro fora do envelope de montaria.");rider.mounted=true;}
  }
  return {scene:state.scene,rider,dragon};
}
export function validInvite(value){return typeof value==="string"&&/^[A-Za-z0-9_+/=-]{8,128}$/.test(value);}
export function validateInvites(invites){
  if(!Array.isArray(invites)||invites.length!==3||new Set(invites).size!==3||invites.some(x=>!validInvite(x)))
    throw new Error("Configure três senhas diferentes, de 8 a 128 caracteres (letras, números ou caracteres Base64/Base64URL, sem espaços).");
  return invites;
}
export function createRoom({invites,now=Date.now,ttl=60000,encounterSimulation=null,saphiraVersion=null}={}){
  const hashes=validateInvites(invites).map(digest);
  const sessions=new Map();
  let revision=0;const doorsByRegion=new Map(MULTIPLAYER_REGIONS.map(region=>[region,new Set()]));
  function sweep(){
    for(const [key,p] of sessions)if(now()-p.lastSeen>=ttl){sessions.delete(key);revision++;}
  }
  function authenticate(key){
    sweep();
    const p=typeof key==="string"&&sessions.get(key);
    if(!p)throw new RoomError(401,"Sessão inválida ou expirada.");
    return p;
  }
  function snapshot(region="palancar"){
    sweep();
    const worldTime=now(),players=[...sessions.values()].filter(p=>p.region===region).map(p=>({id:p.id,character:p.character,state:p.state,...(p.character==="eragon"?{inventory:{...p.inventory}}:{})}));
    return {protocol:PROTOCOL,revision,worldTime,doors:[...(doorsByRegion.get(region)||[])],players,...(region==="palancar"&&encounterSimulation?{encounters:encounterSimulation.advance(players,worldTime)}:{})};
  }
  return {
    join({invite,character,protocol,region="palancar",saphiraVersion:clientSaphiraVersion}={}){
      sweep();
      if(protocol!==PROTOCOL)throw new RoomError(409,"Versão multiplayer incompatível.");
      if(["V24","BlackDragonV6","BlackDragonV7"].includes(saphiraVersion)&&clientSaphiraVersion!==saphiraVersion)throw new RoomError(409,"Modelo de Saphira atualizado. Recarregue o jogo.");
      if(!validRegion(region))throw new RoomError(400,"Região indisponível para multiplayer.");
      if(!validInvite(invite))throw new RoomError(403,"Convite inválido.");
      const h=digest(invite),index=hashes.findIndex(v=>timingSafeEqual(v,h));
      if(index<0)throw new RoomError(403,"Convite inválido.");
      if(!riderById(character))throw new RoomError(400,"Personagem inválido.");
      if([...sessions.values()].some(p=>p.inviteIndex===index))
        throw new RoomError(409,"Este convite já está em uso.");
      if(sessions.size>=RIDERS.length||[...sessions.values()].some(p=>p.character===character))
        throw new RoomError(409,"Personagem indisponível.");
      const key=token(),id=token();
      sessions.set(key,{id,inviteIndex:index,character,region,state:null,inventory:{owned:false,equipped:false,revision:0},lastInventory:-Infinity,lastSeen:now(),lastSeq:-1,lastUpdate:-Infinity});
      revision++;
      return {token:key,id,character,...snapshot(region)};
    },
    sync(key,{seq,state,doors:requested=[]}={}){
      const p=authenticate(key);
      if(!Number.isSafeInteger(seq)||seq<0||seq<=p.lastSeq)throw new RoomError(409,"Sequência inválida.");
      if(now()-p.lastUpdate<50)throw new RoomError(429,"Atualizações muito frequentes.");
      const clean=sanitizeState(state);
      if(["V24","BlackDragonV6","BlackDragonV7"].includes(saphiraVersion)&&(clean.rider.mounted||clean.dragon.animation==="fly"))throw new RoomError(400,"Voo e montaria ainda indisponíveis para esta variante.");
      if(clean.rider.mounted&&p.inventory.torchEquipped)throw new RoomError(409,"Guarde a tocha antes de montar.");
      if(clean.rider.mounted&&p.character!=="eragon")throw new RoomError(400,"Montaria experimental indisponível para este cavaleiro.");
      if(clean.scene!==p.region)throw new RoomError(409,"A sessão pertence a outra região. Entre novamente.");
      const doors=doorsByRegion.get(p.region);
      if(!Array.isArray(requested)||requested.length>32||requested.some(id=>typeof id!=="string"||!/^[A-Za-z0-9_.:-]{1,120}$/.test(id)))throw new RoomError(400,"Portas inválidas.");
      for(const id of requested)if(doors.size<512)doors.add(id);
      p.state=clean;p.lastSeq=seq;p.lastSeen=now();p.lastUpdate=now();revision++;
      return snapshot(p.region);
    },
    inventory(key,{item,action}={}){
      const p=authenticate(key);
      if(p.character!=="eragon")throw new RoomError(403,"Equipamento de teste exclusivo de Eragon.");
      if(!p.state||p.state.rider.mounted)throw new RoomError(409,"Conclua a ação atual antes de equipar.");
      if(item!=="zarroc"&&item!=="torch")throw new RoomError(400,"Item indisponível.");
      if(now()-p.lastInventory<150)throw new RoomError(429,"Ações de inventário muito frequentes.");
      const next=riderInventoryTransition(p.inventory,item,action);
      if(!next)throw new RoomError(400,"Ação de inventário inválida.");
      p.lastInventory=now();p.lastSeen=now();
      if(next.owned!==p.inventory.owned||next.equipped!==p.inventory.equipped||next.torchOwned!==p.inventory.torchOwned||next.torchEquipped!==p.inventory.torchEquipped){p.inventory={...next,revision:p.inventory.revision+1};revision++;}
      return {inventory:{...p.inventory}};
    },
    leave(key){authenticate(key);sessions.delete(key);revision++;return {ok:true};},
    authorize(key){authenticate(key);return true;},
    snapshot
  };
}
