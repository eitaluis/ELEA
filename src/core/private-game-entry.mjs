// Normal gameplay uses the existing private server; explicit QA/public previews remain separate.
export const PRIVATE_ORIGIN="https://elea-private-pilot-uom8.onrender.com";
export function privateGameRedirect(href){
 const u=new URL(href);
 if(u.origin!=="https://eitaluis.github.io"||!/^\/ELEA(?:\/|$)/i.test(u.pathname))return null;
 if(["publicPreview","interiorPreview","saphiraPreview"].some(k=>u.searchParams.get(k)==="1"))return null;
 const target=new URL("/",PRIVATE_ORIGIN);target.search=u.search;target.hash=u.hash;return target.href;
}
export function privateGameExpected(href){
 const u=new URL(href);return u.origin===PRIVATE_ORIGIN&&!["interiorPreview","saphiraPreview"].some(k=>u.searchParams.get(k)==="1");
}
export function companionAccess({eastPreview=false,interiorPreview=false,saphiraLocalQA=false,serverStatus=null}={}){
 const ready=!interiorPreview&&!saphiraLocalQA&&serverStatus?.protocol===1;
 return {online:!!ready&&!eastPreview,privateSaphira:!!ready&&serverStatus.privateSaphira===true};
}
