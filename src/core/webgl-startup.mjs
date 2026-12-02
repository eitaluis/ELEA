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
