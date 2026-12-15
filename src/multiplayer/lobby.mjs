import {RIDERS} from "./characters.mjs";
export function createLobby({startButton}){
  // Shared option-A entry styling; original authorization and session behavior retained.
  const panel=document.createElement("fieldset");panel.id="multiplayer-lobby";panel.hidden=true;
  const legend=document.createElement("legend");legend.textContent="Escolha seu Cavaleiro · teste multiplayer";panel.append(legend);
  const select=document.createElement("select");select.setAttribute("aria-label","Personagem");
  for(const r of RIDERS)select.add(new Option(r.name+" + "+r.dragon+(r.id==="eragon"?"":" · proxy técnico"),r.id));
  const mode=document.createElement("select");mode.setAttribute("aria-label","Modo de jogo");
  mode.add(new Option("Jogar sozinho","solo"));mode.add(new Option("Sessão privada","online"));
  const invite=document.createElement("input");invite.type="password";invite.autocomplete="off";invite.placeholder="Convite individual";invite.setAttribute("aria-label","Convite individual");invite.hidden=true;
  const status=document.createElement("p");status.setAttribute("role","status");
  panel.append(select,mode,invite,status);
  startButton.before(panel);
  let privateSaphira=false,onlineAllowed=true;
  mode.addEventListener("change",()=>{invite.hidden=!privateSaphira&&mode.value!=="online";});
  return {show(options={}){privateSaphira=!!options.privateSaphira;onlineAllowed=options.onlineAllowed!==false;
      if(!onlineAllowed){select.value="eragon";mode.value="solo";}select.disabled=mode.disabled=!onlineAllowed;
      panel.hidden=false;select.hidden=mode.hidden=!onlineAllowed;
      panel.dataset.entryMode=onlineAllowed?"multiplayer-options":"solo";
      legend.textContent=onlineAllowed?"Escolha seu Cavaleiro · teste multiplayer":options.publicSolo?"Modo solo · autorização de Saphira":"Solo privado · Eragon e Saphira";
      invite.hidden=!!options.ownerExpedition||!privateSaphira&&mode.value!=="online";
      if(options.ownerExpedition){legend.textContent="Solo privado · expedição a Osilon";status.textContent="Convite verificado. Drogon e o grimório serão carregados.";return;}
      status.textContent=privateSaphira?(onlineAllowed?"Saphira é carregada automaticamente com seu convite. Outros dragões são provisórios.":"Seu convite autoriza Saphira. Você jogará sozinho."):"Modelos de Arya, Murtagh e dragões são provisórios.";},
    values(){return {character:onlineAllowed?select.value:"eragon",online:onlineAllowed&&mode.value==="online",invite:invite.value.trim()};},
    busy(value){select.disabled=mode.disabled=value||!onlineAllowed;invite.disabled=startButton.disabled=value;},
    status(message){status.textContent=message;},clearInvite(){invite.value="";},hide(){panel.hidden=true;},
    dispose(){panel.remove();}};
}
