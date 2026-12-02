// Technical navigation for existing commercial layouts; production coordinates, not canon.
export const COMMERCIAL={
 forge:{center:[-13,-40],size:[11.5,9],door:1.55,solids:[
 ["hearth",-2.65,-2.52,2.15,1.21],["anvil",1.25,.25,1,.9],["brine",-.85,.42,.96,.96],["workbench",-1.65,-.55,2,.8],["bellows",-3.65,1.2,1.15,.72],["tools",3.67,-.52,1.35,.22]],
 stations:[[1.25,1.25,18,"work",0],[.18,1.25,1,"idle",0],[.18,-1.48,1,"idle",0],[-1.65,-1.48,7,"work",0],[.18,-1.48,1,"idle",0],[.18,2.23,1,"idle",0],[-2.15,2.23,3,"idle",0],[-2.15,2.6,1,"idle",0],[1.25,2.6,1,"idle",0]]},
 tavern:{center:[-13,39],size:[13,10],door:1.55,solids:[
 ["bar",-3.25,-2.6,4.95,.98],["table-a",1,-2.45,1.65,1.05],["table-b",1.1,1.6,1.55,1],["chair-a",1,-1.22,.76,.72],["chair-b",.1,1.6,.72,.76],["chair-c",2.1,1.6,.72,.76],["fireplace",4.15,-2.84,1,.92],["staves",4.4,1.425,.14,1]],
 stations:[[-3.25,-3.85,17,"work",0],[-.30,-3.85,1,"idle",0],[-.30,0,1,"idle",0],[-1.15,0,1,"idle",0],[-1.15,1.6,7,"work",-Math.PI/2],[-1.15,3,5,"idle",0],[-1.15,0,1,"idle",0],[-.30,0,1,"idle",0],[-.30,-3.85,1,"idle",0]]},
 butcher:{center:[22,41],size:[8.5,7.8],door:1.55,solids:[
 ["fireplace",-2.65,.69,1.5,.83],["counter",2.45,.75,3.58,.92],["worktable",1.7,-2.55,2,.95],["shelf",-2.45,-2.55,1.4,.35]],
 partitions:[["partition-left",-2.175,-.9,3.85,.28],["partition-right",2.525,-.9,3.15,.28]],
 stations:[[2.45,-.25,20,"work",Math.PI],[.35,-.25,1,"idle",0],[.35,-1.60,1,"idle",0],[1.7,-1.60,10,"work",0],[.35,-1.60,1,"idle",0],[.35,-.25,1,"idle",0]]}
};
export function commercialRoute(key){const c=COMMERCIAL[key];return c.stations.map(([x,z,...rest])=>[x+c.center[0],z+c.center[1],...rest]);}
export function isClear(c,x,z,r=.34){const [w,d]=c.size;return Math.abs(x)<w/2-.225-r&&Math.abs(z)<d/2-.225-r&&!([...c.solids,...(c.partitions||[])].some(([,cx,cz,sx,sz])=>Math.abs(x-cx)<sx/2+r&&Math.abs(z-cz)<sz/2+r));}
