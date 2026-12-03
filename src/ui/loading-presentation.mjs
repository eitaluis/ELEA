// Shared visual adapter for real boot and recovery.
export function loadingPresentation({progress=0,phase=0,status="",title="",disabled=true}={}){
 const failed=/FALHA|NÃO FOI POSSÍVEL|INDISPONÍVEL|INTERROMPIDA|ÚLTIMA ETAPA|PERDIDO|ENCERRADA/i.test(status+" "+title);
 const ready=phase===4&&!failed;
 const percent=failed?null:ready?100:Math.min(99,Math.max(0,Math.round(Number(progress)||0)));
 const steps=Array.from({length:4},(_,i)=>i<phase?"done":i===phase?(failed?"error":"current"):"pending");
 return {percent,steps,failed,ready:ready&&!disabled};
}
export function bindLoadingPresentation({region="Vale Palancar"}={}){
 const card=document.querySelector(".loading-card"),bar=document.getElementById("loading-progress"),status=document.getElementById("loading-status"),title=document.getElementById("loading-title"),button=document.getElementById("start-button"),percent=document.getElementById("loading-percent"),mode=document.getElementById("loading-mode");
 if(!card||!bar||!status||!title||!button||!percent)return;
 document.getElementById("loading-region").textContent=region;
 const url=new URL(location.href),publicSolo=url.hostname==="eitaluis.github.io"||url.searchParams.get("publicPreview")==="1";
 if(mode)mode.textContent=publicSolo?"Solo · exploração":url.searchParams.get("mode")==="solo"?"Solo privado":"Acesso privado";
 const steps=[...card.querySelectorAll("[data-step]")];
 function update(){
  const state=loadingPresentation({progress:parseFloat(bar.style.width),phase:Number(card.dataset.phase||0),status:status.textContent,title:title.textContent,disabled:button.disabled});
  percent.textContent=state.percent===null?"—":state.percent+"%";
  const track=bar.parentElement;
  if(state.percent===null)track.removeAttribute("aria-valuenow");else track.setAttribute("aria-valuenow",String(state.percent));
  steps.forEach((step,i)=>{step.dataset.state=state.steps[i];if(state.steps[i]==="current")step.setAttribute("aria-current","step");else step.removeAttribute("aria-current");});
 }
 const observer=new MutationObserver(update);
 observer.observe(card,{attributes:true,attributeFilter:["data-phase"]});
 observer.observe(bar,{attributes:true,attributeFilter:["style"]});
 observer.observe(button,{attributes:true,attributeFilter:["disabled"]});
 for(const node of [title,status])observer.observe(node,{childList:true,characterData:true,subtree:true});
 update();return ()=>observer.disconnect();
}
