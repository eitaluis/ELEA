// Preserve deterministic placement data; allocate only nearby visual cells.
export function selectResidentCells(cells,p,range,resident,{budget=4,hysteresis=64}={}){
 const distance=c=>Math.hypot(Math.max(c.minX-p.x,0,p.x-c.maxX),Math.max(c.minZ-p.z,0,p.z-c.maxZ));
 const drop=[...resident].filter(k=>!cells.has(k)||distance(cells.get(k))>range+hysteresis);
 const add=[...cells].filter(([k,c])=>!resident.has(k)&&distance(c)<=range).sort((a,b)=>distance(a[1])-distance(b[1])).slice(0,budget).map(([k])=>k);
 return {drop,add};
}

// Conservative horizontal camera cone: cell radius accounts for corners, near ring
// prevents popping at the player's feet, wider retention cone prevents churn.
export function cameraCellVisible(c,p,d,{near=24,halfAngle=75}={}){
 const x=(c.minX+c.maxX)/2-p.x,z=(c.minZ+c.maxZ)/2-p.z;
 const radius=Math.hypot(c.maxX-c.minX,c.maxZ-c.minZ)/2,dist=Math.hypot(x,z),len=Math.hypot(d.x,d.z);
 if(dist<=near+radius||len<.001)return true;
 const angle=Math.acos(Math.max(-1,Math.min(1,(x*d.x+z*d.z)/(dist*len))));
 return angle<=halfAngle*Math.PI/180+Math.asin(Math.min(1,radius/dist));
}
export function selectCameraCells(cells,p,d,range,resident,{budget=1,hysteresis=32,maxResident=24,near=24}={}){
 const distance=c=>Math.hypot(Math.max(c.minX-p.x,0,p.x-c.maxX),Math.max(c.minZ-p.z,0,p.z-c.maxZ));
 const desired=[...cells].filter(([k,c])=>distance(c)<=range&&cameraCellVisible(c,p,d,{near})).sort((a,b)=>distance(a[1])-distance(b[1])).slice(0,maxResident).map(([k])=>k);
 const keep=new Set(desired),drop=[...resident].filter(k=>!cells.has(k)||distance(cells.get(k))>range+hysteresis||!cameraCellVisible(cells.get(k),p,d,{near,halfAngle:100}));
 const dropped=new Set(drop),remaining=[...resident].filter(k=>!dropped.has(k));
 const add=desired.filter(k=>!resident.has(k)).slice(0,budget);
 // Enforce ceiling even when rotating or moving into a new dense area.
 while(remaining.length+add.length>maxResident){const candidates=remaining.filter(k=>!keep.has(k));const k=(candidates.length?candidates:remaining).sort((a,b)=>distance(cells.get(b))-distance(cells.get(a)))[0];if(k===undefined)break;drop.push(k);remaining.splice(remaining.indexOf(k),1);}
 return {drop,add};
}
