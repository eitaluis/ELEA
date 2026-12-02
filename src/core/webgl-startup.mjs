// Safe graphics is the default on mobile until physical-device QA confirms stability.
export function useSafeGraphics(search,mobile){const p=new URLSearchParams(search);return p.get("gpu")==="safe"||(mobile&&p.get("gpu")!=="normal");}
// Obtain a real context before allocating any scene, HDR target or asset.
export function createEleaRenderer(T,canvas,{mobile=false,safeRequested=false,onAttempt=()=>{}}={}){
 const attempts=[];
 const normal={alpha:true,depth:true,stencil:true,antialias:!mobile,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:mobile?"default":"high-performance",failIfMajorPerformanceCaveat:false};
 const safe={...normal,stencil:false,antialias:false,powerPreference:"default"};
 const profiles=safeRequested?[["webgl2-safe","webgl2",safe],["webgl1-safe","webgl",safe]]:[["webgl2-normal","webgl2",normal],["webgl2-safe","webgl2",safe],["webgl1-safe","webgl",safe]];
 let detail="";
 const onError=e=>{detail=String(e.statusMessage||"").slice(0,240);};
 canvas.addEventListener("webglcontextcreationerror",onError);
 try{
  for(const [mode,name,attrs] of profiles){
   let context=null;detail="";
   try{context=canvas.getContext(name,attrs);}catch(e){detail=String(e.message||e).slice(0,240);}
   const attempt={mode,created:!!context,detail};attempts.push(attempt);onAttempt(attempt);
   if(!context)continue;
   // Do not request a second context after a successful allocation.
   try{return {renderer:new T.WebGLRenderer({canvas,context,...attrs,alpha:false}),mode,safe:mode!=="webgl2-normal",attempts};}
   catch(e){detail=String(e.message||e).slice(0,240);break;}
  }
 }finally{canvas.removeEventListener("webglcontextcreationerror",onError);}
 const error=new Error("Não foi possível criar o contexto WebGL. "+(detail||"Nenhum perfil gráfico disponível no navegador."));
 error.code="ELEA_WEBGL_UNAVAILABLE";error.attempts=attempts;throw error;
}

// Safe context allocation must override experimental URL flags for this session.
export function safeGraphicsSearch(search,safe){
 if(!safe)return search;
 const p=new URLSearchParams(search);p.set("render","classic");p.delete("clouds");p.delete("reflections");p.set("particles","0");p.set("wind","0");return "?"+p.toString();
}
export function safeGraphicsURL(href){const u=new URL(href);u.searchParams.set("gpu","safe");u.searchParams.set("render","direct");u.searchParams.delete("clouds");u.searchParams.delete("reflections");u.searchParams.set("particles","0");u.searchParams.set("wind","0");return u.href;}
export function offerSafeGraphicsRetry(startButton,href){
 if(!startButton||document.getElementById("webgl-safe-retry"))return;
 const retry=document.createElement("button");retry.id="webgl-safe-retry";retry.type="button";retry.textContent="REABRIR EM MODO GRÁFICO SEGURO";retry.className=startButton.className;retry.addEventListener("click",()=>location.assign(safeGraphicsURL(href)));startButton.before(retry);
 if(!document.getElementById("elea-diagnostic-link")){const link=document.createElement("a");link.id="elea-diagnostic-link";link.href=new URL("./diagnostic.html",href).href;link.textContent="Abrir diagnóstico local";link.style.cssText="display:block;margin:8px 0;color:inherit;text-decoration:underline";startButton.before(link);}
}
