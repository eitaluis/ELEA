// Render-only deterministic bins. No changes to asset, terrain/collision or instance transforms.
export function cellsForPlacement(key,spots,{enabled=false,cellSize=100}={}){
 if(!enabled||!["boulder","outcrop","log"].includes(key)||!(cellSize>0))return [spots];
 const cells=new Map();
 for(const p of spots){
  const id=Math.floor(p.x/cellSize)+":"+Math.floor(p.z/cellSize);
  if(!cells.has(id))cells.set(id,[]);
  cells.get(id).push(p);
 }
 return [...cells.values()];
}
