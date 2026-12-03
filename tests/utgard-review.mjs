import assert from "node:assert/strict";
import {surveyUtgard,utgardReviewDestinations,buildUtgardReview,surveyUtgardLanding,UTGARD_REVIEW} from "../src/regions/palancar/elea/modules/utgard-review.js";
const bounds=[-3600,-3600,3600,36000],a=UTGARD_REVIEW;
const flat=(x,z)=>Math.abs(x-a.x)<=a.width/2&&Math.abs(z-a.z)<=a.width/2?2400:0;
const survey=surveyUtgard(flat,bounds);assert(survey);assert(survey.base<2400&&survey.deck>2400);
assert.equal(surveyUtgard(()=>NaN,bounds),null);assert.equal(surveyUtgard((x,z)=>2400+(x-a.x)*10,bounds),null);
assert.deepEqual(utgardReviewDestinations(flat,bounds,survey).map(x=>x.key),[22,23,24]);assert.deepEqual(utgardReviewDestinations(flat,bounds,null).map(x=>x.key),[23,24]);
class Group{constructor(){this.children=[];this.position={set(){}};}add(v){this.children.push(v);}remove(v){this.children=this.children.filter(x=>x!==v);}clear(){this.children=[];}}
class Resource{constructor(...v){this.args=v;this.color={set(){}};}dispose(){this.disposed=true;}setAttribute(){}computeVertexNormals(){}computeBoundingSphere(){}}
class Mesh extends Group{constructor(g,m){super();this.geometry=g;this.material=m;}}
const T={Group,Mesh,MeshStandardMaterial:Resource,BufferGeometry:Resource,Float32BufferAttribute:Resource,CylinderGeometry:Resource,DoubleSide:2},root=new Group(),v=buildUtgardReview(T,root,flat,bounds);
assert.equal(v.colliders.length,1);v.update({camera:{position:{x:0,z:29400}}});assert(root.children[0].visible);const resources=root.children[0].children.map(m=>m.geometry);v.update({camera:{position:{x:0,z:0}}});assert(!root.children[0].visible);v.dispose();assert(root.children.length===0&&resources.every(g=>g.disposed));

assert.deepEqual(surveyUtgardLanding(flat,bounds,survey),[]);
// Actual shared southern sampler, no renderer or assets required.
import {walkHeightAt,roadX,riverX,riverHalfWidth,REGION_BOUNDS,utgardTrailLift} from "../src/regions/palancar/elea/modules/topography.js";
const current=surveyUtgard(walkHeightAt,REGION_BOUNDS);assert(current);assert.deepEqual(utgardReviewDestinations(walkHeightAt,REGION_BOUNDS,current).map(d=>d.key),[22,23,24]);
const candidates=surveyUtgardLanding(walkHeightAt,REGION_BOUNDS,current);assert(candidates.length>0&&candidates.every(p=>!p.landingEnabled&&p.maxDelta<=2));
let prev=null;for(let z=28900;z<=35500;z++){const x=roadX(z),y=walkHeightAt(x,z),r=riverX(z),w=riverHalfWidth(z);assert.equal(utgardTrailLift(r,z,x,r,w),0);if(prev)assert(Math.abs(y-prev.y)/Math.hypot(x-prev.x,1)<.12);prev={x,y};}

import {elevatedTestView} from "../src/core/test-travel.js";
const viewpoint=utgardReviewDestinations(walkHeightAt,REGION_BOUNDS,current).find(d=>d.key===22);
const view=elevatedTestView(viewpoint.position,viewpoint.lookAt,{distance:3.4,actorHeight:1.71,minPitch:-1.52,minOrbitPitch:-.16});assert(view);assert(view.pitch<-.16);assert.equal(view.yaw,viewpoint.yaw);
const horizontal=3.4*Math.cos(-.16),vertical=.58+3.4*Math.sin(-.16),cam=[viewpoint.position[0]+Math.sin(view.yaw)*horizontal,viewpoint.position[1]+1.71*.64+vertical,viewpoint.position[2]+Math.cos(view.yaw)*horizontal],direction=[-Math.sin(view.yaw)*Math.cos(view.elevation),Math.sin(view.elevation),-Math.cos(view.yaw)*Math.cos(view.elevation)],delta=viewpoint.lookAt.map((v,i)=>v-cam[i]);assert(delta.reduce((s,v,i)=>s+v*direction[i],0)/Math.hypot(...delta)>.99999);
assert.equal(elevatedTestView([0,0,0],[0,0,0],{distance:3.4,actorHeight:1.71,minPitch:-1.52,minOrbitPitch:-.16}),null);
