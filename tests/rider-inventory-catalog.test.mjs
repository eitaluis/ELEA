import assert from 'node:assert/strict';
import {RIDER_CATALOG,riderCatalogue,validRiderSelection,inventoryActions} from '../src/core/rider-inventory-catalog.mjs';
assert.equal(new Set(RIDER_CATALOG.map(x=>x.id)).size,RIDER_CATALOG.length);
assert.equal(riderCatalogue().filter(x=>x.owned||x.equipped).length,0);
const active=riderCatalogue({owned:true,equipped:true});
assert.deepEqual(active.filter(x=>x.equipped).map(x=>x.id),['zarroc']);
assert.equal(active.find(x=>x.id==='brisingr').owned,false);
assert.equal(riderCatalogue({owned:false,equipped:true}).some(x=>x.equipped),false);
active[0].status='changed';assert.equal(RIDER_CATALOG[0].status,'source-pending');
console.log('Rider catalogue: distinct IDs, pending items locked, legacy test state preserved.');

assert.ok(validRiderSelection('yew-bow'));assert.ok(validRiderSelection('brisingr'));assert.equal(validRiderSelection('invalid'),false);
const allowed={manageable:true},blocked={manageable:false},busy={manageable:true,busy:true};
const initial=riderCatalogue(),zarroc=initial.find(x=>x.id==='zarroc');
assert.deepEqual(inventoryActions(zarroc,allowed),{grant:true,equip:false,remove:false});
assert.deepEqual(inventoryActions(active.find(x=>x.id==='zarroc'),allowed),{grant:false,equip:true,remove:true});
for(const item of initial.filter(x=>x.id!=='zarroc'))assert.deepEqual(inventoryActions(item,allowed),{grant:false,equip:false,remove:false});
assert.deepEqual(inventoryActions(zarroc,blocked),{grant:false,equip:false,remove:false});
assert.deepEqual(inventoryActions(zarroc,busy),{grant:false,equip:false,remove:false});
console.log('Inventory selection and action gate checks passed.');

const torch=initial.find(x=>x.id==='torch');assert.ok(torch);assert.deepEqual(inventoryActions(torch,{manageable:true,torchAvailable:true,torchCanEquip:true}),{grant:true,equip:false,remove:false});const held=riderCatalogue({torchOwned:true,torchEquipped:true}).find(x=>x.id==='torch');assert.equal(held.equipped,true);assert.equal(inventoryActions(active.find(x=>x.id==='zarroc'),{manageable:true,torchEquipped:true}).equip,true);
