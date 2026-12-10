// Resolve or reject a bounded request; release a successfully decoded late resource.
export function withResourceDeadline(request,{ms=20000,label="resource",onLate=()=>{}}={}){
 let expired=false,timer;
 const result=Promise.resolve().then(request).then(value=>{if(expired){onLate(value);throw Error(label+": late resource discarded");}return value;});
 const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error(label+": timeout after "+ms+" ms"));},ms);});
 return Promise.race([result,deadline]).finally(()=>clearTimeout(timer));
}
