// End-of-Inheritance design catalogue; source readiness is not ownership.
export const RIDER_CATALOG=Object.freeze([
  Object.freeze({id:'brisingr',name:'Brisingr',slot:'sword',status:'source-pending'}),
  Object.freeze({id:'elven-bow',name:'Arco élfico',slot:'bow',status:'source-pending'}),
  Object.freeze({id:'quiver',name:'Aljava e flechas',slot:'quiver',status:'source-pending'}),
  Object.freeze({id:'aren',name:'Aren',slot:'ring',status:'design-pending'}),
  Object.freeze({id:'dwarf-amulet',name:'Amuleto dos anões',slot:'amulet',status:'canon-review'}),
  Object.freeze({id:'rider-outfit',name:'Traje de Cavaleiro',slot:'clothing',status:'source-pending'}),
  Object.freeze({id:'battle-armor',name:'Armadura',slot:'armor',status:'design-pending'}),
  Object.freeze({id:'zarroc',name:'Zar’roc',slot:'sword',status:'test-only'}),
  Object.freeze({id:'yew-bow',name:'Arco de teixo',slot:'bow',status:'source-pending'}),
  Object.freeze({id:'hunting-knife',name:'Faca de caça',slot:'knife',status:'source-pending'}),
  Object.freeze({id:'torch',name:'Tocha acesa',slot:'light',status:'test-only'}),
  Object.freeze({id:'wooden-pack',name:'Mochila de viagem',slot:'pack',status:'source-pending'})
]);
export function riderCatalogue({owned=false,equipped=false,torchOwned=false,torchEquipped=false}={}){
  return RIDER_CATALOG.map(item=>({...item,owned:item.id==='torch'?!!torchOwned:item.id==='zarroc'&&!!owned,equipped:item.id==='torch'?!!torchOwned&&!!torchEquipped:item.id==='zarroc'&&!!owned&&!!equipped}));
}

export function validRiderSelection(id){return RIDER_CATALOG.some(item=>item.id===id);}
export function inventoryActions(item,{busy=false,manageable=false,torchAvailable=false,torchCanEquip=false,torchEquipped=false}={}){
  if(item?.id==='torch'&&item.status==='test-only'&&torchAvailable&&!busy&&manageable)return {grant:!item.owned,equip:!!item.owned&&(item.equipped||torchCanEquip),remove:!!item.owned};
  if(item?.id!=='zarroc'||item.status!=='test-only'||busy||!manageable)return {grant:false,equip:false,remove:false};
  return {grant:!item.owned,equip:!!item.owned&&(!torchEquipped||item.equipped),remove:!!item.owned};
}

// Shared test-only item contract. A server may authorize only these transitions.
export function testInventoryTransition(current,action){
 const owned=current?.owned===true,equipped=owned&&current?.equipped===true;
 switch(action){case "grant":return {owned:true,equipped};case "equip":return owned?{owned:true,equipped:true}:null;case "stow":return owned?{owned:true,equipped:false}:null;case "remove":return {owned:false,equipped:false};default:return null;}
}

// Preserve the original sword state shape until a torch is granted.
export function riderInventoryTransition(current,item,action){
 if(item!=="zarroc"&&item!=="torch")return null;
 const torchOwned=current?.torchOwned===true,torchEquipped=torchOwned&&current?.torchEquipped===true;
 if(item==="zarroc"){
  if(action==="equip"&&torchEquipped)return null;
  const next=testInventoryTransition(current,action);
  return next?{...next,...(torchOwned?{torchOwned,torchEquipped}:{})}:null;
 }
 if(action==="equip"&&current?.equipped)return null;
 const next=testInventoryTransition({owned:torchOwned,equipped:torchEquipped},action);
 return next?{owned:current?.owned===true,equipped:current?.owned===true&&current?.equipped===true,...(next.owned?{torchOwned:true,torchEquipped:next.equipped}:{})}:null;
}
