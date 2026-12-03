// Bounded local navigation for household routines. Static geometry defines the
// route; the existing NPC mover still checks other actors and dynamic blockers.
const finite=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function intersects(a,b,c,r){
 let lo=0,hi=1;
 for(const [i,min,max] of [[0,c.minX-r,c.maxX+r],[1,c.minZ-r,c.maxZ+r]]){
  const d=b[i]-a[i];
  if(Math.abs(d)<1e-9){if(a[i]<min||a[i]>max)return false;continue;}
  let x=(min-a[i])/d,y=(max-a[i])/d;if(x>y)[x,y]=[y,x];
  lo=Math.max(lo,x);hi=Math.min(hi,y);if(lo>hi)return false;
 }
 return true;
}
export function planHouseholdPath(start,goal,colliders,{radius=.28,step=.32,maxNodes=7000,padding=10,maxDistance=100}={}){
 if(!finite(start)||!finite(goal)||dist(start,goal)>maxDistance||step<.2||radius<0)return null;
 const minX=Math.min(start[0],goal[0])-padding,maxX=Math.max(start[0],goal[0])+padding;
 const minZ=Math.min(start[1],goal[1])-padding,maxZ=Math.max(start[1],goal[1])+padding;
 const r=radius+.025;
 const boxes=colliders.filter(c=>c?.active!==false&&[c?.minX,c?.maxX,c?.minZ,c?.maxZ].every(Number.isFinite)&&c.maxX+r>=minX&&c.minX-r<=maxX&&c.maxZ+r>=minZ&&c.minZ-r<=maxZ);
 const clear=(a,b)=>!boxes.some(c=>intersects(a,b,c,r));
 if(!clear(start,start)||!clear(goal,goal))return null;
 if(clear(start,goal))return [[...goal]];
 const key=(x,z)=>x+","+z,point=(x,z)=>[start[0]+x*step,start[1]+z*step];
 const heap=[],best=new Map();
 function push(v){let i=heap.length;heap.push(v);while(i){const p=(i-1)>>1;if(heap[p].f<=v.f)break;heap[i]=heap[p];i=p;}heap[i]=v;}
 function pop(){const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=last.f)break;heap[i]=heap[c];i=c;}heap[i]=last;}return first;}
 const first={x:0,z:0,p:start,g:0,f:dist(start,goal),parent:null};push(first);best.set("0,0",0);
 let end=null;
 for(let visited=0;heap.length&&visited<maxNodes;visited++){
  const n=pop();if(n.g!==best.get(key(n.x,n.z)))continue;
  if(clear(n.p,goal)){end=n;break;}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const x=n.x+dx,z=n.z+dz,p=point(x,z),g=n.g+Math.hypot(dx,dz)*step,k=key(x,z);
   if(p[0]<minX||p[0]>maxX||p[1]<minZ||p[1]>maxZ||g>=(best.get(k)??Infinity)||!clear(n.p,p))continue;
   best.set(k,g);push({x,z,p,g,f:g+dist(p,goal),parent:n});
  }
 }
 if(!end)return null;
 const raw=[goal];for(let n=end;n?.parent;n=n.parent)raw.push(n.p);raw.reverse();
 const route=[];let from=start;
 for(let i=0;i<raw.length;){let j=raw.length-1;while(j>i&&!clear(from,raw[j]))j--;route.push([...raw[j]]);from=raw[j];i=j+1;}
 return route;
}
export function householdWalk(runtime,actor,goal,dt,cache){
 const p=actor.group.position,from=[p.x,p.z];
 if(!finite(goal)||!Number.isFinite(dt)||dt<=0)return "blocked";
 const radius=actor.radius??.28,changed=!cache.goal||dist(cache.goal,goal)>.015;
 if(changed){cache.goal=[...goal];cache.route=null;cache.retry=0;cache.stuck=0;}
 if(dist(from,goal)<.035&&!runtime._blocked(actor,goal[0],goal[1])){
  p.x=goal[0];p.z=goal[1];actor.moving=false;return "arrived";
 }
 cache.retry=Math.max(0,(cache.retry||0)-dt);
 if(!cache.route?.length&&cache.retry===0){
  cache.route=planHouseholdPath(from,goal,runtime.colliders||[],{radius});cache.retry=.5;
 }
 if(!cache.route?.length){actor.moving=false;cache.stuck=(cache.stuck||0)+dt;return cache.stuck>4?"blocked":"waiting";}
 let next=cache.route[0],d=dist(from,next);
 if(d<.065){cache.route.shift();next=cache.route[0]||goal;d=dist(from,next);}
 if(d<1e-6){actor.moving=false;return "waiting";}
 const dx=next[0]-p.x,dz=next[1]-p.z,amount=Math.min(d,actor.speed*dt);
 actor.moving=runtime._move(actor,dx/d*amount,dz/d*amount,dt);
 runtime._face(actor,dx,dz,dt);
 const progress=d-Math.hypot(next[0]-p.x,next[1]-p.z);
 cache.stuck=progress>.0001?0:(cache.stuck||0)+dt;
 if(cache.stuck>.7){cache.route=null;cache.retry=0;}
 if(cache.stuck>4)return "blocked";
 return actor.moving?"moving":"waiting";
}
