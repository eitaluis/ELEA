import { FARM, fieldMask } from "./modules/rural-layout.js?v=palancar-topology-cache-v1-20261202";
import { roadX, riverX, riverHalfWidth, slopeAt } from "./modules/topography-ristvak-v1.js";

// Production routes, not canonical positions. All actors use the shared ELEA runtime.
// Reuse existing human candidates for testing; no new named-character art is implied.
const node = ([x,z,dwell=8,mode="idle"]) => ({position:[x,0,z],dwell,mode,terrain:true});
const actor = (id,displayName,profession,zone,points,extra={}) => ({
  id,displayName,profession,zone,identityType:"anonymous",visualKey:"workerMale",
  canonStatus:"ambientação interpretativa",speed:0.72,scale:1,
  route:points.map(node),...extra
});
const [hx,hz]=FARM.house;
const [bx,bz]=FARM.barn;
const f=FARM.field;
const safe=(x,z)=>Math.abs(x-riverX(z))>riverHalfWidth(z)+3 && slopeAt(x,z)<0.65;
const routeSafe=points=>points.every((p,i)=>{
  const q=points[(i+1)%points.length],steps=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/2));
  for(let j=0;j<=steps;j++){const t=j/steps;if(!safe(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t))return false;}
  return true;
});
const farmActors=[
  actor("garrow","Garrow","Agricultor · fazenda de Garrow","garrow",[
    [bx+.95,bz+.15,6]
  ],{identityType:"named",canonStatus:"identidade e agricultura canônicas; rota inferida",evidence:"Eragon, Palancar Valley; trabalho e cuidados com a fazenda.",visualStatus:"temporary-existing-human-archetype",speed:0.58,
    previousRoute:[[hx+11,hz+5,18],[hx+11,hz+14,8],[hx+13,hz+14,22],[hx+13,hz+5,8]],
    transportTask:{objectId:"garrow-approved-storage-3",stations:[[bx+.95,bz-2.90],[bx+.95,bz-.70]],yaw:0,cooldown:2.5}}),
  actor("roran","Roran","Agricultor · fazenda de Garrow","garrow",[
    [f.maxX-6,f.minZ+12,22],[f.maxX-6,f.minZ+36,12],[f.maxX-14,f.minZ+36,20],[f.maxX-14,f.minZ+12,8]
  ],{identityType:"named",canonStatus:"identidade e agricultura canônicas; rota inferida",evidence:"Eragon, Palancar Valley; antes de A Miller-to-Be.",visualStatus:"temporary-existing-human-archetype",speed:0.78,scale:0.98})
];
const fieldActors=[];
for(const k of [4,20]){
  const z=380+k*380, x=65+20*Math.sin(k*2.1);
  for(let j=0;j<2;j++){
    const offset=j===0?-9:9;
    const pts=[[x+offset,z-12,25],[x+offset,z+12,14],[x+offset+4,z+12,18],[x+offset+4,z-12,12]];
    if(pts.every(p=>fieldMask(p[0],p[1]))&&routeSafe(pts)){
      fieldActors.push(actor("palancar-field-"+k+"-"+j,"Agricultor"+(j?"a":""),"Trabalhador rural","fields",pts,{visualKey:j?"adultFemale":"workerMale",evidence:"Eragon, Palancar Valley; Eldest, Roran: agricultura no vale. Identidade e local de trabalho inferidos.",speed:0.56+j*.04}));
    }
  }
}
const travelers=[];
for(const [i,z] of [500,2000,8000,12000].entries()){
  const zz=[z-18,z-9,z,z+9,z+18,z+9,z,z-9];
  const pts=zz.map((v,j)=>[roadX(v)+3.4,v,j===0||j===4?15:0.5]);
  if(routeSafe(pts)) travelers.push(actor("palancar-traveler-"+i,"Viajante","Viajante do vale","road",pts,{visualKey:i%2?"adultFemale":"workerMale",evidence:"Circulação rural inferida; Eragon, Palancar Valley e Dragon Tales; sem feira permanente.",speed:0.82}));
}
export const PALANCAR_REGIONAL_HUMANS=[...farmActors,...fieldActors,...travelers];

// Pending asset integration, deliberately NOT passed to the humanoid-only runtime.
// Counts for anonymous groups are production proposals, never canonical census.
export const PALANCAR_FAUNA_PLAN=Object.freeze([
  {id:"birka",species:"horse",zone:"garrow",count:1,canonStatus:"named",anchor:[bx+11,bz+9],model:"horse.glb"},
  {id:"brugh",species:"horse",zone:"garrow",count:1,canonStatus:"named",anchor:[bx+15,bz+12],model:"horse.glb"},
  {id:"garrow-cow",species:"cow",zone:"garrow",count:1,canonStatus:"textual",anchor:[f.maxX-8,f.minZ+8],model:"dairy-cow.glb"},
  {id:"garrow-chickens",species:"chicken",zone:"garrow",count:6,canonStatus:"species textual; count inferred",anchor:[hx+12,hz-5],model:null},
  {id:"valley-deer-north",species:"deer",zone:"forest-edge",count:6,canonStatus:"regional species textual; count inferred",anchor:[140,1900],model:"deer.glb"},
  {id:"valley-deer-south",species:"deer",zone:"forest-edge",count:6,canonStatus:"regional species textual; count inferred",anchor:[140,8000],model:"deer.glb"},
  {id:"valley-sheep",species:"sheep",zone:"rural-pasture",count:6,canonStatus:"Eldest community species; earlier placement inferred",anchor:[65,2050],model:"sheep.glb"},
  {id:"valley-goats",species:"goat",zone:"rural-pasture",count:4,canonStatus:"Eldest community species; earlier placement inferred",anchor:[70,8120],model:"goat.glb"},
  {id:"valley-donkey",species:"donkey",zone:"rural-road",count:1,canonStatus:"Eldest community species; earlier placement inferred",anchor:[roadX(2000)+8,2000],model:"donkey.glb"}
]);
// Future areas (Ivor, Cawley, Therinsford, deep Spine) require their own built sites,
// verified routes and approved visual candidates; never invent farm buildings here.
