// Shared atmospheric preview. Deterministic continuous variation, no extra pass or asset.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function weatherAt(hour,mode="clear"){
 const a=((hour%24+24)%24)*Math.PI/12;
 const overcast=mode==="overcast"?.88:mode==="mist"?.35:mode==="dynamic"?smooth((Math.sin(a-.9)+1)*.5):0;
 const mist=mode==="mist"?.85:mode==="overcast"?.24:mode==="dynamic"?.7*smooth((Math.cos(a-.7)+1)*.5):0;
 return {mode,overcast,mist,wind:1+overcast*.65,mood:mist>.55?"mist":overcast>.55?"overcast":"clear"};
}
export function createWorldWeather(search="",{safe=false,solo=false}={}){
 const p=new URLSearchParams(search),requested=p.get("weather"),mode=!safe&&solo&&p.get("render")!=="classic"&&p.get("cycle")!=="0"&&["dynamic","overcast","mist"].includes(requested)?requested:"clear";
 let state=weatherAt(10.5,mode);
 return {update(hour){state=weatherAt(hour,mode);return state;},snapshot:()=>({...state})};
}
