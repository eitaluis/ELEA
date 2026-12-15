import {PRIVATE_ORIGIN} from "./private-game-entry.mjs";
let privateProof=false,inviteInMemory="",expiresAt=0;
const endpoint="/api/private-assets/drogon";
export function ownerExpeditionRequested(href){
 try{
  const u=new URL(href),q=u.searchParams;
  return u.origin===PRIVATE_ORIGIN&&q.get("mode")==="solo"&&q.get("ownerExpedition")==="1"&&
   !["region","saphira"].some(k=>q.has(k))&&
   !["publicPreview","eastLinkQA","eastMountedQA","flightPilot","saphiraPreview","interiorPreview","motionQA","mountAssistQA","mountSequenceQA"].some(k=>q.get(k)==="1")&&q.get("drogon")!=="0";
 }catch{return false;}
}
export function ownerExpeditionAuthorized(){return privateProof;}
export function ownerExpeditionInvite(){
 if(Date.now()>expiresAt){inviteInMemory="";return "";}
 return inviteInMemory;
}
export function clearOwnerExpeditionInvite(){inviteInMemory="";expiresAt=0;}
export async function verifyOwnerExpedition(href,invite,{fetcher=fetch}={}){
 if(!ownerExpeditionRequested(href)||typeof invite!=="string"||!/^[A-Za-z0-9+/=_-]{8,128}$/.test(invite))return {ok:false,code:"invite"};
 const res=await fetcher(endpoint,{
  method:"POST",mode:"same-origin",credentials:"omit",redirect:"error",cache:"no-store",
  headers:{"Content-Type":"application/json"},
  body:JSON.stringify({mode:"solo",part:"expedition",invite}),signal:AbortSignal.timeout(65000)
 });
 if(!res.ok)return {ok:false,code:res.status===429?"ratelimit":"invite"};
 if((await res.json())?.ownerExpedition!==true)return {ok:false,code:"unavailable"};
 privateProof=true;inviteInMemory=invite;expiresAt=Date.now()+10*60*1000;
 return {ok:true};
}
export function promptOwnerExpedition({href,startButton,loadingTitle,loadingMessage,loadingStatus,begin}){
 if(!ownerExpeditionRequested(href))return false;
 const form=document.createElement("form"),label=document.createElement("label"),field=document.createElement("input"),button=document.createElement("button"),cancel=document.createElement("a"),status=document.createElement("p");
 form.id="owner-expedition-login";form.autocomplete="off";form.style.cssText="display:grid;gap:9px;margin:14px 0";
 label.htmlFor=field.id="owner-expedition-invite";label.textContent="Seu convite individual";
 field.type="password";field.autocomplete="off";field.required=true;field.maxLength=128;field.minLength=8;
 button.type="submit";button.textContent="Verificar convite";
 cancel.href=new URL("/?mode=solo",href).href;cancel.textContent="Voltar ao solo normal";
 status.setAttribute("role","status");
 form.append(label,field,button,cancel,status);startButton.before(form);
 loadingTitle.textContent="Expedição solo · Osilon";
 loadingMessage.textContent="Use seu convite habitual para entrar com Drogon e o grimório de Eragon.";
 loadingStatus.textContent="AGUARDANDO CONVITE";const buttonDisplay=startButton.style.display;startButton.hidden=true;startButton.style.display="none";
 form.addEventListener("submit",async e=>{
  e.preventDefault();if(button.disabled)return;button.disabled=true;
  const value=field.value.trim();field.value="";
  status.textContent="Verificando acesso…";
  try{
   const result=await verifyOwnerExpedition(href,value);
   if(!result.ok){status.textContent=result.code==="ratelimit"?"Muitas tentativas. Aguarde antes de tentar novamente.":"Expedição privada indisponível para este acesso. Você pode jogar no solo normal.";return;}
   form.remove();startButton.hidden=false;startButton.style.display=buttonDisplay;startButton.disabled=true;
   loadingTitle.textContent="Preparando a expedição";
   loadingMessage.textContent="Carregando o Vale Palancar e o caminho até Osilon.";
   loadingStatus.textContent="CONVITE VERIFICADO";begin();
  }catch{status.textContent="Não foi possível verificar agora. Tente novamente ou volte ao solo normal.";}
  finally{button.disabled=false;}
 });
 return true;
}
