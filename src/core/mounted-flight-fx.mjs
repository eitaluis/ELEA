// Cosmetic-only peripheral motion rays. No render target, blur filter or scene
// pixel sampling. Keeps the central saddle, character, HUD and controls clear.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(x,lo,hi)=>{const u=clamp((x-lo)/(hi-lo));return u*u*(3-2*u);};
const SVG="http://www.w3.org/2000/svg";
export function flightSpeedFXLevel(motion,options={}){
 const {reduced=false,mobile=false,enabled=true}=options;
 if(!enabled||reduced||motion?.phase!=="airborne")return 0;
 const speed=Number.isFinite(motion.speed)?motion.speed:0,fall=Number.isFinite(motion.vertical)?-motion.vertical:0;
 if(speed<=48)return 0;
 const drive=smooth(speed,52,motion.freeOrbit?(motion.boostCap||135):110),dive=smooth(fall,12,42)*smooth(speed,54,98);
 return clamp(.78*drive+.28*dive)*(mobile?.20:.31);
}
const rays=[[20,151,1.4],[59,86,1.0],[84,212,1.9],[126,105,1.2],[163,177,1.0],
 [198,63,1.4],[229,125,1.1],[271,89,1.2],[328,115,1.5],[353,198,1.9],
 [385,71,1.0],[424,168,1.6],[452,110,1.0],[481,207,1.6],[521,93,1.0],[566,139,1.3]];
function rail(doc,right,mobile){
 const el=doc.createElementNS(SVG,"svg");
 el.setAttribute("class","mount-speed-fx__rail"+(right?" mount-speed-fx__rail--right":""));
 el.setAttribute("viewBox","0 0 245 600");el.setAttribute("preserveAspectRatio","none");
 el.setAttribute("focusable","false");
 (mobile?rays.filter((_,i)=>i%2===0):rays).forEach(([y,len,stroke],i)=>{
  const line=doc.createElementNS(SVG,"line"),startingY=y+(right?(i%3-1)*13:0),endX=len-(right?i%4*9:0);
  line.setAttribute("x1","0");line.setAttribute("y1",startingY);line.setAttribute("x2",endX);
  line.setAttribute("y2",startingY+(300-startingY)*(endX/(right?590:555)));
  const tapered=i%3===0||i%3===2;
  // Layer transparent shoulders of different widths and lengths under the fine
  // trace; each only paints inside the existing narrow rail. On a phone skip
  // the wider of the two echoes and most fine traces. No SVG blur/filter pass.
  if(tapered){
   if(!mobile){
    const haze=line.cloneNode();
    haze.setAttribute("x2",endX*.80);
    haze.setAttribute("y2",startingY+(300-startingY)*(endX*.80/(right?590:555)));
    haze.setAttribute("stroke-width",stroke+9);
    haze.setAttribute("opacity",i%3===0?".10":".065");el.append(haze);
   }
   const tail=line.cloneNode();
   tail.setAttribute("x2",endX*1.08);
   tail.setAttribute("y2",startingY+(300-startingY)*(endX*1.08/(right?590:555)));
   tail.setAttribute("stroke-width",stroke+(mobile?4:4.8));
   tail.setAttribute("opacity",mobile?".14":".18");el.append(tail);
  }
  line.setAttribute("stroke-width",stroke*.73);
  line.setAttribute("opacity",tapered?".44":".26");
  el.append(line);
 });
 return el;
}
export function createMountedFlightFX({canvas,mobile=false,motionPreference=null}={}){
 const doc=canvas?.ownerDocument,media=motionPreference??doc?.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)");
 let host=null,level=0,spent=0,last=-1;
 function show(){
  if(host||!doc||!canvas.parentNode)return;
  const node=doc.createElement("div");
  node.className="mount-speed-fx"+(mobile?" mount-speed-fx--mobile":"");node.hidden=true;
  node.setAttribute("aria-hidden","true");
  node.append(rail(doc,false,mobile),rail(doc,true,mobile));canvas.after(node);host=node;
 }
 function reset(){level=spent=0;last=-1;if(host){host.hidden=true;host.style.setProperty("--mount-speed-alpha","0");}}
 function update(dt,motion,enabled=true){
  const reduced=media?.matches===true;
  if(reduced||!enabled||motion?.phase!=="airborne"){if(host&&!host.hidden)reset();return 0;}
  const target=flightSpeedFXLevel(motion,{mobile,reduced,enabled});
  if(!target&&level<.003){if(host&&!host.hidden)reset();return 0;}
  show();if(!host)return 0;
  dt=clamp(Number(dt)||0,0,.1);spent+=dt;
  level+=(target-level)*(1-Math.exp(-(target>level?5:7.5)*dt));
  if(level<.004){if(!host.hidden)reset();return level;}
  const tick=mobile?.076:.048;
  if(motion.freeOrbit&&Number.isFinite(motion.flowSide)){
   // Orbit never steers. Bias the fading edge echo according to apparent movement.
   const side=clamp(motion.flowSide,-1,1),factor=mobile?.22:.40;
   host.style.setProperty("--mount-speed-left",String(1+factor*side));
   host.style.setProperty("--mount-speed-right",String(1-factor*side));
  }else{
   host.style.removeProperty("--mount-speed-left");host.style.removeProperty("--mount-speed-right");
  }
  if(host.hidden||spent>=tick){
   const quant=Math.round(level*200)/200;
   spent=0;
   if(last!==quant){host.style.setProperty("--mount-speed-alpha",String(quant));last=quant;}
   host.hidden=false;
  }
  return level;
 }
 return {update,reset,dispose(){reset();host?.remove();host=null;},level:()=>level};
}
