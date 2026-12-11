import {appendMobileMenu} from "./mobile-hud.mjs?v=mobile-hud-v1";
import {inventoryActions} from "../core/rider-inventory-catalog.mjs?v=inventory-shared-v1-20261203-torch-v1";
import {createRegionalMap,destinationLabel} from "./regional-map.mjs?v=map-directory-v1-20261203-map-atlas-v2-20261203-map-atlas-frames-v3-20261203-map-solo-qa-v4-20261203-east-walk-trace-v1";
import {shortcutLabel} from "../core/test-travel.js?v=palancar-south-0965e35";
// Visible shortcuts for the existing validated regional QA travel and rider inventory.
export function bindQuickMenu({input,inventory,canOpen,destinations,travel,regionOptions=()=>[],openRegion=()=>false,mapData=()=>null,inspectionLevels=()=>[],inspectLevel=()=>false}){
  const bar=document.getElementById("quick-menu"),list=document.getElementById("quick-destinations"),dialog=document.getElementById("quick-dialog"),title=document.getElementById("quick-title"),content=document.getElementById("quick-content");
  let active=null,disposed=false,notice="",trigger=null,inventoryFilter="all";
  const jump=key=>{close();return travel(key);};
  const map=createRegionalMap({read:mapData,available:destinations,travel:jump,regionOptions,openRegion:id=>{close();return openRegion(id);}});
  function button(label,fn,disabled=false){const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;b.addEventListener("click",fn);return b;}
  function line(text){const p=document.createElement("p");p.textContent=text;return p;}
  function draw(){
    map.close();content.replaceChildren();
    dialog.classList.toggle("map-panel",active==="map");
    dialog.classList.toggle("places-panel",active==="places");
    dialog.classList.toggle("inventory-panel",active==="inventory");
    dialog.classList.toggle("controls-panel",active==="controls");
    dialog.classList.toggle("mobile-menu-panel",active==="mobile-menu");
    if(active==="mobile-menu"){title.textContent="Menu";appendMobileMenu({document,content,canOpen,open:which=>open(which,trigger),close});}
    else if(active==="map"){title.textContent="Mapa e locais";map.mount(content);}
    else if(active==="inventory"){
      const s=inventory.snapshot();
      const isWeapon=x=>["sword","bow","knife"].includes(x.slot);
      const types={sword:"Espada de Cavaleiro",bow:"Arma de longo alcance",knife:"Ferramenta e arma",quiver:"Munição e equipamento",ring:"Anel",amulet:"Amuleto",clothing:"Vestimenta",armor:"Proteção",pack:"Transporte",light:"Iluminação"};
      const descriptions={torch:"Tocha portátil acesa para iluminar a exploração. Guarde antes de lutar ou montar.",zarroc:"Lâmina vermelha e bainha cor de vinho. Entrega por Brom ainda não implementada.",brisingr:"Espada prevista para o Eragon do final de Herança.", "elven-bow":"Arco previsto para o Cavaleiro em sua fase final.", "yew-bow":"Arco de caça de teixo, de Discovery.", "hunting-knife":"Faca de caça com cabo de osso.", "wooden-pack":"Mochila de estrutura de madeira, de Discovery.",quiver:"Aljava e flechas físicas; quantidade ainda não implementada."};
      const label=x=>x.owned?(x.equipped?"Em mãos":x.id==="torch"?"Guardada":"Na bainha"):x.status==="test-only"?"Disponível para teste":x.status==="canon-review"?"Cânone em revisão":"Em preparação";
      const make=(tag,cls,txt)=>{const el=document.createElement(tag);el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
      const visible=s.catalog.filter(x=>inventoryFilter==="all"||(inventoryFilter==="arms"?isWeapon(x):!isWeapon(x))).sort((a,b)=>Number(b.id==="zarroc")-Number(a.id==="zarroc"));
      const item=visible.find(x=>x.id===s.selectedId)||visible[0];
      if(item&&item.id!==s.selectedId)inventory.select(item.id);
      title.textContent="Inventário · Eragon";
      const tabs=make("div","inventory-tabs");tabs.setAttribute("aria-label","Categorias");
      for(const [key,name] of [["all","Todos"],["arms","Armas"],["gear","Equipamentos"]]){
        const b=button(name,()=>{inventoryFilter=key;notice="";draw();content.querySelector('[data-inventory-filter="'+key+'"]')?.focus();});
        b.dataset.inventoryFilter=key;b.setAttribute("aria-pressed",String(inventoryFilter===key));tabs.append(b);
      }
      const grid=make("div","inventory-grid"),items=make("div","inventory-list"),detail=make("section","inventory-detail");
      items.setAttribute("aria-label","Objetos");
      for(const entry of visible){
        const b=button("",()=>{inventory.select(entry.id);notice="";draw();content.querySelector('[data-inventory-item="'+entry.id+'"]')?.focus();});
        b.className="inventory-item";b.dataset.inventoryItem=entry.id;b.setAttribute("aria-pressed",String(item?.id===entry.id));
        const icon=make("span","inventory-symbol",isWeapon(entry)?"⚔":"◇");icon.setAttribute("aria-hidden","true");
        const body=make("span","inventory-item-body");body.append(make("strong","",entry.name),make("small","",label(entry)));b.append(icon,body);items.append(b);
      }
      if(item){
        const emblem=make("div","inventory-emblem",isWeapon(item)?"⚔":"◇");emblem.setAttribute("aria-hidden","true");
        detail.append(emblem,make("h3","",item.name),make("span","inventory-type",types[item.slot]||"Equipamento"),line(descriptions[item.id]||"Equipamento previsto; modelo e ações ainda não integrados."),make("span","inventory-state",label(item)));
        const actions=inventoryActions(item,s);
        if(item.id==="zarroc"||item.id==="torch"){
          if(!item.owned)detail.append(button(s.busy?"Carregando…":"Adicionar para teste",async()=>{
            notice="";const p=inventory.grantSelected();draw();
            try{if(!await p)notice="Não foi possível adicionar o item nesta sessão ou durante a ação.";}catch(e){notice=e.message;}
            if(!disposed&&dialog.open&&active==="inventory")draw();
          },!actions.grant));
          else {const run=async action=>{notice="";const pending=action();draw();try{if(!await pending)notice="Conclua a ação atual."; }catch(e){notice=e.message;}if(!disposed&&dialog.open&&active==="inventory")draw();};detail.append(button(item.id==="torch"?(item.equipped?"Guardar tocha":"Equipar tocha"):(item.equipped?"Guardar espada":"Equipar espada"),()=>run(()=>inventory.equipSelected()),!actions.equip),button("Remover item de teste",()=>run(()=>inventory.removeSelected()),!actions.remove));}
          if(!s.manageable)detail.append(line("Conclua a ação ou entre em uma sessão de Eragon para usar o equipamento de teste."));
        }else detail.append(line("Ainda não adquirido. Modelo e ações pendentes."));
      }
      grid.append(items,detail);
      const foot=make("div","inventory-footer");foot.append(line("Em mãos: "+(s.items.find(x=>x.equipped)?.name||"Sem equipamento em mãos")),line("G: sacar/guardar Zar’roc ou guardar a tocha acesa. Itens de teste, sem persistência após sair."));
      content.append(tabs,grid,foot);
      if(notice){const msg=line(notice);msg.setAttribute("role","status");content.append(msg);}
    }else if(active==="places"){
      title.textContent="Locais";content.append(line("Atalhos de desenvolvimento · não são viagens rápidas narrativas."));
      const previews=regionOptions();
      if(previews.length){const group=document.createElement("details");group.className="region-group";group.open=true;const heading=document.createElement("summary");heading.textContent="Regiões · prévias de exploração";group.append(heading);const items=document.createElement("div");items.className="region-items";items.append(line("Trocar de região recarrega a sessão solo de teste. Não preserva progresso ou estado atual."));for(const p of previews){items.append(button(p.label+" · abrir prévia",()=>{close();openRegion(p.id);},p.disabled));}group.append(items);content.append(group);}

      const levels=inspectionLevels();
      if(levels.length){
        const group=document.createElement("details");group.className="region-group";group.open=true;
        const heading=document.createElement("summary");heading.textContent="Inspeção técnica · interiores";group.append(heading);
        const items=document.createElement("div");items.className="region-items";
        items.append(line("Acesso de QA em sessão solo; não é uma rota de caminhada nem um pouso."));
        for(const level of levels)items.append(button(level.label,()=>{close();inspectLevel(level.roomId,level.levelId);}));
        group.append(items);content.append(group);
      }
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
        for(const d of entries)items.append(button(shortcutLabel(d.key)+" · "+destinationLabel(d),()=>jump(d.key)));
        group.append(items);content.append(group);
      }
      if(!regions.size)content.append(line("Nenhum destino seguro disponível."));
    }else{
      title.textContent="Controles";
      content.append(line(input.mobile?"Use o direcional, arraste para olhar e toque nas ações disponíveis.":"Use o teclado e o mouse. Algumas ações dependem do equipamento e do estado do personagem."));
      const grid=document.createElement("div");grid.className="controls-grid";
      const groups=[
        ["Movimento",[["Mover","W A S D / Setas","Direcional"],["Olhar","Mouse","Arrastar"],["Correr","Shift","Segurar Correr"],["Saltar","Espaço","Pular"],["Interagir","E","Interagir"]]],
        ["Combate e companheira",[["Atacar","F / clique esquerdo","Ataque"],["Defender","B / clique direito","Segurar Defender"],["Esquivar","C","Esquivar"],["Sacar / guardar","G","Guardar"],["Chamar Saphira","Q","Saphira"],["Montaria / pousar / sair (teste)","R","Montar / Pousar / Sair"],["Solo V7: caminhar / correr montado","W / Shift + W","Direcional / Acelerar"],["Voo montado: subir / descer","Segurar Espaço / F","Segurar Subir / Descer"],["Voo montado: inclinar e virar","Mouse / A D","Arrastar / Direcional"]]],
        ["Exploração",[["Mapa","M","Mapa"],["Inventário","I","Inventário"],["Locais","O","Locais"],["Controles","H","Controles"],["Destinos de teste","1–9 / Shift+1–9","Locais"],["Fechar / liberar mouse","Esc","Fechar"]]]
      ];
      for(const [name,rows] of groups){const section=document.createElement("section");section.className="control-group";const heading=document.createElement("h3");heading.textContent=name;section.append(heading);for(const [action,key,touch] of rows){const row=document.createElement("div");row.className="control-row";const label=document.createElement("span");label.textContent=action;const hint=document.createElement(input.mobile?"span":"kbd");hint.className="control-key";hint.textContent=input.mobile?touch:key;row.append(label,hint);section.append(row);}grid.append(section);}
      content.append(grid);
      const note=line("Esquiva: segue a direção do movimento; parado, recua. Ações de combate e chamado dependem do personagem, do modo e dos recursos disponíveis.");note.className="controls-note";content.append(note);
      const credits=document.getElementById("environment-credits");if(credits){const details=document.createElement("details");details.className="ui-credits";const summary=document.createElement("summary");summary.textContent="Créditos e licenças";details.append(summary,credits.content.cloneNode(true));content.append(details);}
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
  function open(which,from=null){if(!canOpen(which)||disposed)return;if(dialog.open&&active===which){close();return;}input.reset();trigger=from||document.activeElement;active=which;notice="";if(document.pointerLockElement)document.exitPointerLock?.();draw();if(!dialog.open)dialog.showModal();}
  function close(){if(dialog.open)dialog.close();}
  function handleKey(e){
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
    const which={KeyM:"map",KeyI:"inventory",KeyO:"places",KeyH:"controls"}[e.code];
    if(dialog.open){if(e.code==="Escape")return;if(e.target?.matches?.("input,textarea,[contenteditable]")){e.stopImmediatePropagation();return;}e.stopImmediatePropagation();if(which){e.preventDefault();open(which);}return;}
    if(which&&canOpen(which)){e.preventDefault();e.stopImmediatePropagation();open(which);}
  }
  function onClose(){if(dialog.open)return;map.close();input.reset();active=null;if(trigger?.isConnected)trigger.focus?.();trigger=null;}
  function onBar(e){const b=e.target.closest("button[data-quick]");if(b)open(b.dataset.quick,b);}
  bar.addEventListener("click",onBar);dialog.addEventListener("close",onClose);
  document.getElementById("quick-close").addEventListener("click",close);
  window.addEventListener("keydown",handleKey,true);
  return {refresh,open:()=>dialog.open,isMapOpen:()=>dialog.open&&active==="map",show(){bar.hidden=false;refresh();},dispose(){disposed=true;map.close();close();bar.hidden=true;bar.removeEventListener("click",onBar);dialog.removeEventListener("close",onClose);document.getElementById("quick-close").removeEventListener("click",close);window.removeEventListener("keydown",handleKey,true);}};
}
