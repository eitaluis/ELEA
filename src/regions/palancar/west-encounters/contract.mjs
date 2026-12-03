// Shared non-visual contract for opt-in encounter packs.
// The caller must supply real server authorization; client flags alone are not access control.
import {insideWest,segmentInside} from "./layout.mjs";
import {LOCAL_REVIEW_SPECIES} from "./local-review-format.mjs?v=local-review-v08";
export function prepareEncounterRoster({pack,layout,authorization,verifiedSpecies}={}){
 if(!authorization?.privateSession||authorization.authorizedByServer!==true||pack?.enabled!==true||pack?.status!=="READY"||layout?.validated!==true||!Array.isArray(pack.species)||!(verifiedSpecies instanceof Set))return [];
 return buildRoster(pack.species.map((s,i)=>({...s,group:s.group||i+1})).filter(s=>s.candidate?.visualApproved&&s.candidate.rightsCleared&&s.candidate.binaryVerified),layout,verifiedSpecies,false);
}
// Separate personal file review. Does not claim rights clearance or server authorization.
export function prepareLocalReviewRoster({layout,verifiedSpecies,localOnly}={}){
 if(localOnly!==true||layout?.validated!==true||!(verifiedSpecies instanceof Set))return [];
 return buildRoster(LOCAL_REVIEW_SPECIES,layout,verifiedSpecies,true);
}
function buildRoster(species,layout,verifiedSpecies,reviewOnly){
 const out=[],seen=new Set();
 for(const [i,s] of species.entries()){
  if(!verifiedSpecies.has(s.id))continue;
  const slots=layout.slots.filter(p=>p.group===(s.group||i+1));
  if(slots.length!==s.count)continue;
  for(const slot of slots){
   if(seen.has(slot.id)||!insideWest(slot.home,10)||!slot.route.every((n,j)=>segmentInside(n.position,slot.route[(j+1)%slot.route.length].position)))continue;
   seen.add(slot.id);
   out.push({id:slot.id,kind:"encounter",species:s.id,displayName:s.name,visualKey:"encounter:"+s.id,zone:layout.zone.id,
    route:slot.route,territory:slot.territory,radius:.25,heightM:s.heightM,temperament:s.temperament,speed:s.speed,shortFlight:s.shortFlight===true,facingYaw:s.facingYaw,clipMap:s.clips,
    capabilities:{captureSupported:true,captureEnabled:false,powersEnabled:false,commandsEnabled:false,edible:false},
    persistentIdentity:slot.id,ownership:{ownerId:null,state:"wild"},...(reviewOnly?{reviewOnly:true}:{})});
  }
 }
 return out;
}
// Future capture is a server-side transaction. These are reservations only;
// no item, inventory mutation, battle or capture operation is implemented.
export function canAttemptCapture(){return false;}
