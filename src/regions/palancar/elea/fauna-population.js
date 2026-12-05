import {haberthHorseCandidates} from "./modules/therinsford-blockout.js?v=therinsford-homes-v1-20261204";
import { FARM, fieldMask, ruralSpots } from "./modules/rural-layout.js?v=palancar-topology-cache-v1-20261202";
import { roadX, riverX, riverHalfWidth, slopeAt, REGION_BOUNDS, PADS } from "./modules/topography-ristvak-v1.js";
import { forestSpots } from "./modules/forest-layout.js?v=palancar-topology-cache-v1-20261202";
import { PALANCAR_FAUNA_PLAN } from "./regional-population.js?v=palancar-topology-cache-v1-20261202";

// Site-specific data only. The shared engine owns all behavior and survival.
const [hx,hz]=FARM.house,[bx,bz]=FARM.barn;
const treeCells=new Map();
const nearTrees=forestSpots();
function treesAt(x,z){
  if(z<750)return nearTrees;
  const ix=Math.floor(x/256),iz=Math.floor(z/256),out=[];
  for(let a=ix-1;a<=ix+1;a++)for(let b=iz-1;b<=iz+1;b++){
    const key=a+":"+b;if(!treeCells.has(key))treeCells.set(key,ruralSpots(a,b,"tree"));
    out.push(...treeCells.get(key));
  }
  if(treeCells.size>48){const old=treeCells.keys().next().value;treeCells.delete(old);}
  return out;
}
export function faunaWalkable(x,z,r=.5){
  if(x<REGION_BOUNDS[0]+3||x>REGION_BOUNDS[2]-3||z<REGION_BOUNDS[1]+3||z>REGION_BOUNDS[3]-3)return false;
  if(Math.abs(x-riverX(z))<riverHalfWidth(z)+3+r||slopeAt(x,z)>.62)return false;
  if(PADS.some(([a,b,w,d])=>Math.abs(x-a)<w+1+r&&Math.abs(z-b)<d+1+r))return false;
  if([[hx,hz,8,6],[bx,bz,7,6],[hx-7,hz+12,2,2]].some(([a,b,w,d])=>Math.abs(x-a)<w+r&&Math.abs(z-b)<d+r))return false;
  return !treesAt(x,z).some(t=>Math.abs(x-t.x)<1.2+r&&Math.abs(z-t.z)<1.2+r&&Math.hypot(x-t.x,z-t.z)<1.2+r);
}
const groups=PALANCAR_FAUNA_PLAN.filter(g=>g.model).map(g=>({...g}));
const sheep=groups.find(g=>g.id==="valley-sheep"),goats=groups.find(g=>g.id==="valley-goats");
sheep.count=3;goats.count=2;
groups.push(
 {id:"carvahall-horse",species:"horse",count:1,zone:"village-pasture",anchor:[40,62]},
 {id:"carvahall-sheep",species:"sheep",count:3,zone:"village-pasture",anchor:[53,12]},
 {id:"carvahall-goat",species:"goat",count:2,zone:"village-pasture",anchor:[51,-20]},
 {id:"carvahall-deer",species:"deer",count:5,zone:"forest-edge",anchor:[112,-85]}
);
const config={horse:[.85,1.1,5],deer:[.53,1.2,6.5],cow:[.86,.65,3.2],sheep:[.45,.65,3.7],goat:[.38,.75,4.3],donkey:[.65,.8,4]};
const names={horse:"Cavalo",deer:"Cervo",cow:"Vaca",sheep:"Ovelha",goat:"Cabra",donkey:"Burro"};
const occupied=[];
function makeRoute(anchor,seed,r){
  for(let attempt=0;attempt<180;attempt++){
    const a=seed*2.399963+attempt*2.399963,rad=attempt?2+Math.sqrt(attempt)*2.2:0;
    const x=anchor[0]+Math.cos(a)*rad,z=anchor[1]+Math.sin(a)*rad;
    const pts=[[x,z],[x+3,z],[x+3,z+3],[x,z+3]];
    if(occupied.some(p=>Math.hypot(x-p[0],z-p[1])<3))continue;
    let ok=true;
    for(let i=0;i<4&&ok;i++)for(let t=0;t<=1;t+=.25){const p=pts[i],q=pts[(i+1)%4];if(!faunaWalkable(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,r)){ok=false;break;}}
    if(ok){occupied.push([x,z]);return pts.map(([x,z],i)=>({position:[x,0,z],dwell:8+(seed+i*7)%17,mode:i%2?"idle":"graze",terrain:true}));}
  }
  return null;
}
export const PALANCAR_ANIMALS=[];
export const PALANCAR_FAUNA_UNPLACED=[];
for(const g of groups)for(let i=0;i<g.count;i++){
  const [radius,speed,fleeSpeed]=config[g.species],id=g.count===1?g.id:g.id+"-"+(i+1);
  const route=makeRoute(g.anchor,PALANCAR_ANIMALS.length+1,radius);
  if(!route){PALANCAR_FAUNA_UNPLACED.push(id);continue;}
  const p=route[0].position;
  PALANCAR_ANIMALS.push({id,kind:"animal",species:g.species,visualKey:"animal:"+g.species,
    displayName:id==="birka"?"Birka":id==="brugh"?"Brugh":names[g.species],zone:g.zone,herd:g.id,
    wild:g.species==="deer",radius,speed,fleeSpeed,scale:g.species==="deer"?.88+(i%3)*.055:1,
    territory:{x:p[0],z:p[2],radius:g.species==="deer"?75:24},route,
    evidence:g.canonStatus||"population inferred from regional canon; production placement"});
}

PALANCAR_ANIMALS.push(...haberthHorseCandidates(roadX));
