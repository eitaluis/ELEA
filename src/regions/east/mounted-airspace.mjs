// Private mounted QA: account for actual forest geometry above trunk collision.
// Cells keep repeated controller probes proportional to local trees, not the whole forest.
// Envelopes measured across both existing canopy LODs. Same transform as scene.js.
const SPAN=[7.05,7.68,6.65,7.10], HEIGHT=[1.041,1.046,1.013,1.013];
const CELL=64, key=(x,z)=>x+":"+z;
export function forestFlightCanopy(trees,heightAt){
 const cells=new Map();
 for(const tree of trees){
  const {x,z,radius,h}=tree,y=heightAt(x,z);
  if(![x,z,radius,h,y].every(Number.isFinite))continue;
  const r=(SPAN[tree.variant]??7.68)*radius+1, top=y+(HEIGHT[tree.variant]??1.046)*h+3;
  for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)
   for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){
    const id=key(i,j),list=cells.get(id)||[];
    list.push({x,z,r,top});cells.set(id,list);
   }
 }
 return (x,z,radius)=>{
  let top=-Infinity;
  for(let i=Math.floor((x-radius)/CELL);i<=Math.floor((x+radius)/CELL);i++)
   for(let j=Math.floor((z-radius)/CELL);j<=Math.floor((z+radius)/CELL);j++)
    for(const t of cells.get(key(i,j))||[])
     if(t.top>top&&Math.hypot(x-t.x,z-t.z)<radius+t.r)top=t.top;
  return top;
 };
}
