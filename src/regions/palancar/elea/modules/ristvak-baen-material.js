// Approved Medieval Blocks 03; proximity load, bounded transfer, diagnostic fallback.
import {metadata,choose,bounded} from "./polyhaven.js?v=palancar-topology-cache-v1-20261202";
export function createRistvakMaterialStream(T,renderer,apply){
 const status={state:renderer?"idle":"not-requested-no-renderer",source:"medieval_blocks_03",bytes:null};let epoch=0,active=false,closed=false,owned=[];
 function release(){epoch++;apply({});for(const t of owned)t.dispose();owned=[];status.bytes=null;}
 async function load(g){const textures=[];try{
 const d=await metadata("medieval_blocks_03");if(g!==epoch||closed)return;
 let diff;try{diff=choose(d,"diffuse","1k",["jpg","png"]);}catch{diff=choose(d,"diff","1k",["jpg","png"]);}
 const channels=[["map",diff],["normalMap",choose(d,"nor_gl","1k",["jpg","png"])],["roughnessMap",choose(d,"rough","1k",["jpg","png"])]],bytes=channels.reduce((n,[,f])=>n+Number(f.size),0);
 if(!Number.isFinite(bytes)||bytes>4194304||channels.some(([,f])=>!Number.isFinite(Number(f.size))||Number(f.size)<=0))throw Error("Invalid 1K transfer budget");
 const maps={};for(const [k,f] of channels){if(g!==epoch||closed)throw Error("cancelled");let late=false,t;try{t=await bounded(new T.TextureLoader().loadAsync(f.url).then(v=>{if(late||g!==epoch||closed){v.dispose();throw Error("cancelled");}return v;}));}catch(e){late=true;throw e;}textures.push(t);if(t.image?.width!==1024||t.image?.height!==1024)throw Error("Invalid dimensions");t.colorSpace=k==="map"?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy?.()||1);t.needsUpdate=true;maps[k]=t;}
 if(g!==epoch||closed)throw Error("cancelled");owned=textures;status.bytes=bytes;status.files=Object.fromEntries(channels.map(([k,f])=>[k,{url:f.url,size:f.size,md5:f.md5??null}]));status.state="loaded-awaiting-visual-qa";apply(maps);
 }catch(e){for(const t of textures)t.dispose();if(g===epoch&&!closed){status.state="fallback";status.error=String(e.message||e);}}}
 return {status,update(d){if(!renderer||closed)return;if(!active&&d<1200){active=true;status.state="loading";delete status.error;void load(++epoch);}else if(active&&d>1500){active=false;release();status.state="unloaded";}},dispose(){closed=true;release();status.state="disposed";}};
}
