// Study existing field access corridors without changing terrain or vegetation.
export function surveyFieldAccess({roadX,heightAt,riverX,riverHalfWidth},k,{step=2,limit=.15}={}){
 const center=26065+k*130,offset=55+(k%2)*30,edge=offset-26;
 const minZ=center-80,maxZ=center+80,cols=Math.ceil((edge+4)/step)+1,rows=Math.floor((maxZ-minZ)/step)+1;
 const nodes=Array.from({length:cols*rows},(_,i)=>{const z=minZ+Math.floor(i/cols)*step,x=roadX(z)+(i%cols)*step;return{x,z,y:heightAt(x,z),valid:Math.abs(x-riverX(z))>riverHalfWidth(z)+8};});
 const cost=new Float64Array(nodes.length).fill(Infinity),prev=new Int32Array(nodes.length).fill(-1),heap=[];
 function push(i,d){let j=heap.length;heap.push([i,d]);while(j){const p=(j-1)>>1;if(heap[p][1]<=d)break;heap[j]=heap[p];j=p;}heap[j]=[i,d];}
 function pop(){const first=heap[0],last=heap.pop();if(heap.length){let j=0;while(j*2+1<heap.length){let c=j*2+1;if(c+1<heap.length&&heap[c+1][1]<heap[c][1])c++;if(heap[c][1]>=last[1])break;heap[j]=heap[c];j=c;}heap[j]=last;}return first;}
 for(let i=0;i<nodes.length;i+=cols)if(nodes[i].valid){cost[i]=0;push(i,0);}
 let target=-1,checked=0;
 while(heap.length){
  const [i,d]=pop();if(d!==cost[i])continue;const a=nodes[i],row=Math.floor(i/cols),col=i%cols;
  if(col*step>=edge+1&&Math.abs(a.z-center)<=40){target=i;break;}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   if(col+dx<0||col+dx>=cols||row+dz<0||row+dz>=rows)continue;
   const j=i+dx+dz*cols,b=nodes[j];if(!b.valid)continue;
   const length=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(length/.25);let previous=a.y,max=0,ok=true;
   for(let q=1;q<=n;q++){const f=q/n,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f,y=heightAt(x,z);checked++;if(Math.abs(x-riverX(z))<=riverHalfWidth(z)+8){ok=false;break;}max=Math.max(max,Math.abs(y-previous)/(length/n));previous=y;if(max>limit){ok=false;break;}}
   if(!ok)continue;
   const next=d+length*(1+max*3);if(next<cost[j]){cost[j]=next;prev[j]=i;push(j,next);}
  }
 }
 if(target<0)return {k,limit,checked,path:[],length:0};
 const path=[];for(let i=target;i>=0;i=prev[i]){const n=nodes[i];path.push([n.x,n.y,n.z]);}path.reverse();
 return {k,limit,checked,path,length:path.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-path[i][0],p[2]-path[i][2]),0)};
}
