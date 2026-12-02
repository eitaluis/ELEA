import {therinsfordGrade} from "./therinsford-plan.js";
import {spineWeight,registeredSpineHeight} from "./spine-relief.js";
import {SOUTH,southernRoad,utgardRelief,bridgeDeck,roadGrade} from "./south-palancar.js";
import {forestBiome,regionalForestBiome} from "./forest-biome.js";
import {samplePreparedTerrain} from "./prepared-palancar.js";
// Original production interpretation. North is -Z, units are metres.
export const FALLS={crestZ:-790,baseZ:-655,height:805};
export const LOCAL_BOUNDS=[-140,-160,140,160];
export const UPPER_SITES=Object.freeze({crest:{x:28,z:-850,y:835},glen:{x:74,z:-1100,y:844},clearing:{x:118,z:-1320,y:858}});
export function upperClearingMask(x,z){const p=UPPER_SITES.clearing;return 1-smooth(28,42,Math.hypot(x-p.x,z-p.z));}
// Technical regional blockout: south corridor to Garrow, not canonical valley dimensions.
export const REGION_BOUNDS=Object.freeze([-3600,-3600,3600,SOUTH.end]);
export const GARROW_DISTANCE_METERS=16093.44;
export const CORE_END_Z=3600;
export const PADS=[[-25,-8,8,7],[21,-18,8,7],[23,16,8,7],[-36,43,9,7],[34,-49,8,7],[-13,-40,10,8],[-13,39,11,9],[22,41,8,7],[8,7.5,4,4]];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
export function smooth(a,b,v){const t=clamp((v-a)/(b-a));return t*t*(3-2*t);}
const noise=(x,z)=>Math.sin(x*.013+Math.sin(z*.009)*1.7)*.48+Math.cos(z*.017-x*.006)*.32+Math.sin(x*.039+z*.031)*.13+Math.cos(z*.073-x*.048)*.07;
const localRoadX=z=>1.5+2.2*Math.sin((z+95)/3.55*.09)+.8*Math.sin((z+95)/3.55*.24);
const originalRoadX=z=>mix(localRoadX(z),8*Math.sin(z*.0014)+5*Math.sin(z*.00043),smooth(250,2200,z));
export const roadX=z=>southernRoad(z,originalRoadX(z),riverX(z));
const localRiverX=z=>-58+2.5*Math.sin(z*.018)+Math.sin(z*.049)+smooth(165,500,Math.abs(z))*27*Math.sin(z*.008);
export const riverX=z=>mix(localRiverX(z),-70+23*Math.sin(z*.0012)+13*Math.sin(z*.003),smooth(2200,3600,z));
const localRiverHalfWidth=z=>4.7+.55*Math.sin(z*.027)+3.5*Math.exp(-Math.pow((z-FALLS.baseZ-9)/31,2))+smooth(170,500,Math.abs(z))*1.3;
export const riverHalfWidth=z=>mix(localRiverHalfWidth(z),6.5+.6*Math.sin(z*.0015),smooth(2200,3600,z))
 + 5.5*smooth(FALLS.crestZ-24,FALLS.crestZ+22,z)*(1-smooth(FALLS.baseZ+16,FALLS.baseZ+76,z))*(.87+.13*Math.sin(z*.11));
