import {spellNumberKey} from "./spell-keys.mjs?v=spell-cinema-1";
import {SPELLS,SPELL_BY_ID} from "./ancient-spells.mjs?v=school-1";
export function createGrimoire({app,hud,openAllowed,onSelect,onCast,onOpen,onClose,numberKeys=false}){
 const tray=document.createElement("div");tray.className="magic-tray";tray.hidden=true;tray.setAttribute("aria-label","Magia");
 const button=document.createElement("button");button.className="magic-book";button.type="button";button.textContent="Grimório";button.title="Abrir grimório (B)";button.setAttribute("aria-haspopup","dialog");
 const cast=document.createElement("button");cast.type="button";cast.className="magic-cast";cast.textContent="Conjurar";const shortcut=document.createElement("span");shortcut.className="magic-key";shortcut.textContent=" · V";cast.append(shortcut);cast.title="Conjurar feitiço selecionado (V)";
 tray.append(button,cast);hud.append(tray);
 const hint=document.createElement("small");hint.className="magic-hint";hint.hidden=true;tray.after(hint);
 const dialog=document.createElement("dialog");dialog.className="magic-dialog";dialog.id="ancient-grimoire";dialog.setAttribute("aria-labelledby","magic-title");button.setAttribute("aria-controls",dialog.id);
 const header=document.createElement("header"),title=document.createElement("h2"),close=document.createElement("button");
 title.id="magic-title";title.textContent="Língua Antiga";close.type="button";close.textContent="Fechar";header.append(title,close);
 const help=document.createElement("p");help.textContent="Escolha um feitiço. Para objetos, mire virando Eragon; chegue perto e use Conjurar. Os alvos de treino ficam na clareira do Vale Palancar."+ (numberKeys?" No teclado, 1–0 conjura na hora; para destinos, abra Locais.":"");
 const list=document.createElement("div");list.className="magic-list";dialog.append(header,help,list);app.append(dialog);
 let selected="garjzla",visible=false;
 const buttons=new Map();
 for(const [i,s] of SPELLS.entries()){const b=document.createElement("button"),name=document.createElement("strong"),label=document.createElement("span"),detail=document.createElement("small");
  b.type="button";b.dataset.spell=s.id;name.textContent=(numberKeys?((i+1)%10)+" · ":"")+s.name;label.textContent=s.label+" · "+s.cost+" magia";detail.textContent=s.detail;
  b.style.setProperty("--spell-color","#"+s.color.toString(16).padStart(6,"0"));b.append(name,label,detail);list.append(b);buttons.set(s.id,b);
  b.addEventListener("click",()=>{selected=s.id;onSelect(s);dialog.close();});
 }
 function open(){if(!visible||!openAllowed()||dialog.open)return;for(const [id,b] of buttons)b.setAttribute("aria-pressed",id===selected?"true":"false");onOpen();dialog.showModal();buttons.get(selected)?.focus();}
 function useNumber(e){const n=spellNumberKey(e);if(!numberKeys||n===null)return false;
  if(!visible||dialog.open||!openAllowed()||document.querySelector("dialog[open]")||e.repeat)return false;
  const s=SPELLS[n];selected=s.id;onSelect(s);onCast(selected);return true;
 }
 function tap(){if(visible&&!dialog.open)onCast(selected);}
 const key=e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target?.matches?.("input,select,textarea,[contenteditable=true]"))return;if(e.code==="KeyB"){e.preventDefault();dialog.open?dialog.close():open();}if(e.code==="KeyV"&&!document.querySelector("dialog[open]")){e.preventDefault();tap();}};
 window.addEventListener("keydown",key);button.addEventListener("click",open);cast.addEventListener("click",tap);close.addEventListener("click",()=>dialog.close());dialog.addEventListener("close",onClose);
 return {useNumber,update(show,spellTarget,busy){
   if(visible!==show){visible=show;tray.hidden=!show;hint.hidden=!show;hud.classList.toggle("magic-enabled",show);if(!show&&dialog.open)dialog.close();}
   const spell=SPELL_BY_ID[selected],label=spell.name+(spellTarget?" · "+spellTarget:spell.items.length?" · procure o alvo":"");
   if(hint.textContent!==label)hint.textContent=label;
   cast.disabled=!!busy;cast.setAttribute("aria-label","Conjurar "+spell.name);
 },active:()=>dialog.open,selected:()=>SPELL_BY_ID[selected],dispose(){window.removeEventListener("keydown",key);dialog.remove();tray.remove();hint.remove();hud.classList.remove("magic-enabled");}};
}
