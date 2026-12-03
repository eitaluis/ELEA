// Temporary region preview navigation; not world travel or a save-state transition.
export const PALANCAR="palancar", FOREST="du-weldenvarden-west";
const registry={
 [PALANCAR]:{id:PALANCAR,label:"Vale Palancar",shortLabel:"Vale Palancar",scene:"./regions/palancar/elea/scene.js?v=mist-rain-response-v14-20261202"},
 [FOREST]:{id:FOREST,label:"Du Weldenvarden",shortLabel:"Du Weldenvarden",scene:"./regions/east/du-weldenvarden-west/scene.js?v=rain-wet-terrain-v13-20261202"}
};
export function activeRegion(search=""){return registry[new URLSearchParams(search).get("region")===FOREST?FOREST:PALANCAR];}
export function otherRegion(id){return registry[id===FOREST?PALANCAR:FOREST];}
export function previewURL(href,id){if(!Object.hasOwn(registry,id))throw Error("Unknown region");const url=new URL(href);const publicPreview=url.searchParams.get("publicPreview")==="1";url.search="";url.hash="";if(publicPreview)url.searchParams.set("publicPreview","1");const original=new URL(href);if(original.searchParams.get("mode")==="solo")url.searchParams.set("mode","solo");for(const key of ["render","clouds","reflections","particles","gpu","wind","cycle","hour","weather"]){const v=original.searchParams.get(key);if(v!==null&&(key==="hour"?v.trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<24:({render:["classic","cinematic","direct"],clouds:["1","volume"],reflections:["1"],particles:["0"],gpu:["safe"],wind:["0"],cycle:["0"],weather:["clear","dynamic","mist","overcast","rain"]})[key].includes(v)))url.searchParams.set(key,v);}if(id===FOREST)url.searchParams.set("region",FOREST);return url.href;}
export function regionPreviewAllowed({online=false,interior=false,saphira=false,busy=false,ready=false}={}){return ready&&!online&&!interior&&!saphira&&!busy;}
