// Shared time; 24 real minutes per 24 game hours. A fixed hour is solo QA only.
export const DAY_SECONDS=1440;
export const wrapHour=h=>((h%24)+24)%24;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function daylightAt(hour){
 const a=(wrapHour(hour)-6)*Math.PI/12,alt=Math.sin(a);
 return {hour:wrapHour(hour),sun:[Math.cos(a),alt*.87,-alt*.493],moon:[-Math.cos(a),-alt*.87,alt*.493],daylight:smooth(-.12,.23,alt),sunlight:smooth(-.015,.22,alt),night:1-smooth(-.27,-.035,alt),twilight:(1-smooth(.03,.38,Math.abs(alt)))};
}
export function createWorldTime(search="",storage=null){
 const p=new URLSearchParams(search),raw=p.get("hour"),fixed=raw!==null&&raw.trim()!==""&&Number.isFinite(Number(raw))&&Number(raw)>=0&&Number(raw)<24?Number(raw):null;
 let saved=null;try{const s=storage?.getItem("elea-world-hour-v1");if(s!==null&&s!==undefined&&Number.isFinite(Number(s)))saved=wrapHour(Number(s));}catch{}
 let hour=fixed??saved??10.5,networkMs=null,saveElapsed=0;
 function persist(){if(fixed!==null||networkMs!==null)return;try{storage?.setItem("elea-world-hour-v1",String(hour));}catch{}}
 function update(seconds,online=false){if(!Number.isFinite(seconds)||seconds<0)return daylightAt(hour);if(online&&networkMs!==null){networkMs+=seconds*1000;hour=wrapHour(networkMs/1000/DAY_SECONDS*24);}else if(fixed===null){hour=wrapHour(hour+seconds/DAY_SECONDS*24);saveElapsed+=seconds;if(saveElapsed>=10){persist();saveElapsed=0;}}return daylightAt(hour);}
 function sync(ms){if(Number.isFinite(ms)&&ms>0){networkMs=ms;hour=wrapHour(ms/1000/DAY_SECONDS*24);}}
 function snapshot(){return {...daylightAt(hour),fixed:fixed!==null&&networkMs===null,source:networkMs!==null?"server-worldTime":fixed!==null?"solo-fixed-preview":"solo-playtime",daySeconds:DAY_SECONDS};}
 return {update,sync,persist,snapshot};
}
