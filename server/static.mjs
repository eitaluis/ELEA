import {createReadStream} from "node:fs";
import {stat,realpath} from "node:fs/promises";
import {resolve,sep,extname} from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".glb":"model/gltf-binary",".gltf":"model/gltf+json",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".ogg":"audio/ogg",".mp3":"audio/mpeg",".wav":"audio/wav",".hdr":"application/octet-stream",".bin":"application/octet-stream",".ktx2":"image/ktx2",".wasm":"application/wasm",".woff2":"font/woff2"};
export async function serveStatic(req,res){
  if(!["GET","HEAD"].includes(req.method))return false;
  let path;try{path=decodeURIComponent(new URL(req.url,"http://local").pathname);}catch{return false;}
  if(path==="/")path="/index.html";
  if(path.includes("\\")||path.split("/").some(x=>x.startsWith("."))||!(path==="/index.html"||path==="/diagnostic.html"||/^\/(src|css|assets|data)\//.test(path)))return false;
  try{
    const file=await realpath(resolve(root,"."+path)),base=await realpath(root);
    if(!file.startsWith(base+sep)||!mime[extname(file).toLowerCase()])return false;
    const meta=await stat(file);if(!meta.isFile())return false;
    res.writeHead(200,{"Content-Type":mime[extname(file).toLowerCase()],"Content-Length":meta.size,"Cache-Control":(path==="/index.html"||path==="/diagnostic.html")?"no-store":"public, max-age=300","X-Content-Type-Options":"nosniff"});
    if(req.method==="HEAD"){res.end();return true;}
    const stream=createReadStream(file);stream.on("error",()=>res.destroy());res.on("close",()=>stream.destroy());stream.pipe(res);return true;
  }catch{return false;}
}
