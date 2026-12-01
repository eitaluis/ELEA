import {RIDERS} from "./characters.mjs";
export function createLobby({startButton}){
  // Native functional QA controls; not final interface design.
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
  let privateSaphira=false;
  mode.addEventListener("change",()=>{invite.hidden=!privateSaphira&&mode.value!=="online";});
  return {show(options={}){privateSaphira=!!options.privateSaphira;panel.hidden=false;invite.hidden=!privateSaphira&&mode.value!=="online";status.textContent=privateSaphira?"Saphira H12 é carregada automaticamente com seu convite. Outros dragões são provisórios.":"Modelos de Arya, Murtagh e dragões são provisórios.";},
    values(){return {character:select.value,online:mode.value==="online",invite:invite.value.trim()};},
    busy(value){select.disabled=mode.disabled=invite.disabled=startButton.disabled=value;},
    status(message){status.textContent=message;},clearInvite(){invite.value="";},hide(){panel.hidden=true;},
    dispose(){panel.remove();}};
}
