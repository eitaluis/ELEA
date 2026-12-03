// Technical blockout, not canonical surveyed distances or finished design.
export const SOUTH=Object.freeze({previousEnd:18000,end:36000,approachZ:26350,bridgeStart:26680,bridgeEnd:26740,villageZ:26920,utgardX:-1050,utgardZ:31400,passZ:33200,exitZ:35500});
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
export function southernRoad(z,base,river){
 if(z<=SOUTH.previousEnd)return base;
 const blend=smooth(24500,26200,z),cross=smooth(SOUTH.bridgeStart,SOUTH.bridgeEnd,z);
 return base*(1-blend)+(river+30-60*cross)*blend;
}
export function utgardRelief(x,z,road,river){
 if(z<=SOUTH.previousEnd)return 0;
 const dx=(x-SOUTH.utgardX)/1050,dz=(z-SOUTH.utgardZ)/1900;
 const radial=Math.hypot(dx,dz),ridge=Math.pow(1-smooth(.04,1.18,radial),1.25);
 const ravine=1-.22*Math.pow(Math.abs(Math.sin(x*.025+z*.013)),5);
 const roadClear=smooth(65,310,Math.min(Math.abs(x-road),Math.abs(x-river)));
 return 1700*ridge*ravine*roadClear;
}
export function bridgeSpan(z){return z>=SOUTH.bridgeStart&&z<=SOUTH.bridgeEnd;}
export function roadGrade(z){return -.9+1.4*Math.sin(z*.002);}
export function bridgeDeck(x,z,terrain,road){
 if(!bridgeSpan(z)||Math.abs(x-road)>3.15)return terrain;
 return Math.max(terrain,roadGrade(z)+.10);
}
export function inTherinsfordReserve(x,z,river){return z>=26745&&z<=27160&&x<river-12&&x>river-180;}
export function southDestinations(roadX,riverX,heightAt){return [
 {key:10,id:"therinsford-approach",label:"Therinsford · ponte sobre o Anora (em construção)",x:roadX(SOUTH.bridgeStart-6),z:SOUTH.bridgeStart-6,yaw:Math.PI},
 {key:11,id:"therinsford-site",label:"Therinsford · entre as casas (em construção)",x:roadX(26856)-60,z:26856,yaw:-Math.PI/2},
 {key:12,id:"utgard-base",label:"Utgard · base leste (blockout)",x:roadX(SOUTH.utgardZ),z:SOUTH.utgardZ,yaw:Math.PI},
 {key:13,id:"palancar-south-pass",label:"Passagem sul · trecho de estrada (em construção)",x:roadX(SOUTH.passZ),z:SOUTH.passZ,yaw:Math.PI},
 {key:14,id:"palancar-exit",label:"Saída sul · trecho de estrada próximo às planícies",x:roadX(SOUTH.exitZ),z:SOUTH.exitZ,yaw:Math.PI},
 {key:15,id:"garrow-woodland",label:"Bosques de Garrow · margem do Anora",x:roadX(16420),z:16420,yaw:Math.PI/2},
 {key:16,id:"therinsford-woodland",label:"Bosques ao sul de Therinsford (teste)",x:roadX(27840),z:27840,yaw:Math.PI},
 {key:17,id:"southern-woodland",label:"Bosques da passagem sul (teste)",x:roadX(34380),z:34380,yaw:Math.PI},
 {key:18,id:"therinsford-square",label:"Therinsford · centro da vila (em construção)",x:roadX(26915)-60,z:26915,yaw:Math.PI/2}
 ].map(d=>({...d,position:[d.x,heightAt(d.x,d.z),d.z],technical:true}));}
