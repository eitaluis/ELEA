// Visible shortcuts for the existing validated regional QA travel and rider inventory.
export function bindQuickMenu({input,inventory,canOpen,destinations,travel}){
  const bar=document.getElementById("quick-menu"),list=document.getElementById("quick-destinations"),dialog=document.getElementById("quick-dialog"),title=document.getElementById("quick-title"),content=document.getElementById("quick-content");
  let active=null,disposed=false,notice="",trigger=null;
  function button(label,fn,disabled=false){const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;b.addEventListener("click",fn);return b;}
  function line(text){const p=document.createElement("p");p.textContent=text;return p;}
  function draw(){
    content.replaceChildren();
    if(active==="inventory"){
      const s=inventory.snapshot();
      title.textContent="Inventário";
      content.append(line(s.owned?"Arma: Zar’roc · "+(s.equipped?"na mão":"na bainha"):"Nenhum item adquirido. Eragon começa desarmado."));
      content.append(line("Modo de teste: a entrega por Brom ainda não está implementada. O equipamento de teste não altera a história."));
      if(!s.owned)content.append(button(s.busy?"Carregando…":"Adicionar Zar’roc para teste",async()=>{notice="";const p=inventory.grantTest();draw();try{if(!await p)notice="Não foi possível adicionar o item.";}catch(e){notice=e.message;}if(!disposed&&dialog.open&&active==="inventory")draw();},s.busy));
      else {content.append(button(s.equipped?"Guardar espada":"Sacar espada",()=>{notice=inventory.setEquipped(!s.equipped)?"":"Aguarde o fim da ação atual.";draw();}),button("Remover item de teste",()=>{notice=inventory.clearTest()?"":"Aguarde o fim da ação atual.";draw();}));}
      if(notice)content.append(line(notice));
    }else if(active==="places"){
      title.textContent="Locais · Vale Palancar";content.append(line("Atalhos de desenvolvimento para pontos já validados na região. Não são viagens rápidas narrativas."));
      for(const d of destinations())content.append(button(d.key+" · "+d.label,()=>{close();travel(d.key);}));
      if(!destinations().length)content.append(line("Nenhum destino seguro disponível."));
    }else{
      title.textContent="Controles";
      content.append(line("WASD — mover · Shift — correr · Espaço — saltar · E — interagir"),line("I — inventário · O — locais · H — controles · 1–9 — destinos disponíveis · Esc — fechar painel / liberar mouse"),line("F/clique esquerdo — atacar · B/clique direito — defender · C — esquivar · G — guardar/soltar · Q — chamar Saphira. No celular: use os botões e o direcional."));
    }
  }
  function refresh(){list.replaceChildren();for(const d of destinations())list.append(button(d.key+" · "+d.label,()=>travel(d.key)));}
  function open(which,from=null){if(!canOpen()||disposed)return;if(dialog.open&&active===which){close();return;}input.reset();trigger=from||document.activeElement;active=which;notice="";if(document.pointerLockElement)document.exitPointerLock?.();draw();if(!dialog.open)dialog.showModal();}
  function close(){if(dialog.open)dialog.close();}
  function handleKey(e){
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
    const which={KeyI:"inventory",KeyO:"places",KeyH:"controls"}[e.code];
    if(dialog.open){if(e.code==="Escape")return;e.stopImmediatePropagation();if(which){e.preventDefault();open(which);}return;}
    if(which&&canOpen()){e.preventDefault();e.stopImmediatePropagation();open(which);}
  }
  function onClose(){input.reset();active=null;if(trigger?.isConnected)trigger.focus?.();trigger=null;}
  function onBar(e){const b=e.target.closest("button[data-quick]");if(b)open(b.dataset.quick,b);}
  bar.addEventListener("click",onBar);dialog.addEventListener("close",onClose);
  document.getElementById("quick-close").addEventListener("click",close);
  window.addEventListener("keydown",handleKey,true);
  return {refresh,open:()=>dialog.open,show(){bar.hidden=false;refresh();},dispose(){disposed=true;close();bar.hidden=true;bar.removeEventListener("click",onBar);dialog.removeEventListener("close",onClose);document.getElementById("quick-close").removeEventListener("click",close);window.removeEventListener("keydown",handleKey,true);}};
}
