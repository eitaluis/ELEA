import assert from "node:assert/strict";
import {createSurfaceNavigator,advanceStackedVertical} from "../src/core/stacked-surfaces.js";
import {buildRistvakGeometry,proposeRistvakStairAlignment} from "../src/regions/palancar/elea/modules/ristvak-baen-model.js";
import {createRistvakTraversal} from "../src/regions/palancar/elea/modules/ristvak-traversal.js";
const g=buildRistvakGeometry("near"),alignment=proposeRistvakStairAlignment(),local=createRistvakTraversal({x:0,z:0,deck:100,width:9},g),nav=createSurfaceNavigator({heightAt:()=>99.8,walkableSurfaces:local.surfaces},null);
assert.equal(g.supports.stairs.length,64);assert.equal(nav.support(0,0,100.08),100.08);assert.equal(nav.support(0,0,105.6),105.6);assert(alignment.ready);
let y=100.08;const route=[];for(let j=0;j<32;j++){const a=j/32*2*Math.PI+alignment.start+.11,x=2.5*Math.cos(a),z=2.5*Math.sin(a),n=advanceStackedVertical(nav,{x,z,y,grounded:true,velocity:0},.016);assert(n.grounded&&Math.abs(n.y-(100+.16+j*5.6/32))<.001);assert(nav.fits(x,z,n.y,1.71));route.push([x,z,n.y]);y=n.y;}
const a=alignment.start+31/32*2*Math.PI+.27,n=advanceStackedVertical(nav,{x:2.5*Math.cos(a),z:2.5*Math.sin(a),y,grounded:true,velocity:0},.016);assert(Math.abs(n.y-105.6)<.001);y=n.y;for(let j=31;j>=0;j--){const [x,z,expected]=route[j],s=advanceStackedVertical(nav,{x,z,y,grounded:true,velocity:0},.016);assert(s.grounded&&Math.abs(s.y-expected)<.001);y=s.y;}
const fall=advanceStackedVertical(nav,{x:0,z:0,y:108,grounded:false,velocity:-5},.5);assert(fall.grounded&&Math.abs(fall.y-105.6)<.001);console.log("Ristvak 32-step ascent/descent, headroom and landing passed.");

// Continuous sub-step sampling of the actual mesh supports and segmented wall colliders, at world coordinates.
import {CollisionWorld} from "../src/core/collision.js";
const worldLocal=createRistvakTraversal({x:-1144,z:31208,deck:2484.25,width:9},g),cw=new CollisionWorld();cw.setColliders(worldLocal.colliders);
const worldNav=createSurfaceNavigator({heightAt:()=>2484,walkableSurfaces:worldLocal.surfaces},cw),angles=Array.from({length:513},(_,i)=>alignment.start-.05+(2*Math.PI+.13)*i/512);
let feet=2484.33;for(const seq of [angles,angles.slice().reverse()]){for(const a of seq){const p={x:-1144+2.5*Math.cos(a),z:31208+2.5*Math.sin(a),y:feet},before={...p};worldNav.resolveHorizontal(p,1.71);const next=advanceStackedVertical(worldNav,{...p,grounded:true,velocity:0},.016);assert(next.grounded);assert(worldNav.fits(p.x,p.z,next.y,1.71));assert(Math.hypot(p.x-before.x,p.z-before.z)<.01);feet=next.y;}assert(Math.abs(feet-(seq===angles?2489.85:2484.33))<.001);}
for(const l of worldLocal.zones[0].previewLevels){const [x,y,z]=l.position;assert(worldNav.probe(x,z,y,1.71));}
console.log("Ristvak 1026 continuous support/collision samples and preview levels passed.");
