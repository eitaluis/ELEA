// Candidate clip timing measured from the exact V24 GLB. No rider attachment.
export function createV24Assist({side,sample,restore}){
 if(!["left","right"].includes(side)||typeof sample!=="function"||typeof restore!=="function")throw Error("Invalid V24 assist");
 let state="lowering",time=0,disposed=false;
 const report={ok:true,qaOnly:true,releaseAllowed:false,side,clipDuration:10,holdStart:3.2,holdEnd:6.8,contactType:"flat-ground clip QA; not a rider fit"};
 function dispose(){if(disposed)return;disposed=true;state="done";restore();}
 sample(0);
 return {report,active:()=>!disposed,raise(){if(disposed||state!=="held")return false;state="raising";time=6.8;sample(time);return true;},
 update(dt){if(disposed||state==="held")return;time=Math.min(state==="lowering"?3.2:10,time+Math.max(0,Math.min(.1,Number(dt)||0)));sample(time);if(state==="lowering"&&time>=3.2)state="held";else if(state==="raising"&&time>=10)dispose();},
 snapshot:()=>({state,side,time,report,qaOnly:true,releaseAllowed:false}),dispose};
}
