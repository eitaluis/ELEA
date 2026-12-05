// Temporary region preview navigation; not world travel or a save-state transition.
export const PALANCAR="palancar", FOREST="du-weldenvarden-west", EAST_LINK_QA="east-link-qa";
const registry={
 [EAST_LINK_QA]:{id:EAST_LINK_QA,label:"Palancar — Du Weldenvarden · QA",shortLabel:"Corredor leste",scene:"./regions/east/east-link-scene.mjs?v=therinsford-bridge-v1-20261204-village-lights-v1-20261204"},
 [PALANCAR]:{id:PALANCAR,label:"Vale Palancar",shortLabel:"Vale Palancar",scene:"./regions/palancar/elea/scene.js?v=therinsford-bridge-v1-20261204-village-lights-v1-20261204"},
 [FOREST]:{id:FOREST,label:"Du Weldenvarden",shortLabel:"Du Weldenvarden",scene:"./regions/east/du-weldenvarden-west/scene.js?v=forest-interior-qa-v1"}
};
export function activeRegion(search=""){const q=new URLSearchParams(search);if(q.get("publicPreview")==="1"&&q.get("eastLinkQA")==="1"&&q.get("interiorPreview")!=="1"&&q.get("saphiraPreview")!=="1"&&q.get("region")!==FOREST)return registry[EAST_LINK_QA];return registry[q.get("region")===FOREST?FOREST:PALANCAR];}
export function connectedRegionPreview(){return registry[EAST_LINK_QA];}
export function otherRegion(id){return registry[id===FOREST?PALANCAR:FOREST];}
export function previewURL(href,id){if(!Object.hasOwn(registry,id))throw Error("Unknown region");const url=new URL(href);const publicPreview=url.searchParams.get("publicPreview")==="1";url.search="";url.hash="";if(publicPreview)url.searchParams.set("publicPreview","1");const original=new URL(href);if(original.searchParams.get("mode")==="solo")url.searchParams.set("mode","solo");for(const key of ["render","clouds","reflections","particles","gpu","wind","cycle","hour","weather"]){const v=original.searchParams.get(key);if(v!==null&&(key==="hour"?v.trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<24:({render:["classic","cinematic","direct"],clouds:["1","volume"],reflections:["1"],particles:["0"],gpu:["safe"],wind:["0"],cycle:["0"],weather:["clear","dynamic","mist","overcast","rain","storm"]})[key].includes(v)))url.searchParams.set(key,v);}if(id===FOREST)url.searchParams.set("region",FOREST);if(id===EAST_LINK_QA){url.searchParams.set("publicPreview","1");url.searchParams.set("eastLinkQA","1");}return url.href;}
export function regionPreviewAllowed({online=false,interior=false,saphira=false,busy=false,ready=false}={}){return ready&&!online&&!interior&&!saphira&&!busy;}
