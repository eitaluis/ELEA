// Pure presentation. Never substitute or dispatch gameplay events from this module.
export function setMobileHudFlags(body,{combat=false,mounted=false,mountNear=false,menuLocked=false}={}){
  if(!body.classList.contains("input-mobile"))return;
  body.toggleAttribute("data-mobile-combat",Boolean(combat)&&!mounted);
  body.toggleAttribute("data-mobile-mounted",Boolean(mounted));
  body.toggleAttribute("data-mobile-menu-locked",Boolean(menuLocked));
  body.toggleAttribute("data-mobile-mount-near",Boolean(mountNear)&&!mounted);
}
export function appendMobileMenu({document,content,canOpen,open,close}){
  const items=document.createElement("div");
  items.className="mobile-menu-items";
  for(const [name,label] of [["map","Mapa"],["places","Locais"],["inventory","Inventário"],["controls","Controles"]]){
    if(!canOpen(name))continue;
    const button=document.createElement("button");
    button.type="button";button.textContent=label;button.addEventListener("click",()=>open(name));items.append(button);
  }
  if(canOpen("controls")){
    const more=document.createElement("button");
    more.type="button";more.className="mobile-menu-tools";
    more.textContent=document.body.hasAttribute("data-mobile-tools")?"Recolher ações extras":"Mostrar correr, pular e ações extras";
    more.addEventListener("click",()=>{document.body.toggleAttribute("data-mobile-tools");close();});
    items.append(more);
  }
  content.append(items);
}
