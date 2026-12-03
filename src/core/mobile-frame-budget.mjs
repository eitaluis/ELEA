// One shared streaming allocation per interval, independent of vegetation category.
export function createStreamingBudget(interval=.35){
 let elapsed=interval,available=false;
 return {begin(dt){elapsed+=Math.max(0,Number(dt)||0);available=elapsed>=interval;},take(){if(!available)return false;available=false;elapsed=0;return true;}};
}
export function frameCheckpoint(frame){return frame<=20||frame%15===0&&frame<=120||frame%120===0;}
