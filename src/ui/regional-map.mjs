// Technical map: actual local terrain, not a canonical atlas or new 3D render.
export function mapProjection(bounds,width,height,padding=28){
 const [x0,z0,x1,z1]=bounds,scale=Math.min((width-2*padding)/(x1-x0),(height-2*padding)/(z1-z0));
 const left=(width-(x1-x0)*scale)/2,top=(height-(z1-z0)*scale)/2;
 return {scale,left,top,width:(x1-x0)*scale,height:(z1-z0)*scale,point:(x,z)=>[left+(x-x0)*scale,top+(z-z0)*scale]};
}
export function localMapBounds(bounds,position,radius=350){
 const [x0,z0,x1,z1]=bounds,[x,,z]=position,w=Math.min(radius*2,x1-x0),h=Math.min(radius*2,z1-z0),a=Math.max(x0,Math.min(x1-w,x-w/2)),b=Math.max(z0,Math.min(z1-h,z-h/2));return [a,b,a+w,b+h];
}
const valid=p=>Array.isArray(p)&&p.length>=3&&p.every(Number.isFinite);
export const destinationLabel=d=>String(d.label||"Local").replace(/\(blockout\)/gi,"(em construção)");
export function mapHit(markers,x,y,radius=12){
 const hits=markers.filter(m=>Math.hypot(m.x-x,m.y-y)<=radius);
 return hits.length===1&&hits[0].available!==false?hits[0].key:null; // overlapping points must be chosen from the list
}
export function createRegionalMap({read,available=()=>[],travel=()=>false}){
 let view=null,background=null,cacheKey="",poseKey="",mode="region",timer=0,ctx=null,canvas=null,status=null,list=null,markers=[],legendKey="";
 function renderBase(data,bounds,projection){
  const w=canvas.width,h=canvas.height,base=document.createElement("canvas");base.width=w;base.height=h;const c=base.getContext("2d");if(!c)return null;
  c.fillStyle="#101a1b";c.fillRect(0,0,w,h);
  const cols=Math.max(12,Math.min(96,Math.round(projection.width/4))),rows=Math.max(12,Math.min(160,Math.round(projection.height/4)));
  const heights=new Float32Array(cols*rows),[x0,z0,x1,z1]=bounds;let low=Infinity,high=-Infinity;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const y=data.heightAt(x0+(i+.5)/cols*(x1-x0),z0+(j+.5)/rows*(z1-z0));heights[j*cols+i]=y;if(Number.isFinite(y)){low=Math.min(low,y);high=Math.max(high,y);}}
  const range=Math.max(30,high-low),cw=projection.width/cols,ch=projection.height/rows,step=Math.max(10,Math.pow(10,Math.floor(Math.log10(range/6))));
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const y=heights[j*cols+i];if(!Number.isFinite(y))continue;const v=(y-low)/range,dx=heights[j*cols+Math.min(cols-1,i+1)]-heights[j*cols+Math.max(0,i-1)],dz=heights[Math.min(rows-1,j+1)*cols+i]-heights[Math.max(0,j-1)*cols+i],light=Math.max(-12,Math.min(12,(dx-dz)*.16)),shade=Math.floor(y/step)!==Math.floor(heights[j*cols+Math.min(cols-1,i+1)]/step)?-8:0;
   const rgb=[Math.round(48+v*100+light+shade),Math.round(69+v*83+light+shade),Math.round(54+v*81+light+shade)];c.fillStyle="rgb("+rgb.join(",")+")";c.fillRect(projection.left+i*cw,projection.top+j*ch,cw+.6,ch+.6);
  }
  c.save();c.beginPath();c.rect(projection.left,projection.top,projection.width,projection.height);c.clip();
  for(const feature of data.features||[]){if(!Array.isArray(feature.points))continue;c.beginPath();let first=true;for(const point of feature.points){if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))continue;const [x,y]=projection.point(...point);if(first){c.moveTo(x,y);first=false;}else c.lineTo(x,y);}c.strokeStyle=feature.kind==="water"?"#80b7cc":"#d5bd85";c.lineWidth=feature.kind==="water"?2:1.2;c.stroke();}
  c.restore();c.strokeStyle="#b8aa8055";c.strokeRect(projection.left,projection.top,projection.width,projection.height);
  c.fillStyle="#e0d2ab";c.font="12px system-ui";c.textAlign="left";c.fillText("−Z ↑",12,17);
  const bar=Math.pow(10,Math.floor(Math.log10(90/projection.scale)));const len=bar*projection.scale;
  c.fillRect(14,h-19,len,2);c.fillText(bar>=1000?(bar/1000)+" km":bar+" m",14,h-24);
  return base;
 }
 function draw(force=false){
  const data=read();if(!canvas||!ctx||!data||!valid(data.position)||!Array.isArray(data.bounds)||data.bounds.length!==4)return;
  const pose=data.id+"|"+mode+"|"+data.position.map(v=>v.toFixed(2)).join("|")+"|"+(data.yaw||0).toFixed(3);if(!force&&pose===poseKey)return;poseKey=pose;
  const bounds=mode==="local"?localMapBounds(data.bounds,data.position,Math.min(350,Math.max(data.bounds[2]-data.bounds[0],data.bounds[3]-data.bounds[1])/3)):data.bounds;
  const projection=mapProjection(bounds,canvas.width,canvas.height);
  const key=data.id+"|"+bounds.map(v=>Math.round(v/20)).join("|")+"|"+mode;
  if(force||key!==cacheKey||!background){background=renderBase(data,bounds,projection);cacheKey=key;view={bounds:[...bounds],projection};}
  if(!background||!view)return;const pr=view.projection;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(background,0,0);
  const entries=(data.destinations||[]).filter(d=>valid(d.position)&&d.id!=="guided-flight");
  const inView=d=>d.position[0]>=view.bounds[0]&&d.position[0]<=view.bounds[2]&&d.position[2]>=view.bounds[1]&&d.position[2]<=view.bounds[3];
  const safe=new Set(available().map(d=>d.key));markers=[];
  for(const d of entries.filter(inView)){const [x,y]=pr.point(d.position[0],d.position[2]);ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fillStyle=safe.has(d.key)?"#142024":"#404040";ctx.fill();ctx.strokeStyle=safe.has(d.key)?"#dfc893":"#999999";ctx.lineWidth=1;ctx.stroke();ctx.fillStyle="#f6e7bd";ctx.font="9px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(d.key),x,y);markers.push({key:d.key,x,y,available:safe.has(d.key)});}
  const [x,y]=pr.point(data.position[0],data.position[2]);ctx.save();ctx.translate(x,y);ctx.rotate(-(data.yaw||0));ctx.beginPath();ctx.moveTo(0,11);ctx.lineTo(-7,-6);ctx.lineTo(0,-3);ctx.lineTo(7,-6);ctx.closePath();ctx.fillStyle="#fff4ce";ctx.strokeStyle="#121b1e";ctx.lineWidth=2;ctx.stroke();ctx.fill();ctx.restore();
  ctx.fillStyle="#fff4ce";ctx.font="bold 12px system-ui";ctx.textAlign="left";ctx.textBaseline="bottom";ctx.fillText("VOCÊ",Math.min(canvas.width-54,x+10),Math.max(18,y-9));
  status.textContent="Você está em "+data.label+" · X "+Math.round(data.position[0])+" m · Z "+Math.round(data.position[2])+" m · altitude "+Math.round(data.position[1])+" m";
  const nextLegend=entries.map(d=>d.key+":"+destinationLabel(d)+":"+safe.has(d.key)).join("|");
  if(force||nextLegend!==legendKey){legendKey=nextLegend;list.replaceChildren();for(const d of entries){
   const item=document.createElement("button");item.type="button";item.disabled=!safe.has(d.key);
   item.textContent=d.key+" · "+destinationLabel(d)+(item.disabled?" · acesso indisponível":"");
   item.onclick=()=>travel(d.key);list.append(item);
  }}

 }
 function mount(parent){close();mode="region";const controls=document.createElement("div");controls.className="regional-map-controls";const create=(label,value)=>{const button=document.createElement("button");button.type="button";button.textContent=label;button.setAttribute("aria-pressed",String(mode===value));button.onclick=()=>{mode=value;for(const child of controls.children)child.setAttribute("aria-pressed",String(child===button));draw(true);};controls.append(button);};create("Região inteira","region");create("Minha área","local");parent.append(controls);
  canvas=document.createElement("canvas");canvas.width=800;canvas.height=520;canvas.className="regional-map-canvas";canvas.setAttribute("aria-label","Mapa topográfico local com posição do jogador");ctx=canvas.getContext("2d");status=document.createElement("p");status.className="regional-map-position";list=document.createElement("div");list.className="regional-map-legend";const note=document.createElement("p");note.textContent="Mapa técnico do terreno construído · eixo −Z para cima · números são pontos de exploração, não viagens narrativas. Selecione um destino na lista ou toque em um marcador isolado. Marcadores indisponíveis não permitem salto.";canvas.addEventListener("click",e=>{const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;const key=mapHit(markers,(e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height);if(key!==null)travel(key);});parent.append(canvas,status,note,list);if(!ctx){status.textContent="Mapa 2D indisponível neste navegador.";return;}draw(true);timer=window.setInterval(()=>draw(),350);
 }
 function close(){if(timer)window.clearInterval(timer);timer=0;canvas=ctx=status=list=null;background=null;view=null;cacheKey=poseKey=legendKey="";markers=[];}
 return {mount,close,snapshot:()=>({open:!!canvas,mode,bounds:view?.bounds||null})};
}
