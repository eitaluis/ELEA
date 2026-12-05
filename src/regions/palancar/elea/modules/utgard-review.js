import {createRistvakTraversal} from "./ristvak-traversal.js?v=ristvak-upper-qa-v2-20261202";
import {sampleLandingFootprint,sampleFootRoute} from "./ristvak-access-survey.js?v=ristvak-access-survey-v1-20261202";
// Approved exterior; interior and landing remain locked.
import {createRistvakModel,buildRistvakGeometry,auditRistvakStairs,proposeRistvakStairAlignment} from "./ristvak-baen-model.js?v=ristvak-interior-v1-20261202";
import {createRistvakMaterialStream} from "./ristvak-baen-material.js?v=ristvak-upper-qa-v2-20261202";
export const UTGARD_REVIEW=Object.freeze({"x":-1144,"z":31208,"width":9,"shaftHeight":18,"spireHeight":8});
const SITES=Object.freeze([{"key":22,"id":"utgard-north-view","label":"Utgard · vista de Ristvak’baen","x":-108.52469080265188,"z":29700},{"key":23,"id":"palancar-south-trail","label":"Passagem sul · trilha do Anora (teste)","x":-83.70006635201226,"z":33800},{"key":24,"id":"palancar-south-rise","label":"Passagem sul · elevação da trilha (blockout)","x":-126.93351743944885,"z":34800}]);
export function surveyUtgard(heightAt,bounds){
 const b=UTGARD_REVIEW,h=b.width/2,values=[];
 if(typeof heightAt!=="function"||!Array.isArray(bounds)||bounds.length!==4||b.x-h<bounds[0]||b.x+h>bounds[2]||b.z-h<bounds[1]||b.z+h>bounds[3])return null;
 for(let dx=-h;dx<=h;dx+=.25)for(let dz=-h;dz<=h;dz+=.25)values.push(heightAt(b.x+dx,b.z+dz));
 if(values.some(y=>!Number.isFinite(y)))return null;
 const min=Math.min(...values),max=Math.max(...values);
 if(max<1000||max-min>5)return null;
 return {...b,base:min-.3,deck:max+.2,relief:max-min,top:max+.2+b.shaftHeight+b.spireHeight};
}
export function utgardReviewDestinations(heightAt,bounds,survey){
 if(!Array.isArray(bounds)||bounds.length!==4)return [];
 const sites=[...SITES,...(survey?[{key:25,id:"ristvak-summit-entrance",label:"Ristvak’baen · entrada exterior no cume (teste)",x:survey.x-5.5,z:survey.z+5.5,keepCompanion:true,soloOnly:true}]:[])];
 return sites.filter(s=>s.key!==22||survey).flatMap(s=>{
  const {x,z}=s,y=heightAt(x,z);if(x<bounds[0]+1||x>bounds[2]-1||z<bounds[1]+1||z>bounds[3]-1||!Number.isFinite(y))return [];
  for(const dx of [-1,1])for(const dz of [-1,1]){const yy=heightAt(x+dx,z+dz);if(!Number.isFinite(yy)||Math.abs(yy-y)>1.5)return [];}
  if(s.key===25){for(const dx of [-1,0,1])for(const dz of [-1,0,1])if(Math.abs(heightAt(x+dx,z+dz)-y)>.5)return [];}
  if(s.key===22)for(let i=1;i<200;i++){const t=i/200,terrain=heightAt(x+(survey.x-x)*t,z+(survey.z-z)*t),ray=y+1.6+(survey.top-y-1.6)*t;if(!Number.isFinite(terrain)||terrain>ray)return [];}
  return [{...s,position:[x,y,z],yaw:s.key===22||s.key===25?Math.atan2(x-survey.x,z-survey.z):Math.PI,...(s.key===22?{lookAt:[survey.x,survey.top-2,survey.z]}:{}),technical:true}];
 });
}
// Natural footprint check for the provisional dragon's radius, not permission to land.
export function surveyUtgardLanding(heightAt,bounds,survey,radius=5.8){
 if(!survey||!Array.isArray(bounds)||bounds.length!==4||!Number.isFinite(radius)||radius<=0)return [];
 const result=[];
 for(const [x,z] of [[-1178,31248],[-1182,31248]]){
  if(x-radius<bounds[0]||x+radius>bounds[2]||z-radius<bounds[1]||z+radius>bounds[3])continue;
  const y=heightAt(x,z);if(!Number.isFinite(y)||y<1000||Math.hypot(x-survey.x,z-survey.z)<radius+survey.width)continue;
  let maxDelta=0,valid=true;
  for(let ring=0;ring<=4;ring++)for(let i=0;i<32;i++){
   const a=i*Math.PI/16,d=radius*ring/4,yy=heightAt(x+Math.cos(a)*d,z+Math.sin(a)*d);
   if(!Number.isFinite(yy))valid=false;else maxDelta=Math.max(maxDelta,Math.abs(yy-y));
  }
  if(!valid||maxDelta>2)continue;
  const distance=Math.hypot(survey.x-x,survey.z-z),steps=Math.ceil(distance/.5);let last=y,maxDirectGrade=0;
  for(let i=1;i<=steps;i++){const q=i/steps,next=heightAt(x+(survey.x-x)*q,z+(survey.z-z)*q);if(!Number.isFinite(next)){maxDirectGrade=Infinity;break;}maxDirectGrade=Math.max(maxDirectGrade,Math.abs(next-last)/(distance/steps));last=next;}
  result.push({position:[x,y,z],radius,maxDelta,distanceToTower:distance,heightBelowFoundation:survey.deck-y,maxDirectGrade,directApproach:"not-validated",landingEnabled:false});
 }
 return result;
}
export function buildUtgardReview(T,root,heightAt,bounds,renderer=null,interiorPreview=false){
 const survey=surveyUtgard(heightAt,bounds),destinations=utgardReviewDestinations(heightAt,bounds,survey),group=new T.Group();group.name="Ristvak’baen exterior — approved design, QA pending";root.add(group);group.visible=false;
 const colliders=[];let model=null,foundation=null,lod=null,maps={};
 function apply(next){maps=next;for(const mesh of [model?.mesh,foundation])if(mesh){const m=mesh.material;m.map=maps.map??null;m.normalMap=maps.normalMap??null;m.roughnessMap=maps.roughnessMap??null;m.color.set(maps.map?0xffffff:0x9d9a91);m.needsUpdate=true;}}
 const material=createRistvakMaterialStream(T,renderer,apply);
 function clear(){if(model){group.remove(model.mesh);model.dispose();model=null;}if(foundation){group.remove(foundation);foundation.geometry.dispose();foundation.material.dispose();foundation=null;}lod=null;}
 function mount(next){if(!survey||next===lod)return;clear();model=createRistvakModel(T,next,maps);model.mesh.position.set(survey.x,survey.deck,survey.z);group.add(model.mesh);
 const h=survey.deck-survey.base+.08,g=new T.CylinderGeometry(survey.width/2,survey.width/2,h,8,1,false,Math.PI/8),m=new T.MeshStandardMaterial({color:maps.map?0xffffff:0x9d9a91,roughness:1,map:maps.map??null,normalMap:maps.normalMap??null,roughnessMap:maps.roughnessMap??null});foundation=new T.Mesh(g,m);foundation.position.set(survey.x,survey.base+h/2,survey.z);foundation.receiveShadow=true;group.add(foundation);lod=next;status.activeTriangles=model.triangles;}
 const traversal=survey&&interiorPreview?createRistvakTraversal(survey,buildRistvakGeometry("near")):{surfaces:[],colliders:[],zones:[]};
 if(interiorPreview&&survey)colliders.push(...traversal.colliders);
 else if(survey){const {x,z,width}=survey;colliders.push({id:"ristvak-exterior-locked",minX:x-width/2-.2,maxX:x+width/2+.2,minZ:z-width/2-.2,maxZ:z+width/2+.2,active:true});}
 const accessSurvey=survey?{radiusMinimum:36,legacyRadius:5.8,landingEnabled:false,interiorEnabled:!!traversal.zones.length,reason:"native H12 landing not validated; interior QA only",formerCandidates:[[-1178,31248],[-1182,31248]].map(([x,z])=>({footprint:sampleLandingFootprint(heightAt,bounds,survey,x,z,36),directRoute:sampleFootRoute(heightAt,[[x,z],[survey.x-5,survey.z+5]])}))}:null;
 const status={accessSurvey,state:survey?"approved-exterior-integrated-awaiting-visual-qa":"blocked-terrain-registration",survey,material:material.status,landing:"not-enabled",interior:traversal.zones.length?"technical-preview-enabled":"not-enabled",stairAudit:auditRistvakStairs(proposeRistvakStairAlignment()),stairCandidate:{...proposeRistvakStairAlignment(),status:"geometry-integrated-technical-qa"},landingCandidates:surveyUtgardLanding(heightAt,bounds,survey),destinations:destinations.map(d=>d.key),activeTriangles:0};
 return {colliders,walkableSurfaces:traversal.surfaces,interiorZones:traversal.zones,destinations,status,points:survey?[{id:"ristvak-baen",name:"Ristvak’baen · ruína exterior",category:"technical",position:[survey.x,survey.deck,survey.z],status:"integrated-awaiting-visual-qa"}]:[],update(context){const p=context?.camera?.position||context?.player?.root?.position;const d=p&&survey?Math.hypot(p.x-survey.x,p.z-survey.z):Infinity;material.update(d);if(d<6500){mount(d<350?"near":"far");group.visible=true;}else{group.visible=false;clear();status.activeTriangles=0;}},dispose(){material.dispose();clear();root.remove(group);group.clear();}};
}
