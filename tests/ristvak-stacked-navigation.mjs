import assert from "node:assert/strict";
import {createSurfaceNavigator,advanceStackedVertical} from "../src/core/stacked-surfaces.js";
import {buildRistvakGeometry,proposeRistvakStairAlignment} from "../src/regions/palancar/elea/modules/ristvak-baen-model.js";
import {createRistvakTraversal} from "../src/regions/palancar/elea/modules/ristvak-traversal.js";
const g=buildRistvakGeometry("near"),alignment=proposeRistvakStairAlignment(),local=createRistvakTraversal({x:0,z:0,deck:100,width:9},g),nav=createSurfaceNavigator({heightAt:()=>99.8,walkableSurfaces:local.surfaces},null);
assert.equal(g.supports.stairs.length,64);assert.equal(nav.support(0,0,100.08),100.08);assert.equal(nav.support(0,0,105.6),105.6);assert(alignment.ready);
let y=100.08;const route=[];for(let j=0;j<32;j++){const a=j/32*2*Math.PI+alignment.start+.11,x=2.5*Math.cos(a),z=2.5*Math.sin(a),n=advanceStackedVertical(nav,{x,z,y,grounded:true,velocity:0},.016);assert(n.grounded&&Math.abs(n.y-(100+.16+j*5.6/32))<.001);assert(nav.fits(x,z,n.y,1.71));route.push([x,z,n.y]);y=n.y;}
const a=alignment.start+31/32*2*Math.PI+.27,n=advanceStackedVertical(nav,{x:2.5*Math.cos(a),z:2.5*Math.sin(a),y,grounded:true,velocity:0},.016);assert(Math.abs(n.y-105.6)<.001);y=n.y;for(let j=31;j>=0;j--){const [x,z,expected]=route[j],s=advanceStackedVertical(nav,{x,z,y,grounded:true,velocity:0},.016);assert(s.grounded&&Math.abs(s.y-expected)<.001);y=s.y;}
const fall=advanceStackedVertical(nav,{x:0,z:0,y:108,grounded:false,velocity:-5},.5);assert(fall.grounded&&Math.abs(fall.y-105.6)<.001);console.log("Ristvak 32-step ascent/descent, headroom and landing passed.");
