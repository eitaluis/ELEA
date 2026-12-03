// Non-canonical optional encounter layout. No public actors, models or map markers.
// Current west-forest technical reservation; recompute after terrain migration.
export const WEST_RESERVATION=Object.freeze({id:"palancar-west-forest-interior",minX:-450,maxX:-205,minZ:-270,maxZ:270,margin:10});
const anchors=[[-260,60,2],[-300,120,2],[-340,-180,2],[-260,180,3],[-380,-60,2],[-420,120,1]];
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
export function insideWest(p,margin=0){
 const b=WEST_RESERVATION;
 return finite(p)&&p[0]>=b.minX+margin&&p[0]<=b.maxX-margin&&p[2]>=b.minZ+margin&&p[2]<=b.maxZ-margin;
}
export function segmentInside(from,to,valid=insideWest){
 if(!finite(from)||!finite(to))return false;
 const n=Math.max(1,Math.ceil(Math.hypot(...to.map((v,i)=>v-from[i]))/.25));
 if(n>4000)return false;
 for(let i=0;i<=n;i++)if(!valid(from.map((v,j)=>v+(to[j]-v)*i/n)))return false;
 return true;
}
export function buildWestEncounterLayout({heightAt,walkable,woodland=()=>false}={}){
 if(typeof heightAt!=="function"||typeof walkable!=="function")return {slots:[],unplaced:["missing-terrain"],validated:false};
 const slots=[],unplaced=[],occupied=[];
 const radius=.45;
 const point=(x,z)=>[x,heightAt(x,z)+.04,z];
 const safe=p=>insideWest(p,WEST_RESERVATION.margin)&&woodland(p[0],p[2])===true&&walkable(p[0],p[2],radius)===true;
 const pathSafe=(a,b)=>segmentInside(a,b,p=>safe(point(p[0],p[2])));
 for(const [group,[ax,az,count]] of anchors.entries())for(let i=0;i<count;i++){
  const id="west-slot-"+(group+1)+"-"+(i+1);let found=null;
  for(let j=0;j<300&&!found;j++){
   const angle=(j+i*11+group*7)*2.3999632297,dist=j?Math.sqrt(j)*1.55:0;
   const x=ax+Math.cos(angle)*dist,z=az+Math.sin(angle)*dist;
   if(occupied.some(p=>Math.hypot(p[0]-x,p[2]-z)<5))continue;
   const offsets=[[0,0],[2.5,0],[2.5,2.5],[0,2.5]].map(([dx,dz])=>point(x+dx,z+dz));
   if(!offsets.every(safe)||!offsets.every((p,k)=>pathSafe(p,offsets[(k+1)%offsets.length])))continue;
   found={id,group:group+1,home:offsets[0],territory:{x,z,radius:8},
    route:offsets.map((p,k)=>({position:p,terrain:true,dwell:5+(i+k*3)%8,mode:k%2?"idle":"observe"}))};
  }
  if(found){occupied.push(found.home);slots.push(found);}else unplaced.push(id);
 }
 return {slots,unplaced,validated:slots.length===12&&unplaced.length===0,zone:WEST_RESERVATION};
}

export function verifyWestEncounterLayout(candidate,{heightAt,walkable,woodland}={}){
 const reject={slots:[],unplaced:["authoritative-layout-rejected"],validated:false};
 if(!candidate?.validated||candidate.zone?.id!==WEST_RESERVATION.id||candidate.slots?.length!==12||typeof heightAt!=="function"||typeof walkable!=="function"||typeof woodland!=="function")return reject;
 const expected=new Map(anchors.flatMap((a,i)=>Array.from({length:a[2]},(_,j)=>["west-slot-"+(i+1)+"-"+(j+1),i+1])));
 const seen=new Set(),slots=[];
 for(const s of candidate.slots){
  const t=s?.territory;if(!expected.has(s?.id)||seen.has(s.id)||s.group!==expected.get(s.id)||!t||![t.x,t.z,t.radius].every(Number.isFinite)||t.radius!==8||!finite(s.home)||!Array.isArray(s.route)||s.route.length!==4)return reject;
  const safe=p=>insideWest(p,WEST_RESERVATION.margin)&&Math.hypot(p[0]-t.x,p[2]-t.z)<=t.radius&&woodland(p[0],p[2])===true&&walkable(p[0],p[2],.45)===true;
  const point=p=>[p[0],heightAt(p[0],p[2])+.04,p[2]];
  if(!safe(s.home)||s.route.some(n=>!finite(n?.position)||!safe(n.position)||Math.abs(point(n.position)[1]-n.position[1])>1.5))return reject;
  const route=s.route.map(n=>({...n,position:point(n.position)}));
  if(!route.every((n,i)=>segmentInside(n.position,route[(i+1)%route.length].position,p=>safe(point(p)))))return reject;
  seen.add(s.id);slots.push({...s,home:point(s.home),route});
 }
 return {slots,unplaced:[],validated:true,zone:WEST_RESERVATION};
}
