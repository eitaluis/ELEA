const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
export function ownerFlightCourse(link,landing){
 const middle=x=>{const [a,b]=link.crossSection(clamp(x,link.x0,link.x1));return (a+b)/2;};
 const west={x:link.x0-36,z:middle(link.x0)},east={x:link.x1+105,z:middle(link.x1)},osilon={x:landing[0],z:landing[2]};
 return {west,east,osilon,next(p,forestReady){
  const remaining=dist(p,osilon);
  if(!Number.isFinite(remaining))return null;
  if(p.x<west.x-38||(p.x<link.x0&&Math.abs(p.z-west.z)>82))return {phase:"plains",target:west,label:"Planícies · entrada do corredor",detail:"Suba e siga a seta até a virada nas planícies."};
  if(p.x<link.x1-38){
   const ahead=clamp(p.x+900,link.x0,link.x1-25);
   return {phase:"corridor",target:{x:ahead,z:middle(ahead)},label:"Corredor leste",detail:"Siga a seta pelo centro. Mantenha cerca de 180–220 m do solo na aproximação."};
  }
  if(p.x<east.x-28)return {phase:forestReady?"forest":"wait",target:east,label:forestReady?"Entrada de Du Weldenvarden":"Carregando floresta",detail:forestReady?"Cruze acima das copas. Não pouse na primeira clareira.":"Solte W perto do fim do corredor e aguarde a passagem."};
  if(remaining>=165)return {phase:"forest",target:osilon,label:"Osilon · clareira de pouso",detail:"Passe acima das copas. Não use o antigo pouso intermediário."};
  return {phase:"landing",target:osilon,label:"Osilon · alinhar pouso",detail:"Centralize a seta, solte W/Shift e aguarde a indicação de pouso."};
 }};
}
export function guideHeading(p,target,cameraYaw){
 const distance=dist(p,target);
 const desired=Math.atan2(p.x-target.x,p.z-target.z);
 return {distance,angle:distance<.05?0:(-wrap(desired-cameraYaw)*180/Math.PI||0)};
}
export function bindOwnerGuide(app,course){
 const root=document.createElement("aside"),arrow=document.createElement("span"),copy=document.createElement("div"),title=document.createElement("strong"),tip=document.createElement("small");
 root.className="owner-flight-guide";root.hidden=true;root.setAttribute("aria-label","Guia de voo para Osilon");
 arrow.setAttribute("aria-hidden","true");arrow.textContent="↑";copy.append(title,tip);root.append(arrow,copy);app.append(root);
 let previous=null,arrivedOnFoot=false;
 return {update({p,yaw,active=false,phase="",forestReady=false,alt=null,landingClear=null,menu=false,ready=true}){
  const next=course.next(p,forestReady);if(!next){root.hidden=true;return;}
  const heading=guideHeading(p,next.target,yaw),n=heading.distance,arrived=next.phase==="landing"&&n<72&&!active;
  if(arrived)arrivedOnFoot=true;
  root.hidden=!ready||menu||!active&&arrivedOnFoot;if(root.hidden)return;
  const range=n>=1000?(n/1000).toFixed(n>9000?0:1)+" km":Math.round(n)+" m";
  const label=next.label+" · "+range+(active&&Number.isFinite(alt)?" · "+Math.max(0,Math.round(alt))+" m altura":"");
  const nearCenter=n<=14;
  let text=!active?"Monte Drogon com R (ou MONTAR). Depois, Espaço para decolar.":next.detail;
  if(active&&next.phase==="landing"){
   if(phase==="landing"||phase==="braking")text="Pousando. Aguarde antes de desmontar.";
   else if(phase==="grounded")text="Pousou. Use R (ou SAIR) para desmontar.";
   else if(nearCenter&&landingClear)text="Clareira livre. Solte W e use R (ou POUSAR).";
   else if(nearCenter&&!landingClear)text="Centro ainda bloqueado. Mantenha altura e ajuste a posição.";
  }
  if(previous?.label!==label)title.textContent=label;
  if(previous?.text!==text)tip.textContent=text;
  arrow.style.transform="rotate("+Math.round(heading.angle)+"deg)";
  previous={phase:next.phase,label,text,alt:Number.isFinite(alt)?Math.round(alt):null};
 },snapshot:()=>previous,dispose:()=>root.remove()};
}
