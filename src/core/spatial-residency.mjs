// Preserve deterministic placement data; allocate only nearby visual cells.
export function selectResidentCells(cells,p,range,resident,{budget=4,hysteresis=64}={}){
 const distance=c=>Math.hypot(Math.max(c.minX-p.x,0,p.x-c.maxX),Math.max(c.minZ-p.z,0,p.z-c.maxZ));
 const drop=[...resident].filter(k=>!cells.has(k)||distance(cells.get(k))>range+hysteresis);
 const add=[...cells].filter(([k,c])=>!resident.has(k)&&distance(c)<=range).sort((a,b)=>distance(a[1])-distance(b[1])).slice(0,budget).map(([k])=>k);
 return {drop,add};
}
