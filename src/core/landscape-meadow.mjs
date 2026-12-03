// Previously approved meadow asset. Both Palancar and forest use this source.
export const MEADOW_GROUND_BASE="https://tevy.dev/materials/meadow-ground/v1/";
export function meadowResolution(lowMemory){return lowMemory?"1k":"2k";}
export async function loadMeadowAlbedo(T,renderer,lowMemory){
 if(!renderer)return null;
 const {KTX2Loader}=await import("three/addons/loaders/KTX2Loader.js");
 const loader=new KTX2Loader().setTranscoderPath("https://unpkg.com/three@0.160.0/examples/jsm/libs/basis/").setWorkerLimit(1).detectSupport(renderer);
 let expired=false,timer;
 try{
  const pending=loader.loadAsync(MEADOW_GROUND_BASE+"color-"+meadowResolution(lowMemory)+".ktx2").then(t=>{if(expired){t.dispose();throw Error("Late meadow albedo");}return t;});
  const map=await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Meadow albedo timeout")),24000);})]);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1,1);map.anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||4);map.needsUpdate=true;
  return {map,color:new T.Color(0xffffff)};
 }finally{expired=true;clearTimeout(timer);loader.dispose();}
}
