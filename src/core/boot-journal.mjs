// Local checkpoints only: no telemetry transfer or crash/physical memory inference.
const KEY="elea.bootJournal.v1";
export function createBootJournal({storage,now=()=>Date.now(),region="unknown"}={}){
 let history=[];
 try{const value=JSON.parse(storage?.getItem(KEY)||"[]");if(Array.isArray(value))history=value.slice(-3);}catch{}
 const current={region,revision:"mobile-responsiveness-v16",startedAt:now(),stage:"boot",updatedAt:now(),detail:null,closed:false};
 const previous=history.slice();
 function mark(stage,detail=null){Object.assign(current,{stage,detail,updatedAt:now()});try{storage?.setItem(KEY,JSON.stringify([...history,current]));}catch{}}
 function close(){current.closed=true;mark(current.stage,current.detail);}
 mark("boot");
 return {mark,close,snapshot:()=>({previous:previous.map(v=>({...v})),current:{...current}})};
}
let storage;try{storage=globalThis.localStorage;}catch{}
export const bootJournal=createBootJournal({storage,region:typeof location==="undefined"?"test":new URLSearchParams(location.search).get("region")==="du-weldenvarden-west"?"du-weldenvarden-west":"palancar"});
if(typeof window!=="undefined")window.addEventListener("pagehide",()=>bootJournal.close());

// Avoid automatically rebuilding a heavy world after an interrupted mobile entry.
// This is evidence of an incomplete session, not proof of an OS/GPU crash.
export function interruptedEntry(previous,now=Date.now()){
 const last=previous?.at(-1);
 if(!last||last.closed||!Number.isFinite(last.updatedAt)||now-last.updatedAt<0||now-last.updatedAt>15*60*1000)return null;
 return /^(enter-world|native-saphira|first-frame-render|import-runtime|webgl-attempt|locality-build|locality-progress|player-models|npc-models|environment-hdr|render-setup|render-sky|render-effects|entry-|first-playable-frame|webgl-context-lost|frame-error)/.test(last.stage)?last:null;
}
