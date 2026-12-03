// Reusable bounded vegetation residency. Placement is provided by region data;
// mesh/LOD creation is provided by an existing approved model owner.
export function createNearbyGroundCover({cellSize=32,radius=65,hysteresis=16,createField,sampleCell,maxAdds=2}){
 const resident=new Map();let elapsed=1,lastPosition=null;
 function drop(key){const cell=resident.get(key);cell?.field?.dispose();resident.delete(key);}
 function distance(ix,iz,x,z){return Math.hypot(Math.max(ix*cellSize-x,x-(ix+1)*cellSize,0),Math.max(iz*cellSize-z,z-(iz+1)*cellSize,0));}
 function update(x,z,camera,dt){
  if(!camera||!Number.isFinite(x)||!Number.isFinite(z))return;
  elapsed+=Math.max(0,dt||0);
  for(const {field} of resident.values())field?.update(camera,dt);
  if(elapsed<.22)return;elapsed=0;
  for(const [key,cell] of resident)if(distance(cell.ix,cell.iz,x,z)>radius+hysteresis)drop(key);
  const candidates=[];
  for(let ix=Math.floor((x-radius)/cellSize);ix<=Math.floor((x+radius)/cellSize);ix++)for(let iz=Math.floor((z-radius)/cellSize);iz<=Math.floor((z+radius)/cellSize);iz++){
   const key=ix+":"+iz,d=distance(ix,iz,x,z);if(d<=radius&&!resident.has(key))candidates.push({key,ix,iz,d});
  }
  candidates.sort((a,b)=>a.d-b.d||a.ix-b.ix||a.iz-b.iz);
  let adds=0;
  for(const c of candidates){const spots=sampleCell(c.ix,c.iz,cellSize);if(!spots.length){resident.set(c.key,{...c,field:null,count:0});continue;}
   const field=createField(spots);if(!field)continue;resident.set(c.key,{...c,field,count:spots.length});field.update(camera,.22);if(++adds>=maxAdds)break;
  }
  lastPosition=[x,z];
 }
 return {update,dispose(){for(const key of [...resident.keys()])drop(key);},snapshot:()=>({residentCells:[...resident.values()].filter(c=>c.field).length,instances:[...resident.values()].reduce((n,c)=>n+c.count,0),lastPosition})};
}
