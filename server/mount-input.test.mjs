import test from "node:test";import assert from "node:assert/strict";import {InputController} from "../src/core/input.js";
test("mount R and touch have independent one-shot pulse, reset and disabled guard",()=>{
 const listeners={},buttons=new Map(),fake=id=>{if(!buttons.has(id))buttons.set(id,{hidden:false,style:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(type,fn){listeners[id+":"+type]=fn;}});return buttons.get(id);};
 const old={window:globalThis.window,document:globalThis.document};
 globalThis.window={matchMedia:()=>({matches:false}),addEventListener:(type,fn)=>listeners["window:"+type]=fn};
 globalThis.document={getElementById:fake,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}};
 try{const input=new InputController();input.enabled=true;
 const event={code:"KeyR",repeat:false,preventDefault(){},target:{matches:()=>false}};
 listeners["window:keydown"](event);assert.equal(input.getState().mount,true);assert.equal(input.getState().mount,false);
 listeners["mount-tap:pointerdown"]({preventDefault(){},pointerId:1});assert.equal(input.getState().mount,true);assert.equal(input.getState().interact,false);
 listeners["window:keydown"](event);input.reset();assert.equal(input.getState().mount,false);
 input.enabled=false;listeners["window:keydown"](event);assert.equal(input.getState().mount,false);
 }finally{globalThis.window=old.window;globalThis.document=old.document;}
});
