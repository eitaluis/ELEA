import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {InteractionSystem} from "../src/core/interactions.js";

const source=readFileSync(new URL("../src/main.js",import.meta.url),"utf8");
const callback=source.match(/onAvailabilityChange: \(available, target\) => \{([\s\S]*?)\n  \}\n\}\);/)?.[1];
const fixture={classList:{toggle(){}}};
const position={x:0,y:0,z:0};
const ids=[
 ["flight-pilot-mount-near","MONTAR","Montar","mount"],
 ["flight-pilot-land","POUSAR","Pousar","dismount"],
 ["flight-pilot-dismount","SAIR","Desmontar","dismount"],
 ["saphira-assist-lower","ABAIXAR","Abaixar","use"],
 ["saphira-assist-raise","LEVANTAR","Levantar","use"],
 ["door-house-01","ABRIR","Abrir","door.toggle"]
];

test("mobile mount targets keep their live prompt and action but not a duplicate touch control",()=>{
 assert.ok(callback);
 const oldDocument=globalThis.document;
 try{
  for(const mobile of [true,false]){
   const prompt={...fixture},button={hidden:true,textContent:""},actions=[];
   const document={
    body:{classList:{contains:name=>name==="input-mobile"&&mobile}},
    getElementById:id=>id==="interact-tap"?button:null
   };
   globalThis.document=document;
   const onAvailabilityChange=new Function("input","document","available","target",callback)
      .bind(null,{mobile,setInteractionAvailable(show){button.hidden=!show;}},document);
   const system=new InteractionSystem({promptElement:prompt,onAvailabilityChange});
   for(const [id,shortLabel,copy,action] of ids){
    system.replaceSource("active-zone",[{id,shortLabel,action,position,prompt:copy+" · E",perform:()=>{actions.push(id);return true;}}]);
    assert.equal(system.update(position)?.id,id);
    assert.equal(prompt.textContent,copy+(mobile?"":" · E"));
    assert.equal(button.hidden,mobile&&id.startsWith("flight-pilot-"));
    if(!button.hidden)assert.equal(button.textContent,shortLabel);
    assert.equal(system.activate({position}),true);
   }
   assert.deepEqual(actions,ids.map(row=>row[0]));
   system.dispose();
  }
 }finally{globalThis.document=oldDocument;}
});
