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
export function buildMapCatalog(data){
 const entries=new Map(),valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),pretty=id=>String(id).replace(/[-_]/g," ").replace(/^./,c=>c.toUpperCase());
 const add=(id,label,position,extra={})=>{if(!id||!valid(position))return;const old=entries.get(id);entries.set(id,{...old,id,label:label||old?.label||pretty(id),position:old?.position||position,...extra});};
 for(const p of data.points||[])add(p.id,p.name||p.label,p.position,{category:p.category||"ponto de interesse",status:p.status||""});
 for(const d of data.destinations||[])if(d.id!=="guided-flight")add(d.id,d.label,d.position,{key:d.key,category:entries.get(d.id)?.category||"destino",status:d.technical?"technical":entries.get(d.id)?.status||""});
 for(const z of data.zones||[]){if(!z.id||!Array.isArray(z.bounds)||z.bounds.length!==4||!z.bounds.every(Number.isFinite)||!Number.isFinite(z.floorY))continue;
  const parent=entries.get(z.id)||entries.get(z.id==="garrow-house"?"garrow-farm-house":z.id+"-entrance"),[a,b,c,d]=z.bounds;
  const name=data.zoneLabels?.[z.id]||z.label||parent?.label||pretty(z.id);
  add("interior:"+z.id,name+" · interior",[(a+c)/2,z.floorY,(b+d)/2],{category:"interior",status:z.detailStatus||"",parentId:parent?.id||null,sourceId:z.id});
  for(const level of z.previewLevels||[])if(valid(level.position))add("level:"+z.id+":"+level.id,level.label||level.name||pretty(level.id),level.position,{category:"nível técnico",status:"technical-preview",parentId:"interior:"+z.id,sourceId:z.id});
 }
 const groups=(data.groups||[]).map(g=>({...g,items:[]})),other={id:"other",label:"Outros pontos registrados",items:[]};
 for(const e of entries.values()){const id=e.sourceId||e.id;(groups.find(g=>g.prefixes.some(p=>id===p||id.startsWith(p+"-")))||other).items.push(e);}
 return [...groups,other].filter(g=>g.items.length).map(g=>({...g,items:g.items.sort((a,b)=>a.label.localeCompare(b.label,"pt-BR"))}));
}
export function filterMapCatalog(groups,query){
 const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim(),words=norm(query).split(/\s+/).filter(Boolean);
 return groups.map(g=>({...g,items:g.items.filter(e=>words.every(t=>norm([g.label,e.label,e.id,e.category].join(" ")).includes(t)))})).filter(g=>g.items.length);
}
export function filterAtlasRegions(regions,query){return (regions||[]).map(r=>({...r,groups:filterMapCatalog(r.groups.map(g=>({...g,label:r.label+" · "+g.label})),query)})).filter(r=>r.groups.length);}
export function mapDistance(from,to){
 if(!Array.isArray(from)||!Array.isArray(to)||from.length!==3||to.length!==3||![...from,...to].every(Number.isFinite))return null;
 const dx=to[0]-from[0],dz=to[2]-from[2],meters=Math.hypot(dx,dz),degrees=(Math.atan2(dx,-dz)*180/Math.PI+360)%360;
 return {meters,degrees,direction:meters<1?"Aqui":["N","NE","L","SE","S","SO","O","NO"][Math.round(degrees/45)%8]};
}
export function atlasFrames(data){
 const validBounds=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[2]>b[0]&&b[3]>b[1];
 const id=String(data.id).split(":")[0],active={id,label:data.label,bounds:data.bounds,active:true};
 return [active,...(data.atlas||[]).filter(r=>r.id!==id).map(r=>({id:r.id,label:r.label,bounds:r.bounds,active:false}))].filter(r=>validBounds(r.bounds));
}
export function createRegionalMap({read,available=()=>[],travel=()=>false,regionOptions=()=>[],openRegion=()=>false}){
 let view=null,background=null,cacheKey="",poseKey="",mode="region",timer=0,ctx=null,canvas=null,status=null,list=null,markers=[],legendKey="",selected=null,query="",selectionEl=null,groups=[],safe=new Set(),focusPoint=null,opened=new Set(),controls=null,atlasActions=null,atlasSelected=null,atlasHits=[],radius=350,zoomButtons=[],distanceLine=null,detailKey="";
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
  for(const feature of data.features||[]){if(!Array.isArray(feature.points))continue;c.beginPath();let first=true;for(const point of feature.points){if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))continue;const [x,y]=projection.point(...point);if(first){c.moveTo(x,y);first=false;}else c.lineTo(x,y);}c.save();c.strokeStyle=feature.kind==="water"?"#80b7cc":"#d5bd85";c.lineWidth=feature.kind==="water"?2:1.2;if(feature.kind==="qa-route")c.setLineDash([5,4]);c.stroke();c.restore();}
  c.restore();c.strokeStyle="#b8aa8055";c.strokeRect(projection.left,projection.top,projection.width,projection.height);
  c.fillStyle="#e0d2ab";c.font="12px system-ui";c.textAlign="left";c.fillText("−Z ↑",12,17);
  const bar=Math.pow(10,Math.floor(Math.log10(90/projection.scale)));const len=bar*projection.scale;
  c.fillRect(14,h-19,len,2);c.fillText(bar>=1000?(bar/1000)+" km":bar+" m",14,h-24);
  return base;
 }
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
 function button(label,fn,disabled=false){const b=el("button","",label);b.type="button";b.disabled=disabled;b.onclick=fn;return b;}
 function modeButtons(){for(const b of controls?.querySelectorAll("[data-map-mode]")||[])b.setAttribute("aria-pressed",String(b.dataset.mapMode===mode));for(const b of zoomButtons)b.disabled=mode==="atlas";if(atlasActions)atlasActions.hidden=mode!=="atlas";}
 function choose(entry){selected=entry.id;focusPoint=entry.position;radius=100;mode="focus";modeButtons();draw(true);for(const b of list.querySelectorAll("[data-map-id]"))b.setAttribute("aria-pressed",String(b.dataset.mapId===selected));}
 function directory(data){
  const visible=filterMapCatalog(groups,query),remote=filterAtlasRegions(data.atlas,query),planned=(data.planned||[]).filter(r=>filterMapCatalog([{label:"Planejado",items:[r]}],query).length),options=regionOptions(),next=JSON.stringify([data.id,visible.map(g=>[g.id,g.items.map(e=>[e.id,e.label,e.key,safe.has(e.key)])]),remote,planned,options.map(r=>[r.id,r.disabled])]);
  if(next===legendKey)return;legendKey=next;list.replaceChildren(el("p","map-index-count",visible.reduce((n,g)=>n+g.items.length,0)+" pontos na região atual"));list.append(el("h3","map-index-count",data.label+" · mapa ativo"));
  for(const g of visible){const group=el("details","region-group");group.open=!!query||opened.has(g.id)||(!opened.size&&g===visible[0]);group.ontoggle=()=>{if(!query){if(group.open)opened.add(g.id);else opened.delete(g.id);}};
   group.append(el("summary","",g.label+" · "+g.items.length));const items=el("div","map-index-items"),ids=new Set(g.items.map(e=>e.id));
   function append(e,depth=0){const b=button("",()=>choose(e));b.className="map-index-item";b.dataset.mapId=e.id;b.style.paddingInlineStart=(10+14*depth)+"px";b.setAttribute("aria-pressed",String(e.id===selected));b.append(el("strong","",destinationLabel(e)),el("small","",e.key!==undefined&&safe.has(e.key)?"Atalho "+e.key:e.category==="interior"?"Interior · localizar":e.category==="nível técnico"?"Nível técnico · localizar":e.key!==undefined?"Atalho indisponível":"Localizar no mapa"));items.append(b);for(const child of g.items.filter(v=>v.parentId===e.id))append(child,depth+1);}
   for(const e of g.items)if(!e.parentId||!ids.has(e.parentId))append(e);group.append(items);list.append(group);
  }if(!visible.length)list.append(el("p","","Nenhum resultado na região atual."));
  for(const r of remote){const section=el("details","region-group");section.open=!!query;section.append(el("summary","",r.label+" · consultar região"));const body=el("div","map-index-items"),option=options.find(o=>o.id===r.id);body.append(el("p","map-note","Índice de nomes · região não carregada. Coordenadas e acesso dependem da cena."));if(option)body.append(button(option.disabled?"Entrada indisponível neste modo":"Abrir região (prévia)",()=>openRegion(r.id),option.disabled));for(const g of r.groups){const sub=el("details","region-group");sub.open=!!query;sub.append(el("summary","",g.label+" · "+g.items.length));const items=el("div","map-index-items");for(const e of g.items)items.append(el("p","map-note",e.label));sub.append(items);body.append(sub);}section.append(body);list.append(section);}
  if(planned.length){const section=el("details","region-group");section.open=!!query;section.append(el("summary","","Locais planejados · sem cena"));const body=el("div","map-index-items");for(const p of planned)body.append(el("p","map-note",p.label+" · indisponível"));section.append(body);list.append(section);}
  if(!visible.length&&!remote.length&&!planned.length)list.append(el("p","","Nenhum local corresponde à busca."));
 }
 function showAtlas(data,entries){
  const frames=atlasFrames(data),options=regionOptions(),active=frames.find(r=>r.active);if(!frames.length)return;
  if(!frames.some(r=>r.id===atlasSelected))atlasSelected=active.id;
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#101a1b";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.textAlign="left";ctx.textBaseline="top";ctx.font="bold 19px system-ui";ctx.fillStyle="#e0d2ab";ctx.fillText("Quadros regionais · escalas locais",24,20);
  ctx.font="13px system-ui";ctx.fillText("Sem posição relativa ou rota global validada",24,48);
  atlasHits=[];markers=[];const width=(canvas.width-72)/frames.length;
  for(let i=0;i<frames.length;i++){const r=frames[i],x=24+i*(width+24),y=86,h=380,w=width,selected=r.id===atlasSelected;
   ctx.fillStyle="#132024";ctx.fillRect(x,y,w,h);ctx.strokeStyle=selected?"#dfc893":"#b8aa8060";ctx.lineWidth=selected?2:1;ctx.strokeRect(x,y,w,h);
   ctx.fillStyle="#e0d2ab";ctx.font="bold 17px system-ui";ctx.fillText(r.label,x+12,y+12,w-24);
   ctx.font="12px system-ui";ctx.fillText(r.active?"Região carregada":"Limites registrados · não carregada",x+12,y+38,w-24);
   const pr=mapProjection(r.bounds,w-24,h-108,12),ox=x+12,oy=y+66;
   ctx.fillStyle="#31463e";ctx.fillRect(ox+pr.left,oy+pr.top,pr.width,pr.height);ctx.strokeStyle="#b8aa80";ctx.strokeRect(ox+pr.left,oy+pr.top,pr.width,pr.height);
   if(r.active){ctx.save();ctx.beginPath();ctx.rect(ox+pr.left,oy+pr.top,pr.width,pr.height);ctx.clip();ctx.fillStyle="#dfc893";for(const e of entries){const [px,py]=pr.point(e.position[0],e.position[2]);ctx.fillRect(ox+px-1,oy+py-1,3,3);}const [px,py]=pr.point(data.position[0],data.position[2]);ctx.fillStyle="#fff4ce";ctx.beginPath();ctx.arc(ox+px,oy+py,4,0,Math.PI*2);ctx.fill();ctx.restore();}
   const [a,b,c,d]=r.bounds;ctx.font="12px system-ui";ctx.fillStyle="#e0d2ab";ctx.fillText(((c-a)/1000).toLocaleString("pt-BR")+" × "+((d-b)/1000).toLocaleString("pt-BR")+" km · extensão local",x+12,y+h-22,w-24);atlasHits.push({id:r.id,x,y,w,h});
  }
  view=null;canvas.dataset.mapView="atlas";status.textContent="Atlas técnico · áreas planejadas ainda não possuem coordenadas validadas.";
  const chosen=frames.find(r=>r.id===atlasSelected),option=options.find(r=>r.id===chosen.id),key="atlas|"+atlasSelected+"|"+options.map(r=>r.id+":"+r.disabled).join("|");
  if(detailKey!==key){detailKey=key;atlasActions.replaceChildren(...frames.map(r=>{const b=button(r.label,()=>{atlasSelected=r.id;draw(true);});b.setAttribute("aria-pressed",String(r.id===atlasSelected));return b;}));selectionEl.replaceChildren(el("strong","",chosen.label),el("small","",chosen.active?"Mapa topográfico da cena atual.":"Consulta de nomes disponível; não há terreno carregado."));if(chosen.active)selectionEl.append(button("Ver mapa regional",()=>{mode="region";modeButtons();draw(true);}));else if(option)selectionEl.append(button(option.disabled?"Entrada indisponível neste modo":"Abrir região (prévia)",()=>openRegion(chosen.id),option.disabled));}
  directory(data);
 }
 function draw(force=false){
  const data=read();if(!canvas||!ctx||!data||!valid(data.position)||!Array.isArray(data.bounds)||data.bounds.length!==4)return;
  const pose=data.id+"|"+mode+"|"+data.position.map(v=>v.toFixed(2)).join("|")+"|"+(data.yaw||0).toFixed(3);if(!force&&pose===poseKey)return;poseKey=pose;
  groups=buildMapCatalog(data);const entries=groups.flatMap(g=>g.items);safe=new Set(available().map(d=>d.key));const selectedEntry=entries.find(e=>e.id===selected);if(mode==="atlas"){showAtlas(data,entries);return;}
  const bounds=mode==="region"?data.bounds:localMapBounds(data.bounds,mode==="focus"&&focusPoint?focusPoint:data.position,radius);
  const projection=mapProjection(bounds,canvas.width,canvas.height),key=data.id+"|"+bounds.map(v=>v.toFixed(1)).join("|")+"|"+mode;
  if(key!==cacheKey||!background||!view){background=renderBase(data,bounds,projection);cacheKey=key;view={bounds:[...bounds],projection};}if(!background||!view)return;
  const pr=view.projection;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(background,0,0);canvas.dataset.mapView=mode;
  const inView=p=>p[0]>=view.bounds[0]&&p[0]<=view.bounds[2]&&p[2]>=view.bounds[1]&&p[2]<=view.bounds[3];
  markers=[];const cells=new Map();for(const d of entries.filter(e=>inView(e.position))){const [x,y]=pr.point(d.position[0],d.position[2]),cell=Math.round(x/18)+":"+Math.round(y/18);if(!cells.has(cell))cells.set(cell,[]);cells.get(cell).push({d,x,y});}
  for(const cluster of cells.values()){const target=cluster.find(a=>a.d.id===selected)||cluster[0],{d,x,y}=target,chosen=d.id===selected,n=cluster.length;
   ctx.beginPath();ctx.arc(x,y,chosen?9:7,0,Math.PI*2);ctx.fillStyle=chosen?"#ceb383":"#142024";ctx.fill();ctx.strokeStyle=chosen?"#fff4ce":"#dfc893";ctx.lineWidth=chosen?2:1;ctx.stroke();ctx.fillStyle=chosen?"#142024":"#f6e7bd";ctx.font="bold 10px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(n>1?String(n):d.key!==undefined&&safe.has(d.key)?String(d.key):"·",x,y);markers.push({x,y,entries:cluster.map(a=>a.d)});
   if(chosen){ctx.fillStyle="#fff4ce";ctx.font="bold 12px system-ui";ctx.textAlign=x>canvas.width*.65?"right":"left";ctx.textBaseline="bottom";ctx.fillText(destinationLabel(d),x+(x>canvas.width*.65?-12:12),Math.max(18,y-9),Math.min(260,canvas.width*.4));}
  }
  if(inView(data.position)){const [x,y]=pr.point(data.position[0],data.position[2]);ctx.save();ctx.translate(x,y);ctx.rotate(-(data.yaw||0));ctx.beginPath();ctx.moveTo(0,11);ctx.lineTo(-7,-6);ctx.lineTo(0,-3);ctx.lineTo(7,-6);ctx.closePath();ctx.fillStyle="#fff4ce";ctx.strokeStyle="#121b1e";ctx.lineWidth=2;ctx.stroke();ctx.fill();ctx.restore();ctx.fillStyle="#fff4ce";ctx.font="bold 11px system-ui";ctx.textAlign="left";ctx.textBaseline="bottom";ctx.fillText("VOCÊ",Math.min(canvas.width-45,x+10),Math.max(18,y-9));}
  status.textContent="Você está em "+data.label+" · altitude "+Math.round(data.position[1])+" m"+((data.features||[]).some(f=>f.kind==="qa-route")?" · Tracejado: direção técnica para a floresta, não uma estrada.":"");
  directory(data);
  if(force&&selectionEl){detailKey="";distanceLine=null;selectionEl.replaceChildren();if(selectedEntry){selectionEl.append(el("strong","",destinationLabel(selectedEntry)),el("small","",selectedEntry.category+(selectedEntry.status?" · estado: "+selectedEntry.status.replace(/-/g," "):"")));distanceLine=el("small","");selectionEl.append(distanceLine);if(selectedEntry.key!==undefined)selectionEl.append(button("Ir ao ponto de teste · "+selectedEntry.key,()=>travel(selectedEntry.key),!safe.has(selectedEntry.key)));else selectionEl.append(el("small","","Apenas localização · alcance pelo mundo."));}else selectionEl.append(el("small","","Selecione um local para aproximar o mapa."));}
  if(distanceLine&&selectedEntry){const d=mapDistance(data.position,selectedEntry.position);if(d)distanceLine.textContent=(d.meters>=1000?(d.meters/1000).toLocaleString("pt-BR",{maximumFractionDigits:1})+" km":Math.round(d.meters)+" m")+" em linha reta · "+d.direction;}
 }
 function dataRadius(){const b=read()?.bounds;return b?Math.min(2800,Math.max(b[2]-b[0],b[3]-b[1])/2):350;}
 function mount(parent){close();mode="region";controls=el("div","regional-map-controls");const setMode=v=>{mode=v;selected=null;focusPoint=null;radius=350;detailKey="";modeButtons();draw(true);for(const b of list.querySelectorAll("[data-map-id]"))b.setAttribute("aria-pressed","false");};
  for(const [name,value] of [["Atlas","atlas"],["Região inteira","region"],["Minha área","local"]]){const b=button(name,()=>setMode(value));b.dataset.mapMode=value;controls.append(b);}const zoom=delta=>{if(mode==="atlas")return;if(mode==="region"){mode="local";radius=delta<1?350:Math.max(dataRadius(),350); }else radius=Math.max(25,Math.min(2800,radius*delta));modeButtons();draw(true);};zoomButtons=[button("− Zoom",()=>zoom(2)),button("+ Zoom",()=>zoom(.5))];controls.append(...zoomButtons);modeButtons();for(const r of regionOptions())controls.append(button(r.label+" ↗",()=>openRegion(r.id),r.disabled));parent.append(controls);
  const layout=el("div","map-directory-layout"),visual=el("div","map-visual"),index=el("section","map-directory");index.setAttribute("aria-label","Locais e sublocais");
  canvas=el("canvas","regional-map-canvas");canvas.dataset.mapRevision="atlas-v4";canvas.width=800;canvas.height=520;canvas.setAttribute("aria-label","Mapa do terreno construído; selecione também pela lista");ctx=canvas.getContext("2d");status=el("p","regional-map-position");selectionEl=el("div","map-selection");atlasActions=el("div","regional-map-controls");atlasActions.hidden=true;
  const search=el("input","map-search");search.type="search";search.placeholder="Buscar em todas as regiões";search.setAttribute("aria-label","Buscar em todas as regiões");search.oninput=()=>{query=search.value;legendKey="";draw(true);};list=el("div","map-directory-list");
  canvas.addEventListener("click",e=>{const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;const x=(e.clientX-b.left)*canvas.width/b.width,y=(e.clientY-b.top)*canvas.height/b.height,hits=markers.filter(m=>Math.hypot(m.x-x,m.y-y)<=14);if(mode==="atlas"){const hit=atlasHits.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);if(hit){atlasSelected=hit.id;draw(true);}return;}if(hits.length!==1)return;const hit=hits[0];if(hit.entries.length===1)choose(hit.entries[0]);else{focusPoint=hit.entries[0].position;selected=null;radius=100;mode="focus";modeButtons();draw(true);}});
  visual.append(canvas,atlasActions,status,selectionEl,el("p","map-note","Pontos próximos são agrupados. Selecione pelo índice para aproximar. Atalhos são testes, não viagens narrativas."));index.append(search,list);layout.append(visual,index);parent.append(layout);if(!ctx){status.textContent="Mapa 2D indisponível neste navegador.";return;}draw(true);timer=window.setInterval(()=>draw(),350);
 }
 function close(){if(timer)window.clearInterval(timer);timer=0;canvas=ctx=status=list=null;background=null;view=null;cacheKey=poseKey=legendKey="";markers=[];selected=null;query="";selectionEl=controls=atlasActions=distanceLine=null;groups=[];safe.clear();focusPoint=null;opened.clear();atlasSelected=null;atlasHits=[];zoomButtons=[];radius=350;detailKey="";}
 return {mount,close,snapshot:()=>({open:!!canvas,mode,bounds:view?.bounds||null})};
}
