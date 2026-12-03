// Shared atmospheric preview. Deterministic continuous variation, no extra pass or asset.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function weatherAt(hour,mode="clear"){
 const a=((hour%24+24)%24)*Math.PI/12;
 const overcast=mode==="storm"?1:mode==="rain"?.96:mode==="overcast"?.88:mode==="mist"?.35:mode==="dynamic"?smooth((Math.sin(a-.9)+1)*.5):0;
 const mist=mode==="storm"?.54:mode==="rain"?.48:mode==="mist"?.85:mode==="overcast"?.24:mode==="dynamic"?.7*smooth((Math.cos(a-.7)+1)*.5):0;
 const rain=mode==="storm"?1:mode==="rain"?.86:mode==="dynamic"?smooth((overcast-.72)/.28)*.78:0;
 // In the repeating test cycle, recent rain leaves damp ground for several game hours.
 let wetness=mode==="storm"?.98:mode==="rain"?.85:0;
 if(mode==="dynamic"){let sum=0;for(let i=0;i<8;i++){const previous=smooth((Math.sin(a-.9-i*.12)+1)*.5);sum+=smooth((previous-.72)/.28)*Math.exp(-i*.24);}wetness=clamp(sum/3.1);}
 const storm=mode==="storm"?1:mode==="dynamic"?smooth((rain-.65)/.13):0;
 return {mode,overcast,mist,rain,wetness,storm,wind:1+overcast*.65,mood:storm>.5?"storm":rain>.12?"rain":mist>.55?"mist":overcast>.55?"overcast":"clear"};
}
// Single distant cloud illumination pulse. No repeated flashes or exposure pumping.
export function createStormClock({reducedMotion=false}={}){
 let until=7.5,age=Infinity,event=0,delay=0;
 function update(seconds,strength){
  if(!Number.isFinite(seconds)||seconds<0)seconds=0;
  if(!(strength>.4)){until=7.5;age=Infinity;delay=0;return {flash:0,stormEvent:event,thunderDelay:null,thunderDue:false};}
  const oldAge=age;age+=seconds;until-=seconds;
  let thunderDue=Number.isFinite(oldAge)&&oldAge<delay&&age>=delay;
  if(until<=0){event++;age=0;thunderDue=false;delay=3.2+(event*19%53)/10;until=24+(event*37%190)/10;}
  const pulse=smooth(age/.22)*(1-smooth((age-.22)/.90));
  return {flash:reducedMotion?0:clamp(strength)*.22*pulse,stormEvent:event,thunderDelay:Number.isFinite(age)?delay:null,thunderDue};
 }
 return {update};
}
export function createWorldWeather(search="",{safe=false,solo=false,reducedMotion=false}={}){
 const p=new URLSearchParams(search),requested=p.get("weather"),mode=!safe&&solo&&p.get("render")!=="classic"&&p.get("cycle")!=="0"&&["dynamic","overcast","mist","rain","storm"].includes(requested)?requested:"clear";
 const clock=createStormClock({reducedMotion});let state={...weatherAt(10.5,mode),flash:0,stormEvent:0,thunderDelay:null,thunderDue:false};
 return {update(hour,seconds=0){const base=weatherAt(hour,mode);state={...base,...clock.update(seconds,base.storm)};return state;},snapshot:()=>({...state})};
}
