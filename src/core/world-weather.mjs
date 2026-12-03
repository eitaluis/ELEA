// Shared atmospheric preview. Deterministic continuous variation, no extra pass or asset.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function weatherAt(hour,mode="clear"){
 const a=((hour%24+24)%24)*Math.PI/12;
 const overcast=mode==="rain"?.96:mode==="overcast"?.88:mode==="mist"?.35:mode==="dynamic"?smooth((Math.sin(a-.9)+1)*.5):0;
 const mist=mode==="rain"?.48:mode==="mist"?.85:mode==="overcast"?.24:mode==="dynamic"?.7*smooth((Math.cos(a-.7)+1)*.5):0;
 const rain=mode==="rain"?.86:mode==="dynamic"?smooth((overcast-.72)/.28)*.78:0;
 // In the repeating test cycle, recent rain leaves damp ground for several game hours.
 let wetness=mode==="rain"?.85:0;
 if(mode==="dynamic"){let sum=0;for(let i=0;i<8;i++){const previous=smooth((Math.sin(a-.9-i*.12)+1)*.5);sum+=smooth((previous-.72)/.28)*Math.exp(-i*.24);}wetness=clamp(sum/3.1);}
 return {mode,overcast,mist,rain,wetness,wind:1+overcast*.65,mood:rain>.12?"rain":mist>.55?"mist":overcast>.55?"overcast":"clear"};
}
export function createWorldWeather(search="",{safe=false,solo=false}={}){
 const p=new URLSearchParams(search),requested=p.get("weather"),mode=!safe&&solo&&p.get("render")!=="classic"&&p.get("cycle")!=="0"&&["dynamic","overcast","mist","rain"].includes(requested)?requested:"clear";
 let state=weatherAt(10.5,mode);
 return {update(hour){state=weatherAt(hour,mode);return state;},snapshot:()=>({...state})};
}
