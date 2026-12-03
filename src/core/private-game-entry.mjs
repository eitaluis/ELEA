// Public Pages never redirects to the private host.
export const PRIVATE_ORIGIN="https://elea-private-pilot-uom8.onrender.com";
export function isPagesSolo(href){const u=new URL(href);return u.origin==="https://eitaluis.github.io"&&/^\/ELEA(?:\/|$)/i.test(u.pathname);}
export function publicSoloPreview(href){const u=new URL(href);return isPagesSolo(href)||u.searchParams.get("publicPreview")==="1";}
// Last-line guard: a stale/misconfigured lobby must never create an online session from a solo URL.
export function entryChoice(href,choice){return publicSoloPreview(href)||privateSoloRequested(href)?{...choice,character:"eragon",online:false}:choice;}
export function privateGameRedirect(href){return null;}
// Normal Pages gameplay uses the same invite-protected asset as Render. Explicit QA remains independent.
export function publicSaphiraRequested(href){const u=new URL(href);return u.origin==="https://eitaluis.github.io"&&/^\/ELEA(?:\/|$)/i.test(u.pathname)&&!["publicPreview","interiorPreview","saphiraPreview"].some(k=>u.searchParams.get(k)==="1");}
export function privateGameExpected(href){
 const u=new URL(href);return !publicSoloPreview(href)&&u.origin===PRIVATE_ORIGIN&&!["interiorPreview","saphiraPreview"].some(k=>u.searchParams.get(k)==="1");
}
export function privateSoloRequested(href){const u=new URL(href);return privateGameExpected(href)&&u.searchParams.get("mode")==="solo";}
export function companionAccess({eastPreview=false,interiorPreview=false,saphiraLocalQA=false,serverStatus=null,publicSolo=false,privateSolo=false,publicSaphira=false}={}){
 const ready=!publicSolo&&!interiorPreview&&!saphiraLocalQA&&serverStatus?.protocol===1;
 const pagesReady=publicSolo&&publicSaphira&&!interiorPreview&&!saphiraLocalQA&&serverStatus?.protocol===1;
 return {online:!!ready&&!eastPreview&&!privateSolo,privateSaphira:!!(ready||pagesReady)&&serverStatus?.privateSaphira===true};
}
