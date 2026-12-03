// End-of-Inheritance design catalogue; source readiness is not ownership.
export const RIDER_CATALOG=Object.freeze([
  Object.freeze({id:'brisingr',name:'Brisingr',slot:'sword',status:'source-pending'}),
  Object.freeze({id:'elven-bow',name:'Arco élfico',slot:'bow',status:'source-pending'}),
  Object.freeze({id:'quiver',name:'Aljava e flechas',slot:'quiver',status:'source-pending'}),
  Object.freeze({id:'aren',name:'Aren',slot:'ring',status:'design-pending'}),
  Object.freeze({id:'dwarf-amulet',name:'Amuleto dos anões',slot:'amulet',status:'canon-review'}),
  Object.freeze({id:'rider-outfit',name:'Traje de Cavaleiro',slot:'clothing',status:'source-pending'}),
  Object.freeze({id:'battle-armor',name:'Armadura',slot:'armor',status:'design-pending'}),
  Object.freeze({id:'zarroc',name:'Zar’roc',slot:'sword',status:'test-only'})
]);
export function riderCatalogue({owned=false,equipped=false}={}){
  return RIDER_CATALOG.map(item=>({...item,owned:item.id==='zarroc'&&!!owned,equipped:item.id==='zarroc'&&!!owned&&!!equipped}));
}
