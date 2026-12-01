// Identity only; not an approval of any visual asset or historical period.
export const RIDERS = Object.freeze([
  Object.freeze({id:"eragon",name:"Eragon",dragonId:"saphira",dragon:"Saphira"}),
  Object.freeze({id:"arya",name:"Arya",dragonId:"firnen",dragon:"Fírnen"}),
  Object.freeze({id:"murtagh",name:"Murtagh",dragonId:"thorn",dragon:"Thorn"})
]);
export const riderById = id => RIDERS.find(r=>r.id===id) || null;
export const PROTOCOL = 1;
