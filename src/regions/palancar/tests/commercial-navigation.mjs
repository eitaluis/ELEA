import {COMMERCIAL,isClear,commercialRoute} from "../elea/modules/commercial-navigation.js";
let checks=0;const ok=(v,m)=>{checks++;if(!v)throw Error(m)};
const results={};
for(const [key,c] of Object.entries(COMMERCIAL)){
 const points=c.stations;
 for(let i=0;i<points.length;i++){const [x,z]=points[i],[X,Z]=points[(i+1)%points.length];const steps=Math.ceil(Math.hypot(X-x,Z-z)/.025)||1;for(let j=0;j<=steps;j++){let f=j/steps;ok(isClear(c,x+(X-x)*f,z+(Z-z)*f,.34),key+" path "+i+" "+j);}}
 const entry=[0,Math.floor((c.size[1]/2-.63)*10)],queue=[entry],seen=new Set([entry.join(",")]);ok(isClear(c,entry[0]/10,entry[1]/10),"entrance "+key);
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz,k=xx+","+zz;if(!seen.has(k)&&isClear(c,xx/10,zz/10)){seen.add(k);queue.push([xx,zz]);}}}
 for(const [x,z] of points)ok(queue.some(([xx,zz])=>Math.hypot(xx/10-x,zz/10-z)<.18),"station inaccessible "+key);
 const approach={forge:[[-3.65,2.23],[1.25,1.25]],tavern:[[-3.25,-1.65],[1,-.32],[-.8,1.6],[3,1.6]],butcher:[[2.45,1.65],[1.7,-1.6]]}[key];
 for(const [x,z] of approach){ok(isClear(c,x,z),"approach blocked "+key);ok(queue.some(([xx,zz])=>Math.hypot(xx/10-x,zz/10-z)<.18),"approach inaccessible "+key);}
 ok(commercialRoute(key).length===points.length,"route export");
 results[key]={stations:points.length,connectedGridSamples:queue.length};
}
console.log({checks,results});
