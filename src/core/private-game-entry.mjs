// Public Pages never redirects to the private host.
export const PRIVATE_ORIGIN="https://elea-private-pilot-uom8.onrender.com";
export function isPagesSolo(href){const u=new URL(href);return u.origin==="https://eitaluis.github.io"&&/^\/ELEA(?:\/|$)/i.test(u.pathname);}
export function publicSoloPreview(href){const u=new URL(href);return isPagesSolo(href)||u.searchParams.get("publicPreview")==="1";}
// Last-line guard: a stale/misconfigured lobby must never create an online session from a solo URL.
export function entryChoice(href,choice){if(publicSoloPreview(href))return {...choice,character:"eragon",online:false,invite:""};return privateSoloRequested(href)?{...choice,character:"eragon",online:false}:choice;}
export function privateGameRedirect(href){return null;}
// Public gameplay never requests an invite-protected asset. Retain the compatibility export for tests/diagnostics.
export function publicSaphiraRequested(){return false;}
export function privateGameExpected(href){
 const u=new URL(href);return !publicSoloPreview(href)&&u.origin===PRIVATE_ORIGIN&&!["interiorPreview","saphiraPreview"].some(k=>u.searchParams.get(k)==="1");
}
export function privateSoloRequested(href){const u=new URL(href);return privateGameExpected(href)&&u.searchParams.get("mode")==="solo";}
// Joint terrain is QA only; it grants neither asset access nor network admission.
function privateExpeditionEligible(href,q){
 return privateSoloRequested(href)&&q.get("region")!=="du-weldenvarden-west"&&q.get("saphira")!=="V24"&&
   !["eastLinkQA","mountAssistQA","mountSequenceQA","motionQA"].some(key=>q.get(key)==="1");
}
export function privateIntegratedFlightRequested(href){
 const q=new URL(href).searchParams;
 return privateExpeditionEligible(href,q)&&q.get("flightPilot")==="1";
}
export function privateEastMountedRequested(href){
 const q=new URL(href).searchParams;
 return privateExpeditionEligible(href,q)&&(q.get("eastMountedQA")==="1"||q.get("flightPilot")==="1");
}
export function companionAccess({eastPreview=false,interiorPreview=false,saphiraLocalQA=false,serverStatus=null,publicSolo=false,privateSolo=false}={}){
 const ready=!publicSolo&&!interiorPreview&&!saphiraLocalQA&&serverStatus?.protocol===1;
 const regionalOnline=!eastPreview||serverStatus?.multiplayerRegions?.includes("du-weldenvarden-west")===true;
 return {online:!!ready&&regionalOnline&&!privateSolo,privateSaphira:!!ready&&serverStatus?.privateSaphira===true};
}

// Explicit link: the public origin remains invite-free and never redirects.
export function privateSoloEntryURL(href,variant){
 const u=new URL(href);if(!isPagesSolo(href)||["interiorPreview","saphiraPreview","eastLinkQA"].some(k=>u.searchParams.get(k)==="1"))return null;
 const target=new URL("/",PRIVATE_ORIGIN);target.searchParams.set("mode","solo");
 if(u.searchParams.get("region")==="du-weldenvarden-west")target.searchParams.set("region","du-weldenvarden-west");
 if(variant==="V24")target.searchParams.set("saphira","V24");
 return target.href;
}

// Explicit private solo QA action choice; the V24 visual itself may be the authorized server default.
export function privateV24Requested(href){return privateSoloRequested(href)&&new URL(href).searchParams.get("saphira")==="V24";}

// Both normal private entry paths can start an authorized solo Eragon session.
// Never infer authorization from this predicate; the native loader still requires verified private bytes.
export function privateV6SoloPilot(href,choice){
 const u=new URL(href);
 return privateGameExpected(href)&&u.searchParams.get("eastLinkQA")!=="1"&&u.searchParams.get("saphira")!=="V24"&&choice?.character==="eragon"&&choice.online===false;
}


// Refresh the version at the actual entry, not only at world boot. Retry once
// on a deployment conflict, never on authorization, malformed bytes or network errors.
export async function loadCurrentPrivateSaphira({probe,load,explicitVersion=null,onVersion=()=>{}}){
 for(let attempt=0;attempt<2;attempt++){
  const status=await probe();
  if(status?.protocol!==1||status.privateSaphira!==true||typeof status.saphiraVersion!=="string"||!status.saphiraVersion)throw Error("Servidor privado de Saphira indisponível. Tente entrar novamente.");
  const version=explicitVersion||status.saphiraVersion;
  onVersion(version);
  try{return await load(version);}
  catch(error){if(error?.status!==409||attempt!==0)throw error;}
 }
}
