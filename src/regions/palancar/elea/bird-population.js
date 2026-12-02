import { FARM } from "./modules/rural-layout.js?v=palancar-topology-cache-v1-20261202";
import { REGION_BOUNDS, slopeAt, riverX, riverHalfWidth } from "./modules/topography-ristvak-v1.js";
import { faunaWalkable, PALANCAR_ANIMALS } from "./fauna-population.js?v=palancar-topology-cache-v1-20261202";

// Canon confirms categories; these counts, locations and routes are production interpretation.
const [hx,hz]=FARM.house;
const groups=[
 {id:"garrow-hens",species:"hen",count:5,anchor:[hx+12,hz-5],zone:"garrow"},
 {id:"garrow-rooster",species:"rooster",count:1,anchor:[hx+17,hz-7],zone:"garrow"},
 {id:"village-hens",species:"hen",count:5,anchor:[53,65],zone:"village"},
 {id:"village-rooster",species:"rooster",count:1,anchor:[58,65],zone:"village"},
 {id:"north-songbirds",species:"songbird",count:6,anchor:[104,-102],zone:"forest-edge"},
 {id:"south-songbirds",species:"songbird",count:6,anchor:[94,138],zone:"forest-edge"},
 {id:"valley-songbirds",species:"songbird",count:6,anchor:[145,1900],zone:"woodland"},
 {id:"farm-songbirds",species:"songbird",count:6,anchor:[hx+85,hz+50],zone:"woodland"},
 {id:"spine-eagle-north",species:"eagle",count:1,anchor:[118,-1320],zone:"spine"},
 {id:"spine-eagle-east",species:"eagle",count:1,anchor:[340,-410],zone:"mountain"},
 {id:"spine-owl",species:"owl",count:1,anchor:[74,-1100],zone:"woodland"},
 {id:"north-owl",species:"owl",count:1,anchor:[127,-240],zone:"woodland"},
 {id:"valley-owl",species:"owl",count:1,anchor:[143,8000],zone:"woodland"}
];
const cfg={
 hen:{radius:.22,speed:.55,fleeSpeed:2.8,airSpeed:3.0,cruise:1.1,territory:12},
 rooster:{radius:.25,speed:.65,fleeSpeed:3.2,airSpeed:3.4,cruise:1.3,territory:15},
 songbird:{radius:.07,speed:.5,fleeSpeed:10,airSpeed:6.5,cruise:30,territory:85},
 owl:{radius:.21,speed:.6,fleeSpeed:11,airSpeed:7.5,cruise:35,territory:135},
 eagle:{radius:.38,speed:.7,fleeSpeed:16,airSpeed:12,cruise:65,territory:240}
};
const names={hen:"Galinha",rooster:"Galo",songbird:"Ave silvestre",eagle:"Águia",owl:"Coruja"};
const occupied=PALANCAR_ANIMALS.map(a=>[a.route[0].position[0],a.route[0].position[2],a.radius]);
function clear(x,z,r){return x>REGION_BOUNDS[0]+8&&x<REGION_BOUNDS[2]-8&&z>REGION_BOUNDS[1]+8&&z<REGION_BOUNDS[3]-8&&Math.abs(x-riverX(z))>riverHalfWidth(z)+4&&slopeAt(x,z)<.55&&faunaWalkable(x,z,r);}
function placement(anchor,seed,r,ground){
 for(let i=0;i<240;i++){
  const t=(seed+i)*2.399963,rad=i?Math.sqrt(i)*1.7:0,x=anchor[0]+Math.cos(t)*rad,z=anchor[1]+Math.sin(t)*rad;
  const pts=[[x,z],[x+1.2,z],[x+1.2,z+1.2],[x,z+1.2]];
  if(occupied.some(p=>Math.hypot(x-p[0],z-p[1])<Math.max(1.3,r+p[2]+.4)))continue;
  if(!pts.every(p=>clear(p[0],p[1],r)))continue;
  if(ground&&!pts.every((p,j)=>{const q=pts[(j+1)%4];return [0,.25,.5,.75,1].every(t=>clear(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,r));}))continue;
  occupied.push([x,z,r]);return pts;
 }
 return null;
}
export const PALANCAR_BIRDS=[];
export const PALANCAR_BIRDS_UNPLACED=[];
for(const g of groups)for(let i=0;i<g.count;i++){
 const c=cfg[g.species],ground=g.species==="hen"||g.species==="rooster",id=g.count===1?g.id:g.id+"-"+(i+1);
 const pts=placement(g.anchor,PALANCAR_BIRDS.length+1,c.radius,ground);
 if(!pts){PALANCAR_BIRDS_UNPLACED.push(id);continue;}
 const [x,z]=pts[0];
 // Wild birds have a verified open-ground refuge and a terrain-relative aerial circuit.
 const route=pts.map(([a,b],j)=>({position:[a,0,b],terrain:true,dwell:4+(i+j*3)%9,mode:j%2?"idle":"peck"}));
 PALANCAR_BIRDS.push({id,kind:"animal",species:g.species,bird:true,groundBird:ground,visualKey:"animal:"+g.species,displayName:names[g.species],zone:g.zone,herd:g.id,wild:!ground,radius:c.radius,speed:c.speed,fleeSpeed:c.fleeSpeed,scale:1,route,
   flight:{home:[x,z],cruise:c.cruise,speed:c.airSpeed,range:c.territory,phase:i*.83,night:g.species==="owl"},
   territory:{x,z,radius:c.territory},evidence:"Eragon / Eldest: bird category regional; counts, visual reference and routes inferred."});
}
