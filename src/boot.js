import {privateGameRedirect} from "./core/private-game-entry.mjs?v=saphira-solo-forest-20261202";
import {bootJournal} from "./core/boot-journal.mjs?v=boot-journal-v1";
import {activeRegion} from "./core/region-preview.mjs?v=cinematic-reflections-v4-20261202";
const canonicalPrivateURL=privateGameRedirect(location.href);
if(canonicalPrivateURL){location.replace(canonicalPrivateURL);}else{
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

// Regional preload starts after the import map has been registered.
const regionPreload=document.createElement("link");regionPreload.rel="modulepreload";regionPreload.crossOrigin="anonymous";regionPreload.href=activeRegion(location.search).scene.replace(/^\.\//,"./src/");document.head.append(regionPreload);
// Two animation frames give the browser an opportunity to paint the loading UI first.
requestAnimationFrame(() => {
  requestAnimationFrame(async () => {
    try {
      bootJournal.mark("import-runtime");
      await import("./main.js?v=cinematic-reflections-v4-20261202");
    } catch (error) {
      bootJournal.mark("import-error");
      if (loadingTitle) loadingTitle.textContent = "Não foi possível abrir ELEA";
      if (loadingMessage) loadingMessage.textContent = "O motor 3D não pôde ser carregado. Verifique a conexão e tente novamente.";
      if (loadingStatus) loadingStatus.textContent = "FALHA AO CARREGAR MOTOR";
      if (loadingProgress) loadingProgress.style.width = "100%";
      if (errorMessage) {
        errorMessage.textContent = error?.message || String(error);
        errorMessage.classList.add("visible");
      }
      if (startButton) startButton.disabled = true;
    }
  });
});

}
