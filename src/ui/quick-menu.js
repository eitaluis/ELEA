import {createRegionalMap} from "./regional-map.mjs?v=cinematic-wind-v8-20261202";
import {shortcutLabel} from "../core/test-travel.js?v=palancar-south-0965e35";
// Visible shortcuts for the existing validated regional QA travel and rider inventory.
export function bindQuickMenu({input,inventory,canOpen,destinations,travel,regionOptions=()=>[],openRegion=()=>false,mapData=()=>null}){
  const bar=document.getElementById("quick-menu"),list=document.getElementById("quick-destinations"),dialog=document.getElementById("quick-dialog"),title=document.getElementById("quick-title"),content=document.getElementById("quick-content");
  let active=null,disposed=false,notice="",trigger=null;
  const map=createRegionalMap({read:mapData});
  function button(label,fn,disabled=false){const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;b.addEventListener("click",fn);return b;}
  function line(text){const p=document.createElement("p");p.textContent=text;return p;}
  function draw(){
    map.close();content.replaceChildren();
    dialog.classList.toggle("map-panel",active==="map");
    dialog.classList.toggle("places-panel",active==="places");
    if(active==="map"){title.textContent="Mapa da região";map.mount(content);}
    else if(active==="inventory"){
      const s=inventory.snapshot();
      title.textContent="Inventário";
      content.append(line(s.owned?"Arma: Zar’roc · "+(s.equipped?"na mão":"na bainha"):"Nenhum item adquirido. Eragon começa desarmado."));
      content.append(line("Modo de teste: a entrega por Brom ainda não está implementada. O equipamento de teste não altera a história."));
      if(!s.owned)content.append(button(s.busy?"Carregando…":"Adicionar Zar’roc para teste",async()=>{notice="";const p=inventory.grantTest();draw();try{if(!await p)notice="Não foi possível adicionar o item.";}catch(e){notice=e.message;}if(!disposed&&dialog.open&&active==="inventory")draw();},s.busy));
      else {content.append(button(s.equipped?"Guardar espada":"Sacar espada",()=>{notice=inventory.setEquipped(!s.equipped)?"":"Não é possível trocar durante a ação ou nesta sessão.";draw();}),button("Remover item de teste",()=>{notice=inventory.clearTest()?"":"Aguarde o fim da ação.";draw();}));}
      if(notice)content.append(line(notice));
    }else if(active==="places"){
      title.textContent="Locais";content.append(line("Atalhos de desenvolvimento · não são viagens rápidas narrativas."));
      const previews=regionOptions();
      if(previews.length){const group=document.createElement("details");group.className="region-group";group.open=true;const heading=document.createElement("summary");heading.textContent="Regiões · prévias de exploração";group.append(heading);const items=document.createElement("div");items.className="region-items";items.append(line("Trocar de região recarrega a sessão solo de teste. Não preserva progresso ou estado atual."));for(const p of previews){items.append(button(p.label+" · abrir prévia",()=>{close();openRegion(p.id);},p.disabled));}group.append(items);content.append(group);}

      const regions=new Map();
      for(const d of destinations()){
        const region=d.regionLabel||"Vale Palancar";
        if(!regions.has(region))regions.set(region,[]);
        regions.get(region).push(d);
      }
      for(const [region,entries] of regions){
        const group=document.createElement("details");group.className="region-group";group.open=true;
        const heading=document.createElement("summary");heading.textContent=region;group.append(heading);
        const items=document.createElement("div");items.className="region-items";
        for(const d of entries)items.append(button(shortcutLabel(d.key)+" · "+d.label,()=>{close();travel(d.key);}));
        group.append(items);content.append(group);
      }
      if(!regions.size)content.append(line("Nenhum destino seguro disponível."));
    }else{
      title.textContent="Controles";
      content.append(line("WASD — mover · Shift — correr · Espaço — saltar · E — interagir"),line("M — mapa · I — inventário · O — locais · H — controles · 1–9 / Shift+1–9 — destinos · O abre a lista completa · Esc — fechar painel / liberar mouse"),line("F / clique esquerdo — atacar · B / clique direito (segurar) — defender · C — esquivar na direção do movimento (sem direção: para trás) · G — sacar/guardar · Q — chamar Saphira. Piloto solo de Eragon; no celular, botões equivalentes. Chamado usa proxy técnico, não o dragão privado."));
      const credits=document.getElementById("environment-credits");if(credits)content.append(credits.content.cloneNode(true));
    }
  }
  function refresh(){
    list.replaceChildren();
    const entries=destinations();
    const featured=entries.some(d=>d.regionLabel==="Du Weldenvarden")?new Map(entries.slice(0,3).map(d=>[d.key,d.shortLabel||d.label])):new Map([[1,"Carvahall"],[2,"Igualda"],[4,"Rio Anora"],[5,"Fazenda de Garrow"]]);
    for(const [key,label] of featured){
      const d=entries.find(item=>item.key===key);
      if(!d)continue;
      const b=button(shortcutLabel(key)+" · "+label,()=>travel(key));b.title=d.label;b.setAttribute("aria-label",shortcutLabel(key)+" · "+d.label);b.dataset.featured=String(key);list.append(b);
    }
    if(entries.length){const all=button("Todos os locais",()=>open("places",all));list.append(all);}
    for(const p of regionOptions()){if(p.disabled)continue;const b=button(p.shortLabel+" ↗",()=>open("places",b));b.title="Abrir a prévia da região pelo menu Locais";b.setAttribute("aria-label","Abrir prévia de "+p.label);list.prepend(b);}
    list.parentElement.hidden=!list.childElementCount;
    if(dialog.open&&active==="places")draw();
  }
  function open(which,from=null){if(!canOpen()||disposed)return;if(dialog.open&&active===which){close();return;}input.reset();trigger=from||document.activeElement;active=which;notice="";if(document.pointerLockElement)document.exitPointerLock?.();draw();if(!dialog.open)dialog.showModal();}
  function close(){if(dialog.open)dialog.close();}
  function handleKey(e){
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
    const which={KeyM:"map",KeyI:"inventory",KeyO:"places",KeyH:"controls"}[e.code];
    if(dialog.open){if(e.code==="Escape")return;e.stopImmediatePropagation();if(which){e.preventDefault();open(which);}return;}
    if(which&&canOpen()){e.preventDefault();e.stopImmediatePropagation();open(which);}
  }
  function onClose(){if(dialog.open)return;map.close();input.reset();active=null;if(trigger?.isConnected)trigger.focus?.();trigger=null;}
  function onBar(e){const b=e.target.closest("button[data-quick]");if(b)open(b.dataset.quick,b);}
  bar.addEventListener("click",onBar);dialog.addEventListener("close",onClose);
  document.getElementById("quick-close").addEventListener("click",close);
  window.addEventListener("keydown",handleKey,true);
  return {refresh,open:()=>dialog.open,isMapOpen:()=>dialog.open&&active==="map",show(){bar.hidden=false;refresh();},dispose(){disposed=true;map.close();close();bar.hidden=true;bar.removeEventListener("click",onBar);dialog.removeEventListener("close",onClose);document.getElementById("quick-close").removeEventListener("click",close);window.removeEventListener("keydown",handleKey,true);}};
}
