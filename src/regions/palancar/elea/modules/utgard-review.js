// Technical survey only. No approved tower architecture or summit access.
export const UTGARD_REVIEW=Object.freeze({"x":-1144,"z":31208,"width":3,"shaftHeight":15,"spireHeight":6});
const SITES=Object.freeze([{"key":22,"id":"utgard-north-view","label":"Utgard · vista da torre (blockout)","x":-108.52469080265188,"z":29700},{"key":23,"id":"palancar-south-trail","label":"Passagem sul · trilha do Anora (teste)","x":-83.70006635201226,"z":33800},{"key":24,"id":"palancar-south-rise","label":"Passagem sul · elevação da trilha (blockout)","x":-126.93351743944885,"z":34800}]);
export function surveyUtgard(heightAt,bounds){
 const b=UTGARD_REVIEW,h=b.width/2,values=[];
 if(typeof heightAt!=="function"||!Array.isArray(bounds)||bounds.length!==4||b.x-h<bounds[0]||b.x+h>bounds[2]||b.z-h<bounds[1]||b.z+h>bounds[3])return null;
 for(let dx=-h;dx<=h;dx+=.25)for(let dz=-h;dz<=h;dz+=.25)values.push(heightAt(b.x+dx,b.z+dz));
 if(values.some(y=>!Number.isFinite(y)))return null;
 const min=Math.min(...values),max=Math.max(...values);
 if(max<1000||max-min>10)return null;
 return {...b,base:min-.3,deck:max+.2,relief:max-min,top:max+.2+b.shaftHeight+b.spireHeight};
}
export function utgardReviewDestinations(heightAt,bounds,survey){
 if(!Array.isArray(bounds)||bounds.length!==4)return [];
 return SITES.filter(s=>s.key!==22||survey).flatMap(s=>{
  const {x,z}=s,y=heightAt(x,z);if(x<bounds[0]+1||x>bounds[2]-1||z<bounds[1]+1||z>bounds[3]-1||!Number.isFinite(y))return [];
  for(const dx of [-1,1])for(const dz of [-1,1]){const yy=heightAt(x+dx,z+dz);if(!Number.isFinite(yy)||Math.abs(yy-y)>1.5)return [];}
  if(s.key===22)for(let i=1;i<200;i++){const t=i/200,terrain=heightAt(x+(survey.x-x)*t,z+(survey.z-z)*t),ray=y+1.6+(survey.top-y-1.6)*t;if(!Number.isFinite(terrain)||terrain>ray)return [];}
  return [{...s,position:[x,y,z],yaw:s.key===22?Math.atan2(survey.x-x,survey.z-z):Math.PI,technical:true}];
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
export function buildUtgardReview(T,root,heightAt,bounds){
 const survey=surveyUtgard(heightAt,bounds),destinations=utgardReviewDestinations(heightAt,bounds,survey),group=new T.Group();
 group.name="TEMPORARY Utgard / Ristvak’baen survey";root.add(group);group.visible=false;
 const geometries=[],materials=[],colliders=[];
 if(survey){
  const {x,z,width,base,deck,shaftHeight,spireHeight}=survey;
  const stone=new T.MeshStandardMaterial({color:0x797c7c,roughness:1}),roof=new T.MeshStandardMaterial({color:0x53595b,roughness:1});materials.push(stone,roof);
  function mesh(g,m,y){geometries.push(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;group.add(o);}
  mesh(new T.BoxGeometry(width,deck-base,width),stone,(deck+base)/2);
  mesh(new T.BoxGeometry(width,shaftHeight,width),stone,deck+shaftHeight/2);
  mesh(new T.ConeGeometry(width*.70,spireHeight,4),roof,deck+shaftHeight+spireHeight/2);
  colliders.push({id:"utgard-tower-survey-solid",minX:x-width/2,maxX:x+width/2,minZ:z-width/2,maxZ:z+width/2,active:true});
 }
 const status={state:survey?"technical-survey-volume-not-final":"blocked-terrain-registration",survey,landing:"not-enabled",landingCandidates:surveyUtgardLanding(heightAt,bounds,survey),destinations:destinations.map(d=>d.key)};
 return {colliders,destinations,status,points:survey?[{id:"ristvak-baen",name:"Ristvak’baen · volume técnico",category:"technical",position:[survey.x,survey.deck,survey.z],status:"technical-blockout"}]:[],update(context){const p=context?.camera?.position||context?.player?.root?.position;group.visible=!!survey&&!!p&&Math.hypot(p.x-survey.x,p.z-survey.z)<6500;},dispose(){root.remove(group);for(const g of geometries)g.dispose();for(const m of materials)m.dispose();group.clear();}};
}
