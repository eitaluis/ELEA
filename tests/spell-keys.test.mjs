import test from "node:test";
import assert from "node:assert/strict";
import {spellNumberKey} from "../src/magic/spell-keys.mjs";
import {SPELLS} from "../src/magic/ancient-spells.mjs";
test("Top row 1–0 matches all ten grimoire entries in stable order",()=>{
 assert.deepEqual([...Array(10)].map((_,i)=>SPELLS[spellNumberKey({code:"Digit"+((i+1)%10)})].id),["brisingr","garjzla","garjzla-letta","waise-heill","stenr-reisa","adurna-risa","letta","jierda","thrysta","skolir"]);
});
test("Modifiers, browser shortcuts, compose, UI fields and keypad are untouched",()=>{
 for(const props of [{defaultPrevented:true},{isComposing:true},{shiftKey:true},{altKey:true},{ctrlKey:true},{metaKey:true},{target:{isContentEditable:true}},{target:{closest:()=>({})}},{code:"Numpad1"},{code:"KeyB"}])
  assert.equal(spellNumberKey({code:"Digit1",...props}),null);
});
