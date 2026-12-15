import {ownerExpeditionAuthorized,promptOwnerExpedition} from "./core/owner-expedition.mjs?v=owner-expedition-1";
import {bindLoadingPresentation} from "./ui/loading-presentation.mjs?v=elea-ui-a-v1-20261203";
import {privateSoloEntryURL,privateEastMountedRequested} from "./core/private-game-entry.mjs?v=east-mounted-solo-v1-saphira-v24-private-presence-v1-20261204";
import {offerSafeGraphicsRetry} from "./core/webgl-startup.mjs?v=mobile-safe-boot-v4-20261202";
import {bootJournal,interruptedEntry} from "./core/boot-journal.mjs?v=mobile-responsiveness-v16-20261211";
import {activeRegion} from "./core/region-preview.mjs?v=owner-guide-3-owner-expedition-1-osilon-terraces-1-east-mounted-solo-v1-boot-decorative-rock-v17-20261211-therinsford-bridge-v1-20261204-village-lights-v1-20261204-therinsford-homes-v1-20261204-village-light-batching-20261204-east-walk-trace-v1-forest-depth-v2-ristvak-summit-v1-20261204-osilon-site-qa-v1-osilon-pack-a-qa-v1-mobile-view-stream-v13-20261210-boot-critical-path-v14-20261210-elea-mobile-v19-20261211b-forest-cache-sync-20261211c";
// Lightweight entrypoint: let the HTML/CSS paint before loading the 3D runtime.
const loadingTitle = document.getElementById("loading-title");
const loadingMessage = document.getElementById("loading-message");
const loadingStatus = document.getElementById("loading-status");
const loadingProgress = document.getElementById("loading-progress");
const startButton = document.getElementById("start-button");
const errorMessage = document.getElementById("error-message");

if (loadingTitle) loadingTitle.textContent = "Preparando ELEA";
if (loadingMessage) loadingMessage.textContent = "A interface está pronta. Inicializando o motor 3D e preparando a localidade.";
if (loadingStatus) loadingStatus.textContent = "INICIANDO MOTOR 3D";
if (loadingProgress) loadingProgress.style.width = "4%";
if (startButton) startButton.disabled = true;


const privateSoloLink=privateSoloEntryURL(location.href);
if(privateSoloLink&&startButton){
 const link=document.createElement("a");link.href=privateSoloLink;link.textContent="Jogar solo com Saphira 3D";link.style.cssText="display:block;margin:12px 0;color:inherit;text-decoration:underline";
 const note=document.createElement("p");note.textContent="Prévia pública: Saphira provisória. O modo solo privado carrega o dragão 3D com seu convite.";note.style.cssText="font-size:12px;line-height:1.4;margin:8px 0";
 const qaLink=document.createElement("a");qaLink.href=privateSoloEntryURL(location.href,"V24");qaLink.textContent="Testar Saphira V24 (solo privado · QA)";qaLink.style.cssText=link.style.cssText;
 startButton.before(note,link,qaLink);
}
function beginBoot(){
 const region=activeRegion(location.search,{mountedEastQA:ownerExpeditionAuthorized()||privateEastMountedRequested(location.href)});
 bindLoadingPresentation({region:region.label});
// Regional preload starts after the import map has been registered.
const regionPreload=document.createElement("link");regionPreload.rel="modulepreload";regionPreload.crossOrigin="anonymous";regionPreload.href=region.scene.replace(/^\.\//,"./src/");document.head.append(regionPreload);
// Two animation frames give the browser an opportunity to paint the loading UI first.
requestAnimationFrame(() => {
  requestAnimationFrame(async () => {
    try {
      bootJournal.mark("import-runtime");
      await import("./main.js?v=owner-guide-3-owner-expedition-1-osilon-terraces-magic-drogon-roar-1-drogon-abilities-1-drogon-orbit-controls-1-mobile-view-stream-v13-20261210-mobile-view-stream-v13-20261210-boot-critical-path-v14-20261210-mobile-npc-entry-v15-20261210-saphira-qa-camera-v3-20261211-mobile-responsiveness-v16-20261211-decorative-rock-v17-single-mount-touch-v1-mobile-hud-v1-ground-camera-v1-eragon-carter-ground-v1-elea-mobile-v19-20261211b-carter-ground-v2-private-expedition-20261211b-no-score-forest-cache-sync-owner-private-companion-v1-ancient-magic-1");
    } catch (error) {
      bootJournal.mark("import-error",{code:error?.code||null,message:String(error?.message||error).slice(0,250)});
      if (loadingTitle) loadingTitle.textContent = "Não foi possível abrir ELEA";
      const webglFailure=error?.code==="ELEA_WEBGL_UNAVAILABLE";
      if (loadingMessage) loadingMessage.textContent = webglFailure?"O navegador não conseguiu disponibilizar um contexto WebGL. Feche outras abas de jogos 3D, reinicie o navegador e verifique a aceleração gráfica.": "O motor 3D não pôde ser carregado. Verifique a conexão e tente novamente.";
      if (loadingStatus) loadingStatus.textContent = webglFailure?"WEBGL INDISPONÍVEL":"FALHA AO CARREGAR MOTOR";
      if (loadingProgress) loadingProgress.style.width = "100%";
      if (errorMessage) {
        errorMessage.textContent = error?.message || String(error);
        errorMessage.classList.add("visible");
      }
      if (startButton) startButton.disabled = true;
      if(webglFailure)offerSafeGraphicsRetry(startButton,location.href);
    }
  });
});

}
const mobile=matchMedia("(pointer: coarse)").matches||(navigator.maxTouchPoints>0&&(/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||matchMedia("(any-hover: none)").matches));
function authorizeOrBoot(){if(!promptOwnerExpedition({href:location.href,startButton,loadingTitle,loadingMessage,loadingStatus,begin:beginBoot}))beginBoot();}
const interrupted=mobile?interruptedEntry(bootJournal.snapshot().previous):null;
if(interrupted){
 bootJournal.mark("recovery-paused",{stage:interrupted.stage,detail:interrupted.detail});
 loadingTitle.textContent="Entrada interrompida";loadingMessage.textContent="O navegador interrompeu a sessão anterior. A inicialização 3D foi pausada para evitar outra recarga automática.";loadingStatus.textContent="ÚLTIMA ETAPA: "+interrupted.stage;loadingProgress.style.width="100%";
 const link=document.createElement("a");link.href=new URL("./diagnostic.html",location.href).href;link.textContent="Abrir diagnóstico da falha";link.style.cssText="display:block;margin:12px 0;color:inherit;text-decoration:underline";startButton.before(link);
 startButton.disabled=false;startButton.textContent="TENTAR NOVAMENTE";startButton.addEventListener("click",()=>{startButton.disabled=true;link.remove();loadingTitle.textContent="Preparando ELEA";loadingMessage.textContent="Inicializando o motor 3D.";loadingStatus.textContent="INICIANDO MOTOR 3D";loadingProgress.style.width="4%";startButton.textContent="ENTRAR NO MUNDO";authorizeOrBoot();},{once:true});
}else authorizeOrBoot();
