// Exact V7 Mount_Assist inspection. This is NOT a climbing or rider-contact controller.
export const BLACK_DRAGON_ASSIST_QA=Object.freeze({duration:2.5,seatStart:3.6411603,seatEnd:3.108492,maxRadius:15.04321,releaseAllowed:false});
export function createBlackDragonAssistQA({sample,restore}){
 if(typeof sample!=="function"||typeof restore!=="function")throw Error("Invalid Black Dragon assist adapter");
 let state="lowering",time=0,disposed=false;
 const report={ok:true,qaOnly:true,releaseAllowed:false,side:"symmetric",clip:"Mount_Assist",...BLACK_DRAGON_ASSIST_QA};
 function dispose(){if(disposed)return;disposed=true;state="done";restore();}
 sample(0);
 return {report,active:()=>!disposed,raise(){if(disposed||state!=="held")return false;state="raising";return true;},
 update(dt){if(disposed||state==="held")return;const delta=Math.max(0,Math.min(.20,Number(dt)||0));time=Math.max(0,Math.min(BLACK_DRAGON_ASSIST_QA.duration,time+(state==="lowering"?delta:-delta)));sample(time);if(state==="lowering"&&time>=BLACK_DRAGON_ASSIST_QA.duration)state="held";else if(state==="raising"&&time<=0)dispose();},
 snapshot:()=>({state,time,report,qaOnly:true,releaseAllowed:false}),dispose};
}
