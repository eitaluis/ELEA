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
  Object.freeze({id:'wooden-pack',name:'Mochila de viagem',slot:'pack',status:'source-pending'})
]);
export function riderCatalogue({owned=false,equipped=false}={}){
  return RIDER_CATALOG.map(item=>({...item,owned:item.id==='zarroc'&&!!owned,equipped:item.id==='zarroc'&&!!owned&&!!equipped}));
}

export function validRiderSelection(id){return RIDER_CATALOG.some(item=>item.id===id);}
export function inventoryActions(item,{busy=false,manageable=false}={}){
  if(item?.id!=='zarroc'||item.status!=='test-only'||busy||!manageable)return {grant:false,equip:false,remove:false};
  return {grant:!item.owned,equip:!!item.owned,remove:!!item.owned};
}

// Shared test-only item contract. A server may authorize only these transitions.
export function testInventoryTransition(current,action){
 const owned=current?.owned===true,equipped=owned&&current?.equipped===true;
 switch(action){case "grant":return {owned:true,equipped};case "equip":return owned?{owned:true,equipped:true}:null;case "stow":return owned?{owned:true,equipped:false}:null;case "remove":return {owned:false,equipped:false};default:return null;}
}
