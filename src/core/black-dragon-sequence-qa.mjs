// Experimental continuity rehearsal using the measured V7 assist pose.
 // Not a verified contact rig. Do not enable for regular/online sessions.
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export const CLIMB_QA_ROWS=Object.freeze([
[1.59,0.91,-0.95,[1.18909,1.525,-0.75],[1.15404,1.525,-1.15],[1.58898,0.092,-0.76937],[1.58898,0.092,-1.13063]],
[1.59,1.10917,-0.95,[1.15789,1.725,-0.75],[1.19028,1.725,-1.15],[1.07835,0.475,-0.75],[1.16878,0.475,-1.15]],
[1.59,1.30833,-1.05,[1.1397,1.925,-0.85],[1.1922,1.925,-1.25],[1.21525,0.625,-0.85],[1.23156,0.675,-1.3]],
[1.59,1.5075,-0.95,[1.12317,2.025,-0.85],[1.19875,2.125,-1.15],[1.17017,0.825,-0.75],[1.13782,0.825,-1.15]],
[1.53,1.70667,-0.95,[1.07712,2.275,-0.85],[1.20936,2.325,-1.1],[1.10521,1.025,-0.75],[1.00858,1.125,-1.05]],
[1.53,1.90583,-1.05,[1.07866,2.475,-0.9],[1.17465,2.525,-1.25],[1.14589,1.225,-0.85],[1.03593,1.275,-1.15]],
[1.47,2.105,-1.05,[1.01507,2.675,-0.9],[1.02593,2.725,-1.25],[1.19132,1.425,-0.85],[1.01771,1.425,-1.25]],
[1.47,2.30417,-1.05,[0.9836,2.725,-0.9],[0.98304,2.775,-1.2],[1.18474,1.675,-0.8],[1.05572,1.625,-1.3]],
[1.41,2.50333,-1.15,[1.00975,3.175,-1.0],[0.95947,3.125,-1.3],[1.16864,1.875,-0.9],[1.12317,1.775,-1.4]],
[1.47,2.7025,-0.95,[1.06969,3.325,-0.75],[1.07061,3.275,-1.15],[1.04234,2.025,-0.75],[1.19341,2.025,-1.15]],
[1.53,2.90167,-0.95,[1.1109,3.525,-0.75],[1.10319,3.525,-1.15],[1.0874,2.225,-0.85],[1.20833,2.225,-1.15]],
[1.53,3.10083,-0.95,[1.121,3.675,-0.75],[1.09649,3.725,-1.15],[1.01425,2.475,-0.8],[1.1981,2.475,-1.15]],
[1.53,3.3,-0.95,[1.15414,3.825,-0.65],[1.07312,3.875,-1.15],[0.99021,2.675,-0.85],[1.12076,2.625,-1.15]]
]);
export function climbQASample(progress){
 const n=CLIMB_QA_ROWS.length-1,x=clamp(progress)*n,i=Math.min(n-1,Math.floor(x)),u=ease(x-i),a=CLIMB_QA_ROWS[i],b=CLIMB_QA_ROWS[i+1],mix=(x,y)=>x+(y-x)*u;
 return {hips:a.slice(0,3).map((v,k)=>mix(v,b[k])),contacts:a.slice(3).map((v,k)=>v.map((q,j)=>mix(q,b[k+3][j])))};
}
export const SEQUENCE_QA_STAGES=Object.freeze([["approaching",1.0],["lowering",2.5],["gripping",.9],["climbing",3.8],["settling",1.2],["rising",2.5]]);
export function createSequenceRehearsal({direction,apply,safe=()=>true,finish=()=>{}}){
 const stages=direction==="down"?[...SEQUENCE_QA_STAGES].reverse():SEQUENCE_QA_STAGES;
 if(!["up","down"].includes(direction)||typeof apply!=="function")throw Error("Invalid sequence");
 let i=0,t=0,done=false;
 return {update(dt){if(done)return "done";if(!safe())return "abort";let remaining=Math.max(0,Math.min(.2,Number(dt)||0));
  while(i<stages.length){const [name,duration]=stages[i],advance=Math.min(remaining,duration-t);t+=advance;remaining-=advance;const p=ease(t/duration),u=direction==="down"?1-p:p;
   if(!apply(name,u))return "abort";if(t<duration-1e-8)return "pending";i++;t=0;if(remaining<=1e-8&&i<stages.length)return "pending";
  }done=true;finish();return "done";},snapshot:()=>({phase:done?"done":stages[i][0],direction,progress:done?1:Math.min(1,t/stages[i][1]),qaOnly:true,releaseAllowed:false})};
}

// Camera targets for the opt-in V7 rehearsal; adjacent stages share endpoints.
// The ground-flight camera's distance is passed in to avoid a second calibration.
const QA_CAMERA_RAIL=Object.freeze({
 approaching:[10,10],lowering:[10,10],gripping:[10,10],climbing:[10,14],
 settling:[14,14],rising:[14,null]
});
export function sequenceQACamera(sequence,groundedDistance=30){
 const {phase,direction,progress}=sequence||{};
 if(direction!=="up"&&direction!=="down")return null;
 if(!Object.hasOwn(QA_CAMERA_RAIL,phase))return null;
 const t=ease(Number.isFinite(progress)?progress:0),u=direction==="down"?1-t:t;
 const [start,end]=QA_CAMERA_RAIL[phase],limit=Math.max(14,Number.isFinite(groundedDistance)?groundedDistance:30);
 return {distance:start+((end??limit)-start)*u,yawOffset:phase==="rising"?Math.PI*.5*u:0};
}
