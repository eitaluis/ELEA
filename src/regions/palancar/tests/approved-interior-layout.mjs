import {TAVERN_STORAGE,FORGE_TOOLS,BARN_STORAGE,homeStorage,footprint} from "../elea/modules/approved-interior-layout.js";
import {COMMERCIAL,isClear} from "../elea/modules/commercial-navigation.js";
let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
const solid=(p,i)=>{const [w,d]=footprint(p);return ["approved-"+i,p.x,p.z,w,d];};
const tav={...COMMERCIAL.tavern,solids:[...COMMERCIAL.tavern.solids,...TAVERN_STORAGE.map(solid)]};
function checkSolid(c,items){for(const [i,p] of items.entries()){const [w,d]=footprint(p);ok(Math.abs(p.x)+w/2<c.size[0]/2-.225&&Math.abs(p.z)+d/2<c.size[1]/2-.225,"prop within walls "+i);for(const [id,x,z,sx,sz] of c.solids){ok(Math.abs(x-p.x)>=(w+sx)/2||Math.abs(z-p.z)>=(d+sz)/2,"prop overlap "+id);}}for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const p=items[i],q=items[j],[w,d]=footprint(p),[W,D]=footprint(q);ok(Math.abs(p.x-q.x)>=(w+W)/2||Math.abs(p.z-q.z)>=(d+D)/2,"props overlap");}}
checkSolid(COMMERCIAL.tavern,TAVERN_STORAGE);
for(let i=0;i<tav.stations.length;i++){const [x,z]=tav.stations[i],[X,Z]=tav.stations[(i+1)%tav.stations.length],n=Math.ceil(Math.hypot(X-x,Z-z)/.025)||1;for(let q=0;q<=n;q++)ok(isClear(tav,x+(X-x)*q/n,z+(Z-z)*q/n,.34),"Morn route");}
function reachable(c,start,targets,tolerance=.20){const valid=(x,z)=>isClear(c,x,z,.34);const queue=[[Math.round(start[0]*10),Math.round(start[1]*10)]],seen=new Set([queue[0].join(",")]);ok(valid(queue[0][0]/10,queue[0][1]/10),"start");for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,k=X+","+Z;if(!seen.has(k)&&valid(X/10,Z/10)){seen.add(k);queue.push([X,Z]);}}}for(const [x,z] of targets)ok(queue.some(([X,Z])=>Math.hypot(X/10-x,Z/10-z)<tolerance),"target blocked "+x+","+z);}
reachable(tav,[0,4.1],tav.stations.map(p=>p.slice(0,2)).concat([[-3.25,-1.65],[1,-.32],[-.8,1.6],[3,1.6]]));
const barn={size:[10,8],solids:[["stall1",-2.35,-2.5,2.6,1.9],["stall2",-2.35,-.1,2.6,1.9],["wagon",2.5,1.7,1.9,2.3]]};
checkSolid(barn,BARN_STORAGE);
reachable({...barn,solids:[...barn.solids,...BARN_STORAGE.map(solid)]},[4.25,0],[[0,0],[1.4,1.7],[2.75,-1.9],[.95,-1.9]]);
const homes=[["west",8.6,7.3],["east",7.8,6.8],["south",8.1,7],["northwest",8.8,7.5],["southeast",8,7]];
for(const [id,w,d] of homes){const base={size:[w,d],solids:[["table",-w*.18,-d*.08,1.35,.9],["chair",w*.22,d*.08,.76,.72],["bed",w*.22,-d*.28,1.55,2.25],["hearth",-w*.29,-d*.29,1.05,.82],["chest",-w*.30,d*.19,1.05,.68]]},floor=homeStorage("carvahall-home-"+id,w,d).filter(p=>p.solid);checkSolid(base,floor);reachable({...base,solids:[...base.solids,...floor.map(solid)]},[0,d/2-.7],[[w*.22-1.2,-d*.28],[w*.22,d*.08-.76],[-w*.29,-d*.29+.9]],.48);}
console.log({checks});
