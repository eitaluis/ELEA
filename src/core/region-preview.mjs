// Temporary region preview navigation; not world travel or a save-state transition.
export const PALANCAR="palancar", FOREST="du-weldenvarden-west";
const registry={
 [PALANCAR]:{id:PALANCAR,label:"Vale Palancar",shortLabel:"Vale Palancar",scene:"./regions/palancar/elea/scene.js?v=cinematic-water-atmosphere-v3-20261202"},
 [FOREST]:{id:FOREST,label:"Du Weldenvarden",shortLabel:"Du Weldenvarden",scene:"./regions/east/du-weldenvarden-west/scene.js?v=saphira-solo-forest-20261202"}
};
export function activeRegion(search=""){return registry[new URLSearchParams(search).get("region")===FOREST?FOREST:PALANCAR];}
export function otherRegion(id){return registry[id===FOREST?PALANCAR:FOREST];}
export function previewURL(href,id){if(!Object.hasOwn(registry,id))throw Error("Unknown region");const url=new URL(href);const publicPreview=url.searchParams.get("publicPreview")==="1";url.search="";url.hash="";if(publicPreview)url.searchParams.set("publicPreview","1");if(id===FOREST)url.searchParams.set("region",FOREST);return url.href;}
export function regionPreviewAllowed({online=false,interior=false,saphira=false,busy=false,ready=false}={}){return ready&&!online&&!interior&&!saphira&&!busy;}
