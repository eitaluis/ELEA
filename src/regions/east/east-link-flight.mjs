// QA-only route declaration for the shared guided-flight controller.
// This is not a mounted flight controller or an approved dragon model.
export function makeEastLinkFlight({link,heightAt,landingSite,forestOrigin,clearance=110}){
 if(!landingSite||!Number.isFinite(landingSite.x)||!Number.isFinite(landingSite.z)||landingSite.radius<20)return null;
 const x0=link.x1-160,z0=link.crossSection(x0).reduce((a,b)=>a+b,0)/2;
 const x1=forestOrigin[0]+landingSite.x,z1=forestOrigin[2]+landingSite.z;
 const startY=heightAt(x0,z0),endY=heightAt(x1,z1),playerY=heightAt(x1+8,z1);
 if(![startY,endY,playerY].every(Number.isFinite))return null;
 let top=Math.max(startY,endY);
 for(let i=0;i<=128;i++){
  const t=i/128,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=heightAt(x,z);
  if(!Number.isFinite(y))return null;top=Math.max(top,y);
 }
 const altitude=top+clearance;
 return {id:"east-link-guided-flight",label:"Voo técnico · chegada à floresta (proxy)",technical:true,points:[[x0,startY,z0],[x0,altitude,z0],[x1,altitude,z1],[x1,endY,z1]],landing:[x1+8,playerY,z1],companionLanding:[x1,endY,z1],completionNotice:"Travessia aérea técnica concluída · clareira da floresta",clearance};
}
