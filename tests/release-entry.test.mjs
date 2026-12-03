import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const pin=(source,pattern)=>{const value=source.match(pattern)?.[1];assert.ok(value,"Missing version: "+pattern);return value;};
test("shared HTML, runtime, region preload and corridor use identical cache pins",()=>{
 const html=read("index.html"),boot=read("src/boot.js"),main=read("src/main.js"),registry=read("src/core/region-preview.mjs"),link=read("src/regions/east/east-link-scene.mjs");
 assert.equal(pin(html,/boot\.js\?v=([^"]+)/),pin(boot,/main\.js\?v=([^"]+)/));
 assert.equal(pin(boot,/region-preview\.mjs\?v=([^"]+)/),pin(main,/region-preview\.mjs\?v=([^"]+)/));
 for(const re of [/palancar\/elea\/scene\.js\?v=([^"]+)/,/du-weldenvarden-west\/scene\.js\?v=([^"]+)/])assert.equal(pin(registry,re),pin(link,re));
});
