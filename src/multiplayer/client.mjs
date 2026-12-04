import {PROTOCOL,riderById} from "./characters.mjs";
export class PrivateSession {
  constructor({base=location.origin,fetcher=fetch,onSnapshot=()=>{},onStatus=()=>{},onLost=()=>{}}={}){
    Object.assign(this,{base,fetcher,onSnapshot,onStatus,onLost});this.token=null;this.id=null;this.seq=0;this.timer=null;this.busy=false;this.lastOk=0;this.closed=false;this.doors=new Set();
  }
  async request(path,data,token=this.token,keepalive=false){
    const response=await this.fetcher(this.base+path,{method:"POST",headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(data),cache:"no-store",signal:AbortSignal.timeout(6500),keepalive});
    const result=await response.json().catch(()=>({error:"Servidor multiplayer indisponível."}));
    if(!response.ok||result.error){const e=Error(result.error||"Falha de conexão.");e.status=response.status;throw e;}return result;
  }
  async join(invite,character,region="palancar",saphiraVersion){
    if(!riderById(character)||this.closed)throw Error("Personagem indisponível.");
    const result=await this.request("/api/join",{invite,character,protocol:PROTOCOL,region,...(saphiraVersion?{saphiraVersion}:{})},null);
    if(this.closed){await this.request("/api/leave",{},result.token,true).catch(()=>{});throw Error("Sessão encerrada.");}
    this.token=result.token;this.id=result.id;this.lastOk=Date.now();this.onSnapshot(result);return result;
  }
  async inventoryAction(action,item="zarroc"){if(this.closed||!this.token)throw Error("Sessão indisponível.");const result=await this.request("/api/inventory",{item,action});return result.inventory;}
  openDoor(id){if(typeof id==="string")this.doors.add(id);}
  start(readState){
    if(!this.token||this.timer!==null)return;
    const tick=async()=>{
      if(this.busy||this.closed)return;this.busy=true;
      const pending=[...this.doors].slice(0,32);
      try{
        const result=await this.request("/api/sync",{seq:this.seq++,state:readState(),doors:pending});
        if(this.closed)return;
        pending.forEach(id=>this.doors.delete(id));
        this.lastOk=Date.now();this.onSnapshot(result);this.onStatus("online",result.players.length);
      }catch(e){
        if(this.closed)return;
        this.onStatus("reconnecting",0);
        if(e.status===401||Date.now()-this.lastOk>30000){this.onLost(e);void this.close();}
      }finally{this.busy=false;}
    };
    this.timer=setInterval(tick,125);void tick();
  }
  async close(){
    if(this.closed)return;this.closed=true;clearInterval(this.timer);this.timer=null;
    const key=this.token;this.token=null;
    if(key)try{await this.request("/api/leave",{},key,true);}catch{}
  }
}