function southRiverGradeIntegral(z){const u=clamp((z-600)/800);return 800*(u*u*u-.5*u*u*u*u)+Math.max(0,z-1400);}
export const riverY=z=>-2.3-z*.004+FALLS.height*smooth(FALLS.baseZ,FALLS.crestZ,z)+.00365*southRiverGradeIntegral(z);
let preparedTerrain=null,spineRelief=null;
export const spineReliefActive=()=>spineRelief!==null;
export function setSpineRelief(data){if(data!==null&&(!data.kartverket||!data.terrain002||![data.kartverket,data.terrain002].every(v=>v instanceof Uint16Array&&v.length===1024*1024)))throw Error('Invalid Spine data');spineRelief=data;}
export function setPreparedTerrain(values){if(values!==null&&(!(values instanceof Uint16Array)||values.length!==1024*1024))throw Error("Invalid Terrain001 samples");preparedTerrain=values;}
// Temporary pass grading: undulating road and rise before the southern plain.
export function utgardTrailLift(x,z,road,river,riverWidth){
 if(z<=28900||z>=35500)return 0;
 const envelope=smooth(28900,29500,z)*(1-smooth(35200,35500,z));
 const shoulder=1-smooth(4,22,Math.abs(x-road));
 const dry=smooth(riverWidth+7,riverWidth+15,Math.abs(x-river));
 const rolling=1.8+1.3*Math.sin((z-29100)*.011)+.65*Math.sin(z*.027);
 const lookout=7.5*Math.exp(-Math.pow((z-34800)/135,2));
 return envelope*shoulder*dry*(rolling+lookout);
}
export function analyticHeight(x,z){
 x=clamp(x,-3600,3600);z=clamp(z,REGION_BOUNDS[1],REGION_BOUNDS[3]);
 const d=Math.abs(x-riverX(z)),w=riverHalfWidth(z),water=riverY(z);
 const near=1-smooth(.8,2.4,Math.max(Math.abs(x)/140,Math.abs(z)/160));
 // Keep the water corridor and existing positions. Set back the broad shoulders
 // and introduce irregular buttresses and gullies rather than a single flat face.
 const flank=smooth(w+8,260,d),retreat=flank*(220+220*(.5+.5*Math.sin(x*.009+1.2))+55*Math.sin(x*.041));
 const ridgeDetail=flank*(32*Math.sin(x*.063+z*.027)+16*Math.cos(x*.119-z*.056)+9*Math.sin(x*.233+z*.083));
 const erosion=flank*(35*Math.pow(Math.abs(Math.sin(x*.028+z*.012)),1.7)-18);
 const escarpment=smooth(FALLS.baseZ-retreat,FALLS.crestZ-retreat-flank*235,z);
 const strata=flank*(22*Math.sin(x*.041+z*.016)+14*Math.cos(x*.082-z*.031));
 const ledge=(1-flank)*12*Math.sin(z*.091+x*.045)*smooth(-615,-690,z)*(1-smooth(-810,-860,z));
 let y=(1.7*Math.sin(x*.038+z*.018)+1.3*Math.cos(z*.042-x*.012)+.65*Math.sin(x*.09+z*.045)+.22*Math.sin(x*.22-z*.19))*near
 +noise(x*.8,z*.8)*10*(1-near)
 +smooth(55,360,Math.abs(x))*(15+24*(noise(x,z)+1))
 +smooth(210,1200,Math.abs(x))*(420+260*noise(x*.7,z*.75)+125*Math.sin(z*.0023+x*.004))
 +escarpment*(FALLS.height+45-flank*155+105*noise(x*1.2,z*.7)+48*Math.sin(x*.035)+strata+ridgeDetail+erosion)+ledge
 +smooth(-900,-1800,z)*(155+240*(noise(x*.6,z*.7)+1))
 +smooth(1100,3100,z)*(90+140*(noise(x*.8,z*.65)+1))*smooth(90,700,Math.abs(x));
 y+=utgardRelief(x,z,roadX(z),riverX(z));
 // Blend the real eroded mesh in the outer northern mountains only.
 // Preserve the populated valley, channel, fall profile, road and all southern terrain.
 if(preparedTerrain){
  const bounds=(1-smooth(2250,2500,Math.abs(x)))*smooth(-3600,-3350,z);
  const north=smooth(-640,-1050,z);
  const flankWeight=smooth(630,1000,Math.abs(x))*(1-smooth(100,260,z));
  const protection=smooth(w+45,w+180,d)*smooth(25,100,Math.abs(x-roadX(z)));
  const weight=Math.max(north,flankWeight)*bounds*protection*.76;
  if(weight>.00001){const realRelief=samplePreparedTerrain(preparedTerrain,x,z);y=mix(y,y*.26+(45+realRelief*1150)*.74,weight);}
 }
 if(spineRelief){
  const weight=spineWeight(x,z,d,w,Math.abs(x-roadX(z)));
  if(weight>0)y=mix(y,registeredSpineHeight(spineRelief,x,z,water,d,w),weight);
 }
 // Technical registration of the natural upper glen, not a canonical map.
 for(const [key,p] of Object.entries(UPPER_SITES)){
  const radius=key==="clearing"?34:key==="glen"?22:16;
  y=mix(y,p.y,(1-smooth(radius,radius+25,Math.hypot(x-p.x,z-p.z)))*smooth(w+12,w+29,d));
 }
 // Temporary farm terrain reservation; no final structures or layout implied by these coordinates.
 const farmZ=16091.476440075712, farmX=-27;
 y+=5.5*Math.exp(-Math.pow((x-farmX)/23,2)-Math.pow((z-farmZ)/40,2));
 const localGrade=1-smooth(2.6,7.2,Math.abs(x-roadX(z)));
 if(Math.abs(z)<250)y=mix(y,.65*Math.sin(z*.025)+.32*Math.cos(z*.048),localGrade*(1-smooth(134,250,z)));
 if(z>134){const grade=mix(.65*Math.sin(z*.025)+.32*Math.cos(z*.048),-Math.min(z,600)*.0015+1.4*Math.sin(z*.002),smooth(134,600,z));y=mix(y,grade,smooth(134,250,z)*(1-smooth(4,12,Math.abs(x-roadX(z)))));}
 const upper=1-smooth(-610,-470,z);
 const bankGround=mix(Math.max(y,water+.9),y,upper*smooth(w+8,w+38,d));
 const asymmetric=(.82+.18*Math.sin(z*.061+x*.037));
 const bed=water-.7-2.05*(1-Math.pow(clamp(d/w),1.65))*asymmetric;
 const revised=mix(bed,bankGround,smooth(w*.86,w+5.4,d));
 const old=mix(water-1.5-1.15*(1-clamp(d/w)),Math.max(y,water+.9),smooth(w*.84,w+7.2,d));
 y=mix(revised,old,smooth(175,360,z));
 // Garrow house and barn foundation grading; original village unaffected.
 for(const [px,pz,hx,hz,py] of [[-27,16065.389976686884,11,6,7.4],[-27,16095.869976686883,9,7,5.2]]){const q=Math.max(Math.abs(x-px)-hx,Math.abs(z-pz)-hz);y=mix(y,py,1-smooth(0,7,q));}
 for(const [px,pz,hx,hz] of PADS){const q=Math.max(Math.abs(x-px)-hx,Math.abs(z-pz)-hz);y=mix(y,1.15*Math.sin(px*.038+pz*.018)+.72*Math.cos(pz*.042-px*.012),1-smooth(0,4,q));}
 y+=utgardTrailLift(x,z,roadX(z),riverX(z),w);
 return therinsfordGrade(x,z,y,roadX(z),riverX(z),w,roadGrade);
}
export function slopeAt(x,z){return Math.hypot((analyticHeight(x+1,z)-analyticHeight(x-1,z))*.5,(analyticHeight(x,z+1)-analyticHeight(x,z-1))*.5);}
export function surfaceWeights(x,z){
 const d=Math.abs(x-riverX(z)),w=riverHalfWidth(z),y=analyticHeight(x,z),s=slopeAt(x,z);
 const bank=(1-smooth(w+2,w+10,d))*(1-smooth(.7,2.5,s));let cliff=Math.max(smooth(.42,1.45,s)*smooth(30,135,y),.92*smooth(40,180,y)*(1-smooth(110,420,Math.abs(x-riverX(z))))*(1-smooth(-655,-510,z))*smooth(-1250,-900,z));
 if(spineRelief)cliff=Math.max(cliff,spineWeight(x,z,d,w,Math.abs(x-roadX(z)))*smooth(180,850,y)*(.55+.45*smooth(.18,.8,s)));
 const baseForest=smooth(58,150,Math.abs(x))*(1-smooth(250,600,y))*(1-cliff)*(1-bank);
 const regional=z>=750||z<-1906.5||Math.abs(x)>1856.5;
 const woodland=regional?regionalForestBiome(x,z,y,s,riverX(z),w,roadX(z)).density:z<750&&z>-1900?forestBiome(x,z,y,s,riverX(z),w).density:0;
 const forest=regional?woodland*.98*(1-cliff)*(1-bank):Math.max(baseForest,woodland*.88*(1-cliff)*(1-bank));
 const soil=(.28+.42*smooth(-.4,.45,noise(x*3,z*3)))*(1-forest)*(1-cliff)*(1-bank);
 return [soil,forest,bank,cliff];
}
export function gridAxis(lo,hi,localMin,localMax,extra=[]){
 const v=new Set([lo,hi,localMin,localMax,...extra]);for(let i=localMin;i<=localMax;i+=2)v.add(i);
 for(const dir of [-1,1]){let x=dir<0?localMin:localMax;for(let i=0;i<1000;i++){const d=Math.abs(x-(dir<0?localMin:localMax));x+=dir*(d<160?8:d<650?22:d<1450?48:100);if(x<=lo||x>=hi)break;v.add(x);}}
 return [...v].filter(x=>x>=lo&&x<=hi).sort((a,b)=>a-b);
}
// Shared grid: use exactly the same rows and a channel-aligned X coordinate.
export const GRID_X=Object.freeze(gridAxis(-3600,3600,-140,140,[-100,-90,-82,-70,-66,-65,-64,-63,-62,-61,-60,-59,-58,-57,-56,-55,-54,-53,-52,-51,-50,-46,-40,-20,0]));
const BASE_GRID_Z=Object.freeze([...gridAxis(-3600,3600,-160,160,[-2200,2200,FALLS.crestZ,FALLS.baseZ,...Array.from({length:75},(_,i)=>-850+i*3),...Array.from({length:581},(_,i)=>-2200+i*10)]),...Array.from({length:(SOUTH.end-3600)/20},(_,i)=>3620+i*20),...Array.from({length:61},(_,i)=>SOUTH.bridgeStart-30+i*2)]);
export const GRID_Z=Object.freeze([...new Set([...BASE_GRID_Z,...Array.from({length:101},(_,i)=>16000+i*2),...Array.from({length:201},(_,i)=>26760+i*2)])].sort((a,b)=>a-b));
export function roadSamples(){return [...new Set(BASE_GRID_Z.filter(z=>z>=-130&&z<=REGION_BOUNDS[3]))].sort((a,b)=>a-b);}
// Along the actual horizontal road polyline; the house/driveway is not built yet.
export function garrowRoadAnchor(){let distance=0,prev=0;for(const z of roadSamples()){if(z<=0)continue;const segment=Math.hypot(roadX(z)-roadX(prev),z-prev);if(distance+segment>=GARROW_DISTANCE_METERS){const f=(GARROW_DISTANCE_METERS-distance)/segment;return [mix(roadX(prev),roadX(z),f),mix(prev,z,f)];}distance+=segment;prev=z;}throw Error('Garrow anchor outside regional terrain');}
export function meshX(nominal,z){
 const t=smooth(160,400,Math.abs(z)),left=-100-40*t,right=-40+40*t;
 const center=riverX(z),radius=riverHalfWidth(z)*1.55;
 if(nominal<=left||nominal>=right)return nominal;
 if(nominal<-66)return mix(left,center-radius,(nominal-left)/(-66-left));
 if(nominal<=-50)return center+(nominal+58)/8*radius;
 return mix(center+radius,right,(nominal+50)/(right+50));
}
// Finer columns only in the northern core, not across the long southern corridor.
const SPINE_GRID_X=Object.freeze([...new Set([...GRID_X,...[-1,1].flatMap(side=>[...Array.from({length:41},(_,i)=>side*(152+i*16)),...Array.from({length:35},(_,i)=>side*(840+i*40))])])].sort((a,b)=>a-b));
export const gridXAt=z=>spineRelief&&z<CORE_END_Z?SPINE_GRID_X:GRID_X;
export function terrainVertexHeight(x,z){
 // Snap the fine-grid boundary to the original southern edge. Both meshes
 // and collision use this same seam, so extra columns cannot open cracks.
 if(!spineRelief||z!==CORE_END_Z)return analyticHeight(x,z);
 let i=0,j=GRID_X.length-1;while(j-i>1){const k=(i+j)>>1;if(meshX(GRID_X[k],z)<=x)i=k;else j=k;}const a=meshX(GRID_X[i],z),b=meshX(GRID_X[i+1],z);
 return mix(analyticHeight(a,z),analyticHeight(b,z),clamp((x-a)/(b-a)));
}
function bracket(a,x){let l=0,r=a.length-1;while(r-l>1){const m=(l+r)>>1;if(a[m]<=x)l=m;else r=m;}return l;}
// Exact triangular interpolation used by the mesh. No analytic/visual mismatch for actors or road.
function baseHeightAt(x,z){
 x=clamp(x,-3600,3600);z=clamp(z,REGION_BOUNDS[1],REGION_BOUNDS[3]);
 const j=bracket(GRID_Z,z),z0=GRID_Z[j],z1=GRID_Z[j+1],v=(z-z0)/(z1-z0);
 const xs=gridXAt(z0),at=(i)=>mix(meshX(xs[i],z0),meshX(xs[i],z1),v);
 let l=0,r=xs.length-1;while(r-l>1){const m=(l+r)>>1;if(at(m)<=x)l=m;else r=m;}
 const a=meshX(xs[l],z0),b=meshX(xs[l+1],z0),c=meshX(xs[l],z1),d=meshX(xs[l+1],z1);
 const diagonal=mix(b,c,v),left=mix(a,c,v),right=mix(b,d,v);
 const ya=terrainVertexHeight(a,z0),yb=terrainVertexHeight(b,z0),yc=terrainVertexHeight(c,z1),yd=terrainVertexHeight(d,z1);
 if(x<=diagonal)return mix(mix(ya,yc,v),mix(yb,yc,v),clamp((x-left)/Math.max(.000001,diagonal-left)));
 return mix(mix(yb,yc,v),mix(yb,yd,v),clamp((x-diagonal)/Math.max(.000001,right-diagonal)));
}
// Local summit refinement, boundary elevations sampled from original triangles.
export const RISTVAK_PATCH=Object.freeze({minX:-1190,maxX:-1094,minZ:31160,maxZ:31260,step:2,x:-1144,z:31208,level:2484});
export const RISTVAK_X=Object.freeze(Array.from({length:49},(_,i)=>RISTVAK_PATCH.minX+i*2));
export const RISTVAK_Z=Object.freeze(Array.from({length:51},(_,i)=>RISTVAK_PATCH.minZ+i*2));
export function ristvakPatchContains(x,z){const q=RISTVAK_PATCH;return x>=q.minX&&x<=q.maxX&&z>=q.minZ&&z<=q.maxZ;}
export function ristvakVertexHeight(x,z){const q=RISTVAK_PATCH,b=baseHeightAt(x,z);return mix(b,q.level,1-smooth(7,32,Math.hypot(x-q.x,z-q.z)));}
export function heightAt(x,z){
 if(!ristvakPatchContains(x,z))return baseHeightAt(x,z);
 const q=RISTVAK_PATCH,a=Math.min(q.maxX-q.step,q.minX+Math.floor((x-q.minX)/q.step)*q.step),b=Math.min(q.maxZ-q.step,q.minZ+Math.floor((z-q.minZ)/q.step)*q.step);
 const u=(x-a)/q.step,v=(z-b)/q.step,A=ristvakVertexHeight(a,b),B=ristvakVertexHeight(a+q.step,b),C=ristvakVertexHeight(a,b+q.step),D=ristvakVertexHeight(a+q.step,b+q.step);
 return u+v<=1?A+(B-A)*u+(C-A)*v:D+(C-D)*(1-u)+(B-D)*(1-v);
}
// One shared height sampler for player/props on the temporary bridge deck.
export function walkHeightAt(x,z){return bridgeDeck(x,z,heightAt(x,z),roadX(z));}
export function riverSamples(){return GRID_Z.filter(z=>z>=-2200&&z<=REGION_BOUNDS[3]);}

