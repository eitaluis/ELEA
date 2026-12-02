// Locality exposes real loaded instances only; ownership/action policy stays in ELEA.
export class ActionObjectIndex{
 constructor(){this.items=new Map();this.generation=0;}
 register(id,data){
  if(typeof id!=='string'||!id||!data?.object||this.items.has(id))throw Error('Invalid or duplicate action object: '+id);
  const record=Object.freeze({id,...data,generation:++this.generation});
  this.items.set(id,record);return record;
 }
 list(){return [...this.items.values()];}
 clear(){this.items.clear();}
}
